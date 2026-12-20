import skillManifest from './data/skill-manifest.json';
import { currencyBadge } from './currency';
import type {
  ChestReward,
  GameState,
  GearItem,
  GearSlot,
  MeridianId,
  OwnedSkill,
  PackItem,
  PackKind,
  SectQuestId,
  Stats,
  SkillDef,
  SkillKind,
} from './types';

const SKILL_CATALOG: SkillDef[] = skillManifest.icons.map((icon, index) => ({
  id: `sk-${String(index + 1).padStart(2, '0')}`,
  name: icon.label,
  kind: icon.category as SkillKind,
  rarity: 'gold',
  power: 14 + index,
  desc: `${icon.label}，傳統水墨武學。`,
  icon: `./assets/skills/${icon.file}`,
}));

function cloneSkill(def: SkillDef, level: number): OwnedSkill {
  return { ...def, level };
}

function starterGear(seed: string): GearItem {
  return { id: `gear-${seed}`, slot: 'weapon', name: '青鋒劍', level: 1, enhance: 0, atk: 12, def: 0, hp: 20, mp: 0 };
}

export const MERIDIAN_MAX = 5;

export const MERIDIANS: Array<{
  id: MeridianId;
  name: string;
  hint: string;
  stat: keyof Stats;
  perTier: number;
}> = [
  { id: 'baihui', name: '百會', hint: '頭頂清竅，利於暴擊', stat: 'crit', perTier: 2 },
  { id: 'shanzhong', name: '膻中', hint: '胸中氣海，利於聚氣', stat: 'qi', perTier: 3 },
  { id: 'qihai', name: '氣海', hint: '丹田內力，擴充內息', stat: 'mp', perTier: 28 },
  { id: 'mingmen', name: '命門', hint: '腰後命門，固本防禦', stat: 'def', perTier: 4 },
  { id: 'yongquan', name: '湧泉', hint: '足底湧泉，滋養生命', stat: 'hp', perTier: 48 },
  { id: 'chongmai', name: '衝脈', hint: '衝脈貫脊，增益攻擊', stat: 'atk', perTier: 5 },
  { id: 'renmai', name: '任脈', hint: '任脈主血，再補生命', stat: 'hp', perTier: 36 },
  { id: 'dumai', name: '督脈', hint: '督脈主陽，再補攻擊', stat: 'atk', perTier: 4 },
];

