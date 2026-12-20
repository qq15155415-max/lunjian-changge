import { createMasters, defaultBuild, defaultLibrary } from './data';
import type { AppearanceId, GameState, OwnedSkill } from './types';

const KEY = 'lunjian-changge-v3';

export function createInitialState(): GameState {
  const library = defaultLibrary();
  return {
    created: false,
    playerName: '沈長歌',
    playerTitle: '論劍新秀',
    playerSect: '華山派',
    appearance: 'sword',
    portrait: './assets/portraits/p01.jpg',
    hue: 'origin',
    auraStyle: 'jianqi',
    frame: 'bronze',
    campaignChapter: 1,
    campaignCleared: [],
    silver: 1280,
    fame: 36,
    wine: 3,
    library,
    build: defaultBuild(library),
    friendship: {},
    feed: [
      { id: 'f1', author: '茶博士', text: '華山論劍將啟，諸位俠士可先至演武台熱身。' },
      { id: 'f2', author: '岳清寒', text: '誰來演武台試試我的破甲刀？' },
    ],
    lastCombat: null,
    pendingBet: null,
    screen: 'town',
  };
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...createInitialState(), screen: 'studio' };
    const parsed = JSON.parse(raw) as GameState;
    const fresh = createInitialState();
    return {
      ...fresh,
      ...parsed,
      library: parsed.library?.length ? parsed.library : fresh.library,
      build: parsed.build?.length === 9 ? parsed.build : fresh.build,
      campaignCleared: parsed.campaignCleared ?? [],
      screen: parsed.created ? 'town' : 'studio',
      lastCombat: parsed.lastCombat ?? null,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: GameState): void {
  const persist = { ...state, screen: state.created ? ('town' as const) : ('studio' as const) };
  localStorage.setItem(KEY, JSON.stringify(persist));
}

export function setAppearance(state: GameState, appearance: AppearanceId): GameState {
  return { ...state, appearance };
}

export function replaceBuildSlot(state: GameState, index: number, skill: OwnedSkill): GameState {
  const build = state.build.map((item, i) => (i === index ? { ...skill } : item));
  return { ...state, build };
}

export const MASTERS = createMasters();
