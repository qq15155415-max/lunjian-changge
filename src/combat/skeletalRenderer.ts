import {
  TRAIL_FRAMES,
  type Archetype,
  type BoneName,
  type SolvedBone,
  type TrailPalette,
  type Vec2,
  type WeaponKind,
  type WeaponPoints,
} from './skeletalRig';

const INK = '#1b1410';

export interface TrailSample {
  base: Vec2;
  tip: Vec2;
}

export interface DrawRigOptions {
  solved: Record<BoneName, SolvedBone>;
  archetype: Archetype;
  facing: 1 | -1;
  flash?: number;
  alpha?: number;
  trail?: TrailSample[];
  trailPalette?: TrailPalette;
  afterimages?: Array<{ solved: Record<BoneName, SolvedBone>; alpha: number; dx: number }>;
  palmQi?: boolean;
  silhouette?: boolean;
}

const TRAIL_COLORS: Record<TrailPalette, [string, string, string]> = {
  flame: ['rgba(255, 92, 32, 0.0)', 'rgba(255, 122, 48, 0.78)', '#fff4d2'],
  gold: ['rgba(232, 184, 74, 0.0)', 'rgba(246, 208, 112, 0.82)', '#fff8e4'],
  jade: ['rgba(45, 212, 191, 0.0)', 'rgba(94, 234, 212, 0.78)', '#ecfeff'],
  crimson: ['rgba(185, 28, 28, 0.0)', 'rgba(239, 68, 68, 0.8)', '#ffe4e6'],
};

