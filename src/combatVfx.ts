import type { SkillKind } from './types';

export type PaintedVfxId = 'sword' | 'dragon' | 'buddha' | 'crimson' | 'taiji' | 'vortex';

export type SfxKind = 'sword' | 'palm' | 'dragon' | 'whoosh' | 'needle' | 'qi' | 'bell';

export interface SkillCueInput {
  id?: string;
  name: string;
  kind?: SkillKind | string;
}

export interface SkillCue {
  painted: PaintedVfxId;
  src: string;
  sfx: SfxKind;
  signature: boolean;
}

export const PAINTED_VFX_SRC: Record<PaintedVfxId, string> = {
  sword: './assets/vfx/vfx_sword_slash.jpg',
  dragon: './assets/vfx/vfx_dragon_palm.jpg',
  buddha: './assets/vfx/vfx_buddha_palm.jpg',
  crimson: './assets/vfx/vfx_crimson_blade.jpg',
  taiji: './assets/vfx/vfx_taiji_aura.jpg',
  vortex: './assets/vfx/vfx_star_vortex.jpg',
};

const NAME_PAINTED: Array<[RegExp, PaintedVfxId, SfxKind, boolean]> = [
  [/降龍十八掌|亢龍有悔/, 'dragon', 'dragon', true],
  [/獨孤九劍|華山劍法|辟邪劍法|六脈神劍|玉女素心劍|兩儀劍法|葵花寶典/, 'sword', 'sword', true],
  [/如來神掌|太祖長拳|黯然銷魂掌|七傷拳|綿掌|羅漢拳|一陽指|五毒神掌/, 'buddha', 'palm', true],
  [/血刀大法|九陰白骨爪|胡家刀法|火焰刀|狂風刀法/, 'crimson', 'whoosh', true],
  [/太極神功|太極劍法|乾坤大挪移|易筋經|凌波微步|踏雪無痕|神行百變|鐵布衫|洗髓經|打狗棒法/, 'taiji', 'qi', true],
  [/吸星大法|北冥神功|紫霞神功|暴雨梨花針|化功大法|九陽神功|寒冰真氣|獅吼功/, 'vortex', 'qi', true],
  [/^劍法$/, 'sword', 'sword', false],
  [/^拳掌$/, 'buddha', 'palm', false],
  [/^刀法$/, 'crimson', 'whoosh', false],
  [/^奇門$/, 'vortex', 'needle', false],
  [/^內功$/, 'vortex', 'qi', false],
  [/^輕功$/, 'taiji', 'whoosh', false],
  [/^護體$/, 'taiji', 'bell', false],
  [/^絕學$/, 'sword', 'qi', false],
];

const ID_PAINTED: Record<string, PaintedVfxId> = {
  'sk-01': 'buddha',
  'sk-02': 'sword',
  'sk-03': 'crimson',
  'sk-04': 'vortex',
  'sk-05': 'vortex',
  'sk-06': 'taiji',
  'sk-07': 'taiji',
  'sk-08': 'sword',
  'sk-09': 'dragon',
  'sk-10': 'buddha',
  'sk-11': 'buddha',
  'sk-12': 'buddha',
  'sk-13': 'sword',
  'sk-14': 'taiji',
  'sk-15': 'sword',
  'sk-16': 'sword',
  'sk-17': 'sword',
  'sk-18': 'crimson',
  'sk-19': 'crimson',
  'sk-20': 'crimson',
  'sk-21': 'crimson',
  'sk-22': 'taiji',
  'sk-23': 'vortex',
  'sk-24': 'buddha',
  'sk-25': 'sword',
  'sk-26': 'buddha',
  'sk-27': 'vortex',
  'sk-28': 'vortex',
  'sk-29': 'vortex',
  'sk-30': 'taiji',
  'sk-31': 'vortex',
  'sk-32': 'taiji',
  'sk-33': 'taiji',
  'sk-34': 'taiji',
  'sk-35': 'taiji',
  'sk-36': 'taiji',
  'sk-37': 'taiji',
  'sk-38': 'sword',
  'sk-39': 'vortex',
  'sk-40': 'vortex',
};

const KIND_FALLBACK: Record<string, { painted: PaintedVfxId; sfx: SfxKind }> = {
  fist: { painted: 'buddha', sfx: 'palm' },
  sword: { painted: 'sword', sfx: 'sword' },
  blade: { painted: 'crimson', sfx: 'whoosh' },
  qimen: { painted: 'vortex', sfx: 'needle' },
  neigong: { painted: 'vortex', sfx: 'qi' },
  qinggong: { painted: 'taiji', sfx: 'whoosh' },
  guard: { painted: 'taiji', sfx: 'bell' },
  ultimate: { painted: 'sword', sfx: 'qi' },
};

const PAINTED_SFX: Record<PaintedVfxId, SfxKind> = {
  sword: 'sword',
  dragon: 'dragon',
  buddha: 'palm',
  crimson: 'whoosh',
  taiji: 'qi',
  vortex: 'qi',
};

export function resolveSkillCue(skill: SkillCueInput): SkillCue {
  const named = NAME_PAINTED.find(([pattern]) => pattern.test(skill.name));
  const painted = named?.[1] ?? ID_PAINTED[skill.id ?? ''] ?? KIND_FALLBACK[skill.kind ?? '']?.painted ?? 'sword';
  const sfx = named?.[2]
    ?? (skill.name.includes('暴雨梨花針') ? 'needle' : undefined)
    ?? KIND_FALLBACK[skill.kind ?? '']?.sfx
    ?? PAINTED_SFX[painted];
  const signature = named?.[3] ?? ['sk-09', 'sk-13', 'sk-18', 'sk-25', 'sk-28', 'sk-31'].includes(skill.id ?? '');
  return { painted, src: PAINTED_VFX_SRC[painted], sfx, signature };
}

export function catalogSkillCue(id: string, name: string, kind: SkillKind): SkillCue {
  return resolveSkillCue({ id, name, kind });
}

export { resolveCombatVfxFamily, type CombatVfxFamily } from './combatCanvasVfx';
