import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';

export class HighScoreScene extends Phaser.Scene {
  constructor() {
    super('HighScoreScene');
  }

  public create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(GAME_WIDTH / 2, 46, 'HALL OF LEGENDS', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 78, 'TOP 10 QUALITY INSPECTORS', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#38bdf8',
      })
      .setOrigin(0.5);

    this.add
      .rectangle(GAME_WIDTH / 2, 266, 520, 326, 0x172b3a)
      .setStrokeStyle(2, 0x334155);

    this.add
      .text(280, 118, 'RANK     INIT      SCORE        LVL', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f97316',
      });

    const scores = gameContext.saveData.highScores;
    scores.forEach((entry, index) => {
      const rank = `${index + 1}.`.padEnd(8, ' ');
      const init = entry.initials.padEnd(9, ' ');
      const scoreStr = formatScore(entry.score).padEnd(12, ' ');
      const lvl = `L${entry.highestLevel}`;
      this.add.text(280, 148 + index * 27, `${rank} ${init} ${scoreStr} ${lvl}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: index === 0 ? '#ffbd3e' : '#fdf4db',
      });
    });

    const backBg = this.add
      .rectangle(GAME_WIDTH / 2, 476, 220, 42, 0xf97316)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(GAME_WIDTH / 2, 476, 'BACK TO TITLE', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    backBg.on('pointerdown', () => {
      gameContext.sound.playSfx('uiClick');
      this.scene.start('TitleScene');
    });

    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('TitleScene'));
    this.input.keyboard?.once('keydown-SPACE', () => this.scene.start('TitleScene'));
  }
}