export const CLASSIC_SECTS = [
  { id: 'shaolin', name: '少林', full: '少林派', motto: '禪武合一，慈悲為懷。', specialty: '羅漢拳掌 · 防禦與生命', fighter: './assets/fighters/fighter_monk.png', backdrop: './assets/arenas/arena_shaolin.jpg', skills: ['./assets/skills/skill_12.jpg', './assets/skills/skill_30.jpg'], skillNames: ['羅漢拳', '易筋經'], bonus: { def: 8, hp: 80, atk: 0, mp: 0, qi: 2, crit: 0 } },
  { id: 'wudang', name: '武當', full: '武當派', motto: '以柔克剛，後發先至。', specialty: '太極劍法 · 內力與聚氣', fighter: './assets/fighters/fighter_daoist.png', backdrop: './assets/arenas/arena_wudang.jpg', skills: ['./assets/skills/skill_14.jpg', './assets/skills/skill_17.jpg'], skillNames: ['太極劍法', '兩儀劍法'], bonus: { def: 3, hp: 20, atk: 2, mp: 50, qi: 6, crit: 0 } },
  { id: 'emei', name: '峨眉', full: '峨眉派', motto: '劍心通明，巾幗不讓。', specialty: '峨眉劍法 · 閃避與命中', fighter: './assets/fighters/fighter_heroine.png', backdrop: './assets/arenas/arena_jiangnan.jpg', skills: ['./assets/skills/skill_16.jpg', './assets/skills/skill_02.jpg'], skillNames: ['玉女素心劍', '劍法'], bonus: { def: 2, hp: 30, atk: 4, mp: 20, qi: 2, crit: 1 } },
  { id: 'quanzhen', name: '全真', full: '全真教', motto: '清靜無為，玄門正宗。', specialty: '全真心法 · 內力深厚', fighter: './assets/fighters/fighter_sect_grandmaster.png', backdrop: './assets/arenas/arena_wudang.jpg', skills: ['./assets/skills/skill_27.jpg', './assets/skills/skill_05.jpg'], skillNames: ['九陽神功', '內功'], bonus: { def: 2, hp: 24, atk: 2, mp: 70, qi: 4, crit: 0 } },
  { id: 'beggar', name: '丐幫', full: '丐幫', motto: '俠之大者，護佑蒼生。', specialty: '打狗棒法 · 連擊與閃避', fighter: './assets/fighters/fighter_beggar.png', backdrop: './assets/arenas/arena_jiangnan.jpg', skills: ['./assets/skills/skill_22.jpg', './assets/skills/skill_09.jpg'], skillNames: ['打狗棒法', '降龍十八掌'], bonus: { def: 2, hp: 40, atk: 5, mp: 16, qi: 2, crit: 1 } },
  { id: 'huashan', name: '華山', full: '華山派', motto: '劍氣長歌，寧折不彎。', specialty: '華山劍法 · 攻擊凌厲', fighter: './assets/fighters/fighter_sword.png', backdrop: './assets/arenas/arena_huashan.jpg', skills: ['./assets/skills/skill_13.jpg', './assets/skills/skill_29.jpg'], skillNames: ['獨孤九劍', '紫霞神功'], bonus: { def: 1, hp: 16, atk: 10, mp: 18, qi: 2, crit: 2 } },
  { id: 'tongren', name: '銅人', full: '銅人門', motto: '銅皮鐵骨，不動如山。', specialty: '鐵布衫 · 防禦卓絕', fighter: './assets/fighters/fighter_arhat_monk.png', backdrop: './assets/arenas/arena_shaolin.jpg', skills: ['./assets/skills/skill_36.jpg', './assets/skills/skill_12.jpg'], skillNames: ['鐵布衫', '羅漢拳'], bonus: { def: 12, hp: 60, atk: 2, mp: 10, qi: 1, crit: 0 } },
  { id: 'gumu', name: '古墓', full: '古墓派', motto: '活死人墓，玉女素心。', specialty: '玉女劍法 · 暴擊與身法', fighter: './assets/fighters/fighter_gumu_fairy.png', backdrop: './assets/arenas/arena_jiangnan.jpg', skills: ['./assets/skills/skill_16.jpg', './assets/skills/skill_10.jpg'], skillNames: ['玉女素心劍', '黯然銷魂掌'], bonus: { def: 2, hp: 22, atk: 6, mp: 24, qi: 3, crit: 3 } },
  { id: 'xuedao', name: '血刀', full: '血刀門', motto: '刀出無悔，血染長空。', specialty: '血刀大法 · 攻擊與暴擊', fighter: './assets/fighters/fighter_blood_monk.png', backdrop: './assets/arenas/arena_huashan.jpg', skills: ['./assets/skills/skill_18.jpg', './assets/skills/skill_21.jpg'], skillNames: ['血刀大法', '狂風刀法'], bonus: { def: 0, hp: 18, atk: 9, mp: 12, qi: 2, crit: 3 } },
  { id: 'mingjiao', name: '明教', full: '明教', motto: '焚我殘軀，熊熊聖火。', specialty: '聖火功 · 聚氣與攻擊', fighter: './assets/fighters/fighter_blade.png', backdrop: './assets/arenas/arena_huashan.jpg', skills: ['./assets/skills/skill_35.jpg', './assets/skills/skill_20.jpg'], skillNames: ['乾坤大挪移', '火焰刀'], bonus: { def: 2, hp: 28, atk: 7, mp: 30, qi: 7, crit: 1 } },
  { id: 'dali', name: '大理', full: '大理段氏', motto: '一陽指力，仁者無敵。', specialty: '一陽指 · 命中與內力', fighter: './assets/fighters/fighter_jinyiwei.png', backdrop: './assets/arenas/arena_jiangnan.jpg', skills: ['./assets/skills/skill_26.jpg', './assets/skills/skill_25.jpg'], skillNames: ['一陽指', '六脈神劍'], bonus: { def: 3, hp: 26, atk: 5, mp: 44, qi: 4, crit: 1 } },
  { id: 'xiaoyao', name: '逍遙', full: '逍遙派', motto: '逍遙人間，北冥有魚。', specialty: '凌波微步 · 閃避與聚氣', fighter: './assets/fighters/fighter_xiaoyao_scholar.png', backdrop: './assets/arenas/arena_jiangnan.jpg', skills: ['./assets/skills/skill_28.jpg', './assets/skills/skill_32.jpg'], skillNames: ['北冥神功', '凌波微步'], bonus: { def: 2, hp: 20, atk: 4, mp: 36, qi: 6, crit: 2 } },
] as const;

