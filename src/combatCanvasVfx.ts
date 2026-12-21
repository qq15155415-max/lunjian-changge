import type { SkillKind } from './types';

export type CombatVfxFamily = 'slash' | 'palm' | 'fire' | 'soft';

export interface CombatVfxCue {
  family: CombatVfxFamily;
  actor: 'left' | 'right';
  startedAt: number;
  crit: boolean;
  hit: boolean;
  skillName: string;
}

const FIRE_NAMES = /火焰刀|打狗棒|九陽神功|烈焰|火雲|陽剛|齊眉|棍/;
const SOFT_NAMES = /一陽指|暴雨梨花|北冥|紫霞|易筋|吸星|寒冰|洗髓|凌波|踏雪|神行|鐵布衫|乾坤|點穴|葵花/;
const PALM_NAMES = /降龍|黯然|七傷|綿掌|羅漢|五毒神掌|如來|太祖|掌|拳/;
const SLASH_NAMES = /劍|刀|獨孤|辟邪|六脈|玉女|兩儀|血刀|胡家|狂風|太極劍/;

export function resolveCombatVfxFamily(skill: { id?: string; name: string; kind?: SkillKind | string }): CombatVfxFamily {
  const name = skill.name ?? '';
  if (FIRE_NAMES.test(name) || skill.id === 'sk-20' || skill.id === 'sk-22' || skill.id === 'sk-27') return 'fire';
  if (SOFT_NAMES.test(name) || skill.kind === 'qinggong' || skill.kind === 'guard') return 'soft';
  if (skill.kind === 'neigong' || skill.kind === 'qimen') return 'soft';
  if (SLASH_NAMES.test(name) || skill.kind === 'sword' || skill.kind === 'blade') return 'slash';
  if (PALM_NAMES.test(name) || skill.kind === 'fist') return 'palm';
  if (skill.kind === 'ultimate') return 'slash';
  return 'palm';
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

function drawCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  start: number,
  sweep: number,
  width: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(0, 0, radius, start, start + sweep, false);
  ctx.arc(0, 0, Math.max(2, radius - width), start + sweep, start, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
    ctx.shadowBlur = 22;
  ctx.fill();
  ctx.restore();
}

function drawSlash(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const leap = clamp01((t - 0.22) / 0.3);
  const hit = clamp01((t - 0.52) / 0.28);
  const fade = t > 0.92 ? 1 - clamp01((t - 0.92) / 0.28) : 1;
  const slashHue = /血|狂|胡|火/.test(cue.skillName) ? '#ff5a3a' : /太極|玉女/.test(cue.skillName) ? '#f0d089' : '#7ee7ff';

  if (leap > 0 && leap < 1) {
    const x = home.x + (impact.x - home.x) * easeOut(leap);
    const y = home.y - 28 - Math.sin(leap * Math.PI) * 36;
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - leap * 0.3);
    ctx.strokeStyle = slashHue;
    ctx.lineWidth = 3;
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(home.x, home.y - 40);
    ctx.quadraticCurveTo((home.x + x) / 2, y - 18, x, y);
    ctx.stroke();
    ctx.restore();
  }

  if (hit <= 0) return;
  const sweep = easeOut(hit);
  const base = cue.actor === 'left' ? -0.9 : Math.PI + 0.9;
  const dir = cue.actor === 'left' ? 1 : -1;
  drawCrescent(ctx, impact.x, impact.y - 8, 118, base, dir * 1.7 * sweep, 28, slashHue, 0.72 * fade);
  drawCrescent(ctx, impact.x, impact.y - 8, 108, base, dir * 1.7 * sweep, 12, '#fffef6', 0.98 * fade);
  drawCrescent(ctx, impact.x + dir * 6, impact.y - 4, 96, base + dir * 0.12, dir * 1.35 * sweep, 5, '#ffffff', fade);

  ctx.save();
  ctx.globalAlpha = 0.7 * fade * sweep;
  ctx.strokeStyle = 'rgba(18,10,8,0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(impact.x - dir * 70, impact.y + 18);
  ctx.quadraticCurveTo(impact.x, impact.y - 46, impact.x + dir * 54, impact.y + 8);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 14; i += 1) {
    const p = hash(i + 3.1);
    const sparkT = clamp01((hit - p * 0.18) / 0.7);
    if (sparkT <= 0) continue;
    const ang = (cue.actor === 'left' ? -0.4 : Math.PI + 0.4) + (p - 0.5) * 1.4;
    const dist = 18 + sparkT * (36 + p * 40);
    ctx.save();
    ctx.globalAlpha = (1 - sparkT) * fade;
    ctx.fillStyle = i % 3 === 0 ? '#fff7d6' : slashHue;
    ctx.beginPath();
    ctx.arc(impact.x + Math.cos(ang) * dist, impact.y + Math.sin(ang) * dist * 0.7, 1.6 + p * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 9; i += 1) {
    const p = hash(i + 11.7);
    const dropT = clamp01((hit - 0.08) / 0.8);
    ctx.save();
    ctx.globalAlpha = (1 - dropT) * 0.8 * fade;
    ctx.fillStyle = '#1a100c';
    ctx.beginPath();
    ctx.ellipse(
      impact.x + (p - 0.5) * 70 * dropT * dir,
      impact.y + 10 + dropT * (18 + p * 28),
      3 + p * 5,
      1.4 + p * 2,
      p,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }
}

function drawPalm(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const hit = clamp01((t - 0.52) / 0.34);
  const linger = t > 0.86 ? 1 - clamp01((t - 0.86) / 0.34) : 1;
  if (t > 0.18 && t < 0.52) {
    const gather = clamp01((t - 0.18) / 0.3);
    const home = attackerHome(cue.actor, width, height);
    ctx.save();
    ctx.globalAlpha = 0.45 * gather;
    ctx.strokeStyle = '#f0c36a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(home.x, home.y + 8, 28 + gather * 10, 8 + gather * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (hit <= 0) return;

  const burst = easeOut(hit);
  ctx.save();
  ctx.globalAlpha = 0.9 * linger;
  const core = ctx.createRadialGradient(impact.x, impact.y, 4, impact.x, impact.y, 42 + burst * 78);
  core.addColorStop(0, 'rgba(255,248,220,0.98)');
  core.addColorStop(0.35, 'rgba(240,176,64,0.82)');
  core.addColorStop(1, 'rgba(180,80,20,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(impact.x, impact.y, 42 + burst * 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(impact.x, impact.y + 58);
  ctx.scale(1, 0.28);
  ctx.globalAlpha = 0.28 * linger;
  ctx.fillStyle = '#f0b040';
  ctx.beginPath();
  ctx.arc(0, 0, 28 + burst * 70, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const ring = clamp01(hit - i * 0.12);
    ctx.globalAlpha = (1 - ring * 0.45) * linger;
    ctx.strokeStyle = i === 0 ? '#fff6cc' : '#ffbf4a';
    ctx.shadowColor = '#ffbf4a';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 10 - i * 2;
    ctx.beginPath();
    ctx.arc(0, 0, 40 + ring * (120 + i * 28), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < 16; i += 1) {
    const p = hash(i + 21.4);
    const splash = clamp01((hit - p * 0.1) / 0.75);
    ctx.save();
    ctx.globalAlpha = (1 - splash) * linger;
    ctx.fillStyle = i % 2 === 0 ? '#2a160c' : '#f6d48a';
    ctx.beginPath();
    ctx.ellipse(
      impact.x + (p - 0.5) * 90 * splash,
      impact.y + 8 + splash * (10 + p * 30) - Math.sin(splash * Math.PI) * 16,
      4 + p * 7,
      2 + p * 3,
      p * 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 18; i += 1) {
    const p = hash(i + 41.2);
    const rise = clamp01((hit - p * 0.12) / 0.85);
    ctx.save();
    ctx.globalAlpha = (1 - rise) * linger;
    ctx.fillStyle = p > 0.5 ? '#ffd27a' : '#fff4cc';
    ctx.beginPath();
    ctx.arc(impact.x + (p - 0.5) * 50, impact.y + 20 - rise * (40 + p * 50), 1.4 + p * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFire(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const home = attackerHome(cue.actor, width, height);
  const leap = clamp01((t - 0.22) / 0.3);
  const hit = clamp01((t - 0.52) / 0.32);
  const linger = t > 0.9 ? 1 - clamp01((t - 0.9) / 0.4) : 1;

  if (leap > 0) {
    for (let i = 0; i < 10; i += 1) {
      const p = hash(i + 7.7);
      const along = clamp01(leap - i * 0.06);
      if (along <= 0) continue;
      const x = home.x + (impact.x - home.x) * along;
      const y = home.y - 24 - Math.sin(along * Math.PI) * 40 + (p - 0.5) * 10;
      ctx.save();
      ctx.globalAlpha = (1 - along * 0.35) * linger;
      ctx.fillStyle = i % 2 === 0 ? '#ffb347' : '#ffef9a';
      ctx.shadowColor = '#ff7a18';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + p * 8, 4 + p * 3, cue.actor === 'left' ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (hit <= 0) return;
  const burst = easeOut(hit);
  ctx.save();
  ctx.globalAlpha = linger;
  const core = ctx.createRadialGradient(impact.x, impact.y - 6, 2, impact.x, impact.y - 6, 32 + burst * 86);
  core.addColorStop(0, 'rgba(255,255,230,0.98)');
  core.addColorStop(0.28, 'rgba(255,214,90,0.88)');
  core.addColorStop(0.62, 'rgba(255,110,24,0.55)');
  core.addColorStop(1, 'rgba(120,20,0,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(impact.x, impact.y - 6, 32 + burst * 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (let i = 0; i < 7; i += 1) {
    const p = hash(i + 15.5);
    const tongue = clamp01(hit - p * 0.08);
    ctx.save();
    ctx.globalAlpha = (1 - tongue * 0.45) * linger;
    ctx.fillStyle = i % 2 ? '#ff8a1f' : '#ffd36a';
    ctx.beginPath();
    ctx.moveTo(impact.x + (p - 0.5) * 36, impact.y + 10);
    ctx.quadraticCurveTo(impact.x + (p - 0.5) * 18, impact.y - 30 - tongue * 40, impact.x + (p - 0.5) * 8, impact.y - 50 - tongue * 28);
    ctx.quadraticCurveTo(impact.x + (p - 0.5) * 28, impact.y - 18, impact.x + (p - 0.5) * 36, impact.y + 10);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(impact.x, impact.y + 38);
  ctx.scale(1, 0.32);
  ctx.globalAlpha = 0.9 * linger;
  ctx.strokeStyle = '#ffcc66';
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 34 + burst * 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 16; i += 1) {
    const p = hash(i + 61.8);
    const ember = clamp01((hit - p * 0.1) / 0.9);
    ctx.save();
    ctx.globalAlpha = (1 - ember) * linger;
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(impact.x + (p - 0.5) * 64, impact.y + 16 - ember * (36 + p * 40), 1.5 + p * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSoft(ctx: CanvasRenderingContext2D, cue: CombatVfxCue, width: number, height: number, t: number): void {
  const impact = impactPoint(cue.actor, width, height);
  const hit = clamp01((t - 0.52) / 0.36);
  const linger = t > 0.9 ? 1 - clamp01((t - 0.9) / 0.32) : 1;
  const violet = /紫|葵|吸|北冥|寒/.test(cue.skillName);
  const hue = violet ? '#c4b5fd' : '#b7f0de';
  const coreHue = violet ? '#ede9fe' : '#f0fffa';

  if (t > 0.2 && t < 0.55) {
    const home = attackerHome(cue.actor, width, height);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = hue;
    ctx.beginPath();
    ctx.ellipse(home.x, home.y + 6, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (hit <= 0) return;
  const bloom = easeOut(hit);

  for (let i = 0; i < 4; i += 1) {
    const ring = clamp01(hit - i * 0.08);
    ctx.save();
    ctx.globalAlpha = (1 - ring * 0.7) * linger;
    ctx.strokeStyle = i % 2 ? hue : coreHue;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = hue;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(impact.x, impact.y, 22 + ring * (46 + i * 16), 22 + ring * (46 + i * 16), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(impact.x, impact.y + 34);
  ctx.scale(1, 0.34);
  ctx.globalAlpha = 0.75 * linger;
  ctx.strokeStyle = hue;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 20 + bloom * 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 8; i += 1) {
    const p = hash(i + 29.9);
    const dart = clamp01((hit - p * 0.05) / 0.55);
    const dir = cue.actor === 'left' ? 1 : -1;
    ctx.save();
    ctx.globalAlpha = (1 - dart) * linger;
    ctx.strokeStyle = coreHue;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(impact.x - dir * 40, impact.y - 20 + i * 6);
    ctx.lineTo(impact.x + dir * (10 + dart * 36), impact.y - 16 + i * 5);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 12; i += 1) {
    const p = hash(i + 73.3);
    const drift = clamp01((hit - p * 0.1) / 0.85);
    ctx.save();
    ctx.globalAlpha = (1 - drift) * linger;
    ctx.fillStyle = i % 2 ? hue : coreHue;
    ctx.beginPath();
    ctx.ellipse(
      impact.x + Math.cos(p * 8) * (12 + drift * 28),
      impact.y + Math.sin(p * 6) * 10 - drift * 26,
      4 + p * 3,
      2 + p,
      p * 3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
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
  if (!cue) return;
  const t = (now - cue.startedAt) / 1000;
  if (t < 0 || t > 1.45) return;

  if (t < 0.22) {
    const home = attackerHome(cue.actor, width, height);
    const gather = t / 0.22;
    ctx.save();
    ctx.globalAlpha = 0.35 + gather * 0.35;
    ctx.strokeStyle = cue.family === 'fire' ? '#ffb347' : cue.family === 'soft' ? '#b7f0de' : '#f0d089';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(home.x, home.y + 10, 22 + gather * 16, 7 + gather * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (t > 0.2 && t < 0.42) {
    const home = attackerHome(cue.actor, width, height);
    const dust = (t - 0.2) / 0.22;
    ctx.save();
    ctx.globalAlpha = (1 - dust) * 0.55;
    ctx.fillStyle = 'rgba(214,184,133,0.7)';
    ctx.beginPath();
    ctx.ellipse(home.x, home.y + 12, 16 + dust * 22, 5 + dust * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!cue.hit && t < 0.52) return;
  if (cue.family === 'slash') drawSlash(ctx, cue, width, height, t);
  else if (cue.family === 'palm') drawPalm(ctx, cue, width, height, t);
  else if (cue.family === 'fire') drawFire(ctx, cue, width, height, t);
  else drawSoft(ctx, cue, width, height, t);

  if (cue.crit && t >= 0.52 && t < 1.05) {
    const impact = impactPoint(cue.actor, width, height);
    ctx.save();
    ctx.globalAlpha = 0.35 * (1 - clamp01((t - 0.52) / 0.5));
    ctx.fillStyle = '#fff4c2';
    ctx.beginPath();
    ctx.arc(impact.x, impact.y - 10, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
