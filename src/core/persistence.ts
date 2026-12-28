export const SAVE_STORAGE_KEY = 'hold_point_havoc_save_v1';
export const SAVE_DATA_VERSION = 1;
export const MAX_HIGH_SCORES = 10;

export interface HighScoreEntry {
  readonly initials: string;
  readonly score: number;
  readonly highestLevel: number;
  readonly achievedAt: string;
}

export interface AudioSettings {
  readonly sfxVolume: number;
  readonly musicVolume: number;
  readonly muted: boolean;
}

export interface VisualSettings {
  readonly crtEnabled: boolean;
  readonly showTouchControls: 'auto' | 'on' | 'off';
}

export interface LifetimeStats {
  readonly gamesPlayed: number;
  readonly totalDefectsIdentified: number;
  readonly totalClipboardsCollected: number;
  readonly highestLevelReached: number;
  readonly arcadeUnlocked: boolean;
  readonly bestLevelTimeRemainingSec?: Readonly<Record<string, number>>;
}

export interface SaveData {
  readonly version: number;
  readonly highScores: readonly HighScoreEntry[];
  readonly audio: AudioSettings;
  readonly visual: VisualSettings;
  readonly stats: LifetimeStats;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEFAULT_HIGH_SCORES: readonly HighScoreEntry[] = [
  { initials: 'BAZ', score: 12500, highestLevel: 4, achievedAt: '2026-01-01T00:00:00.000Z' },
  { initials: 'KEV', score: 9800, highestLevel: 4, achievedAt: '2026-01-01T00:00:00.000Z' },
  { initials: 'SHZ', score: 7500, highestLevel: 3, achievedAt: '2026-01-01T00:00:00.000Z' },
  { initials: 'DAV', score: 5200, highestLevel: 2, achievedAt: '2026-01-01T00:00:00.000Z' },
  { initials: 'COL', score: 3400, highestLevel: 2, achievedAt: '2026-01-01T00:00:00.000Z' },
  { initials: 'BRU', score: 1800, highestLevel: 1, achievedAt: '2026-01-01T00:00:00.000Z' },
];

export function createDefaultSaveData(): SaveData {
  return {
    version: SAVE_DATA_VERSION,
    highScores: [...DEFAULT_HIGH_SCORES],
    audio: {
      sfxVolume: 0.75,
      musicVolume: 0.45,
      muted: false,
    },
    visual: {
      crtEnabled: false,
      showTouchControls: 'auto',
    },
    stats: {
      gamesPlayed: 0,
      totalDefectsIdentified: 0,
      totalClipboardsCollected: 0,
      highestLevelReached: 1,
      arcadeUnlocked: false,
      bestLevelTimeRemainingSec: {},
    },
  };
}

export function sanitizeInitials(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return 'BAZ';
  return cleaned.slice(0, 3).padEnd(3, 'X');
}

function sanitizeBestTimes(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      result[k] = Math.floor(v);
    }
  }
  return result;
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function sanitizeHighScores(raw: unknown): HighScoreEntry[] {
  if (!Array.isArray(raw)) return [...DEFAULT_HIGH_SCORES];
  const valid: HighScoreEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.score !== 'number' || !Number.isFinite(obj.score) || obj.score < 0) continue;
    const highestLevel =
      typeof obj.highestLevel === 'number' && Number.isFinite(obj.highestLevel)
        ? Math.max(1, Math.floor(obj.highestLevel))
        : 1;
    valid.push({
      initials: sanitizeInitials(typeof obj.initials === 'string' ? obj.initials : 'BAZ'),
      score: Math.floor(obj.score),
      highestLevel,
      achievedAt:
        typeof obj.achievedAt === 'string' ? obj.achievedAt : new Date().toISOString(),
    });
  }

  return valid.sort((a, b) => b.score - a.score).slice(0, MAX_HIGH_SCORES);
}

