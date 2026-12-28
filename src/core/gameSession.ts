import {
  DEFAULT_LIVES_CONFIG,
  DEFAULT_SCORING_CONFIG,
  POWER_UP_SPECS,
  type LivesConfig,
  type ScoringConfig,
} from './config.ts';
import { getAdjustedTimeLimitMs, getDifficultySettings, type DifficultySettings } from './difficulty.ts';
import { calculateLevelCompletionSummary, getCollectiblePoints } from './scoring.ts';
import type {
  CollectibleType,
  LevelCompletionSummary,
  LevelDefinition,
  PowerUpType,
} from './types.ts';

export interface ActivePowerUpState {
  readonly type: PowerUpType;
  remainingMs: number;
  readonly durationMs: number;
}

export interface DamageResult {
  readonly damaged: boolean;
  readonly blockedByShield: boolean;
  readonly gameOver: boolean;
  readonly livesRemaining: number;
}

export interface HoldPointCheck {
  readonly allowed: boolean;
  readonly missingClipboards: number;
  readonly missingDefects: number;
}

export interface TickResult {
  readonly timeExpired: boolean;
  readonly powerUpExpired: PowerUpType | null;
  readonly invincibilityEnded: boolean;
}

export class GameSession {
  public score = 0;
  public highScore = 0;
  public lives: number;
  public readonly maxLives: number;
  public currentLevelIndex = 0;
  public loopCount = 0;
  public levelsCompleted = 0;
  public totalDefectsIdentified = 0;
  public totalClipboardsCollected = 0;
  public arcadeModeUnlocked = false;
  public arcadeLoopActive = false;
  public megaMulletMode = false;
  public megaMulletFromLevelCheat = false;

  public timeRemainingMs = 0;
  public levelTimeLimitMs = 0;
  public isPaused = false;
  public isTabHidden = false;
  public isGameOver = false;
  public isLevelComplete = false;

  public activePowerUp: ActivePowerUpState | null = null;
  public invincibilityRemainingMs = 0;
  public comboCount = 0;
  public comboRemainingMs = 0;
  public tookDamageThisLevel = false;
  public levelScoreEarned = 0;
  public hasHardHatInLevel = false;
  public lastNcrCause = 'Deadline Dave started the concrete pour anyway.';

  private readonly scoring: ScoringConfig;
  private readonly livesConfig: LivesConfig;
  private readonly comboWindowMs = 4500;
  private nextExtraLifeIndex = 0;

  private currentLevel: LevelDefinition | null = null;
  private totalClipboardsInLevel = 0;
  private totalDefectsInLevel = 0;
  private extraRequiredDefects = 0;
  private collectedIds = new Set<string>();
  private collectedClipboardIds = new Set<string>();
  private inspectedDefectIds = new Set<string>();
  private consumedPowerUpIds = new Set<string>();

  constructor(
    initialHighScore = 0,
    scoring: ScoringConfig = DEFAULT_SCORING_CONFIG,
    livesConfig: LivesConfig = DEFAULT_LIVES_CONFIG,
  ) {
    this.highScore = Math.max(0, initialHighScore);
    this.scoring = scoring;
    this.livesConfig = livesConfig;
    this.lives = livesConfig.initialLives;
    this.maxLives = livesConfig.maxLives;
  }

  public startNewGame(arcadeLoop = false, startingHighScore?: number): void {
    if (startingHighScore !== undefined) {
      this.highScore = Math.max(this.highScore, startingHighScore);
    }
    this.score = 0;
    this.lives = this.livesConfig.initialLives;
    this.currentLevelIndex = 0;
    this.loopCount = arcadeLoop ? 1 : 0;
    this.arcadeLoopActive = arcadeLoop;
    this.levelsCompleted = 0;
    this.totalDefectsIdentified = 0;
    this.totalClipboardsCollected = 0;
    this.nextExtraLifeIndex = 0;
    this.isPaused = false;
    this.isTabHidden = false;
    this.isGameOver = false;
    this.isLevelComplete = false;
    if (this.megaMulletFromLevelCheat) {
      this.megaMulletMode = false;
      this.megaMulletFromLevelCheat = false;
    }
    this.activePowerUp = null;
    this.invincibilityRemainingMs = 0;
    this.comboCount = 0;
    this.comboRemainingMs = 0;
    this.tookDamageThisLevel = false;
    this.levelScoreEarned = 0;
    this.hasHardHatInLevel = false;
    this.lastNcrCause = 'Deadline Dave started the concrete pour anyway.';
    this.collectedIds.clear();
    this.collectedClipboardIds.clear();
    this.inspectedDefectIds.clear();
    this.consumedPowerUpIds.clear();
    this.currentLevel = null;
  }

