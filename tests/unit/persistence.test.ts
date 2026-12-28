import { describe, expect, it } from 'vitest';
import {
  createDefaultSaveData,
  insertHighScore,
  loadSaveData,
  MAX_HIGH_SCORES,
  parseSaveData,
  persistSaveData,
  qualifiesForHighScore,
  type StorageLike,
} from '../../src/core/persistence.ts';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('Persistence & High Scores', () => {
  it('gracefully falls back on corrupted JSON or mismatched save version', () => {
    const defaults = createDefaultSaveData();
    expect(parseSaveData('{not-json')).toEqual(defaults);
    expect(parseSaveData(JSON.stringify({ version: 999, highScores: [] }))).toEqual(defaults);
  });

  it('orders high scores descending, caps at 10, and normalizes initials', () => {
    let table = createDefaultSaveData().highScores;
    expect(qualifiesForHighScore(15000, table)).toBe(true);
    expect(qualifiesForHighScore(0, table)).toBe(false);

    for (let i = 0; i < 8; i++) {
      table = insertHighScore(
        { initials: `p${i}`, score: 2000 + i * 2000, highestLevel: 3 },
        table,
      );
    }

    expect(table.length).toBe(MAX_HIGH_SCORES);
    expect(table[0]!.score).toBeGreaterThanOrEqual(table[1]!.score);
    expect(table[0]!.initials).toBe('P7X');
  });

  it('persists and reloads save data via storage adapter', () => {
    const storage = new MemoryStorage();
    const save = {
      ...createDefaultSaveData(),
      audio: { sfxVolume: 0.4, musicVolume: 0.2, muted: true },
    };
    persistSaveData(save, storage);
    const loaded = loadSaveData(storage);
    expect(loaded.audio).toEqual({ sfxVolume: 0.4, musicVolume: 0.2, muted: true });
  });
});
