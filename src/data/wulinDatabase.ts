import raw from './wulin_master_database.json';
import type { Rarity, SkillKind } from '../types';

export interface WulinSectArt {
  name: string;
  tier: string;
  permanent_stats: string;
  cast_effect: string;
  combo_effect: string;
  equipped_effect: string;
  insight_moves: string;
}

export interface WulinSect {
  name: string;
  specialty: string;
  description: string;
  ultimate: string;
  era: string;
  source_url: string;
  martial_art_count: number;
  martial_arts: WulinSectArt[];
}

export interface WulinDropArt {
  name: string;
  rarity: string;
  drop: string;
}

export interface WulinSelfCreatedArt {
  name: string;
  rarity: string;
  category: string;
  text: string;
}

export interface WulinStatusEffect {
  name: string;
  category: string;
  definition: string;
  source: string;
  mentions_in_sect_tables: number;
}

export interface WulinFormation {
  name: string;
  active_by_level: Record<string, string>;
  passive: Record<string, string>;
  counter_row_pct: Record<string, number>;
}

export interface WulinCombatFormula {
  name: string;
  formula: string;
  extra?: string[];
  sources?: string[];
  source?: string;
  note?: string;
}

interface WulinDatabase {
  meta: { title: string; compiled: string; integrity_rule: string };
  sects: { current_playable_count: number; list_16: string[]; entries: WulinSect[] };
  martial_arts: {
    rarity_order: string[];
    sect_martial_arts_total: number;
    drop_table: { count: number; entries: WulinDropArt[] };
    self_created: { count: number; entries: WulinSelfCreatedArt[] };
  };
  status_effects: { count: number; entries: WulinStatusEffect[] };
  combat_formulas: WulinCombatFormula[];
  formations: {
    count: number;
    counter_names: string[];
    counter_matrix: number[][];
    entries: WulinFormation[];
    rules: string[];
  };
  systems: {
    meridians: Record<string, unknown>;
    equipment: Record<string, unknown>;
    huazong: {
      realms: number;
      realm_stats: string[][];
      unlock: string;
    };
  };
}

export const WULIN_DB = raw as unknown as WulinDatabase;

export const WULIN_SECTS = WULIN_DB.sects.entries;
export const WULIN_SECT_NAMES = WULIN_DB.sects.list_16;
export const WULIN_SECT_ARTS = WULIN_SECTS.flatMap((sect) =>
  sect.martial_arts.map((art) => ({ ...art, sect: sect.name })),
);
export const WULIN_DROP_ARTS = WULIN_DB.martial_arts.drop_table.entries;
export const WULIN_SELF_CREATED = WULIN_DB.martial_arts.self_created.entries;
export const WULIN_STATUS_EFFECTS = WULIN_DB.status_effects.entries;
export const WULIN_FORMATIONS = WULIN_DB.formations.entries;
export const WULIN_FORMATION_NAMES = WULIN_DB.formations.counter_names;
export const WULIN_COUNTER_MATRIX = WULIN_DB.formations.counter_matrix;
export const WULIN_COMBAT_FORMULAS = WULIN_DB.combat_formulas;
export const WULIN_SYSTEMS = WULIN_DB.systems;

export const SECT_FULL_NAME: Record<string, string> = {
  少林: '少林派',
  武當: '武當派',
  峨眉: '峨眉派',
  全真: '全真教',
  丐幫: '丐幫',
  華山: '華山派',
  銅人: '銅人門',
  古墓: '古墓派',
  血刀: '血刀門',
  明教: '明教',
  大理: '大理段氏',
  逍遙: '逍遙派',
  崆峒: '崆峒派',
  神刀: '神刀門',
  崑崙: '崑崙派',
  唐門: '唐門',
};

const TIER_RARITY: Record<string, Rarity> = {
  一階: 'white',
  二階: 'green',
  三階: 'blue',
  四階: 'purple',
  五階: 'gold',
  六階: 'red',
};

