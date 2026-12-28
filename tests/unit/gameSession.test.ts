import { describe, expect, it } from 'vitest';
import { DEFAULT_LIVES_CONFIG, DEFAULT_SCORING_CONFIG } from '../../src/core/config.ts';
import { GameSession } from '../../src/core/gameSession.ts';
import { CAMPAIGN_LEVELS } from '../../src/levels/index.ts';
import { LEVEL_1 } from '../../src/levels/level1.ts';
import { LEVEL_2 } from '../../src/levels/level2.ts';

function createThreeLifeSession(): GameSession {
  return new GameSession(0, DEFAULT_SCORING_CONFIG, {
    ...DEFAULT_LIVES_CONFIG,
    initialLives: 3,
  });
}

describe('GameSession', () => {
  it('prevents duplicate collectible rewards and repeated defect inspections', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const firstCollect = session.collectItem('l1-cb-1', 'clipboard');
    const duplicateCollect = session.collectItem('l1-cb-1', 'clipboard');
    expect(firstCollect.awarded).toBe(true);
    expect(firstCollect.points).toBe(100);
    expect(duplicateCollect.awarded).toBe(false);
    expect(duplicateCollect.points).toBe(0);

    session.tick(5000);
    const firstInspect = session.inspectDefect('l1-def-1');
    const duplicateInspect = session.inspectDefect('l1-def-1');
    expect(firstInspect.awarded).toBe(true);
    expect(firstInspect.points).toBe(250);
    expect(duplicateInspect.awarded).toBe(false);
    expect(session.score).toBe(350);
    expect(session.totalDefectsIdentified).toBe(1);
  });

  it('retains collected items and inspections after taking damage', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    session.collectItem('l1-cb-1', 'clipboard');
    session.inspectDefect('l1-def-1');

    const dmg = session.applyDamage(false);
    expect(dmg.damaged).toBe(true);
    expect(dmg.livesRemaining).toBe(2);
    expect(session.hasCollected('l1-cb-1')).toBe(true);
    expect(session.hasInspectedDefect('l1-def-1')).toBe(true);

    // Cannot re-collect after losing a life
    expect(session.collectItem('l1-cb-1', 'clipboard').awarded).toBe(false);
    expect(session.inspectDefect('l1-def-1').awarded).toBe(false);
  });

  it('grants respawn invincibility and blocks damage until it expires', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    expect(session.applyDamage(false).damaged).toBe(true);
    expect(session.isInvincible()).toBe(true);
    expect(session.applyDamage(false).damaged).toBe(false);
    expect(session.lives).toBe(2);

    const tickResult = session.tick(2500);
    expect(tickResult.invincibilityEnded).toBe(true);
    expect(session.isInvincible()).toBe(false);
    expect(session.applyDamage(false).damaged).toBe(true);
    expect(session.lives).toBe(1);
  });

  it('activates power-ups, applies multipliers/shields, expires them, and still punishes out-of-bounds falls', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const res = session.activatePowerUp('pu-1', 'mega_mullet');
    expect(res.activated).toBe(true);
    expect(session.hasHazardShield()).toBe(true);
    expect(session.getSpeedMultiplier()).toBeGreaterThan(1);

    // Normal hazard blocked by shield
    const blocked = session.applyDamage(false);
    expect(blocked.damaged).toBe(false);
    expect(blocked.blockedByShield).toBe(true);

    // Falling out of bounds still damages even with shield and clears active power-up
    const fell = session.applyDamage(true);
    expect(fell.damaged).toBe(true);
    expect(fell.livesRemaining).toBe(2);
    expect(session.hasMegaMullet()).toBe(false);

    // Mega Mullet lasts 5 seconds when not interrupted by death
    const res2 = session.activatePowerUp('pu-2', 'mega_mullet');
    expect(res2.activated).toBe(true);
    const stillActive = session.tick(4500);
    expect(stillActive.powerUpExpired).toBeNull();
    expect(session.hasMegaMullet()).toBe(true);

    // Expire Mega Mullet after 5s total
    const expired = session.tick(600);
    expect(expired.powerUpExpired).toBe('mega_mullet');
    expect(session.hasMegaMullet()).toBe(false);
    expect(session.hasHazardShield()).toBe(false);
  });

  it('restores a life with sausage roll up to maxLives', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    session.applyDamage(false);
    expect(session.lives).toBe(2);
    const heal = session.activatePowerUp('pu-sausage', 'sausage_roll');
    expect(heal.lifeRestored).toBe(true);
    expect(session.lives).toBe(3);

    // Extra life thresholds award lives up to maxLives (5)
    session.collectItem('bonus-1', 'hard_hat'); // 1000
    for (let i = 0; i < 9; i++) {
      session.collectItem(`hat-${i}`, 'hard_hat');
    }
    expect(session.lives).toBe(4);
  });

  it('enforces hold point requirements before allowing level completion', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_2); // requires 3 clipboards, 1 defect

    expect(session.canReleaseHoldPoint().allowed).toBe(false);
    expect(session.releaseHoldPoint()).toBeNull();

    session.collectItem('l2-cb-1', 'clipboard');
    session.collectItem('l2-cb-2', 'clipboard');
    session.collectItem('l2-cb-3', 'clipboard');
    expect(session.canReleaseHoldPoint().allowed).toBe(false);

    session.inspectDefect('l2-def-1');
    expect(session.canReleaseHoldPoint().allowed).toBe(true);

    const summary = session.releaseHoldPoint();
    expect(summary).not.toBeNull();
    expect(summary?.newTotalScore).toBe(session.score);
    expect(session.isLevelComplete).toBe(true);
  });

  it('pauses timer when paused or tab is hidden and handles timer expiration', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const initialTime = session.timeRemainingMs;
    session.pause();
    session.tick(5000);
    expect(session.timeRemainingMs).toBe(initialTime);

    session.resume();
    session.setTabHidden(true);
    session.tick(5000);
    expect(session.timeRemainingMs).toBe(initialTime);

    session.setTabHidden(false);
    const expired = session.tick(initialTime + 100);
    expect(expired.timeExpired).toBe(true);

    const afterExpire = session.handleTimeExpired();
    expect(afterExpire.livesRemaining).toBe(2);
    expect(session.timeRemainingMs).toBe(session.levelTimeLimitMs);
  });

  it('isolates state when restarting a game and advances into arcade loop after campaign', () => {
    const session = createThreeLifeSession();
    session.startNewGame();
    session.loadLevel(LEVEL_1);
    session.collectItem('l1-cb-1', 'clipboard');
    session.applyDamage(false);

    // Advance through all 4 levels
    for (let i = 0; i < CAMPAIGN_LEVELS.length; i++) {
      const adv = session.advanceToNextLevel(CAMPAIGN_LEVELS.length);
      if (i < CAMPAIGN_LEVELS.length - 1) {
        expect(adv.completedCampaign).toBe(false);
      } else {
        expect(adv.completedCampaign).toBe(true);
        expect(adv.loopCount).toBe(1);
        expect(session.arcadeModeUnlocked).toBe(true);
      }
    }

    // Restart completely resets state
    session.startNewGame(false);
    expect(session.score).toBe(0);
    expect(session.lives).toBe(3);
    expect(session.currentLevelIndex).toBe(0);
    expect(session.loopCount).toBe(0);
    expect(session.hasCollected('l1-cb-1')).toBe(false);
  });

  it('applies combo multipliers for consecutive pickups and resets on timeout or damage', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const first = session.collectItem('c1', 'clipboard');
    expect(first.comboCount).toBe(1);
    expect(first.points).toBe(100);

    session.tick(1000);
    const second = session.collectItem('c2', 'clipboard');
    expect(second.comboCount).toBe(2);
    expect(second.points).toBe(125);

    // Expire combo window
    session.tick(5000);
    expect(session.comboCount).toBe(0);
    const third = session.inspectDefect('d1');
    expect(third.comboCount).toBe(1);

    // Damage resets active combo
    session.applyDamage(false);
    expect(session.comboCount).toBe(0);
    expect(session.comboRemainingMs).toBe(0);
  });

  it('keeps Mega Mullet benefits active when megaMulletMode is enabled and ignores mega_mullet token', () => {
    const session = new GameSession(0);
    session.megaMulletMode = true;
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    expect(session.hasMegaMullet()).toBe(true);
    expect(session.hasHazardShield()).toBe(true);
    expect(session.getSpeedMultiplier()).toBe(1.2);
    expect(session.getJumpMultiplier()).toBe(1.1);

    // Collecting the mega_mullet token does nothing when megaMulletMode is already on
    const res = session.activatePowerUp('l1-pu-mega', 'mega_mullet');
    expect(res.activated).toBe(false);
    expect(session.activePowerUp).toBeNull();

    // Still active after 10+ seconds
    session.tick(12000);
    expect(session.hasMegaMullet()).toBe(true);
  });

  it('tracks hard hat PPE collection per level', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    expect(session.hasHardHatInLevel).toBe(false);
    session.collectItem('l1-hat-1', 'hard_hat');
    expect(session.hasHardHatInLevel).toBe(true);

    // Resets on next level
    session.loadLevel(LEVEL_2);
    expect(session.hasHardHatInLevel).toBe(false);
  });

  it('activates Bunnings Snag power-up for speed and jump boost', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const res = session.activatePowerUp('l1-pu-snag', 'bunnings_snag');
    expect(res.activated).toBe(true);
    expect(session.getSpeedMultiplier()).toBeGreaterThan(1.2);
    expect(session.getJumpMultiplier()).toBeGreaterThan(1.15);
    expect(session.hasHazardShield()).toBe(false);

    const expired = session.tick(7100);
    expect(expired.powerUpExpired).toBe('bunnings_snag');
    expect(session.getSpeedMultiplier()).toBe(1);
    expect(session.getJumpMultiplier()).toBe(1);
  });

  it('grants permanent Mega Mullet in megaMulletMode across new games', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    session.megaMulletMode = true;
    expect(session.hasMegaMullet()).toBe(true);
    expect(session.hasHazardShield()).toBe(true);
    expect(session.activatePowerUp('l1-pu-mega', 'mega_mullet').activated).toBe(false);

    session.startNewGame();
    expect(session.megaMulletMode).toBe(true);
    expect(session.hasMegaMullet()).toBe(true);
  });

  it('resets megaMulletMode on next level when enabled via in-level cheat', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    session.megaMulletMode = true;
    session.megaMulletFromLevelCheat = true;
    expect(session.hasMegaMullet()).toBe(true);

    session.loadLevel(LEVEL_2);
    expect(session.megaMulletMode).toBe(false);
    expect(session.megaMulletFromLevelCheat).toBe(false);
    expect(session.hasMegaMullet()).toBe(false);
  });

  it('activates duct_tape trap without setting a timed power-up and increments required defects', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_2); // requires 3 clipboards, 1 defect

    session.collectItem('l2-cb-1', 'clipboard');
    session.collectItem('l2-cb-2', 'clipboard');
    session.collectItem('l2-cb-3', 'clipboard');
    session.inspectDefect('l2-def-1');
    expect(session.canReleaseHoldPoint().allowed).toBe(true);

    const res = session.activatePowerUp('l2-pu-tape', 'duct_tape');
    expect(res.activated).toBe(true);
    expect(session.activePowerUp).toBeNull();

    session.addSpawnedDefect();
    const check = session.canReleaseHoldPoint();
    expect(check.allowed).toBe(false);
    expect(check.missingDefects).toBe(1);

    session.inspectDefect('l2-pu-tape-defect');
    expect(session.canReleaseHoldPoint().allowed).toBe(true);
  });

  it('activates beer trap for 5 seconds and expires cleanly', () => {
    const session = new GameSession(0);
    session.startNewGame();
    session.loadLevel(LEVEL_1);

    const res = session.activatePowerUp('l1-pu-beer', 'beer');
    expect(res.activated).toBe(true);
    expect(session.activePowerUp?.type).toBe('beer');

    const expired = session.tick(5100);
    expect(expired.powerUpExpired).toBe('beer');
    expect(session.activePowerUp).toBeNull();
  });
});
