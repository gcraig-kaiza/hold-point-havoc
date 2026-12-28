import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { qualifiesForHighScore } from '../core/persistence.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';
import { getLevelByIndex } from '../levels/index.ts';

const NCR_INSPECTOR_DESCS = [
  'Licensed to Mullet',
  'Certified Snag Inspector',
  'Take 5 Enthusiast',
  'Spirit Level Whisperer',
  'Zero Defects... Usually',
  'Chief ITP Signer-Offer',
] as const;

const NCR_CORRECTIVE_ACTIONS = [
  'More iced coffee & fewer smoko breaks.',
  'Issue Bunnings snag & re-do Take 5.',
  'Blame Bodgy Bruce & re-pour the slab.',
  'Verify hard hat before swooping season.',
  'Tape zip-ties to the hard hat immediately.',
  "Confiscate Dave's megaphone until smoko.",
  'Replace spirit level bubble (it escaped).',
  'Reclassify defect as "architectural feature".',
] as const;

const NCR_STAMPS = [
  'POUR STARTED\nANYWAY',
  '0 DAYS SINCE\nLAST INCIDENT',
  "SHE'LL BE\nRIGHT",
  'VARIATION\nCLAIM FILED',
  'BLAME BODGY\nBRUCE',
  'NO TAKE 5\nFOUND',
] as const;

function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)] ?? items[0]!;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  public create(): void {
    gameContext.sound.stopMusic();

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
      gameContext.submitHighScore('BAZ', session.score, highestLevel);
      gameContext.sound.playSfx('highScore');
    } else {
      gameContext.sound.playSfx('gameOver');
    }

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(GAME_WIDTH / 2, 48, "YOU'VE BEEN NCR'D!", {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ef4444',
      })
      .setOrigin(0.5);

    const levelInfo = getLevelByIndex(session.currentLevelIndex);
    this.add
      .text(
        GAME_WIDTH / 2,
        88,
        `FINAL SCORE: ${formatScore(session.score)}   |   HIGHEST LEVEL: ${highestLevel}   |   NCR #404-BAZ`,
        {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffbd3e',
        },
      )
      .setOrigin(0.5);

    if (qualified) {
      this.add
        .text(GAME_WIDTH / 2, 118, '★ NEW HIGH SCORE! ★', {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#22c55e',
        })
        .setOrigin(0.5);
    }

    this.buildNcrReportCard(session.lastNcrCause, highestLevel, levelInfo.name);
    this.buildNavButtons();
  }

  private buildNavButtons(): void {
    this.createBtn(GAME_WIDTH / 2 - 130, 464, 220, 'RETRY', 0xf97316, () => {
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });

    this.createBtn(GAME_WIDTH / 2 + 130, 464, 220, 'RETURN TO TITLE', 0x172b3a, () => {
      gameContext.sound.playSfx('uiClick');
      this.scene.start('TitleScene');
    });
  }

  private buildNcrReportCard(
    cause: string,
    highestLevel: number,
    levelName: string,
  ): Phaser.GameObjects.GameObject[] {
    const objs: Phaser.GameObjects.GameObject[] = [];
    const cx = GAME_WIDTH / 2;
    const cy = 266;
    const w = 680;
    const h = 252;

    // Paper NCR form backdrop
    objs.push(this.add.rectangle(cx + 4, cy + 4, w, h, 0x020617, 0.55));
    objs.push(this.add.rectangle(cx, cy, w, h, 0xfefce8).setStrokeStyle(2.5, 0x475569));

    // Dark Assure header bar
    objs.push(this.add.rectangle(cx, cy - h / 2 + 20, w, 40, 0x1e293b));
    objs.push(
      this.add
        .text(cx - w / 2 + 18, cy - h / 2 + 20, 'ASSURE QA  —  NON-CONFORMANCE REPORT', {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#facc15',
        })
        .setOrigin(0, 0.5),
    );
    objs.push(
      this.add
        .text(cx + w / 2 - 18, cy - h / 2 + 20, 'STATUS: OPEN', {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f87171',
        })
        .setOrigin(1, 0.5),
    );

    const corrective = pickOne(NCR_CORRECTIVE_ACTIONS);
    const inspectorDesc = gameContext.session.megaMulletMode
      ? 'Mullet Class: MEGA'
      : pickOne(NCR_INSPECTOR_DESCS);
    const stampText = pickOne(NCR_STAMPS);

    const rows: Array<[string, string]> = [
      ['INSPECTOR:', `Bazza  (${inspectorDesc})`],
      ['LOCATION:', `Level ${highestLevel} — ${levelName}`],
      ['CAUSE OF DELAY:', cause],
      ['CORRECTIVE ACTION:', corrective],
      ['SIGNED OFF BY:', 'Deadline Dave (Furious)'],
    ];

    let rowY = cy - h / 2 + 64;
    for (const [label, value] of rows) {
      objs.push(
        this.add
          .text(cx - w / 2 + 22, rowY, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#334155',
          })
          .setOrigin(0, 0.5),
      );

      objs.push(
        this.add
          .text(cx - w / 2 + 188, rowY, value, {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#0f172a',
            wordWrap: { width: 470 },
          })
          .setOrigin(0, 0.5),
      );

      objs.push(
        this.add
          .line(0, 0, cx - w / 2 + 22, rowY + 18, cx + w / 2 - 22, rowY + 18, 0xcbd5e1, 0.8)
          .setOrigin(0),
      );
      rowY += 36;
    }

    // Tilted red stamp
    const stamp = this.add
      .text(cx + w / 2 - 115, cy + h / 2 - 42, stampText, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#dc2626',
        align: 'center',
        backgroundColor: '#fee2e2',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setAngle(-11);
    stamp.setAlpha(0.9);
    objs.push(stamp);

    return objs;
  }

  private createBtn(
    x: number,
    y: number,
    w: number,
    label: string,
    color: number,
    onClick: () => void,
  ): Phaser.GameObjects.GameObject[] {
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
    return [bg, txt];
  }
}
