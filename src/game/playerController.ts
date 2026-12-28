import Phaser from 'phaser';
import {
  GAME_WIDTH,
  PLAYER_MOVEMENT_CONFIG,
  PLAY_BOTTOM,
  PLAY_TOP,
} from '../core/config.ts';
import type { LadderDef } from '../core/types.ts';
import type { InputSnapshot } from './inputController.ts';

export interface PlayerCallbacks {
  onJump: () => void;
  onClimbStep: () => void;
  onFellOutOfBounds: () => void;
  onSmokoStart?: () => void;
}

const SMOKO_IDLE_THRESHOLD_MS = 3500;

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly mulletGraphics: Phaser.GameObjects.Graphics;
  private readonly smokoGraphics: Phaser.GameObjects.Graphics;
  private readonly smokoLabel: Phaser.GameObjects.Text;
  private readonly scene: Phaser.Scene;
  private readonly ladders: readonly LadderDef[];
  private readonly callbacks: PlayerCallbacks;

  private isClimbing = false;
  private activeLadder: LadderDef | null = null;
  private coyoteRemainingMs = 0;
  private jumpBufferRemainingMs = 0;
  private inspectAnimRemainingMs = 0;
  private celebrateAnim = false;
  private animTimerMs = 0;
  private walkFrame = 0;
  private climbFrame = 0;
  private wasJumpHeld = false;
  private idleTimeMs = 0;
  private isOnSmoko = false;
  private auditFreezeRemainingMs = 0;

  public ridingPlatformDeltaX = 0;
  public ridingPlatformDeltaY = 0;

  constructor(
    scene: Phaser.Scene,
    spawnX: number,
    spawnY: number,
    ladders: readonly LadderDef[],
    callbacks: PlayerCallbacks,
  ) {
    this.scene = scene;
    this.ladders = ladders;
    this.callbacks = callbacks;

    this.sprite = scene.physics.add.sprite(spawnX, spawnY, 'bazza-no-hat', 0);
    this.sprite.setDepth(20);
    this.sprite.setCollideWorldBounds(false);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(
      PLAYER_MOVEMENT_CONFIG.hitboxWidth,
      PLAYER_MOVEMENT_CONFIG.hitboxHeight,
    );
    body.setOffset(
      (PLAYER_MOVEMENT_CONFIG.spriteWidth - PLAYER_MOVEMENT_CONFIG.hitboxWidth) / 2,
      PLAYER_MOVEMENT_CONFIG.spriteHeight - PLAYER_MOVEMENT_CONFIG.hitboxHeight,
    );
    body.setMaxVelocity(380, PLAYER_MOVEMENT_CONFIG.maxFallSpeed);

    this.mulletGraphics = scene.add.graphics().setDepth(19).setVisible(false);
    this.smokoGraphics = scene.add.graphics().setDepth(21).setVisible(false);
    this.smokoLabel = scene.add
      .text(spawnX, spawnY - 46, 'SMOKO', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#0f172a',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(22)
      .setVisible(false);
  }

  public get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  public isOnLadder(): boolean {
    return this.isClimbing;
  }

  public isOnSmokoBreak(): boolean {
    return this.isOnSmoko;
  }

  public applyWindPush(deltaX: number, velocityBoostX: number): void {
    if (this.isClimbing || this.celebrateAnim) return;
    this.sprite.x = Phaser.Math.Clamp(this.sprite.x + deltaX, 22, GAME_WIDTH - 22);
    this.body.setVelocityX(this.body.velocity.x + velocityBoostX);
    this.resetSmoko();
  }

  public triggerAuditFreeze(durationMs: number): void {
    this.auditFreezeRemainingMs = Math.max(this.auditFreezeRemainingMs, durationMs);
    this.resetSmoko();
    this.body.setVelocityX(0);
    if (this.isClimbing) {
      this.body.setVelocityY(0);
    }
  }

  public triggerInspectPose(): void {
    this.inspectAnimRemainingMs = 280;
    this.resetSmoko();
  }

  public triggerCelebratePose(): void {
    this.celebrateAnim = true;
    this.resetSmoko();
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
  }

  public respawnAt(x: number, y: number): void {
    this.isClimbing = false;
    this.activeLadder = null;
    this.coyoteRemainingMs = 0;
    this.jumpBufferRemainingMs = 0;
    this.ridingPlatformDeltaX = 0;
    this.ridingPlatformDeltaY = 0;
    this.wasJumpHeld = false;
    this.celebrateAnim = false;
    this.auditFreezeRemainingMs = 0;
    this.sprite.clearTint();
    this.resetSmoko();
    this.body.setAllowGravity(true);
    this.body.reset(x, y);
  }

  public update(
    deltaMs: number,
    input: InputSnapshot,
    speedMultiplier: number,
    jumpMultiplier: number,
    isInvincible: boolean,
    hasMegaMullet: boolean,
    isMegaMulletMode = false,
    hasHardHat = true,
    reverseControls = false,
  ): void {
    const effectiveInput: InputSnapshot = reverseControls
      ? { ...input, left: input.right, right: input.left }
      : input;
    if (this.celebrateAnim) {
      this.sprite.setFrame(11);
      this.sprite.clearTint();
      this.syncAura(hasMegaMullet, false, isMegaMulletMode, hasHardHat);
      return;
    }

    if (this.auditFreezeRemainingMs > 0) {
      this.auditFreezeRemainingMs = Math.max(0, this.auditFreezeRemainingMs - deltaMs);
      this.body.setVelocityX(0);
      if (this.isClimbing) {
        this.body.setVelocityY(0);
      }
      this.sprite.setFrame(0);
      this.sprite.setTint(0xf472b6);
      this.resetSmoko();
      this.syncAura(hasMegaMullet, false, isMegaMulletMode, hasHardHat);
      return;
    }
    this.sprite.clearTint();

    const body = this.body;
    const onGround = body.blocked.down || body.touching.down;

    if (!this.isClimbing && (this.ridingPlatformDeltaX !== 0 || this.ridingPlatformDeltaY !== 0)) {
      this.sprite.x += this.ridingPlatformDeltaX;
      this.sprite.y += this.ridingPlatformDeltaY;
    }
    this.ridingPlatformDeltaX = 0;
    this.ridingPlatformDeltaY = 0;

    this.sprite.x = Phaser.Math.Clamp(this.sprite.x, 22, GAME_WIDTH - 22);

    if (this.sprite.y > PLAY_BOTTOM + 36) {
      this.callbacks.onFellOutOfBounds();
      return;
    }

    if (onGround && !this.isClimbing) {
      this.coyoteRemainingMs = PLAYER_MOVEMENT_CONFIG.coyoteTimeMs;
    } else {
      this.coyoteRemainingMs = Math.max(0, this.coyoteRemainingMs - deltaMs);
    }

    if (input.jumpJustPressed) {
      this.jumpBufferRemainingMs = PLAYER_MOVEMENT_CONFIG.jumpBufferMs;
    } else {
      this.jumpBufferRemainingMs = Math.max(0, this.jumpBufferRemainingMs - deltaMs);
    }

    const overlappingLadder = this.findOverlappingLadder();
    if (!this.isClimbing && overlappingLadder) {
      const feetY = body.bottom;
      const wantsClimbUp = input.up && feetY > overlappingLadder.topY + 6;
      const wantsClimbDown = input.down && feetY < overlappingLadder.bottomY - 6;
      if (wantsClimbUp || wantsClimbDown) {
        this.isClimbing = true;
        this.activeLadder = overlappingLadder;
        this.sprite.x = overlappingLadder.x;
        body.setAllowGravity(false);
        body.setVelocity(0, 0);
      }
    }

    let isGliding = false;
    if (this.isClimbing && this.activeLadder) {
      this.handleClimbing(effectiveInput, jumpMultiplier);
    } else {
      isGliding = this.handlePlatformMovement(
        deltaMs,
        effectiveInput,
        speedMultiplier,
        jumpMultiplier,
        hasMegaMullet,
      );
    }

    if (isInvincible) {
      this.sprite.setAlpha(Math.floor(this.scene.time.now / 70) % 2 === 0 ? 0.4 : 1);
    } else {
      this.sprite.setAlpha(1);
    }

    this.updateAnimation(deltaMs, effectiveInput, onGround);
    this.updateSmoko(deltaMs, effectiveInput, onGround);
    this.syncAura(hasMegaMullet, isGliding, isMegaMulletMode, hasHardHat);
    this.wasJumpHeld = effectiveInput.jumpHeld;
  }

  private resetSmoko(): void {
    this.idleTimeMs = 0;
    this.isOnSmoko = false;
    this.smokoGraphics.setVisible(false);
    this.smokoLabel.setVisible(false);
  }

  private updateSmoko(
    deltaMs: number,
    input: InputSnapshot,
    onGround: boolean,
  ): void {
    const isMovingOrActing =
      this.isClimbing ||
      !onGround ||
      input.left ||
      input.right ||
      input.up ||
      input.down ||
      input.jumpHeld ||
      input.interactJustPressed ||
      Math.abs(this.body.velocity.x) > 10;

    if (isMovingOrActing) {
      this.resetSmoko();
      return;
    }

    this.idleTimeMs += deltaMs;
    if (!this.isOnSmoko && this.idleTimeMs >= SMOKO_IDLE_THRESHOLD_MS) {
      this.isOnSmoko = true;
      this.callbacks.onSmokoStart?.();
    }

    if (!this.isOnSmoko) {
      this.smokoGraphics.setVisible(false);
      this.smokoLabel.setVisible(false);
      return;
    }

    const dir = this.sprite.flipX ? -1 : 1;
    const t = this.scene.time.now * 0.005;
    const sipBob = Math.sin(t) * 2.5;
    const scrollBob = Math.cos(t * 1.4) * 1.5;
    const px = this.sprite.x;
    const py = this.sprite.y;

    this.smokoGraphics.setVisible(true);
    this.smokoGraphics.clear();

    // Iced coffee carton + straw in front hand
    const coffeeX = px + dir * 13;
    const coffeeY = py + 2 + sipBob;
    this.smokoGraphics.fillStyle(0x78350f, 1);
    this.smokoGraphics.fillRoundedRect(coffeeX - 4, coffeeY - 6, 8, 12, 2);
    this.smokoGraphics.fillStyle(0xfef3c7, 1);
    this.smokoGraphics.fillRect(coffeeX - 3, coffeeY - 3, 6, 5);
    this.smokoGraphics.lineStyle(1.5, 0x38bdf8, 1);
    this.smokoGraphics.beginPath();
    this.smokoGraphics.moveTo(coffeeX + dir * 1, coffeeY - 6);
    this.smokoGraphics.lineTo(coffeeX + dir * 3, coffeeY - 11);
    this.smokoGraphics.strokePath();

    // Glowing smartphone in other hand
    const phoneX = px - dir * 11;
    const phoneY = py + 4 + scrollBob;
    this.smokoGraphics.fillStyle(0x0f172a, 1);
    this.smokoGraphics.fillRoundedRect(phoneX - 3.5, phoneY - 5, 7, 10, 1.5);
    this.smokoGraphics.fillStyle(0x38bdf8, 0.95);
    this.smokoGraphics.fillRect(phoneX - 2.5, phoneY - 3.5, 5, 7);

    // Subtle rising steam / chill vibes above head
    this.smokoLabel
      .setPosition(px, py - 46 + Math.sin(t * 0.8) * 2)
      .setVisible(true);
  }

  private handleClimbing(input: InputSnapshot, jumpMultiplier: number): void {
    const ladder = this.activeLadder!;
    const body = this.body;
    body.setAllowGravity(false);
    this.sprite.x = Phaser.Math.Linear(this.sprite.x, ladder.x, 0.35);

    let vy = 0;
    if (input.up) {
      vy = -PLAYER_MOVEMENT_CONFIG.climbSpeed;
      this.callbacks.onClimbStep();
    } else if (input.down) {
      vy = PLAYER_MOVEMENT_CONFIG.climbSpeed;
      this.callbacks.onClimbStep();
    }

    let vx = 0;
    if (input.left) vx = -80;
    if (input.right) vx = 80;

    body.setVelocity(vx, vy);

    if (this.jumpBufferRemainingMs > 0) {
      this.exitLadder();
      body.setVelocityY(PLAYER_MOVEMENT_CONFIG.jumpVelocity * jumpMultiplier * 0.92);
      this.jumpBufferRemainingMs = 0;
      this.callbacks.onJump();
      return;
    }

    const feetY = body.bottom;
    if (input.up && feetY <= ladder.topY + 2) {
      this.sprite.y = ladder.topY - 35;
      this.exitLadder();
      return;
    }

    if (input.down && feetY >= ladder.bottomY - 1) {
      this.exitLadder();
      return;
    }

    if (Math.abs(this.sprite.x - ladder.x) > 22) {
      this.exitLadder();
    }
  }

  private exitLadder(): void {
    this.isClimbing = false;
    this.activeLadder = null;
    this.body.setAllowGravity(true);
  }

  private handlePlatformMovement(
    deltaMs: number,
    input: InputSnapshot,
    speedMultiplier: number,
    jumpMultiplier: number,
    hasMegaMullet: boolean,
  ): boolean {
    const body = this.body;
    const onGround = body.blocked.down || body.touching.down;
    const dt = deltaMs / 1000;
    const maxSpeed = PLAYER_MOVEMENT_CONFIG.moveSpeed * speedMultiplier;
    const accel = onGround
      ? PLAYER_MOVEMENT_CONFIG.acceleration
      : PLAYER_MOVEMENT_CONFIG.airAcceleration;
    const decel = onGround
      ? PLAYER_MOVEMENT_CONFIG.deceleration
      : PLAYER_MOVEMENT_CONFIG.airDeceleration;

    let vx = body.velocity.x;
    if (input.left && !input.right) {
      vx = Math.max(-maxSpeed, vx - accel * dt);
      this.sprite.setFlipX(true);
    } else if (input.right && !input.left) {
      vx = Math.min(maxSpeed, vx + accel * dt);
      this.sprite.setFlipX(false);
    } else {
      if (vx > 0) {
        vx = Math.max(0, vx - decel * dt);
      } else if (vx < 0) {
        vx = Math.min(0, vx + decel * dt);
      }
    }
    body.setVelocityX(vx);

    if (this.jumpBufferRemainingMs > 0 && this.coyoteRemainingMs > 0) {
      body.setVelocityY(PLAYER_MOVEMENT_CONFIG.jumpVelocity * jumpMultiplier);
      this.jumpBufferRemainingMs = 0;
      this.coyoteRemainingMs = 0;
      this.callbacks.onJump();
    }

    if (this.wasJumpHeld && !input.jumpHeld && body.velocity.y < -80) {
      body.setVelocityY(body.velocity.y * PLAYER_MOVEMENT_CONFIG.jumpCutMultiplier);
    }

    // Mega Mullet acts as a glorious wind-catching glider when holding jump while falling
    let isGliding = false;
    if (
      hasMegaMullet &&
      !onGround &&
      input.jumpHeld &&
      body.velocity.y > PLAYER_MOVEMENT_CONFIG.mulletGlideMaxFallSpeed
    ) {
      body.setVelocityY(PLAYER_MOVEMENT_CONFIG.mulletGlideMaxFallSpeed);
      isGliding = true;
    }

    if (this.sprite.y < PLAY_TOP + 26) {
      this.sprite.y = PLAY_TOP + 26;
      if (body.velocity.y < 0) body.setVelocityY(0);
    }

    return isGliding;
  }

  private findOverlappingLadder(): LadderDef | null {
    const px = this.sprite.x;
    const feetY = this.body.bottom;
    for (const ladder of this.ladders) {
      const halfW = (ladder.width ?? 30) / 2;
      if (
        Math.abs(px - ladder.x) <= halfW &&
        feetY >= ladder.topY - 8 &&
        feetY <= ladder.bottomY + 12
      ) {
        return ladder;
      }
    }
    return null;
  }

  private updateAnimation(
    deltaMs: number,
    input: InputSnapshot,
    onGround: boolean,
  ): void {
    if (this.inspectAnimRemainingMs > 0) {
      this.inspectAnimRemainingMs = Math.max(0, this.inspectAnimRemainingMs - deltaMs);
      this.sprite.setFrame(10);
      return;
    }

    this.animTimerMs += deltaMs;

    if (this.isClimbing) {
      if ((input.up || input.down) && this.animTimerMs >= 130) {
        this.animTimerMs = 0;
        this.climbFrame = (this.climbFrame + 1) % 2;
      }
      this.sprite.setFrame(8 + this.climbFrame);
      return;
    }

    const vy = this.body.velocity.y;
    const vx = Math.abs(this.body.velocity.x);

    if (!onGround) {
      this.sprite.setFrame(vy < 0 ? 6 : 7);
      return;
    }

    if (vx > 20) {
      if (this.animTimerMs >= 90) {
        this.animTimerMs = 0;
        this.walkFrame = (this.walkFrame + 1) % 4;
      }
      this.sprite.setFrame(2 + this.walkFrame);
    } else {
      const idleFrame = Math.floor(this.scene.time.now / 380) % 2;
      this.sprite.setFrame(idleFrame);
    }
  }

  private syncAura(
    hasMegaMullet: boolean,
    isGliding = false,
    isMegaMulletMode = false,
    hasHardHat = true,
  ): void {
    const desiredTexture = hasHardHat
      ? hasMegaMullet
        ? 'bazza-no-mullet'
        : 'bazza'
      : hasMegaMullet
        ? 'bazza-no-hat-no-mullet'
        : 'bazza-no-hat';
    if (this.sprite.texture.key !== desiredTexture) {
      this.sprite.setTexture(desiredTexture, this.sprite.frame.name);
    }

    if (!hasMegaMullet) {
      this.mulletGraphics.setVisible(false);
      return;
    }

    const body = this.body;
    const speedRatio = Math.min(1, Math.abs(body.velocity.x) / PLAYER_MOVEMENT_CONFIG.moveSpeed);
    const t = this.scene.time.now * (isMegaMulletMode ? 0.018 : 0.012);

    // Draw dynamic flowing mullet locks behind Bazza's head
    this.mulletGraphics.setVisible(true);
    this.mulletGraphics.clear();

    const dir = this.sprite.flipX ? 1 : -1;
    const anchorX = this.sprite.x + (this.sprite.flipX ? 8 : -8);
    const anchorY = this.sprite.y - 12;

    const baseLen = isMegaMulletMode ? 36 : 22;
    const runExtra = speedRatio * (isMegaMulletMode ? 24 : 10);
    const glideExtra = isGliding ? (isMegaMulletMode ? 18 : 10) : 0;
    const totalLen = baseLen + runExtra + glideExtra;

    const flapAmp =
      (isMegaMulletMode ? 5 : 2.5) +
      speedRatio * (isMegaMulletMode ? 9 : 4) +
      (isGliding ? (isMegaMulletMode ? 10 : 5) : 0);
    const flapFreq = isMegaMulletMode ? 1.35 + speedRatio * 0.8 : 1.0;

    const locks: Array<{ yOff: number; lenScale: number; thickness: number; color: number; phase: number }> = [
      { yOff: -3, lenScale: 1.0, thickness: isMegaMulletMode ? 6 : 4.5, color: 0x78350f, phase: 0 },
      { yOff: 1, lenScale: 0.92, thickness: isMegaMulletMode ? 5.5 : 4, color: 0x92400e, phase: 1.1 },
      { yOff: 5, lenScale: 0.84, thickness: isMegaMulletMode ? 5 : 3.5, color: 0xb45309, phase: 2.2 },
      { yOff: -1, lenScale: 0.72, thickness: isMegaMulletMode ? 3 : 2, color: 0xfbbf24, phase: 0.6 },
    ];

    for (const lock of locks) {
      const len = totalLen * lock.lenScale;
      const wave1 = Math.sin(t * flapFreq + lock.phase) * flapAmp * 0.65;
      const wave2 = Math.sin(t * flapFreq * 1.3 - 1.2 + lock.phase) * flapAmp;

      if (this.isClimbing) {
        // Stream downward behind Bazza's back while climbing
        const x0 = this.sprite.x + lock.yOff * 2.2;
        const y0 = anchorY + 2;
        const x1 = x0 + wave1 * 0.6;
        const y1 = y0 + len * 0.45;
        const x2 = x0 + wave2 * 0.85;
        const y2 = y0 + len * 0.85;

        this.mulletGraphics.lineStyle(lock.thickness, lock.color, 0.95);
        this.mulletGraphics.beginPath();
        this.mulletGraphics.moveTo(x0, y0);
        this.mulletGraphics.lineTo(x1, y1);
        this.mulletGraphics.lineTo(x2, y2);
        this.mulletGraphics.strokePath();
        continue;
      }

      const liftY = isGliding ? -12 : speedRatio * -4 + 6;

      const x0 = anchorX;
      const y0 = anchorY + lock.yOff;
      const x1 = anchorX + dir * (len * 0.45);
      const y1 = y0 + liftY * 0.4 + wave1;
      const x2 = anchorX + dir * len;
      const y2 = y0 + liftY + wave2;

      this.mulletGraphics.lineStyle(lock.thickness, lock.color, 0.95);
      this.mulletGraphics.beginPath();
      this.mulletGraphics.moveTo(x0, y0);
      this.mulletGraphics.lineTo(x1, y1);
      this.mulletGraphics.lineTo(x2, y2);
      this.mulletGraphics.strokePath();
    }
  }
}