  public loadLevel(level: LevelDefinition): void {
    this.currentLevel = level;
    this.levelTimeLimitMs = getAdjustedTimeLimitMs(level.timeLimitSeconds, this.loopCount);
    this.timeRemainingMs = this.levelTimeLimitMs;
    this.isPaused = false;
    this.isLevelComplete = false;
    this.isGameOver = false;
    if (this.megaMulletFromLevelCheat) {
      this.megaMulletMode = false;
      this.megaMulletFromLevelCheat = false;
    }
    this.activePowerUp = null;
    this.invincibilityRemainingMs = 0;
    this.comboCount = 0;
    this.comboRemainingMs = 0;
    this.tookDamageThisLevel = false;
    this.levelScoreEarned = 0;
    this.hasHardHatInLevel = false;
    this.lastNcrCause = 'Deadline Dave started the concrete pour anyway.';
    this.collectedIds.clear();
    this.collectedClipboardIds.clear();
    this.inspectedDefectIds.clear();
    this.consumedPowerUpIds.clear();
    this.totalClipboardsInLevel = level.collectibles.filter((c) => c.type === 'clipboard').length;
    this.totalDefectsInLevel = level.defects.length;
    this.extraRequiredDefects = 0;
  }

  public getDifficulty(): DifficultySettings {
    return getDifficultySettings(this.loopCount);
  }

  public isEffectivelyPaused(): boolean {
    return this.isPaused || this.isTabHidden || this.isGameOver || this.isLevelComplete;
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
  }

  public setTabHidden(hidden: boolean): void {
    this.isTabHidden = hidden;
  }

  public tick(deltaMs: number): TickResult {
    if (this.isEffectivelyPaused() || deltaMs <= 0) {
      return { timeExpired: false, powerUpExpired: null, invincibilityEnded: false };
    }

    let powerUpExpired: PowerUpType | null = null;
    if (this.activePowerUp) {
      this.activePowerUp.remainingMs -= deltaMs;
      if (this.activePowerUp.remainingMs <= 0) {
        powerUpExpired = this.activePowerUp.type;
        this.activePowerUp = null;
      }
    }

    let invincibilityEnded = false;
    if (this.invincibilityRemainingMs > 0) {
      this.invincibilityRemainingMs = Math.max(0, this.invincibilityRemainingMs - deltaMs);
      if (this.invincibilityRemainingMs === 0) {
        invincibilityEnded = true;
      }
    }

    if (this.comboRemainingMs > 0) {
      this.comboRemainingMs = Math.max(0, this.comboRemainingMs - deltaMs);
      if (this.comboRemainingMs === 0) {
        this.comboCount = 0;
      }
    }

    this.timeRemainingMs = Math.max(0, this.timeRemainingMs - deltaMs);
    const timeExpired = this.timeRemainingMs === 0;

    return { timeExpired, powerUpExpired, invincibilityEnded };
  }

  public hasCollected(id: string): boolean {
    return this.collectedIds.has(id);
  }

  public hasInspectedDefect(id: string): boolean {
    return this.inspectedDefectIds.has(id);
  }

  public hasConsumedPowerUp(id: string): boolean {
    return this.consumedPowerUpIds.has(id);
  }

  public collectItem(
    id: string,
    type: CollectibleType,
  ): { awarded: boolean; points: number; extraLifeAwarded: boolean; comboCount: number } {
    if (this.collectedIds.has(id) || this.isGameOver || this.isLevelComplete) {
      return { awarded: false, points: 0, extraLifeAwarded: false, comboCount: 0 };
    }

    this.collectedIds.add(id);
    if (type === 'clipboard') {
      this.collectedClipboardIds.add(id);
      this.totalClipboardsCollected += 1;
    } else if (type === 'hard_hat') {
      this.hasHardHatInLevel = true;
    }

    this.comboCount = this.comboRemainingMs > 0 ? Math.min(5, this.comboCount + 1) : 1;
    this.comboRemainingMs = this.comboWindowMs;
    const multiplier = 1 + (this.comboCount - 1) * 0.25;
    const points = Math.round(getCollectiblePoints(type, this.scoring) * multiplier);
    const extraLifeAwarded = this.addScore(points);
    return { awarded: true, points, extraLifeAwarded, comboCount: this.comboCount };
  }