function shade(hex: string, amount: number): string {
  const n = hex.replace('#', '');
  const num = parseInt(n.length === 3 ? n.split('').map((c) => c + c).join('') : n, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function capsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number,
  fill: string,
  outline = INK,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
  ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
  ctx.arc(x2, y2, w2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
  ctx.arc(x1, y1, w1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();
  const grad = ctx.createLinearGradient(x1 + nx * w1, y1, x1 - nx * w1, y1);
  grad.addColorStop(0, shade(fill, 26));
  grad.addColorStop(0.5, fill);
  grad.addColorStop(1, shade(fill, -28));
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.45;
  ctx.stroke();
}

function joint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawCloth(
  ctx: CanvasRenderingContext2D,
  bones: SolvedBone[],
  width: number,
  fill: string,
): void {
  if (!bones.length) return;
  ctx.beginPath();
  ctx.moveTo(bones[0].x, bones[0].y);
  for (const bone of bones) ctx.quadraticCurveTo(bone.x, bone.y, bone.tipX, bone.tipY);
  const last = bones[bones.length - 1];
  ctx.lineTo(last.tipX + width, last.tipY + 4);
  for (let i = bones.length - 1; i >= 0; i -= 1) {
    const bone = bones[i];
    ctx.lineTo(bone.x + width * 0.7, bone.y + 2);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  kind: WeaponKind,
  base: Vec2,
  tip: Vec2,
  metal: string,
): void {
  const dx = tip.x - base.x;
  const dy = tip.y - base.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  if (kind === 'palm') return;
  ctx.save();
  ctx.lineCap = 'round';
  if (kind === 'bamboo' || kind === 'spear' || kind === 'monkstaff') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = kind === 'bamboo' ? 7 : 5.6;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = kind === 'bamboo' ? '#5f8a42' : kind === 'monkstaff' ? '#c9a15b' : '#7a5428';
    ctx.lineWidth = kind === 'bamboo' ? 4.6 : 3.4;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    if (kind === 'bamboo') {
      ctx.strokeStyle = '#3f5a28';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i += 1) {
        const px = base.x + dx * (i / 5);
        const py = base.y + dy * (i / 5);
        ctx.beginPath();
        ctx.moveTo(px + nx * 2.4, py + ny * 2.4);
        ctx.lineTo(px - nx * 2.4, py - ny * 2.4);
        ctx.stroke();
      }
    }
    if (kind === 'spear') {
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.moveTo(tip.x + dx / len * 8, tip.y + dy / len * 8);
      ctx.lineTo(tip.x - dx / len * 10 + nx * 4.5, tip.y - dy / len * 10 + ny * 4.5);
      ctx.lineTo(tip.x - dx / len * 10 - nx * 4.5, tip.y - dy / len * 10 - ny * 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    if (kind === 'monkstaff') {
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f0d089';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const width = kind === 'broadsword' ? 8.4 : kind === 'twin' ? 3.6 : 4.6;
  ctx.beginPath();
  ctx.moveTo(base.x + nx * width * 0.45, base.y + ny * width * 0.45);
  ctx.lineTo(tip.x + nx * 0.7, tip.y + ny * 0.7);
  ctx.lineTo(tip.x + (dx / len) * 7, tip.y + (dy / len) * 7);
  ctx.lineTo(tip.x - nx * 0.7, tip.y - ny * 0.7);
  ctx.lineTo(base.x - nx * width * 0.45, base.y - ny * width * 0.45);
  ctx.closePath();
  const metalGrad = ctx.createLinearGradient(base.x + nx * width, base.y, base.x - nx * width, base.y);
  metalGrad.addColorStop(0, '#ffffff');
  metalGrad.addColorStop(0.4, metal);
  metalGrad.addColorStop(1, shade(metal, -55));
  ctx.fillStyle = metalGrad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(base.x + nx * 1.2, base.y + ny * 1.2);
  ctx.lineTo(tip.x + nx * 0.3, tip.y + ny * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#c9a15b';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, 5.4, 2.2, Math.atan2(dy, dx) + Math.PI / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(base.x - (dx / len) * 7, base.y - (dy / len) * 7, 2.4, 6.2, Math.atan2(dy, dx), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHead(ctx: CanvasRenderingContext2D, solved: Record<BoneName, SolvedBone>, arch: Archetype, facing: 1 | -1): void {
  const head = solved.head;
  const cx = (head.x + head.tipX) / 2 + facing * 1.2;
  const cy = (head.y + head.tipY) / 2;
  const r = 13.2;
  ctx.save();
  if (arch.hair !== 'monk') {
    ctx.fillStyle = arch.hairColor;
    ctx.beginPath();
    ctx.ellipse(cx - facing * 2, cy - 3, r * 1.05, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, r * 0.86, r * 0.96, 0, 0, Math.PI * 2);
  const skin = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, r);
  skin.addColorStop(0, shade(arch.skin, 16));
  skin.addColorStop(1, shade(arch.skin, -14));
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(cx + facing * 3.6, cy + 1.2, 1.45, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(cx + facing * 1.4, cy - 2.6);
  ctx.quadraticCurveTo(cx + facing * 4.4, cy - 4.2, cx + facing * 6.6, cy - 2.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + facing * 2.4, cy + 5.6);
  ctx.quadraticCurveTo(cx + facing * 4.6, cy + 6.6, cx + facing * 6.6, cy + 5.1);
  ctx.stroke();

  if (arch.hair === 'topknot') {
    ctx.fillStyle = arch.hairColor;
    ctx.beginPath();
    ctx.arc(cx - facing * 1.2, cy - r - 1.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = arch.trim;
    ctx.fillRect(cx - facing * 1.2 - 3, cy - r + 1, 6, 2.2);
    ctx.strokeStyle = arch.sash;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - facing * 2, cy - r + 2);
    ctx.quadraticCurveTo(cx - facing * 12, cy + 2, cx - facing * 18, cy + 16);
    ctx.stroke();
  } else if (arch.hair === 'douli') {
    ctx.fillStyle = '#c4a46a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 7, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 7);
    ctx.lineTo(cx, cy - 22);
    ctx.lineTo(cx + 11, cy - 7);
    ctx.closePath();
    ctx.fillStyle = '#b08948';
    ctx.fill();
    ctx.stroke();
  } else if (arch.hair === 'monk') {
    ctx.strokeStyle = '#8a6230';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(cx - facing * 9, cy + 18 + i * 3.1, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (arch.hair === 'female') {
    ctx.fillStyle = arch.trim;
    ctx.beginPath();
    ctx.arc(cx - facing * 7, cy - 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = arch.sash;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - facing * 5, cy - 1);
    ctx.quadraticCurveTo(cx - facing * 16, cy + 12, cx - facing * 12, cy + 32);
    ctx.stroke();
  } else if (arch.hair === 'daoist') {
    ctx.fillStyle = '#1a2438';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 5);
    ctx.lineTo(cx, cy - 24);
    ctx.lineTo(cx + 12, cy - 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = arch.trim;
    ctx.fillRect(cx - 8, cy - 8, 16, 2.4);
  } else if (arch.hair === 'scholar') {
    ctx.fillStyle = '#241c40';
    ctx.fillRect(cx - 11, cy - 17, 22, 8);
    ctx.strokeStyle = INK;
    ctx.strokeRect(cx - 11, cy - 17, 22, 8);
  } else {
    ctx.strokeStyle = arch.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 3);
    ctx.quadraticCurveTo(cx, cy - 8, cx + 11, cy - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTorso(ctx: CanvasRenderingContext2D, solved: Record<BoneName, SolvedBone>, arch: Archetype, facing: 1 | -1): void {
  const torso = solved.torso;
  const pelvis = solved.pelvis;
  const shoulderY = torso.tipY + 8;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pelvis.x - facing * 13, pelvis.y + 4);
  ctx.quadraticCurveTo(torso.x - facing * 16, (pelvis.y + shoulderY) / 2, torso.tipX - facing * 15, shoulderY);
  ctx.lineTo(torso.tipX + facing * 14, shoulderY + 2);
  ctx.quadraticCurveTo(torso.x + facing * 16, (pelvis.y + shoulderY) / 2 + 4, pelvis.x + facing * 14, pelvis.y + 6);
  ctx.closePath();
  const grad = ctx.createLinearGradient(pelvis.x - 14, pelvis.y, pelvis.x + 16, torso.tipY);
  grad.addColorStop(0, shade(arch.robe, 18));
  grad.addColorStop(0.45, arch.robe);
  grad.addColorStop(1, arch.robeDark);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(torso.tipX - facing * 8, shoulderY + 1);
  ctx.lineTo(pelvis.x + facing * 1, pelvis.y - 1);
  ctx.lineTo(torso.tipX + facing * 9, shoulderY + 3);
  ctx.closePath();
  ctx.fillStyle = shade(arch.robe, 22);
  ctx.fill();
  ctx.strokeStyle = arch.trim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = arch.sash;
  ctx.beginPath();
  ctx.moveTo(pelvis.x - 14, pelvis.y - 2);
  ctx.lineTo(pelvis.x + 14, pelvis.y - 1);
  ctx.lineTo(pelvis.x + 13, pelvis.y + 8);
  ctx.lineTo(pelvis.x - 13, pelvis.y + 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = arch.trim;
  ctx.fillRect(pelvis.x - 3, pelvis.y, 6, 6);
  ctx.restore();
}

function drawSleeveArm(
  ctx: CanvasRenderingContext2D,
  solved: Record<BoneName, SolvedBone>,
  side: 'front' | 'rear',
  fill: string,
): void {
  const upper = side === 'front' ? solved.frontUpperArm : solved.rearUpperArm;
  const fore = side === 'front' ? solved.frontForearm : solved.rearForearm;
  const hand = side === 'front' ? solved.frontHand : solved.rearHand;
  const shoulder = side === 'front' ? solved.frontShoulder : solved.rearShoulder;
  capsule(ctx, shoulder.x, shoulder.y, upper.tipX, upper.tipY, 10.2, 12.4, fill);
  capsule(ctx, fore.x, fore.y, fore.tipX, fore.tipY, 11.4, 8.6, fill);
  capsule(ctx, hand.x, hand.y, hand.tipX, hand.tipY, 4.2, 3.6, '#e6c2a0');
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  thigh: SolvedBone,
  shin: SolvedBone,
  foot: SolvedBone,
  pants: string,
): void {
  capsule(ctx, thigh.x, thigh.y, thigh.tipX, thigh.tipY, 8.2, 7.2, pants);
  capsule(ctx, shin.x, shin.y, shin.tipX, shin.tipY, 7.0, 6.0, pants);
  capsule(ctx, foot.x, foot.y, foot.tipX, foot.tipY, 5.2, 3.8, '#2a1c14');
  ctx.strokeStyle = '#c9a15b';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(shin.x, shin.y + 6);
  ctx.lineTo(shin.tipX, shin.tipY - 2);
  ctx.stroke();
}

function drawSolvedRig(ctx: CanvasRenderingContext2D, opts: DrawRigOptions): void {
  const { solved, archetype: arch, facing } = opts;
  if (opts.silhouette) {
    ctx.save();
    ctx.globalAlpha *= 0.9;
    drawCloth(ctx, [solved.backCape1, solved.backCape2, solved.backCape3], 12, '#1b1410');
    drawLeg(ctx, solved.rearThigh, solved.rearShin, solved.rearFoot, '#1b1410');
    drawTorso(ctx, solved, { ...arch, robe: '#1b1410', robeDark: '#1b1410', sash: '#1b1410', trim: '#1b1410' }, facing);
    drawLeg(ctx, solved.frontThigh, solved.frontShin, solved.frontFoot, '#1b1410');
    drawSleeveArm(ctx, solved, 'rear', '#1b1410');
    drawSleeveArm(ctx, solved, 'front', '#1b1410');
    ctx.restore();
    return;
  }
  const pants = shade(arch.robeDark, 10);
  drawCloth(ctx, [solved.backCape1, solved.backCape2, solved.backCape3], 13, arch.cape);
  drawLeg(ctx, solved.rearThigh, solved.rearShin, solved.rearFoot, pants);
  drawCloth(ctx, [solved.lowerRobeBack], 14, shade(arch.robeDark, -4));
  drawSleeveArm(ctx, solved, 'rear', arch.robe);
  if (arch.weapon === 'twin') {
    drawWeapon(ctx, 'twin', { x: solved.rearHand.tipX, y: solved.rearHand.tipY }, {
      x: solved.rearHand.tipX + facing * 20,
      y: solved.rearHand.tipY - 8,
    }, arch.metal);
  }
  drawTorso(ctx, solved, arch, facing);
  drawCloth(ctx, [solved.lowerRobeFront], 15, arch.robe);
  drawCloth(ctx, [solved.sash], 6, arch.sash);
  drawLeg(ctx, solved.frontThigh, solved.frontShin, solved.frontFoot, pants);
  capsule(ctx, solved.neck.x, solved.neck.y, solved.neck.tipX, solved.neck.tipY, 4.6, 4.8, arch.skin);
  if (arch.hair !== 'monk' && arch.hair !== 'douli') {
    drawCloth(ctx, [solved.hair1, solved.hair2, solved.hair3], 6.2, arch.hairColor);
  }
  drawHead(ctx, solved, arch, facing);
  drawSleeveArm(ctx, solved, 'front', arch.robe);
  drawWeapon(ctx, arch.weapon, { x: solved.weapon.x, y: solved.weapon.y }, { x: solved.weapon.tipX, y: solved.weapon.tipY }, arch.metal);
  if (opts.palmQi || arch.weapon === 'palm') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(solved.frontHand.tipX, solved.frontHand.tipY, 2, solved.frontHand.tipX, solved.frontHand.tipY, 16);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.9)');
    glow.addColorStop(1, 'rgba(246, 208, 112, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(solved.frontHand.tipX, solved.frontHand.tipY, 16, 0, Math.PI * 2);
    ctx.arc(solved.rearHand.tipX, solved.rearHand.tipY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSlashRibbon(
  ctx: CanvasRenderingContext2D,
  trail: TrailSample[],
  palette: TrailPalette,
): void {
  if (trail.length < 2) return;
  const [outer, mid, core] = TRAIL_COLORS[palette];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trail[0].tip.x, trail[0].tip.y);
  for (let i = 1; i < trail.length; i += 1) {
    const prev = trail[i - 1].tip;
    const cur = trail[i].tip;
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) / 2, (prev.y + cur.y) / 2);
  }
  const last = trail[trail.length - 1];
  ctx.lineTo(last.tip.x, last.tip.y);
  ctx.strokeStyle = mid;
  ctx.lineWidth = 20;
  ctx.shadowColor = mid;
  ctx.shadowBlur = 14;
  ctx.globalAlpha = 0.88;
  ctx.stroke();
  ctx.strokeStyle = core;
  ctx.lineWidth = 3.4;
  ctx.shadowBlur = 6;
  ctx.globalAlpha = 0.95;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(trail[0].base.x, trail[0].base.y);
  for (const sample of trail) ctx.lineTo(sample.tip.x, sample.tip.y);
  for (let i = trail.length - 1; i >= 0; i -= 1) ctx.lineTo(trail[i].base.x, trail[i].base.y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(last.base.x, last.base.y, last.tip.x, last.tip.y);
  grad.addColorStop(0, outer);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, core);
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.restore();
}

export function drawSkeletalFighter(ctx: CanvasRenderingContext2D, opts: DrawRigOptions): void {
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.afterimages) {
    for (const ghost of opts.afterimages) {
      ctx.save();
      ctx.translate(ghost.dx, 0);
      ctx.globalAlpha = ghost.alpha;
      drawSolvedRig(ctx, { ...opts, solved: ghost.solved, afterimages: undefined, trail: undefined, flash: 0, silhouette: true });
      ctx.restore();
    }
  }
  if (opts.trail && opts.trail.length >= 2) {
    drawSlashRibbon(ctx, opts.trail, opts.trailPalette ?? 'gold');
  }
  if (opts.flash && opts.flash > 0) {
    ctx.filter = `brightness(${1 + opts.flash * 0.85}) saturate(${1 - opts.flash * 0.25})`;
  }
  drawSolvedRig(ctx, opts);
  ctx.restore();
}

export function pushTrail(trail: TrailSample[], points: WeaponPoints): TrailSample[] {
  const next = [...trail, { base: { ...points.weaponBase }, tip: { ...points.weaponTip } }];
  return next.slice(-TRAIL_FRAMES);
}

export function setupHiDpiCanvas(canvas: HTMLCanvasElement, cssWidth: number, cssHeight: number): CanvasRenderingContext2D | null {
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const width = Math.max(1, Math.round(cssWidth * dpr));
  const height = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  return ctx;
}