export const MERIDIAN_POS: Record<string, [number, number]> = {
  baihui: [50, 14],
  shanzhong: [50, 31],
  qihai: [50, 46],
  chongmai: [26, 44],
  renmai: [74, 37],
  mingmen: [50, 57],
  dumai: [74, 57],
  yongquan: [50, 85],
};

export const PACK_ICON: Record<string, string> = {
  chest_copper: './assets/items/chest_bronze.jpg',
  chest_silver: './assets/items/chest_silver.jpg',
  chest_gold: './assets/items/chest_gold.jpg',
  pill_break: './assets/items/breakthrough_pill.jpg',
  scroll: './assets/items/skill_scroll.jpg',
  pill_exp: './assets/items/exp_pill.jpg',
  iron: './assets/items/xuantie.jpg',
  gear: './assets/items/gear_weapon.jpg',
};

export function gearIcon(slot: string): string {
  if (slot === 'weapon') return './assets/items/gear_weapon.jpg';
  if (slot === 'armor') return './assets/items/gear_armor.jpg';
  if (slot === 'belt') return './assets/items/gear_belt.jpg';
  if (slot === 'boots') return './assets/items/gear_boots.jpg';
  return './assets/items/gear_jade.jpg';
}

export const RARITY_RANK: Record<string, number> = {
  mythic: 6,
  red: 5,
  gold: 4,
  purple: 3,
  green: 2,
  white: 1,
};

export const PACK_RARITY: Record<PackKind, string> = {
  chest_copper: 'green',
  chest_silver: 'purple',
  chest_gold: 'gold',
  pill_break: 'red',
  scroll: 'purple',
  pill_exp: 'green',
  iron: 'white',
  gear: 'green',
};

export const PACK_TYPE_RANK: Record<PackKind, number> = {
  chest_gold: 1,
  chest_silver: 1,
  chest_copper: 1,
  pill_break: 2,
  pill_exp: 2,
  scroll: 3,
  iron: 4,
  gear: 5,
};

export const GEAR_SLOT_RANK: Record<string, number> = {
  weapon: 1,
  armor: 2,
  belt: 3,
  boots: 4,
  necklace: 5,
  charm: 6,
  bracer: 7,
  ring: 8,
};

export function gearRarity(item: GearItem): string {
  if (item.rarity) return item.rarity;
  const enhance = item.enhance ?? 0;
  if (enhance >= 8) return 'red';
  if (enhance >= 5) return 'gold';
  if (enhance >= 3) return 'purple';
  if (enhance >= 1) return 'green';
  return 'white';
}

export function gearPower(item: GearItem): number {
  return item.atk * 4 + item.def * 3 + Math.round(item.hp / 8) + (item.enhance ?? 0) * 12 + item.level * 2;
}

const SMELT_BASE: Record<string, { iron: number; silver: number }> = {
  white: { iron: 1, silver: 25 },
  green: { iron: 2, silver: 55 },
  purple: { iron: 3, silver: 95 },
};

export function canSmeltGear(item: GearItem): boolean {
  const rarity = gearRarity(item);
  const enhance = item.enhance ?? 0;
  return (rarity === 'white' || rarity === 'green' || rarity === 'purple') && enhance < 3;
}

