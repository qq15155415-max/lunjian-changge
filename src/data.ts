import type { AppearanceId, Fighter, GearItem, GearSlot, MeridianId, OwnedSkill, Rarity, SkillDef, SkillKind, Stats } from './types';
import { APPEARANCE_ORDER, STORY_CHAPTERS, appearanceForOpponent, chapterBackground, diversifyAppearance, paletteForChapter, visualForStage } from './story';
import { meridianBonus, sectBonus } from './systems';
import skillManifest from './data/skill-manifest.json';
import { skillEffectSummary } from './status';
import { isOuterKind, normalizeBuild } from './deck';
import {
  WULIN_DROP_ARTS,
  WULIN_SECT_ARTS,
  WULIN_SELF_CREATED,
  kindFromSectArt,
  kindFromText,
  rarityFromDrop,
  rarityFromTier,
  skillPowerFor,
} from './data/wulinDatabase';

export { APPEARANCE_ORDER };

function look(label: string, file: string, aura: string, slash: string, portrait: string) {
  return {
    label,
    portrait,
    sprite: `./assets/fighters/${file}`,
    facesRight: true,
    aura,
    slash,
  };
}

export const APPEARANCES: Record<AppearanceId, {
  label: string;
  portrait: string;
  sprite: string;
  facesRight: boolean;
  aura: string;
  slash: string;
}> = {
  sword: look('華山劍俠', 'fighter_sword.png', '#d6c7a1', '#efe2c6', './assets/hero_player_sword.jpg'),
  blade: look('血刀狂客', 'fighter_blade.png', '#c47a62', '#e8b4a0', './assets/hero_rival_blade.jpg'),
  monk: look('少林武僧', 'fighter_monk.png', '#d6b885', '#efe2c6', './assets/master_monk.jpg'),
  heroine: look('江湖女俠', 'fighter_heroine.png', '#c9a0a0', '#e8c8c8', './assets/master_flute_heroine.jpg'),
  daoist: look('武當道長', 'fighter_daoist.png', '#b7c4a4', '#dce6cc', './assets/master_daoist_elder.jpg'),
  beggar: look('丐幫弟子', 'fighter_beggar.png', '#c4a46a', '#e6d3a4', './assets/master_poison_lady.jpg'),
  tang_assassin: look('唐門刺客', 'fighter_tang_assassin.png', '#8aa090', '#c5d4c8', './assets/portraits/p17.jpg'),
  xiaoyao_scholar: look('逍遙書生', 'fighter_xiaoyao_scholar.png', '#c9b48a', '#efe2c6', './assets/portraits/p48.jpg'),
  blood_monk: look('血刀僧', 'fighter_blood_monk.png', '#b56a58', '#e0b0a0', './assets/portraits/p42.jpg'),
  jinyiwei: look('錦衣衛', 'fighter_jinyiwei.png', '#c4a46a', '#ead7a8', './assets/portraits/p23.jpg'),
  wudu_maiden: look('五毒聖女', 'fighter_wudu_maiden.png', '#9aaa78', '#d0d8b4', './assets/portraits/p36.jpg'),
  gumu_fairy: look('古墓仙子', 'fighter_gumu_fairy.png', '#d8d0c4', '#f3eee4', './assets/portraits/p06.jpg'),
  sect_grandmaster: look('門派宗師', 'fighter_sect_grandmaster.png', '#c9b48a', '#efe2c6', './assets/portraits/p50.jpg'),
  beggar_elder: look('丐幫長老', 'fighter_beggar_elder.png', '#c4a46a', '#e6d3a4', './assets/portraits/p32.jpg'),
  iron_palm: look('鐵掌門人', 'fighter_iron_palm.png', '#b08968', '#e0c4a8', './assets/portraits/p45.jpg'),
  shadow_killer: look('影堂殺手', 'fighter_shadow_killer.png', '#8a8478', '#c8c0b4', './assets/portraits/p10.jpg'),
  kunlun_hooks: look('崑崙鉤客', 'fighter_kunlun_hooks.png', '#a89878', '#ddd0b4', './assets/portraits/p41.jpg'),
  arhat_monk: look('羅漢武僧', 'fighter_arhat_monk.png', '#d6b885', '#efe2c6', './assets/portraits/p29.jpg'),
};

