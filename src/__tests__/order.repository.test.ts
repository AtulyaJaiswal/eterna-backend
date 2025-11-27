import { OrderRepository } from '../repositories/order.repository';
import { OrderType, OrderStatus, DexType } from '../types';
import { db } from '../database/client';

// Mock database
jest.mock('../database/client');

describe('OrderRepository', () => {
  let repository: OrderRepository;
  const mockQuery = db.query as jest.MockedFunction<typeof db.query>;

  beforeEach(() => {
    repository = new OrderRepository();
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an order and return it', async () => {
      const mockOrder = {
        id: 'test-order-1',
        type: OrderType.MARKET,
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amountIn: 100,
        slippage: 0.01,
        status: OrderStatus.PENDING,
      };

      const mockResult = {
        rows: [
          {
            ...mockOrder,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockQuery.mockResolvedValue(mockResult as any);

      const result = await repository.create(mockOrder);

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(result).toEqual(mockResult.rows[0]);
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as any);

      await repository.updateStatus('test-order-1', OrderStatus.CONFIRMED);

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery.mock.calls[0][0]).toContain('UPDATE orders');
      expect(mockQuery.mock.calls[0][0]).toContain('status = $2');
    });

    it('should update status with additional data', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as any);

      await repository.updateStatus('test-order-1', OrderStatus.CONFIRMED, {
        selectedDex: DexType.RAYDIUM,
        executedPrice: 1.5,
        txHash: 'mock-tx-hash',
      });

      expect(mockQuery).toHaveBeenCalledTimes(1);
      const query = mockQuery.mock.calls[0][0];
      expect(query).toContain('selected_dex');
      expect(query).toContain('executed_price');
      expect(query).toContain('tx_hash');
    });
  });

  describe('findById', () => {
    it('should return order if found', async () => {
      const mockOrder = {
        id: 'test-order-1',
        type: OrderType.MARKET,
        status: OrderStatus.CONFIRMED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuery.mockResolvedValue({ rows: [mockOrder] } as any);

      const result = await repository.findById('test-order-1');

      expect(result).toEqual(mockOrder);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['test-order-1']
      );
    });

    it('should return null if order not found', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as any);

      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('saveQuotes', () => {
    it('should save multiple quotes', async () => {
      const quotes = [
        {
          dex: DexType.RAYDIUM,
          price: 1.0,
          fee: 0.003,
          estimatedOutput: 99.7,
          priceImpact: 0.001,
        },
        {
          dex: DexType.METEORA,
          price: 1.02,
          fee: 0.002,
          estimatedOutput: 99.96,
          priceImpact: 0.0008,
        },
      ];

      mockQuery.mockResolvedValue({ rows: [] } as any);

      await repository.saveQuotes('test-order-1', quotes);

      expect(mockQuery).toHaveBeenCalledTimes(2);
    });
  });

  describe('incrementRetryCount', () => {
    it('should increment and return retry count', async () => {
      mockQuery.mockResolvedValue({ rows: [{ retry_count: 1 }] } as any);

      const count = await repository.incrementRetryCount('test-order-1');

      expect(count).toBe(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('retry_count = retry_count + 1'),
        ['test-order-1']
      );
    });
  });
});
