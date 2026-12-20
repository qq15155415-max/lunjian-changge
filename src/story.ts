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

export function appearanceForOpponent(opponent: Pick<StoryOpponent, 'sect' | 'style' | 'title' | 'name'>): AppearanceId {
  const text = `${opponent.sect} ${opponent.style} ${opponent.title} ${opponent.name}`;
  if (/少林|武僧|羅漢|高僧|密宗/.test(text)) return 'monk';
  if (/丐幫|乞兒/.test(text)) return 'blade';
  if (/唐門|毒|刺客|影堂|蠱|奇門/.test(text)) return 'poison';
  if (/武當|道長|道童|女冠|太極/.test(text)) return 'daoist';
  if (/笛|聽雨|琴|簫|千金|女俠|舞姬/.test(text)) return 'flute';
  if (/刀|西域|雙刀|沙狼|鐵匠|鏢|丐幫|乞兒/.test(text)) return 'blade';
  return 'sword';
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
