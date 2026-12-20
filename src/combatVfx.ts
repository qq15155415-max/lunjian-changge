import type { SkillKind } from './types';

export type VfxMotif =
  | 'dragon_palm'
  | 'nine_swords'
  | 'six_meridians'
  | 'buddha_palm'
  | 'star_vortex'
  | 'taiji_array'
  | 'needle_rain'
  | 'crimson_slash'
  | 'purple_aura'
  | 'bagua_reflect'
  | 'golden_bell'
  | 'ink_afterimage'
  | 'bamboo_staff_ring'
  | 'frost_plum_blossom'
  | 'crimson_phantom_thrust'
  | 'iron_palm_burst'
  | 'sword_arc'
  | 'blade_arc'
  | 'qimen_glyph'
  | 'qi_pulse'
  | 'wind_step'
  | 'guard_shell'
  | 'ultimate_burst'
  | 'soul_palm'
  | 'seven_wound'
  | 'arhat_fist'
  | 'jade_sword'
  | 'dual_sword'
  | 'hu_blade'
  | 'flame_blade'
  | 'wind_blade'
  | 'poison_palm'
  | 'yang_finger'
  | 'nine_yang'
  | 'snow_step'
  | 'phantom_steps'
  | 'iron_shirt'
  | 'marrow_wash'
  | 'sunflower_canon'
  | 'lion_roar'
  | 'frost_qi';

export type SfxKind = 'sword' | 'palm' | 'dragon' | 'whoosh' | 'needle' | 'qi' | 'bell';

export interface SkillCueInput {
  id?: string;
  name: string;
  kind?: SkillKind | string;
}

export interface SkillCue {
  motif: VfxMotif;
  voice: string;
  sfx: SfxKind;
  signature: boolean;
}

const NAME_MOTIF: Array<[RegExp, VfxMotif, SfxKind, boolean]> = [
  [/降龍十八掌/, 'dragon_palm', 'dragon', true],
  [/獨孤九劍/, 'nine_swords', 'sword', true],
  [/六脈神劍/, 'six_meridians', 'sword', true],
  [/如來神掌/, 'buddha_palm', 'palm', true],
  [/吸星大法|北冥神功/, 'star_vortex', 'qi', true],
  [/太極神功|太極劍法/, 'taiji_array', 'qi', true],
  [/暴雨梨花針|暗器|梨花針/, 'needle_rain', 'needle', true],
  [/血刀大法|九陰白骨爪/, 'crimson_slash', 'whoosh', true],
  [/紫霞神功/, 'purple_aura', 'qi', true],
  [/乾坤大挪移/, 'bagua_reflect', 'qi', true],
  [/易筋經/, 'golden_bell', 'bell', true],
  [/凌波微步/, 'ink_afterimage', 'whoosh', true],
  [/打狗棒法/, 'bamboo_staff_ring', 'whoosh', true],
  [/天山折梅手/, 'frost_plum_blossom', 'palm', true],
  [/辟邪劍法/, 'crimson_phantom_thrust', 'sword', true],
  [/黯然銷魂掌/, 'soul_palm', 'palm', false],
  [/七傷拳/, 'seven_wound', 'palm', false],
  [/綿掌|羅漢拳/, 'arhat_fist', 'palm', false],
  [/玉女素心劍/, 'jade_sword', 'sword', false],
  [/兩儀劍法/, 'dual_sword', 'sword', false],
  [/胡家刀法/, 'hu_blade', 'whoosh', false],
  [/火焰刀/, 'flame_blade', 'whoosh', false],
  [/狂風刀法/, 'wind_blade', 'whoosh', false],
  [/五毒神掌/, 'poison_palm', 'palm', false],
  [/一陽指/, 'yang_finger', 'qi', false],
  [/九陽神功/, 'nine_yang', 'qi', false],
  [/踏雪無痕/, 'snow_step', 'whoosh', false],
  [/神行百變/, 'phantom_steps', 'whoosh', false],
  [/鐵布衫/, 'iron_shirt', 'bell', false],
  [/洗髓經/, 'marrow_wash', 'qi', false],
  [/葵花寶典/, 'sunflower_canon', 'sword', true],
  [/獅吼功/, 'lion_roar', 'qi', true],
  [/寒冰真氣/, 'frost_qi', 'qi', false],
  [/^拳掌$/, 'iron_palm_burst', 'palm', false],
  [/^劍法$/, 'sword_arc', 'sword', false],
  [/^刀法$/, 'blade_arc', 'whoosh', false],
  [/^奇門$/, 'qimen_glyph', 'needle', false],
  [/^內功$/, 'qi_pulse', 'qi', false],
  [/^輕功$/, 'wind_step', 'whoosh', false],
  [/^護體$/, 'guard_shell', 'bell', false],
  [/^絕學$/, 'ultimate_burst', 'qi', false],
];

