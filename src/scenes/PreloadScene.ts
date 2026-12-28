import Phaser from 'phaser';
import { generateAllGameTextures } from '../assets/pixelArtGenerator.ts';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  public create(): void {
    generateAllGameTextures(this);
    this.scene.start('TitleScene');
  }
}
