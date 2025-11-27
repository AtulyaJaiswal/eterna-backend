import { db } from '../database/client';
import { Order, OrderStatus, DexQuote, DexType } from '../types';
import { logger } from '../utils/logger';

export class OrderRepository {
  async create(order: Omit<Order, 'createdAt' | 'updatedAt'>): Promise<Order> {
    const query = `
      INSERT INTO orders (
        id, type, token_in, token_out, amount_in, slippage, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *,
        created_at as "createdAt",
        updated_at as "updatedAt",
        selected_dex as "selectedDex",
        executed_price as "executedPrice",
        tx_hash as "txHash"
    `;

    const values = [
      order.id,
      order.type,
      order.tokenIn,
      order.tokenOut,
      order.amountIn,
      order.slippage,
      order.status,
    ];

    const result = await db.query(query, values);
    logger.debug({ orderId: order.id }, 'Order created in database');
    return result.rows[0];
  }

  async updateStatus(
    orderId: string,
    status: OrderStatus,
    data?: {
      selectedDex?: DexType;
      executedPrice?: number;
      amountOut?: number;
      txHash?: string;
      error?: string;
    }
  ): Promise<void> {
    const updates: string[] = ['status = $2'];
    const values: any[] = [orderId, status];
    let paramIndex = 3;

    if (data?.selectedDex) {
      updates.push(`selected_dex = $${paramIndex++}`);
      values.push(data.selectedDex);
    }

    if (data?.executedPrice !== undefined) {
      updates.push(`executed_price = $${paramIndex++}`);
      values.push(data.executedPrice);
    }

    if (data?.amountOut !== undefined) {
      updates.push(`amount_out = $${paramIndex++}`);
      values.push(data.amountOut);
    }

    if (data?.txHash) {
      updates.push(`tx_hash = $${paramIndex++}`);
      values.push(data.txHash);
    }

    if (data?.error) {
      updates.push(`error = $${paramIndex++}`);
      values.push(data.error);
    }

    const query = `
      UPDATE orders
      SET ${updates.join(', ')}
      WHERE id = $1
    `;

    await db.query(query, values);
    logger.debug({ orderId, status }, 'Order status updated');
  }

  async incrementRetryCount(orderId: string): Promise<number> {
    const query = `
      UPDATE orders
      SET retry_count = retry_count + 1
      WHERE id = $1
      RETURNING retry_count
    `;

    const result = await db.query(query, [orderId]);
    return result.rows[0]?.retry_count || 0;
  }

  async findById(orderId: string): Promise<Order | null> {
    const query = `
      SELECT *,
        created_at as "createdAt",
        updated_at as "updatedAt",
        selected_dex as "selectedDex",
        executed_price as "executedPrice",
        tx_hash as "txHash"
      FROM orders
      WHERE id = $1
    `;

    const result = await db.query(query, [orderId]);
    return result.rows[0] || null;
  }

  async saveQuotes(orderId: string, quotes: DexQuote[]): Promise<void> {
    const query = `
      INSERT INTO dex_quotes (
        order_id, dex, price, fee, estimated_output, price_impact
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `;

    for (const quote of quotes) {
      await db.query(query, [
        orderId,
        quote.dex,
        quote.price,
        quote.fee,
        quote.estimatedOutput,
        quote.priceImpact,
      ]);
    }

    logger.debug({ orderId, quoteCount: quotes.length }, 'DEX quotes saved');
  }

  async getOrderHistory(limit: number = 100): Promise<Order[]> {
    const query = `
      SELECT *,
        created_at as "createdAt",
        updated_at as "updatedAt",
        selected_dex as "selectedDex",
        executed_price as "executedPrice",
        tx_hash as "txHash"
      FROM orders
      ORDER BY created_at DESC
      LIMIT $1
    `;

    const result = await db.query(query, [limit]);
    return result.rows;
  }
}

export const orderRepository = new OrderRepository();
