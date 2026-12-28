import { describe, expect, it } from 'vitest';
import { DEADLINE_DAVE_LINES, getDaveAngerTier } from '../../src/core/dialogue.ts';

describe('Deadline Dave anger progression', () => {
  it('escalates anger tiers as the level clock counts down', () => {
    const limitMs = 120_000;

    expect(getDaveAngerTier(120_000, limitMs)).toBe('strict');
    expect(getDaveAngerTier(80_000, limitMs)).toBe('strict');

    expect(getDaveAngerTier(78_000, limitMs)).toBe('impatient');
    expect(getDaveAngerTier(43_000, limitMs)).toBe('impatient');

    expect(getDaveAngerTier(42_000, limitMs)).toBe('angry');
    expect(getDaveAngerTier(25_000, limitMs)).toBe('angry');

    expect(getDaveAngerTier(18_000, limitMs)).toBe('furious');
    expect(getDaveAngerTier(5_000, limitMs)).toBe('furious');
    expect(getDaveAngerTier(0, limitMs)).toBe('furious');
  });

  it('triggers angry and furious floors on absolute remaining time', () => {
    const shortLimitMs = 80_000;

    expect(getDaveAngerTier(30_000, shortLimitMs)).toBe('angry');
    expect(getDaveAngerTier(15_000, shortLimitMs)).toBe('furious');
    expect(getDaveAngerTier(10_000, 0)).toBe('furious');
  });

  it('provides non-empty dialogue lines for every anger tier', () => {
    for (const tier of ['strict', 'impatient', 'angry', 'furious'] as const) {
      expect(DEADLINE_DAVE_LINES[tier].length).toBeGreaterThan(0);
    }
  });
});
