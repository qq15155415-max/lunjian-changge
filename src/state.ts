import { createMasters, defaultBuild, defaultLibrary } from './data';
import { BUILD_SIZE, normalizeBuild } from './deck';
import { emptyMeridians, starterPack, todayKey } from './systems';
import { migrateAppearance } from './story';
import type { AppearanceId, GameState, GearItem, OwnedSkill } from './types';

const KEY = 'lunjian-changge-v16';
const LEGACY_KEYS = ['lunjian-changge-v3', 'lunjian-changge-v15'];

function migrateGear(item: GearItem): GearItem {
  return { ...item, enhance: item.enhance ?? 0 };
}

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
    ingots: 120,
    duelPoints: 80,
    wine: 3,
    inventory: [],
    atkBonus: 0,
    powerBonus: 0,
    skillPowerBonus: 0,
    realmExp: 0,
    gear: {},
    bag: [],
    pack: starterPack(),
    meridians: emptyMeridians(),
    sectContribution: 24,
    sectJoined: true,
    sectQuestDay: todayKey(),
    sectQuestsDone: [],
    idleAt: Date.now() - 45000,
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
    formationId: '絕情漁網陣',
    formationLevel: 2,
  };
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...createInitialState(), screen: 'studio' };
    const parsed = JSON.parse(raw) as GameState;
    const fresh = createInitialState();
    const customs = (parsed.library ?? []).filter((skill) => skill.custom);
    const extras = (parsed.library ?? []).filter((skill) => !fresh.library.some((item) => item.id === skill.id) && !skill.custom);
    const library = [
      ...customs,
      ...fresh.library.map((skill) => {
        const old = parsed.library?.find((item) => item.id === skill.id);
        return old ? { ...skill, level: old.level ?? skill.level } : skill;
      }),
      ...extras,
    ];
    const sourceBuild = parsed.build?.length ? parsed.build : fresh.build;
    const build = normalizeBuild(sourceBuild.map((skill) => {
      const found = library.find((item) => item.id === skill.id) ?? skill;
      return { ...found, level: skill.level ?? found.level };
    }), library);
    const gear = Object.fromEntries(
      Object.entries(parsed.gear ?? {}).map(([slot, item]) => [slot, item ? migrateGear(item) : item]),
    ) as GameState['gear'];
    return {
      ...fresh,
      ...parsed,
      appearance: migrateAppearance(parsed.appearance),
      hue: 'origin',
      library,
      build: build.length === BUILD_SIZE ? build : fresh.build,
      ingots: parsed.ingots ?? fresh.ingots,
      duelPoints: parsed.duelPoints ?? fresh.duelPoints,
      inventory: parsed.inventory ?? [],
      atkBonus: parsed.atkBonus ?? 0,
      powerBonus: parsed.powerBonus ?? 0,
      skillPowerBonus: parsed.skillPowerBonus ?? 0,
      realmExp: parsed.realmExp ?? fresh.realmExp,
      gear,
      bag: (parsed.bag ?? []).map(migrateGear),
      pack: parsed.pack?.length ? parsed.pack : fresh.pack,
      meridians: { ...emptyMeridians(), ...(parsed.meridians ?? {}) },
      sectContribution: parsed.sectContribution ?? fresh.sectContribution,
      sectJoined: parsed.sectJoined ?? true,
      sectQuestDay: parsed.sectQuestDay ?? fresh.sectQuestDay,
      sectQuestsDone: parsed.sectQuestsDone ?? [],
      idleAt: parsed.idleAt ?? Date.now(),
      campaignCleared: parsed.campaignCleared ?? [],
      screen: parsed.created ? 'town' : 'studio',
      lastCombat: parsed.lastCombat ?? null,
      formationId: parsed.formationId || fresh.formationId,
      formationLevel: parsed.formationLevel ?? fresh.formationLevel,
      launch: parsed.launch,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: GameState): void {
  const persist = { ...state, screen: state.created ? ('town' as const) : ('studio' as const) };
  localStorage.setItem(KEY, JSON.stringify(persist));
}

export function resetSave(): void {
  localStorage.removeItem(KEY);
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
}

export const SAVE_KEY = KEY;

export function setAppearance(state: GameState, appearance: AppearanceId): GameState {
  return { ...state, appearance };
}

export function replaceBuildSlot(state: GameState, index: number, skill: OwnedSkill): GameState {
  const build = state.build.map((item, i) => (i === index ? { ...skill } : item));
  return { ...state, build };
}

export const MASTERS = createMasters();
