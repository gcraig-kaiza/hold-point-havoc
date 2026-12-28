import { SoundEngine } from '../audio/soundEngine.ts';
import { GameSession } from '../core/gameSession.ts';
import {
  getTopScore,
  insertHighScore,
  loadSaveData,
  persistSaveData,
  type SaveData,
} from '../core/persistence.ts';

export class GameContext {
  public saveData: SaveData;
  public readonly session: GameSession;
  public readonly sound: SoundEngine;

  constructor() {
    this.saveData = loadSaveData();
    this.session = new GameSession(getTopScore(this.saveData.highScores));
    this.session.arcadeModeUnlocked = this.saveData.stats.arcadeUnlocked;
    this.sound = new SoundEngine(this.saveData.audio);
  }

  public save(): void {
    persistSaveData(this.saveData);
  }

  public updateAudioSettings(partial: Partial<SaveData['audio']>): void {
    this.saveData = {
      ...this.saveData,
      audio: { ...this.saveData.audio, ...partial },
    };
    this.sound.updateSettings(this.saveData.audio);
    this.save();
  }

  public toggleCrt(): boolean {
    const next = !this.saveData.visual.crtEnabled;
    this.saveData = {
      ...this.saveData,
      visual: { ...this.saveData.visual, crtEnabled: next },
    };
    this.save();
    return next;
  }

  public recordRunStats(highestLevelReached: number): void {
    this.saveData = {
      ...this.saveData,
      stats: {
        gamesPlayed: this.saveData.stats.gamesPlayed + 1,
        totalDefectsIdentified:
          this.saveData.stats.totalDefectsIdentified + this.session.totalDefectsIdentified,
        totalClipboardsCollected:
          this.saveData.stats.totalClipboardsCollected + this.session.totalClipboardsCollected,
        highestLevelReached: Math.max(
          this.saveData.stats.highestLevelReached,
          highestLevelReached,
        ),
        arcadeUnlocked:
          this.saveData.stats.arcadeUnlocked || this.session.arcadeModeUnlocked,
        bestLevelTimeRemainingSec: this.saveData.stats.bestLevelTimeRemainingSec ?? {},
      },
    };
    this.save();
  }

  public recordLevelBestTime(levelId: string, timeRemainingSeconds: number): boolean {
    const existing = this.saveData.stats.bestLevelTimeRemainingSec ?? {};
    const prev = existing[levelId];
    const clean = Math.max(0, Math.floor(timeRemainingSeconds));
    if (prev !== undefined && clean <= prev) {
      return false;
    }
    this.saveData = {
      ...this.saveData,
      stats: {
        ...this.saveData.stats,
        bestLevelTimeRemainingSec: {
          ...existing,
          [levelId]: clean,
        },
      },
    };
    this.save();
    return true;
  }

  public submitHighScore(initials: string, score: number, highestLevel: number): void {
    const updated = insertHighScore(
      { initials, score, highestLevel },
      this.saveData.highScores,
    );
    this.saveData = {
      ...this.saveData,
      highScores: updated,
    };
    this.session.highScore = getTopScore(updated);
    this.save();
  }
}

export const gameContext = new GameContext();
