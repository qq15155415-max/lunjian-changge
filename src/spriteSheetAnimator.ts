import {
  SPRITE_FRAME_HEIGHT,
  SPRITE_FRAME_WIDTH,
  decodeSpriteSheet,
  getDecodedSpriteSheet,
  isSpriteSheetDecoded,
  spriteDisplayMetrics,
  spriteFrameAt,
  spriteFrameSourceRect,
  type SpriteActionKind,
} from './data/fighterSprites';

export interface PaintedSpriteTick {
  now: number;
  elapsedMs: number;
  actor: 'left' | 'right' | null;
  kind: SpriteActionKind;
  hold?: boolean;
  freeze?: boolean;
}

function idleDisplayHeight(): number {
  if (typeof window === 'undefined') return 292;
  return Math.min(window.innerHeight * 0.38, 292);
}

function prepareCanvas(canvas: HTMLCanvasElement, cssWidth: number, cssHeight: number): CanvasRenderingContext2D | null {
  const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  const pixelW = Math.max(1, Math.round(cssWidth * dpr));
  const pixelH = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  return ctx;
}

function drawSheetFrame(
  canvas: HTMLCanvasElement,
  sheet: HTMLImageElement,
  frame: number,
  cssWidth: number,
  cssHeight: number,
): void {
  const ctx = prepareCanvas(canvas, cssWidth, cssHeight);
  if (!ctx) return;
  const metrics = spriteDisplayMetrics(idleDisplayHeight());
  const rect = spriteFrameSourceRect(frame);
  const scaleX = cssWidth / metrics.viewportWidth;
  const scaleY = cssHeight / metrics.viewportHeight;
  ctx.drawImage(
    sheet,
    rect.sx,
    rect.sy,
    rect.sw,
    rect.sh,
    metrics.destX * scaleX,
    metrics.destY * scaleY,
    metrics.drawWidth * scaleX,
    metrics.drawHeight * scaleY,
  );
}

function markReady(living: HTMLElement, ready: boolean): void {
  living.classList.toggle('sheet-ready', ready);
  living.classList.toggle('sheet-fallback', !ready);
}

export function bindPaintedCombatSprites(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-sprite-combat="1"]').forEach((living) => {
    const src = living.dataset.spriteSheet ?? '';
    if (src) void decodeSpriteSheet(src);
    const metrics = spriteDisplayMetrics(idleDisplayHeight());
    living.style.setProperty('--sheet-view-w', `${metrics.viewportWidth}px`);
    living.style.setProperty('--sheet-view-h', `${metrics.viewportHeight}px`);
    markReady(living, Boolean(src && isSpriteSheetDecoded(src)));
  });
}

export function tickPaintedCombatSprites(root: ParentNode, tick: PaintedSpriteTick): void {
  const metrics = spriteDisplayMetrics(idleDisplayHeight());
  root.querySelectorAll<HTMLElement>('.fighter').forEach((fighter) => {
    const living = fighter.querySelector<HTMLElement>('[data-sprite-combat="1"]');
    if (!living) return;
    const src = living.dataset.spriteSheet ?? '';
    const sheet = src ? getDecodedSpriteSheet(src) : null;
    if (!sheet) {
      if (src) void decodeSpriteSheet(src);
      markReady(living, false);
      return;
    }
    markReady(living, true);
    living.style.setProperty('--sheet-view-w', `${metrics.viewportWidth}px`);
    living.style.setProperty('--sheet-view-h', `${metrics.viewportHeight}px`);

    const side = fighter.dataset.side === 'right' ? 'right' : 'left';
    const attacking = tick.actor === side && tick.kind !== 'idle' && tick.kind !== 'hit';
    const hit = fighter.classList.contains('recoil');
    const kind: SpriteActionKind = hit ? 'hit' : attacking ? tick.kind : 'idle';
    const frame = spriteFrameAt({
      kind,
      elapsedMs: tick.elapsedMs,
      hold: tick.hold,
    });
    living.dataset.spriteFrame = String(frame);

    living.querySelectorAll<HTMLCanvasElement>('canvas.sprite-sheet-canvas').forEach((canvas) => {
      const cssWidth = canvas.clientWidth || metrics.viewportWidth;
      const cssHeight = canvas.clientHeight || metrics.viewportHeight;
      drawSheetFrame(canvas, sheet, frame, cssWidth, cssHeight);
    });
  });
}

export function paintedSpriteCanvasSize(): { width: number; height: number } {
  return { width: SPRITE_FRAME_WIDTH, height: SPRITE_FRAME_HEIGHT };
}
