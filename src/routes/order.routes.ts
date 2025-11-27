import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { OrderType, OrderStatus, Order } from '../types';
import { orderRepository } from '../repositories/order.repository';
import { OrderQueue } from '../services/order-queue';
import { logger } from '../utils/logger';
import { config } from '../config';

// Validation schema
const orderSubmissionSchema = z.object({
  type: z.nativeEnum(OrderType),
  tokenIn: z.string().min(1),
  tokenOut: z.string().min(1),
  amountIn: z.number().positive(),
  slippage: z.number().min(0).max(1).optional().default(config.dex.slippageTolerance),
});

export async function orderRoutes(
  fastify: FastifyInstance,
  orderQueue: OrderQueue
) {
  /**
   * POST /api/orders/execute
   * Submit an order and upgrade to WebSocket for status updates
   */
  fastify.post(
    '/api/orders/execute',
    {
      websocket: true,
    },
    async (connection, req: FastifyRequest) => {
      const { socket } = connection;

      try {
        // Parse and validate request body
        const body = req.body as any;
        const validatedData = orderSubmissionSchema.parse(body);

        // Create order
        const orderId = uuidv4();
        const order: Order = {
          id: orderId,
          type: validatedData.type,
          tokenIn: validatedData.tokenIn,
          tokenOut: validatedData.tokenOut,
          amountIn: validatedData.amountIn,
          slippage: validatedData.slippage,
          status: OrderStatus.PENDING,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // Save to database
        await orderRepository.create(order);

        // Register WebSocket connection
        const wsManager = (fastify as any).wsManager;
        wsManager.registerConnection(orderId, socket);

        // Send initial response with orderId
        socket.send(
          JSON.stringify({
            orderId,
            status: OrderStatus.PENDING,
            timestamp: new Date(),
            message: 'Order received and queued',
          })
        );

        // Add to queue for processing
        await orderQueue.addOrder(order);

        logger.info({ orderId, type: order.type }, 'Order submitted successfully');
      } catch (error: any) {
        logger.error({ error: error.message }, 'Order submission failed');
        socket.send(
          JSON.stringify({
            error: error.message,
            timestamp: new Date(),
          })
        );
        socket.close();
      }
    }
  );

  /**
   * GET /api/orders/:orderId
   * Get order details by ID
   */
  fastify.get<{ Params: { orderId: string } }>(
    '/api/orders/:orderId',
    async (request, reply) => {
      const { orderId } = request.params;

      const order = await orderRepository.findById(orderId);

      if (!order) {
        return reply.status(404).send({ error: 'Order not found' });
      }

      return order;
    }
  );

  /**
   * GET /api/orders
   * Get order history
   */
  fastify.get<{ Querystring: { limit?: string } }>(
    '/api/orders',
    async (request, reply) => {
      const limit = parseInt(request.query.limit || '100', 10);
      const orders = await orderRepository.getOrderHistory(limit);
      return { orders, count: orders.length };
    }
  );

  /**
   * GET /api/queue/metrics
   * Get queue metrics
   */
  fastify.get('/api/queue/metrics', async (request, reply) => {
    const metrics = await orderQueue.getQueueMetrics();
    return metrics;
  });
}