export function smeltYield(item: GearItem): { iron: number; silver: number } {
  const base = SMELT_BASE[gearRarity(item)] ?? { iron: 1, silver: 25 };
  const enhance = item.enhance ?? 0;
  const refundSilver = enhance === 1 ? 25 : enhance === 2 ? 75 : 0;
  const refundIron = enhance === 1 || enhance === 2 ? enhance : 0;
  return { iron: base.iron + refundIron, silver: base.silver + refundSilver };
}

export function smeltIdleGear(state: GameState, ids?: string[]): { state: GameState; count: number; iron: number; silver: number } {
  const targets = state.bag.filter((item) => canSmeltGear(item) && (!ids || ids.includes(item.id)));
  if (!targets.length) return { state, count: 0, iron: 0, silver: 0 };
  const iron = targets.reduce((sum, item) => sum + smeltYield(item).iron, 0);
  const silver = targets.reduce((sum, item) => sum + smeltYield(item).silver, 0);
  const removed = new Set(targets.map((item) => item.id));
  let next: GameState = {
    ...state,
    silver: state.silver + silver,
    bag: state.bag.filter((item) => !removed.has(item.id)),
    pack: state.pack.filter((item) => !(item.kind === 'gear' && removed.has(item.id))),
  };
  next = addPackItem(next, 'iron', iron);
  return { state: next, count: targets.length, iron, silver };
}

export function autoSortInventory(state: GameState): GameState {
  const stacked = new Map<PackKind, PackItem>();
  state.pack.forEach((item) => {
    if (item.kind === 'gear' || item.count <= 0) return;
    const current = stacked.get(item.kind);
    if (current) stacked.set(item.kind, { ...current, count: current.count + item.count });
    else stacked.set(item.kind, { ...item, id: `pack-${item.kind}` });
  });
  const pack = [...stacked.values()].sort((a, b) => {
    const rarity = (RARITY_RANK[PACK_RARITY[b.kind]] ?? 0) - (RARITY_RANK[PACK_RARITY[a.kind]] ?? 0);
    if (rarity) return rarity;
    const type = (PACK_TYPE_RANK[a.kind] ?? 9) - (PACK_TYPE_RANK[b.kind] ?? 9);
    if (type) return type;
    return b.count - a.count;
  });
  const bag = [...state.bag].sort((a, b) => {
    const rarity = (RARITY_RANK[gearRarity(b)] ?? 0) - (RARITY_RANK[gearRarity(a)] ?? 0);
    if (rarity) return rarity;
    const enhance = (b.enhance ?? 0) - (a.enhance ?? 0);
    if (enhance) return enhance;
    const power = gearPower(b) - gearPower(a);
    if (power) return power;
    return (GEAR_SLOT_RANK[a.slot] ?? 9) - (GEAR_SLOT_RANK[b.slot] ?? 9);
  });
  return { ...state, pack, bag };
}

export const SECT_QUESTS: Array<{ id: SectQuestId; name: string; desc: string; contribution: number; exp: number; silver: number }> = [
  { id: 'drill', name: '演武切磋', desc: '在門派演武場走一趟拳腳。', contribution: 12, exp: 8, silver: 36 },
  { id: 'patrol', name: '山門巡邏', desc: '巡視山門，驅離滋事宵小。', contribution: 10, exp: 6, silver: 28 },
  { id: 'copy', name: '抄錄經文', desc: '於藏經閣抄錄本門心法。', contribution: 14, exp: 10, silver: 22 },
];

export const SECT_SHOP = [
  { id: 'sect-scroll', name: '門派武學殘卷', cost: 40, desc: '收入一門本門專屬武學。' },
  { id: 'sect-pill', name: '150級突破丹', cost: 60, desc: '可在背包中對選定武學使用。' },
] as const;

