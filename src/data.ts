import type { AppearanceId, Fighter, OwnedSkill, Rarity, SkillDef, SkillKind, Stats } from './types';
import { STORY_CHAPTERS, appearanceForOpponent, chapterBackground, paletteForChapter } from './story';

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
    sprite: './assets/fighter_left_stance.png',
    facesRight: true,
    aura: '#7dd3fc',
    slash: '#93c5fd',
  },
  blade: {
    label: '血刀狂客',
    portrait: './assets/hero_rival_blade.jpg',
    sprite: './assets/fighter_right_stance.png',
    facesRight: false,
    aura: '#f87171',
    slash: '#fb7185',
  },
  monk: {
    label: '少林武僧',
    portrait: './assets/master_monk.jpg',
    sprite: './assets/fighter_monk.png',
    facesRight: true,
    aura: '#fbbf24',
    slash: '#fde68a',
  },
  poison: {
    label: '幽冥刺客',
    portrait: './assets/master_poison_lady.jpg',
    sprite: './assets/fighter_poison_lady.png',
    facesRight: true,
    aura: '#c084fc',
    slash: '#a78bfa',
  },
  daoist: {
    label: '武當宗師',
    portrait: './assets/master_daoist_elder.jpg',
    sprite: './assets/fighter_daoist_elder.png',
    facesRight: true,
    aura: '#86efac',
    slash: '#6ee7b7',
  },
  flute: {
    label: '百花笛仙',
    portrait: './assets/master_flute_heroine.jpg',
    sprite: './assets/fighter_flute_heroine.png',
    facesRight: true,
    aura: '#fb7185',
    slash: '#fda4af',
  },
};

export const SECTS = [
  { name: '華山派', crest: '華' },
  { name: '血刀門', crest: '刀' },
  { name: '少林派', crest: '少' },
  { name: '幽冥教', crest: '幽' },
  { name: '武當派', crest: '武' },
  { name: '百花宮', crest: '花' },
] as const;

export const RARITY_META: Record<Rarity, { label: string; color: string }> = {
  white: { label: '白·凡品', color: '#d6d2c8' },
  green: { label: '綠·精妙', color: '#4ade80' },
  purple: { label: '紫·上乘', color: '#c084fc' },
  gold: { label: '金·絕學', color: '#fbbf24' },
  red: { label: '紅·鎮派', color: '#ef4444' },
  mythic: { label: '神級 / 自創功法', color: '#f9a8d4' },
};

export const SKILL_ICON: Record<SkillKind, string> = {
  fist: './assets/skill_fist.jpg',
  sword: './assets/skill_sword.jpg',
  blade: './assets/skill_blade.jpg',
  qimen: './assets/skill_qimen.jpg',
  neigong: './assets/skill_neigong.jpg',
  qinggong: './assets/skill_qinggong.jpg',
  guard: './assets/skill_guard.jpg',
  ultimate: './assets/skill_ultimate.jpg',
};

export const SKILL_CATALOG: SkillDef[] = [
  { id: 'sk-fist-1', name: '開山掌', kind: 'fist', rarity: 'white', power: 18, desc: '剛猛直進的入門掌法。' },
  { id: 'sk-sword-1', name: '清風十三式', kind: 'sword', rarity: 'green', power: 24, desc: '華山輕靈劍路。' },
  { id: 'sk-blade-1', name: '破甲刀', kind: 'blade', rarity: 'green', power: 26, desc: '專破護體的沉刀。' },
  { id: 'sk-qimen-1', name: '含沙射影', kind: 'qimen', rarity: 'purple', power: 28, desc: '奇門暗器，防不勝防。' },
  { id: 'sk-nei-1', name: '混元一氣', kind: 'neigong', rarity: 'purple', power: 22, desc: '內息綿長，後勁十足。' },
  { id: 'sk-qing-1', name: '梯雲縱', kind: 'qinggong', rarity: 'green', power: 20, desc: '身法輕靈，先手搶攻。' },
  { id: 'sk-guard-1', name: '金鐘罩', kind: 'guard', rarity: 'purple', power: 16, desc: '硬功護體，化去重擊。' },
  { id: 'sk-ult-1', name: '獨孤九劍', kind: 'ultimate', rarity: 'gold', power: 40, desc: '無招勝有招的絕學。' },
  { id: 'sk-fist-2', name: '大力金剛掌', kind: 'fist', rarity: 'gold', power: 36, desc: '少林鎮山掌力。' },
  { id: 'sk-sword-2', name: '太乙玄門劍', kind: 'sword', rarity: 'red', power: 44, desc: '武當鎮派劍意。' },
  { id: 'sk-blade-2', name: '血戰八方', kind: 'blade', rarity: 'red', power: 46, desc: '血刀門鎮派刀法。' },
  { id: 'sk-qimen-2', name: '幽冥毒砂', kind: 'qimen', rarity: 'red', power: 42, desc: '毒功與暗器合一。' },
  { id: 'sk-nei-2', name: '紫霞神功', kind: 'neigong', rarity: 'gold', power: 34, desc: '華山內功心法。' },
  { id: 'sk-qing-2', name: '凌波微步', kind: 'qinggong', rarity: 'gold', power: 30, desc: '步法如煙，難測難防。' },
  { id: 'sk-guard-2', name: '金剛不壞', kind: 'guard', rarity: 'red', power: 28, desc: '少林護體神功。' },
  { id: 'sk-ult-2', name: '長歌一劍', kind: 'ultimate', rarity: 'mythic', power: 56, desc: '論劍長歌的神級劍意。' },
  { id: 'sk-fist-3', name: '綿掌', kind: 'fist', rarity: 'white', power: 14, desc: '柔中帶剛。' },
  { id: 'sk-sword-3', name: '玉女素心劍', kind: 'sword', rarity: 'purple', power: 32, desc: '百花宮輕靈劍舞。' },
];