export const ARENA_BY_CHAPTER: Record<number, string> = {
  1: './assets/arenas/arena_jiangnan.jpg',
  2: './assets/arenas/arena_huashan.jpg',
  3: './assets/arenas/arena_shaolin.jpg',
  4: './assets/arenas/arena_wudang.jpg',
  5: './assets/arenas/arena_jiangnan.jpg',
  6: './assets/arenas/arena_huashan.jpg',
};

export const SHOP_ITEMS = [
  { id: 'scroll', name: '神級武學殘卷', costIngots: 120, costPoints: 0, desc: '將一門神級武學收入武庫。' },
  { id: 'pill', name: '150級突破丹', costIngots: 80, costPoints: 0, desc: '選定武學立即突破至 150 級。' },
  { id: 'manual', name: '自創功法秘錄', costIngots: 0, costPoints: 150, desc: '開啟自創功法並提升武學威力 5%。' },
  { id: 'weapon', name: '玄鐵神兵匣', costIngots: 100, costPoints: 0, desc: '永久 +25 攻擊、+200 戰力。' },
  { id: 'dragon', name: '宗師龍紋金框', costIngots: 0, costPoints: 90, desc: '裝備專屬龍紋金框。' },
] as const;

export const SECTS = [
  { name: '華山派', crest: '華' },
  { name: '血刀門', crest: '刀' },
  { name: '少林派', crest: '少' },
  { name: '幽冥教', crest: '幽' },
  { name: '武當派', crest: '武' },
  { name: '百花宮', crest: '花' },
] as const;

export function sectCrest(sectIndex: number, sectName: string): string {
  return SECTS[sectIndex]?.crest ?? sectName.slice(0, 1);
}

export const RARITY_META: Record<Rarity, { label: string; color: string }> = {
  white: { label: '白·凡品', color: '#f5f5f4' },
  green: { label: '綠·精妙', color: '#4ade80' },
  blue: { label: '藍·精奇', color: '#60a5fa' },
  purple: { label: '紫·上乘', color: '#c084fc' },
  gold: { label: '金·絕學', color: '#facc15' },
  red: { label: '紅·鎮派', color: '#f87171' },
  mythic: { label: '神級 / 自創功法', color: '#f472b6' },
};

export const KIND_BADGE: Record<string, string> = {
  fist: '拳',
  sword: '劍',
  blade: '刀',
  qimen: '奇',
  neigong: '內',
  qinggong: '輕',
  guard: '護',
  ultimate: '絕',
};

const SKILL_RARITY: Rarity[] = [
  'white', 'green', 'green', 'purple', 'purple', 'green', 'purple', 'gold',
  'gold', 'purple', 'green', 'white', 'gold', 'red', 'red', 'purple',
  'gold', 'red', 'gold', 'purple', 'green', 'purple', 'gold', 'red',
  'red', 'gold', 'gold', 'red', 'gold', 'red', 'purple', 'gold',
  'green', 'purple', 'red', 'purple', 'gold', 'mythic', 'red', 'mythic',
];

const LEGACY_SKILL_CATALOG: SkillDef[] = skillManifest.icons.map((icon, index) => ({
  id: `sk-${String(index + 1).padStart(2, '0')}`,
  name: icon.label,
  kind: icon.category as SkillKind,
  rarity: SKILL_RARITY[index] ?? 'white',
  power: 14 + index,
  desc: `${icon.label}，傳統水墨武學。`,
  icon: `./assets/skills/${icon.file}`,
}));

LEGACY_SKILL_CATALOG.forEach((skill) => {
  skill.desc = `${skill.name}。${skillEffectSummary(skill)}`;
});

const ICON_BY_KIND: Record<SkillKind, string[]> = {
  fist: [],
  sword: [],
  blade: [],
  qimen: [],
  neigong: [],
  qinggong: [],
  guard: [],
  ultimate: [],
};
for (const skill of LEGACY_SKILL_CATALOG) {
  ICON_BY_KIND[skill.kind].push(skill.icon);
}

function iconForKind(kind: SkillKind, index: number): string {
  const pool = ICON_BY_KIND[kind].length ? ICON_BY_KIND[kind] : LEGACY_SKILL_CATALOG.map((skill) => skill.icon);
  return pool[index % pool.length] ?? './assets/skills/skill_01.jpg';
}

