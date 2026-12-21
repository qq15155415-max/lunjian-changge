import { SKILL_CATALOG } from './data';
import type { SkillKind } from './types';

export type CombatVfxFamily = 'slash' | 'palm' | 'fire' | 'soft' | 'sword_rain' | 'whirlwind' | 'vortex' | 'gold_ring' | 'frost';

export interface CombatVfxCue {
  family: CombatVfxFamily;
  actor: 'left' | 'right';
  startedAt: number;
  crit: boolean;
  hit: boolean;
  skillName: string;
  applied?: string[];
}

export const VFX_V12_FILES = [
  'vfx_golden_dragon.png',
  'vfx_spirit_sword.png',
  'vfx_bagua_array.png',
  'vfx_flame_slash.png',
  'vfx_ink_slash.png',
  'vfx_whirlwind.png',
  'vfx_purple_vortex.png',
  'vfx_frost_lotus.png',
] as const;

type VfxTextureId = typeof VFX_V12_FILES[number];

const textures = new Map<VfxTextureId, HTMLImageElement>();
const keyed = new Map<VfxTextureId, HTMLCanvasElement>();
let preloadStarted = false;

const FIRE_NAMES = /火焰刀|打狗棒|九陽神功|烈焰|火雲|陽剛|齊眉|棍|燃木|胡家|霸道|血刀/;
const FROST_NAMES = /寒冰|踏雪|凌波|神行|鐵布衫|乾坤|易筋|洗髓|護體|回血/;
const VORTEX_NAMES = /北冥|吸星|紫霞/;
const PALM_NAMES = /降龍|黯然|七傷|綿掌|羅漢|五毒神掌|如來|太祖|掌|拳/;

export function resolveCombatVfxFamily(skill: { id?: string; name: string; kind?: SkillKind | string }): CombatVfxFamily {
  const catalog = SKILL_CATALOG.find((item) => item.id === skill.id || item.name === skill.name);
  const kind = skill.kind ?? catalog?.kind;
  const name = skill.name ?? catalog?.name ?? '';
  skill = { ...skill, kind, name };
  if (skill.id === 'sk-13' || /獨孤九劍/.test(name)) return 'sword_rain';
  if (skill.id === 'sk-21' || /狂風刀法/.test(name)) return 'whirlwind';
  if (skill.id === 'sk-28' || skill.id === 'sk-31' || skill.id === 'sk-29' || VORTEX_NAMES.test(name)) return 'vortex';
  if (skill.id === 'sk-09' || /降龍十八掌|天罡伏魔/.test(name)) return 'gold_ring';
  if (skill.id === 'sk-33' || skill.id === 'sk-40' || skill.id === 'sk-32' || FROST_NAMES.test(name)) return 'frost';
  if (skill.kind === 'blade' || FIRE_NAMES.test(name) || skill.id === 'sk-20' || skill.id === 'sk-22' || skill.id === 'sk-27') return 'fire';
  if (skill.kind === 'sword' || /劍法|太極劍|辟邪|玉女|兩儀|六脈/.test(name)) return 'slash';
  if (skill.kind === 'qinggong' || skill.kind === 'guard') return 'frost';
  if (PALM_NAMES.test(name) || skill.kind === 'fist') return 'palm';
  if (  skill.kind === 'neigong' || skill.kind === 'qimen') return 'vortex';
  if (skill.kind === 'ultimate') return 'slash';
  return 'slash';
}

export function isRangedVfx(family: CombatVfxFamily): boolean {
  return family === 'sword_rain' || family === 'vortex' || family === 'frost';
}

export function preloadCombatVfxTextures(): void {
  if (preloadStarted || typeof Image === 'undefined') return;
  preloadStarted = true;
  for (const file of VFX_V12_FILES) {
    const img = new Image();
    img.decoding = 'async';
    img.src = `./assets/vfx_v12/${file}`;
    textures.set(file, img);
  }
}