export const PACK_META: Record<PackKind, { name: string; desc: string }> = {
  chest_copper: { name: '銅寶箱', desc: '開啟後可得元寶、銀兩或武學殘卷。' },
  chest_silver: { name: '銀寶箱', desc: '開啟後可得更豐厚的元寶與裝備。' },
  chest_gold: { name: '金寶箱', desc: '開啟後可得元寶、突破丹與上乘裝備。' },
  pill_break: { name: '150級突破丹', desc: '選定一門武學立即突破至 150 級。' },
  scroll: { name: '武學殘卷', desc: '研讀後將一門武學收入武庫。' },
  pill_exp: { name: '閱歷丹', desc: '服用後獲得 24 點閱歷。' },
  iron: { name: '玄鐵', desc: '裝備強化所需的珍稀礦材。' },
  gear: { name: '裝備', desc: '可穿戴的江湖兵刃與護具。' },
};

export function emptyMeridians(): Record<MeridianId, number> {
  return {
    baihui: 0,
    shanzhong: 0,
    qihai: 0,
    mingmen: 0,
    yongquan: 0,
    chongmai: 0,
    renmai: 0,
    dumai: 0,
  };
}

export function meridianCost(tier: number): { exp: number; silver: number } {
  const next = tier + 1;
  return { exp: 8 * next, silver: 40 * next };
}

export function meridianBonus(meridians: Record<MeridianId, number> | undefined): Partial<Stats> & { power: number } {
  const bonus: Partial<Stats> & { power: number } = { power: 0 };
  MERIDIANS.forEach((node) => {
    const tier = meridians?.[node.id] ?? 0;
    if (!tier) return;
    const value = node.perTier * tier;
    bonus[node.stat] = (bonus[node.stat] ?? 0) + value;
    bonus.power += node.stat === 'hp' || node.stat === 'mp' ? Math.round(value / 6) : value * 6;
  });
  return bonus;
}

export function upgradeMeridian(state: GameState, id: MeridianId): GameState {
  const tier = state.meridians[id] ?? 0;
  if (tier >= MERIDIAN_MAX) return state;
  const cost = meridianCost(tier);
  if (state.realmExp < cost.exp || state.silver < cost.silver) return state;
  return {
    ...state,
    realmExp: state.realmExp - cost.exp,
    silver: state.silver - cost.silver,
    meridians: { ...state.meridians, [id]: tier + 1 },
  };
}

export function sectByName(name: string) {
  return CLASSIC_SECTS.find((sect) => sect.full === name || sect.name === name) ?? CLASSIC_SECTS[5];
}

export function sectBonus(sectName: string, joined: boolean): Partial<Stats> & { power: number } {
  if (!joined) return { power: 0 };
  const sect = sectByName(sectName);
  return {
    ...sect.bonus,
    power: sect.bonus.atk * 4 + sect.bonus.def * 3 + Math.round(sect.bonus.hp / 8) + sect.bonus.qi * 3,
  };
}

export function todayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function refreshSectDay(state: GameState, now = Date.now()): GameState {
  const day = todayKey(now);
  if (state.sectQuestDay === day) return state;
  return { ...state, sectQuestDay: day, sectQuestsDone: [] };
}

export function joinSect(state: GameState, fullName: string): GameState {
  return { ...state, playerSect: fullName, sectJoined: true };
}

export function completeSectQuest(state: GameState, questId: SectQuestId, now = Date.now()): GameState {
  const fresh = refreshSectDay(state, now);
  if (!fresh.sectJoined) return fresh;
  if (fresh.sectQuestsDone.includes(questId)) return fresh;
  const quest = SECT_QUESTS.find((item) => item.id === questId);
  if (!quest) return fresh;
  return {
    ...fresh,
    sectQuestsDone: [...fresh.sectQuestsDone, questId],
    sectContribution: fresh.sectContribution + quest.contribution,
    realmExp: fresh.realmExp + quest.exp,
    silver: fresh.silver + quest.silver,
  };
}

export function buySectGoods(state: GameState, goodsId: string): GameState {
  const goods = SECT_SHOP.find((item) => item.id === goodsId);
  if (!goods || !state.sectJoined || state.sectContribution < goods.cost) return state;
  const next = { ...state, sectContribution: state.sectContribution - goods.cost };
  if (goodsId === 'sect-pill') return addPackItem(next, 'pill_break', 1);
  const sect = sectByName(state.playerSect);
  const skill = SKILL_CATALOG.find((item) => item.name.includes(sect.specialty.slice(0, 2))) ?? SKILL_CATALOG[12];
  const owned: OwnedSkill = { ...cloneSkill(skill, 80), id: `sect-${sect.id}-${Date.now()}`, name: `${sect.name}·${skill.name}` };
  return {
    ...addPackItem(next, 'scroll', 1),
    library: [owned, ...next.library],
  };
}

