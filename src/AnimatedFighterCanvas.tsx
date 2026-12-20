import { useEffect, useRef } from 'react';
import { drawImpactFlash, drawLivingSprite } from './spriteMesh';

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

export function AnimatedFighterCanvas({
  src,
  facing,
  slashColor = '#fde68a',
  trigger = 'idle',
  hueFilter = 'none',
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

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const live = triggerRef.current;
      const dash = live === 'dash' || live === 'ultimate' ? 0.7 + Math.sin(t * 8) * 0.2 : 0;
      const hit = live === 'hit' ? Math.max(0, 1 - ((t * 3) % 1)) : 0;
      if (image.complete && image.naturalWidth > 0) {
        drawLivingSprite(ctx, image, canvas.width, canvas.height, {
          facing,
          t,
          walking: live === 'dash',
          attacking: live === 'dash' || live === 'ultimate' || live === 'hit',
          hit,
          leap: live === 'dash' || live === 'ultimate' ? 0.7 : 0,
          vx: facing === 'right' ? 1 : -1,
        });
      }
      drawImpactFlash(ctx, canvas.width, canvas.height, facing, Math.max(dash, hit), slashColor);
      raf = requestAnimationFrame(draw);
    };

    const onLoad = () => {
      start = performance.now();
      raf = requestAnimationFrame(draw);
    };
    if (image.complete) onLoad();
    else image.onload = onLoad;
    return () => cancelAnimationFrame(raf);
  }, [src, facing, slashColor, width, height]);

  return <canvas ref={canvasRef} className="fighter-canvas" width={width} height={height} aria-hidden="true" data-living-sprite="1" style={{ filter: hueFilter && hueFilter !== 'none' ? hueFilter : undefined }} />;
}
