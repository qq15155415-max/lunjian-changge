import type { AppearanceId, OwnedSkill, SkillKind } from './types';
import { WULIN_STATUS_EFFECTS, parseSkillStatuses, slugStatusName, statusShortBadge } from './data/wulinDatabase';

export type DebuffId = string;
export type BuffId = string;
export type StatusId = string;

export interface ActiveStatus {
  id: StatusId;
  turns: number;
}

export interface StatusMeta {
  id: StatusId;
  name: string;
  short: string;
  kind: 'debuff' | 'buff';
  color: string;
  desc: string;
  icon: string;
}

export interface SkillCombatProfile {
  inflict: Array<{ id: DebuffId; turns: number; chance: number }>;
  grant: Array<{ id: BuffId; turns: number }>;
  combo?: boolean;
  lifesteal?: number;
  dodgeBonus?: number;
  counterBonus?: number;
  ranged?: boolean;
  summary: string;
}

const ICONS: Record<StatusId, string> = {
  bleed: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.4 C8 1.4 3.2 7.1 3.2 10.1 A4.8 4.8 0 0 0 12.8 10.1 C12.8 7.1 8 1.4 8 1.4 Z" fill="#ef4444"/></svg>',
  poison: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="7.2" r="4.4" fill="#a855f7"/><circle cx="6.3" cy="6.6" r="0.8" fill="#1e1028"/><circle cx="9.7" cy="6.6" r="0.8" fill="#1e1028"/><path d="M6.2 9.2 H9.8" stroke="#1e1028" stroke-width="1"/><path d="M5.2 12.2 H10.8 L9.6 14.4 H6.4 Z" fill="#7e22ce"/></svg>',
  seal: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="1.4" fill="#facc15"/><text x="8" y="11.2" text-anchor="middle" font-size="8" font-weight="700" fill="#3a2410">封</text></svg>',
  armor_break: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#9ca3af"/><path d="M8 3.2 L7.1 7.4 L9.2 8.2 L7.4 13" stroke="#1f2937" stroke-width="1.2" fill="none"/></svg>',
  disperse_qi: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 L9.4 6.1 L14 6.2 L10.4 8.9 L11.7 13.4 L8 10.8 L4.3 13.4 L5.6 8.9 L2 6.2 L6.6 6.1 Z" fill="#38bdf8"/><path d="M3 3 L13 13 M13 3 L3 13" stroke="#0c4a6e" stroke-width="1.3"/></svg>',
  frost: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 V14.5 M2.4 4.4 L13.6 11.6 M13.6 4.4 L2.4 11.6" stroke="#7dd3fc" stroke-width="1.5"/><circle cx="8" cy="8" r="1.5" fill="#e0f2fe"/></svg>',
  weaken: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2 V11.2" stroke="#f87171" stroke-width="2"/><path d="M4.4 8.2 L8 12.6 L11.6 8.2" fill="#f87171"/></svg>',
  dmg_amplify: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#7f1d1d"/><path d="M4.2 8.2 H11.8" stroke="#fecaca" stroke-width="1.6"/><path d="M8 4.4 V12" stroke="#fecaca" stroke-width="1.6"/></svg>',
  immune_combo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#22c55e"/><path d="M4.6 8.4 L7 6.2 M7.4 10 L11.2 6.4" stroke="#052e16" stroke-width="1.3"/></svg>',
  immune_dot: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#10b981"/><path d="M8 4.4 C8 4.4 5.6 7.2 5.6 8.8 A2.4 2.4 0 0 0 10.4 8.8 C10.4 7.2 8 4.4 8 4.4 Z" fill="#d1fae5"/></svg>',
  immune_control: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#eab308"/><path d="M5.4 8.1 L7.2 10 L10.8 6.2" stroke="#422006" stroke-width="1.4" fill="none"/></svg>',
  dmg_reduce: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6 L13.2 3.6 V8.2 C13.2 11.2 10.8 13.6 8 14.6 C5.2 13.6 2.8 11.2 2.8 8.2 V3.6 Z" fill="#3b82f6"/><path d="M5.2 8.2 H10.8" stroke="#dbeafe" stroke-width="1.6"/></svg>',
  regen: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="#16a34a"/><path d="M8 4.4 V11.6 M4.4 8 H11.6" stroke="#ecfdf5" stroke-width="1.8"/></svg>',
  qi_boost: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.8 V4.8" stroke="#facc15" stroke-width="2"/><path d="M4.4 7.8 L8 3.4 L11.6 7.8" fill="#facc15"/></svg>',
};

