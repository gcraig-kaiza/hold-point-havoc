import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { getDifficultySettings } from '../core/difficulty.ts';
import { gameContext } from '../game/gameContext.ts';
import { getLevelByIndex } from '../levels/index.ts';

export class LevelIntroScene extends Phaser.Scene {
  constructor() {
    super('LevelIntroScene');
  }

  public create(): void {
    const session = gameContext.session;
    const level = getLevelByIndex(session.currentLevelIndex);
    const diff = getDifficultySettings(session.loopCount);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(
        GAME_WIDTH / 2,
        66,
        session.loopCount > 0
          ? `LEVEL ${level.number}  (${diff.label})`
          : `LEVEL ${level.number} OF 4`,
        {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#f97316',
        },
      )
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 108, level.name.toUpperCase(), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 148, level.subtitle, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        color: '#94a3b8',
      })
      .setOrigin(0.5);

    // Two side-by-side briefing cards in widescreen
    this.add
      .rectangle(270, 276, 360, 156, 0x172b3a)
      .setStrokeStyle(2, 0x334155);
    this.add
      .text(270, 218, 'HOLD POINT REQUIREMENTS', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0.5);

    const bestTimeSec =
      gameContext.saveData.stats.bestLevelTimeRemainingSec?.[level.id];
    const reqLines = [
      `• Quality Clipboards : ${level.holdPoint.requiredClipboards} required`,
      `• Defect Inspections : ${level.holdPoint.requiredDefects} required`,
      `• Time Limit         : ${Math.round(level.timeLimitSeconds * diff.timeLimitMultiplier)}s`,
      ...(bestTimeSec !== undefined ? [`• Best Time Left     : ${bestTimeSec}s`] : []),
    ];
    this.add
      .text(270, 282, reqLines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#fdf4db',
        lineSpacing: 10,
      })
      .setOrigin(0.5);

    this.add
      .rectangle(690, 276, 360, 156, 0x172b3a)
      .setStrokeStyle(2, 0x334155);
    this.add
      .text(690, 218, 'SITE BRIEFING', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.add
      .text(690, 282, level.newHazardsIntro.map((h) => `• ${h}`).join('\n'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        color: '#e2e8f0',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5);

    const startBtn = this.add
      .rectangle(GAME_WIDTH / 2, 434, 260, 48, 0xf97316)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(GAME_WIDTH / 2, 434, 'START INSPECTION  →', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    const launch = (): void => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      this.scene.start('GameScene');
    };

    startBtn.on('pointerdown', launch);
    this.input.keyboard?.once('keydown-SPACE', launch);
    this.input.keyboard?.once('keydown-ENTER', launch);
  }
}
