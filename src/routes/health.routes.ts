import { FastifyInstance } from 'fastify';
import { db } from '../database/client';
import { redisClient } from '../services/redis.client';

export async function healthRoutes(fastify: FastifyInstance) {
  /**
   * GET /health
   * Basic health check
   */
  fastify.get('/health', async (request, reply) => {
    return { status: 'ok', timestamp: new Date() };
  });

  /**
   * GET /health/detailed
   * Detailed health check with dependencies
   */
  fastify.get('/health/detailed', async (request, reply) => {
    const [dbHealthy, redisHealthy] = await Promise.all([
      db.healthCheck(),
      redisClient.healthCheck(),
    ]);

    const healthy = dbHealthy && redisHealthy;

    return {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date(),
      services: {
        database: dbHealthy ? 'ok' : 'down',
        redis: redisHealthy ? 'ok' : 'down',
      },
    };
  });
}
