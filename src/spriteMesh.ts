export interface LivingSpriteOptions {
  facing: 'left' | 'right';
  t: number;
  phase?: number;
  walking?: boolean;
  attacking?: boolean;
  hit?: number;
  emote?: 'none' | 'bow' | 'look';
  lookDir?: number;
}

export interface DustPuff {
  x: number;
  y: number;
  life: number;
  vx: number;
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
    attacking = false,
    hit = 0,
    emote = 'none',
    lookDir = 0,
  } = options;
  const drawH = height - 18;
  const drawW = drawH * (image.naturalWidth / Math.max(1, image.naturalHeight));
  const bounce = walking ? Math.abs(Math.sin(t * 9 + phase)) * 4 : Math.sin(t * 2.6 + phase) * 1.2;
  const lean = walking ? (facing === 'right' ? 5 : -5) : emote === 'bow' ? 8 : lookDir * 2;
  const wind = walking || attacking ? 1.55 : 1;
  const stripPx = 2.5;
  const strips = Math.max(24, Math.round(drawH / stripPx));
  const sliceH = image.naturalHeight / strips;
  const baseX = (width - drawW) / 2;
  const baseY = 8 - bounce;

  ctx.save();
  ctx.translate(width / 2, height - 10);
  const shadowPulse = walking ? 1 + Math.abs(Math.sin(t * 9 + phase)) * 0.18 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 0, width * 0.24 * shadowPulse, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(width / 2, height - 12);
  ctx.rotate((lean * Math.PI) / 180);
  ctx.translate(-width / 2, -(height - 12));
  if (facing === 'left') {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  if (hit > 0.2) ctx.filter = 'brightness(1.4)';

  for (let i = 0; i < strips; i += 1) {
    const yNorm = i / strips;
    const sy = i * sliceH;
    let dx = 0;
    let dy = baseY + (i / strips) * drawH;
    let scaleY = 1;

    if (yNorm < 0.22) {
      dx = Math.sin(t * 4.2 + phase + yNorm * 3) * (2.4 + (walking ? 1.4 : 0)) * wind;
    } else if (yNorm < 0.58) {
      scaleY = 1 + 0.018 * Math.sin(t * 2.6 + phase);
      dx = Math.sin(t * 2.8 + phase) * 1.1 + Math.sin(t * 6.2 + yNorm * 8) * 0.7 * wind;
      dy -= (scaleY - 1) * 10;
    } else if (yNorm < 0.84) {
      const amp = (2.2 + yNorm * 3.4) * wind;
      dx = amp * Math.sin(t * 5.0 - yNorm * 14 + phase);
    }

    if (walking && yNorm > 0.65) {
      const stride = Math.sin(t * 9 + phase);
      const lift = Math.max(0, Math.sin(t * 9 + phase + (yNorm > 0.86 ? 0 : Math.PI))) * 2.4;
      const leftDx = dx - stride * 3.4;
      const rightDx = dx + stride * 3.4;
      const half = image.naturalWidth / 2;
      ctx.drawImage(image, 0, sy, half, sliceH + 1, baseX + leftDx, dy - lift, drawW / 2, drawH / strips + 0.8);
      ctx.drawImage(image, half, sy, half, sliceH + 1, baseX + drawW / 2 + rightDx, dy - (2.4 - lift), drawW / 2, drawH / strips + 0.8);
      continue;
    }

    ctx.drawImage(
      image,
      0,
      sy,
      image.naturalWidth,
      sliceH + 1,
      baseX + dx,
      dy,
      drawW,
      (drawH / strips) * scaleY + 0.8,
    );
  }
  ctx.restore();
}

export function drawDust(ctx: CanvasRenderingContext2D, puffs: DustPuff[], width: number, height: number): void {
  puffs.forEach((puff) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, puff.life) * 0.45;
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.ellipse(puff.x * width, puff.y * height, 5 + (1 - puff.life) * 6, 2.4, 0, 0, Math.PI * 2);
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
