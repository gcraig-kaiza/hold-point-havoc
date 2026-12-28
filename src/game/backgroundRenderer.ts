import Phaser from 'phaser';
import { GAME_WIDTH, PLAY_BOTTOM, PLAY_HEIGHT, PLAY_TOP } from '../core/config.ts';
import type { BackgroundTheme } from '../core/types.ts';

export function renderLevelBackground(
  scene: Phaser.Scene,
  theme: BackgroundTheme,
): void {
  const texKey = `bg-${theme}`;
  if (!scene.textures.exists(texKey)) {
    const tex = scene.textures.createCanvas(texKey, GAME_WIDTH, PLAY_HEIGHT);
    if (tex) {
      const ctx = tex.getContext();
      const skyColors: Record<BackgroundTheme, [string, string, string]> = {
        scaffold_yard: ['#0f2537', '#1a3f54', '#2e5d6b'],
        highrise_crane: ['#0b192c', '#152e47', '#264661'],
        bridge_river: ['#0b2236', '#143c57', '#235e78'],
        final_pour: ['#211124', '#3d1e32', '#693439'],
      };
      const [c0, c1, c2] = skyColors[theme];
      const grad = ctx.createLinearGradient(0, 0, 0, PLAY_HEIGHT);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.55, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, PLAY_HEIGHT);

      // Soft horizon sun/floodlight glow
      const glow = ctx.createRadialGradient(
        GAME_WIDTH * 0.72,
        PLAY_HEIGHT * 0.7,
        20,
        GAME_WIDTH * 0.72,
        PLAY_HEIGHT * 0.7,
        260,
      );
      glow.addColorStop(0, theme === 'final_pour' ? 'rgba(249,115,22,0.24)' : 'rgba(251,191,36,0.18)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, GAME_WIDTH, PLAY_HEIGHT);

      // Distant city skyline
      ctx.fillStyle = 'rgba(13, 24, 36, 0.72)';
      const buildings = [
        { x: 18, w: 88, h: 170 },
        { x: 122, w: 66, h: 125 },
        { x: 210, w: 112, h: 215 },
        { x: 344, w: 78, h: 145 },
        { x: 446, w: 120, h: 230 },
        { x: 590, w: 84, h: 160 },
        { x: 700, w: 108, h: 205 },
        { x: 830, w: 110, h: 175 },
      ];
      for (const b of buildings) {
        ctx.fillRect(b.x, PLAY_HEIGHT - b.h, b.w, b.h);
      }

      // Soft lit windows
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      for (const b of buildings) {
        for (let wy = PLAY_HEIGHT - b.h + 18; wy < PLAY_HEIGHT - 36; wy += 22) {
          for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 18) {
            if ((wx + wy) % 3 === 0) {
              ctx.fillRect(wx, wy, 7, 10);
            }
          }
        }
      }

      tex.refresh();
    }
  }

  scene.add
    .image(GAME_WIDTH / 2, PLAY_TOP + PLAY_HEIGHT / 2, texKey)
    .setDepth(-20);

  const g = scene.add.graphics().setDepth(-18);

  // Midground temporary site mesh fencing
  for (let x = 70; x < GAME_WIDTH; x += 280) {
    g.fillStyle(0x35565a, 0.5);
    g.fillRect(x, PLAY_BOTTOM - 110, 180, 3);
    g.fillRect(x, PLAY_BOTTOM - 56, 180, 3);
    for (let post = x; post <= x + 180; post += 45) {
      g.fillRect(post, PLAY_BOTTOM - 113, 4, 90);
    }
    g.lineStyle(1, 0x62807e, 0.35);
    for (let mesh = x; mesh < x + 180; mesh += 14) {
      g.lineBetween(mesh, PLAY_BOTTOM - 107, Math.min(mesh + 22, x + 180), PLAY_BOTTOM - 56);
    }
  }

  if (theme === 'highrise_crane' || theme === 'final_pour') {
    g.lineStyle(2, 0x64748b, 0.55);
    g.strokeRect(610, PLAY_TOP + 18, 24, PLAY_HEIGHT - 24);
    g.fillStyle(0x64748b, 0.55);
    g.fillRect(360, PLAY_TOP + 30, 390, 10);

    const beacon = scene.add.circle(622, PLAY_TOP + 14, 5, 0xef4444).setDepth(-15);
    scene.tweens.add({
      targets: beacon,
      alpha: 0.15,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
  }

  if (theme === 'bridge_river') {
    g.fillStyle(0x0284c7, 0.85);
    g.fillRect(305, PLAY_BOTTOM - 32, 350, 32);
    const shimmer = scene.add.rectangle(480, PLAY_BOTTOM - 22, 260, 4, 0xbae6fd, 0.55).setDepth(-15);
    scene.tweens.add({
      targets: shimmer,
      x: 500,
      alpha: 0.2,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    g.fillStyle(0x334155, 0.75);
    g.fillRect(298, PLAY_TOP + 50, 18, PLAY_HEIGHT - 50);
    g.fillRect(644, PLAY_TOP + 50, 18, PLAY_HEIGHT - 50);
  }

  if (theme === 'scaffold_yard' || theme === 'final_pour') {
    g.fillStyle(0x172b3a, 0.85);
    g.fillRect(20, PLAY_TOP + 14, 188, 26);
    g.lineStyle(1.5, 0xf97316, 0.8);
    g.strokeRect(20, PLAY_TOP + 14, 188, 26);
    scene.add
      .text(114, PLAY_TOP + 27, 'ASSURE // SITE ITP-001', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffbd3e',
      })
      .setOrigin(0.5)
      .setDepth(-15);
  }
}
