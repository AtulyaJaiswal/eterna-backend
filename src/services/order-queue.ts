import { Queue, Worker, Job } from 'bullmq';
import { redisClient } from './redis.client';
import { Order, OrderStatus } from '../types';
import { logger } from '../utils/logger';
import { config } from '../config';
import { orderRepository } from '../repositories/order.repository';
import { dexRouter } from './dex-router';
import { WebSocketManager } from './websocket-manager';

interface OrderJob {
  order: Order;
}

export class OrderQueue {
  private queue: Queue<OrderJob>;
  private worker: Worker<OrderJob>;
  private wsManager: WebSocketManager;

  constructor(wsManager: WebSocketManager) {
    this.wsManager = wsManager;
    const connection = redisClient.getClient();

    // Create queue
    this.queue = new Queue<OrderJob>('order-execution', {
      connection,
      defaultJobOptions: {
        attempts: config.queue.maxRetryAttempts,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: {
          count: 1000,
          age: 24 * 3600, // 24 hours
        },
        removeOnFail: {
          count: 5000,
          age: 7 * 24 * 3600, // 7 days
        },
      },
    });

    // Create worker with concurrency limit
    this.worker = new Worker<OrderJob>(
      'order-execution',
      async (job: Job<OrderJob>) => {
        return await this.processOrder(job);
      },
      {
        connection,
        concurrency: config.queue.maxConcurrentOrders,
        limiter: {
          max: config.queue.ordersPerMinute,
          duration: 60000, // 1 minute
        },
      }
    );

    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.worker.on('completed', (job) => {
      logger.info({ jobId: job.id, orderId: job.data.order.id }, 'Order job completed');
    });

    this.worker.on('failed', (job, err) => {
      logger.error(
        { jobId: job?.id, orderId: job?.data.order.id, error: err.message },
        'Order job failed'
      );
    });

    this.worker.on('error', (err) => {
      logger.error({ error: err }, 'Worker error');
    });
  }

  async addOrder(order: Order): Promise<void> {
    await this.queue.add('execute-order', { order }, { jobId: order.id });
    logger.info({ orderId: order.id }, 'Order added to queue');
  }

  private async processOrder(job: Job<OrderJob>): Promise<void> {
    const { order } = job.data;
    const orderId = order.id;

    try {
      logger.info({ orderId }, 'Processing order');

      // Step 1: Pending -> Routing
      await this.updateOrderStatus(orderId, OrderStatus.ROUTING);

      // Fetch quotes from both DEXs
      const quotes = await dexRouter.getQuotes(
        order.tokenIn,
        order.tokenOut,
        order.amountIn
      );

      // Save quotes for analytics
      await orderRepository.saveQuotes(orderId, quotes);

      // Select best DEX
      const bestQuote = dexRouter.selectBestDex(quotes);

      // Send routing update via WebSocket
      this.wsManager.sendUpdate(orderId, {
        orderId,
        status: OrderStatus.ROUTING,
        timestamp: new Date(),
        data: {
          quotes,
          selectedDex: bestQuote.dex,
        },
      });

      // Step 2: Routing -> Building
      await this.updateOrderStatus(orderId, OrderStatus.BUILDING, {
        selectedDex: bestQuote.dex,
      });

      // Simulate transaction building delay
      await this.sleep(500);

      // Step 3: Building -> Submitted
      await this.updateOrderStatus(orderId, OrderStatus.SUBMITTED);

      // Execute swap
      const result = await dexRouter.executeSwap(
        bestQuote.dex,
        order.tokenIn,
        order.tokenOut,
        order.amountIn,
        bestQuote.price,
        order.slippage
      );

      // Step 4: Submitted -> Confirmed
      await this.updateOrderStatus(orderId, OrderStatus.CONFIRMED, {
        txHash: result.txHash,
        executedPrice: result.executedPrice,
        amountOut: result.amountOut,
      });

      logger.info(
        { orderId, txHash: result.txHash, dex: result.dex },
        'Order executed successfully'
      );
    } catch (error: any) {
      logger.error({ orderId, error: error.message }, 'Order execution failed');

      // Increment retry count
      const retryCount = await orderRepository.incrementRetryCount(orderId);

      // If max retries exceeded, mark as failed
      if (retryCount >= config.queue.maxRetryAttempts) {
        await this.updateOrderStatus(orderId, OrderStatus.FAILED, {
          error: error.message,
        });
      }

      throw error; // Re-throw to trigger BullMQ retry
    }
  }

  private async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    data?: {
      selectedDex?: any;
      executedPrice?: number;
      amountOut?: number;
      txHash?: string;
      error?: string;
    }
  ): Promise<void> {
    await orderRepository.updateStatus(orderId, status, data);

    // Send WebSocket update
    this.wsManager.sendUpdate(orderId, {
      orderId,
      status,
      timestamp: new Date(),
      data,
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async close() {
    await this.worker.close();
    await this.queue.close();
    logger.info('Order queue closed');
  }

  async getQueueMetrics() {
    const [waiting, active, completed, failed] = await Promise.all([
      this.queue.getWaitingCount(),
      this.queue.getActiveCount(),
      this.queue.getCompletedCount(),
      this.queue.getFailedCount(),
    ]);

    return { waiting, active, completed, failed };
  }
}
