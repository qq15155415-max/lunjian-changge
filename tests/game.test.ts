import { describe, expect, it } from 'vitest';
import {
  APPEARANCES,
  SKILL_ICON,
  appearanceForMaster,
  createMasters,
  defaultBuild,
  defaultLibrary,
  isAnimatedSkill,
  shouldFlipSprite,
  spriteCountByAppearance,
} from '../src/data';
import { oddsFor, simulateCombat } from '../src/combat';
import { createInitialState } from '../src/state';

describe('論劍長歌 core rules', () => {
  it('creates 48 masters with all six appearances used evenly', () => {
    const masters = createMasters();
    expect(masters).toHaveLength(48);
    const counts = spriteCountByAppearance(masters);
    expect(Object.values(counts)).toEqual([8, 8, 8, 8, 8, 8]);
    expect(new Set(masters.map((m) => m.portrait)).size).toBe(48);
    expect(appearanceForMaster(0, 0)).toBe('sword');
    expect(appearanceForMaster(2, 0)).toBe('monk');
  });

  it('maps every skill kind to a painted icon and flags Lv.150 animation', () => {
    expect(Object.keys(SKILL_ICON)).toHaveLength(8);
    expect(isAnimatedSkill({ level: 150, rarity: 'gold' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'mythic' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'gold' })).toBe(false);
  });

  it('faces left fighters right and right fighters left', () => {
    expect(shouldFlipSprite('sword', 'left')).toBe(false);
    expect(shouldFlipSprite('sword', 'right')).toBe(true);
    expect(shouldFlipSprite('blade', 'left')).toBe(true);
    expect(shouldFlipSprite('blade', 'right')).toBe(false);
    expect(APPEARANCES.monk.facesRight).toBe(true);
  });

  it('starts with a mixed-tier nine-slot build including gold and red skills', () => {
    const state = createInitialState();
    expect(state.build).toHaveLength(9);
    expect(state.build.some((s) => s.rarity === 'gold' || s.rarity === 'red')).toBe(true);
    expect(state.build.some((s) => s.level >= 150 || s.rarity === 'mythic')).toBe(true);
    expect(defaultBuild(defaultLibrary())).toHaveLength(9);
  });

  it('simulates combat and caps underdog odds at 50', () => {
    const masters = createMasters();
    const result = simulateCombat(masters[0], masters[16], 'test');
    expect(result.rounds.length).toBeGreaterThan(0);
    expect(result.leftDamage.length).toBe(9);
    const odds = oddsFor({ ...masters[0], power: 400 }, { ...masters[1], power: 1600 });
    expect(odds.oddsLeft).toBe(50);
  });
});
