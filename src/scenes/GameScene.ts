import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PLAYER_MOVEMENT_CONFIG,
  PLAY_BOTTOM,
  PLAY_TOP,
} from '../core/config.ts';
import {
  CLIPBOARD_KEV_LINES,
  CONCRETE_COL_LINES,
  DEADLINE_DAVE_LINES,
  DEADLINE_DAVE_SMOKO_LINES,
  DEADLINE_DAVE_BEER_LINES,
  BODGY_BRUCE_LINES,
  SAFETY_SHAZZA_LINES,
  SAFETY_SHAZZA_AUDIT_LINES,
  getDaveAngerTier,
  pickRandomLine,
  type DaveAngerTier,
} from '../core/dialogue.ts';
import type {
  CollectibleDef,
  DefectDef,
  LevelDefinition,
  MovingPlatformDef,
  NpcPlacement,
  PlatformDef,
  PowerUpDef,
} from '../core/types.ts';
import { renderLevelBackground } from '../game/backgroundRenderer.ts';
import { gameContext } from '../game/gameContext.ts';
import { HazardManager } from '../game/hazardManager.ts';
import { InputController } from '../game/inputController.ts';
import { PlayerController } from '../game/playerController.ts';
import { CAMPAIGN_LEVELS, getLevelByIndex } from '../levels/index.ts';

interface RuntimeMovingPlatform {
  readonly def: MovingPlatformDef;
  readonly sprite: Phaser.Physics.Arcade.Image;
  targetEnd: boolean;
  pauseRemainingMs: number;
  prevX: number;
  prevY: number;
}

interface RuntimeUnstablePlatform {
  readonly def: PlatformDef;
  readonly sprite: Phaser.Physics.Arcade.Image;
  state: 'solid' | 'shaking' | 'collapsed';
  timerMs: number;
  baseX: number;
}

interface RuntimeCollectible {
  readonly def: CollectibleDef;
  readonly sprite: Phaser.Physics.Arcade.Sprite;
}

interface RuntimeDefect {
  readonly def: DefectDef;
  readonly sprite: Phaser.GameObjects.Sprite;
}

interface RuntimePowerUp {
  readonly def: PowerUpDef;
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  readonly sparkles?: Phaser.GameObjects.Star[];
}

const DAVE_ANGER_STYLES: Record<
  DaveAngerTier,
  {
    speaker: string;
    bubbleBg: string;
    bubbleText: string;
    tint: number;
    badge: string;
    badgeColor: string;
    chatterMs: number;
    daveWeight: number;
    tempoMultiplier: number;
  }
> = {
  strict: {
    speaker: 'Dave',
    bubbleBg: '#fef08a',
    bubbleText: '#0f172a',
    tint: 0xffffff,
    badge: '',
    badgeColor: '#fef08a',
    chatterMs: 8500,
    daveWeight: 0.25,
    tempoMultiplier: 1.0,
  },
  impatient: {
    speaker: 'Dave',
    bubbleBg: '#fed7aa',
    bubbleText: '#0f172a',
    tint: 0xffd5d5,
    badge: '!',
    badgeColor: '#fb923c',
    chatterMs: 7000,
    daveWeight: 0.45,
    tempoMultiplier: 1.12,
  },
  angry: {
    speaker: 'ANGRY DAVE',
    bubbleBg: '#fca5a5',
    bubbleText: '#450a0a',
    tint: 0xff9999,
    badge: '!!',
    badgeColor: '#f87171',
    chatterMs: 5500,
    daveWeight: 0.65,
    tempoMultiplier: 1.26,
  },
  furious: {
    speaker: 'FURIOUS DAVE',
    bubbleBg: '#ef4444',
    bubbleText: '#ffffff',
    tint: 0xff5555,
    badge: '!!!',
    badgeColor: '#ef4444',
    chatterMs: 4000,
    daveWeight: 0.8,
    tempoMultiplier: 1.42,
  },
};

export class GameScene extends Phaser.Scene {
  private level!: LevelDefinition;
  private inputCtrl!: InputController;
  private playerCtrl!: PlayerController;
  private hazardMgr!: HazardManager;

  private solidPlatformsGroup!: Phaser.Physics.Arcade.StaticGroup;
  private unstablePlatforms: RuntimeUnstablePlatform[] = [];
  private movingPlatforms: RuntimeMovingPlatform[] = [];
  private collectibles: RuntimeCollectible[] = [];
  private defects: RuntimeDefect[] = [];
  private powerUps: RuntimePowerUp[] = [];
  private npcSprites: Array<{ placement: NpcPlacement; sprite: Phaser.GameObjects.Sprite }> = [];

  private holdPointSprite!: Phaser.GameObjects.Sprite;
  private holdPointLabel!: Phaser.GameObjects.Text;
  private holdPointReadyBeacon!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private speechBubble!: Phaser.GameObjects.Text;
  private speechTimerMs = 0;
  private npcChatterTimerMs = 4500;
  private shazzaAuditTimerMs = 10000;
  private magpieDeflectCooldownMs = 0;
  private cheatKeyHistory: string[] = [];
  private daveAngerTier: DaveAngerTier = 'strict';
  private daveAngerBadge: Phaser.GameObjects.Text | null = null;
  private daveAnimTimeMs = 0;
  private daveLookTimerMs = 2200;
  private crtOverlay: Phaser.GameObjects.Graphics | null = null;
  private levelEnding = false;

  constructor() {
    super('GameScene');
  }