function describeSectArt(art: (typeof WULIN_SECT_ARTS)[number]): string {
  return [
    `${art.sect}·${art.tier}`,
    art.permanent_stats && art.permanent_stats !== '/' ? `永久：${art.permanent_stats}` : '',
    art.cast_effect && art.cast_effect !== '/' ? `出招：${art.cast_effect}` : '',
    art.combo_effect && art.combo_effect !== '/' ? `組合：${art.combo_effect}` : '',
    art.equipped_effect && art.equipped_effect !== '/' ? `上陣：${art.equipped_effect}` : '',
    art.insight_moves && art.insight_moves !== '/' ? `領悟：${art.insight_moves}` : '',
  ].filter(Boolean).join('。');
}

const WULIN_SKILL_CATALOG: SkillDef[] = [
  ...WULIN_SECT_ARTS.map((art, index) => {
    const kind = kindFromSectArt(art);
    const rarity = rarityFromTier(art.tier);
    return {
      id: `wm-sect-${String(index + 1).padStart(3, '0')}`,
      name: art.name,
      kind,
      rarity,
      power: skillPowerFor(rarity, 1),
      desc: describeSectArt(art),
      icon: iconForKind(kind, index),
    };
  }),
  ...WULIN_DROP_ARTS.map((art, index) => {
    const kind = kindFromText(art.name);
    const rarity = rarityFromDrop(art.rarity);
    return {
      id: `wm-drop-${String(index + 1).padStart(3, '0')}`,
      name: art.name,
      kind,
      rarity,
      power: skillPowerFor(rarity, 1),
      desc: `江湖掉落·${art.rarity}。出處：${art.drop}`,
      icon: iconForKind(kind, index + 17),
    };
  }),
  ...WULIN_SELF_CREATED.map((art, index) => {
    const kind = kindFromText(`${art.category} ${art.name}`);
    return {
      id: `wm-self-${String(index + 1).padStart(2, '0')}`,
      name: art.name,
      kind,
      rarity: 'mythic' as const,
      power: skillPowerFor('mythic', 1),
      desc: `自創武學·${art.rarity}·${art.category}。${art.text.replace(/\s+/g, ' ').slice(0, 180)}`,
      icon: iconForKind(kind, index + 3),
    };
  }),
];

const STARTER_SKILL_DEFS: SkillDef[] = [
  { id: 'st-basic-sword', name: '基礎劍法', kind: 'sword', rarity: 'white', power: 12, desc: '江湖入門劍法，招式平實卻足以開鋒。', icon: './assets/skills/skill_02.jpg' },
  { id: 'st-liuyun-sword', name: '流雲劍法', kind: 'sword', rarity: 'green', power: 16, desc: '劍走流雲，輕靈迅捷的二流劍法。', icon: './assets/skills/skill_15.jpg' },
  { id: 'st-caoshangfei', name: '草上飛', kind: 'qinggong', rarity: 'white', power: 12, desc: '入門輕功，提氣加速並提高閃避。', icon: './assets/skills/skill_06.jpg' },
  { id: 'st-tuna', name: '吐納心法', kind: 'neigong', rarity: 'white', power: 12, desc: '入門內功，運功回內並穩固氣血。', icon: './assets/skills/skill_05.jpg' },
];

STARTER_SKILL_DEFS.forEach((skill) => {
  skill.desc = `${skill.name}。${skillEffectSummary(skill)}`;
});

export const SKILL_CATALOG: SkillDef[] = [...LEGACY_SKILL_CATALOG, ...WULIN_SKILL_CATALOG, ...STARTER_SKILL_DEFS];
export const LEGACY_SKILLS = LEGACY_SKILL_CATALOG;
export const WULIN_SKILLS = WULIN_SKILL_CATALOG;
export const STARTER_SKILLS = STARTER_SKILL_DEFS;



export const SKILL_ICON = Object.fromEntries(SKILL_CATALOG.map((skill) => [skill.id, skill.icon]));

const MASTER_NAMES = [
  ['岳清寒', '風無痕', '林驚鴻', '沈孤鴻', '白鹿原', '江上雪', '謝長歌', '裴照夜'],
  ['赤練生', '刀狂', '聶橫江', '厲無咎', '沙千里', '霍烈', '孟斷水', '斬樓蘭'],
  ['慧空', '渡厄', '法澄', '覺遠', '無名僧', '鐵臂羅漢', '一燈', '守拙'],
  ['夜璃', '阿紫煙', '毒手娘', '冷香', '冥月', '青蛇', '蘇曼', '幽蘭'],
  ['清虛', '張松溪', '俞蓮舟', '宋遠橋', '沖和', '雲深', '抱一', '玄真'],
  ['花想容', '笛飛聲', '絳雪', '蘇小小', '霓裳', '玉笛仙', '紅袖', '晚晴'],
];

