import Phaser from 'phaser';
import { gameContext } from '../game/gameContext.ts';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    // Pause game timer & music automatically when browser tab becomes hidden
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        const hidden = document.hidden;
        gameContext.session.setTabHidden(hidden);
        if (hidden) {
          gameContext.sound.stopMusic();
        } else if (
          this.scene.isActive('GameScene') &&
          !gameContext.session.isEffectivelyPaused()
        ) {
          gameContext.sound.startMusic();
        }
      });
    }

    this.scene.start('PreloadScene');
  }
}
