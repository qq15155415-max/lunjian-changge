import { describe, expect, it } from 'vitest';
import {
  APPEARANCES,
  SKILL_CATALOG,
  appearanceForMaster,
  createMasters,
  defaultBuild,
  defaultLibrary,
  isAnimatedSkill,
  shouldFlipSprite,
  uniqueIconBuild,
  spriteCountByAppearance,
} from '../src/data';
import { oddsFor, simulateCombat } from '../src/combat';
import { createInitialState } from '../src/state';
import { CHAPTERS } from '../src/data';
import { PORTRAIT_CHOICES, STORY_CHAPTERS } from '../src/story';

describe('論劍長歌 core rules', () => {
  it('creates 50 story masters with unique p01-p50 portraits', () => {
    const masters = createMasters();
    expect(masters).toHaveLength(50);
    expect(new Set(masters.map((m) => m.portrait)).size).toBe(50);
    expect(masters.map((m) => m.portraitId).sort()).toEqual(
      Array.from({ length: 50 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`),
    );
    expect(spriteCountByAppearance(masters).monk).toBeGreaterThan(0);
    expect(appearanceForMaster(0, 0)).toBe('sword');
    expect(appearanceForMaster(2, 0)).toBe('monk');
  });

  it('maps all 40 martial arts to unique ink icons and flags Lv.150 animation', () => {
    expect(SKILL_CATALOG).toHaveLength(40);
    expect(new Set(SKILL_CATALOG.map((skill) => skill.icon)).size).toBe(40);
    expect(SKILL_CATALOG.every((skill) => skill.icon.startsWith('./assets/skills/skill_'))).toBe(true);
    expect(isAnimatedSkill({ level: 150, rarity: 'gold' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'mythic' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'gold' })).toBe(false);
  });

  it('faces left fighters right and right fighters left', () => {
    expect(shouldFlipSprite('sword', 'left')).toBe(false);
    expect(shouldFlipSprite('sword', 'right')).toBe(true);
    expect(shouldFlipSprite('blade', 'left')).toBe(false);
    expect(shouldFlipSprite('blade', 'right')).toBe(true);
    expect(APPEARANCES.monk.facesRight).toBe(true);
    expect(APPEARANCES.sword.sprite).toContain('fighters_v6/fighter_sword.png');
    expect(APPEARANCES.poison.sprite).toContain('fighters_v6/fighter_heroine.png');
    expect(APPEARANCES.flute.sprite).toContain('fighters_v6/fighter_beggar.png');
  });

  it('starts with a mixed-tier nine-slot build including gold and red skills', () => {
    const state = createInitialState();
    expect(state.ingots).toBe(120);
    expect(state.duelPoints).toBe(80);
    expect(state.realmExp).toBe(40);
    expect(state.build).toHaveLength(9);
    expect(state.build.some((s) => s.rarity === 'gold' || s.rarity === 'red')).toBe(true);
    expect(state.build.some((s) => s.level >= 150 || s.rarity === 'mythic')).toBe(true);
    expect(defaultBuild(defaultLibrary())).toHaveLength(9);
    expect(uniqueIconBuild(state.build)).toBe(true);
    expect(createMasters().every((master) => uniqueIconBuild(master.build))).toBe(true);
  });

  it('simulates combat and caps underdog odds at 50', () => {
    const masters = createMasters();
    const result = simulateCombat(masters[0], masters[16], 'test');
    expect(result.rounds.length).toBeGreaterThan(0);
    expect(result.leftDamage.length).toBe(9);
    const odds = oddsFor({ ...masters[0], power: 400 }, { ...masters[1], power: 1600 });
    expect(odds.oddsLeft).toBe(50);
  });

  it('wires six story chapters, difficulty tiers, and the 50-portrait manifest', () => {
    expect(STORY_CHAPTERS).toHaveLength(6);
    expect(CHAPTERS.map((c) => c.map)).toEqual([
      './assets/arenas/arena_jiangnan.jpg',
      './assets/arenas/arena_huashan.jpg',
      './assets/arenas/arena_shaolin.jpg',
      './assets/arenas/arena_wudang.jpg',
      './assets/arenas/arena_jiangnan.jpg',
      './assets/arenas/arena_huashan.jpg',
    ]);
    expect(CHAPTERS.map((c) => c.difficulty)).toEqual(['簡單', '簡單～精英', '精英', '困難', '噩夢', '噩夢・終章']);
    expect(PORTRAIT_CHOICES).toHaveLength(50);
    expect(PORTRAIT_CHOICES[0].src).toBe('./assets/portraits/p01.jpg');
    expect(PORTRAIT_CHOICES[49].label.length).toBeGreaterThan(0);
  });
});
