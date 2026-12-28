import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './core/config.ts';
import { BootScene } from './scenes/BootScene.ts';
import { GameOverScene } from './scenes/GameOverScene.ts';
import { GameScene } from './scenes/GameScene.ts';
import { HighScoreScene } from './scenes/HighScoreScene.ts';
import { HudScene } from './scenes/HudScene.ts';
import { InstructionsScene } from './scenes/InstructionsScene.ts';
import { LevelCompleteScene } from './scenes/LevelCompleteScene.ts';
import { LevelIntroScene } from './scenes/LevelIntroScene.ts';
import { PauseScene } from './scenes/PauseScene.ts';
import { PreloadScene } from './scenes/PreloadScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#10222f',
  pixelArt: false,
  antialias: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 1050 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    TitleScene,
    InstructionsScene,
    LevelIntroScene,
    GameScene,
    HudScene,
    PauseScene,
    LevelCompleteScene,
    GameOverScene,
    HighScoreScene,
  ],
};

const game = new Phaser.Game(config);

// Expose minimal read-only debug/test hook for E2E verification without coupling game logic
(window as unknown as { __HOLD_POINT_HAVOC__?: Phaser.Game }).__HOLD_POINT_HAVOC__ = game;
