import { MockDexRouter } from '../services/dex-router';
import { DexType } from '../types';

describe('MockDexRouter', () => {
  let router: MockDexRouter;

  beforeEach(() => {
    router = new MockDexRouter();
  });

  describe('getRaydiumQuote', () => {
    it('should return a valid quote with expected structure', async () => {
      const quote = await router.getRaydiumQuote('SOL', 'USDC', 100);

      expect(quote).toHaveProperty('dex', DexType.RAYDIUM);
      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('estimatedOutput');
      expect(quote).toHaveProperty('priceImpact');
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.fee).toBe(0.003);
    });

    it('should return different prices on multiple calls', async () => {
      const quote1 = await router.getRaydiumQuote('SOL', 'USDC', 100);
      const quote2 = await router.getRaydiumQuote('SOL', 'USDC', 100);

      // Prices should vary due to randomness
      expect(quote1.price).not.toBe(quote2.price);
    });
  });

  describe('getMeteoraQuote', () => {
    it('should return a valid quote with expected structure', async () => {
      const quote = await router.getMeteoraQuote('SOL', 'USDC', 100);

      expect(quote).toHaveProperty('dex', DexType.METEORA);
      expect(quote).toHaveProperty('price');
      expect(quote).toHaveProperty('fee');
      expect(quote).toHaveProperty('estimatedOutput');
      expect(quote).toHaveProperty('priceImpact');
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.fee).toBe(0.002);
    });
  });

  describe('getQuotes', () => {
    it('should return quotes from both DEXs', async () => {
      const quotes = await router.getQuotes('SOL', 'USDC', 100);

      expect(quotes).toHaveLength(2);
      expect(quotes[0].dex).toBe(DexType.RAYDIUM);
      expect(quotes[1].dex).toBe(DexType.METEORA);
    });

    it('should fetch quotes in parallel (complete in reasonable time)', async () => {
      const startTime = Date.now();
      await router.getQuotes('SOL', 'USDC', 100);
      const duration = Date.now() - startTime;

      // Should complete in ~200ms (parallel) not ~400ms (sequential)
      expect(duration).toBeLessThan(500);
    });
  });

  describe('selectBestDex', () => {
    it('should select DEX with higher estimated output', async () => {
      const quotes = await router.getQuotes('SOL', 'USDC', 100);
      const bestQuote = router.selectBestDex(quotes);

      const maxOutput = Math.max(...quotes.map((q) => q.estimatedOutput));
      expect(bestQuote.estimatedOutput).toBe(maxOutput);
    });

    it('should return one of the provided quotes', async () => {
      const quotes = await router.getQuotes('SOL', 'USDC', 100);
      const bestQuote = router.selectBestDex(quotes);

      expect(quotes).toContainEqual(bestQuote);
    });
  });

  describe('executeSwap', () => {
    it('should return execution result with transaction hash', async () => {
      const result = await router.executeSwap(
        DexType.RAYDIUM,
        'SOL',
        'USDC',
        100,
        1.0,
        0.01
      );

      expect(result).toHaveProperty('txHash');
      expect(result).toHaveProperty('executedPrice');
      expect(result).toHaveProperty('amountOut');
      expect(result).toHaveProperty('dex', DexType.RAYDIUM);
      expect(result.txHash).toHaveLength(88);
    });

    it('should execute within expected time range', async () => {
      const startTime = Date.now();
      await router.executeSwap(DexType.RAYDIUM, 'SOL', 'USDC', 100, 1.0, 0.01);
      const duration = Date.now() - startTime;

      // Should take 2-3 seconds
      expect(duration).toBeGreaterThanOrEqual(2000);
      expect(duration).toBeLessThan(3500);
    });

    it('should apply slippage to executed price', async () => {
      const expectedPrice = 1.0;
      const slippage = 0.01;

      const result = await router.executeSwap(
        DexType.RAYDIUM,
        'SOL',
        'USDC',
        100,
        expectedPrice,
        slippage
      );

      // Executed price should be within slippage tolerance
      const priceDeviation = Math.abs(result.executedPrice - expectedPrice);
      expect(priceDeviation).toBeLessThanOrEqual(expectedPrice * slippage);
    });
  });
});
