import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { gameContext } from '../game/gameContext.ts';

export class PauseScene extends Phaser.Scene {
  private soundText!: Phaser.GameObjects.Text;
  private crtText!: Phaser.GameObjects.Text;

  constructor() {
    super('PauseScene');
  }

  public create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.78);

    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 340, 340, 0x172b3a)
      .setStrokeStyle(3, 0xf97316);

    this.add
      .text(GAME_WIDTH / 2, 134, 'SMOKO BREAK (PAUSED)', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.createBtn(GAME_WIDTH / 2, 188, 'RESUME', 0x16a34a, () => {
      this.resumeGame();
    });

    this.createBtn(GAME_WIDTH / 2, 238, 'RESTART GAME', 0xf97316, () => {
      gameContext.sound.playSfx('uiClick');
      this.scene.stop('HudScene');
      this.scene.stop('GameScene');
      gameContext.session.startNewGame(
        gameContext.session.arcadeLoopActive,
        gameContext.session.highScore,
      );
      this.scene.start('LevelIntroScene');
    });

    const soundLabel = (): string =>
      gameContext.saveData.audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.soundText = this.createBtn(GAME_WIDTH / 2, 288, soundLabel(), 0x1e293b, () => {
      gameContext.updateAudioSettings({ muted: !gameContext.saveData.audio.muted });
      this.soundText.setText(soundLabel());
      gameContext.sound.playSfx('uiClick');
    });

    const crtLabel = (): string =>
      gameContext.saveData.visual.crtEnabled ? 'CRT SCANLINES: ON' : 'CRT SCANLINES: OFF';
    this.crtText = this.createBtn(GAME_WIDTH / 2, 338, crtLabel(), 0x1e293b, () => {
      gameContext.toggleCrt();
      this.crtText.setText(crtLabel());
      this.scene.get('GameScene').events.emit('crt-toggled');
      gameContext.sound.playSfx('uiClick');
    });

    this.createBtn(GAME_WIDTH / 2, 388, 'RETURN TO TITLE', 0x7f1d1d, () => {
      gameContext.sound.playSfx('uiClick');
      gameContext.sound.stopMusic();
      this.scene.stop('HudScene');
      this.scene.stop('GameScene');
      this.scene.start('TitleScene');
    });

    const onEsc = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        e.preventDefault();
        this.resumeGame();
      }
    };
    window.addEventListener('keydown', onEsc);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', onEsc);
    });
  }

  private resumeGame(): void {
    gameContext.sound.playSfx('uiClick');
    gameContext.session.resume();
    gameContext.sound.startMusic();
    this.scene.resume('GameScene');
    this.scene.stop('PauseScene');
  }

  private createBtn(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const bg = this.add
      .rectangle(x, y, 250, 38, color)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);
    bg.on('pointerover', () => {
      bg.setScale(1.03);
      txt.setScale(1.03);
    });
    bg.on('pointerout', () => {
      bg.setScale(1);
      txt.setScale(1);
    });
    bg.on('pointerdown', onClick);
    return txt;
  }
}