  public create(): void {
    this.levelEnding = false;
    this.unstablePlatforms = [];
    this.movingPlatforms = [];
    this.collectibles = [];
    this.defects = [];
    this.powerUps = [];
    this.npcSprites = [];
    this.daveAngerTier = 'strict';
    this.daveAngerBadge = null;
    this.daveAnimTimeMs = 0;
    this.daveLookTimerMs = 2200;
    this.npcChatterTimerMs = 4500;
    this.shazzaAuditTimerMs = 10000;
    this.magpieDeflectCooldownMs = 0;
    this.cheatKeyHistory = [];

    const session = gameContext.session;
    this.level = getLevelByIndex(session.currentLevelIndex);
    session.loadLevel(this.level);

    this.physics.world.gravity.y = PLAYER_MOVEMENT_CONFIG.gravityY;
    this.physics.world.setBounds(0, PLAY_TOP, GAME_WIDTH, PLAY_BOTTOM - PLAY_TOP + 60);

    renderLevelBackground(this, this.level.backgroundTheme);
    this.buildPlatforms();
    this.buildLadders();
    this.buildMovingPlatforms();
    this.buildCollectibles();
    this.buildDefects();
    this.buildPowerUps();
    this.buildHoldPoint();
    this.buildNpcs();

    this.inputCtrl = new InputController(this);
    this.playerCtrl = new PlayerController(
      this,
      this.level.playerSpawn.x,
      this.level.playerSpawn.y,
      this.level.ladders,
      {
        onJump: () => gameContext.sound.playSfx('jump'),
        onClimbStep: () => gameContext.sound.playSfx('climb'),
        onFellOutOfBounds: () => this.handleDamage(true),
        onSmokoStart: () => {
          const style = DAVE_ANGER_STYLES.angry;
          gameContext.sound.playSfx('timerWarning');
          this.showSpeechBubble(
            `Deadline Dave: "${pickRandomLine(DEADLINE_DAVE_SMOKO_LINES)}"`,
            style.bubbleBg,
            style.bubbleText,
          );
        },
      },
    );

    this.hazardMgr = new HazardManager(this);
    const diff = session.getDifficulty();
    this.hazardMgr.spawnFromLevel(
      this.level.hazards,
      diff.hazardSpeedMultiplier,
      session.loopCount,
    );

    // Collisions
    this.physics.add.collider(
      this.playerCtrl.sprite,
      this.solidPlatformsGroup,
      undefined,
      () => !this.playerCtrl.isOnLadder(),
      this,
    );

    for (const u of this.unstablePlatforms) {
      this.physics.add.collider(
        this.playerCtrl.sprite,
        u.sprite,
        () => this.onStepUnstablePlatform(u),
        () => u.state !== 'collapsed' && !this.playerCtrl.isOnLadder(),
        this,
      );
    }

    for (const mp of this.movingPlatforms) {
      this.physics.add.collider(
        this.playerCtrl.sprite,
        mp.sprite,
        () => {
          const pBody = this.playerCtrl.body;
          const mBody = mp.sprite.body as Phaser.Physics.Arcade.Body;
          if (pBody.bottom <= mBody.top + 10) {
            this.playerCtrl.ridingPlatformDeltaX = mp.sprite.x - mp.prevX;
            this.playerCtrl.ridingPlatformDeltaY = mp.sprite.y - mp.prevY;
          }
        },
        () => !this.playerCtrl.isOnLadder(),
        this,
      );
    }

    this.physics.add.overlap(
      this.playerCtrl.sprite,
      this.hazardMgr.group,
      (_player, hazardObj) =>
        this.handleDamage(false, hazardObj as Phaser.Physics.Arcade.Sprite),
      undefined,
      this,
    );

    // UI Prompts & Speech Bubble
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#0f172a',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(60)
      .setVisible(false);

    this.speechBubble = this.add
      .text(GAME_WIDTH / 2, PLAY_TOP + 16, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#0f172a',
        backgroundColor: '#fef08a',
        padding: { x: 8, y: 4 },
        wordWrap: { width: 320 },
      })
      .setOrigin(0.5, 0)
      .setDepth(70)
      .setVisible(false);

    this.buildCrtOverlay();

    // Launch HUD
    this.scene.launch('HudScene');

    // Pause & CRT events
    this.events.on('request-pause', this.triggerPause, this);
    this.events.on('crt-toggled', this.syncCrtVisibility, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    // Hidden testing shortcut: Ctrl + 1..4 jumps directly to that level
    this.input.keyboard?.on('keydown', this.handleDebugLevelJump, this);
    this.input.keyboard?.on('keydown', this.handleCheatCodeKey, this);

    gameContext.sound.setMusicTempoMultiplier(
      this.getEffectiveTempoMultiplier(DAVE_ANGER_STYLES.strict.tempoMultiplier),
    );
    gameContext.sound.startMusic();

    if (gameContext.session.megaMulletMode) {
      this.showSpeechBubble(
        'MEGA MULLET MODE! Hold JUMP while falling to glide!',
        '#422006',
        '#fde047',
      );
    }
  }

