import Fastify from 'fastify';
import websocketPlugin from '@fastify/websocket';
import { config } from './config';
import { logger } from './utils/logger';
import { db } from './database/client';
import { redisClient } from './services/redis.client';
import { WebSocketManager } from './services/websocket-manager';
import { OrderQueue } from './services/order-queue';
import { orderRoutes } from './routes/order.routes';
import { healthRoutes } from './routes/health.routes';

async function start() {
  const fastify = Fastify({
    logger: logger as any,
    requestIdLogLabel: 'reqId',
    disableRequestLogging: false,
  });

  try {
    // Register WebSocket plugin
    await fastify.register(websocketPlugin);

    // Initialize WebSocket Manager
    const wsManager = new WebSocketManager();
    (fastify as any).wsManager = wsManager;

    // Initialize Order Queue
    const orderQueue = new OrderQueue(wsManager);
    (fastify as any).orderQueue = orderQueue;

    // Register routes
    await fastify.register(healthRoutes);
    await fastify.register(async (instance) => {
      await orderRoutes(instance, orderQueue);
    });

    // Graceful shutdown
    const signals = ['SIGINT', 'SIGTERM'];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        logger.info(`Received ${signal}, shutting down gracefully...`);

        try {
          await orderQueue.close();
          wsManager.closeAll();
          await redisClient.close();
          await db.close();
          await fastify.close();
          logger.info('Shutdown complete');
          process.exit(0);
        } catch (error) {
          logger.error({ error }, 'Error during shutdown');
          process.exit(1);
        }
      });
    });

    // Start server
    await fastify.listen({
      port: config.server.port,
      host: config.server.host,
    });

    logger.info(
      `🚀 Order Execution Engine running on http://${config.server.host}:${config.server.port}`
    );
    logger.info(`Environment: ${config.server.env}`);
    logger.info(`Mock Mode: ${config.dex.mockMode}`);
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
}

start();