export function parseSaveData(raw: string | null): SaveData {
  const defaults = createDefaultSaveData();
  if (!raw) return defaults;

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_DATA_VERSION) {
      return defaults;
    }

    const audioRaw = (parsed.audio ?? {}) as Record<string, unknown>;
    const visualRaw = (parsed.visual ?? {}) as Record<string, unknown>;
    const statsRaw = (parsed.stats ?? {}) as Record<string, unknown>;

    const showTouch =
      visualRaw.showTouchControls === 'on' ||
      visualRaw.showTouchControls === 'off' ||
      visualRaw.showTouchControls === 'auto'
        ? visualRaw.showTouchControls
        : 'auto';

    return {
      version: SAVE_DATA_VERSION,
      highScores: sanitizeHighScores(parsed.highScores),
      audio: {
        sfxVolume: clampUnit(audioRaw.sfxVolume, defaults.audio.sfxVolume),
        musicVolume: clampUnit(audioRaw.musicVolume, defaults.audio.musicVolume),
        muted: typeof audioRaw.muted === 'boolean' ? audioRaw.muted : false,
      },
      visual: {
        crtEnabled: typeof visualRaw.crtEnabled === 'boolean' ? visualRaw.crtEnabled : false,
        showTouchControls: showTouch,
      },
      stats: {
        gamesPlayed:
          typeof statsRaw.gamesPlayed === 'number' && statsRaw.gamesPlayed >= 0
            ? Math.floor(statsRaw.gamesPlayed)
            : 0,
        totalDefectsIdentified:
          typeof statsRaw.totalDefectsIdentified === 'number' &&
          statsRaw.totalDefectsIdentified >= 0
            ? Math.floor(statsRaw.totalDefectsIdentified)
            : 0,
        totalClipboardsCollected:
          typeof statsRaw.totalClipboardsCollected === 'number' &&
          statsRaw.totalClipboardsCollected >= 0
            ? Math.floor(statsRaw.totalClipboardsCollected)
            : 0,
        highestLevelReached:
          typeof statsRaw.highestLevelReached === 'number' && statsRaw.highestLevelReached >= 1
            ? Math.floor(statsRaw.highestLevelReached)
            : 1,
        arcadeUnlocked:
          typeof statsRaw.arcadeUnlocked === 'boolean' ? statsRaw.arcadeUnlocked : false,
        bestLevelTimeRemainingSec: sanitizeBestTimes(statsRaw.bestLevelTimeRemainingSec),
      },
    };
  } catch {
    return defaults;
  }
}

export function loadSaveData(storage?: StorageLike | null): SaveData {
  const target = storage ?? getBrowserStorage();
  if (!target) return createDefaultSaveData();
  try {
    return parseSaveData(target.getItem(SAVE_STORAGE_KEY));
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(data: SaveData, storage?: StorageLike | null): void {
  const target = storage ?? getBrowserStorage();
  if (!target) return;
  try {
    target.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function qualifiesForHighScore(
  score: number,
  table: readonly HighScoreEntry[],
): boolean {
  if (score <= 0) return false;
  if (table.length < MAX_HIGH_SCORES) return true;
  const lowest = table[table.length - 1];
  return lowest ? score > lowest.score : true;
}

export function insertHighScore(
  entry: Omit<HighScoreEntry, 'achievedAt'> & { achievedAt?: string },
  table: readonly HighScoreEntry[],
): HighScoreEntry[] {
  const normalized: HighScoreEntry = {
    initials: sanitizeInitials(entry.initials),
    score: Math.max(0, Math.floor(entry.score)),
    highestLevel: Math.max(1, Math.floor(entry.highestLevel)),
    achievedAt: entry.achievedAt ?? new Date().toISOString(),
  };

  return [...table, normalized]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HIGH_SCORES);
}

export function getTopScore(table: readonly HighScoreEntry[]): number {
  return table[0]?.score ?? 0;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}
