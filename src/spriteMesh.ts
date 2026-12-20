export interface LivingSpriteOptions {
  facing: 'left' | 'right';
  t: number;
  phase?: number;
  walking?: boolean;
  attacking?: boolean;
  hit?: number;
  emote?: 'none' | 'bow' | 'look' | 'flourish';
  lookDir?: number;
  vx?: number;
  leap?: number;
}

export interface DustPuff {
  x: number;
  y: number;
  life: number;
  vx: number;
}

function drawGrounding(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bounce: number,
  leap: number,
  walking: boolean,
  t: number,
  phase: number,
): void {
  const pulse = walking ? 1 + Math.abs(Math.sin(t * 9 + phase)) * 0.16 : 1 + Math.sin(t * 2.4 + phase) * 0.04;
  const squash = 1 - Math.min(0.28, bounce * 0.04 + leap * 0.18);
  const shift = leap * (walking ? 4 : 2);
  ctx.save();
  ctx.translate(width / 2 + shift, height - 8);
  const shadow = ctx.createRadialGradient(0, 0, 2, 0, 0, width * 0.28 * pulse);
  shadow.addColorStop(0, 'rgba(18, 10, 6, 0.46)');
  shadow.addColorStop(0.55, 'rgba(28, 16, 10, 0.22)');
  shadow.addColorStop(1, 'rgba(28, 16, 10, 0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.26 * pulse * squash, 6.4 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
  const bounceLight = ctx.createRadialGradient(0, -1, 1, 0, -1, width * 0.18);
  bounceLight.addColorStop(0, 'rgba(232, 186, 112, 0.2)');
  bounceLight.addColorStop(1, 'rgba(232, 186, 112, 0)');
  ctx.fillStyle = bounceLight;
  ctx.beginPath();
  ctx.ellipse(0, -1.5, width * 0.16, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(12, 8, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -0.4, width * 0.1, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function applyRimLight(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const rim = ctx.createLinearGradient(0, 0, width, height);
  rim.addColorStop(0, 'rgba(255, 214, 150, 0.26)');
  rim.addColorStop(0.38, 'rgba(255, 236, 200, 0.04)');
  rim.addColorStop(1, 'rgba(36, 18, 10, 0.24)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function drawLivingSprite(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  options: LivingSpriteOptions,
): void {
  const {
    facing,
    t,
    phase = 0,
    walking = false,
    hit = 0,
    emote = 'none',
    lookDir = 0,
    leap = 0,
  } = options;
  const drawH = height - 16;
  const drawW = drawH * (image.naturalWidth / Math.max(1, image.naturalHeight));
  const hop = walking ? Math.abs(Math.sin(t * 9 + phase)) * 3.6 : 0;
  const breath = Math.sin(t * 2.6 + phase);
  const bounce = hop + breath * 1.15 + leap * 7;
  const lean = walking ? (facing === 'right' ? 4.2 : -4.2) : emote === 'bow' ? 8 : emote === 'flourish' ? Math.sin(t * 8) * 5 : lookDir * 2.4;
  const scaleY = 0.99 + (breath * 0.5 + 0.5) * 0.025;
  const baseX = (width - drawW) / 2;
  const baseY = 7 - bounce;

  drawGrounding(ctx, width, height, bounce, leap, walking, t, phase);

  ctx.save();
  ctx.translate(width / 2, height - 11);
  ctx.rotate((lean * Math.PI) / 180);
  ctx.translate(-width / 2, -(height - 11));
  if (facing === 'left') {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  if (hit > 0.2) ctx.filter = 'brightness(1.35)';
  ctx.translate(baseX + drawW / 2, baseY + drawH);
  ctx.scale(1, scaleY);
  ctx.drawImage(image, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
  applyRimLight(ctx, width, height);
}

export function drawDust(ctx: CanvasRenderingContext2D, puffs: DustPuff[], width: number, height: number): void {
  puffs.forEach((puff) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, puff.life) * 0.42;
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.ellipse(puff.x * width, puff.y * height, 4 + (1 - puff.life) * 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawImpactFlash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  facing: 'left' | 'right',
  strength: number,
  color: string,
): void {
  if (strength <= 0.08) return;
  const x = facing === 'right' ? width * 0.72 : width * 0.28;
  const y = height * 0.42;
  const radius = 10 + strength * 28;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = 0.35 + strength * 0.45;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface AirMote {
  x: number;
  y: number;
  s: number;
  layer: 'back' | 'front';
  kind: 'dust' | 'petal';
}

export function makeAirMotes(count = 22): AirMote[] {
  return Array.from({ length: count }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    s: 0.22 + (i % 5) * 0.08,
    layer: i % 2 === 0 ? 'back' : 'front',
    kind: i % 3 === 0 ? 'petal' : 'dust',
  }));
}

export function stepAirMotes(motes: AirMote[], dt: number, now: number): void {
  motes.forEach((mote) => {
    mote.y = (mote.y + mote.s * dt * (mote.layer === 'front' ? 0.07 : 0.045)) % 1;
    mote.x = (mote.x + Math.sin(now / 800 + mote.s) * 0.0009 + 1) % 1;
  });
}

export function drawAirMotes(
  ctx: CanvasRenderingContext2D,
  motes: AirMote[],
  layer: 'back' | 'front',
  width: number,
  height: number,
): void {
  motes.filter((mote) => mote.layer === layer).forEach((mote) => {
    ctx.save();
    if (mote.kind === 'petal') {
      ctx.fillStyle = layer === 'front' ? 'rgba(244, 196, 168, 0.5)' : 'rgba(232, 176, 150, 0.28)';
      ctx.beginPath();
      ctx.ellipse(mote.x * width, mote.y * height, layer === 'front' ? 3.4 : 2.2, layer === 'front' ? 1.6 : 1.1, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = layer === 'front' ? 'rgba(255, 214, 140, 0.42)' : 'rgba(255, 206, 130, 0.22)';
      ctx.beginPath();
      ctx.arc(mote.x * width, mote.y * height, layer === 'front' ? 1.5 : 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}
