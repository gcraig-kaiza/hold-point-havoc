import Phaser from 'phaser';
import type { HazardDef } from '../core/types.ts';

interface RuntimeHazard {
  readonly def: HazardDef;
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  readonly cabinSprite?: Phaser.GameObjects.Sprite;
  readonly warningOverlay?: Phaser.GameObjects.Text;
  readonly tetherLine?: Phaser.GameObjects.Line;
  dir: 1 | -1;
  phaseTimerMs: number;
  state: 'idle' | 'warning' | 'active';
  angleRad: number;
}

export class HazardManager {
  public readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly items: RuntimeHazard[] = [];
  private speedMultiplier = 1;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group({
      allowGravity: false,
      immovable: true,
    });
  }

  public spawnFromLevel(
    defs: readonly HazardDef[],
    speedMultiplier: number,
    loopIndex: number,
  ): void {
    this.clear();
    this.speedMultiplier = speedMultiplier;

    for (const def of defs) {
      if (def.minLoop !== undefined && loopIndex < def.minLoop) {
        continue;
      }

      const texture = this.getTextureForHazard(def.type);
      const sprite = this.group.create(def.x, def.y, texture) as Phaser.Physics.Arcade.Sprite;
      sprite.setDepth(15);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);

      // Fair hitboxes matched to the larger ink-outlined sprites
      if (def.type === 'rolling_pipe') {
        body.setSize(32, 30).setOffset(7, 6);
      } else if (def.type === 'wheelbarrow') {
        body.setSize(42, 26).setOffset(6, 8);
      } else if (def.type === 'falling_spanner') {
        body.setSize(16, 28).setOffset(4, 3);
      } else if (def.type === 'crane_load') {
        body.setSize(46, 22).setOffset(4, 8);
      } else if (def.type === 'concrete_drip') {
        body.setSize(16, 24).setOffset(4, 3);
      } else if (def.type === 'excavator') {
        body.setSize(68, 48).setOffset(10, 14);
      } else if (def.type === 'magpie') {
        body.setSize(28, 18).setOffset(8, 7);
      } else if (def.type === 'portaloo') {
        body.setSize(16, 16).setOffset(4, 4);
      }

      let cabinSprite: Phaser.GameObjects.Sprite | undefined;
      let warningOverlay: Phaser.GameObjects.Text | undefined;
      let tetherLine: Phaser.GameObjects.Line | undefined;
      let initialState: RuntimeHazard['state'] = 'active';

      if (def.type === 'falling_spanner' || def.type === 'concrete_drip') {
        initialState = 'idle';
        sprite.setVisible(false);
        body.enable = false;
        warningOverlay = this.scene.add
          .text(def.x, def.y - 6, '⚠', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: def.type === 'falling_spanner' ? '#facc15' : '#e2e8f0',
            backgroundColor: '#7f1d1d',
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(18)
          .setVisible(false);
      } else if (def.type === 'crane_load') {
        tetherLine = this.scene.add
          .line(0, 0, def.x, def.y, def.x, def.y + (def.swingRadius ?? 72), 0xffbd3e, 0.9)
          .setOrigin(0, 0)
          .setLineWidth(2.5)
          .setDepth(14);
      } else if (def.type === 'magpie') {
        warningOverlay = this.scene.add
          .text(def.x, def.y - 20, 'CARK!', {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(18)
          .setVisible(false);
      } else if (def.type === 'portaloo') {
        initialState = 'idle';
        sprite.setVisible(false);
        body.enable = false;
        cabinSprite = this.scene.add
          .sprite(def.x, def.y, 'hazard-portaloo')
          .setDepth(13)
          .setFlipX((def.direction ?? 1) < 0);
        warningOverlay = this.scene.add
          .text(def.x, def.y - 34, '⚠', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#0369a1',
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(18)
          .setVisible(false);
      } else if (def.type === 'leaf_blower') {
        initialState = 'idle';
        body.enable = false;
        sprite.setFlipX((def.direction ?? 1) < 0);
        warningOverlay = this.scene.add
          .text(def.x, def.y - 40, 'DUSTING!', {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#3f6212',
            padding: { x: 4, y: 1 },
          })
          .setOrigin(0.5)
          .setDepth(18)
          .setVisible(false);
        tetherLine = this.scene.add
          .line(0, 0, def.x, def.y + 4, def.x + (def.direction ?? 1) * 190, def.y + 4, 0xe2e8f0, 0.55)
          .setOrigin(0, 0)
          .setLineWidth(8)
          .setDepth(12)
          .setVisible(false);
      }

      this.items.push({
        def,
        sprite,
        cabinSprite,
        warningOverlay,
        tetherLine,
        dir: def.direction ?? 1,
        phaseTimerMs: Math.random() * 600,
        state: initialState,
        angleRad: 0,
      });
    }
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    const mult = this.speedMultiplier;

    for (const h of this.items) {
      const { def, sprite } = h;
      const body = sprite.body as Phaser.Physics.Arcade.Body;

      switch (def.type) {
        case 'rolling_pipe': {
          const minX = def.minX ?? 40;
          const maxX = def.maxX ?? 920;
          sprite.x += h.dir * def.speed * mult * dt;
          sprite.angle += h.dir * 260 * mult * dt;
          if (sprite.x >= maxX) {
            sprite.x = maxX;
            h.dir = -1;
          } else if (sprite.x <= minX) {
            sprite.x = minX;
            h.dir = 1;
          }
          break;
        }

        case 'wheelbarrow':
        case 'excavator': {
          const minX = def.minX ?? 60;
          const maxX = def.maxX ?? 900;
          sprite.x += h.dir * def.speed * mult * dt;
          sprite.setFlipX(h.dir < 0);
          if (sprite.x >= maxX) {
            sprite.x = maxX;
            h.dir = -1;
          } else if (sprite.x <= minX) {
            sprite.x = minX;
            h.dir = 1;
          }
          break;
        }

        case 'falling_spanner':
        case 'concrete_drip': {
          const interval = (def.intervalMs ?? 3000) / Math.min(1.4, mult);
          const warning = def.warningMs ?? 750;
          const maxY = def.maxY ?? 504;

          if (h.state === 'idle') {
            h.phaseTimerMs += deltaMs;
            if (h.phaseTimerMs >= interval - warning) {
              h.state = 'warning';
              h.phaseTimerMs = 0;
              h.warningOverlay?.setPosition(def.x, def.y).setVisible(true);
            }
          } else if (h.state === 'warning') {
            h.phaseTimerMs += deltaMs;
            h.warningOverlay?.setAlpha(Math.floor(h.phaseTimerMs / 100) % 2 === 0 ? 1 : 0.35);
            if (h.phaseTimerMs >= warning) {
              h.state = 'active';
              h.phaseTimerMs = 0;
              h.warningOverlay?.setVisible(false);
              sprite.setPosition(def.x, def.y);
              sprite.setVisible(true);
              body.enable = true;
            }
          } else {
            sprite.y += def.speed * mult * dt;
            if (def.type === 'falling_spanner') {
              sprite.angle += 360 * dt;
            }
            if (sprite.y >= maxY) {
              h.state = 'idle';
              h.phaseTimerMs = 0;
              sprite.setVisible(false);
              body.enable = false;
            }
          }
          break;
        }

        case 'crane_load': {
          const radius = def.swingRadius ?? 72;
          const maxAngle = Phaser.Math.DegToRad(def.swingAngleDeg ?? 55);
          h.angleRad += def.speed * mult * dt;
          const theta = Math.sin(h.angleRad) * maxAngle;
          const lx = def.x + Math.sin(theta) * radius;
          const ly = def.y + Math.cos(theta) * radius;
          sprite.setPosition(lx, ly);
          h.tetherLine?.setTo(def.x, def.y, lx, ly);
          break;
        }

        case 'magpie': {
          const minX = def.minX ?? 80;
          const maxX = def.maxX ?? 880;
          const swoopDepth = def.swingRadius ?? 36;
          sprite.x += h.dir * def.speed * mult * dt;
          if (sprite.x >= maxX) {
            sprite.x = maxX;
            h.dir = -1;
          } else if (sprite.x <= minX) {
            sprite.x = minX;
            h.dir = 1;
          }
          h.angleRad += 2.6 * mult * dt;
          const swoopPhase = Math.sin(h.angleRad);
          sprite.y = def.y + Math.max(0, swoopPhase) * swoopDepth;
          sprite.setFlipX(h.dir < 0);
          sprite.setAngle(h.dir * Math.cos(h.angleRad) * 14);
          h.warningOverlay
            ?.setPosition(sprite.x, sprite.y - 22)
            .setVisible(swoopPhase > 0.55);
          break;
        }

        case 'portaloo': {
          const interval = (def.intervalMs ?? 3600) / mult;
          const warning = def.warningMs ?? 900;
          const dir = def.direction ?? 1;
          const pooSpeed = Math.max(240, def.speed * 220);
          const cabin = h.cabinSprite;

          if (h.state === 'idle') {
            cabin?.setPosition(def.x, def.y).setAngle(0).clearTint();
            sprite.setVisible(false);
            body.enable = false;
            h.phaseTimerMs += deltaMs;
            if (h.phaseTimerMs >= interval - warning) {
              h.state = 'warning';
              h.phaseTimerMs = 0;
              h.warningOverlay?.setText('⚠').setVisible(true);
            }
          } else if (h.state === 'warning') {
            h.phaseTimerMs += deltaMs;
            cabin?.setPosition(def.x + Math.sin(h.phaseTimerMs * 0.08) * 2.5, def.y);
            cabin?.setAngle(Math.sin(h.phaseTimerMs * 0.06) * 4);
            h.warningOverlay?.setAlpha(Math.floor(h.phaseTimerMs / 90) % 2 === 0 ? 1 : 0.35);
            if (h.phaseTimerMs >= warning) {
              h.state = 'active';
              h.phaseTimerMs = 0;
              cabin?.setPosition(def.x + dir * 4, def.y).setAngle(dir * 12);
              sprite.setPosition(def.x + dir * 14, def.y - 2);
              sprite.setAngle(0);
              sprite.setVisible(true);
              body.enable = true;
              h.warningOverlay?.setText('INCOMING!').setAlpha(1).setVisible(true);
            }
          } else {
            h.phaseTimerMs += deltaMs;
            if (h.phaseTimerMs > 320) {
              cabin?.setPosition(def.x, def.y).setAngle(0);
              h.warningOverlay?.setVisible(false);
            }
            sprite.x += dir * pooSpeed * mult * dt;
            sprite.y = def.y - 2 - Math.sin(Math.min(Math.PI, h.phaseTimerMs * 0.004)) * 22;
            sprite.angle += dir * 440 * dt;
            if (sprite.x < -30 || sprite.x > 990) {
              h.state = 'idle';
              h.phaseTimerMs = 0;
              sprite.setVisible(false);
              body.enable = false;
              cabin?.setPosition(def.x, def.y).setAngle(0);
              h.warningOverlay?.setVisible(false);
            }
          }
          break;
        }

        case 'leaf_blower': {
          const interval = (def.intervalMs ?? 3800) / mult;
          const warning = def.warningMs ?? 800;
          const blowDuration = 1400;
          const dir = def.direction ?? 1;
          sprite.setFlipX(dir < 0);

          if (h.state === 'idle') {
            h.tetherLine?.setVisible(false);
            h.warningOverlay?.setVisible(false);
            h.phaseTimerMs += deltaMs;
            if (h.phaseTimerMs >= interval - warning) {
              h.state = 'warning';
              h.phaseTimerMs = 0;
              h.warningOverlay?.setText('DUSTING!').setVisible(true);
            }
          } else if (h.state === 'warning') {
            h.phaseTimerMs += deltaMs;
            sprite.x = def.x + Math.sin(h.phaseTimerMs * 0.06) * 1.5;
            h.warningOverlay?.setAlpha(Math.floor(h.phaseTimerMs / 90) % 2 === 0 ? 1 : 0.35);
            if (h.phaseTimerMs >= warning) {
              h.state = 'active';
              h.phaseTimerMs = 0;
              sprite.x = def.x;
              h.warningOverlay?.setText('BLOWING!').setAlpha(1).setVisible(true);
              h.tetherLine?.setVisible(true);
            }
          } else {
            h.phaseTimerMs += deltaMs;
            sprite.x = def.x - dir * (1 + Math.sin(h.phaseTimerMs * 0.04) * 1.5);
            h.tetherLine?.setAlpha(0.3 + Math.abs(Math.sin(h.phaseTimerMs * 0.03)) * 0.45);
            if (h.phaseTimerMs >= blowDuration) {
              h.state = 'idle';
              h.phaseTimerMs = 0;
              sprite.x = def.x;
              h.tetherLine?.setVisible(false);
              h.warningOverlay?.setVisible(false);
            }
          }
          break;
        }

        default:
          break;
      }
    }
  }

  public getActiveLeafBlowerGusts(): Array<{ x: number; y: number; dir: 1 | -1; range: number }> {
    const gusts: Array<{ x: number; y: number; dir: 1 | -1; range: number }> = [];
    for (const h of this.items) {
      if (h.def.type === 'leaf_blower' && h.state === 'active') {
        gusts.push({
          x: h.def.x,
          y: h.def.y,
          dir: h.def.direction ?? 1,
          range: h.def.swingRadius ?? 210,
        });
      }
    }
    return gusts;
  }

  public clear(): void {
    for (const h of this.items) {
      h.cabinSprite?.destroy();
      h.warningOverlay?.destroy();
      h.tetherLine?.destroy();
    }
    this.items.length = 0;
    if (this.group && (this.group as unknown as { children?: unknown }).children) {
      this.group.clear(true, true);
    }
  }

  private getTextureForHazard(type: HazardDef['type']): string {
    switch (type) {
      case 'rolling_pipe':
        return 'hazard-pipe';
      case 'wheelbarrow':
        return 'hazard-wheelbarrow';
      case 'falling_spanner':
        return 'hazard-spanner';
      case 'crane_load':
        return 'hazard-crane-load';
      case 'concrete_drip':
        return 'hazard-concrete-drip';
      case 'excavator':
        return 'hazard-excavator';
      case 'loose_scaffold':
        return 'plat-unstable';
      case 'magpie':
        return 'hazard-magpie';
      case 'portaloo':
        return 'hazard-poo';
      case 'leaf_blower':
        return 'hazard-leaf_blower';
    }
  }
}
