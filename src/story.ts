import manifest from './data/portrait-manifest.json';
import story from './data/story-chapters.json';
import type { AppearanceId, AuraStyleId, HueId } from './types';

export interface PortraitEntry {
  id: string;
  file: string;
  label: string;
  gender: string;
  sectHint: string;
  chapterHint: string;
  storyName: string;
  storyTitle: string;
}

export interface StoryOpponent {
  portraitId: string;
  name: string;
  title: string;
  sect: string;
  gender: string;
  role: string;
  style: string;
  preBattle: string;
  postBattle: string;
}

export interface StoryChapter {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  region: string;
  background: string;
  difficultyTier: string;
  intro: string;
  opponents: StoryOpponent[];
}

export const PORTRAIT_MANIFEST = manifest.portraits as PortraitEntry[];
export const STORY_CHAPTERS = story.chapters as StoryChapter[];

export const PORTRAIT_CHOICES = PORTRAIT_MANIFEST.map((entry) => ({
  id: entry.id,
  src: `./assets/portraits/${entry.id}.jpg`,
  label: entry.label,
  storyName: entry.storyName,
}));

export const APPEARANCE_ORDER: AppearanceId[] = [
  'sword', 'blade', 'monk', 'heroine', 'daoist', 'beggar',
  'tang_assassin', 'xiaoyao_scholar', 'blood_monk', 'jinyiwei',
  'wudu_maiden', 'gumu_fairy', 'sect_grandmaster', 'beggar_elder',
  'iron_palm', 'shadow_killer', 'kunlun_hooks', 'arhat_monk',
];

const PREFERRED_LOOK: Record<string, AppearanceId> = {
  p20: 'beggar',
  p27: 'iron_palm',
  p44: 'heroine',
  p35: 'blade',
  p12: 'sword',
  p26: 'wudu_maiden',
  p13: 'sect_grandmaster',
  p19: 'beggar_elder',
  p41: 'kunlun_hooks',
  p45: 'iron_palm',
  p48: 'xiaoyao_scholar',
  p11: 'gumu_fairy',
  p07: 'sword',
  p38: 'heroine',
  p23: 'jinyiwei',
  p40: 'shadow_killer',
  p14: 'monk',
  p29: 'arhat_monk',
  p47: 'monk',
  p25: 'gumu_fairy',
  p42: 'blood_monk',
  p09: 'iron_palm',
  p03: 'arhat_monk',
  p37: 'sect_grandmaster',
  p15: 'daoist',
  p24: 'xiaoyao_scholar',
  p06: 'gumu_fairy',
  p16: 'heroine',
  p08: 'sword',
  p28: 'blade',
  p05: 'daoist',
  p31: 'wudu_maiden',
  p17: 'tang_assassin',
  p18: 'shadow_killer',
  p10: 'tang_assassin',
  p04: 'wudu_maiden',
  p36: 'kunlun_hooks',
  p30: 'heroine',
  p39: 'blade',
  p46: 'beggar_elder',
  p43: 'blood_monk',
  p21: 'blade',
  p22: 'heroine',
  p49: 'kunlun_hooks',
  p02: 'blade',
  p01: 'sword',
  p32: 'beggar_elder',
  p34: 'wudu_maiden',
  p50: 'sect_grandmaster',
  p33: 'blood_monk',
};

export function appearanceForOpponent(opponent: Pick<StoryOpponent, 'sect' | 'style' | 'title' | 'name' | 'portraitId'>): AppearanceId {
  if (opponent.portraitId && PREFERRED_LOOK[opponent.portraitId]) return PREFERRED_LOOK[opponent.portraitId];
  const text = `${opponent.sect} ${opponent.style} ${opponent.title} ${opponent.name}`;
  if (/少林|武僧|羅漢|高僧|密宗/.test(text)) return 'monk';
  if (/丐幫|乞兒|狂丐/.test(text)) return 'beggar';
  if (/唐門|暗器/.test(text)) return 'tang_assassin';
  if (/五毒|苗疆|蠱|毒/.test(text)) return 'wudu_maiden';
  if (/刺客|影堂|玄冥/.test(text)) return 'shadow_killer';
  if (/錦衣衛|朝廷|將軍/.test(text)) return 'jinyiwei';
  if (/武當|道長|道童|女冠|太極/.test(text)) return 'daoist';
  if (/古墓|仙子|笛|琴/.test(text)) return 'gumu_fairy';
  if (/逍遙|書生|公子|雅士/.test(text)) return 'xiaoyao_scholar';
  if (/血刀|西域|刀/.test(text)) return 'blade';
  if (/女俠|千金|舞姬/.test(text)) return 'heroine';
  if (/鐵匠|鐵掌|銅人/.test(text)) return 'iron_palm';
  return 'sword';
}

export function diversifyAppearance(preferred: AppearanceId, recent: AppearanceId[]): AppearanceId {
  if (!recent.includes(preferred)) return preferred;
  return APPEARANCE_ORDER.find((id) => !recent.includes(id)) ?? preferred;
}

const HUE_SHIFTS = [0, 14, -12, 20, -18, 8, -8, 24, -22, 11];
const SEPIA_TONES = [0.08, 0.16, 0.12, 0.2, 0.1];
const SCALE_TONES = [0.94, 1.02, 0.97, 1.06, 1];

export function visualForStage(index: number): { filter: string; scale: number } {
  const hue = HUE_SHIFTS[index % HUE_SHIFTS.length];
  const sepia = SEPIA_TONES[index % SEPIA_TONES.length];
  const sat = 0.86 + (index % 4) * 0.04;
  return {
    filter: `sepia(${sepia}) saturate(${sat}) hue-rotate(${hue}deg) brightness(0.98)`,
    scale: SCALE_TONES[index % SCALE_TONES.length],
  };
}

export function paletteForChapter(index: number): { hue: HueId; auraStyle: AuraStyleId; tint: string } {
  const table: Array<{ hue: HueId; auraStyle: AuraStyleId; tint: string }> = [
    { hue: 'azure', auraStyle: 'jianqi', tint: 'rgba(40,70,90,0.28)' },
    { hue: 'gold', auraStyle: 'maple', tint: 'rgba(120,70,20,0.22)' },
    { hue: 'origin', auraStyle: 'lotus', tint: 'rgba(90,60,20,0.24)' },
    { hue: 'jade', auraStyle: 'taiji', tint: 'rgba(30,80,60,0.22)' },
    { hue: 'violet', auraStyle: 'violet', tint: 'rgba(20,50,30,0.32)' },
    { hue: 'flame', auraStyle: 'frost', tint: 'rgba(90,20,20,0.26)' },
  ];
  return table[Math.max(0, Math.min(5, index - 1))];
}

export function chapterBackground(file: string): string {
  return `./assets/${file}`;
}

export function migrateAppearance(value: string | undefined): AppearanceId {
  if (value === 'poison') return 'heroine';
  if (value === 'flute') return 'beggar';
  if (value && (APPEARANCE_ORDER as string[]).includes(value)) return value as AppearanceId;
  return 'sword';
}
