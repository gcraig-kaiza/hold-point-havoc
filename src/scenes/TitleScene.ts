import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../core/config.ts';
import { formatScore } from '../core/scoring.ts';
import { gameContext } from '../game/gameContext.ts';
import { CAMPAIGN_LEVELS } from '../levels/index.ts';

export class TitleScene extends Phaser.Scene {
  private bazza!: Phaser.GameObjects.Sprite;
  private heroMulletGraphics!: Phaser.GameObjects.Graphics;
  private megaMulletBadge!: Phaser.GameObjects.Text;
  private keyHistory: string[] = [];
  private sunburst!: Phaser.GameObjects.Graphics;
  private hazardStripe!: Phaser.GameObjects.TileSprite;
  private sparks: Array<{ sprite: Phaser.GameObjects.Image; speedY: number; driftX: number }> = [];
  private soundBtnText!: Phaser.GameObjects.Text;
  private crtBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    gameContext.sound.stopMusic();
    this.sparks = [];

    // Smooth atmospheric sky backdrop with blueprint grid & site silhouettes
    if (!this.textures.exists('title-bg')) {
      const tex = this.textures.createCanvas('title-bg', GAME_WIDTH, GAME_HEIGHT);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
        grad.addColorStop(0, '#07111d');
        grad.addColorStop(0.5, '#11293b');
        grad.addColorStop(1, '#1f4959');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        // Subtle blueprint grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x < GAME_WIDTH; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, GAME_HEIGHT);
          ctx.stroke();
        }
        for (let y = 0; y < GAME_HEIGHT; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(GAME_WIDTH, y);
          ctx.stroke();
        }

        // Distant construction site silhouettes: open steel frames & lattice cranes
        const siteSilhouette = 'rgba(8, 18, 30, 0.58)';
        const drawLatticeCrane = (
          mastX: number,
          topY: number,
          jibLeft: number,
          jibRight: number,
          hookX: number,
          hookDrop: number,
        ) => {
          const mastW = 14;
          const jibY = topY + 24;
          ctx.strokeStyle = siteSilhouette;
          ctx.fillStyle = siteSilhouette;

          // Lattice mast
          ctx.lineWidth = 2.5;
          ctx.strokeRect(mastX - mastW / 2, jibY, mastW, 446 - jibY);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let y = jibY; y < 446; y += 18) {
            ctx.moveTo(mastX - mastW / 2, y);
            ctx.lineTo(mastX + mastW / 2, Math.min(446, y + 18));
            ctx.moveTo(mastX + mastW / 2, y);
            ctx.lineTo(mastX - mastW / 2, Math.min(446, y + 18));
          }
          ctx.stroke();

          // A-frame apex & operator cab
          ctx.beginPath();
          ctx.moveTo(mastX - mastW / 2, jibY);
          ctx.lineTo(mastX, topY);
          ctx.lineTo(mastX + mastW / 2, jibY);
          ctx.stroke();
          ctx.fillRect(mastX + mastW / 2, jibY + 4, 14, 14);

          // Lattice jib & counter-jib
          ctx.lineWidth = 2;
          ctx.strokeRect(jibLeft, jibY - 8, jibRight - jibLeft, 8);
          ctx.beginPath();
          for (let x = jibLeft; x < jibRight; x += 16) {
            ctx.moveTo(x, jibY - 8);
            ctx.lineTo(Math.min(jibRight, x + 16), jibY);
          }
          ctx.stroke();

          // Counterweight block
          ctx.fillRect(jibLeft + 6, jibY, 24, 12);

          // Guy wires
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(mastX, topY);
          ctx.lineTo(jibLeft + 18, jibY - 8);
          ctx.moveTo(mastX, topY);
          ctx.lineTo(jibRight - 22, jibY - 8);
          ctx.stroke();

