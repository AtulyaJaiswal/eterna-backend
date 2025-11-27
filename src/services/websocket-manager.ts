import { WebSocket } from 'ws';
import { WebSocketMessage } from '../types';
import { logger } from '../utils/logger';

export class WebSocketManager {
  private connections: Map<string, WebSocket> = new Map();

  /**
   * Register a WebSocket connection for an order
   */
  registerConnection(orderId: string, ws: WebSocket): void {
    this.connections.set(orderId, ws);
    logger.debug({ orderId }, 'WebSocket connection registered');

    // Clean up on close
    ws.on('close', () => {
      this.connections.delete(orderId);
      logger.debug({ orderId }, 'WebSocket connection closed');
    });

    ws.on('error', (error) => {
      logger.error({ orderId, error }, 'WebSocket error');
      this.connections.delete(orderId);
    });
  }

  /**
   * Send update to a specific order's WebSocket connection
   */
  sendUpdate(orderId: string, message: WebSocketMessage): void {
    const ws = this.connections.get(orderId);

    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(message));
        logger.debug({ orderId, status: message.status }, 'WebSocket update sent');
      } catch (error) {
        logger.error({ orderId, error }, 'Failed to send WebSocket update');
      }
    } else {
      logger.debug({ orderId }, 'No active WebSocket connection for order');
    }
  }

  /**
   * Get count of active connections
   */
  getActiveConnectionsCount(): number {
    return this.connections.size;
  }

  /**
   * Close all connections
   */
  closeAll(): void {
    this.connections.forEach((ws, orderId) => {
      try {
        ws.close();
      } catch (error) {
        logger.error({ orderId, error }, 'Error closing WebSocket');
      }
    });
    this.connections.clear();
    logger.info('All WebSocket connections closed');
  }
}
