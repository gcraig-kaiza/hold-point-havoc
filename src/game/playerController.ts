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
}

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly auraSprite: Phaser.GameObjects.Sprite;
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

    this.sprite = scene.physics.add.sprite(spawnX, spawnY, 'bazza', 0);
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

    this.auraSprite = scene.add
      .sprite(spawnX, spawnY, 'mega-mullet-aura')
      .setDepth(19)
      .setVisible(false);
  }

  public get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  public isOnLadder(): boolean {
    return this.isClimbing;
  }

  public triggerInspectPose(): void {
    this.inspectAnimRemainingMs = 280;
  }

  public triggerCelebratePose(): void {
    this.celebrateAnim = true;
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
  ): void {
    if (this.celebrateAnim) {
      this.sprite.setFrame(11);
      this.syncAura(hasMegaMullet);
      return;
    }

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

    if (this.isClimbing && this.activeLadder) {
      this.handleClimbing(input, jumpMultiplier);
    } else {
      this.handlePlatformMovement(deltaMs, input, speedMultiplier, jumpMultiplier);
    }

    if (isInvincible) {
      this.sprite.setAlpha(Math.floor(this.scene.time.now / 70) % 2 === 0 ? 0.4 : 1);
    } else {
      this.sprite.setAlpha(1);
    }

    this.updateAnimation(deltaMs, input, onGround);
    this.syncAura(hasMegaMullet);
    this.wasJumpHeld = input.jumpHeld;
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
  ): void {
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

    if (this.sprite.y < PLAY_TOP + 26) {
      this.sprite.y = PLAY_TOP + 26;
      if (body.velocity.y < 0) body.setVelocityY(0);
    }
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

  private syncAura(hasMegaMullet: boolean): void {
    if (!hasMegaMullet) {
      this.auraSprite.setVisible(false);
      return;
    }
    this.auraSprite.setVisible(true);
    this.auraSprite.setFlipX(this.sprite.flipX);
    const offsetX = this.sprite.flipX ? 14 : -14;
    this.auraSprite.setPosition(this.sprite.x + offsetX, this.sprite.y + 4);
  }
}