const TITLES = ['新銳', '名宿', '護法', '長老', '供奉', '宗師', '隱俠', '論劍客'];

export function appearanceForMaster(sectIndex: number, masterIndex: number): AppearanceId {
  return APPEARANCE_ORDER[(sectIndex + masterIndex) % APPEARANCE_ORDER.length];
}

export function shouldFlipSprite(appearance: AppearanceId, side: 'left' | 'right'): boolean {
  const facesRight = APPEARANCES[appearance].facesRight;
  return side === 'left' ? !facesRight : facesRight;
}

export function skillIcon(skill: Pick<SkillDef, 'icon' | 'kind'>): string {
  return skill.icon || SKILL_CATALOG.find((item) => item.kind === skill.kind)?.icon || './assets/skills/skill_01.jpg';
}

export function uniqueIconBuild(build: OwnedSkill[]): boolean {
  return new Set(build.map((skill) => skill.icon)).size === build.length;
}

export function isAnimatedSkill(skill: Pick<OwnedSkill, 'level' | 'rarity'>): boolean {
  return skill.level >= 150 || skill.rarity === 'mythic';
}

export function cloneSkill(def: SkillDef, level: number, custom = false): OwnedSkill {
  return { ...def, level, custom };
}

export function catalogLibrary(): OwnedSkill[] {
  return SKILL_CATALOG.map((skill, i) => cloneSkill(skill, Math.min(150, 8 + (i % 36))));
}

function findNamed(library: OwnedSkill[], name: string): OwnedSkill {
  const found = library.find((skill) => skill.name === name) ?? SKILL_CATALOG.find((skill) => skill.name === name);
  if (!found) throw new Error(`missing skill ${name}`);
  return { ...found, level: 'level' in found ? (found as OwnedSkill).level : 1 };
}

export const STARTER_LOADOUT_NAMES = ['基礎劍法', '太祖長拳', '流雲劍法', '華山長拳', '草上飛', '吐納心法'] as const;
export const STARTER_LIBRARY_NAMES = [
  ...STARTER_LOADOUT_NAMES,
  '華山劍法',
  '松濤劍法',
  '混元掌',
  '君子劍法',
  '華山身法',
  '華山心法',
] as const;

const STARTER_ICON_BY_NAME: Record<string, string> = {
  基礎劍法: './assets/skills/skill_02.jpg',
  太祖長拳: './assets/skills/skill_01.jpg',
  流雲劍法: './assets/skills/skill_15.jpg',
  華山長拳: './assets/skills/skill_12.jpg',
  草上飛: './assets/skills/skill_06.jpg',
  吐納心法: './assets/skills/skill_05.jpg',
  華山劍法: './assets/skills/skill_14.jpg',
  松濤劍法: './assets/skills/skill_16.jpg',
  混元掌: './assets/skills/skill_10.jpg',
  君子劍法: './assets/skills/skill_17.jpg',
  華山身法: './assets/skills/skill_33.jpg',
  華山心法: './assets/skills/skill_29.jpg',
};

export function defaultLibrary(): OwnedSkill[] {
  const catalog = catalogLibrary();
  return STARTER_LIBRARY_NAMES.map((name) => {
    const found = findNamed(catalog, name);
    const starter = STARTER_LOADOUT_NAMES.includes(name as typeof STARTER_LOADOUT_NAMES[number]);
    return {
      ...found,
      icon: STARTER_ICON_BY_NAME[name] ?? found.icon,
      rarity: name === '華山長拳' || name === '流雲劍法' ? 'green' : found.rarity,
      level: starter ? 1 : Math.min(5, found.rarity === 'green' ? 3 : 2),
    };
  });
}

export function defaultBuild(library: OwnedSkill[]): OwnedSkill[] {
  const named = STARTER_LOADOUT_NAMES.map((name) => findNamed(library, name));
  return normalizeBuild(named.map((skill) => ({ ...skill, level: 1 })), library);
}