export function addPackItem(state: GameState, kind: PackKind, count: number, gear?: GearItem): GameState {
  if (kind === 'gear' && gear) {
    return { ...state, pack: [...state.pack, { id: gear.id, kind, name: gear.name, count: 1, gear }], bag: [...state.bag, gear] };
  }
  const existing = state.pack.find((item) => item.kind === kind && item.kind !== 'gear');
  if (existing) {
    return {
      ...state,
      pack: state.pack.map((item) => (item.id === existing.id ? { ...item, count: item.count + count } : item)),
    };
  }
  const meta = PACK_META[kind];
  const item: PackItem = { id: `pack-${kind}`, kind, name: meta.name, count };
  return { ...state, pack: [...state.pack, item] };
}

export function packCount(state: GameState, kind: PackKind): number {
  return state.pack.filter((item) => item.kind === kind).reduce((sum, item) => sum + item.count, 0);
}

function consumePack(state: GameState, kind: PackKind, count = 1): GameState | null {
  if (packCount(state, kind) < count) return null;
  let left = count;
  const pack = state.pack
    .map((item) => {
      if (item.kind !== kind || left <= 0) return item;
      const used = Math.min(item.count, left);
      left -= used;
      return { ...item, count: item.count - used };
    })
    .filter((item) => item.count > 0);
  return { ...state, pack };
}

export function enhanceCost(enhance: number): { silver: number; iron: number } {
  const next = enhance + 1;
  return { silver: 50 * next, iron: 1 };
}

export function enhanceGear(state: GameState, slot: GearSlot): GameState {
  const item = state.gear[slot];
  if (!item) return state;
  const enhance = item.enhance ?? 0;
  if (enhance >= 10) return state;
  const cost = enhanceCost(enhance);
  if (state.silver < cost.silver || packCount(state, 'iron') < cost.iron) return state;
  const spent = consumePack(state, 'iron', cost.iron);
  if (!spent) return state;
  const nextItem = { ...item, enhance: enhance + 1 };
  return {
    ...spent,
    silver: spent.silver - cost.silver,
    gear: { ...spent.gear, [slot]: nextItem },
  };
}

function rollChest(kind: PackKind, seed: number): { ingots: number; silver: number; extras: PackKind[]; gear?: GearItem; lines: string[] } {
  const rand = (n: number) => ((seed * 9301 + 49297 + n * 233) % 233280) / 233280;
  if (kind === 'chest_gold') {
    const gear = { ...starterGear(`gold-${seed}`), name: '鎏金軟甲', slot: 'armor' as GearSlot, atk: 6, def: 14, hp: 60, mp: 12 };
    return { ingots: 18 + Math.round(rand(1) * 10), silver: 160, extras: ['pill_break', 'iron'], gear, lines: [] };
  }
  if (kind === 'chest_silver') {
    const gear = { ...starterGear(`silver-${seed}`), name: '精鋼護手', slot: 'bracer' as GearSlot, atk: 8, def: 6, hp: 24, mp: 0 };
    return { ingots: 8 + Math.round(rand(2) * 6), silver: 90, extras: ['scroll', 'iron'], gear, lines: [] };
  }
  const extras: PackKind[] = rand(3) > 0.45 ? ['scroll'] : ['iron'];
  return { ingots: 3 + Math.round(rand(4) * 4), silver: 40 + Math.round(rand(5) * 20), extras, lines: [] };
}

