import Phaser from 'phaser';
import { GAME_WIDTH, HUD_HEIGHT } from '../core/config.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';
import { getLevelByIndex } from '../levels/index.ts';

export class HudScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private hiText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private reqText!: Phaser.GameObjects.Text;
  private powerUpText!: Phaser.GameObjects.Text;
  private powerUpBarBg!: Phaser.GameObjects.Rectangle;
  private powerUpBarFill!: Phaser.GameObjects.Rectangle;
  private lastWarningSecond = -1;

  constructor() {
    super('HudScene');
  }

  public create(): void {
    this.lastWarningSecond = -1;

    this.add
      .rectangle(GAME_WIDTH / 2, HUD_HEIGHT / 2, GAME_WIDTH, HUD_HEIGHT, 0x10222f)
      .setStrokeStyle(2, 0x334155);

    this.scoreText = this.add
      .text(18, HUD_HEIGHT / 2, 'SCORE 000000', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0, 0.5);

    this.hiText = this.add
      .text(158, HUD_HEIGHT / 2, 'HI 000000', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#94a3b8',
      })
      .setOrigin(0, 0.5);

    this.levelText = this.add
      .text(274, HUD_HEIGHT / 2, 'LVL 1', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#38bdf8',
      })
      .setOrigin(0, 0.5);

    this.livesText = this.add
      .text(350, HUD_HEIGHT / 2, 'LIVES: ♥♥♥', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f97316',
      })
      .setOrigin(0, 0.5);

    this.reqText = this.add
      .text(478, HUD_HEIGHT / 2, 'CB:0/0  DEF:0/0', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#fdf4db',
      })
      .setOrigin(0, 0.5);

    this.powerUpText = this.add
      .text(644, HUD_HEIGHT / 2 - 4, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#22c55e',
      })
      .setOrigin(0, 0.5);

    this.powerUpBarBg = this.add
      .rectangle(644, HUD_HEIGHT / 2 + 10, 110, 4, 0x0f172a)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.powerUpBarFill = this.add
      .rectangle(644, HUD_HEIGHT / 2 + 10, 110, 4, 0x22c55e)
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.timeText = this.add
      .text(856, HUD_HEIGHT / 2, 'TIME 100', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(1, 0.5);

    const pauseBg = this.add
      .rectangle(912, HUD_HEIGHT / 2, 72, 28, 0x172b3a)
      .setStrokeStyle(1.5, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const pauseLbl = this.add
      .text(912, HUD_HEIGHT / 2, 'PAUSE', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    pauseBg.on('pointerover', () => {
      pauseBg.setScale(1.04);
      pauseLbl.setScale(1.04);
    });
    pauseBg.on('pointerout', () => {
      pauseBg.setScale(1);
      pauseLbl.setScale(1);
    });
    pauseBg.on('pointerdown', () => {
      if (this.scene.isActive('GameScene') && !gameContext.session.isPaused) {
        this.scene.get('GameScene').events.emit('request-pause');
      }
    });
  }

  public update(): void {
    const s = gameContext.session;
    const level = getLevelByIndex(s.currentLevelIndex);

    this.scoreText.setText(`SCORE ${formatScore(s.score)}`);
    this.hiText.setText(`HI ${formatScore(s.highScore)}`);
    this.levelText.setText(s.loopCount > 0 ? `L${level.number}+${s.loopCount}` : `LVL ${level.number}`);

    const sec = Math.ceil(s.timeRemainingMs / 1000);
    this.timeText.setText(`TIME ${sec.toString().padStart(3, '0')}`);
    if (sec <= 15) {
      this.timeText.setColor('#ef4444');
      if (sec > 0 && sec !== this.lastWarningSecond && !s.isEffectivelyPaused()) {
        this.lastWarningSecond = sec;
        gameContext.sound.playSfx('timerWarning');
      }
    } else if (sec <= 30) {
      this.timeText.setColor('#ffbd3e');
    } else {
      this.timeText.setColor('#fdf4db');
    }

    const hearts = '♥'.repeat(Math.max(0, s.lives));
    this.livesText.setText(`LIVES:${hearts || '0'}`);

    const cb = s.getClipboardsCollectedCount();
    const cbReq = level.holdPoint.requiredClipboards;
    const def = s.getDefectsIdentifiedCount();
    const defReq = level.holdPoint.requiredDefects;
    this.reqText.setText(`CB:${cb}/${cbReq}  DEF:${def}/${defReq}`);
    this.reqText.setColor(cb >= cbReq && def >= defReq ? '#22c55e' : '#fdf4db');

    if (s.activePowerUp) {
      const rem = (s.activePowerUp.remainingMs / 1000).toFixed(1);
      const shortName = s.activePowerUp.type.replace('_', ' ').toUpperCase().slice(0, 12);
      const ratio = Math.max(
        0,
        Math.min(1, s.activePowerUp.remainingMs / Math.max(1, s.activePowerUp.durationMs)),
      );
      this.powerUpText.setText(`${shortName} ${rem}s`);
      this.powerUpBarBg.setVisible(true);
      this.powerUpBarFill.setVisible(true).setDisplaySize(110 * ratio, 4);
    } else {
      this.powerUpText.setText('');
      this.powerUpBarBg.setVisible(false);
      this.powerUpBarFill.setVisible(false);
    }
  }
}