export function playerLevelFor(realmExp: number): number {
  return Math.max(1, 1 + Math.floor(Math.max(0, realmExp) / 18));
}

function statsFor(power: number, sectIndex: number): Stats {
  const bias = sectIndex * 2;
  return {
    atk: 24 + Math.round(power / 16) + bias,
    def: 20 + Math.round(power / 18) + (4 - Math.min(4, sectIndex)),
    hp: Math.max(420, Math.min(950, Math.round(power * 3.15))),
    mp: Math.max(180, Math.round(power * 1.35)),
    qi: 48 + sectIndex * 3,
    hit: 76 + (sectIndex % 3) * 2,
    dodge: 14 + ((sectIndex + 2) % 4) * 2,
    crit: 8 + (sectIndex % 5),
    combo: 8 + (sectIndex % 4) * 2,
  };
}

function chapterPower(chapterIndex: number, masterIndex: number, role: string | undefined): number {
  const roleBoost = role === 'finalBoss' ? 90 : role === 'boss' ? 58 : role === 'elite' ? 28 : 0;
  if (chapterIndex <= 1) return 128 + masterIndex * 8 + roleBoost;
  if (chapterIndex === 2) return 168 + masterIndex * 10 + roleBoost;
  if (chapterIndex === 3) return 240 + masterIndex * 14 + roleBoost;
  if (chapterIndex === 4) return 340 + masterIndex * 18 + roleBoost;
  if (chapterIndex === 5) return 460 + masterIndex * 22 + roleBoost;
  return 600 + masterIndex * 26 + roleBoost;
}

function chapterSkillLevel(chapterIndex: number, seed: number): number {
  const base = chapterIndex <= 1 ? 1 : chapterIndex === 2 ? 6 : chapterIndex === 3 ? 18 : chapterIndex === 4 ? 36 : chapterIndex === 5 ? 62 : 88;
  return Math.min(150, base + (seed % 8));
}

function chapterRarityAllowed(chapterIndex: number, rarity: OwnedSkill['rarity']): boolean {
  if (chapterIndex <= 1) return rarity === 'white' || rarity === 'green';
  if (chapterIndex === 2) return rarity === 'white' || rarity === 'green' || rarity === 'blue';
  if (chapterIndex === 3) return rarity === 'green' || rarity === 'blue' || rarity === 'purple';
  if (chapterIndex === 4) return rarity === 'blue' || rarity === 'purple' || rarity === 'gold';
  if (chapterIndex === 5) return rarity === 'purple' || rarity === 'gold' || rarity === 'red';
  return rarity === 'gold' || rarity === 'red' || rarity === 'mythic';
}

function pickKind(library: OwnedSkill[], pred: (skill: OwnedSkill) => boolean, used: Set<string>, cursor: number): { skill: OwnedSkill; cursor: number } {
  let next = cursor;
  for (let step = 0; step < library.length; step += 1) {
    const skill = library[next % library.length];
    next += 1;
    if (!pred(skill) || used.has(skill.icon)) continue;
    used.add(skill.icon);
    return { skill, cursor: next };
  }
  const fallback = library.find((skill) => pred(skill)) ?? library[0];
  used.add(fallback.icon);
  return { skill: fallback, cursor: next };
}

function buildForMaster(seed: number, library: OwnedSkill[], chapterIndex: number): OwnedSkill[] {
  const pool = library.filter((skill) => chapterRarityAllowed(chapterIndex, skill.rarity));
  const source = pool.length >= 6 ? pool : library;
  const used = new Set<string>();
  let cursor = seed % Math.max(1, source.length);
  const picked: OwnedSkill[] = [];
  const level = chapterSkillLevel(chapterIndex, seed);
  for (let i = 0; i < 4; i += 1) {
    const got = pickKind(source, (skill) => isOuterKind(skill.kind), used, cursor);
    cursor = got.cursor;
    picked.push({ ...got.skill, level });
  }
  const qing = pickKind(source, (skill) => skill.kind === 'qinggong', used, cursor);
  cursor = qing.cursor;
  picked.push({ ...qing.skill, level });
  const nei = pickKind(source, (skill) => skill.kind === 'neigong', used, cursor);
  picked.push({ ...nei.skill, level });
  return normalizeBuild(picked, source);
}