export function openChest(state: GameState, kind: PackKind, now = Date.now()): { state: GameState; reward: ChestReward | null } {
  if (kind !== 'chest_copper' && kind !== 'chest_silver' && kind !== 'chest_gold') return { state, reward: null };
  const spent = consumePack(state, kind, 1);
  if (!spent) return { state, reward: null };
  const rolled = rollChest(kind, now % 100000);
  let next: GameState = {
    ...spent,
    ingots: spent.ingots + rolled.ingots,
    silver: spent.silver + rolled.silver,
  };
  rolled.extras.forEach((extra) => {
    next = addPackItem(next, extra, 1);
  });
  if (rolled.gear) next = addPackItem(next, 'gear', 1, rolled.gear);
  const lines = [
    currencyBadge('ingot', `+${rolled.ingots}`),
    currencyBadge('silver', `+${rolled.silver}`),
    ...rolled.extras.map((extra) => PACK_META[extra].name),
    rolled.gear ? `裝備 ${rolled.gear.name}` : '',
  ].filter(Boolean);
  return { state: next, reward: { title: `開啟${PACK_META[kind].name}`, lines } };
}

export function useConsumable(state: GameState, kind: PackKind, skillIndex = 0): GameState {
  if (kind === 'pill_exp') {
    const spent = consumePack(state, kind, 1);
    return spent ? { ...spent, realmExp: spent.realmExp + 24 } : state;
  }
  if (kind === 'scroll') {
    const spent = consumePack(state, kind, 1);
    if (!spent) return state;
    const skill = SKILL_CATALOG.find((item) => !spent.library.some((owned) => owned.id === `scroll-${item.id}`)) ?? SKILL_CATALOG[8];
    return { ...spent, library: [{ ...cloneSkill(skill, 72), id: `scroll-${skill.id}-${Date.now()}`, name: `${skill.name}·殘卷` }, ...spent.library] };
  }
  if (kind === 'pill_break') {
    const spent = consumePack(state, kind, 1);
    if (!spent) return state;
    const target = spent.build[skillIndex] ?? spent.build[0];
    return {
      ...spent,
      build: spent.build.map((skill) => (skill.id === target.id ? { ...skill, level: 150 } : skill)),
      library: spent.library.map((skill) => (skill.id === target.id ? { ...skill, level: 150 } : skill)),
    };
  }
  return state;
}

export const IDLE_CAP_MS = 8 * 60 * 60 * 1000;

export function idleRates(cleared: number): { silverPerSec: number; expPerSec: number; chestEverySec: number } {
  const stage = Math.max(0, cleared);
  return {
    silverPerSec: 0.7 + stage * 0.12,
    expPerSec: 0.08 + stage * 0.025,
    chestEverySec: Math.max(12, 36 - stage),
  };
}

export function pendingIdle(state: GameState, now = Date.now()): { silver: number; exp: number; chests: number; elapsedMs: number } {
  const start = state.idleAt || now;
  const elapsedMs = Math.max(0, Math.min(IDLE_CAP_MS, now - start));
  const rates = idleRates(state.campaignCleared.length);
  const seconds = elapsedMs / 1000;
  return {
    silver: Math.floor(seconds * rates.silverPerSec),
    exp: Math.floor(seconds * rates.expPerSec),
    chests: Math.floor(seconds / rates.chestEverySec),
    elapsedMs,
  };
}

export function claimIdle(state: GameState, now = Date.now()): GameState {
  const pending = pendingIdle(state, now);
  let next: GameState = {
    ...state,
    silver: state.silver + pending.silver,
    realmExp: state.realmExp + pending.exp,
    idleAt: now,
  };
  if (pending.chests > 0) next = addPackItem(next, 'chest_copper', pending.chests);
  return next;
}

export function starterPack(): PackItem[] {
  return [
    { id: 'pack-chest_copper', kind: 'chest_copper', name: '銅寶箱', count: 2 },
    { id: 'pack-chest_silver', kind: 'chest_silver', name: '銀寶箱', count: 1 },
    { id: 'pack-iron', kind: 'iron', name: '玄鐵', count: 4 },
    { id: 'pack-pill_exp', kind: 'pill_exp', name: '閱歷丹', count: 1 },
    { id: 'pack-scroll', kind: 'scroll', name: '武學殘卷', count: 1 },
  ];
}
