import { assetUrl } from '../assetUrl';
import type { AppearanceId } from '../types';
import { CHANNEL_ACTION_MS, COMBO_HOLD_MS, MELEE_ACTION_MS, PHASE_IMPACT_MS, PHASE_RETURN_MS } from '../combatChoreo';

export const SPRITE_FRAME_COUNT = 12;
export const SPRITE_FRAME_WIDTH = 320;
export const SPRITE_FRAME_HEIGHT = 426;
export const SPRITE_SHEET_WIDTH = 3840;
export const SPRITE_SHEET_HEIGHT = 426;
export const SPRITE_FOOT_BASELINE_Y = 391;
export const IDLE_CANVAS_WIDTH = 512;
export const IDLE_CANVAS_HEIGHT = 640;
export const IDLE_CONTENT_HEIGHT = 612;
export const IDLE_FOOT_BASELINE_Y = 625;
export const SHEET_IDLE_CONTENT_HEIGHT = 238;

export const SPRITE_SHEET_FILES = [
  'fighter_sword_attack_sheet.webp',
  'fighter_swordswoman_attack_sheet.webp',
  'fighter_blade_attack_sheet.webp',
  'fighter_fist_attack_sheet.webp',
  'fighter_beggar_attack_sheet.webp',
  'fighter_monk_attack_sheet.webp',
] as const;

export type SpriteSheetFile = (typeof SPRITE_SHEET_FILES)[number];
export type SpriteArchetype = 'sword' | 'swordswoman' | 'blade' | 'fist' | 'beggar' | 'monk';
export type SpriteActionKind = 'idle' | 'melee' | 'cast' | 'hit';

export const SPRITE_ARCHETYPE_SHEET: Record<SpriteArchetype, SpriteSheetFile> = {
  sword: 'fighter_sword_attack_sheet.webp',
  swordswoman: 'fighter_swordswoman_attack_sheet.webp',
  blade: 'fighter_blade_attack_sheet.webp',
  fist: 'fighter_fist_attack_sheet.webp',
  beggar: 'fighter_beggar_attack_sheet.webp',
  monk: 'fighter_monk_attack_sheet.webp',
};

export const APPEARANCE_SPRITE_ARCHETYPE: Record<AppearanceId, SpriteArchetype> = {
  sword: 'sword',
  daoist: 'sword',
  xiaoyao_scholar: 'sword',
  sect_grandmaster: 'sword',
  heroine: 'swordswoman',
  gumu_fairy: 'swordswoman',
  wudu_maiden: 'swordswoman',
  blade: 'blade',
  jinyiwei: 'blade',
  shadow_killer: 'blade',
  kunlun_hooks: 'blade',
  tang_assassin: 'blade',
  iron_palm: 'fist',
  beggar: 'beggar',
  beggar_elder: 'beggar',
  monk: 'monk',
  arhat_monk: 'monk',
  blood_monk: 'monk',
};

export const CAST_FRAME_SEQUENCE = [0, 2, 4, 5, 3, 0] as const;

export interface SpriteFrameRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface SpriteDisplayMetrics {
  viewportWidth: number;
  viewportHeight: number;
  drawWidth: number;
  drawHeight: number;
  destX: number;
  destY: number;
  footY: number;
}

const sheetImageCache = new Map<string, HTMLImageElement>();
const decodedSheets = new Set<string>();

export function clampSpriteFrame(frame: number): number {
  if (!Number.isFinite(frame)) return 0;
  return Math.max(0, Math.min(SPRITE_FRAME_COUNT - 1, Math.round(frame)));
}

export function spriteFrameSourceRect(frame: number): SpriteFrameRect {
  const index = clampSpriteFrame(frame);
  return {
    sx: index * SPRITE_FRAME_WIDTH,
    sy: 0,
    sw: SPRITE_FRAME_WIDTH,
    sh: SPRITE_FRAME_HEIGHT,
  };
}

export function spriteArchetypeForAppearance(appearance: AppearanceId | string): SpriteArchetype {
  return APPEARANCE_SPRITE_ARCHETYPE[appearance as AppearanceId] ?? 'sword';
}

export function spriteSheetFileForAppearance(appearance: AppearanceId | string): SpriteSheetFile {
  return SPRITE_ARCHETYPE_SHEET[spriteArchetypeForAppearance(appearance)];
}

export function spriteSheetUrlForAppearance(appearance: AppearanceId | string, base?: string): string {
  return assetUrl(`assets/sprites/${spriteSheetFileForAppearance(appearance)}`, base);
}

export function spriteSheetUrlForFile(file: SpriteSheetFile, base?: string): string {
  return assetUrl(`assets/sprites/${file}`, base);
}

export function allSpriteSheetUrls(base?: string): string[] {
  return SPRITE_SHEET_FILES.map((file) => spriteSheetUrlForFile(file, base));
}

export function appearanceFromIdleSrc(idleSrc: string): string {
  const file = idleSrc.split('/').pop() ?? '';
  return file.replace(/\.(png|jpg|jpeg|webp)$/i, '').replace(/^fighter_/, '');
}