export function createMasters(library: OwnedSkill[] = catalogLibrary()): Fighter[] {
  const masters: Fighter[] = [];
  const recent: AppearanceId[] = [];
  STORY_CHAPTERS.forEach((chapter) => {
    const palette = paletteForChapter(chapter.index);
    chapter.opponents.forEach((opponent, masterIndex) => {
      const preferred = appearanceForOpponent(opponent);
      const appearance = diversifyAppearance(preferred, recent.slice(-2));
      recent.push(appearance);
      const power = chapterPower(chapter.index, masterIndex, opponent.role);
      const look = APPEARANCES[appearance];
      const visual = visualForStage(masters.length);
      masters.push({
        id: `m-${chapter.id}-${opponent.portraitId}`,
        name: opponent.name,
        title: opponent.title,
        sect: opponent.sect,
        sectIndex: chapter.index - 1,
        appearance,
        portrait: `./assets/portraits/${opponent.portraitId}.jpg`,
        portraitId: opponent.portraitId,
        hue: 'origin',
        auraStyle: palette.auraStyle,
        chapterId: chapter.index,
        preBattle: opponent.preBattle,
        postBattle: opponent.postBattle,
        power,
        stats: statsFor(power, chapter.index - 1),
        build: buildForMaster(chapter.index * 10 + masterIndex, library, chapter.index),
        friendship: 0,
        highTier: opponent.role !== 'normal',
        aura: look.aura,
        slash: look.slash,
        filter: visual.filter,
        spriteScale: visual.scale,
      });
    });
  });
  return masters;
}

export const HUE_FILTERS: Record<string, string> = {
  origin: 'none',
  ink: 'none',
  azure: 'none',
  flame: 'none',
  frost: 'none',
  violet: 'none',
  gold: 'none',
  jade: 'none',
};

export const CHAPTERS = STORY_CHAPTERS.map((chapter) => {
  const palette = paletteForChapter(chapter.index);
  const start = STORY_CHAPTERS.filter((item) => item.index < chapter.index).reduce((sum, item) => sum + item.opponents.length, 0);
  return {
    id: chapter.index,
    title: chapter.title,
    subtitle: chapter.subtitle,
    region: chapter.region,
    difficulty: chapter.difficultyTier,
    map: ARENA_BY_CHAPTER[chapter.index] ?? chapterBackground(chapter.background),
    tint: palette.tint,
    start,
    count: chapter.opponents.length,
    story: chapter.intro,
  };
});

export const REALMS = [
  { name: '粗通皮毛', need: 0 },
  { name: '初窺門徑', need: 36 },
  { name: '登堂入室', need: 96 },
  { name: '爐火純青', need: 180 },
  { name: '一代宗師', need: 280 },
] as const;

export const GEAR_SLOTS: Array<{ id: import('./types').GearSlot; label: string }> = [
  { id: 'weapon', label: '兵器' },
  { id: 'armor', label: '衣甲' },
  { id: 'belt', label: '腰帶' },
  { id: 'boots', label: '靴' },
  { id: 'necklace', label: '項鍊' },
  { id: 'charm', label: '護符' },
  { id: 'bracer', label: '護手' },
  { id: 'ring', label: '戒指' },
];

export function realmFor(exp: number): { name: string; need: number; next: number; progress: number } {
  let current: { name: string; need: number } = REALMS[0];
  let next: number = REALMS[1].need;
  for (let i = 0; i < REALMS.length; i += 1) {
    if (exp >= REALMS[i].need) {
      current = REALMS[i];
      next = REALMS[i + 1]?.need ?? REALMS[i].need + 80;
    }
  }
  const span = Math.max(1, next - current.need);
  return { name: current.name, need: current.need, next, progress: Math.min(100, Math.round(((exp - current.need) / span) * 100)) };
}

export function gearBonus(gear: Partial<Record<import('./types').GearSlot, import('./types').GearItem>> | undefined): { atk: number; def: number; hp: number; mp: number; power: number } {
  const items = Object.values(gear ?? {}).filter(Boolean) as import('./types').GearItem[];
  const atk = items.reduce((sum, item) => sum + item.atk + item.level * 2 + (item.enhance ?? 0) * 3, 0);
  const def = items.reduce((sum, item) => sum + item.def + item.level + (item.enhance ?? 0) * 2, 0);
  const hp = items.reduce((sum, item) => sum + item.hp + item.level * 8 + (item.enhance ?? 0) * 10, 0);
  const mp = items.reduce((sum, item) => sum + item.mp + item.level * 3 + (item.enhance ?? 0) * 4, 0);
  return { atk, def, hp, mp, power: atk * 4 + def * 3 + Math.round(hp / 8) };
}

