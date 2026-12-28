import { assertValidLevelDefinition } from '../core/levelValidator.ts';
import type { LevelDefinition } from '../core/types.ts';
import { LEVEL_1 } from './level1.ts';
import { LEVEL_2 } from './level2.ts';
import { LEVEL_3 } from './level3.ts';
import { LEVEL_4 } from './level4.ts';

export const CAMPAIGN_LEVELS: readonly LevelDefinition[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
];

for (const level of CAMPAIGN_LEVELS) {
  assertValidLevelDefinition(level);
}

export function getLevelByIndex(index: number): LevelDefinition {
  const safeIndex = ((index % CAMPAIGN_LEVELS.length) + CAMPAIGN_LEVELS.length) % CAMPAIGN_LEVELS.length;
  return CAMPAIGN_LEVELS[safeIndex]!;
}