export const STATUS_META: Record<StatusId, StatusMeta> = {
  bleed: { id: 'bleed', name: '流血', short: '血', kind: 'debuff', color: '#ef4444', desc: '每回合流失最大生命的一部分。', icon: ICONS.bleed },
  poison: { id: 'poison', name: '中毒', short: '毒', kind: 'debuff', color: '#a855f7', desc: '每回合受到毒性傷害。', icon: ICONS.poison },
  seal: { id: 'seal', name: '封穴', short: '封', kind: 'debuff', color: '#facc15', desc: '無法施展武學，只能普通攻擊。', icon: ICONS.seal },
  armor_break: { id: 'armor_break', name: '破甲', short: '破', kind: 'debuff', color: '#9ca3af', desc: '防禦降低約三成。', icon: ICONS.armor_break },
  disperse_qi: { id: 'disperse_qi', name: '散功', short: '散', kind: 'debuff', color: '#38bdf8', desc: '無法回復內力，並持續流失內力。', icon: ICONS.disperse_qi },
  frost: { id: 'frost', name: '霜寒', short: '霜', kind: 'debuff', color: '#7dd3fc', desc: '聚氣速度降低三成。', icon: ICONS.frost },
  weaken: { id: 'weaken', name: '虛弱', short: '弱', kind: 'debuff', color: '#f87171', desc: '攻擊降低二成五。', icon: ICONS.weaken },
  dmg_amplify: { id: 'dmg_amplify', name: '傷害加深', short: '深', kind: 'debuff', color: '#fb7185', desc: '受到的傷害提高二成五。', icon: ICONS.dmg_amplify },
  immune_combo: { id: 'immune_combo', name: '免疫連擊', short: '連', kind: 'buff', color: '#22c55e', desc: '抵擋敵方連擊。', icon: ICONS.immune_combo },
  immune_dot: { id: 'immune_dot', name: '免疫毒血', short: '淨', kind: 'buff', color: '#10b981', desc: '免疫中毒與流血。', icon: ICONS.immune_dot },
  immune_control: { id: 'immune_control', name: '免疫控制', short: '定', kind: 'buff', color: '#eab308', desc: '免疫封穴與霜寒。', icon: ICONS.immune_control },
  dmg_reduce: { id: 'dmg_reduce', name: '傷害減免', short: '盾', kind: 'buff', color: '#3b82f6', desc: '受到的傷害降低約三成。', icon: ICONS.dmg_reduce },
  regen: { id: 'regen', name: '回血', short: '回', kind: 'buff', color: '#16a34a', desc: '每回合恢復最大生命的一部分。', icon: ICONS.regen },
  qi_boost: { id: 'qi_boost', name: '聚氣提升', short: '氣', kind: 'buff', color: '#facc15', desc: '聚氣速度提高三成。', icon: ICONS.qi_boost },
};

const BUFF_CATEGORIES = /強化|其他|後期/;

