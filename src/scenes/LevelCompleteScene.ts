import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { formatScore } from '../core/scoring.ts';
import type { LevelCompletionSummary } from '../core/types.ts';
import { gameContext } from '../game/gameContext.ts';
import { CAMPAIGN_LEVELS, getLevelByIndex } from '../levels/index.ts';

export class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelCompleteScene');
  }

  public create(data: { summary: LevelCompletionSummary }): void {
    gameContext.sound.stopMusic();
    const summary = data.summary;

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x10222f);

    this.add
      .text(GAME_WIDTH / 2, 54, 'HOLD POINT RELEASED!', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#22c55e',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 94, summary.message, {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    // Left: High-res Celebrating Hero Bazza (1x native resolution, crisp!)
    const hero = this.add.sprite(205, 268, 'bazza-hero-celebrate');
    this.tweens.add({
      targets: hero,
      y: 256,
      duration: 600,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    // Right: Score breakdown card
    this.add
      .rectangle(600, 272, 460, 260, 0x172b3a)
      .setStrokeStyle(2, 0xf97316);

    const rows = [
      `Level Score         : +${summary.levelScore}`,
      `Clear Bonus         : +1000`,
      `Time Bonus (${summary.timeRemainingSeconds}s)    : +${summary.timeBonus}`,
      `Clipboards (${summary.clipboardsCollected}/${summary.totalClipboards})   : +${summary.allClipboardsBonus}`,
      `Defects (${summary.defectsIdentified}/${summary.totalDefects})      : +${summary.allDefectsBonus}`,
      `No-Damage Bonus     : +${summary.noDamageBonus}`,
      `─────────────────────────────`,
      `TOTAL SCORE         : ${formatScore(summary.newTotalScore)}`,
    ];

    this.add
      .text(600, 272, rows.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#fdf4db',
        lineSpacing: 8,
      })
      .setOrigin(0.5);

    const currentLevel = getLevelByIndex(gameContext.session.currentLevelIndex);
    const isNewBestTime = gameContext.recordLevelBestTime(
      currentLevel.id,
      summary.timeRemainingSeconds,
    );
    const adv = gameContext.session.advanceToNextLevel(CAMPAIGN_LEVELS.length);
    if (isNewBestTime) {
      this.add
        .text(600, 128, '★ NEW PERSONAL BEST TIME! ★', {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#38bdf8',
        })
        .setOrigin(0.5);
    }
    if (adv.completedCampaign) {
      gameContext.recordRunStats(CAMPAIGN_LEVELS.length);
      this.add
        .text(GAME_WIDTH / 2, 424, 'ALL 4 LEVELS COMPLETE! ARCADE LOOP UNLOCKED!', {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#38bdf8',
        })
        .setOrigin(0.5);
    }

    const nextLabel = adv.completedCampaign
      ? `START ARCADE LOOP +${adv.loopCount}  →`
      : 'NEXT LEVEL  →';

    const nextBtn = this.add
      .rectangle(GAME_WIDTH / 2, 476, 280, 46, 0xf97316)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    const nextBtnText = this.add
      .text(GAME_WIDTH / 2, 476, nextLabel, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    const proceed = (): void => {
      gameContext.sound.playSfx('uiClick');
      this.scene.start('LevelIntroScene');
    };

    nextBtn.on('pointerover', () => {
      nextBtn.setScale(1.03);
      nextBtnText.setScale(1.03);
    });
    nextBtn.on('pointerout', () => {
      nextBtn.setScale(1);
      nextBtnText.setScale(1);
    });
    nextBtn.on('pointerdown', proceed);
    this.input.keyboard?.once('keydown-SPACE', proceed);
    this.input.keyboard?.once('keydown-ENTER', proceed);
  }
}
