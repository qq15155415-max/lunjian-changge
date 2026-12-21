import type { AppearanceId, Fighter, GearItem, GearSlot, MeridianId, OwnedSkill, Rarity, SkillDef, SkillKind, Stats } from './types';
import { APPEARANCE_ORDER, STORY_CHAPTERS, appearanceForOpponent, chapterBackground, diversifyAppearance, paletteForChapter, visualForStage } from './story';
import { meridianBonus, sectBonus } from './systems';
import skillManifest from './data/skill-manifest.json';
import { skillEffectSummary } from './status';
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

export const SKILL_CATALOG: SkillDef[] = [...LEGACY_SKILL_CATALOG, ...WULIN_SKILL_CATALOG];
export const LEGACY_SKILLS = LEGACY_SKILL_CATALOG;
export const WULIN_SKILLS = WULIN_SKILL_CATALOG;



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

export function defaultLibrary(): OwnedSkill[] {
  const levels = [72, 88, 96, 110, 124, 80, 102, 150, 118, 136, 142, 64, 150, 128, 140, 99, 132, 144, 120, 108, 90, 116, 134, 150, 126, 112, 138, 148, 150, 130, 104, 122, 86, 98, 136, 110, 128, 150, 142, 150];
  return SKILL_CATALOG.map((skill, i) => cloneSkill(skill, i < levels.length ? levels[i] : Math.min(150, 48 + (i % 90))));
}

export function defaultBuild(library: OwnedSkill[]): OwnedSkill[] {
  const ids = ['sk-13', 'sk-32', 'sk-29', 'sk-23', 'sk-36', 'sk-09', 'sk-14', 'sk-38', 'sk-18'];
  return ids.map((id) => {
    const found = library.find((s) => s.id === id);
    if (!found) throw new Error(`missing skill ${id}`);
    return { ...found };
  });
}

function statsFor(power: number, sectIndex: number): Stats {
  const bias = sectIndex * 3;
  return {
    atk: 80 + Math.round(power / 18) + bias,
    def: 70 + Math.round(power / 22) + (5 - sectIndex),
    hp: 820 + power * 2,
    mp: 360 + Math.round(power / 2),
    qi: 60 + sectIndex * 4,
    hit: 78 + (sectIndex % 3) * 3,
    dodge: 18 + ((sectIndex + 2) % 4) * 3,
    crit: 12 + (sectIndex % 5) * 2,
    combo: 10 + (sectIndex % 4) * 3,
  };
}

function buildForMaster(seed: number, library: OwnedSkill[]): OwnedSkill[] {
  const picked: OwnedSkill[] = [];
  const used = new Set<string>();
  let cursor = seed % library.length;
  while (picked.length < 9 && used.size < library.length) {
    const skill = library[cursor % library.length];
    cursor += 1;
    if (used.has(skill.icon)) continue;
    used.add(skill.icon);
    picked.push({ ...skill, level: Math.min(160, 70 + ((seed * 7 + picked.length * 11) % 90)) });
  }
  return picked;
}

export function createMasters(library: OwnedSkill[] = defaultLibrary()): Fighter[] {
  const masters: Fighter[] = [];
  const recent: AppearanceId[] = [];
  STORY_CHAPTERS.forEach((chapter) => {
    const palette = paletteForChapter(chapter.index);
    chapter.opponents.forEach((opponent, masterIndex) => {
      const preferred = appearanceForOpponent(opponent);
      const appearance = diversifyAppearance(preferred, recent.slice(-2));
      recent.push(appearance);
      const roleBoost = opponent.role === 'finalBoss' ? 520 : opponent.role === 'boss' ? 360 : opponent.role === 'elite' ? 180 : 0;
      const power = 820 + chapter.index * 70 + masterIndex * 18 + roleBoost;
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
        build: buildForMaster(chapter.index * 10 + masterIndex, library),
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
}): Fighter {
  const look = APPEARANCES[state.appearance];
  const skillBonus = 1 + (state.skillPowerBonus ?? 0);
  const gear = gearBonus(state.gear);
  const meridians = meridianBonus(state.meridians);
  const sect = sectBonus(state.playerSect, state.sectJoined ?? true);
  const power = 980
    + (state.powerBonus ?? 0)
    + gear.power
    + meridians.power
    + sect.power
    + state.build.reduce((sum, s) => sum + Math.round((s.power + Math.round(s.level / 8)) * skillBonus), 0);
  const base = statsFor(power, 0);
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
      ...base,
      atk: base.atk + (state.atkBonus ?? 0) + gear.atk + (meridians.atk ?? 0) + (sect.atk ?? 0),
      def: base.def + gear.def + (meridians.def ?? 0) + (sect.def ?? 0),
      hp: base.hp + gear.hp + (meridians.hp ?? 0) + (sect.hp ?? 0),
      mp: base.mp + gear.mp + (meridians.mp ?? 0) + (sect.mp ?? 0),
      qi: base.qi + (meridians.qi ?? 0) + (sect.qi ?? 0),
      crit: base.crit + (meridians.crit ?? 0) + (sect.crit ?? 0),
    },
    build: state.build,
    friendship: 0,
    highTier: true,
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