  public inspectDefect(
    id: string,
  ): { awarded: boolean; points: number; extraLifeAwarded: boolean; comboCount: number } {
    if (this.inspectedDefectIds.has(id) || this.isGameOver || this.isLevelComplete) {
      return { awarded: false, points: 0, extraLifeAwarded: false, comboCount: 0 };
    }

    this.inspectedDefectIds.add(id);
    this.totalDefectsIdentified += 1;
    this.comboCount = this.comboRemainingMs > 0 ? Math.min(5, this.comboCount + 1) : 1;
    this.comboRemainingMs = this.comboWindowMs;
    const multiplier = 1 + (this.comboCount - 1) * 0.25;
    const points = Math.round(this.scoring.defect * multiplier);
    const extraLifeAwarded = this.addScore(points);
    return { awarded: true, points, extraLifeAwarded, comboCount: this.comboCount };
  }

  public activatePowerUp(
    id: string,
    type: PowerUpType,
  ): { activated: boolean; lifeRestored: boolean; bannerText: string } {
    if (this.consumedPowerUpIds.has(id) || this.isGameOver || this.isLevelComplete) {
      return { activated: false, lifeRestored: false, bannerText: '' };
    }

    if (type === 'mega_mullet' && this.megaMulletMode) {
      return { activated: false, lifeRestored: false, bannerText: '' };
    }

    this.consumedPowerUpIds.add(id);
    const spec = POWER_UP_SPECS[type];
    let lifeRestored = false;

    if (spec.restoresLife > 0 && this.lives < this.maxLives) {
      this.lives = Math.min(this.maxLives, this.lives + spec.restoresLife);
      lifeRestored = true;
    }

    if (spec.durationMs > 0) {
      this.activePowerUp = {
        type,
        remainingMs: spec.durationMs,
        durationMs: spec.durationMs,
      };
    }

    return { activated: true, lifeRestored, bannerText: spec.bannerText };
  }

  public hasMegaMullet(): boolean {
    return this.megaMulletMode || this.activePowerUp?.type === 'mega_mullet';
  }

  public getSpeedMultiplier(): number {
    const powerUpMult = this.activePowerUp
      ? POWER_UP_SPECS[this.activePowerUp.type].speedMultiplier
      : 1;
    if (!this.megaMulletMode) return powerUpMult;
    return Math.max(powerUpMult, POWER_UP_SPECS.mega_mullet.speedMultiplier);
  }

  public getJumpMultiplier(): number {
    const powerUpMult = this.activePowerUp
      ? POWER_UP_SPECS[this.activePowerUp.type].jumpMultiplier
      : 1;
    if (!this.megaMulletMode) return powerUpMult;
    return Math.max(powerUpMult, POWER_UP_SPECS.mega_mullet.jumpMultiplier);
  }

  public hasHazardShield(): boolean {
    if (this.megaMulletMode) return true;
    if (!this.activePowerUp) return false;
    return POWER_UP_SPECS[this.activePowerUp.type].grantsShield;
  }

  public isInvincible(): boolean {
    return this.invincibilityRemainingMs > 0 || this.hasHazardShield();
  }

  public applyDamage(fallOutOfBounds = false): DamageResult {
    if (this.isGameOver || this.isLevelComplete) {
      return {
        damaged: false,
        blockedByShield: false,
        gameOver: this.isGameOver,
        livesRemaining: this.lives,
      };
    }

    if (!fallOutOfBounds && this.hasHazardShield()) {
      return {
        damaged: false,
        blockedByShield: true,
        gameOver: false,
        livesRemaining: this.lives,
      };
    }

    if (!fallOutOfBounds && this.invincibilityRemainingMs > 0) {
      return {
        damaged: false,
        blockedByShield: false,
        gameOver: false,
        livesRemaining: this.lives,
      };
    }

    this.tookDamageThisLevel = true;
    this.comboCount = 0;
    this.comboRemainingMs = 0;
    this.activePowerUp = null;
    this.lives = Math.max(0, this.lives - 1);
    this.invincibilityRemainingMs = this.lives > 0 ? this.livesConfig.respawnInvincibilityMs : 0;

    if (this.lives === 0) {
      this.isGameOver = true;
    }

    return {
      damaged: true,
      blockedByShield: false,
      gameOver: this.isGameOver,
      livesRemaining: this.lives,
    };
  }

