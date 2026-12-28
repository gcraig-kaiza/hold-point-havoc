import Phaser from 'phaser';

function createSmoothTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = true;
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.refresh();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const INK = '#1e2430';

type BazzaPose =
  | 'idle0'
  | 'idle1'
  | 'run0'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'jump'
  | 'fall'
  | 'climb0'
  | 'climb1'
  | 'inspect'
  | 'celebrate';

function drawBazzaPose(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  pose: BazzaPose,
  includeMullet = true,
  includeHardHat = true,
): void {
  ctx.save();
  // Shift +4px inside 52px frame so body stays centered while mullet has room to flap!
  ctx.translate(ox + 4, oy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const bob = pose === 'idle1' || pose === 'run1' || pose === 'run3' ? 1.8 : 0;
  const isClimb = pose === 'climb0' || pose === 'climb1';

  // Hero Mullet flap parameters per pose
  const mulletSpec: Record<BazzaPose, { flow: number; tipLift: number; spread: number }> = {
    idle0: { flow: 1, tipLift: 0, spread: 0 },
    idle1: { flow: 2, tipLift: 1.5, spread: 0.5 },
    run0: { flow: 6.5, tipLift: -2.5, spread: 1.5 },
    run1: { flow: 5, tipLift: 1.5, spread: 1 },
    run2: { flow: 7.5, tipLift: -3.5, spread: 2 },
    run3: { flow: 5.5, tipLift: 1.5, spread: 1 },
    jump: { flow: 6.5, tipLift: 2.5, spread: 1.5 },
    fall: { flow: 5.5, tipLift: -5.5, spread: 2 },
    climb0: { flow: 0, tipLift: -1, spread: 1 },
    climb1: { flow: 0, tipLift: 1, spread: 1 },
    inspect: { flow: 2, tipLift: -1, spread: 0.5 },
    celebrate: { flow: 3, tipLift: -3, spread: 2 },
  };
  const { flow, tipLift, spread } = mulletSpec[pose];

  // 1. Flowing Brown Mullet (the hero!)
  if (includeMullet) {
    ctx.save();
    ctx.translate(0, bob);
    if (isClimb) {
      const grad = ctx.createLinearGradient(12, 12, 32, 36);
      grad.addColorStop(0, '#7c3f26');
      grad.addColorStop(1, '#4a2318');
      ctx.fillStyle = grad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      roundRect(ctx, 10, 13 + tipLift * 0.5, 24, 24, 7);
      ctx.fill();
      ctx.stroke();

      // Hair sheen
      ctx.strokeStyle = '#a85f3e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 19 + tipLift * 0.5);
      ctx.lineTo(30, 19 + tipLift * 0.5);
      ctx.moveTo(13, 26 + tipLift * 0.5);
      ctx.lineTo(31, 26 + tipLift * 0.5);
      ctx.stroke();
    } else {
      const mx = 8 - flow;
      const tailY = 31 + tipLift;
      const mulletGrad = ctx.createLinearGradient(mx, 14, mx + 14, tailY);
      mulletGrad.addColorStop(0, '#85462b');
      mulletGrad.addColorStop(0.55, '#5c2d1e');
      mulletGrad.addColorStop(1, '#3d1c13');
      ctx.fillStyle = mulletGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, 13);
      ctx.quadraticCurveTo(mx + 2, 16 + tipLift * 0.4, mx - 2, 23 + tipLift * 0.7);
      ctx.quadraticCurveTo(mx - 3, tailY + 2, mx + 3, tailY + spread);
      ctx.quadraticCurveTo(mx + 7, tailY - 2, mx + 9, tailY - 4 + spread * 0.5);
      ctx.quadraticCurveTo(13, 33, 17, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Flapping mullet lock highlights
      ctx.strokeStyle = '#b86b43';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(14, 19);
      ctx.quadraticCurveTo(mx + 4, 21 + tipLift * 0.5, mx + 2, tailY - 1);
      ctx.moveTo(14, 24);
      ctx.quadraticCurveTo(mx + 6, 26 + tipLift * 0.5, mx + 6, tailY - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Legs & Steel-Capped Boots
  const drawBoot = (bx: number, by: number, mainCol: string, darkCol: string) => {
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, bx, by, 12, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Steel toe cap
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, bx + 7, by + 1.5, 4, 4, 1.5);
    ctx.fill();

    // Boot sole
    ctx.fillStyle = darkCol;
    roundRect(ctx, bx + 0.5, by + 6, 11, 2.5, 1);
    ctx.fill();
  };

  const rearX = pose === 'run0' || pose === 'run2' ? 6 : pose === 'jump' ? 10 : 12;
  const leadX = pose === 'run0' || pose === 'run2' ? 24 : pose === 'jump' ? 22 : 21;
  const rearY =
    pose === 'run1' || pose === 'run3'
      ? 53
      : pose === 'jump'
        ? 51
        : pose === 'fall'
          ? 54
          : isClimb
            ? pose === 'climb0'
              ? 52
              : 58
            : 58;
  const leadY =
    pose === 'jump'
      ? 49
      : pose === 'fall'
        ? 55
        : isClimb
          ? pose === 'climb0'
            ? 58
            : 52
          : 58;

  // Legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#e0965a';
  roundRect(ctx, rearX + 2, 44, 7, Math.max(4, rearY - 43), 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8ad68';
  roundRect(ctx, leadX + 2, 44, 7, Math.max(4, leadY - 43), 2);
  ctx.fill();
  ctx.stroke();

  drawBoot(rearX, rearY, '#6b4d42', '#332421');
  drawBoot(leadX, leadY, '#855847', '#422a23');

  // 3. Navy Tradie Cargo Shorts
  ctx.save();
  ctx.translate(0, bob);
  const shortsGrad = ctx.createLinearGradient(12, 37, 12, 48);
  shortsGrad.addColorStop(0, '#334663');
  shortsGrad.addColorStop(1, '#1e2c42');
  ctx.fillStyle = shortsGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, 12, 37, 20, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Belt & brass buckle
  ctx.fillStyle = '#3b2822';
  ctx.fillRect(13, 37.5, 18, 2.5);
  ctx.fillStyle = '#fbbf24';
  roundRect(ctx, 20, 37.5, 4, 2.5, 0.8);
  ctx.fill();

  // 4. Hi-Vis Orange Shirt + Silver Reflective Braces
  const shirtGrad = ctx.createLinearGradient(10, 24, 10, 38);
  shirtGrad.addColorStop(0, '#ff8533');
  shirtGrad.addColorStop(1, '#d9531e');
  ctx.fillStyle = shirtGrad;
  roundRect(ctx, 10, 24, 24, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Reflective tape
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(11.5, 32, 21, 2.5);
  ctx.fillRect(14.5, 25, 2.5, 7);
  ctx.fillRect(26, 25, 2.5, 7);

  // Back arm
  const backArmSwing =
    pose === 'run0' || pose === 'run1'
      ? -3
      : pose === 'run2' || pose === 'run3'
        ? 3
        : 0;
  const backArmX = 6 + (isClimb ? 1 : backArmSwing * 0.5);
  const backArmY =
    pose === 'celebrate'
      ? 12
      : pose === 'jump'
        ? 20
        : isClimb
          ? pose === 'climb0'
            ? 17
            : 25
          : 25 + Math.abs(backArmSwing) * 0.4;
  ctx.fillStyle = '#ff7b29';
  roundRect(ctx, backArmX, backArmY, 5.5, 6.5, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8ad68';
  roundRect(ctx, backArmX + 0.5, backArmY + 5.5, 4.5, 6.5, 2);
  ctx.fill();
  ctx.stroke();

  // 5. Head & Expressive Face
  ctx.fillStyle = '#f8ad68';
  roundRect(ctx, 13, 9, 19, 16, 6);
  ctx.fill();
  ctx.stroke();

  if (!isClimb) {
    // Sideburn
    ctx.fillStyle = '#5c2d1e';
    roundRect(ctx, 13.5, 11, 5, 9, 2);
    ctx.fill();

    // Eye
    if (pose === 'celebrate') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(27, 15, 2.5, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(27, 14.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(27.8, 14.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bushy Aussie Moustache
    ctx.fillStyle = '#5c2d1e';
    ctx.beginPath();
    ctx.ellipse(27, 19.5, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Grin
    ctx.fillStyle = '#fff7ed';
    roundRect(ctx, 25, 21.5, 4.5, 2, 1);
    ctx.fill();
  }

  // 6. Yellow Hard Hat (or exposed hair before collecting hard hat)
  if (isClimb) {
    // Back of head is full mullet hair when climbing (never bare skin!)
    const climbGrad = ctx.createLinearGradient(12, 8, 32, 30);
    climbGrad.addColorStop(0, '#85462b');
    climbGrad.addColorStop(1, '#4a2318');
    ctx.fillStyle = climbGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 12, includeHardHat ? 9 : 6, 21, includeHardHat ? 19 : 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#a85f3e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, 15);
    ctx.lineTo(29, 15);
    ctx.moveTo(15, 21);
    ctx.lineTo(30, 21);
    ctx.stroke();
  }

  if (includeHardHat) {
    const hatGrad = ctx.createLinearGradient(12, 1, 12, 11);
    hatGrad.addColorStop(0, '#fde047');
    hatGrad.addColorStop(1, '#eab308');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(22, 9, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brim
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 10, 8, 25, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();
  } else if (!isClimb) {
    // Continuous 80s Aussie hair blending seamlessly into sideburn & mullet
    const hairGrad = ctx.createLinearGradient(13, 6, 28, 19);
    hairGrad.addColorStop(0, '#85462b');
    hairGrad.addColorStop(0.55, '#5c2d1e');
    hairGrad.addColorStop(1, '#5c2d1e');
    ctx.fillStyle = hairGrad;

    // Fill main hair + sideburn as one unified shape (no horizontal seam!)
    ctx.beginPath();
    ctx.moveTo(13, 20);
    ctx.lineTo(13, 12.5);
    ctx.quadraticCurveTo(13, 7.5, 17, 6.5);
    ctx.quadraticCurveTo(22, 5.5, 27.5, 6.5);
    ctx.quadraticCurveTo(32, 7.2, 33, 9.2);
    ctx.quadraticCurveTo(30.5, 10.6, 27.5, 10.2);
    ctx.quadraticCurveTo(23.5, 10.8, 19, 11.2);
    ctx.lineTo(18.5, 19.5);
    ctx.quadraticCurveTo(15.5, 21, 13, 20);
    ctx.closePath();
    ctx.fill();

    // Stroke only the outer hair silhouette so it merges naturally into the sideburn & mullet
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 19.5);
    ctx.lineTo(13, 12.5);
    ctx.quadraticCurveTo(13, 7.5, 17, 6.5);
    ctx.quadraticCurveTo(22, 5.5, 27.5, 6.5);
    ctx.quadraticCurveTo(32, 7.2, 33, 9.2);
    ctx.quadraticCurveTo(30.5, 10.6, 27.5, 10.2);
    ctx.quadraticCurveTo(23.5, 10.8, 19, 11.2);
    ctx.stroke();

    // Subtle swept-back highlight matching mullet sheen
    ctx.strokeStyle = '#a85f3e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(28.5, 8.2);
    ctx.quadraticCurveTo(22.5, 7.5, 16.5, 9.5);
    ctx.stroke();
  }
  ctx.restore();

  // 7. Clipboard & Front Arm
  if (!isClimb) {
    const boardY =
      pose === 'celebrate'
        ? 4
        : pose === 'inspect'
          ? 20
          : pose === 'jump'
            ? 22
            : 28;
    const boardX = pose === 'inspect' ? 31 : 29;
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    roundRect(ctx, boardX, boardY, 13, 16, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    roundRect(ctx, boardX + 2.5, boardY + 3, 8, 10, 1);
    ctx.fill();

    ctx.fillStyle = '#64748b';
    roundRect(ctx, boardX + 4, boardY + 0.5, 5, 3, 1);
    ctx.fill();

    const handX = boardX - 2;
    const handY = boardY + 7;
    const shoulderX = 25;
    const shoulderY = 27 + bob;

    // Front arm connecting shoulder to clipboard hand
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(handX + 2, handY + 2);
    ctx.stroke();

    ctx.strokeStyle = '#ff7b29';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo((shoulderX + handX + 2) / 2, (shoulderY + handY + 2) / 2);
    ctx.stroke();

    ctx.strokeStyle = '#f8ad68';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo((shoulderX + handX + 2) / 2, (shoulderY + handY + 2) / 2);
    ctx.lineTo(handX + 2, handY + 2);
    ctx.stroke();

    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;

    // Hand
    ctx.fillStyle = '#f8ad68';
    roundRect(ctx, handX, handY, 5, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const rightArmY = pose === 'climb0' ? 26 : 18;
    ctx.fillStyle = '#ff7b29';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 31, rightArmY, 5, 5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8ad68';
    roundRect(ctx, 31, rightArmY + 4, 5, 5, 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function generateAllGameTextures(scene: Phaser.Scene): void {
  // Bazza 12-frame spritesheet (52x68 per frame)
  const poses: BazzaPose[] = [
    'idle0',
    'idle1',
    'run0',
    'run1',
    'run2',
    'run3',
    'jump',
    'fall',
    'climb0',
    'climb1',
    'inspect',
    'celebrate',
  ];
  for (const [key, includeMullet, includeHardHat] of [
    ['bazza', true, true],
    ['bazza-no-mullet', false, true],
    ['bazza-no-hat', true, false],
    ['bazza-no-hat-no-mullet', false, false],
  ] as const) {
    if (!scene.textures.exists(key)) {
      const fw = 52;
      const fh = 68;
      const tex = scene.textures.createCanvas(key, fw * poses.length, fh);
      if (tex) {
        const ctx = tex.getContext();
        ctx.imageSmoothingEnabled = true;
        poses.forEach((pose, idx) =>
          drawBazzaPose(ctx, idx * fw, 0, pose, includeMullet, includeHardHat),
        );
        tex.refresh();
        for (let i = 0; i < poses.length; i++) {
          tex.add(i, 0, i * fw, 0, fw, fh);
        }
      }
    }
  }

  // Mega Mullet Aura
  createSmoothTexture(scene, 'mega-mullet-aura', 64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(26, 32, 4, 26, 32, 28);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.75)');
    grad.addColorStop(0.6, 'rgba(146, 64, 14, 0.85)');
    grad.addColorStop(1, 'rgba(146, 64, 14, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(24, 32, 26, 0, Math.PI * 2);
    ctx.fill();
  });

  // Supporting NPCs (44x68)
  const npcStyles: Array<{
    key: string;
    hat: string;
    shirt: string;
    hair: string;
    tie?: boolean;
    female?: boolean;
  }> = [
    { key: 'npc-deadline_dave', hat: '#f8fafc', shirt: '#f8fafc', hair: '#94a3b8', tie: true },
    { key: 'npc-bodgy_bruce', hat: '#ef4444', shirt: '#334155', hair: '#59332e' },
    { key: 'npc-clipboard_kev', hat: '#facc15', shirt: '#0284c7', hair: '#78350f' },
    {
      key: 'npc-safety_shazza',
      hat: '#f8fafc',
      shirt: '#ec4899',
      hair: '#f59e0b',
      female: true,
    },
    { key: 'npc-concrete_col', hat: '#2563eb', shirt: '#3b82f6', hair: '#475569' },
  ];
  for (const npc of npcStyles) {
    createSmoothTexture(scene, npc.key, 44, 68, (ctx) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;

      // Long ponytail & flowing back hair for Safety Shazza
      if (npc.female) {
        ctx.fillStyle = npc.hair;
        ctx.beginPath();
        ctx.moveTo(15, 11);
        ctx.quadraticCurveTo(5, 14, 4, 24);
        ctx.quadraticCurveTo(3, 33, 8, 36);
        ctx.quadraticCurveTo(13, 33, 15, 25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Hair highlight
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(11, 15);
        ctx.quadraticCurveTo(6.5, 23, 8, 31);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
      }
      // Boots & legs
      ctx.fillStyle = '#4a352f';
      roundRect(ctx, 11, 57, 9, 9, 2.5);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 24, 57, 9, 9, 2.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 12, 38, 20, 20, 3);
      ctx.fill();
      ctx.stroke();

      // Left & Right Arms
      ctx.fillStyle = npc.shirt;
      roundRect(ctx, 5.5, 25, 5.5, 7, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8ad68';
      roundRect(ctx, 6, 31, 4.5, 7, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = npc.shirt;
      roundRect(ctx, 10, 24, 24, 15, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = npc.shirt;
      roundRect(ctx, 33, 25, 5.5, 7, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8ad68';
      roundRect(ctx, 33.5, 31, 4.5, 7, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(11, 32, 22, 2.5);
      if (npc.tie) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(20.5, 25, 3, 10);
      }

      ctx.fillStyle = '#f8ad68';
      roundRect(ctx, 13, 9, 18, 16, 6);
      ctx.fill();
      ctx.stroke();

      if (npc.female) {
        // Side hair framing cheek
        ctx.fillStyle = npc.hair;
        ctx.beginPath();
        ctx.moveTo(14, 10);
        ctx.quadraticCurveTo(12, 16, 14, 23);
        ctx.quadraticCurveTo(17, 22, 18, 16);
        ctx.quadraticCurveTo(18, 11, 14, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = npc.hair;
        roundRect(ctx, 14, 11, 4, 9, 2);
        ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(26, 15, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(26.8, 15, 1.2, 0, Math.PI * 2);
      ctx.fill();

      if (npc.female) {
        // Eyelashes
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(24.5, 12.8);
        ctx.lineTo(23.5, 11.6);
        ctx.moveTo(26.5, 12.5);
        ctx.lineTo(26.8, 11.1);
        ctx.stroke();

        // Pink lip smile
        ctx.strokeStyle = '#db2777';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(26.5, 19.8, 2.5, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
      }

      ctx.fillStyle = npc.hat;
      ctx.beginPath();
      ctx.arc(22, 9, 9.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 10, 8, 24, 3.5, 1.5);
      ctx.fill();
      ctx.stroke();

      // Safety clipboard for Shazza
      if (npc.female) {
        ctx.fillStyle = '#92400e';
        roundRect(ctx, 31, 27, 8, 10, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(32.5, 29, 5, 6);
      }
    });
  }

  // Platforms (tileable 64x18)
  createSmoothTexture(scene, 'plat-steel_beam', 64, 18, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 18);
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.25, '#475569');
    grad.addColorStop(0.8, '#334155');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 18);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 64, 2.5);
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(0, 16, 64, 2);
    for (let x = 8; x < 64; x += 16) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(x, 9, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  createSmoothTexture(scene, 'plat-scaffolding', 64, 18, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 12);
    grad.addColorStop(0, '#fbbf24');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 64, 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 11, 64, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(4, 12, 56, 3);
  });

  createSmoothTexture(scene, 'plat-unstable', 64, 18, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 14);
    grad.addColorStop(0, '#f97316');
    grad.addColorStop(1, '#9a3412');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 14, 64, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(22, 13);
    ctx.moveTo(44, 0);
    ctx.lineTo(40, 13);
    ctx.stroke();
  });

  createSmoothTexture(scene, 'plat-lift', 88, 16, (ctx) => {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 1, 1, 86, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 3, 2, 82, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 10, 68, 3);
  });

  createSmoothTexture(scene, 'plat-suspended', 88, 16, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 1, 1, 86, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, 3, 2, 82, 4, 2);
    ctx.fill();
  });

  // Ladder (28x24)
  createSmoothTexture(scene, 'ladder-tile', 28, 24, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 3, 0, 5, 24, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 20, 0, 5, 24, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    roundRect(ctx, 6, 4, 16, 4, 1.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 6, 16, 16, 4, 1.5);
    ctx.fill();
    ctx.stroke();
  });

  // Hazards
  createSmoothTexture(scene, 'hazard-pipe', 46, 42, (ctx) => {
    const grad = ctx.createRadialGradient(19, 17, 4, 23, 21, 20);
    grad.addColorStop(0, '#cbd5e1');
    grad.addColorStop(0.6, '#64748b');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(23, 21, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(23, 21, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    roundRect(ctx, 6, 19, 6, 4, 1);
    ctx.fill();
    roundRect(ctx, 34, 19, 6, 4, 1);
    ctx.fill();
  });

  createSmoothTexture(scene, 'hazard-wheelbarrow', 54, 38, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(22, 13, 10, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(6, 13);
    ctx.lineTo(39, 13);
    ctx.lineTo(35, 26);
    ctx.lineTo(12, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, 16);
    ctx.lineTo(50, 12);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(15, 30, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'hazard-spanner', 24, 34, (ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 9, 7, 6, 20, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 28, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'hazard-crane-load', 54, 32, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(27, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, 10, 0, 30);
    grad.addColorStop(0, '#fb923c');
    grad.addColorStop(1, '#c2410c');
    ctx.fillStyle = grad;
    roundRect(ctx, 3, 10, 48, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 22, 44, 4);
  });

  createSmoothTexture(scene, 'hazard-concrete-drip', 24, 30, (ctx) => {
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.quadraticCurveTo(21, 16, 19, 22);
    ctx.arc(12, 21, 7, 0, Math.PI);
    ctx.quadraticCurveTo(3, 16, 12, 2);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'hazard-excavator', 88, 64, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    // Tracks
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, 6, 48, 60, 14, 7);
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, 12, 32, 46, 17, 4);
    ctx.fill();
    ctx.stroke();
    // Cab
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, 30, 14, 24, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, 35, 18, 15, 11, 2);
    ctx.fill();
    // Boom + bucket
    ctx.fillStyle = '#eab308';
    roundRect(ctx, 54, 11, 18, 7, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 66, 15, 8, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    roundRect(ctx, 69, 38, 16, 10, 3);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'hazard-magpie', 44, 32, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Swooping black wings
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.quadraticCurveTo(6, 3, 2, 10);
    ctx.quadraticCurveTo(8, 16, 14, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(22, 14);
    ctx.quadraticCurveTo(18, 2, 12, 4);
    ctx.quadraticCurveTo(15, 11, 19, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail feathers
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(13, 18);
    ctx.lineTo(3, 23);
    ctx.lineTo(6, 26);
    ctx.lineTo(15, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body & head
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(23, 18, 10, 6.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(32, 14, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic white magpie nape & wing bar
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(25, 13, 5.5, 2.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(20, 18, 5, 2.2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Sharp beak
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(36, 13);
    ctx.lineTo(43, 15.5);
    ctx.lineTo(36, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce red-orange eye
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(33.5, 13, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  createSmoothTexture(scene, 'hazard-portaloo', 36, 48, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    // Base & blue portable toilet cabin
    ctx.fillStyle = '#0284c7';
    roundRect(ctx, 4, 8, 28, 38, 3);
    ctx.fill();
    ctx.stroke();

    // White roof cap & vent pipe
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, 2, 5, 32, 6, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, 23, 1, 5, 5, 1);
    ctx.fill();
    ctx.stroke();

    // Door panel
    ctx.fillStyle = '#0369a1';
    roundRect(ctx, 8, 13, 20, 30, 2);
    ctx.fill();
    ctx.stroke();

    // Red "OCCUPIED" sign & handle
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, 12, 16, 12, 4, 1);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 23, 27, 3, 5, 1);
    ctx.fill();
  });

  createSmoothTexture(scene, 'hazard-poo', 24, 24, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#78350f';

    // Bottom swirl
    roundRect(ctx, 3, 14, 18, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    // Middle swirl
    roundRect(ctx, 5.5, 9, 13, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    // Top peak
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.quadraticCurveTo(11, 2, 14.5, 4.5);
    ctx.quadraticCurveTo(16, 7, 16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Highlight sheen
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(7, 17);
    ctx.lineTo(14, 17);
    ctx.stroke();
  });

  createSmoothTexture(scene, 'hazard-leaf_blower', 48, 64, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Boots & shorts
    ctx.fillStyle = '#4a352f';
    roundRect(ctx, 8, 53, 8, 8, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 20, 53, 8, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    roundRect(ctx, 9, 36, 18, 18, 3);
    ctx.fill();
    ctx.stroke();

    // Hi-vis lime apprentice shirt
    ctx.fillStyle = '#84cc16';
    roundRect(ctx, 8, 22, 20, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(9, 30, 18, 2.5);

    // Head & backwards cap
    ctx.fillStyle = '#f8ad68';
    roundRect(ctx, 11, 8, 16, 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(19, 10, 8.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 5, 9, 10, 3, 1.5);
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(23, 14, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(23.6, 14, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Orange leaf blower & nozzle pointing right
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 18, 27, 14, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    roundRect(ctx, 31, 30, 15, 5, 2);
    ctx.fill();
    ctx.stroke();
  });

  // Collectibles
  createSmoothTexture(scene, 'item-clipboard', 34, 34, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, 6, 5, 22, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    roundRect(ctx, 9.5, 9, 15, 18, 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    roundRect(ctx, 12, 2, 10, 5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, 14, 10, 2.5);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(12, 19, 8, 2);
  });

  createSmoothTexture(scene, 'item-certificate', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, 3, 6, 30, 21, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    roundRect(ctx, 6, 9, 24, 15, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(25, 22, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'item-hard_hat', 34, 28, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(17, 17, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 3, 16, 28, 5, 2.5);
    ctx.fill();
    ctx.stroke();
  });

  // Power-ups
  createSmoothTexture(scene, 'pu-iced_coffee', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 19, 2, 4, 8, 1.5);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    roundRect(ctx, 9, 12, 18, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, 7, 8, 22, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 18, 16, 7);
  });

  createSmoothTexture(scene, 'pu-sausage_roll', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, 4, 10, 28, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(9, 14);
    ctx.lineTo(14, 22);
    ctx.lineTo(19, 14);
    ctx.lineTo(24, 22);
    ctx.stroke();
  });

  createSmoothTexture(scene, 'pu-steel_boots', 36, 32, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#855847';
    roundRect(ctx, 3, 11, 13, 16, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 20, 11, 13, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(19, 2);
    ctx.lineTo(14, 11);
    ctx.lineTo(19, 11);
    ctx.lineTo(16, 19);
    ctx.lineTo(23, 9);
    ctx.lineTo(18, 9);
    ctx.closePath();
    ctx.fill();
  });

  createSmoothTexture(scene, 'pu-golden_clipboard', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, 3, 3, 30, 30, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 8, 7, 20, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    roundRect(ctx, 13, 14, 10, 8, 2);
    ctx.fill();
  });

  createSmoothTexture(scene, 'pu-mega_mullet', 52, 42, (ctx) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const strands: Array<{
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      thickness: number;
      color: string;
    }> = [
      { x0: 42, y0: 7, x1: 24, y1: 11, x2: 10, y2: 18, thickness: 6.5, color: '#78350f' },
      { x0: 44, y0: 11, x1: 24, y1: 18, x2: 6, y2: 25, thickness: 6.5, color: '#92400e' },
      { x0: 45, y0: 15, x1: 26, y1: 24, x2: 9, y2: 32, thickness: 6, color: '#b45309' },
      { x0: 43, y0: 19, x1: 28, y1: 29, x2: 15, y2: 36, thickness: 5, color: '#78350f' },
    ];

    // Dark ink outer pass for crisp readability
    for (const s of strands) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = s.thickness + 3;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo(s.x1, s.y1, s.x2, s.y2);
      ctx.stroke();
    }

    // Layered brown & amber hair locks
    for (const s of strands) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.thickness;
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo(s.x1, s.y1, s.x2, s.y2);
      ctx.stroke();
    }

    // Golden Mega Mullet highlight streak
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(42, 11);
    ctx.quadraticCurveTo(25, 17, 10, 23);
    ctx.stroke();
  });

  createSmoothTexture(scene, 'pu-bunnings_snag', 40, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Folded white bread slice with golden crust
    ctx.fillStyle = '#d97706';
    roundRect(ctx, 4, 11, 32, 19, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    roundRect(ctx, 6, 13, 28, 15, 4.5);
    ctx.fill();

    // Sizzling snag diagonally in the bread
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.moveTo(7, 21);
    ctx.quadraticCurveTo(20, 12, 33, 14);
    ctx.quadraticCurveTo(35, 18, 32, 21);
    ctx.quadraticCurveTo(19, 21, 9, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grilled onions
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(13, 17);
    ctx.quadraticCurveTo(17, 13, 21, 16);
    ctx.moveTo(22, 15);
    ctx.quadraticCurveTo(26, 12, 29, 15);
    ctx.stroke();

    // Tomato sauce squiggle
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(11, 20);
    ctx.lineTo(16, 16);
    ctx.lineTo(21, 19);
    ctx.lineTo(26, 15);
    ctx.lineTo(30, 18);
    ctx.stroke();
  });

  createSmoothTexture(scene, 'pu-duct_tape', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Trailing sticky silver tape strip
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(22, 27);
    ctx.lineTo(34, 24);
    ctx.lineTo(32, 32);
    ctx.lineTo(18, 31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outer silver duct tape roll
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(17, 17, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic sheen
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(17, 17, 9.5, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();

    // Inner cardboard core
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(17, 17, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  createSmoothTexture(scene, 'pu-beer', 36, 36, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Mug handle
    ctx.beginPath();
    ctx.arc(26, 21, 5.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Amber beer glass
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, 8, 11, 17, 21, 3);
    ctx.fill();
    ctx.stroke();

    // Classic red & gold XXX label
    ctx.fillStyle = '#fde047';
    ctx.fillRect(9, 16, 15, 11);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('XXX', 16.5, 22);

    // Frothy white foam head
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(12, 10, 4.5, 0, Math.PI * 2);
    ctx.arc(17, 9, 5, 0, Math.PI * 2);
    ctx.arc(22, 10.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Defects
  createSmoothTexture(scene, 'defect-open', 44, 42, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, 3, 15, 38, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(11, 19);
    ctx.lineTo(14, 34);
    ctx.moveTo(22, 18);
    ctx.lineTo(20, 35);
    ctx.moveTo(31, 20);
    ctx.lineTo(33, 34);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(22, 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(21, 4, 2, 5);
    ctx.fillRect(21, 10, 2, 2);
  });

  createSmoothTexture(scene, 'defect-fixed', 34, 34, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(17, 17, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(10, 17);
    ctx.lineTo(15, 22);
    ctx.lineTo(24, 12);
    ctx.stroke();
  });

  // Hold Point Gate
  createSmoothTexture(scene, 'hold-point-locked', 56, 64, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#64748b';
    roundRect(ctx, 5, 16, 7, 46, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 44, 16, 7, 46, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, 2, 2, 52, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    roundRect(ctx, 6, 6, 44, 12, 3);
    ctx.fill();
  });

  createSmoothTexture(scene, 'hold-point-ready', 56, 64, (ctx) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 5, 16, 7, 46, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 44, 16, 7, 46, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    roundRect(ctx, 2, 2, 52, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14532d';
    roundRect(ctx, 6, 6, 44, 12, 3);
    ctx.fill();
  });

  createSmoothTexture(scene, 'pixel-particle', 6, 6, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(3, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // High-resolution Hero Bazza illustrations (180x260 native, zero blurry upscaling)
  drawHeroBazza(scene, 'bazza-hero', false, true);
  drawHeroBazza(scene, 'bazza-hero-no-mullet', false, false);
  drawHeroBazza(scene, 'bazza-hero-celebrate', true, true);
}

function drawHeroBazza(
  scene: Phaser.Scene,
  key: string,
  celebrating: boolean,
  includeMullet = true,
): void {
  createSmoothTexture(scene, key, 180, 260, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(90, 248, 48, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing glorious mullet behind head & shoulders
    if (includeMullet) {
      const mulletGrad = ctx.createLinearGradient(30, 56, 75, 148);
      mulletGrad.addColorStop(0, '#8c4a2b');
      mulletGrad.addColorStop(0.5, '#5e2e1c');
      mulletGrad.addColorStop(1, '#3b1a10');
      ctx.fillStyle = mulletGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(74, 54);
      ctx.quadraticCurveTo(34, 66, 26, 114);
      ctx.quadraticCurveTo(22, 138, 42, 146);
      ctx.quadraticCurveTo(56, 140, 62, 128);
      ctx.quadraticCurveTo(72, 138, 82, 130);
      ctx.lineTo(86, 84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mullet hair lock highlights
      ctx.strokeStyle = '#b86b43';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(52, 74);
      ctx.quadraticCurveTo(36, 98, 42, 128);
      ctx.moveTo(64, 82);
      ctx.quadraticCurveTo(52, 106, 58, 130);
      ctx.stroke();
    }

    // Legs & Steel-capped work boots
    const drawBoot = (bx: number, by: number, flip = false) => {
      ctx.save();
      ctx.translate(bx, by);
      if (flip) ctx.scale(-1, 1);

      // Leg
      ctx.fillStyle = '#f8ad68';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      roundRect(ctx, -11, -34, 22, 36, 5);
      ctx.fill();
      ctx.stroke();

      // Sock cuff
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, -12, -8, 24, 9, 3);
      ctx.fill();
      ctx.stroke();

      // Leather boot upper
      const bootGrad = ctx.createLinearGradient(0, 0, 0, 26);
      bootGrad.addColorStop(0, '#8f5f4b');
      bootGrad.addColorStop(1, '#59372b');
      ctx.fillStyle = bootGrad;
      roundRect(ctx, -14, 0, 38, 24, 7);
      ctx.fill();
      ctx.stroke();

      // Steel toe cap
      ctx.fillStyle = '#94a3b8';
      roundRect(ctx, 8, 3, 15, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, 11, 5, 8, 4, 2);
      ctx.fill();

      // Chunky tread sole
      ctx.fillStyle = '#1e2430';
      roundRect(ctx, -15, 20, 40, 7, 3);
      ctx.fill();
      ctx.restore();
    };

    drawBoot(66, 220);
    drawBoot(112, 220);

    // Navy Tradie Cargo Shorts
    const shortsGrad = ctx.createLinearGradient(60, 146, 60, 192);
    shortsGrad.addColorStop(0, '#334866');
    shortsGrad.addColorStop(1, '#1b283d');
    ctx.fillStyle = shortsGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    roundRect(ctx, 52, 146, 76, 44, 8);
    ctx.fill();
    ctx.stroke();

    // Shorts leg split & cargo pocket
    ctx.beginPath();
    ctx.moveTo(90, 168);
    ctx.lineTo(90, 190);
    ctx.stroke();
    ctx.fillStyle = '#3f5778';
    roundRect(ctx, 57, 158, 20, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Leather belt & brass buckle
    ctx.fillStyle = '#3b241e';
    roundRect(ctx, 53, 144, 74, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, 81, 143, 18, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Hi-Vis Orange Shirt with Silver Reflective Stripes
    const shirtGrad = ctx.createLinearGradient(48, 92, 48, 148);
    shirtGrad.addColorStop(0, '#ff8a33');
    shirtGrad.addColorStop(1, '#d9531e');
    ctx.fillStyle = shirtGrad;
    roundRect(ctx, 48, 92, 84, 56, 12);
    ctx.fill();
    ctx.stroke();

    // Reflective tape bands
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(50, 126, 80, 9);
    ctx.fillRect(62, 94, 9, 34);
    ctx.fillRect(108, 94, 9, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(50, 128, 80, 2.5);

    // Back/Left Arm
    ctx.save();
    ctx.fillStyle = '#ff7b29';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    if (celebrating) {
      // Fist pump up!
      roundRect(ctx, 28, 46, 22, 28, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8ad68';
      roundRect(ctx, 26, 24, 22, 28, 9);
      ctx.fill();
      ctx.stroke();
      // Fist
      ctx.beginPath();
      ctx.arc(37, 22, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Holding a flaky Aussie sausage roll in the left hand
      roundRect(ctx, 29, 96, 21, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8ad68';
      roundRect(ctx, 18, 102, 20, 16, 7);
      ctx.fill();
      ctx.stroke();

      // Sausage roll angled in hand
      ctx.save();
      ctx.translate(22, 98);
      ctx.rotate(-0.45);
      // Pastry body
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      roundRect(ctx, -10, -24, 20, 34, 5);
      ctx.fill();
      ctx.stroke();
      // Flaky pastry score lines
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -16);
      ctx.lineTo(6, -12);
      ctx.moveTo(-6, -7);
      ctx.lineTo(6, -3);
      ctx.stroke();
      // Meat filling peeking out the top
      ctx.fillStyle = '#78350f';
      roundRect(ctx, -7, -26, 14, 6, 3);
      ctx.fill();
      // Tomato sauce squiggle on top
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-5, -24);
      ctx.quadraticCurveTo(0, -28, 5, -23);
      ctx.stroke();
      // White paper servo sleeve around bottom half
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -10.5, -2, 21, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Fingers gripping the wrapper
      ctx.fillStyle = '#f8ad68';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      roundRect(ctx, 16, 102, 13, 12, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Head & Expressive Face
    ctx.fillStyle = '#f8ad68';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    roundRect(ctx, 56, 36, 68, 58, 20);
    ctx.fill();
    ctx.stroke();

    // Ear & Sideburn
    ctx.fillStyle = '#e09352';
    ctx.beginPath();
    ctx.arc(57, 68, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5e2e1c';
    roundRect(ctx, 58, 44, 13, 24, 5);
    ctx.fill();

    // Eyebrows & Eyes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(82, 54);
    ctx.lineTo(94, 52);
    ctx.moveTo(106, 52);
    ctx.lineTo(118, 54);
    ctx.stroke();

    if (celebrating) {
      // Happy squinted eyes
      ctx.beginPath();
      ctx.arc(88, 62, 5.5, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(112, 62, 5.5, Math.PI, 0);
      ctx.stroke();
    } else {
      // Bright eyes
      for (const ex of [88, 112]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, 62, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + 1.5, 62, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Nose
    ctx.fillStyle = '#e89958';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(101, 70, 5.5, -0.4, Math.PI + 0.4);
    ctx.fill();
    ctx.stroke();

    // Thick Iconic Aussie Moustache
    ctx.fillStyle = '#5e2e1c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(78, 78);
    ctx.quadraticCurveTo(99, 69, 122, 78);
    ctx.quadraticCurveTo(118, 88, 100, 84);
    ctx.quadraticCurveTo(82, 88, 78, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle confident smirk / celebratory grin under the 'stache
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    if (celebrating) {
      ctx.fillStyle = '#4a1d1d';
      ctx.beginPath();
      ctx.arc(100, 84, 9, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(101, 82, 8, 0.25, Math.PI - 0.35);
      ctx.stroke();
    }

    // Crisp Yellow Hard Hat with Assure Badge
    const hatGrad = ctx.createLinearGradient(52, 8, 52, 42);
    hatGrad.addColorStop(0, '#fef08a');
    hatGrad.addColorStop(0.5, '#facc15');
    hatGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 40, 36, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top ridge & Assure orange badge
    ctx.fillStyle = '#f97316';
    roundRect(ctx, 82, 11, 16, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Hat brim
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 46, 36, 92, 11, 5);
    ctx.fill();
    ctx.stroke();

    // Right Arm + Detailed Assure Clipboard
    ctx.save();
    const cbX = celebrating ? 126 : 118;
    const cbY = celebrating ? 30 : 92;
    ctx.fillStyle = '#ff7b29';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, 120, celebrating ? 72 : 96, 22, 24, 8);
    ctx.fill();
    ctx.stroke();

    // Clipboard
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, cbX, cbY, 42, 54, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    roundRect(ctx, cbX + 6, cbY + 10, 30, 38, 3);
    ctx.fill();

    // Silver clip
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, cbX + 12, cbY - 3, 18, 10, 3);
    ctx.fill();
    ctx.stroke();

    // Green ITP checkmarks
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cbX + 11, cbY + 20);
    ctx.lineTo(cbX + 15, cbY + 24);
    ctx.lineTo(cbX + 22, cbY + 16);
    ctx.moveTo(cbX + 11, cbY + 32);
    ctx.lineTo(cbX + 15, cbY + 36);
    ctx.lineTo(cbX + 22, cbY + 28);
    ctx.stroke();

    // Hand holding clipboard
    ctx.fillStyle = '#f8ad68';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, cbX - 6, cbY + 22, 16, 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}
