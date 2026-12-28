export interface DifficultySettings {
  readonly loopIndex: number;
  readonly hazardSpeedMultiplier: number;
  readonly timeLimitMultiplier: number;
  readonly extraHazardsEnabled: boolean;
  readonly label: string;
}

const MAX_HAZARD_SPEED_MULTIPLIER = 1.65;
const MIN_TIME_LIMIT_MULTIPLIER = 0.72;

export function getDifficultySettings(loopIndex: number): DifficultySettings {
  const safeLoop = Math.max(0, Math.floor(loopIndex));
  const hazardSpeedMultiplier = Math.min(
    MAX_HAZARD_SPEED_MULTIPLIER,
    Number((1 + safeLoop * 0.15).toFixed(2)),
  );
  const timeLimitMultiplier = Math.max(
    MIN_TIME_LIMIT_MULTIPLIER,
    Number((1 - safeLoop * 0.08).toFixed(2)),
  );

  return {
    loopIndex: safeLoop,
    hazardSpeedMultiplier,
    timeLimitMultiplier,
    extraHazardsEnabled: safeLoop >= 1,
    label: safeLoop === 0 ? 'STANDARD' : `ARCADE LOOP +${safeLoop}`,
  };
}

export function getAdjustedTimeLimitMs(baseSeconds: number, loopIndex: number): number {
  const settings = getDifficultySettings(loopIndex);
  return Math.max(35, Math.round(baseSeconds * settings.timeLimitMultiplier)) * 1000;
}
