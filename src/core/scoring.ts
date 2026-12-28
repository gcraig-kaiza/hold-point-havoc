import { DEFAULT_SCORING_CONFIG, type ScoringConfig } from './config.ts';
import type { CollectibleType, LevelCompletionSummary } from './types.ts';

export function getCollectiblePoints(
  type: CollectibleType,
  scoring: ScoringConfig = DEFAULT_SCORING_CONFIG,
): number {
  switch (type) {
    case 'clipboard':
      return scoring.clipboard;
    case 'certificate':
      return scoring.certificate;
    case 'hard_hat':
      return scoring.hardHat;
  }
}

export interface LevelBonusInput {
  readonly levelNumber: number;
  readonly levelName: string;
  readonly levelScoreEarnedDuringPlay: number;
  readonly scoreBeforeLevelComplete: number;
  readonly timeRemainingMs: number;
  readonly clipboardsCollected: number;
  readonly totalClipboards: number;
  readonly defectsIdentified: number;
  readonly totalDefects: number;
  readonly tookDamage: boolean;
}

const COMPLETION_MESSAGES = [
  'Hold point released!',
  'Certified Legend!',
  'Top quality, mate!',
  'Zero defects. Full mullet.',
] as const;

export function calculateLevelCompletionSummary(
  input: LevelBonusInput,
  scoring: ScoringConfig = DEFAULT_SCORING_CONFIG,
): LevelCompletionSummary {
  const timeRemainingSeconds = Math.max(0, Math.floor(input.timeRemainingMs / 1000));
  const timeBonus = timeRemainingSeconds * scoring.timeBonusPerSecond;

  const allClipboards =
    input.totalClipboards > 0 && input.clipboardsCollected >= input.totalClipboards;
  const allClipboardsBonus = allClipboards ? scoring.allClipboardsBonus : 0;

  const allDefects = input.totalDefects > 0 && input.defectsIdentified >= input.totalDefects;
  const allDefectsBonus = allDefects ? scoring.allDefectsBonus : 0;

  const noDamageBonus = !input.tookDamage ? scoring.noDamageBonus : 0;

  const totalLevelBonus =
    scoring.levelComplete +
    timeBonus +
    allClipboardsBonus +
    allDefectsBonus +
    noDamageBonus;

  const newTotalScore = input.scoreBeforeLevelComplete + totalLevelBonus;
  const message =
    COMPLETION_MESSAGES[(input.levelNumber - 1) % COMPLETION_MESSAGES.length] ??
    'Hold point released!';

  return {
    levelNumber: input.levelNumber,
    levelName: input.levelName,
    levelScore: input.levelScoreEarnedDuringPlay,
    timeRemainingSeconds,
    timeBonus,
    clipboardsCollected: input.clipboardsCollected,
    totalClipboards: input.totalClipboards,
    allClipboardsBonus,
    defectsIdentified: input.defectsIdentified,
    totalDefects: input.totalDefects,
    allDefectsBonus,
    tookDamage: input.tookDamage,
    noDamageBonus,
    totalLevelBonus,
    newTotalScore,
    message,
  };
}

export function formatScore(score: number): string {
  return Math.max(0, Math.floor(score)).toString().padStart(6, '0');
}