const MASTER_NAMES = [
  ['岳清寒', '風無痕', '林驚鴻', '沈孤鴻', '白鹿原', '江上雪', '謝長歌', '裴照夜'],
  ['赤練生', '刀狂', '聶橫江', '厲無咎', '沙千里', '霍烈', '孟斷水', '斬樓蘭'],
  ['慧空', '渡厄', '法澄', '覺遠', '無名僧', '鐵臂羅漢', '一燈', '守拙'],
  ['夜璃', '阿紫煙', '毒手娘', '冷香', '冥月', '青蛇', '蘇曼', '幽蘭'],
  ['清虛', '張松溪', '俞蓮舟', '宋遠橋', '沖和', '雲深', '抱一', '玄真'],
  ['花想容', '笛飛聲', '絳雪', '蘇小小', '霓裳', '玉笛仙', '紅袖', '晚晴'],
];

const TITLES = ['新銳', '名宿', '護法', '長老', '供奉', '宗師', '隱俠', '論劍客'];
const FILTERS = ['none', 'saturate(1.08)', 'contrast(1.06)', 'hue-rotate(8deg)', 'brightness(1.05)', 'saturate(1.12) hue-rotate(-6deg)', 'contrast(1.1)', 'brightness(0.96) saturate(1.1)'];

export function appearanceForMaster(sectIndex: number, masterIndex: number): AppearanceId {
  return APPEARANCE_ORDER[(sectIndex + masterIndex) % APPEARANCE_ORDER.length];
}

export function shouldFlipSprite(appearance: AppearanceId, side: 'left' | 'right'): boolean {
  const facesRight = APPEARANCES[appearance].facesRight;
  return side === 'left' ? !facesRight : facesRight;
}

export function skillIcon(kind: SkillKind): string {
  return SKILL_ICON[kind];
}

export function isAnimatedSkill(skill: Pick<OwnedSkill, 'level' | 'rarity'>): boolean {
  return skill.level >= 150 || skill.rarity === 'mythic';
}

export function cloneSkill(def: SkillDef, level: number, custom = false): OwnedSkill {
  return { ...def, level, custom };
}

export function defaultLibrary(): OwnedSkill[] {
  const levels = [72, 88, 96, 110, 124, 80, 102, 150, 118, 136, 142, 128, 150, 90, 108, 150, 64, 99];
  return SKILL_CATALOG.map((skill, i) => cloneSkill(skill, levels[i] ?? 80));
}

export function defaultBuild(library: OwnedSkill[]): OwnedSkill[] {
  const ids = ['sk-sword-1', 'sk-qing-1', 'sk-nei-2', 'sk-ult-1', 'sk-guard-1', 'sk-fist-1', 'sk-sword-2', 'sk-ult-2', 'sk-blade-1'];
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
  for (let i = 0; i < 9; i += 1) {
    const skill = library[(seed + i * 3) % library.length];
    picked.push({ ...skill, level: Math.min(160, 70 + ((seed * 7 + i * 11) % 90)) });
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
        hue: palette.hue,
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
  ink: 'hue-rotate(200deg) saturate(0.7) brightness(0.82)',
  azure: 'hue-rotate(165deg) saturate(1.05)',
  flame: 'hue-rotate(-18deg) saturate(1.35)',
  frost: 'saturate(0.35) brightness(1.18)',
  violet: 'hue-rotate(255deg) saturate(1.15)',
  gold: 'sepia(0.45) saturate(1.45) hue-rotate(-8deg)',
  jade: 'hue-rotate(78deg) saturate(1.2)',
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
    map: chapterBackground(chapter.background),
    tint: palette.tint,
    start,
    count: chapter.opponents.length,
    story: chapter.intro,
  };
});

export function playerFighter(state: { playerName: string; playerTitle?: string; playerSect: string; appearance: AppearanceId; portrait?: string; hue?: Fighter['hue']; auraStyle?: Fighter['auraStyle']; build: OwnedSkill[] }): Fighter {
  const look = APPEARANCES[state.appearance];
  const power = 980 + state.build.reduce((sum, s) => sum + s.power + Math.round(s.level / 8), 0);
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
    stats: statsFor(power, 0),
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
