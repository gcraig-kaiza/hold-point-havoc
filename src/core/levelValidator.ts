import { GAME_WIDTH, PLAY_BOTTOM, PLAY_TOP } from './config.ts';
import type { LevelDefinition } from './types.ts';

export interface ValidationIssue {
  readonly code: string;
  readonly message: string;
}

const VALID_HAZARD_TYPES = new Set([
  'rolling_pipe',
  'wheelbarrow',
  'falling_spanner',
  'crane_load',
  'concrete_drip',
  'excavator',
  'loose_scaffold',
  'magpie',
  'portaloo',
  'leaf_blower',
]);

function inPlayableX(x: number): boolean {
  return Number.isFinite(x) && x >= 0 && x <= GAME_WIDTH;
}

function inPlayableY(y: number): boolean {
  return Number.isFinite(y) && y >= PLAY_TOP && y <= PLAY_BOTTOM;
}

export function validateLevelDefinition(level: LevelDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!level.id.trim()) {
    issues.push({ code: 'MISSING_ID', message: 'Level id must not be empty.' });
  }

  if (!level.name.trim()) {
    issues.push({ code: 'MISSING_NAME', message: 'Level name must not be empty.' });
  }

  if (!Number.isFinite(level.timeLimitSeconds) || level.timeLimitSeconds <= 0) {
    issues.push({ code: 'INVALID_TIME_LIMIT', message: 'timeLimitSeconds must be positive.' });
  }

  if (!level.playerSpawn || !inPlayableX(level.playerSpawn.x) || !inPlayableY(level.playerSpawn.y)) {
    issues.push({
      code: 'INVALID_PLAYER_SPAWN',
      message: 'playerSpawn must be inside the playable area.',
    });
  }

  if (!level.holdPoint || !inPlayableX(level.holdPoint.x) || !inPlayableY(level.holdPoint.y)) {
    issues.push({
      code: 'INVALID_HOLD_POINT',
      message: 'holdPoint must be inside the playable area.',
    });
  }

  if (level.platforms.length === 0) {
    issues.push({ code: 'NO_PLATFORMS', message: 'Level must define at least one platform.' });
  }

  for (const platform of level.platforms) {
    if (platform.width <= 0 || platform.height <= 0) {
      issues.push({
        code: 'INVALID_PLATFORM_SIZE',
        message: `Platform "${platform.id}" must have positive width and height.`,
      });
    }
    if (!inPlayableX(platform.x) || !inPlayableY(platform.y)) {
      issues.push({
        code: 'PLATFORM_OUT_OF_BOUNDS',
        message: `Platform "${platform.id}" origin is out of playable bounds.`,
      });
    }
  }

  for (const ladder of level.ladders) {
    if (!inPlayableX(ladder.x) || ladder.topY >= ladder.bottomY) {
      issues.push({
        code: 'INVALID_LADDER',
        message: `Ladder "${ladder.id}" has invalid coordinates.`,
      });
    }
  }

  for (const mp of level.movingPlatforms) {
    if (mp.speed <= 0 || mp.width <= 0 || mp.height <= 0) {
      issues.push({
        code: 'INVALID_MOVING_PLATFORM',
        message: `Moving platform "${mp.id}" must have positive speed and dimensions.`,
      });
    }
  }

  const seenHazardIds = new Set<string>();
  for (const hazard of level.hazards) {
    if (seenHazardIds.has(hazard.id)) {
      issues.push({
        code: 'DUPLICATE_HAZARD_ID',
        message: `Duplicate hazard id "${hazard.id}".`,
      });
    }
    seenHazardIds.add(hazard.id);

    if (!VALID_HAZARD_TYPES.has(hazard.type)) {
      issues.push({
        code: 'INVALID_HAZARD_TYPE',
        message: `Hazard "${hazard.id}" has invalid type "${String(hazard.type)}".`,
      });
    }

    if (!inPlayableX(hazard.x) || !inPlayableY(hazard.y)) {
      issues.push({
        code: 'HAZARD_OUT_OF_BOUNDS',
        message: `Hazard "${hazard.id}" is outside the playable area.`,
      });
    }

    if (hazard.speed < 0 || !Number.isFinite(hazard.speed)) {
      issues.push({
        code: 'INVALID_HAZARD_SPEED',
        message: `Hazard "${hazard.id}" must have non-negative speed.`,
      });
    }

    if (
      hazard.minX !== undefined &&
      hazard.maxX !== undefined &&
      hazard.minX > hazard.maxX
    ) {
      issues.push({
        code: 'INVALID_HAZARD_RANGE',
        message: `Hazard "${hazard.id}" has minX > maxX.`,
      });
    }
  }

  const seenCollectibleIds = new Set<string>();
  let clipboardCount = 0;
  for (const c of level.collectibles) {
    if (seenCollectibleIds.has(c.id)) {
      issues.push({
        code: 'DUPLICATE_COLLECTIBLE_ID',
        message: `Duplicate collectible id "${c.id}".`,
      });
    }
    seenCollectibleIds.add(c.id);
    if (c.type === 'clipboard') {
      clipboardCount += 1;
    }
    if (!inPlayableX(c.x) || !inPlayableY(c.y)) {
      issues.push({
        code: 'COLLECTIBLE_OUT_OF_BOUNDS',
        message: `Collectible "${c.id}" is outside the playable area.`,
      });
    }
  }

  const seenDefectIds = new Set<string>();
  for (const d of level.defects) {
    if (seenDefectIds.has(d.id)) {
      issues.push({
        code: 'DUPLICATE_DEFECT_ID',
        message: `Duplicate defect id "${d.id}".`,
      });
    }
    seenDefectIds.add(d.id);
    if (!inPlayableX(d.x) || !inPlayableY(d.y)) {
      issues.push({
        code: 'DEFECT_OUT_OF_BOUNDS',
        message: `Defect "${d.id}" is outside the playable area.`,
      });
    }
  }

  const seenPowerUpIds = new Set<string>();
  for (const p of level.powerUps) {
    if (seenPowerUpIds.has(p.id)) {
      issues.push({
        code: 'DUPLICATE_POWERUP_ID',
        message: `Duplicate power-up id "${p.id}".`,
      });
    }
    seenPowerUpIds.add(p.id);
    if (!inPlayableX(p.x) || !inPlayableY(p.y)) {
      issues.push({
        code: 'POWERUP_OUT_OF_BOUNDS',
        message: `Power-up "${p.id}" is outside the playable area.`,
      });
    }
  }

  if (level.holdPoint.requiredClipboards < 0 || level.holdPoint.requiredClipboards > clipboardCount) {
    issues.push({
      code: 'INVALID_REQUIRED_CLIPBOARDS',
      message: `requiredClipboards (${level.holdPoint.requiredClipboards}) exceeds available clipboards (${clipboardCount}).`,
    });
  }

  if (level.holdPoint.requiredDefects < 0 || level.holdPoint.requiredDefects > level.defects.length) {
    issues.push({
      code: 'INVALID_REQUIRED_DEFECTS',
      message: `requiredDefects (${level.holdPoint.requiredDefects}) exceeds available defects (${level.defects.length}).`,
    });
  }

  return issues;
}

export function assertValidLevelDefinition(level: LevelDefinition): void {
  const issues = validateLevelDefinition(level);
  if (issues.length > 0) {
    const details = issues.map((i) => `[${i.code}] ${i.message}`).join('\n');
    throw new Error(`Invalid level "${level.id}":\n${details}`);
  }
}