function badgeIcon(short: string, color: string): string {
  return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="${color}"/><text x="8" y="11.2" text-anchor="middle" font-size="8" font-weight="700" fill="#1a100c">${short}</text></svg>`;
}

for (const entry of WULIN_STATUS_EFFECTS) {
  const id = slugStatusName(entry.name);
  if (STATUS_META[id]) {
    STATUS_META[id] = { ...STATUS_META[id], desc: entry.definition || STATUS_META[id].desc };
    continue;
  }
  const buff = BUFF_CATEGORIES.test(entry.category) && !/負面/.test(entry.category);
  const short = statusShortBadge(entry.name);
  const color = buff ? '#34d399' : /傷害/.test(entry.category) ? '#ef4444' : '#c084fc';
  STATUS_META[id] = {
    id,
    name: entry.name,
    short,
    kind: buff ? 'buff' : 'debuff',
    color,
    desc: entry.definition,
    icon: badgeIcon(short, color),
  };
}

export const ALL_STATUS_IDS: StatusId[] = Object.keys(STATUS_META);
export const ALL_DEBUFFS: DebuffId[] = ALL_STATUS_IDS.filter((id) => STATUS_META[id]?.kind === 'debuff');
export const ALL_BUFFS: BuffId[] = ALL_STATUS_IDS.filter((id) => STATUS_META[id]?.kind === 'buff');
export const WULIN_STATUS_COUNT = WULIN_STATUS_EFFECTS.length;

export function resolveStatus(idOrName: string): StatusMeta | undefined {
  if (STATUS_META[idOrName]) return STATUS_META[idOrName];
  const slug = slugStatusName(idOrName);
  if (STATUS_META[slug]) return STATUS_META[slug];
  return Object.values(STATUS_META).find((item) => item.name === idOrName);
}

const KIND_FALLBACK: Record<SkillKind, SkillCombatProfile> = {
  fist: { inflict: [{ id: 'weaken', turns: 2, chance: 0.35 }], grant: [], summary: '有機會造成虛弱。' },
  sword: { inflict: [{ id: 'bleed', turns: 2, chance: 0.4 }], grant: [], summary: '劍鋒容易造成流血。' },
  blade: { inflict: [{ id: 'bleed', turns: 2, chance: 0.45 }], grant: [], combo: true, summary: '刀勢兇猛，容易流血並連擊。' },
  qimen: { inflict: [{ id: 'poison', turns: 2, chance: 0.4 }], grant: [], summary: '奇門暗器常帶毒性。' },
  neigong: { inflict: [], grant: [{ id: 'regen', turns: 2 }], summary: '內功運轉，可回血。' },
  qinggong: { inflict: [], grant: [{ id: 'qi_boost', turns: 2 }], dodgeBonus: 0.12, summary: '輕功提升聚氣並更容易閃避。' },
  guard: { inflict: [], grant: [{ id: 'dmg_reduce', turns: 2 }, { id: 'immune_combo', turns: 2 }], summary: '護體減免傷害並免疫連擊。' },
  ultimate: { inflict: [{ id: 'dmg_amplify', turns: 2, chance: 0.5 }], grant: [], summary: '絕學可加深敵方所受傷害。' },
};

export const SKILL_PROFILES: Record<string, SkillCombatProfile> = {
  'sk-01': { inflict: [{ id: 'weaken', turns: 1, chance: 0.4 }], grant: [], summary: '拳掌震脈，有機會使敵人虛弱。' },
  'sk-02': { inflict: [{ id: 'bleed', turns: 2, chance: 0.45 }], grant: [], summary: '劍法可造成流血。' },
  'sk-03': { inflict: [{ id: 'bleed', turns: 2, chance: 0.5 }], grant: [], combo: true, summary: '刀法造成流血，並容易連擊。' },
  'sk-04': { inflict: [{ id: 'poison', turns: 2, chance: 0.45 }], grant: [], summary: '奇門手法可令敵人中毒。' },
  'sk-05': { inflict: [], grant: [{ id: 'regen', turns: 2 }], summary: '內功運轉，恢復氣血。' },
  'sk-06': { inflict: [], grant: [{ id: 'qi_boost', turns: 2 }], dodgeBonus: 0.1, summary: '輕功提升聚氣，並提高閃避。' },
  'sk-07': { inflict: [], grant: [{ id: 'dmg_reduce', turns: 2 }], summary: '護體真氣減免所受傷害。' },
  'sk-08': { inflict: [{ id: 'dmg_amplify', turns: 2, chance: 0.55 }], grant: [], summary: '絕學可令敵人陷入傷害加深。' },
  'sk-09': { inflict: [{ id: 'armor_break', turns: 2, chance: 0.7 }], grant: [], summary: '降龍掌勁破甲，金環鎮壓。' },
  'sk-10': { inflict: [{ id: 'weaken', turns: 2, chance: 0.75 }], grant: [], summary: '黯然銷魂掌使敵人虛弱。' },
  'sk-11': { inflict: [{ id: 'bleed', turns: 3, chance: 0.7 }], grant: [], summary: '七傷拳傷敵一千，造成流血。' },
  'sk-12': { inflict: [{ id: 'weaken', turns: 2, chance: 0.4 }], grant: [{ id: 'dmg_reduce', turns: 1 }], summary: '綿掌羅漢，可虛弱敵人並短暫護體。' },
  'sk-13': { inflict: [{ id: 'armor_break', turns: 2, chance: 0.65 }], grant: [], ranged: true, summary: '獨孤九劍萬劍天降，並可破甲。' },
  'sk-14': { inflict: [], grant: [{ id: 'dmg_reduce', turns: 2 }], counterBonus: 0.12, summary: '太極劍法以柔克剛，減免傷害並提高反擊。' },
  'sk-15': { inflict: [{ id: 'bleed', turns: 2, chance: 0.7 }, { id: 'dmg_amplify', turns: 2, chance: 0.4 }], grant: [], summary: '辟邪劍法迅疾，流血並加深傷害。' },
  'sk-16': { inflict: [{ id: 'frost', turns: 2, chance: 0.45 }], grant: [{ id: 'qi_boost', turns: 1 }], summary: '玉女素心劍寒意襲人，並提升聚氣。' },
  'sk-17': { inflict: [{ id: 'armor_break', turns: 2, chance: 0.5 }], grant: [], combo: true, summary: '兩儀劍法可破甲並連擊。' },
  'sk-18': { inflict: [{ id: 'bleed', turns: 3, chance: 0.85 }], grant: [], summary: '血刀大法刀刀見血，造成流血。' },
  'sk-19': { inflict: [{ id: 'bleed', turns: 2, chance: 0.6 }], grant: [], combo: true, summary: '胡家刀法連綿，流血並連擊。' },
  'sk-20': { inflict: [{ id: 'armor_break', turns: 2, chance: 0.7 }], grant: [], combo: true, summary: '火焰刀破甲，並容易連擊。' },
  'sk-21': { inflict: [{ id: 'weaken', turns: 2, chance: 0.45 }], grant: [], combo: true, summary: '狂風刀法旋風連斬，可虛弱並連擊。' },
  'sk-22': { inflict: [{ id: 'seal', turns: 1, chance: 0.4 }, { id: 'weaken', turns: 2, chance: 0.4 }], grant: [], summary: '打狗棒法可封穴或打散敵人攻勢。' },
  'sk-23': { inflict: [{ id: 'poison', turns: 3, chance: 0.8 }], grant: [], ranged: true, summary: '暴雨梨花針淬毒，使敵人中毒。' },
  'sk-24': { inflict: [{ id: 'poison', turns: 3, chance: 0.9 }], grant: [], summary: '五毒神掌劇毒入體，造成中毒。' },
  'sk-25': { inflict: [{ id: 'dmg_amplify', turns: 2, chance: 0.6 }], grant: [], ranged: true, summary: '六脈神劍隔空傷敵，並加深傷害。' },
  'sk-26': { inflict: [{ id: 'seal', turns: 2, chance: 0.75 }], grant: [], ranged: true, summary: '一陽指封穴，敵人暫時無法施展武學。' },
  'sk-27': { inflict: [], grant: [{ id: 'immune_dot', turns: 3 }, { id: 'immune_control', turns: 2 }, { id: 'regen', turns: 3 }], summary: '九陽神功免疫毒血與控制，並持續回血。' },
  'sk-28': { inflict: [{ id: 'disperse_qi', turns: 2, chance: 0.85 }], grant: [], lifesteal: 0.32, ranged: true, summary: '北冥神功散功並吸血。' },
  'sk-29': { inflict: [], grant: [{ id: 'qi_boost', turns: 3 }], summary: '紫霞神功提升聚氣。' },
  'sk-30': { inflict: [], grant: [{ id: 'immune_dot', turns: 3 }, { id: 'immune_control', turns: 2 }, { id: 'regen', turns: 2 }], summary: '易筋經免疫毒血與控制，並回血。' },
  'sk-31': { inflict: [{ id: 'disperse_qi', turns: 2, chance: 0.8 }], grant: [], lifesteal: 0.28, ranged: true, summary: '吸星大法散功並吸血。' },
  'sk-32': { inflict: [], grant: [{ id: 'qi_boost', turns: 2 }], dodgeBonus: 0.22, summary: '凌波微步提升聚氣，大幅提高閃避。' },
  'sk-33': { inflict: [{ id: 'frost', turns: 2, chance: 0.7 }], grant: [{ id: 'qi_boost', turns: 2 }], dodgeBonus: 0.16, summary: '踏雪無痕霜寒減速，並提升聚氣與閃避。' },
  'sk-34': { inflict: [], grant: [{ id: 'qi_boost', turns: 2 }], dodgeBonus: 0.14, summary: '神行百變提升聚氣與閃避。' },
  'sk-35': { inflict: [], grant: [{ id: 'immune_control', turns: 2 }, { id: 'dmg_reduce', turns: 2 }], counterBonus: 0.28, summary: '乾坤大挪移免疫控制、減免傷害，並提高反擊。' },
  'sk-36': { inflict: [], grant: [{ id: 'dmg_reduce', turns: 3 }, { id: 'immune_combo', turns: 3 }], summary: '鐵布衫傷害減免，並免疫連擊。' },
  'sk-37': { inflict: [], grant: [{ id: 'regen', turns: 3 }, { id: 'immune_dot', turns: 2 }], summary: '洗髓經回血，並免疫毒血。' },
  'sk-38': { inflict: [{ id: 'seal', turns: 2, chance: 0.7 }, { id: 'bleed', turns: 2, chance: 0.4 }], grant: [], summary: '葵花點穴封穴，並可造成流血。' },
  'sk-39': { inflict: [{ id: 'weaken', turns: 2, chance: 0.7 }, { id: 'disperse_qi', turns: 2, chance: 0.45 }], grant: [], ranged: true, summary: '獅吼功震散內息，造成虛弱與散功。' },
  'sk-40': { inflict: [{ id: 'frost', turns: 3, chance: 0.9 }], grant: [], ranged: true, summary: '寒冰真氣霜寒，降低敵人聚氣。' },
};

export function skillProfile(skill: Pick<OwnedSkill, 'id' | 'kind' | 'name'> & { desc?: string }): SkillCombatProfile {
  if (SKILL_PROFILES[skill.id]) return SKILL_PROFILES[skill.id];
  const text = `${skill.name} ${skill.desc ?? ''}`;
  const names = parseSkillStatuses(text);
  const inflict: SkillCombatProfile['inflict'] = [];
  const grant: SkillCombatProfile['grant'] = [];
  for (const name of names) {
    const meta = resolveStatus(name);
    if (!meta) continue;
    if (meta.kind === 'debuff') inflict.push({ id: meta.id, turns: 2, chance: 0.42 });
    else grant.push({ id: meta.id, turns: 2 });
  }
  const fallback = KIND_FALLBACK[skill.kind] ?? KIND_FALLBACK.fist;
  return {
    inflict: inflict.length ? inflict.slice(0, 2) : fallback.inflict,
    grant: grant.length ? grant.slice(0, 2) : fallback.grant,
    combo: /連擊|三連|必連/.test(text) || fallback.combo,
    lifesteal: /吸血|嗜血/.test(text) ? 0.22 : fallback.lifesteal,
    dodgeBonus: /輕功|閃避/.test(text) ? 0.12 : fallback.dodgeBonus,
    ranged: /劍氣|隔空|針|六脈/.test(text) || fallback.ranged,
    summary: names.length ? `可引發${names.slice(0, 3).join('、')}。` : fallback.summary,
  };
}

export function skillEffectSummary(skill: Pick<OwnedSkill, 'id' | 'kind' | 'name'>): string {
  return skillProfile(skill).summary;
}

export function hasStatus(list: ActiveStatus[], id: StatusId): boolean {
  return list.some((item) => item.id === id && item.turns > 0);
}

export function immunityFor(debuff: DebuffId): BuffId | null {
  if (debuff === 'poison' || debuff === 'bleed') return 'immune_dot';
  if (debuff === 'seal' || debuff === 'frost') return 'immune_control';
  return null;
}

export function upsertStatus(list: ActiveStatus[], id: StatusId, turns: number): ActiveStatus[] {
  const next = list.map((item) => ({ ...item }));
  const found = next.find((item) => item.id === id);
  if (found) found.turns = Math.max(found.turns, turns);
  else next.push({ id, turns });
  return next;
}

export function tickStatuses(list: ActiveStatus[]): ActiveStatus[] {
  return list
    .map((item) => ({ ...item, turns: item.turns - 1 }))
    .filter((item) => item.turns > 0);
}

const PURPLE_STATUS = new Set<StatusId>(['poison', 'disperse_qi', 'frost']);
const GOLD_STATUS = new Set<StatusId>(['qi_boost', 'immune_control', 'dmg_reduce']);

export function statusColumnHtml(list: ActiveStatus[], side: 'left' | 'right'): string {
  return `<div class="status-col ${side}" data-status-col="${side}">${list.map((item) => {
    const meta = STATUS_META[item.id] ?? resolveStatus(item.id);
    if (!meta) return '';
    const hue = PURPLE_STATUS.has(item.id) ? 'purple' : GOLD_STATUS.has(item.id) ? 'gold' : meta.kind === 'buff' ? 'gold' : 'purple';
    return `<button type="button" class="status-orb ${meta.kind} ${hue}" data-status-pill="${item.id}" data-status-side="${side}" title="${meta.name}：${meta.desc}" style="--status:${meta.color}">
      <b>${meta.short}</b><em>${item.turns}</em>
    </button>`;
  }).join('')}</div>`;
}

export function statusPillsHtml(list: ActiveStatus[], side: 'left' | 'right'): string {
  if (!list.length) return `<div class="status-pills ${side}" data-status-side="${side}"></div>`;
  return `<div class="status-pills ${side}" data-status-side="${side}">${list.map((item) => {
    const meta = STATUS_META[item.id] ?? resolveStatus(item.id);
    if (!meta) return '';
    return `<button type="button" class="status-pill ${meta.kind}" data-status-pill="${item.id}" data-status-side="${side}" title="${meta.name}：${meta.desc}" style="--status:${meta.color}">
      <i>${meta.icon}</i><b>${meta.short}</b><em>${item.turns}</em>
    </button>`;
  }).join('')}</div>`;
}

export function fighterGender(appearance: AppearanceId): 'male' | 'female' {
  return appearance === 'heroine' || appearance === 'wudu_maiden' || appearance === 'gumu_fairy' ? 'female' : 'male';
}

export const FEMALE_VOICE_FILES = new Set(['sk_16.mp3', 'sk_23.mp3', 'sk_24.mp3', 'sk_40.mp3', 'cry_dodge.mp3']);