function keyBlackBackground(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.max(data[i], data[i + 1], data[i + 2]);
    if (lum <= 16) data[i + 3] = 0;
    else if (lum < 42) data[i + 3] = Math.round(data[i + 3] * ((lum - 16) / 26));
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function texture(file: VfxTextureId): HTMLCanvasElement | null {
  const cached = keyed.get(file);
  if (cached) return cached;
  const img = textures.get(file);
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  const canvas = keyBlackBackground(img);
  if (canvas) keyed.set(file, canvas);
  return canvas;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function impactPoint(actor: 'left' | 'right', width: number, height: number): { x: number; y: number; dir: number } {
  return actor === 'left'
    ? { x: width * 0.64, y: height * 0.56, dir: 1 }
    : { x: width * 0.36, y: height * 0.56, dir: -1 };
}

function attackerHome(actor: 'left' | 'right', width: number, height: number): { x: number; y: number } {
  return actor === 'left'
    ? { x: width * 0.24, y: height * 0.72 }
    : { x: width * 0.76, y: height * 0.72 };
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  file: VfxTextureId,
  x: number,
  y: number,
  size: number,
  rotation: number,
  alpha: number,
  opts: { flipX?: boolean; scaleY?: number } = {},
): void {
  const img = texture(file);
  if (!img || alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(opts.flipX ? -1 : 1, opts.scaleY ?? 1);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

function drawSparks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  color: string,
  count: number,
  spread: number,
  rise: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const p = hash(i + spread);
    const life = clamp01((t - p * 0.12) / 0.7);
    if (life <= 0) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - life) * 0.9;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (p - 0.5) * spread * life, y - life * (rise + p * 28) + Math.sin(p * 9) * 6, 1.4 + p * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawInkDrops(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, t: number): void {
  for (let i = 0; i < 10; i += 1) {
    const p = hash(i + 11.4);
    const life = clamp01((t - 0.04 - p * 0.08) / 0.7);
    ctx.save();
    ctx.globalAlpha = (1 - life) * 0.75;
    ctx.fillStyle = '#140e0a';
    ctx.beginPath();
    ctx.ellipse(x + dir * (8 + p * 46) * life, y + 8 + life * (16 + p * 22), 2.4 + p * 4, 1.2 + p * 1.6, p, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBaguaGround(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  spin: number,
  alpha: number,
): void {
  drawSprite(ctx, 'vfx_bagua_array.png', x, y, size, spin, alpha, { scaleY: 0.36 });
}

function drawDragonPalm(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const surge = clamp01((t - 0.28) / 0.42);
  const fade = t > 1.05 ? 1 - clamp01((t - 1.05) / 0.35) : 1;
  if (surge > 0) {
    const travel = easeOut(surge);
    const x = home.x + (impact.x - home.x) * travel;
    const y = home.y - 36 - Math.sin(travel * Math.PI) * 34;
    const scale = 0.6 + travel * 0.75;
    drawSprite(ctx, 'vfx_golden_dragon.png', x, y, 168 * scale, cue.actor === 'left' ? -0.08 : 0.08, 0.95 * fade, {
      flipX: cue.actor === 'right',
    });
    drawSparks(ctx, x - impact.dir * 18, y + 10, surge, '#ffd27a', 16, 54, 36);
    drawInkDrops(ctx, impact.x, impact.y + 18, impact.dir, surge);
  }
  if (t > 0.18) {
    const grow = easeOut(clamp01((t - 0.18) / 0.5));
    drawBaguaGround(ctx, impact.x, impact.y + 46, 180 + grow * 140, t * 1.4, 1);
  }
}

function drawSwordRain(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const fade = t > 1.1 ? 1 - clamp01((t - 1.1) / 0.3) : 1;
  if (t > 0.12) {
    drawSprite(ctx, 'vfx_bagua_array.png', home.x, home.y - 78, 118, t * 0.8, 0.55 * fade);
  }
  const rain = clamp01((t - 0.32) / 0.62);
  if (rain <= 0) return;
  const nativeAngle = Math.PI * 0.75;
  for (let i = 0; i < 10; i += 1) {
    const p = hash(i + 3.7);
    const fall = clamp01((rain - i * 0.055) / 0.5);
    if (fall <= 0) continue;
    const startX = impact.x + (cue.actor === 'left' ? 96 : -96) + (i - 4.5) * 16;
    const startY = -20 - i * 18;
    const endX = impact.x + (i - 4.5) * 14;
    const endY = impact.y - 10 + (i % 3) * 16;
    const x = startX + (endX - startX) * easeOut(fall);
    const y = startY + (endY - startY) * easeOut(fall);
    const flight = Math.atan2(endY - startY, endX - startX);
    drawSprite(ctx, 'vfx_spirit_sword.png', x, y, 108, flight - nativeAngle, (0.7 + fall * 0.3) * fade);
    void p;
    drawSparks(ctx, x, y, fall, '#cffafe', 3, 16, 8);
    if (fall > 0.86) {
      drawSparks(ctx, endX, endY, 1 - fall, '#f0fdff', 6, 28, 18);
    }
  }
}

function drawInkSlash(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const hit = clamp01((t - 0.46) / 0.4);
  const fade = t > 1.05 ? 1 - clamp01((t - 1.05) / 0.32) : 1;
  if (hit <= 0) return;
  for (let i = 0; i < 3; i += 1) {
    const local = clamp01(hit - i * 0.12);
    if (local <= 0) continue;
    const angle = (cue.actor === 'left' ? -0.7 : Math.PI + 0.7) + i * 0.28 * impact.dir;
    drawSprite(
      ctx,
      'vfx_ink_slash.png',
      impact.x + impact.dir * (i * 8 - 6),
      impact.y - 8 + i * 6,
      150 + local * 70,
      angle + local * 0.55 * impact.dir,
      (0.55 + local * 0.4) * fade,
      { flipX: cue.actor === 'right' },
    );
  }
  drawSparks(ctx, impact.x, impact.y, hit, '#e0f7ff', 18, 70, 30);
  drawInkDrops(ctx, impact.x, impact.y + 10, impact.dir, hit);
}

function drawFlameSlash(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const hit = clamp01((t - 0.46) / 0.42);
  const fade = t > 1.08 ? 1 - clamp01((t - 1.08) / 0.32) : 1;
  if (t > 0.2) {
    drawBaguaGround(ctx, impact.x, impact.y + 54, 90 + hit * 80, -t * 1.6, 0.7 * fade);
  }
  if (hit <= 0) return;
  drawSprite(
    ctx,
    'vfx_flame_slash.png',
    impact.x,
    impact.y - 6,
    170 + hit * 50,
    (cue.actor === 'left' ? -0.35 : Math.PI + 0.35) + hit * 0.4 * impact.dir,
    0.95 * fade,
    { flipX: cue.actor === 'right' },
  );
  drawSparks(ctx, impact.x, impact.y + 8, hit, '#ffb347', 20, 64, 48);
}

function drawWhirlwind(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const hit = clamp01((t - 0.4) / 0.5);
  const fade = t > 1.1 ? 1 - clamp01((t - 1.1) / 0.3) : 1;
  if (hit <= 0) return;
  const pulse = 1 + Math.sin(t * 14) * 0.06;
  drawSprite(ctx, 'vfx_whirlwind.png', impact.x, impact.y - 8, (120 + hit * 70) * pulse, t * 5.2, 0.95 * fade);
  drawSparks(ctx, impact.x, impact.y + 16, hit, '#bbf7d0', 14, 58, 40);
}

function drawVortex(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const hit = clamp01((t - 0.3) / 0.55);
  const fade = t > 1.12 ? 1 - clamp01((t - 1.12) / 0.28) : 1;
  if (hit <= 0) return;
  drawSprite(ctx, 'vfx_purple_vortex.png', impact.x, impact.y - 4, 130 + hit * 50, t * 3.4, 0.95 * fade);
  for (let i = 0; i < 8; i += 1) {
    const p = hash(i + 21.5);
    const flow = (hit + p) % 1;
    const x = impact.x + (home.x - impact.x) * flow;
    const y = impact.y + (home.y - 30 - impact.y) * flow - Math.sin(flow * Math.PI) * (18 + p * 16);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - flow) * 0.85 * fade;
    ctx.fillStyle = i % 2 ? '#e9d5ff' : '#a855f7';
    ctx.beginPath();
    ctx.arc(x, y, 2 + p * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawSparks(ctx, impact.x, impact.y, hit, '#c4b5fd', 12, 50, 24);
}

function drawFrostLotus(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const bloom = easeOut(clamp01((t - 0.28) / 0.45));
  const fade = t > 1.12 ? 1 - clamp01((t - 1.12) / 0.28) : 1;
  if (bloom <= 0) return;
  drawSprite(ctx, 'vfx_frost_lotus.png', impact.x, impact.y - 6, 70 + bloom * 90, t * 0.7, 0.95 * fade);
  drawSprite(ctx, 'vfx_frost_lotus.png', home.x, home.y - 28, 54 + bloom * 28, -t * 0.45, 0.45 * fade);
  for (let i = 0; i < 18; i += 1) {
    const p = hash(i + 31.2);
    const drift = (t * 0.55 + p) % 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.8 * fade;
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(impact.x + (p - 0.5) * 100, 16 + drift * (height * 0.62), 1.3 + p * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFormation(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const grow = easeOut(clamp01((t - 0.22) / 0.5));
  const fade = t > 1.1 ? 1 - clamp01((t - 1.1) / 0.3) : 1;
  drawBaguaGround(ctx, impact.x, impact.y + 50, 80 + grow * 170, t * 1.2, 0.95 * fade);
  if (t > 0.48) {
    drawSprite(ctx, 'vfx_bagua_array.png', impact.x, impact.y - 10, 90 + grow * 40, -t * 0.6, 0.55 * fade);
  }
  drawSparks(ctx, impact.x, impact.y, grow, '#fde68a', 14, 60, 34);
}

function drawStatusBurst(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  if (!cue.applied?.length || t < 0.52 || t > 1.2) return;
  const impact = impactPoint(cue.actor, width, height);
  const fade = 1 - clamp01((t - 0.52) / 0.65);
  if (cue.applied.includes('poison')) drawSparks(ctx, impact.x, impact.y, 1 - fade, '#c084fc', 12, 46, 28);
  if (cue.applied.includes('bleed')) drawSparks(ctx, impact.x + 10, impact.y - 8, 1 - fade, '#ef4444', 10, 36, 22);
  if (cue.applied.includes('seal')) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.fillText('封', impact.x, impact.y - 42);
    ctx.restore();
  }
}

export function drawCombatVfx(
  ctx: CanvasRenderingContext2D,
  cue: CombatVfxCue | null,
  width: number,
  height: number,
  now: number,
): void {
  preloadCombatVfxTextures();
  if (!cue) return;
  const t = (now - cue.startedAt) / 1000;
  if (t < 0 || t > 1.45) return;

  if (t < 0.24) {
    const home = attackerHome(cue.actor, width, height);
    drawBaguaGround(ctx, home.x, home.y + 14, 54 + (t / 0.24) * 28, t * 1.5, 0.35 + t);
  }

  if (!cue.hit && t < 0.5) return;
  if (cue.family === 'gold_ring' || cue.family === 'palm') drawDragonPalm(ctx, cue, width, height, t);
  else if (cue.family === 'sword_rain') drawSwordRain(ctx, cue, width, height, t);
  else if (cue.family === 'slash') drawInkSlash(ctx, cue, width, height, t);
  else if (cue.family === 'fire') drawFlameSlash(ctx, cue, width, height, t);
  else if (cue.family === 'whirlwind') drawWhirlwind(ctx, cue, width, height, t);
  else if (cue.family === 'vortex') drawVortex(ctx, cue, width, height, t);
  else if (cue.family === 'frost' || cue.family === 'soft') drawFrostLotus(ctx, cue, width, height, t);
  else drawFormation(ctx, cue, width, height, t);

  if (/天罡|陣法/.test(cue.skillName)) drawFormation(ctx, cue, width, height, t);
  drawStatusBurst(ctx, cue, width, height, t);
}

const SLASH_COLORS: Record<'flame' | 'gold' | 'jade', [string, string, string]> = {
  flame: ['#ff4d1a', '#ffb347', '#fff1c2'],
  gold: ['#f59e0b', '#ffe08a', '#fffdf2'],
  jade: ['#14b8a6', '#5eead4', '#ecfdf5'],
};

export function drawMeleeSlashArc(
  ctx: CanvasRenderingContext2D,
  cue: CombatVfxCue | null,
  width: number,
  height: number,
  now: number,
  opts: { channel?: boolean; freeze?: boolean; palette?: 'flame' | 'gold' | 'jade' } = {},
): void {
  if (!cue || opts.channel) return;
  const t = opts.freeze ? 0.42 : (now - cue.startedAt) / 1000;
  if (!opts.freeze && (t < 0.14 || t > 0.58)) return;
  const palette = opts.palette ?? 'gold';
  const [outer, mid, core] = SLASH_COLORS[palette];
  const dir = cue.actor === 'left' ? 1 : -1;
  const cx = width * (cue.actor === 'left' ? 0.58 : 0.42);
  const cy = height * 0.52;
  const swing = opts.freeze ? 1 : clamp01((t - 0.14) / 0.22);
  const fade = opts.freeze ? 1 : t > 0.48 ? 1 - clamp01((t - 0.48) / 0.1) : swing;
  if (fade <= 0.02) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.95 * fade;
  const stroke = ctx.createLinearGradient(cx - dir * 80, cy + 40, cx + dir * 90, cy - 20);
  stroke.addColorStop(0, outer);
  stroke.addColorStop(0.45, mid);
  stroke.addColorStop(1, core);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 16;
  ctx.shadowColor = mid;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(cx - dir * 78, cy + 42);
  ctx.quadraticCurveTo(cx + dir * 8, cy - 78 * swing, cx + dir * 92, cy + 6);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = core;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(cx - dir * 70, cy + 36);
  ctx.quadraticCurveTo(cx + dir * 6, cy - 64 * swing, cx + dir * 84, cy + 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - dir * 48, cy + 18);
  ctx.quadraticCurveTo(cx + dir * 18, cy - 28 * swing, cx + dir * 62, cy - 4);
  ctx.stroke();
  if (t >= 0.34 || opts.freeze) {
    const spark = opts.freeze ? 1 : clamp01((t - 0.34) / 0.06);
    ctx.globalAlpha = spark;
    ctx.fillStyle = '#fff8dc';
    for (let i = 0; i < 7; i += 1) {
      const p = hash(i + 19.4);
      ctx.beginPath();
      ctx.arc(cx + dir * (20 + p * 48), cy - 8 + (p - 0.5) * 36, 1.6 + p * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
