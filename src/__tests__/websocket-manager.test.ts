import { WebSocketManager } from '../services/websocket-manager';
import { OrderStatus } from '../types';
import { WebSocket } from 'ws';

// Mock WebSocket
jest.mock('ws');

describe('WebSocketManager', () => {
  let manager: WebSocketManager;
  let mockWs: jest.Mocked<WebSocket>;

  beforeEach(() => {
    manager = new WebSocketManager();
    mockWs = {
      readyState: WebSocket.OPEN,
      send: jest.fn(),
      on: jest.fn(),
      close: jest.fn(),
    } as any;
  });

  describe('registerConnection', () => {
    it('should register a WebSocket connection', () => {
      manager.registerConnection('order-1', mockWs);

      expect(mockWs.on).toHaveBeenCalledWith('close', expect.any(Function));
      expect(mockWs.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    it('should track active connections count', () => {
      expect(manager.getActiveConnectionsCount()).toBe(0);

      manager.registerConnection('order-1', mockWs);
      expect(manager.getActiveConnectionsCount()).toBe(1);

      manager.registerConnection('order-2', mockWs);
      expect(manager.getActiveConnectionsCount()).toBe(2);
    });
  });

  describe('sendUpdate', () => {
    it('should send update to registered connection', () => {
      manager.registerConnection('order-1', mockWs);

      const message = {
        orderId: 'order-1',
        status: OrderStatus.CONFIRMED,
        timestamp: new Date(),
      };

      manager.sendUpdate('order-1', message);

      expect(mockWs.send).toHaveBeenCalledWith(JSON.stringify(message));
    });

    it('should not throw if connection does not exist', () => {
      const message = {
        orderId: 'non-existent',
        status: OrderStatus.PENDING,
        timestamp: new Date(),
      };

      expect(() => {
        manager.sendUpdate('non-existent', message);
      }).not.toThrow();
    });

    it('should not send if WebSocket is not open', () => {
      const closedWs = { ...mockWs, readyState: WebSocket.CLOSED };
      manager.registerConnection('order-1', closedWs as any);

      const message = {
        orderId: 'order-1',
        status: OrderStatus.PENDING,
        timestamp: new Date(),
      };

      manager.sendUpdate('order-1', message);

      expect(closedWs.send).not.toHaveBeenCalled();
    });
  });

  describe('closeAll', () => {
    it('should close all connections', () => {
      const mockWs1 = { ...mockWs };
      const mockWs2 = { ...mockWs };

      manager.registerConnection('order-1', mockWs1 as any);
      manager.registerConnection('order-2', mockWs2 as any);

      manager.closeAll();

      expect(mockWs1.close).toHaveBeenCalled();
      expect(mockWs2.close).toHaveBeenCalled();
      expect(manager.getActiveConnectionsCount()).toBe(0);
    });
  });
});