export function spriteSheetUrlFromIdleSrc(idleSrc: string, base?: string): string {
  return spriteSheetUrlForAppearance(appearanceFromIdleSrc(idleSrc), base);
}

function lerpFrame(from: number, to: number, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return clampSpriteFrame(from + (to - from) * u);
}

function sampleSequence(sequence: readonly number[], elapsedMs: number, durationMs: number): number {
  if (elapsedMs <= 0) return sequence[0] ?? 0;
  if (elapsedMs >= durationMs) return sequence[sequence.length - 1] ?? 0;
  const span = durationMs / Math.max(1, sequence.length - 1);
  const raw = elapsedMs / span;
  const index = Math.min(sequence.length - 2, Math.floor(raw));
  const local = raw - index;
  const from = sequence[index] ?? 0;
  const to = sequence[index + 1] ?? from;
  return local < 0.5 ? from : to;
}

/** Discrete 12-frame melee: dash 0→3, strike 4→8 (5–7 on impact), recover 9→11→0. */
export function meleeSpriteFrameAt(elapsedMs: number, hold = false): number {
  const duration = hold ? COMBO_HOLD_MS : MELEE_ACTION_MS;
  const t = Math.max(0, elapsedMs);
  if (t >= duration) return 0;
  if (t < PHASE_IMPACT_MS) {
    return lerpFrame(0, 3, t / PHASE_IMPACT_MS);
  }
  if (t < PHASE_RETURN_MS) {
    const strikeT = (t - PHASE_IMPACT_MS) / (PHASE_RETURN_MS - PHASE_IMPACT_MS);
    return lerpFrame(4, 8, strikeT);
  }
  if (hold) return 8;
  const recoverT = (t - PHASE_RETURN_MS) / (MELEE_ACTION_MS - PHASE_RETURN_MS);
  if (recoverT >= 0.92) return 0;
  return lerpFrame(9, 11, recoverT / 0.92);
}

/** Stationary cast: 0 → 2 → 4 → 5 → 3 → 0 across the channel window. */
export function castSpriteFrameAt(elapsedMs: number): number {
  return sampleSequence(CAST_FRAME_SEQUENCE, Math.max(0, elapsedMs), CHANNEL_ACTION_MS);
}

export function spriteFrameAt(options: {
  kind: SpriteActionKind;
  elapsedMs: number;
  hold?: boolean;
}): number {
  if (options.kind === 'idle' || options.kind === 'hit') return 0;
  if (options.kind === 'cast') return castSpriteFrameAt(options.elapsedMs);
  return meleeSpriteFrameAt(options.elapsedMs, options.hold);
}

export function spriteDisplayMetrics(idleDisplayHeight: number): SpriteDisplayMetrics {
  const idleH = Math.max(1, idleDisplayHeight);
  const scale = idleH / SPRITE_FRAME_HEIGHT;
  const drawWidth = SPRITE_FRAME_WIDTH * scale;
  const drawHeight = SPRITE_FRAME_HEIGHT * scale;
  const idleFootFromBottom = idleH * ((IDLE_CANVAS_HEIGHT - IDLE_FOOT_BASELINE_Y) / IDLE_CANVAS_HEIGHT);
  const footY = idleH - idleFootFromBottom;
  const destY = footY - SPRITE_FOOT_BASELINE_Y * scale;
  const viewportWidth = drawWidth;
  const viewportHeight = idleH;
  const destX = 0;
  return { viewportWidth, viewportHeight, drawWidth, drawHeight, destX, destY, footY };
}

export function isSpriteSheetDecoded(src: string): boolean {
  return decodedSheets.has(src);
}

export function getDecodedSpriteSheet(src: string): HTMLImageElement | null {
  const img = sheetImageCache.get(src);
  if (!img || !decodedSheets.has(src)) return null;
  return img;
}

export function preloadSpriteSheets(urls = allSpriteSheetUrls()): Promise<void[]> {
  if (typeof Image === 'undefined') return Promise.resolve([]);
  return Promise.all(urls.map((src) => decodeSpriteSheet(src)));
}

export function decodeSpriteSheet(src: string): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  const cached = sheetImageCache.get(src);
  if (cached && decodedSheets.has(src)) return Promise.resolve();
  return new Promise((resolve) => {
    const img = cached ?? new Image();
    img.decoding = 'async';
    const finish = () => {
      if (img.naturalWidth >= SPRITE_SHEET_WIDTH && img.naturalHeight >= SPRITE_SHEET_HEIGHT) {
        decodedSheets.add(src);
      }
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish);
      } else {
        finish();
      }
    };
    img.onerror = () => resolve();
    if (!cached) {
      img.src = src;
      sheetImageCache.set(src, img);
    } else if (img.complete) {
      finish();
    }
  });
}

export function spriteSheetMetadata() {
  return {
    frameCount: SPRITE_FRAME_COUNT,
    frameWidth: SPRITE_FRAME_WIDTH,
    frameHeight: SPRITE_FRAME_HEIGHT,
    sheetWidth: SPRITE_SHEET_WIDTH,
    sheetHeight: SPRITE_SHEET_HEIGHT,
    footBaselineY: SPRITE_FOOT_BASELINE_Y,
    files: [...SPRITE_SHEET_FILES],
  };
}
