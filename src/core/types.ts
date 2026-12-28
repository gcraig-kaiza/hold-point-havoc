export type BackgroundTheme =
  | 'scaffold_yard'
  | 'highrise_crane'
  | 'bridge_river'
  | 'final_pour';

export type PlatformType = 'steel_beam' | 'scaffolding' | 'unstable';

export type MovingPlatformType = 'lift' | 'suspended';

export type HazardType =
  | 'rolling_pipe'
  | 'wheelbarrow'
  | 'falling_spanner'
  | 'crane_load'
  | 'concrete_drip'
  | 'excavator'
  | 'loose_scaffold'
  | 'magpie'
  | 'portaloo'
  | 'leaf_blower';

export type CollectibleType = 'clipboard' | 'certificate' | 'hard_hat';

export type PowerUpType =
  | 'iced_coffee'
  | 'sausage_roll'
  | 'steel_boots'
  | 'golden_clipboard'
  | 'mega_mullet'
  | 'bunnings_snag'
  | 'duct_tape'
  | 'beer';

export type DefectKind =
  | 'cracked_concrete'
  | 'missing_bolts'
  | 'exposed_rebar'
  | 'misaligned_beam'
  | 'missing_record'
  | 'dodgy_grout';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface PlatformDef {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly type: PlatformType;
  readonly collapseDelayMs?: number;
  readonly respawnDelayMs?: number;
}

export interface LadderDef {
  readonly id: string;
  readonly x: number;
  readonly topY: number;
  readonly bottomY: number;
  readonly width?: number;
}

export interface MovingPlatformDef {
  readonly id: string;
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
  readonly width: number;
  readonly height: number;
  readonly speed: number;
  readonly type: MovingPlatformType;
  readonly pauseMs?: number;
}

export interface HazardDef {
  readonly id: string;
  readonly type: HazardType;
  readonly x: number;
  readonly y: number;
  readonly minX?: number;
  readonly maxX?: number;
  readonly minY?: number;
  readonly maxY?: number;
  readonly speed: number;
  readonly direction?: 1 | -1;
  readonly intervalMs?: number;
  readonly warningMs?: number;
  readonly swingRadius?: number;
  readonly swingAngleDeg?: number;
  readonly width?: number;
  readonly height?: number;
  readonly minLoop?: number;
}

export interface CollectibleDef {
  readonly id: string;
  readonly type: CollectibleType;
  readonly x: number;
  readonly y: number;
}

export interface DefectDef {
  readonly id: string;
  readonly kind: DefectKind;
  readonly x: number;
  readonly y: number;
  readonly comment: string;
}

export interface PowerUpDef {
  readonly id: string;
  readonly type: PowerUpType;
  readonly x: number;
  readonly y: number;
}

export interface HoldPointDef {
  readonly x: number;
  readonly y: number;
  readonly requiredClipboards: number;
  readonly requiredDefects: number;
}

export interface NpcPlacement {
  readonly role: 'deadline_dave' | 'bodgy_bruce' | 'clipboard_kev' | 'safety_shazza' | 'concrete_col';
  readonly x: number;
  readonly y: number;
}

export interface LevelDefinition {
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly subtitle: string;
  readonly backgroundTheme: BackgroundTheme;
  readonly playerSpawn: Point;
  readonly holdPoint: HoldPointDef;
  readonly timeLimitSeconds: number;
  readonly newHazardsIntro: readonly string[];
  readonly platforms: readonly PlatformDef[];
  readonly ladders: readonly LadderDef[];
  readonly movingPlatforms: readonly MovingPlatformDef[];
  readonly hazards: readonly HazardDef[];
  readonly collectibles: readonly CollectibleDef[];
  readonly defects: readonly DefectDef[];
  readonly powerUps: readonly PowerUpDef[];
  readonly npcs: readonly NpcPlacement[];
}

export interface LevelCompletionSummary {
  readonly levelNumber: number;
  readonly levelName: string;
  readonly levelScore: number;
  readonly timeRemainingSeconds: number;
  readonly timeBonus: number;
  readonly clipboardsCollected: number;
  readonly totalClipboards: number;
  readonly allClipboardsBonus: number;
  readonly defectsIdentified: number;
  readonly totalDefects: number;
  readonly allDefectsBonus: number;
  readonly tookDamage: boolean;
  readonly noDamageBonus: number;
  readonly totalLevelBonus: number;
  readonly newTotalScore: number;
  readonly message: string;
}