  public update(_time: number, delta: number): void {
    if (this.levelEnding) return;

    const session = gameContext.session;
    const input = this.inputCtrl.sample();

    if (input.pauseJustPressed) {
      this.triggerPause();
      return;
    }

    if (session.isEffectivelyPaused()) {
      return;
    }

    const tickDelta = this.playerCtrl.isOnSmokoBreak() ? delta * 1.5 : delta;
    const tick = session.tick(tickDelta);
    if (tick.timeExpired) {
      this.handleTimeExpired();
      return;
    }
    if (tick.powerUpExpired === 'mega_mullet') {
      gameContext.sound.setMusicTempoMultiplier(
        this.getEffectiveTempoMultiplier(DAVE_ANGER_STYLES[this.daveAngerTier].tempoMultiplier),
      );
    }

    this.updateMovingPlatforms(delta);
    this.updateUnstablePlatforms(delta);

    this.playerCtrl.update(
      delta,
      input,
      session.getSpeedMultiplier(),
      session.getJumpMultiplier(),
      session.isInvincible(),
      session.hasMegaMullet(),
      session.hasMegaMullet(),
      session.hasHardHatInLevel,
      session.activePowerUp?.type === 'beer',
    );

    this.hazardMgr.update(delta);
    for (const gust of this.hazardMgr.getActiveLeafBlowerGusts()) {
      const dx = this.playerCtrl.sprite.x - gust.x;
      const dy = Math.abs(this.playerCtrl.sprite.y - gust.y);
      if (dy <= 40 && dx * gust.dir >= -12 && dx * gust.dir <= gust.range) {
        this.playerCtrl.applyWindPush(gust.dir * 210 * (delta / 1000), gust.dir * 24);
        if (Math.random() < 0.3) {
          this.spawnParticles(
            this.playerCtrl.sprite.x - gust.dir * 12,
            this.playerCtrl.sprite.y + 8,
            0xe2e8f0,
            2,
          );
        }
      }
    }
    if (this.magpieDeflectCooldownMs > 0) {
      this.magpieDeflectCooldownMs = Math.max(0, this.magpieDeflectCooldownMs - delta);
    }
    this.checkCollectiblesAndPowerUps();
    this.updateContextualInteraction(input.interactJustPressed);
    this.updateHoldPointVisuals();
    this.updateShazzaAudit(delta);
    this.updateSpeechBubble(delta);
  }

  private buildPlatforms(): void {
    this.solidPlatformsGroup = this.physics.add.staticGroup();
    for (const p of this.level.platforms) {
      if (p.type === 'unstable') {
        const img = this.physics.add.image(p.x, p.y, 'plat-unstable');
        img.setDisplaySize(p.width, p.height);
        img.setDepth(10);
        const body = img.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(false);
        body.setImmovable(true);
        body.setSize(p.width, p.height);
        this.unstablePlatforms.push({
          def: p,
          sprite: img,
          state: 'solid',
          timerMs: 0,
          baseX: p.x,
        });
      } else {
        const tex = p.type === 'steel_beam' ? 'plat-steel_beam' : 'plat-scaffolding';
        const tile = this.add.tileSprite(p.x, p.y, p.width, p.height, tex).setDepth(10);
        this.physics.add.existing(tile, true);
        this.solidPlatformsGroup.add(tile);
      }
    }
  }

  private buildLadders(): void {
    for (const lad of this.level.ladders) {
      const h = lad.bottomY - lad.topY;
      this.add
        .tileSprite(lad.x, lad.topY + h / 2, 28, h, 'ladder-tile')
        .setDepth(8);
    }
  }

  private buildMovingPlatforms(): void {
    for (const mp of this.level.movingPlatforms) {
      const tex = mp.type === 'lift' ? 'plat-lift' : 'plat-suspended';
      const sprite = this.physics.add.image(mp.startX, mp.startY, tex).setDepth(11);
      sprite.setDisplaySize(mp.width, mp.height);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      body.setSize(mp.width, mp.height);

      this.movingPlatforms.push({
        def: mp,
        sprite,
        targetEnd: true,
        pauseRemainingMs: 0,
        prevX: mp.startX,
        prevY: mp.startY,
      });
    }
  }

  private buildCollectibles(): void {
    for (const c of this.level.collectibles) {
      const tex = `item-${c.type}`;
      const sprite = this.physics.add.sprite(c.x, c.y, tex).setDepth(14);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.tweens.add({
        targets: sprite,
        y: c.y - 4,
        duration: 750,
        yoyo: true,
        repeat: -1,
      });
      this.collectibles.push({ def: c, sprite });
    }
  }

  private buildDefects(): void {
    for (const d of this.level.defects) {
      const sprite = this.add.sprite(d.x, d.y, 'defect-open').setDepth(12);
      this.tweens.add({
        targets: sprite,
        scale: 1.08,
        duration: 500,
        yoyo: true,
        repeat: -1,
      });
      this.defects.push({ def: d, sprite });
    }
  }

  private buildPowerUps(): void {
    for (const pu of this.level.powerUps) {
      let sparkles: Phaser.GameObjects.Star[] | undefined;
      if (pu.type === 'mega_mullet') {
        const offsets = [
          { dx: -18, dy: -12, delay: 0, color: 0xfde047 },
          { dx: 18, dy: -10, delay: 180, color: 0xfef9c3 },
          { dx: -14, dy: 12, delay: 340, color: 0xfbbf24 },
          { dx: 16, dy: 10, delay: 520, color: 0xfde047 },
        ];
        sparkles = offsets.map((o) => {
          const star = this.add
            .star(pu.x + o.dx, pu.y + o.dy, 4, 1.8, 5.5, o.color)
            .setDepth(15)
            .setScale(0.35)
            .setAlpha(0.2);
          this.tweens.add({
            targets: star,
            scaleX: 1.15,
            scaleY: 1.15,
            alpha: 1,
            angle: 45,
            duration: 420,
            delay: o.delay,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
          });
          return star;
        });
      }

      const sprite = this.physics.add.sprite(pu.x, pu.y, `pu-${pu.type}`).setDepth(14);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.tweens.add({
        targets: sprite,
        y: pu.y - 5,
        duration: 600,
        yoyo: true,
        repeat: -1,
      });
      this.powerUps.push({ def: pu, sprite, sparkles });
    }
  }

