import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';

export class TitleScene extends Phaser.Scene {
  private bazza!: Phaser.GameObjects.Sprite;
  private soundBtnText!: Phaser.GameObjects.Text;
  private crtBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    gameContext.sound.stopMusic();

    // Smooth atmospheric sky backdrop
    if (!this.textures.exists('title-bg')) {
      const tex = this.textures.createCanvas('title-bg', GAME_WIDTH, GAME_HEIGHT);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        grad.addColorStop(0, '#0c1926');
        grad.addColorStop(0.55, '#173647');
        grad.addColorStop(1, '#26525e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        const glow = ctx.createRadialGradient(720, 260, 20, 720, 260, 230);
        glow.addColorStop(0, 'rgba(249, 115, 22, 0.25)');
        glow.addColorStop(0.6, 'rgba(251, 191, 36, 0.12)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        tex.refresh();
      }
    }
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'title-bg');

    const g = this.add.graphics();
    // Industrial floor + steel girder
    g.fillStyle(0x14202e, 1).fillRect(0, 446, GAME_WIDTH, 94);
    g.fillStyle(0xf97316, 1).fillRect(0, 442, GAME_WIDTH, 6);

    // Top Assure badge
    this.add
      .rectangle(160, 38, 250, 32, 0x172b3a)
      .setStrokeStyle(2, 0xffbd3e);
    this.add
      .text(160, 38, 'ASSURE // QUALITY, SORTED.', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH - 36,
        38,
        `HIGH SCORE: ${formatScore(gameContext.session.highScore)}`,
        {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fdf4db',
        },
      )
      .setOrigin(1, 0.5);

    // Left hero column: Title + Tagline + Buttons
    this.add.text(56, 86, 'HOLD POINT', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '52px',
      fontStyle: 'bold',
      color: '#ffbd3e',
      stroke: '#252831',
      strokeThickness: 8,
    });

    this.add.text(56, 140, 'HAVOC', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '60px',
      fontStyle: 'bold',
      color: '#f97316',
      stroke: '#252831',
      strokeThickness: 8,
    });

    this.add.text(58, 212, 'ZERO DEFECTS. FULL MULLET.', {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#38bdf8',
    });

    this.add.text(
      58,
      238,
      "Deadline Dave's ready to pour. Grab your clipboard, spot Bodgy Bruce's work, and release the hold point.",
      {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        color: '#e2e8f0',
        wordWrap: { width: 440 },
      },
    );

    // Primary CTA
    this.createMenuButton(196, 322, 276, 46, 'PRESS START, LEGEND  →', 0xf97316, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });

    let btnY = 382;
    if (gameContext.session.arcadeModeUnlocked) {
      this.createMenuButton(196, btnY, 276, 38, 'ARCADE LOOP MODE', 0x0284c7, () => {
        gameContext.sound.unlock();
        gameContext.sound.playSfx('uiClick');
        gameContext.session.startNewGame(true, gameContext.session.highScore);
        this.scene.start('LevelIntroScene');
      });
      btnY += 46;
    }

    this.createMenuButton(124, btnY, 132, 36, 'HIGH SCORES', 0x172b3a, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      this.scene.start('HighScoreScene');
    });

    this.createMenuButton(268, btnY, 132, 36, 'HOW TO PLAY', 0x172b3a, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      this.scene.start('InstructionsScene');
    });

    // Right showcase: High-res Hero Bazza standing on a steel beam + collectibles
    this.add.tileSprite(720, 366, 280, 18, 'plat-steel_beam');
    this.bazza = this.add.sprite(720, 232, 'bazza-hero');
    this.tweens.add({
      targets: this.bazza,
      y: 224,
      duration: 950,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    this.add.sprite(596, 338, 'item-clipboard');
    this.add.sprite(844, 338, 'pu-sausage_roll');

    const insertSmoko = this.add
      .text(720, 404, 'INSERT SMOKO TO CONTINUE', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffebad',
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: insertSmoko,
      alpha: 0.25,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Bottom toggles & legend
    const soundLabel = (): string =>
      gameContext.saveData.audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
    const crtLabel = (): string =>
      gameContext.saveData.visual.crtEnabled ? 'CRT: ON' : 'CRT: OFF';

    this.soundBtnText = this.createSmallToggle(126, 492, soundLabel(), () => {
      gameContext.sound.unlock();
      gameContext.updateAudioSettings({ muted: !gameContext.saveData.audio.muted });
      this.soundBtnText.setText(soundLabel());
      gameContext.sound.playSfx('uiClick');
    });

    this.crtBtnText = this.createSmallToggle(276, 492, crtLabel(), () => {
      gameContext.sound.unlock();
      gameContext.toggleCrt();
      this.crtBtnText.setText(crtLabel());
      gameContext.sound.playSfx('uiClick');
    });

    this.add
      .text(GAME_WIDTH - 36, 492, 'MOVE: ARROWS / WASD   |   JUMP: SPACE   |   INSPECT: E', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#cbd5e1',
      })
      .setOrigin(1, 0.5);

    this.input.keyboard?.once('keydown-SPACE', () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });
  }

  public update(): void {}

  private createMenuButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    onClick: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, fillColor)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    bg.on('pointerover', () => bg.setScale(1.03));
    bg.on('pointerout', () => bg.setScale(1));
    bg.on('pointerdown', onClick);
  }

  private createSmallToggle(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const bg = this.add
      .rectangle(x, y, 134, 30, 0x172b3a)
      .setStrokeStyle(1.5, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    bg.on('pointerdown', onClick);
    return txt;
  }
}