          // Trolley, cable & suspended steel beam
          ctx.fillRect(hookX - 5, jibY, 10, 5);
          ctx.beginPath();
          ctx.moveTo(hookX, jibY + 5);
          ctx.lineTo(hookX, jibY + hookDrop);
          ctx.stroke();
          ctx.fillRect(hookX - 18, jibY + hookDrop, 36, 5);
        };

        const drawSteelFrame = (x: number, y: number, w: number, h: number, bays: number) => {
          ctx.strokeStyle = siteSilhouette;
          ctx.lineWidth = 2.5;
          const colW = w / bays;
          // Vertical columns
          for (let i = 0; i <= bays; i++) {
            ctx.beginPath();
            ctx.moveTo(x + i * colW, y);
            ctx.lineTo(x + i * colW, y + h);
            ctx.stroke();
          }
          // Floor beams & diagonal scaffolding bracing
          const floors = Math.max(2, Math.floor(h / 42));
          const floorH = h / floors;
          for (let f = 0; f < floors; f++) {
            const fy = y + f * floorH;
            ctx.beginPath();
            ctx.moveTo(x, fy);
            ctx.lineTo(x + w, fy);
            ctx.stroke();
          }
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let i = 0; i < bays; i++) {
            const bx = x + i * colW;
            ctx.moveTo(bx, y);
            ctx.lineTo(bx + colW, y + floorH);
            ctx.moveTo(bx + colW, y + floorH);
            ctx.lineTo(bx, y + floorH * 2);
          }
          ctx.stroke();
        };

        // Open steel-frame structures under construction
        drawSteelFrame(455, 316, 110, 130, 3);
        drawSteelFrame(825, 292, 115, 154, 3);

        // Two prominent lattice tower cranes
        drawLatticeCrane(530, 108, 430, 680, 625, 58);
        drawLatticeCrane(870, 74, 720, 945, 765, 64);

        // Warm spotlight glow behind hero showcase
        const glow = ctx.createRadialGradient(720, 245, 25, 720, 245, 260);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
        glow.addColorStop(0.5, 'rgba(249, 115, 22, 0.16)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        tex.refresh();
      }
    }
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'title-bg');

    // Hazard chevron texture for scrolling girder trim
    if (!this.textures.exists('title-hazard-stripe')) {
      const stripeTex = this.textures.createCanvas('title-hazard-stripe', 32, 10);
      if (stripeTex) {
        const sctx = stripeTex.getContext();
        sctx.fillStyle = '#0f172a';
        sctx.fillRect(0, 0, 32, 10);
        sctx.fillStyle = '#f59e0b';
        sctx.beginPath();
        sctx.moveTo(0, 10);
        sctx.lineTo(10, 0);
        sctx.lineTo(22, 0);
        sctx.lineTo(12, 10);
        sctx.closePath();
        sctx.fill();
        stripeTex.refresh();
      }
    }

    // Rotating arcade sunburst behind Bazza
    this.sunburst = this.add.graphics({ x: 720, y: 245 });
    for (let i = 0; i < 12; i++) {
      const a0 = (i * Math.PI * 2) / 12;
      const a1 = a0 + Math.PI / 22;
      this.sunburst.fillStyle(i % 2 === 0 ? 0xfbbf24 : 0xf97316, 0.12);
      this.sunburst.beginPath();
      this.sunburst.moveTo(0, 0);
      this.sunburst.lineTo(Math.cos(a0) * 230, Math.sin(a0) * 230);
      this.sunburst.lineTo(Math.cos(a1) * 230, Math.sin(a1) * 230);
      this.sunburst.closePath();
      this.sunburst.fillPath();
    }

    // Drifting welding sparks / embers
    const sparkColors = [0xfbbf24, 0xf97316, 0x38bdf8, 0xfde047];
    for (let i = 0; i < 22; i++) {
      const spark = this.add
        .image(
          Math.random() * GAME_WIDTH,
          Math.random() * 435,
          'pixel-particle',
        )
        .setTint(sparkColors[i % sparkColors.length]!)
        .setAlpha(0.35 + Math.random() * 0.5)
        .setScale(0.7 + Math.random() * 0.9);
      this.sparks.push({
        sprite: spark,
        speedY: 16 + Math.random() * 28,
        driftX: (Math.random() - 0.5) * 14,
      });
    }

    const g = this.add.graphics();
    // Industrial floor + scrolling hazard stripe
    g.fillStyle(0x14202e, 1).fillRect(0, 446, GAME_WIDTH, 94);
    this.hazardStripe = this.add
      .tileSprite(GAME_WIDTH / 2, 443, GAME_WIDTH, 10, 'title-hazard-stripe')
      .setOrigin(0.5);

    // Top Assure badge
    this.add
      .rectangle(160, 38, 250, 32, 0x172b3a)
      .setStrokeStyle(2, 0xffbd3e);
    this.add
      .text(160, 38, 'ASSURE // QUALITY, SORTED.', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH - 36,
        38,
        `HIGH SCORE: ${formatScore(gameContext.session.highScore)}`,
        {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fdf4db',
        },
      )
      .setOrigin(1, 0.5);

    // Left hero column: 3D Arcade Title + Tagline + Buttons
    this.add.text(61, 91, 'HOLD POINT', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '52px',
      fontStyle: 'bold',
      color: '#7c2d12',
    });
    this.add.text(56, 86, 'HOLD POINT', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '52px',
      fontStyle: 'bold',
      color: '#ffbd3e',
      stroke: '#1e293b',
      strokeThickness: 8,
    });

    const havocShadow = this.add.text(62, 146, 'HAVOC', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '60px',
      fontStyle: 'bold',
      color: '#431407',
    });
    const havocTitle = this.add.text(56, 140, 'HAVOC', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '60px',
      fontStyle: 'bold',
      color: '#f97316',
      stroke: '#1e293b',
      strokeThickness: 8,
    });
    this.tweens.add({
      targets: [havocTitle, havocShadow],
      scaleX: 1.03,
      scaleY: 1.03,
      duration: 900,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    const tagline = this.add.text(58, 212, 'ZERO DEFECTS. FULL MULLET.', {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#38bdf8',
    });
    this.tweens.add({
      targets: tagline,
      alpha: 0.7,
      duration: 700,
      yoyo: true,
      repeat: -1,
    });

    this.add.text(
      58,
      238,
      "Deadline Dave's ready to pour. Grab your clipboard, spot Bodgy Bruce's work, and release the hold point.",
      {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        color: '#e2e8f0',
        wordWrap: { width: 440 },
      },
    );

    // Primary CTA with animated glow ring (kept centered at 196, 322)
    const ctaGlow = this.add
      .rectangle(196, 322, 286, 54, 0xfbbf24, 0.25)
      .setStrokeStyle(2, 0xfde047, 0.7);
    this.tweens.add({
      targets: ctaGlow,
      scaleX: 1.04,
      scaleY: 1.12,
      alpha: 0.05,
      duration: 850,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    this.createMenuButton(196, 322, 276, 46, 'PRESS START, LEGEND  →', 0xf97316, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });

    let btnY = 382;
    if (gameContext.session.arcadeModeUnlocked) {
      this.createMenuButton(196, btnY, 276, 38, 'ARCADE LOOP MODE', 0x0284c7, () => {
        gameContext.sound.unlock();
        gameContext.sound.playSfx('uiClick');
        gameContext.session.startNewGame(true, gameContext.session.highScore);
        this.scene.start('LevelIntroScene');
      });
      btnY += 46;
    }

    this.createMenuButton(124, btnY, 132, 36, 'HIGH SCORES', 0x172b3a, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      this.scene.start('HighScoreScene');
    });

    this.createMenuButton(268, btnY, 132, 36, 'HOW TO PLAY', 0x172b3a, () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      this.scene.start('InstructionsScene');
    });

    // Right showcase: High-res Hero Bazza standing on a steel beam + collectibles
    this.add.tileSprite(720, 366, 280, 18, 'plat-steel_beam');
    this.heroMulletGraphics = this.add.graphics().setVisible(gameContext.session.megaMulletMode);
    this.bazza = this.add.sprite(
      720,
      232,
      gameContext.session.megaMulletMode ? 'bazza-hero-no-mullet' : 'bazza-hero',
    );
    const mulletHitZone = this.add
      .zone(676, 202, 84, 96)
      .setInteractive({ useHandCursor: true });
    mulletHitZone.on('pointerdown', () => {
      this.toggleMegaMulletMode();
    });
    this.tweens.add({
      targets: [this.bazza, mulletHitZone],
      y: '-=10',
      duration: 900,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    this.megaMulletBadge = this.add
      .text(720, 118, '★ MEGA MULLET MODE ON ★', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#422006',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setVisible(gameContext.session.megaMulletMode);
    const clipboard = this.add.sprite(596, 338, 'item-clipboard');
    this.tweens.add({
      targets: clipboard,
      y: 330,
      angle: -4,
      duration: 1100,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    const holdPoint = this.add.sprite(844, 325, 'hold-point-locked');
    this.tweens.add({
      targets: holdPoint,
      y: 319,
      duration: 1050,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    this.add
      .rectangle(720, 404, 248, 26, 0x0f172a, 0.85)
      .setStrokeStyle(1.5, 0xfbbf24, 0.7);
    const insertSmoko = this.add
      .text(720, 404, 'INSERT SMOKO TO CONTINUE', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffebad',
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: insertSmoko,
      alpha: 0.25,
      duration: 550,
      yoyo: true,
      repeat: -1,
    });

    // Bottom toggles & legend
    const soundLabel = (): string =>
      gameContext.saveData.audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
    const crtLabel = (): string =>
      gameContext.saveData.visual.crtEnabled ? 'CRT: ON' : 'CRT: OFF';

    this.soundBtnText = this.createSmallToggle(126, 492, soundLabel(), () => {
      gameContext.sound.unlock();
      gameContext.updateAudioSettings({ muted: !gameContext.saveData.audio.muted });
      this.soundBtnText.setText(soundLabel());
      gameContext.sound.playSfx('uiClick');
    });

    this.crtBtnText = this.createSmallToggle(276, 492, crtLabel(), () => {
      gameContext.sound.unlock();
      gameContext.toggleCrt();
      this.crtBtnText.setText(crtLabel());
      gameContext.sound.playSfx('uiClick');
    });

    this.add
      .text(GAME_WIDTH - 36, 492, 'MOVE: ARROWS / WASD   |   JUMP: SPACE   |   INSPECT: E', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#cbd5e1',
      })
      .setOrigin(1, 0.5);

    this.input.keyboard?.once('keydown-SPACE', () => {
      gameContext.sound.unlock();
      gameContext.sound.playSfx('uiClick');
      gameContext.session.startNewGame(false, gameContext.session.highScore);
      this.scene.start('LevelIntroScene');
    });

    // Secret Mega Mullet Mode: type MULLET, enter Konami arrows, or click Hero Bazza
    this.keyHistory = [];
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.ctrlKey) {
        const match = /^Digit([1-9])$/.exec(event.code);
        if (!match) return;
        const idx = Number.parseInt(match[1]!, 10) - 1;
        if (idx >= 0 && idx < CAMPAIGN_LEVELS.length) {
          event.preventDefault();
          gameContext.sound.unlock();
          gameContext.sound.playSfx('uiClick');
          gameContext.session.startNewGame(false, gameContext.session.highScore);
          gameContext.session.currentLevelIndex = idx;
          this.scene.start('GameScene');
        }
        return;
      }

      const token = event.key.length === 1 ? event.key.toUpperCase() : event.code;
      this.keyHistory.push(token);
      if (this.keyHistory.length > 10) {
        this.keyHistory.shift();
      }
      const tail6 = this.keyHistory.slice(-6).join('');
      const tail8 = this.keyHistory.slice(-8).join(',');
      if (
        tail6 === 'MULLET' ||
        tail8 === 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight'
      ) {
        this.keyHistory = [];
        this.toggleMegaMulletMode();
      }
    });
  }

  private toggleMegaMulletMode(): void {
    const next = !gameContext.session.megaMulletMode;
    gameContext.session.megaMulletMode = next;
    gameContext.sound.unlock();
    gameContext.sound.playSfx(next ? 'powerUp' : 'uiClick');
    this.bazza.setTexture(next ? 'bazza-hero-no-mullet' : 'bazza-hero');
    this.heroMulletGraphics.setVisible(next);
    this.megaMulletBadge.setVisible(next);
  }

  public update(time: number, delta: number): void {
    const dt = delta / 1000;
    this.sunburst.rotation += dt * 0.22;
    this.hazardStripe.tilePositionX += dt * 36;

    if (gameContext.session.megaMulletMode) {
      this.drawHeroMegaMullet(time);
    }

    for (const s of this.sparks) {
      s.sprite.y -= s.speedY * dt;
      s.sprite.x += s.driftX * dt;
      if (s.sprite.y < -8) {
        s.sprite.y = 436;
        s.sprite.x = Math.random() * GAME_WIDTH;
      }
    }
  }

  private drawHeroMegaMullet(timeMs: number): void {
    this.heroMulletGraphics.setVisible(true);
    this.heroMulletGraphics.clear();

    const t = timeMs * 0.008;
    const anchorX = this.bazza.x - 32;
    const anchorY = this.bazza.y - 44;

    const locks = [
      { yOff: -14, len: 108, thickness: 14, color: 0x3b1a10, phase: 0 },
      { yOff: -4, len: 122, thickness: 16, color: 0x5e2e1c, phase: 0.7 },
      { yOff: 8, len: 116, thickness: 15, color: 0x8c4a2b, phase: 1.4 },
      { yOff: 20, len: 98, thickness: 12, color: 0x5e2e1c, phase: 2.1 },
      { yOff: 2, len: 104, thickness: 5, color: 0xfbbf24, phase: 0.4 },
    ];

    for (const lock of locks) {
      const wave1 = Math.sin(t + lock.phase) * 9;
      const wave2 = Math.sin(t * 1.35 - 1.1 + lock.phase) * 16;
      const x0 = anchorX;
      const y0 = anchorY + lock.yOff;
      const x1 = anchorX - lock.len * 0.48;
      const y1 = y0 + 16 + wave1;
      const x2 = anchorX - lock.len;
      const y2 = y0 + 28 + wave2;

      this.heroMulletGraphics.lineStyle(lock.thickness, lock.color, 0.96);
      this.heroMulletGraphics.beginPath();
      this.heroMulletGraphics.moveTo(x0, y0);
      this.heroMulletGraphics.lineTo(x1, y1);
      this.heroMulletGraphics.lineTo(x2, y2);
      this.heroMulletGraphics.strokePath();
    }
  }

  private createMenuButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    onClick: () => void,
  ): void {
    const bg = this.add
      .rectangle(x, y, w, h, fillColor)
      .setStrokeStyle(2, 0xffbd3e)
      .setInteractive({ useHandCursor: true });
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fdf4db',
      })
      .setOrigin(0.5);

    bg.on('pointerover', () => {
      bg.setScale(1.03);
      text.setScale(1.03);
    });
    bg.on('pointerout', () => {
      bg.setScale(1);
      text.setScale(1);
    });
    bg.on('pointerdown', onClick);
  }

  private createSmallToggle(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const bg = this.add
      .rectangle(x, y, 134, 30, 0x172b3a)
      .setStrokeStyle(1.5, 0x64748b)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    bg.on('pointerdown', onClick);
    return txt;
  }
}