  private buildHoldPoint(): void {
    const hp = this.level.holdPoint;
    this.holdPointSprite = this.add
      .sprite(hp.x, hp.y, 'hold-point-locked')
      .setDepth(12);
    this.holdPointLabel = this.add
      .text(hp.x, hp.y - 42, 'HOLD POINT', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fca5a5',
        backgroundColor: '#0f172a',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.holdPointReadyBeacon = this.add
      .text(GAME_WIDTH / 2, PLAY_TOP + 48, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#22c55e',
        backgroundColor: '#0f172a',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(68)
      .setVisible(false);
  }

  private buildNpcs(): void {
    for (const npc of this.level.npcs) {
      const sprite = this.add
        .sprite(npc.x, npc.y, `npc-${npc.role}`)
        .setDepth(11);
      this.npcSprites.push({ placement: npc, sprite });

      if (npc.role === 'deadline_dave') {
        this.daveAngerBadge = this.add
          .text(npc.x, npc.y - 42, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fb923c',
            backgroundColor: '#0f172a',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(13)
          .setVisible(false);
      }
    }
  }

  private updateMovingPlatforms(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;

      if (mp.pauseRemainingMs > 0) {
        mp.pauseRemainingMs = Math.max(0, mp.pauseRemainingMs - deltaMs);
        continue;
      }

      const tx = mp.targetEnd ? mp.def.endX : mp.def.startX;
      const ty = mp.targetEnd ? mp.def.endY : mp.def.startY;
      const dx = tx - mp.sprite.x;
      const dy = ty - mp.sprite.y;
      const dist = Math.hypot(dx, dy);
      const step = mp.def.speed * dt;

      if (dist <= step) {
        mp.sprite.setPosition(tx, ty);
        mp.targetEnd = !mp.targetEnd;
        mp.pauseRemainingMs = mp.def.pauseMs ?? 300;
      } else {
        mp.sprite.x += (dx / dist) * step;
        mp.sprite.y += (dy / dist) * step;
      }
    }
  }

  private onStepUnstablePlatform(u: RuntimeUnstablePlatform): void {
    if (u.state !== 'solid') return;
    const pBody = this.playerCtrl.body;
    const uBody = u.sprite.body as Phaser.Physics.Arcade.Body;
    if (pBody.bottom <= uBody.top + 10) {
      u.state = 'shaking';
      u.timerMs = u.def.collapseDelayMs ?? 800;
    }
  }

  private updateUnstablePlatforms(deltaMs: number): void {
    for (const u of this.unstablePlatforms) {
      const body = u.sprite.body as Phaser.Physics.Arcade.Body;
      if (u.state === 'shaking') {
        u.timerMs -= deltaMs;
        u.sprite.x = u.baseX + (Math.random() * 4 - 2);
        u.sprite.setTint(0xef4444);
        if (u.timerMs <= 0) {
          u.state = 'collapsed';
          u.timerMs = u.def.respawnDelayMs ?? 2400;
          u.sprite.setPosition(u.baseX, u.def.y);
          u.sprite.setVisible(false);
          body.enable = false;
          this.spawnParticles(u.baseX, u.def.y, 0xb45309, 8);
        }
      } else if (u.state === 'collapsed') {
        u.timerMs -= deltaMs;
        if (u.timerMs <= 0) {
          u.state = 'solid';
          u.sprite.clearTint();
          u.sprite.setVisible(true);
          body.enable = true;
        }
      }
    }
  }

  private resetUnstablePlatforms(): void {
    for (const u of this.unstablePlatforms) {
      u.state = 'solid';
      u.timerMs = 0;
      u.sprite.setPosition(u.baseX, u.def.y);
      u.sprite.clearTint();
      u.sprite.setVisible(true);
      (u.sprite.body as Phaser.Physics.Arcade.Body).enable = true;
    }
  }

  private checkCollectiblesAndPowerUps(): void {
    const px = this.playerCtrl.sprite.x;
    const py = this.playerCtrl.sprite.y;
    const session = gameContext.session;

    for (const item of this.collectibles) {
      if (!item.sprite.visible) continue;
      if (Phaser.Math.Distance.Between(px, py, item.sprite.x, item.sprite.y) <= 34) {
        const res = session.collectItem(item.def.id, item.def.type);
        if (res.awarded) {
          item.sprite.setVisible(false);
          (item.sprite.body as Phaser.Physics.Arcade.Body).enable = false;
          gameContext.sound.playSfx('collect');
          const comboTag =
            res.comboCount > 1
              ? ` x${(1 + (res.comboCount - 1) * 0.25).toFixed(2).replace(/\.00$/, '')}`
              : '';
          this.spawnFloatingText(
            item.sprite.x,
            item.sprite.y - 10,
            `+${res.points}${comboTag}`,
            res.comboCount > 1 ? '#38bdf8' : '#facc15',
          );
          this.spawnParticles(item.sprite.x, item.sprite.y, 0xfacc15, 8);
          if (item.def.type === 'hard_hat') {
            this.showSpeechBubble(
              'Safety Shazza: "Hard hat on! PPE compliant, Bazza!"',
              '#14532d',
              '#bbf7d0',
            );
          }
          if (res.extraLifeAwarded) {
            gameContext.sound.playSfx('extraLife');
            this.showSpeechBubble('1UP! EXTRA LIFE AWARDED!');
          }
        }
      }
    }

    for (const pu of this.powerUps) {
      if (!pu.sprite.visible) continue;
      if (Phaser.Math.Distance.Between(px, py, pu.sprite.x, pu.sprite.y) <= 34) {
        const res = session.activatePowerUp(pu.def.id, pu.def.type);
        if (res.activated) {
          pu.sprite.setVisible(false);
          pu.sparkles?.forEach((s) => s.setVisible(false));
          (pu.sprite.body as Phaser.Physics.Arcade.Body).enable = false;
          gameContext.sound.playSfx(
            pu.def.type === 'bunnings_snag'
              ? 'snagSizzle'
              : pu.def.type === 'duct_tape' || pu.def.type === 'beer'
                ? 'timerWarning'
                : 'powerUp',
          );
          if (pu.def.type === 'mega_mullet') {
            gameContext.sound.setMusicTempoMultiplier(
              this.getEffectiveTempoMultiplier(
                DAVE_ANGER_STYLES[this.daveAngerTier].tempoMultiplier,
              ),
            );
          }
          if (pu.def.type === 'duct_tape') {
            this.spawnDuctTapeDefect(pu.def.id);
            this.showSpeechBubble(res.bannerText, '#7f1d1d', '#fde047');
            this.spawnParticles(pu.sprite.x, pu.sprite.y, 0x94a3b8, 12);
          } else if (pu.def.type === 'beer') {
            this.showSpeechBubble(
              `Deadline Dave: "${pickRandomLine(DEADLINE_DAVE_BEER_LINES)}" (Controls reversed!)`,
              '#78350f',
              '#fef3c7',
            );
            this.spawnParticles(pu.sprite.x, pu.sprite.y, 0xfde047, 12);
          } else {
            this.showSpeechBubble(res.bannerText);
            this.spawnParticles(pu.sprite.x, pu.sprite.y, 0x38bdf8, 12);
          }
        }
      }
    }
  }

  private updateContextualInteraction(interactPressed: boolean): void {
    const px = this.playerCtrl.sprite.x;
    const py = this.playerCtrl.sprite.y;
    const session = gameContext.session;

    // 1. Check nearby uninspected defect
    const nearbyDefect = this.defects.find(
      (d) =>
        !session.hasInspectedDefect(d.def.id) &&
        Phaser.Math.Distance.Between(px, py, d.sprite.x, d.sprite.y) <= 46,
    );

    if (nearbyDefect) {
      this.promptText
        .setPosition(nearbyDefect.sprite.x, nearbyDefect.sprite.y - 26)
        .setText('[E] INSPECT')
        .setVisible(true);
      this.inputCtrl.setInteractHighlighted(true, 'INSP');

      if (interactPressed) {
        const res = session.inspectDefect(nearbyDefect.def.id);
        if (res.awarded) {
          nearbyDefect.sprite.setTexture('defect-fixed');
          this.playerCtrl.triggerInspectPose();
          gameContext.sound.playSfx('inspect');
          const comboTag =
            res.comboCount > 1
              ? ` x${(1 + (res.comboCount - 1) * 0.25).toFixed(2).replace(/\.00$/, '')}`
              : '';
          this.spawnFloatingText(
            nearbyDefect.sprite.x,
            nearbyDefect.sprite.y - 12,
            `+${res.points}${comboTag}`,
            res.comboCount > 1 ? '#38bdf8' : '#22c55e',
          );
          this.spawnParticles(nearbyDefect.sprite.x, nearbyDefect.sprite.y, 0x22c55e, 10);
          this.showSpeechBubble(`Bazza: "${nearbyDefect.def.comment}"`);
          if (res.extraLifeAwarded) {
            gameContext.sound.playSfx('extraLife');
          }
        }
      }
      return;
    }

    // 2. Check Hold Point
    const hp = this.level.holdPoint;
    if (Phaser.Math.Distance.Between(px, py, hp.x, hp.y) <= 52) {
      const check = session.canReleaseHoldPoint();
      if (check.allowed) {
        this.promptText
          .setPosition(hp.x, hp.y - 56)
          .setText('[E] RELEASE HOLD POINT')
          .setVisible(true);
        this.inputCtrl.setInteractHighlighted(true, 'SIGN');
        if (interactPressed) {
          this.completeLevel();
        }
      } else {
        const parts: string[] = [];
        if (check.missingClipboards > 0) parts.push(`${check.missingClipboards} CB`);
        if (check.missingDefects > 0) parts.push(`${check.missingDefects} DEF`);
        this.promptText
          .setPosition(hp.x, hp.y - 56)
          .setText(`NEED: ${parts.join(', ')}`)
          .setVisible(true);
        this.inputCtrl.setInteractHighlighted(false, 'ACT');
      }
      return;
    }

    this.promptText.setVisible(false);
    this.inputCtrl.setInteractHighlighted(false, 'ACT');
  }

  private updateHoldPointVisuals(): void {
    const check = gameContext.session.canReleaseHoldPoint();
    if (check.allowed) {
      this.holdPointSprite.setTexture('hold-point-ready');
      this.holdPointLabel.setText('HOLD POINT READY!').setColor('#86efac');
      const hp = this.level.holdPoint;
      const dx = hp.x - this.playerCtrl.sprite.x;
      const dy = hp.y - this.playerCtrl.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 64) {
        const horiz = dx > 30 ? '→' : dx < -30 ? '←' : '';
        const vert = dy < -30 ? '↑' : dy > 30 ? '↓' : '';
        const arrow = `${vert}${horiz}` || '↑';
        this.holdPointReadyBeacon
          .setText(`HOLD POINT UNLOCKED ${arrow}`)
          .setAlpha(Math.floor(this.time.now / 260) % 2 === 0 ? 1 : 0.65)
          .setVisible(true);
      } else {
        this.holdPointReadyBeacon.setVisible(false);
      }
    } else {
      this.holdPointSprite.setTexture('hold-point-locked');
      this.holdPointLabel.setText('HOLD POINT LOCKED').setColor('#fca5a5');
      this.holdPointReadyBeacon.setVisible(false);
    }
  }

  private completeLevel(): void {
    const summary = gameContext.session.releaseHoldPoint();
    if (!summary) return;
    this.levelEnding = true;
    this.playerCtrl.triggerCelebratePose();
    gameContext.sound.stopMusic();
    gameContext.sound.playSfx('holdPointStamp');
    gameContext.sound.playSfx('levelComplete');
    this.spawnParticles(this.level.holdPoint.x, this.level.holdPoint.y, 0x22c55e, 20);
    this.showSpeechBubble(summary.message);

    this.time.delayedCall(950, () => {
      this.scene.stop('HudScene');
      this.scene.start('LevelCompleteScene', { summary });
    });
  }

  private handleDamage(
    fellOutOfBounds: boolean,
    hazardSprite?: Phaser.Physics.Arcade.Sprite,
  ): void {
    if (this.levelEnding) return;

    if (
      !fellOutOfBounds &&
      hazardSprite?.texture.key === 'hazard-magpie' &&
      gameContext.session.hasHardHatInLevel
    ) {
      if (this.magpieDeflectCooldownMs <= 0) {
        this.magpieDeflectCooldownMs = 900;
        gameContext.sound.playSfx('uiClick');
        this.spawnParticles(
          this.playerCtrl.sprite.x,
          this.playerCtrl.sprite.y - 24,
          0xfacc15,
          6,
        );
        this.showSpeechBubble(
          'CARK! Hard hat deflected the swooping magpie!',
          '#14532d',
          '#bbf7d0',
        );
      }
      return;
    }

    const res = gameContext.session.applyDamage(fellOutOfBounds);
    if (!res.damaged) return;

    gameContext.session.lastNcrCause = this.describeNcrCause(fellOutOfBounds, hazardSprite);

    gameContext.sound.playSfx(fellOutOfBounds ? 'sadTrombone' : 'damage');
    gameContext.sound.setMusicTempoMultiplier(
      res.gameOver
        ? 1.0
        : this.getEffectiveTempoMultiplier(
            DAVE_ANGER_STYLES[this.daveAngerTier].tempoMultiplier,
          ),
    );
    this.cameras.main.shake(180, 0.012);
    this.cameras.main.flash(160, 220, 38, 38);
    this.spawnParticles(this.playerCtrl.sprite.x, this.playerCtrl.sprite.y, 0xef4444, 12);

    if (res.gameOver) {
      this.levelEnding = true;
      this.time.delayedCall(550, () => {
        this.scene.stop('HudScene');
        this.scene.start('GameOverScene');
      });
      return;
    }

    this.showSpeechBubble(`Shazza: "${pickRandomLine(SAFETY_SHAZZA_LINES)}"`);
    this.resetUnstablePlatforms();
    this.playerCtrl.respawnAt(this.level.playerSpawn.x, this.level.playerSpawn.y);
  }

  private handleTimeExpired(): void {
    if (this.levelEnding) return;
    gameContext.session.lastNcrCause =
      'Concrete went off in the truck while Bazza inspected.';
    const res = gameContext.session.handleTimeExpired();
    gameContext.sound.playSfx('damage');
    this.cameras.main.shake(200, 0.014);

    if (res.gameOver) {
      this.levelEnding = true;
      this.time.delayedCall(550, () => {
        this.scene.stop('HudScene');
        this.scene.start('GameOverScene');
      });
      return;
    }

    const strictStyle = DAVE_ANGER_STYLES.strict;
    this.daveAngerTier = 'strict';
    gameContext.sound.setMusicTempoMultiplier(
      this.getEffectiveTempoMultiplier(strictStyle.tempoMultiplier),
    );

    const furiousStyle = DAVE_ANGER_STYLES.furious;
    this.showSpeechBubble(
      "Deadline Dave: \"Time's up! Back to the bottom, Bazza!\"",
      furiousStyle.bubbleBg,
      furiousStyle.bubbleText,
    );
    this.resetUnstablePlatforms();
    this.playerCtrl.respawnAt(this.level.playerSpawn.x, this.level.playerSpawn.y);
  }

  private updateDaveAnger(deltaMs: number): boolean {
    const dave = this.npcSprites.find((n) => n.placement.role === 'deadline_dave');
    if (!dave) return false;

    const session = gameContext.session;
    const tier = getDaveAngerTier(session.timeRemainingMs, session.levelTimeLimitMs);
    const style = DAVE_ANGER_STYLES[tier];

    dave.sprite.setTint(style.tint);
    this.daveAnimTimeMs += deltaMs;

    let offsetX = 0;
    let offsetY = 0;
    if (tier === 'impatient') {
      offsetY = Math.sin(this.daveAnimTimeMs / 180) > 0.7 ? -1.5 : 0;
    } else if (tier === 'angry') {
      const pacePhase = this.daveAnimTimeMs / 380;
      offsetX = Math.sin(pacePhase) * 12;
      offsetY = -Math.abs(Math.sin(this.daveAnimTimeMs / 140)) * 2.5;
      dave.sprite.setFlipX(Math.cos(pacePhase) < 0);
    } else if (tier === 'furious') {
      const pacePhase = this.daveAnimTimeMs / 220;
      offsetX = Math.sin(pacePhase) * 20;
      offsetY = -Math.abs(Math.sin(this.daveAnimTimeMs / 95)) * 4;
      dave.sprite.setFlipX(Math.cos(pacePhase) < 0);
    }

    if (tier === 'strict' || tier === 'impatient') {
      this.daveLookTimerMs -= deltaMs;
      if (this.daveLookTimerMs <= 0) {
        dave.sprite.setFlipX(!dave.sprite.flipX);
        this.daveLookTimerMs = 1800 + Math.random() * 1800;
      }
    }

    dave.sprite.setPosition(dave.placement.x + offsetX, dave.placement.y + offsetY);
    if (this.daveAngerBadge) {
      if (style.badge) {
        this.daveAngerBadge
          .setText(style.badge)
          .setColor(style.badgeColor)
          .setPosition(dave.placement.x + offsetX, dave.placement.y - 42 + offsetY)
          .setVisible(true);
      } else {
        this.daveAngerBadge.setVisible(false);
      }
    }

    if (tier !== this.daveAngerTier) {
      this.daveAngerTier = tier;
      gameContext.sound.setMusicTempoMultiplier(
        this.getEffectiveTempoMultiplier(style.tempoMultiplier),
      );
      if (tier === 'furious') {
        gameContext.sound.playSfx('daveFurious');
      }
      this.showDaveLine(tier);
      this.spawnDaveShockwave(dave.sprite.x, dave.sprite.y - 10, tier);
      this.npcChatterTimerMs = style.chatterMs;
      return true;
    }
    return false;
  }

  private updateShazzaAudit(deltaMs: number): void {
    const session = gameContext.session;
    if (
      session.hasHardHatInLevel ||
      this.level.hazards.some((h) => h.type === 'magpie')
    ) {
      return;
    }

    this.shazzaAuditTimerMs -= deltaMs;
    if (this.shazzaAuditTimerMs > 0) return;

    this.shazzaAuditTimerMs = 15000;
    if (session.isInvincible() || this.playerCtrl.isOnLadder()) return;

    this.playerCtrl.triggerAuditFreeze(2000);
    gameContext.sound.playSfx('timerWarning');
    this.showSpeechBubble(
      `Safety Shazza: "${pickRandomLine(SAFETY_SHAZZA_AUDIT_LINES)}"`,
      '#831843',
      '#fbcfe8',
    );

    const px = this.playerCtrl.sprite.x;
    const py = this.playerCtrl.sprite.y;
    const sideOffset = px > GAME_WIDTH * 0.5 ? -40 : 40;
    const auditShazza = this.add
      .sprite(px + sideOffset, py, 'npc-safety_shazza')
      .setDepth(25)
      .setFlipX(sideOffset > 0)
      .setScale(0.35);

    this.tweens.add({
      targets: auditShazza,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.time.delayedCall(2000, () => {
      if (!auditShazza.scene) return;
      this.tweens.add({
        targets: auditShazza,
        alpha: 0,
        scaleX: 0.5,
        scaleY: 0.5,
        duration: 160,
        onComplete: () => auditShazza.destroy(),
      });
    });

    const ring = this.add
      .circle(px, py, 14)
      .setStrokeStyle(3, 0xf472b6, 0.95)
      .setDepth(54);
    this.tweens.add({
      targets: ring,
      radius: 68,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private describeNcrCause(
    fellOutOfBounds: boolean,
    hazardSprite?: Phaser.Physics.Arcade.Sprite,
  ): string {
    if (fellOutOfBounds) {
      return 'Bazza stepped off the scaffolding into thin air.';
    }
    switch (hazardSprite?.texture.key) {
      case 'hazard-pipe':
        return 'Bazza got bowled over by an unsecured concrete pipe.';
      case 'hazard-wheelbarrow':
        return "Flattened by Bodgy Bruce's runaway wheelbarrow.";
      case 'hazard-spanner':
        return 'Dropped spanner from height (no tool lanyard).';
      case 'hazard-crane-load':
        return 'Swinging crane load collected Bazza mid-stride.';
      case 'hazard-concrete-drip':
        return 'Leaking concrete bucket turned Bazza into a statue.';
      case 'hazard-excavator':
        return 'Bazza lost a game of chicken with an excavator.';
      case 'hazard-magpie':
        return 'Swooping magpie enforced no-fly zone (no hard hat).';
      case 'hazard-portaloo':
      case 'hazard-poo':
        return 'Direct hit from a rogue Port-a-Loo projectile.';
      default:
        return 'Site hazard breach during active concrete pour.';
    }
  }

  private spawnDuctTapeDefect(sourceId: string): void {
    gameContext.session.addSpawnedDefect();
    const px = this.playerCtrl.sprite.x;
    const py = this.playerCtrl.sprite.y;
    const candidates = this.level.platforms
      .filter((p) => p.type !== 'unstable')
      .map((p) => ({
        x: Phaser.Math.Clamp(p.x + (p.x > px ? -40 : 40), 60, GAME_WIDTH - 60),
        y: p.y - 30,
      }))
      .filter(
        (pt) =>
          Phaser.Math.Distance.Between(pt.x, pt.y, px, py) > 160 &&
          Phaser.Math.Distance.Between(pt.x, pt.y, this.level.holdPoint.x, this.level.holdPoint.y) > 70,
      );

    candidates.sort(
      (a, b) =>
        Phaser.Math.Distance.Between(b.x, b.y, px, py) -
        Phaser.Math.Distance.Between(a.x, a.y, px, py),
    );
    const chosen = candidates[0] ?? {
      x: px > GAME_WIDTH / 2 ? 160 : GAME_WIDTH - 160,
      y: 212,
    };

    const def: DefectDef = {
      id: `${sourceId}-defect`,
      kind: 'dodgy_grout',
      x: chosen.x,
      y: chosen.y,
      comment: 'Bodgy Bruce duct-taped this together. Unbelievable.',
    };
    const sprite = this.add.sprite(chosen.x, chosen.y, 'defect-open').setDepth(12).setScale(0.3);
    this.tweens.add({
      targets: sprite,
      scale: 1.08,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!sprite.scene) return;
        this.tweens.add({
          targets: sprite,
          scale: 1.0,
          duration: 500,
          yoyo: true,
          repeat: -1,
        });
      },
    });
    const alertRing = this.add
      .circle(chosen.x, chosen.y, 12)
      .setStrokeStyle(3, 0xef4444, 0.95)
      .setDepth(54);
    this.tweens.add({
      targets: alertRing,
      radius: 56,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => alertRing.destroy(),
    });
    this.defects.push({ def, sprite });
  }

  private getEffectiveTempoMultiplier(baseTempo: number): number {
    if (gameContext.session.megaMulletMode) {
      return baseTempo * 1.5;
    }
    return baseTempo * (gameContext.session.hasMegaMullet() ? 1.25 : 1);
  }

  private spawnDaveShockwave(x: number, y: number, tier: DaveAngerTier): void {
    const color = tier === 'furious' ? 0xef4444 : tier === 'angry' ? 0xf87171 : 0xfb923c;
    const ring = this.add.circle(x, y, 10).setStrokeStyle(2.5, color, 0.9).setDepth(54);
    this.tweens.add({
      targets: ring,
      scale: 4.2,
      alpha: 0,
      duration: 480,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private showDaveLine(tier: DaveAngerTier): void {
    const style = DAVE_ANGER_STYLES[tier];
    const line = pickRandomLine(DEADLINE_DAVE_LINES[tier]);
    this.showSpeechBubble(`${style.speaker}: "${line}"`, style.bubbleBg, style.bubbleText);
  }

  private updateSpeechBubble(deltaMs: number): void {
    if (this.speechTimerMs > 0) {
      this.speechTimerMs -= deltaMs;
      if (this.speechTimerMs <= 0) {
        this.speechBubble.setVisible(false);
      }
    }

    const escalated = this.updateDaveAnger(deltaMs);
    if (escalated) return;

    this.npcChatterTimerMs -= deltaMs;
    if (this.npcChatterTimerMs <= 0 && this.npcSprites.length > 0) {
      const style = DAVE_ANGER_STYLES[this.daveAngerTier];
      this.npcChatterTimerMs = style.chatterMs;

      const hasDave = this.npcSprites.some((n) => n.placement.role === 'deadline_dave');
      let picked =
        this.npcSprites[Math.floor(Math.random() * this.npcSprites.length)]?.placement.role;
      if (hasDave && Math.random() < style.daveWeight) {
        picked = 'deadline_dave';
      }

      if (picked === 'deadline_dave') {
        this.showDaveLine(this.daveAngerTier);
      } else if (picked === 'bodgy_bruce') {
        this.showSpeechBubble(`Bruce: "${pickRandomLine(BODGY_BRUCE_LINES)}"`);
      } else if (picked === 'clipboard_kev') {
        this.showSpeechBubble(`Kev: "${pickRandomLine(CLIPBOARD_KEV_LINES)}"`);
      } else if (picked === 'concrete_col') {
        this.showSpeechBubble(`Col: "${pickRandomLine(CONCRETE_COL_LINES)}"`);
      }
    }
  }

  private showSpeechBubble(
    text: string,
    backgroundColor = '#fef08a',
    color = '#0f172a',
  ): void {
    this.speechBubble
      .setStyle({ backgroundColor, color })
      .setText(text)
      .setVisible(true);
    this.speechTimerMs = 2800;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setDepth(65);

    this.tweens.add({
      targets: label,
      y: y - 24,
      alpha: 0,
      duration: 700,
      onComplete: () => label.destroy(),
    });
  }

  private spawnParticles(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.add.image(x, y, 'pixel-particle').setTint(tint).setDepth(55);
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 55;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed * 0.5,
        y: y + Math.sin(angle) * speed * 0.5,
        alpha: 0,
        duration: 380,
        onComplete: () => p.destroy(),
      });
    }
  }

  private buildCrtOverlay(): void {
    const g = this.add.graphics().setDepth(900);
    g.fillStyle(0x000000, 0.16);
    for (let y = 0; y < GAME_HEIGHT; y += 3) {
      g.fillRect(0, y, GAME_WIDTH, 1);
    }
    this.crtOverlay = g;
    this.syncCrtVisibility();
  }

  private syncCrtVisibility(): void {
    this.crtOverlay?.setVisible(gameContext.saveData.visual.crtEnabled);
  }

  private triggerPause(): void {
    if (this.levelEnding || gameContext.session.isPaused) return;
    gameContext.session.pause();
    gameContext.sound.stopMusic();
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene');
  }

  private handleDebugLevelJump(event: KeyboardEvent): void {
    if (!event.ctrlKey || this.levelEnding || gameContext.session.isPaused) return;
    const match = /^Digit([1-9])$/.exec(event.code);
    if (!match) return;
    const idx = Number.parseInt(match[1]!, 10) - 1;
    if (idx < 0 || idx >= CAMPAIGN_LEVELS.length) return;

    event.preventDefault();
    gameContext.sound.playSfx('uiClick');
    gameContext.session.currentLevelIndex = idx;
    this.scene.stop('HudScene');
    this.scene.restart();
  }

  private handleCheatCodeKey(event: KeyboardEvent): void {
    if (event.ctrlKey || this.levelEnding || gameContext.session.isPaused) return;
    const token = event.key.length === 1 ? event.key.toUpperCase() : event.code;
    this.cheatKeyHistory.push(token);
    if (this.cheatKeyHistory.length > 10) {
      this.cheatKeyHistory.shift();
    }
    const tail6 = this.cheatKeyHistory.slice(-6).join('');
    const tail8 = this.cheatKeyHistory.slice(-8).join(',');
    if (
      tail6 === 'MULLET' ||
      tail8 === 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight'
    ) {
      this.cheatKeyHistory = [];
      this.activateMegaMulletMode();
    }
  }

  private activateMegaMulletMode(): void {
    const session = gameContext.session;
    if (!session.megaMulletMode) {
      session.megaMulletMode = true;
      session.megaMulletFromLevelCheat = true;
    }
    gameContext.sound.playSfx('powerUp');
    gameContext.sound.setMusicTempoMultiplier(
      this.getEffectiveTempoMultiplier(DAVE_ANGER_STYLES[this.daveAngerTier].tempoMultiplier),
    );
    this.showSpeechBubble(
      'MEGA MULLET MODE! 1.5x tempo & hold JUMP to glide!',
      '#422006',
      '#fde047',
    );
  }

  private cleanup(): void {
    gameContext.sound.setMusicTempoMultiplier(1.0);
    this.input.keyboard?.off('keydown', this.handleDebugLevelJump, this);
    this.input.keyboard?.off('keydown', this.handleCheatCodeKey, this);
    this.events.off('request-pause', this.triggerPause, this);
    this.events.off('crt-toggled', this.syncCrtVisibility, this);
    this.inputCtrl?.destroy();
    this.hazardMgr?.clear();
  }
}
