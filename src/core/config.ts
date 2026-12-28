export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const HUD_HEIGHT = 44;
export const PLAY_TOP = 44;
export const PLAY_BOTTOM = 540;
export const PLAY_HEIGHT = PLAY_BOTTOM - PLAY_TOP;

export interface ScoringConfig {
  readonly clipboard: number;
  readonly defect: number;
  readonly certificate: number;
  readonly hardHat: number;
  readonly levelComplete: number;
  readonly timeBonusPerSecond: number;
  readonly allClipboardsBonus: number;
  readonly allDefectsBonus: number;
  readonly noDamageBonus: number;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  clipboard: 100,
  defect: 250,
  certificate: 500,
  hardHat: 1000,
  levelComplete: 1000,
  timeBonusPerSecond: 10,
  allClipboardsBonus: 500,
  allDefectsBonus: 1000,
  noDamageBonus: 1000,
};

export interface LivesConfig {
  readonly initialLives: number;
  readonly maxLives: number;
  readonly extraLifeThresholds: readonly number[];
  readonly respawnInvincibilityMs: number;
}

export const DEFAULT_LIVES_CONFIG: LivesConfig = {
  initialLives: 1,
  maxLives: 5,
  extraLifeThresholds: [10000, 25000, 50000, 100000],
  respawnInvincibilityMs: 2200,
};

export interface PowerUpSpec {
  readonly durationMs: number;
  readonly speedMultiplier: number;
  readonly jumpMultiplier: number;
  readonly grantsShield: boolean;
  readonly restoresLife: number;
  readonly bannerText: string;
}

export const POWER_UP_SPECS = {
  iced_coffee: {
    durationMs: 8000,
    speedMultiplier: 1.4,
    jumpMultiplier: 1,
    grantsShield: false,
    restoresLife: 0,
    bannerText: "How good's smoko!",
  },
  sausage_roll: {
    durationMs: 0,
    speedMultiplier: 1,
    jumpMultiplier: 1,
    grantsShield: false,
    restoresLife: 1,
    bannerText: 'Sausage roll! +1 Life!',
  },
  steel_boots: {
    durationMs: 9000,
    speedMultiplier: 1,
    jumpMultiplier: 1.24,
    grantsShield: false,
    restoresLife: 0,
    bannerText: 'Steel-capped spring!',
  },
  golden_clipboard: {
    durationMs: 7500,
    speedMultiplier: 1.05,
    jumpMultiplier: 1,
    grantsShield: true,
    restoresLife: 0,
    bannerText: 'Golden Clipboard Shield!',
  },
  mega_mullet: {
    durationMs: 5000,
    speedMultiplier: 1.2,
    jumpMultiplier: 1.1,
    grantsShield: true,
    restoresLife: 0,
    bannerText: 'MEGA MULLET MODE! (5s)',
  },
  bunnings_snag: {
    durationMs: 7000,
    speedMultiplier: 1.22,
    jumpMultiplier: 1.18,
    grantsShield: false,
    restoresLife: 0,
    bannerText: 'Bunnings Snag! Onion-powered boost!',
  },
  duct_tape: {
    durationMs: 0,
    speedMultiplier: 1,
    jumpMultiplier: 1,
    grantsShield: false,
    restoresLife: 0,
    bannerText: 'Bodgy Bruce: "She\'ll be right!" (Defect spawned!)',
  },
  beer: {
    durationMs: 5000,
    speedMultiplier: 1,
    jumpMultiplier: 1,
    grantsShield: false,
    restoresLife: 0,
    bannerText: 'Warm tinnie! Controls reversed for 5s!',
  },
} as const satisfies Record<string, PowerUpSpec>;

export const PLAYER_MOVEMENT_CONFIG = {
  moveSpeed: 235,
  acceleration: 1750,
  deceleration: 2100,
  airAcceleration: 1300,
  airDeceleration: 900,
  gravityY: 1050,
  jumpVelocity: -465,
  jumpCutMultiplier: 0.48,
  climbSpeed: 155,
  coyoteTimeMs: 120,
  jumpBufferMs: 130,
  maxFallSpeed: 560,
  mulletGlideMaxFallSpeed: 110,
  spriteWidth: 52,
  spriteHeight: 68,
  hitboxWidth: 22,
  hitboxHeight: 52,
} as const;

export const PALETTE = {
  ink: 0x252831,
  cream: 0xffebad,
  gold: 0xffbd3e,
  rust: 0xbd582f,
  skin: 0xf8ad68,
  hair: 0x59332e,
  steel: 0x536777,
  bgDark: 0x10222f,
  bgPanel: 0x172b3a,
  assureOrange: 0xf97316,
  safetyYellow: 0xfacc15,
  dangerRed: 0xef4444,
  successGreen: 0x22c55e,
  cyanGlow: 0x38bdf8,
  white: 0xf8fafc,
} as const;
