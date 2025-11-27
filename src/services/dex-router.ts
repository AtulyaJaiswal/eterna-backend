import { DexQuote, DexType, ExecutionResult } from '../types';
import { logger } from '../utils/logger';
import { config } from '../config';

/**
 * MockDexRouter simulates DEX interactions with realistic delays and price variations
 * This demonstrates the routing logic without requiring actual blockchain integration
 */
export class MockDexRouter {
  /**
   * Get quote from Raydium DEX
   * Simulates network delay and returns price with slight variation
   */
  async getRaydiumQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<DexQuote> {
    // Simulate network delay (200ms)
    await this.sleep(200);

    // Base price with random variance (0.98 to 1.02)
    const basePrice = 1.0;
    const variance = 0.98 + Math.random() * 0.04;
    const price = basePrice * variance;
    const fee = 0.003; // 0.3% fee
    const estimatedOutput = amountIn * price * (1 - fee);
    const priceImpact = 0.001 + Math.random() * 0.002; // 0.1-0.3% impact

    logger.debug(
      {
        dex: DexType.RAYDIUM,
        tokenIn,
        tokenOut,
        amountIn,
        price,
        estimatedOutput,
      },
      'Raydium quote fetched'
    );

    return {
      dex: DexType.RAYDIUM,
      price,
      fee,
      estimatedOutput,
      priceImpact,
    };
  }

  /**
   * Get quote from Meteora DEX
   * Simulates network delay with slightly different pricing
   */
  async getMeteoraQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<DexQuote> {
    // Simulate network delay (200ms)
    await this.sleep(200);

    // Base price with different variance (0.97 to 1.05)
    const basePrice = 1.0;
    const variance = 0.97 + Math.random() * 0.05;
    const price = basePrice * variance;
    const fee = 0.002; // 0.2% fee (slightly lower than Raydium)
    const estimatedOutput = amountIn * price * (1 - fee);
    const priceImpact = 0.0008 + Math.random() * 0.0015; // 0.08-0.23% impact

    logger.debug(
      {
        dex: DexType.METEORA,
        tokenIn,
        tokenOut,
        amountIn,
        price,
        estimatedOutput,
      },
      'Meteora quote fetched'
    );

    return {
      dex: DexType.METEORA,
      price,
      fee,
      estimatedOutput,
      priceImpact,
    };
  }

  /**
   * Fetch quotes from both DEXs in parallel
   */
  async getQuotes(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<DexQuote[]> {
    const [raydiumQuote, meteoraQuote] = await Promise.all([
      this.getRaydiumQuote(tokenIn, tokenOut, amountIn),
      this.getMeteoraQuote(tokenIn, tokenOut, amountIn),
    ]);

    return [raydiumQuote, meteoraQuote];
  }

  /**
   * Select the best DEX based on estimated output
   */
  selectBestDex(quotes: DexQuote[]): DexQuote {
    const bestQuote = quotes.reduce((best, current) =>
      current.estimatedOutput > best.estimatedOutput ? current : best
    );

    logger.info(
      {
        selectedDex: bestQuote.dex,
        price: bestQuote.price,
        estimatedOutput: bestQuote.estimatedOutput,
        alternatives: quotes.map((q) => ({
          dex: q.dex,
          output: q.estimatedOutput,
        })),
      },
      'Best DEX selected'
    );

    return bestQuote;
  }

  /**
   * Execute swap on the selected DEX
   * Simulates transaction building, submission, and confirmation
   */
  async executeSwap(
    dex: DexType,
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    expectedPrice: number,
    slippage: number
  ): Promise<ExecutionResult> {
    // Simulate 2-3 second execution time
    const executionTime = 2000 + Math.random() * 1000;
    await this.sleep(executionTime);

    // Simulate slight price movement during execution (within slippage)
    const priceMovement = 1 + (Math.random() - 0.5) * slippage * 0.8;
    const executedPrice = expectedPrice * priceMovement;
    const amountOut = amountIn * executedPrice;

    // Generate mock transaction hash
    const txHash = this.generateMockTxHash();

    logger.info(
      {
        dex,
        txHash,
        executedPrice,
        amountOut,
        executionTime,
      },
      'Swap executed successfully'
    );

    return {
      txHash,
      executedPrice,
      amountOut,
      dex,
    };
  }

  /**
   * Generate a mock Solana transaction hash
   */
  private generateMockTxHash(): string {
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let hash = '';
    for (let i = 0; i < 88; i++) {
      hash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return hash;
  }

  /**
   * Utility function to simulate async delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const dexRouter = new MockDexRouter();