export function starterGear(seed: string): import('./types').GearItem {
  return { id: `gear-${seed}`, slot: 'weapon', name: '青鋒劍', level: 1, enhance: 0, atk: 12, def: 0, hp: 20, mp: 0 };
}

export function playerFighter(state: {
  playerName: string;
  playerTitle?: string;
  playerSect: string;
  appearance: AppearanceId;
  portrait?: string;
  hue?: Fighter['hue'];
  auraStyle?: Fighter['auraStyle'];
  build: OwnedSkill[];
  atkBonus?: number;
  powerBonus?: number;
  skillPowerBonus?: number;
  gear?: Partial<Record<import('./types').GearSlot, import('./types').GearItem>>;
  meridians?: Record<MeridianId, number>;
  sectJoined?: boolean;
  formationId?: string;
  formationLevel?: number;
  realmExp?: number;
}): Fighter {
  const look = APPEARANCES[state.appearance];
  const skillBonus = 1 + (state.skillPowerBonus ?? 0);
  const gear = gearBonus(state.gear);
  const meridians = meridianBonus(state.meridians);
  const sect = sectBonus(state.playerSect, state.sectJoined ?? true);
  const level = playerLevelFor(state.realmExp ?? 0);
  const power = 136
    + (level - 1) * 8
    + (state.powerBonus ?? 0)
    + Math.round(gear.power * 0.12)
    + Math.round(meridians.power * 0.16)
    + Math.round(sect.power * 0.08)
    + state.build.reduce((sum, s) => sum + Math.round((s.power * 0.55 + Math.round(s.level / 8)) * skillBonus), 0);
  return {
    id: 'player',
    name: state.playerName,
    title: state.playerTitle || '論劍新秀',
    sect: state.playerSect,
    sectIndex: 0,
    appearance: state.appearance,
    portrait: state.portrait || look.portrait,
    hue: state.hue || 'origin',
    auraStyle: state.auraStyle || 'jianqi',
    power,
    stats: {
      atk: 38 + (level - 1) * 2 + (state.atkBonus ?? 0) + gear.atk + (meridians.atk ?? 0) + (sect.atk ?? 0),
      def: 24 + (level - 1) * 2 + gear.def + (meridians.def ?? 0) + (sect.def ?? 0),
      hp: 650 + (level - 1) * 26 + gear.hp + (meridians.hp ?? 0) + (sect.hp ?? 0),
      mp: 280 + (level - 1) * 12 + gear.mp + (meridians.mp ?? 0) + (sect.mp ?? 0),
      qi: 52 + (meridians.qi ?? 0) + (sect.qi ?? 0),
      hit: 80,
      dodge: 16,
      crit: 10 + (meridians.crit ?? 0) + (sect.crit ?? 0),
      combo: 10,
    },
    build: normalizeBuild(state.build, state.build),
    friendship: 0,
    highTier: level >= 20,
    formationId: state.formationId,
    formationLevel: state.formationLevel,
    aura: look.aura,
    slash: look.slash,
    filter: 'sepia(0.1) saturate(0.9)',
    spriteScale: 1,
  };
}

export function spriteCountByAppearance(masters: Fighter[]): Record<AppearanceId, number> {
  const counts = Object.fromEntries(APPEARANCE_ORDER.map((id) => [id, 0])) as Record<AppearanceId, number>;
  masters.forEach((m) => {
    counts[m.appearance] += 1;
  });
  return counts;
}

export function pickTownHeroes(masters: Fighter[], count = 6): Fighter[] {
  const picked: Fighter[] = [];
  const used = new Set<AppearanceId>();
  for (const master of masters) {
    if (used.has(master.appearance)) continue;
    used.add(master.appearance);
    picked.push(master);
    if (picked.length >= count) break;
  }
  return picked;
}

export const TOWN_LINES = [
  '誰來演武台試試我的破甲刀？',
  '今晚華山我押 50 倍冷門！',
  '藏經武館新到一批劍譜。',
  '醉仙客棧的花雕，暖胃也暖膽。',
  '華山石碑又刻上新名字了。',
];