  public handleTimeExpired(): DamageResult {
    this.tookDamageThisLevel = true;
    this.comboCount = 0;
    this.comboRemainingMs = 0;
    this.activePowerUp = null;
    this.lives = Math.max(0, this.lives - 1);
    this.activePowerUp = null;
    this.invincibilityRemainingMs = this.lives > 0 ? this.livesConfig.respawnInvincibilityMs : 0;

    if (this.lives > 0) {
      this.timeRemainingMs = this.levelTimeLimitMs;
    } else {
      this.isGameOver = true;
    }

    return {
      damaged: true,
      blockedByShield: false,
      gameOver: this.isGameOver,
      livesRemaining: this.lives,
    };
  }

  public addSpawnedDefect(): void {
    this.totalDefectsInLevel += 1;
    this.extraRequiredDefects += 1;
  }

  public canReleaseHoldPoint(): HoldPointCheck {
    if (!this.currentLevel) {
      return { allowed: false, missingClipboards: 0, missingDefects: 0 };
    }
    const missingClipboards = Math.max(
      0,
      this.currentLevel.holdPoint.requiredClipboards - this.collectedClipboardIds.size,
    );
    const missingDefects = Math.max(
      0,
      this.currentLevel.holdPoint.requiredDefects +
        this.extraRequiredDefects -
        this.inspectedDefectIds.size,
    );
    return {
      allowed: missingClipboards === 0 && missingDefects === 0,
      missingClipboards,
      missingDefects,
    };
  }

  public releaseHoldPoint(): LevelCompletionSummary | null {
    if (!this.currentLevel || this.isLevelComplete || this.isGameOver) {
      return null;
    }
    const check = this.canReleaseHoldPoint();
    if (!check.allowed) {
      return null;
    }

    this.isLevelComplete = true;
    this.levelsCompleted += 1;

    const summary = calculateLevelCompletionSummary(
      {
        levelNumber: this.currentLevel.number,
        levelName: this.currentLevel.name,
        levelScoreEarnedDuringPlay: this.levelScoreEarned,
        scoreBeforeLevelComplete: this.score,
        timeRemainingMs: this.timeRemainingMs,
        clipboardsCollected: this.collectedClipboardIds.size,
        totalClipboards: this.totalClipboardsInLevel,
        defectsIdentified: this.inspectedDefectIds.size,
        totalDefects: this.totalDefectsInLevel,
        tookDamage: this.tookDamageThisLevel,
      },
      this.scoring,
    );

    this.addScore(summary.totalLevelBonus);
    return {
      ...summary,
      newTotalScore: this.score,
    };
  }

  public advanceToNextLevel(totalCampaignLevels: number): {
    completedCampaign: boolean;
    nextLevelIndex: number;
    loopCount: number;
  } {
    const nextIndex = this.currentLevelIndex + 1;
    if (nextIndex >= totalCampaignLevels) {
      this.arcadeModeUnlocked = true;
      this.currentLevelIndex = 0;
      this.loopCount += 1;
      return {
        completedCampaign: true,
        nextLevelIndex: this.currentLevelIndex,
        loopCount: this.loopCount,
      };
    }

    this.currentLevelIndex = nextIndex;
    return {
      completedCampaign: false,
      nextLevelIndex: this.currentLevelIndex,
      loopCount: this.loopCount,
    };
  }

  public getClipboardsCollectedCount(): number {
    return this.collectedClipboardIds.size;
  }

  public getTotalClipboardsInLevel(): number {
    return this.totalClipboardsInLevel;
  }

  public getDefectsIdentifiedCount(): number {
    return this.inspectedDefectIds.size;
  }

  public getRequiredDefectsCount(): number {
    return (this.currentLevel?.holdPoint.requiredDefects ?? 0) + this.extraRequiredDefects;
  }

  public getTotalDefectsInLevel(): number {
    return this.totalDefectsInLevel;
  }

  private addScore(points: number): boolean {
    if (points <= 0) return false;
    this.score += points;
    this.levelScoreEarned += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }

    let extraLifeAwarded = false;
    while (this.nextExtraLifeIndex < this.livesConfig.extraLifeThresholds.length) {
      const threshold = this.livesConfig.extraLifeThresholds[this.nextExtraLifeIndex];
      if (threshold === undefined || this.score < threshold) {
        break;
      }
      this.nextExtraLifeIndex += 1;
      if (this.lives < this.maxLives) {
        this.lives += 1;
        extraLifeAwarded = true;
      }
    }

    return extraLifeAwarded;
  }
}
