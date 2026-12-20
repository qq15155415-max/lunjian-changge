import { useEffect, useRef } from 'react';

export type AuraStyleId = 'jianqi' | 'lotus' | 'violet' | 'taiji' | 'maple' | 'frost';
export type CombatTrigger = 'idle' | 'dash' | 'hit' | 'ultimate';

export interface AnimatedFighterCanvasProps {
  src: string;
  facing: 'left' | 'right';
  auraStyle?: AuraStyleId;
  hueFilter?: string;
  ringColor?: string;
  slashColor?: string;
  trigger?: CombatTrigger;
  highTier?: boolean;
  width?: number;
  height?: number;
}

const AURA_COLORS: Record<AuraStyleId, { ribbon: string; particle: string; ring: string }> = {
  jianqi: { ribbon: '#93c5fd', particle: '#dbeafe', ring: '#60a5fa' },
  lotus: { ribbon: '#fde68a', particle: '#fef3c7', ring: '#fbbf24' },
  violet: { ribbon: '#c4b5fd', particle: '#ddd6fe', ring: '#a78bfa' },
  taiji: { ribbon: '#86efac', particle: '#d1fae5', ring: '#34d399' },
  maple: { ribbon: '#fb7185', particle: '#fecdd3', ring: '#ef4444' },
  frost: { ribbon: '#e0f2fe', particle: '#f8fafc', ring: '#7dd3fc' },
};

export function AnimatedFighterCanvas({
  src,
  facing,
  auraStyle = 'jianqi',
  hueFilter = 'none',
  ringColor,
  slashColor,
  trigger = 'idle',
  highTier = false,
  width = 220,
  height = 280,
}: AnimatedFighterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerRef = useRef(trigger);
  triggerRef.current = trigger;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = new Image();
    image.src = src;
    let raf = 0;
    let start = performance.now();
    const particles = Array.from({ length: highTier ? 28 : 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.4 + Math.random() * 1.4,
      p: Math.random() * Math.PI * 2,
      k: i,
    }));

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const colors = {
        ...AURA_COLORS[auraStyle],
        ring: ringColor || AURA_COLORS[auraStyle].ring,
        ribbon: slashColor || AURA_COLORS[auraStyle].ribbon,
        particle: ringColor || AURA_COLORS[auraStyle].particle,
      };
      const live = triggerRef.current;
      const dash = live === 'dash' ? Math.sin(Math.min(1, (t % 1.2) / 0.35) * Math.PI) : 0;
      const hit = live === 'hit' ? Math.max(0, 1 - ((t * 3) % 1)) : 0;
      const ultimate = live === 'ultimate' ? 0.55 + Math.sin(t * 8) * 0.25 : 0;

      ctx.save();
      ctx.translate(w / 2, h - 18);
      ctx.scale(1 + Math.sin(t * 2.2) * 0.04, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.28, 10 + Math.sin(t * 3) * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = colors.ring;
      ctx.globalAlpha = 0.35 + ultimate;
      ctx.lineWidth = highTier ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 22, w * 0.3, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (image.complete && image.naturalWidth > 0) {
        const drawH = h - 36;
        const drawW = drawH * (image.naturalWidth / image.naturalHeight);
        const baseX = (w - drawW) / 2 + (facing === 'right' ? dash * 18 : -dash * 18) + (facing === 'right' ? -hit * 10 : hit * 10);
        const baseY = 8;
        const strips = 42;
        const sliceH = image.naturalHeight / strips;

        const paint = (alpha: number, ox: number) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          if (facing === 'left') {
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
          }
          ctx.filter = hit > 0.2 ? 'brightness(1.6)' : 'none';
          for (let i = 0; i < strips; i += 1) {
            const fromBottom = (strips - i) / strips;
            const upper = 1 - i / strips;
            const waveAmp = 1.2 + fromBottom * 7.5 + upper * 2.2;
            const wave = Math.sin(t * 3.1 + i * 0.33) * waveAmp + Math.sin(t * 5.4 + i * 0.17) * (waveAmp * 0.35);
            const breathe = Math.sin(t * 2.4) * (upper * 3.2);
            const sy = i * sliceH;
            const dy = baseY + (i / strips) * drawH + breathe;
            ctx.drawImage(
              image,
              0,
              sy,
              image.naturalWidth,
              sliceH + 1,
              baseX + wave + ox,
              dy,
              drawW,
              drawH / strips + 1.2,
            );
          }
          ctx.restore();
        };

        if (dash > 0.05) {
          paint(0.18, facing === 'right' ? -16 : 16);
          paint(0.1, facing === 'right' ? -28 : 28);
        }
        paint(1, 0);
      }

      ctx.save();
      ctx.strokeStyle = colors.ribbon;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.75;
      for (let r = 0; r < 3; r += 1) {
        ctx.beginPath();
        const originX = facing === 'right' ? w * 0.38 : w * 0.62;
        ctx.moveTo(originX, h * 0.42);
        for (let x = 0; x <= 18; x += 1) {
          const px = originX + (facing === 'right' ? -1 : 1) * x * 6;
          const py = h * 0.42 + Math.sin(t * 4 + x * 0.45 + r) * (8 + r * 3) + x * 1.4;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();

      if (dash > 0.08 || ultimate > 0) {
        ctx.save();
        ctx.strokeStyle = slashColor || colors.ribbon;
        ctx.globalAlpha = 0.35 + dash * 0.5 + ultimate * 0.3;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const slashX = facing === 'right' ? w * 0.58 : w * 0.42;
        ctx.moveTo(slashX, h * 0.28);
        ctx.quadraticCurveTo(facing === 'right' ? w * 0.86 : w * 0.14, h * 0.46, slashX, h * 0.68);
        ctx.stroke();
        ctx.restore();
      }

      particles.forEach((p) => {
        const px = ((p.x + Math.sin(t * p.s + p.p) * 0.08) % 1) * w;
        const py = ((p.y - t * 0.04 * p.s) % 1 + 1) % 1 * h;
        ctx.fillStyle = colors.particle;
        ctx.globalAlpha = 0.35 + Math.sin(t * 3 + p.k) * 0.25 + ultimate * 0.3;
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + p.s, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (ultimate > 0) {
        ctx.save();
        ctx.strokeStyle = live === 'ultimate' ? '#fbbf24' : colors.ring;
        ctx.globalAlpha = ultimate;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.55, 40 + Math.sin(t * 10) * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    const onLoad = () => {
      start = performance.now();
      raf = requestAnimationFrame(draw);
    };
    if (image.complete) onLoad();
    else image.onload = onLoad;

    return () => cancelAnimationFrame(raf);
  }, [src, facing, auraStyle, hueFilter, ringColor, slashColor, highTier, width, height]);

  return <canvas ref={canvasRef} className="fighter-canvas" width={width} height={height} aria-hidden="true" />;
}