const DROP_RARITY: Record<string, Rarity> = {
  白色: 'white',
  白: 'white',
  綠色: 'green',
  綠: 'green',
  藍色: 'blue',
  藍: 'blue',
  紫色: 'purple',
  紫: 'purple',
  金色: 'gold',
  金: 'gold',
  紅色: 'red',
  紅: 'red',
};

export const RARITY_POWER: Record<Rarity, number> = {
  white: 12,
  green: 16,
  blue: 21,
  purple: 27,
  gold: 35,
  red: 45,
  mythic: 54,
};

export function rarityFromTier(tier: string): Rarity {
  return TIER_RARITY[tier] ?? 'white';
}

export function rarityFromDrop(label: string): Rarity {
  return DROP_RARITY[label] ?? 'white';
}

export function kindFromText(text: string): SkillKind {
  if (/禦劍|御劍|劍法|劍/.test(text) && !/刀/.test(text)) return 'sword';
  if (/耍刀|刀法|刀/.test(text)) return 'blade';
  if (/拳掌|掌拳|拳法|拳|掌/.test(text)) return 'fist';
  if (/奇門|棍|杖|鞭|扇|針/.test(text)) return 'qimen';
  if (/內功|心法|心經|神功/.test(text)) return 'neigong';
  if (/輕功|身法|步法|閃避/.test(text)) return 'qinggong';
  if (/護體|鐵布/.test(text)) return 'guard';
  return 'qimen';
}

export function kindFromSectArt(art: WulinSectArt): SkillKind {
  return kindFromText(`${art.permanent_stats} ${art.name} ${art.cast_effect}`);
}

export function skillPowerFor(rarity: Rarity, level: number): number {
  const base = RARITY_POWER[rarity] ?? 12;
  const growth = rarity === 'mythic' ? 0.42 : rarity === 'red' ? 0.36 : rarity === 'gold' ? 0.3 : rarity === 'purple' ? 0.24 : rarity === 'blue' ? 0.2 : rarity === 'green' ? 0.16 : 0.12;
  return Math.round(base + Math.max(1, level) * growth);
}

export function slugStatusName(name: string): string {
  const aliases: Record<string, string> = {
    中毒: 'poison',
    流血: 'bleed',
    封穴: 'seal',
    散功: 'disperse_qi',
    虛弱: 'weaken',
    破甲: 'armor_break',
  };
  if (aliases[name]) return aliases[name];
  return `st_${name.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '_')}`;
}

export function statusShortBadge(name: string): string {
  const clean = name.replace(/\/.*/, '');
  return clean.slice(0, 1);
}

export function formationIndex(name: string): number {
  return WULIN_FORMATION_NAMES.indexOf(name);
}

export function formationCounterPct(ours: string, theirs: string): number {
  const i = formationIndex(ours);
  const j = formationIndex(theirs);
  if (i < 0 || j < 0) return 0;
  return WULIN_COUNTER_MATRIX[i]?.[j] ?? 0;
}

export function isAntisymmetricCounterMatrix(matrix = WULIN_COUNTER_MATRIX): boolean {
  if (matrix.length !== 21) return false;
  for (let i = 0; i < 21; i += 1) {
    if ((matrix[i] ?? []).length !== 21) return false;
    if (matrix[i][i] !== 0) return false;
    for (let j = 0; j < 21; j += 1) {
      if (matrix[i][j] !== -matrix[j][i]) return false;
    }
  }
  return true;
}

export function parseSkillStatuses(text: string): string[] {
  const found: string[] = [];
  for (const status of WULIN_STATUS_EFFECTS) {
    const token = status.name.split('/')[0];
    if (token && text.includes(token) && !found.includes(status.name)) found.push(status.name);
  }
  return found;
}

export function wulinCounts() {
  return {
    sects: WULIN_SECTS.length,
    sectArts: WULIN_SECT_ARTS.length,
    dropArts: WULIN_DROP_ARTS.length,
    selfCreated: WULIN_SELF_CREATED.length,
    statuses: WULIN_STATUS_EFFECTS.length,
    formations: WULIN_FORMATIONS.length,
  };
}
