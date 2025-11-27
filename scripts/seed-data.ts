/**
 * Seed script to populate database with sample orders for testing
 */

import { db } from '../src/database/client';
import { v4 as uuidv4 } from 'uuid';
import { OrderType, OrderStatus, DexType } from '../src/types';

async function seedOrders() {
  console.log('🌱 Seeding database with sample orders...');

  const orders = [
    {
      id: uuidv4(),
      type: OrderType.MARKET,
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amountIn: 100,
      slippage: 0.01,
      status: OrderStatus.CONFIRMED,
      selectedDex: DexType.RAYDIUM,
      executedPrice: 1.002,
      amountOut: 99.8,
      txHash: generateMockTxHash(),
    },
    {
      id: uuidv4(),
      type: OrderType.MARKET,
      tokenIn: 'USDC',
      tokenOut: 'SOL',
      amountIn: 500,
      slippage: 0.015,
      status: OrderStatus.CONFIRMED,
      selectedDex: DexType.METEORA,
      executedPrice: 0.998,
      amountOut: 498.5,
      txHash: generateMockTxHash(),
    },
    {
      id: uuidv4(),
      type: OrderType.MARKET,
      tokenIn: 'SOL',
      tokenOut: 'USDT',
      amountIn: 250,
      slippage: 0.01,
      status: OrderStatus.CONFIRMED,
      selectedDex: DexType.RAYDIUM,
      executedPrice: 1.001,
      amountOut: 249.75,
      txHash: generateMockTxHash(),
    },
    {
      id: uuidv4(),
      type: OrderType.MARKET,
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amountIn: 50,
      slippage: 0.01,
      status: OrderStatus.FAILED,
      error: 'Insufficient liquidity',
    },
    {
      id: uuidv4(),
      type: OrderType.MARKET,
      tokenIn: 'USDC',
      tokenOut: 'SOL',
      amountIn: 1000,
      slippage: 0.02,
      status: OrderStatus.CONFIRMED,
      selectedDex: DexType.METEORA,
      executedPrice: 0.999,
      amountOut: 998,
      txHash: generateMockTxHash(),
    },
  ];

  for (const order of orders) {
    await db.query(
      `
      INSERT INTO orders (
        id, type, token_in, token_out, amount_in, slippage, status,
        selected_dex, executed_price, amount_out, tx_hash, error
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `,
      [
        order.id,
        order.type,
        order.tokenIn,
        order.tokenOut,
        order.amountIn,
        order.slippage,
        order.status,
        order.selectedDex || null,
        order.executedPrice || null,
        order.amountOut || null,
        order.txHash || null,
        order.error || null,
      ]
    );

    console.log(`✅ Created order: ${order.id} (${order.status})`);
  }

  console.log(`\n🎉 Successfully seeded ${orders.length} orders!`);
  process.exit(0);
}

function generateMockTxHash(): string {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let hash = '';
  for (let i = 0; i < 88; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

seedOrders().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});
