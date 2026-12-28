import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  interactJustPressed: boolean;
  pauseJustPressed: boolean;
}

type TouchId = 'left' | 'right' | 'up' | 'down' | 'jump' | 'interact';

interface TouchButtonZone {
  id: TouchId;
  rect: Phaser.Geom.Rectangle;
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  baseColor: number;
  activeColor: number;
}

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
]);

export class InputController {
  private readonly scene: Phaser.Scene;
  private readonly downCodes = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private pauseQueued = false;

  private touchButtons: TouchButtonZone[] = [];
  private activeTouchStates: Record<TouchId, boolean> = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    interact: false,
  };
  private prevTouchStates: Record<TouchId, boolean> = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    interact: false,
  };
  private pointerAssignments = new Map<number, TouchId>();
  private container: Phaser.GameObjects.Container | null = null;
  private readonly touchVisible: boolean;

  private readonly onWindowKeyDown = (event: KeyboardEvent): void => {
    if (this.scene.scene.isPaused()) return;
    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }
    this.downCodes.add(event.code);
    if (!event.repeat) {
      if (event.code === 'Space') this.jumpQueued = true;
      if (event.code === 'KeyE') this.interactQueued = true;
      if (event.code === 'Escape') this.pauseQueued = true;
    }
  };

  private readonly onWindowKeyUp = (event: KeyboardEvent): void => {
    this.downCodes.delete(event.code);
  };

  private readonly onWindowBlur = (): void => {
    this.downCodes.clear();
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onWindowKeyDown, { passive: false });
      window.addEventListener('keyup', this.onWindowKeyUp);
      window.addEventListener('blur', this.onWindowBlur);
    }

    this.scene.input.addPointer(2);
    this.touchVisible =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    this.buildTouchOverlay();
    this.bindPointerEvents();
  }

  public sample(): InputSnapshot {
    const t = this.activeTouchStates;
    const pt = this.prevTouchStates;

    const left = this.downCodes.has('ArrowLeft') || this.downCodes.has('KeyA') || t.left;
    const right = this.downCodes.has('ArrowRight') || this.downCodes.has('KeyD') || t.right;
    const up = this.downCodes.has('ArrowUp') || this.downCodes.has('KeyW') || t.up;
    const down = this.downCodes.has('ArrowDown') || this.downCodes.has('KeyS') || t.down;
    const jumpHeld = this.downCodes.has('Space') || t.jump;

    const jumpJustPressed = Boolean(this.jumpQueued || (t.jump && !pt.jump));
    const interactJustPressed = Boolean(this.interactQueued || (t.interact && !pt.interact));
    const pauseJustPressed = Boolean(this.pauseQueued);

    this.jumpQueued = false;
    this.interactQueued = false;
    this.pauseQueued = false;
    this.prevTouchStates = { ...this.activeTouchStates };

    return {
      left,
      right,
      up,
      down,
      jumpHeld,
      jumpJustPressed,
      interactJustPressed,
      pauseJustPressed,
    };
  }

  public setInteractHighlighted(active: boolean, labelText = 'ACT'): void {
    const btn = this.touchButtons.find((b) => b.id === 'interact');
    if (!btn) return;
    btn.label.setText(labelText);
    if (!this.activeTouchStates.interact) {
      btn.bg.setFillStyle(active ? 0x16a34a : btn.baseColor, 0.72);
      btn.bg.setStrokeStyle(2, active ? 0x86efac : 0xffbd3e);
    }
  }

  public destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onWindowKeyDown);
      window.removeEventListener('keyup', this.onWindowKeyUp);
      window.removeEventListener('blur', this.onWindowBlur);
    }
    this.scene.input.off('pointerdown', this.handlePointerDown, this);
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.scene.input.off('pointerup', this.handlePointerUp, this);
    this.container?.destroy();
  }

  private buildTouchOverlay(): void {
    const c = this.scene.add.container(0, 0).setDepth(500);
    c.setAlpha(this.touchVisible ? 1 : 0.001);
    this.container = c;

    const addBtn = (
      id: TouchId,
      cx: number,
      cy: number,
      w: number,
      h: number,
      text: string,
      baseColor: number,
      activeColor: number,
      strokeColor = 0x94a3b8,
    ): void => {
      const bg = this.scene.add
        .rectangle(cx, cy, w, h, baseColor, 0.65)
        .setStrokeStyle(2, strokeColor);
      const label = this.scene.add
        .text(cx, cy, text, {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#f8fafc',
        })
        .setOrigin(0.5);
      c.add([bg, label]);
      this.touchButtons.push({
        id,
        rect: new Phaser.Geom.Rectangle(cx - w / 2, cy - h / 2, w, h),
        bg,
        label,
        baseColor,
        activeColor,
      });
    };

    // Bottom-left D-pad overlay
    const baseY = GAME_HEIGHT - 54;
    addBtn('left', 48, baseY, 54, 48, '◀', 0x172b3a, 0xf97316);
    addBtn('right', 160, baseY, 54, 48, '▶', 0x172b3a, 0xf97316);
    addBtn('up', 104, baseY - 34, 48, 38, '▲', 0x172b3a, 0xf97316);
    addBtn('down', 104, baseY + 24, 48, 38, '▼', 0x172b3a, 0xf97316);

    // Bottom-right action buttons
    addBtn('interact', GAME_WIDTH - 156, baseY, 74, 54, 'ACT', 0x1e3a8a, 0x22c55e, 0xffbd3e);
    addBtn('jump', GAME_WIDTH - 64, baseY, 80, 62, 'JUMP', 0xc2410c, 0xf97316, 0xfde047);
  }

  private bindPointerEvents(): void {
    this.scene.input.on('pointerdown', this.handlePointerDown, this);
    this.scene.input.on('pointermove', this.handlePointerMove, this);
    this.scene.input.on('pointerup', this.handlePointerUp, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const hit = this.findButtonAt(pointer.x, pointer.y);
    if (hit) {
      this.pointerAssignments.set(pointer.id, hit.id);
      this.recomputeTouchStates();
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!pointer.isDown) return;
    const hit = this.findButtonAt(pointer.x, pointer.y);
    if (hit) {
      this.pointerAssignments.set(pointer.id, hit.id);
    } else {
      this.pointerAssignments.delete(pointer.id);
    }
    this.recomputeTouchStates();
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.pointerAssignments.has(pointer.id)) {
      this.pointerAssignments.delete(pointer.id);
      this.recomputeTouchStates();
    }
  }

  private findButtonAt(x: number, y: number): TouchButtonZone | undefined {
    return this.touchButtons.find((b) => b.rect.contains(x, y));
  }

  private recomputeTouchStates(): void {
    const next: Record<TouchId, boolean> = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      interact: false,
    };

    for (const id of this.pointerAssignments.values()) {
      next[id] = true;
    }

    this.activeTouchStates = next;
    for (const btn of this.touchButtons) {
      btn.bg.setFillStyle(next[btn.id] ? btn.activeColor : btn.baseColor, 0.72);
    }
  }
}