const ID_MOTIF: Record<string, VfxMotif> = {
  'sk-01': 'iron_palm_burst',
  'sk-02': 'sword_arc',
  'sk-03': 'blade_arc',
  'sk-04': 'qimen_glyph',
  'sk-05': 'qi_pulse',
  'sk-06': 'wind_step',
  'sk-07': 'guard_shell',
  'sk-08': 'ultimate_burst',
  'sk-09': 'dragon_palm',
  'sk-10': 'soul_palm',
  'sk-11': 'seven_wound',
  'sk-12': 'arhat_fist',
  'sk-13': 'nine_swords',
  'sk-14': 'taiji_array',
  'sk-15': 'crimson_phantom_thrust',
  'sk-16': 'jade_sword',
  'sk-17': 'dual_sword',
  'sk-18': 'crimson_slash',
  'sk-19': 'hu_blade',
  'sk-20': 'flame_blade',
  'sk-21': 'wind_blade',
  'sk-22': 'bamboo_staff_ring',
  'sk-23': 'needle_rain',
  'sk-24': 'poison_palm',
  'sk-25': 'six_meridians',
  'sk-26': 'yang_finger',
  'sk-27': 'nine_yang',
  'sk-28': 'star_vortex',
  'sk-29': 'purple_aura',
  'sk-30': 'golden_bell',
  'sk-31': 'star_vortex',
  'sk-32': 'ink_afterimage',
  'sk-33': 'snow_step',
  'sk-34': 'phantom_steps',
  'sk-35': 'bagua_reflect',
  'sk-36': 'iron_shirt',
  'sk-37': 'marrow_wash',
  'sk-38': 'sunflower_canon',
  'sk-39': 'lion_roar',
  'sk-40': 'frost_qi',
};

const KIND_FALLBACK: Record<string, { motif: VfxMotif; sfx: SfxKind }> = {
  fist: { motif: 'iron_palm_burst', sfx: 'palm' },
  sword: { motif: 'sword_arc', sfx: 'sword' },
  blade: { motif: 'blade_arc', sfx: 'whoosh' },
  qimen: { motif: 'qimen_glyph', sfx: 'needle' },
  neigong: { motif: 'qi_pulse', sfx: 'qi' },
  qinggong: { motif: 'wind_step', sfx: 'whoosh' },
  guard: { motif: 'guard_shell', sfx: 'bell' },
  ultimate: { motif: 'ultimate_burst', sfx: 'qi' },
};

const SIGNATURE_VOICE: Record<string, string> = {
  降龍十八掌: '亢龍有悔，降龍十八掌！',
  獨孤九劍: '獨孤九劍，破！',
  六脈神劍: '六脈神劍，劍氣縱橫！',
  如來神掌: '萬佛朝宗，如來神掌！',
  吸星大法: '吸星大法，納為己用！',
  北冥神功: '北冥神功，納為己用！',
  太極神功: '陰陽相濟，太極神功！',
  太極劍法: '陰陽相濟，太極劍法！',
  暴雨梨花針: '暴雨梨花針，去！',
  血刀大法: '血刀出鞘，血刀大法！',
  紫霞神功: '紫霞東來，紫霞神功！',
  乾坤大挪移: '乾坤大挪移，借力打力！',
  易筋經: '易筋經，金鐘護體！',
  凌波微步: '凌波微步，羅襪生塵！',
  打狗棒法: '打狗棒法，天下無雙！',
  辟邪劍法: '辟邪劍法，鬼魅一擊！',
  葵花寶典: '葵花寶典，唯快不破！',
  獅吼功: '獅吼功，聲震四野！',
};

const MOTIF_SFX: Partial<Record<VfxMotif, SfxKind>> = {
  dragon_palm: 'dragon',
  nine_swords: 'sword',
  six_meridians: 'sword',
  buddha_palm: 'palm',
  star_vortex: 'qi',
  taiji_array: 'qi',
  needle_rain: 'needle',
  crimson_slash: 'whoosh',
  purple_aura: 'qi',
  bagua_reflect: 'qi',
  golden_bell: 'bell',
  ink_afterimage: 'whoosh',
  bamboo_staff_ring: 'whoosh',
  frost_plum_blossom: 'palm',
  crimson_phantom_thrust: 'sword',
};

export function resolveSkillCue(skill: SkillCueInput): SkillCue {
  const named = NAME_MOTIF.find(([pattern]) => pattern.test(skill.name));
  const motif = named?.[1] ?? ID_MOTIF[skill.id ?? ''] ?? KIND_FALLBACK[skill.kind ?? '']?.motif ?? 'ultimate_burst';
  const sfx = named?.[2] ?? MOTIF_SFX[motif] ?? KIND_FALLBACK[skill.kind ?? '']?.sfx ?? 'qi';
  const signature = named?.[3] ?? Boolean(SIGNATURE_VOICE[skill.name]);
  const voice = SIGNATURE_VOICE[skill.name] ?? `接我這招，${skill.name}！`;
  return { motif, voice, sfx, signature };
}

export function catalogSkillCue(id: string, name: string, kind: SkillKind): SkillCue {
  return resolveSkillCue({ id, name, kind });
}
