import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { gameContext } from '../game/gameContext.ts';

export class InstructionsScene extends Phaser.Scene {
  constructor() {
    super('InstructionsScene');
  }

  public create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(GAME_WIDTH / 2, 46, 'SITE INDUCTION (HOW TO PLAY)', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    const cards = [
      {
        x: 245,
        title: 'CONTROLS',
        color: '#f97316',
        lines: [
          'A / D or Left / Right : Run across site',
          'W / S or Up / Down    : Climb ladders',
          'Space                 : Jump (hold for air)',
          'E                     : Inspect / Release Hold Point',
          'Escape                : Pause',
          'Mobile                : On-screen touch controls',
        ],
      },
      {
        x: 715,
        title: 'QUALITY & SMOKO',
        color: '#38bdf8',
        lines: [
          'Golden Clipboards (100)  : Quality records',
          'Certificates (500)       : Bonus ITPs',
          'Golden Hard Hats (1,000) : Legend bonus',
          'Defects [E] (250)        : Flag Bodgy Bruce work',
          'Iced Coffee / Boots      : Speed / Jump boost',
          'Sausage Roll / Mullet    : +1 Life / Shield',
        ],
      },
    ];

    for (const card of cards) {
      this.add
        .rectangle(card.x, 268, 430, 310, 0x172b3a)
        .setStrokeStyle(2, 0x334155);
      this.add
        .text(card.x, 142, card.title, {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: card.color,
        })
        .setOrigin(0.5);
      this.add
        .text(card.x - 190, 178, card.lines.join('\n'), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#fdf4db',
          lineSpacing: 14,
        });
    }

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
