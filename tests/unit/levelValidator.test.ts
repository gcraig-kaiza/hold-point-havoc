import { describe, expect, it } from 'vitest';
import { validateLevelDefinition } from '../../src/core/levelValidator.ts';
import { CAMPAIGN_LEVELS } from '../../src/levels/index.ts';
import { LEVEL_1 } from '../../src/levels/level1.ts';

describe('Level Definition Validation', () => {
  it('validates all four campaign levels cleanly', () => {
    for (const level of CAMPAIGN_LEVELS) {
      const issues = validateLevelDefinition(level);
      expect(issues, `Level ${level.id} had issues: ${JSON.stringify(issues)}`).toEqual([]);
    }
  });

  it('detects out-of-bounds spawns, duplicate IDs, and impossible hold point requirements', () => {
    const broken = {
      ...LEVEL_1,
      playerSpawn: { x: -20, y: 10 },
      holdPoint: { ...LEVEL_1.holdPoint, requiredClipboards: 99 },
      collectibles: [...LEVEL_1.collectibles, LEVEL_1.collectibles[0]!],
    };

    const issues = validateLevelDefinition(broken);
    const codes = issues.map((i) => i.code);
    expect(codes).toContain('INVALID_PLAYER_SPAWN');
    expect(codes).toContain('INVALID_REQUIRED_CLIPBOARDS');
    expect(codes).toContain('DUPLICATE_COLLECTIBLE_ID');
  });
});
