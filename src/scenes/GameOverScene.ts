import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { qualifiesForHighScore, sanitizeInitials } from '../core/persistence.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';
import { getLevelByIndex } from '../levels/index.ts';

const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export class GameOverScene extends Phaser.Scene {
  private chars = ['B', 'A', 'Z'];
  private activeSlot = 0;
  private slotTexts: Phaser.GameObjects.Text[] = [];
  private slotBoxes: Phaser.GameObjects.Rectangle[] = [];
  private submitted = false;

  constructor() {
    super('GameOverScene');
  }

  public create(): void {
    gameContext.sound.stopMusic();
    this.submitted = false;
    this.chars = ['B', 'A', 'Z'];
    this.activeSlot = 0;
    this.slotTexts = [];
    this.slotBoxes = [];

    const session = gameContext.session;
    const highestLevel = Math.max(
      getLevelByIndex(session.currentLevelIndex).number,
      session.levelsCompleted + 1,
    );
    gameContext.recordRunStats(highestLevel);

    const qualified = qualifiesForHighScore(
      session.score,
      gameContext.saveData.highScores,
    );
    if (qualified) {
      gameContext.sound.playSfx('highScore');
    } else {
      gameContext.sound.playSfx('gameOver');
    }

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(GAME_WIDTH / 2, 64, "YOU'VE BEEN NCR'D!", {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ef4444',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 114, `FINAL SCORE: ${formatScore(session.score)}   |   HIGHEST LEVEL: ${highestLevel}`, {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    if (qualified) {
      this.buildInitialsPicker(session.score, highestLevel);
    } else {
      this.add
        .text(GAME_WIDTH / 2, 230, 'Deadline Dave started the concrete pour anyway...', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5);
    }

    this.createBtn(GAME_WIDTH / 2 - 130, 464, 220, 'RETRY', 0xf97316, () => {
      this.autoSubmitIfNeeded(qualified, session.score, highestLevel);
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });

    this.createBtn(GAME_WIDTH / 2 + 130, 464, 220, 'RETURN TO TITLE', 0x172b3a, () => {
      this.autoSubmitIfNeeded(qualified, session.score, highestLevel);
      gameContext.sound.playSfx('uiClick');
      this.scene.start('TitleScene');
    });
  }

  private buildInitialsPicker(score: number, highestLevel: number): void {
    this.add
      .text(GAME_WIDTH / 2, 174, 'NEW HIGH SCORE! ENTER INITIALS:', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#22c55e',
      })
      .setOrigin(0.5);

    const startX = GAME_WIDTH / 2 - 70;
    for (let i = 0; i < 3; i++) {
      const x = startX + i * 70;
      const upBtn = this.add
        .text(x, 218, '▲', {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#ffbd3e',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const slotBox = this.add
        .rectangle(x, 260, 48, 48, 0x172b3a)
        .setStrokeStyle(2, i === this.activeSlot ? 0xffbd3e : 0x334155);

      const slotText = this.add
        .text(x, 260, this.chars[i] ?? 'A', {
          fontFamily: 'monospace',
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#fdf4db',
        })
        .setOrigin(0.5);

      const downBtn = this.add
        .text(x, 302, '▼', {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#ffbd3e',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      upBtn.on('pointerdown', () => {
        this.activeSlot = i;
        this.updateActiveSlotHighlight();
        this.cycleChar(i, 1);
      });
      downBtn.on('pointerdown', () => {
        this.activeSlot = i;
        this.updateActiveSlotHighlight();
        this.cycleChar(i, -1);
      });
      this.slotBoxes.push(slotBox);
      this.slotTexts.push(slotText);
    }

    const saveBtn = this.add
      .rectangle(GAME_WIDTH / 2, 368, 200, 40, 0x16a34a)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    const saveLbl = this.add
      .text(GAME_WIDTH / 2, 368, 'SAVE SCORE', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    const submitScore = (): void => {
      if (this.submitted) return;
      this.submitted = true;
      const initials = sanitizeInitials(this.chars.join(''));
      gameContext.submitHighScore(initials, score, highestLevel);
      gameContext.sound.playSfx('collect');
      saveLbl.setText('SAVED!');
      saveBtn.setFillStyle(0x334155);
    };

    saveBtn.on('pointerdown', submitScore);

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (this.submitted) return;
      if (event.key === 'Enter') {
        submitScore();
        return;
      }
      if (event.key === 'ArrowLeft') {
        this.activeSlot = (this.activeSlot + 2) % 3;
        this.updateActiveSlotHighlight();
        return;
      }
      if (event.key === 'ArrowRight') {
        this.activeSlot = (this.activeSlot + 1) % 3;
        this.updateActiveSlotHighlight();
        return;
      }
      if (event.key === 'ArrowUp') {
        this.cycleChar(this.activeSlot, 1);
        return;
      }
      if (event.key === 'ArrowDown') {
        this.cycleChar(this.activeSlot, -1);
        return;
      }
      const key = event.key.toUpperCase();
      if (/^[A-Z0-9]$/.test(key)) {
        this.chars[this.activeSlot] = key;
        this.slotTexts[this.activeSlot]?.setText(key);
        this.activeSlot = (this.activeSlot + 1) % 3;
        this.updateActiveSlotHighlight();
      } else if (event.key === 'Backspace') {
        this.activeSlot = (this.activeSlot + 2) % 3;
        this.updateActiveSlotHighlight();
      }
    });
  }

  private updateActiveSlotHighlight(): void {
    this.slotBoxes.forEach((box, idx) => {
      box.setStrokeStyle(2, idx === this.activeSlot ? 0xffbd3e : 0x334155);
    });
  }

  private cycleChar(slot: number, delta: number): void {
    const current = this.chars[slot] ?? 'A';
    const idx = CHARSET.indexOf(current);
    const nextIdx = ((idx === -1 ? 0 : idx) + delta + CHARSET.length) % CHARSET.length;
    const ch = CHARSET[nextIdx] ?? 'A';
    this.chars[slot] = ch;
    this.slotTexts[slot]?.setText(ch);
  }

  private autoSubmitIfNeeded(qualified: boolean, score: number, highestLevel: number): void {
    if (qualified && !this.submitted) {
      this.submitted = true;
      gameContext.submitHighScore(sanitizeInitials(this.chars.join('')), score, highestLevel);
    }
  }

  private createBtn(
    x: number,
    y: number,
    w: number,
    label: string,
    color: number,
    onClick: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, 44, color)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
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
  }
}
