import type { AppearanceId, Fighter, GearItem, GearSlot, OwnedSkill, Rarity, SkillDef, SkillKind, Stats } from './types';
import { STORY_CHAPTERS, appearanceForOpponent, chapterBackground, paletteForChapter } from './story';
import skillManifest from './data/skill-manifest.json';

export const APPEARANCE_ORDER: AppearanceId[] = ['sword', 'blade', 'monk', 'poison', 'daoist', 'flute'];

export const APPEARANCES: Record<AppearanceId, {
  label: string;
  portrait: string;
  sprite: string;
  facesRight: boolean;
  aura: string;
  slash: string;
}> = {
  sword: {
    label: '華山劍俠',
    portrait: './assets/hero_player_sword.jpg',
    sprite: './assets/fighters_v6/fighter_sword.png',
    facesRight: true,
    aura: '#7dd3fc',
    slash: '#93c5fd',
  },
  blade: {
    label: '血刀狂客',
    portrait: './assets/hero_rival_blade.jpg',
    sprite: './assets/fighters_v6/fighter_blade.png',
    facesRight: true,
    aura: '#f87171',
    slash: '#fb7185',
  },
  monk: {
    label: '少林武僧',
    portrait: './assets/master_monk.jpg',
    sprite: './assets/fighters_v6/fighter_monk.png',
    facesRight: true,
    aura: '#fbbf24',
    slash: '#fde68a',
  },
  poison: {
    label: '江湖女俠',
    portrait: './assets/master_flute_heroine.jpg',
    sprite: './assets/fighters_v6/fighter_heroine.png',
    facesRight: true,
    aura: '#fb7185',
    slash: '#fda4af',
  },
  daoist: {
    label: '武當宗師',
    portrait: './assets/master_daoist_elder.jpg',
    sprite: './assets/fighters_v6/fighter_daoist.png',
    facesRight: true,
    aura: '#86efac',
    slash: '#6ee7b7',
  },
  flute: {
    label: '丐幫弟子',
    portrait: './assets/master_poison_lady.jpg',
    sprite: './assets/fighters_v6/fighter_beggar.png',
    facesRight: true,
    aura: '#fbbf24',
    slash: '#fde68a',
  },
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

export const RARITY_META: Record<Rarity, { label: string; color: string }> = {
  white: { label: '白·凡品', color: '#f5f5f4' },
  green: { label: '綠·精妙', color: '#4ade80' },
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

export const SKILL_CATALOG: SkillDef[] = skillManifest.icons.map((icon, index) => ({
  id: `sk-${String(index + 1).padStart(2, '0')}`,
  name: icon.label,
  kind: icon.category as SkillKind,
  rarity: SKILL_RARITY[index] ?? 'white',
  power: 14 + index,
  desc: `${icon.label}，傳統水墨武學。`,
  icon: `./assets/skills/${icon.file}`,
}));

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
const FILTERS = ['none', 'none', 'none', 'none', 'none', 'none', 'none', 'none'];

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
  return SKILL_CATALOG.map((skill, i) => cloneSkill(skill, levels[i] ?? 80));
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
  STORY_CHAPTERS.forEach((chapter) => {
    const palette = paletteForChapter(chapter.index);
    chapter.opponents.forEach((opponent, masterIndex) => {
      const appearance = appearanceForOpponent(opponent);
      const roleBoost = opponent.role === 'finalBoss' ? 520 : opponent.role === 'boss' ? 360 : opponent.role === 'elite' ? 180 : 0;
      const power = 820 + chapter.index * 70 + masterIndex * 18 + roleBoost;
      const look = APPEARANCES[appearance];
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
        filter: FILTERS[masterIndex % FILTERS.length],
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
  const atk = items.reduce((sum, item) => sum + item.atk + item.level * 2, 0);
  const def = items.reduce((sum, item) => sum + item.def + item.level, 0);
  const hp = items.reduce((sum, item) => sum + item.hp + item.level * 8, 0);
  const mp = items.reduce((sum, item) => sum + item.mp + item.level * 3, 0);
  return { atk, def, hp, mp, power: atk * 4 + def * 3 + Math.round(hp / 8) };
}

export function starterGear(seed: string): import('./types').GearItem {
  return { id: `gear-${seed}`, slot: 'weapon', name: '青鋒劍', level: 1, atk: 12, def: 0, hp: 20, mp: 0 };
}

export function playerFighter(state: { playerName: string; playerTitle?: string; playerSect: string; appearance: AppearanceId; portrait?: string; hue?: Fighter['hue']; auraStyle?: Fighter['auraStyle']; build: OwnedSkill[]; atkBonus?: number; powerBonus?: number; skillPowerBonus?: number; gear?: Partial<Record<import('./types').GearSlot, import('./types').GearItem>> }): Fighter {
  const look = APPEARANCES[state.appearance];
  const skillBonus = 1 + (state.skillPowerBonus ?? 0);
  const gear = gearBonus(state.gear);
  const power = 980 + (state.powerBonus ?? 0) + gear.power + state.build.reduce((sum, s) => sum + Math.round((s.power + Math.round(s.level / 8)) * skillBonus), 0);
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
    stats: { ...base, atk: base.atk + (state.atkBonus ?? 0) + gear.atk, def: base.def + gear.def, hp: base.hp + gear.hp, mp: base.mp + gear.mp },
    build: state.build,
    friendship: 0,
    highTier: true,
    aura: look.aura,
    slash: look.slash,
    filter: 'none',
  };
}

export function spriteCountByAppearance(masters: Fighter[]): Record<AppearanceId, number> {
  const counts = { sword: 0, blade: 0, monk: 0, poison: 0, daoist: 0, flute: 0 };
  masters.forEach((m) => {
    counts[m.appearance] += 1;
  });
  return counts;
}

export const TOWN_LINES = [
  '誰來演武台試試我的破甲刀？',
  '今晚華山我押 50 倍冷門！',
  '藏經武館新到一批劍譜。',
  '醉仙客棧的花雕，暖胃也暖膽。',
  '華山石碑又刻上新名字了。',
];
