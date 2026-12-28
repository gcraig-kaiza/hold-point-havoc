import { describe, expect, it } from 'vitest';
import { getAdjustedTimeLimitMs, getDifficultySettings } from '../../src/core/difficulty.ts';
import { calculateLevelCompletionSummary, formatScore, getCollectiblePoints } from '../../src/core/scoring.ts';

describe('Scoring & Difficulty', () => {
  it('calculates collectible points and level completion bonuses accurately', () => {
    expect(getCollectiblePoints('clipboard')).toBe(100);
    expect(getCollectiblePoints('certificate')).toBe(500);
    expect(getCollectiblePoints('hard_hat')).toBe(1000);

    const summary = calculateLevelCompletionSummary({
      levelNumber: 1,
      levelName: 'Scaffold Shenanigans',
      levelScoreEarnedDuringPlay: 1350,
      scoreBeforeLevelComplete: 1350,
      timeRemainingMs: 42500,
      clipboardsCollected: 5,
      totalClipboards: 5,
      defectsIdentified: 3,
      totalDefects: 3,
      tookDamage: false,
    });

    expect(summary.timeRemainingSeconds).toBe(42);
    expect(summary.timeBonus).toBe(420);
    expect(summary.allClipboardsBonus).toBe(500);
    expect(summary.allDefectsBonus).toBe(1000);
    expect(summary.noDamageBonus).toBe(1000);
    expect(summary.totalLevelBonus).toBe(1000 + 420 + 500 + 1000 + 1000);
    expect(summary.newTotalScore).toBe(1350 + 3920);
    expect(formatScore(summary.newTotalScore)).toBe('005270');
  });

  it('caps difficulty scaling in arcade loop mode so the game remains playable', () => {
    const loop0 = getDifficultySettings(0);
    const loop1 = getDifficultySettings(1);
    const loop20 = getDifficultySettings(20);

    expect(loop0.hazardSpeedMultiplier).toBe(1);
    expect(loop0.extraHazardsEnabled).toBe(false);

    expect(loop1.hazardSpeedMultiplier).toBeGreaterThan(1);
    expect(loop1.extraHazardsEnabled).toBe(true);

    expect(loop20.hazardSpeedMultiplier).toBeLessThanOrEqual(1.65);
    expect(loop20.timeLimitMultiplier).toBeGreaterThanOrEqual(0.72);
    expect(getAdjustedTimeLimitMs(100, 20)).toBeGreaterThanOrEqual(35000);
  });
});
