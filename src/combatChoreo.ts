import { resolveCombatVfxFamily, type CombatVfxFamily } from './combatCanvasVfx';
import { combatPoseStyle } from './data/fighterPoses';
import type { CombatPopup, CombatPopupTone } from './types';

export type CombatPhase = 'idle' | 'windup' | 'leap' | 'impact' | 'return';
export type SlashPalette = 'flame' | 'gold' | 'jade';
export type NumberTone = 'damage' | 'crit' | 'heal' | 'qi';

export const MELEE_ACTION_MS = 760;
export const CHANNEL_ACTION_MS = 800;
export const COMBO_HOLD_MS = 540;
export const PHASE_SWING_MS = 140;
export const PHASE_IMPACT_MS = 360;
export const PHASE_RETURN_MS = 540;
export const MAX_DASH_HOP_PX = 4;
export const FORMATION_MS = 1800;
export const HITSTOP_MS = 70;
export const PASSIVE_ACTION_MS = 520;

const CALLOUT_WORDS = [
  '免疫連擊',
  '免疫毒血',
  '免疫控制',
  '傷害減免',
  '傷害加深',
  '聚氣提升',
  '暴擊',
  '會心',
  '連擊',
  '閃避',
  '反擊',
  '提氣',
  '回內',
  '免疫',
  '封穴',
  '流血',
  '中毒',
  '破甲',
  '霜寒',
  '散功',
  '吸血',
  '虛弱',
  '回血',
  '內傷',
  '破甲',
  '提氣',
  '目盲',
  '混亂',
  '護盾',
  '點穴',
  '輕功閃避',
  '先手提速',
  '運功回內',
  '護體真氣',
  '淨化',
];

export interface FloatingNumber {
  text: string;
  tone: NumberTone;
}

export interface SidePopupView {
  callouts: string[][];
  numbers: FloatingNumber[];
}

export function phaseAt(ms: number, hold = false): CombatPhase {
  const end = hold ? COMBO_HOLD_MS : MELEE_ACTION_MS;
  if (ms < 0) return 'idle';
  if (ms < PHASE_SWING_MS) return 'windup';
  if (ms < PHASE_IMPACT_MS) return 'leap';
  if (ms < PHASE_RETURN_MS) return 'impact';
  if (ms < end) return hold ? 'impact' : 'return';
  return 'idle';
}

export function isChannelCast(skill: { id?: string; name: string; kind?: string }): boolean {
  return combatPoseStyle(skill) === 'cast';
}

export function isComboChain(
  round: { actor: string } | undefined,
  previous: { actor: string; combo?: boolean } | undefined,
): boolean {
  return Boolean(round && previous?.combo && previous.actor === round.actor);
}

export function isHeavyImpact(
  round: { crit?: boolean; damage: number; skillName?: string },
  maxHp: number,
): boolean {
  if (round.crit) return true;
  if (/絕學|獅吼|寒冰|葵花/.test(round.skillName ?? '') && round.damage >= maxHp * 0.1) return true;
  return round.damage >= maxHp * 0.18;
}

export function slashPaletteFor(skill: { id?: string; name: string; kind?: string }): SlashPalette {
  const family: CombatVfxFamily = resolveCombatVfxFamily(skill);
  if (family === 'fire' || family === 'whirlwind') return 'flame';
  if (family === 'frost' || family === 'vortex' || family === 'soft') return 'jade';
  return 'gold';
}

export function audioCueSchedule(channel: boolean): {
  voice: number;
  whoosh?: number;
  channel?: number;
  impact: number;
} {
  if (channel) return { voice: 0, channel: 16, impact: PHASE_IMPACT_MS };
  return { voice: 0, whoosh: PHASE_SWING_MS, impact: PHASE_IMPACT_MS };
}

function numberTone(popup: CombatPopup, numeric: string): NumberTone {
  if (popup.tone === 'crit') return 'crit';
  if (popup.tone === 'qi') return 'qi';
  if (popup.tone === 'heal' || popup.tone === 'lifesteal') return 'heal';
  if (numeric.startsWith('+')) return popup.tone === 'status' ? 'qi' : 'heal';
  return 'damage';
}

export function splitPopup(popup: CombatPopup): { callouts: string[]; numbers: FloatingNumber[] } {
  const callouts: string[] = [];
  let rest = popup.text.replace(/!/g, '');
  for (const word of CALLOUT_WORDS) {
    if (!rest.includes(word)) continue;
    callouts.push(word);
    rest = rest.split(word).join(' ');
  }
  const numbers: FloatingNumber[] = [];
  const match = rest.match(/[+-]?\d+/);
  if (match) numbers.push({ text: match[0], tone: numberTone(popup, match[0]) });
  if (!callouts.length && !match && popup.text.trim()) {
    callouts.push(popup.text.replace(/!/g, '').trim());
  }
  return { callouts, numbers };
}

export function layoutCallouts(words: string[]): string[][] {
  const unique = [...new Set(words.filter(Boolean))].slice(0, 4);
  if (unique.length === 0) return [];
  if (unique.length === 1) return [unique];
  const mid = Math.ceil(unique.length / 2);
  return [unique.slice(0, mid), unique.slice(mid)];
}

export function presentSidePopups(popups: CombatPopup[] | undefined, side: 'left' | 'right'): SidePopupView {
  const callouts: string[] = [];
  const numbers: FloatingNumber[] = [];
  for (const popup of popups ?? []) {
    if (popup.side !== side) continue;
    const split = splitPopup(popup);
    callouts.push(...split.callouts);
    numbers.push(...split.numbers);
  }
  return { callouts: layoutCallouts(callouts), numbers };
}

export function isWordPopup(tone: CombatPopupTone): boolean {
  return tone !== 'damage' && tone !== 'crit' && tone !== 'heal' && tone !== 'qi';
}
