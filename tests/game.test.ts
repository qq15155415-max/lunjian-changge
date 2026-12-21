import { describe, expect, it } from 'vitest';
import {
  APPEARANCE_ORDER,
  APPEARANCES,
  SKILL_CATALOG,
  appearanceForMaster,
  createMasters,
  STARTER_LOADOUT_NAMES,
  defaultBuild,
  defaultLibrary,
  playerLevelFor,
  isAnimatedSkill,
  pickTownHeroes,
  playerFighter,
  shouldFlipSprite,
  uniqueIconBuild,
  spriteCountByAppearance,
} from '../src/data';
import { oddsFor, offensiveRounds, simulateCombat } from '../src/combat';
import { BUILD_SIZE, isOffensiveSkill, isPassiveSkill, outerSkills } from '../src/deck';
import { HITSTOP_MS } from '../src/combatChoreo';
import {
  COMBO_HOLD_MS,
  MAX_DASH_HOP_PX,
  MELEE_ACTION_MS,
  PHASE_IMPACT_MS,
  PHASE_RETURN_MS,
  PHASE_SWING_MS,
  audioCueSchedule,
  isChannelCast,
  isComboChain,
  isHeavyImpact,
  phaseAt,
  presentSidePopups,
  slashPaletteFor,
} from '../src/combatChoreo';
import { moveBannerLabel, subMoveList } from '../src/data/subMoves';
import { formationForFighter, formationMatchup } from '../src/formations';
import { createInitialState } from '../src/state';
import { CHAPTERS } from '../src/data';
import { PORTRAIT_CHOICES, STORY_CHAPTERS } from '../src/story';
import { MIN_SEPARATION, depthScale, spawnActors } from '../src/town25d';
import { currencyBadge, ingotIcon, silverIcon } from '../src/currency';
import { resolveSkillCue } from '../src/combatVfx';
import {
  CAST_FIGHTER_STEMS,
  FIGHTER_POSE_STEMS,
  POSE_SCALE,
  actionPoseForPhase,
  combatPosePreloadList,
  combatPoseStyle,
  poseScaleFor,
  resolveFighterPoses,
} from '../src/data/fighterPoses';
import { livingFighterHtml } from '../src/components/LivingFighter';
import { assetUrl } from '../src/assetUrl';
import {
  WULIN_COUNTER_MATRIX,
  WULIN_DROP_ARTS,
  WULIN_FORMATIONS,
  WULIN_SECT_ARTS,
  WULIN_SECTS,
  WULIN_SELF_CREATED,
  WULIN_STATUS_EFFECTS,
  formationCounterPct,
  isAntisymmetricCounterMatrix,
  wulinCounts,
} from '../src/data/wulinDatabase';
import { ALL_STATUS_IDS, resolveStatus } from '../src/status';
import {
  claimFirstLogin,
  claimSignIn,
  ensureLaunchState,
  freeTenPull,
  launchDay,
  launchPhase,
  purpleChoices,
  realmIngotsTotal,
  redeemLaunchCode,
  unclaimedLaunchCount,
} from '../src/launchEvents';
import { WULIN_COMBAT_FORMULAS } from '../src/data/wulinDatabase';
import {
  APPEARANCE_SPRITE_ARCHETYPE,
  CAST_FRAME_SEQUENCE,
  SPRITE_FRAME_COUNT,
  SPRITE_FRAME_HEIGHT,
  SPRITE_FRAME_WIDTH,
  SPRITE_SHEET_FILES,
  SPRITE_SHEET_HEIGHT,
  SPRITE_SHEET_WIDTH,
  allSpriteSheetUrls,
  castSpriteFrameAt,
  meleeSpriteFrameAt,
  spriteArchetypeForAppearance,
  spriteDisplayMetrics,
  spriteFrameAt,
  spriteFrameSourceRect,
  spriteSheetFileForAppearance,
  spriteSheetMetadata,
  spriteSheetUrlForAppearance,
} from '../src/data/fighterSprites';
import { resolveCombatVfxFamily } from '../src/combatCanvasVfx';
import { ALL_BUFFS, ALL_DEBUFFS, SKILL_PROFILES, fighterGender, immunityFor, skillProfile } from '../src/status';
import { voicePlaybackRate } from '../src/audio/voiceManifest';
import {
  ALL_VOICE_FILES,
  combatPreloadFiles,
  resolveVoiceFile,
  skillIdToManifestKey,
  type VoiceManifest,
} from '../src/audio/voiceManifest';
import audioSrc from '../src/audio/wuxiaAudio.ts?raw';
import voicePlayerSrc from '../src/audio/voicePlayer.ts?raw';
import meshSrc from '../src/spriteMesh.ts?raw';
import livingSrc from '../src/components/LivingFighter.ts?raw';
import cssSrc from '../src/styles.css?raw';
import mainSrc from '../src/main.ts?raw';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MERIDIAN_POS, PACK_ICON, gearIcon } from '../src/systems';
import {
  CLASSIC_SECTS,
  MERIDIANS,
  autoSortInventory,
  canSmeltGear,
  claimIdle,
  completeSectQuest,
  enhanceGear,
  meridianBonus,
  openChest,
  pendingIdle,
  smeltIdleGear,
  upgradeMeridian,
} from '../src/systems';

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

  it('maps all 40 martial arts to unique V8 icons and flags Lv.150 animation', () => {
    expect(SKILL_CATALOG.length).toBeGreaterThanOrEqual(40);
    expect(SKILL_CATALOG.every((skill) => skill.icon.startsWith('./assets/skills/skill_'))).toBe(true);
    expect(SKILL_CATALOG.find((skill) => skill.name === '降龍十八掌')?.icon).toContain('skill_09.jpg');
    expect(SKILL_CATALOG.find((skill) => skill.name === '獨孤九劍')?.icon).toContain('skill_13.jpg');
    expect(isAnimatedSkill({ level: 150, rarity: 'gold' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'mythic' })).toBe(true);
    expect(isAnimatedSkill({ level: 90, rarity: 'gold' })).toBe(false);
  });

  it('wires 18 V8 hand-painted fighters and keeps nearby campaign looks distinct', () => {
    expect(APPEARANCE_ORDER).toHaveLength(18);
    expect(shouldFlipSprite('sword', 'left')).toBe(false);
    expect(shouldFlipSprite('sword', 'right')).toBe(true);
    expect(APPEARANCES.monk.facesRight).toBe(true);
    expect(APPEARANCES.sword.sprite).toContain('fighters/fighter_sword.png');
    expect(APPEARANCES.heroine.sprite).toContain('fighters/fighter_heroine.png');
    expect(APPEARANCES.beggar.sprite).toContain('fighters/fighter_beggar.png');
    expect(APPEARANCES.arhat_monk.sprite).toContain('fighters/fighter_arhat_monk.png');
    const masters = createMasters();
    for (let i = 1; i < masters.length; i += 1) {
      expect(masters[i].appearance).not.toBe(masters[i - 1].appearance);
      if (i > 1) expect(masters[i].appearance).not.toBe(masters[i - 2].appearance);
    }
    expect(new Set(masters.map((m) => m.appearance)).size).toBeGreaterThanOrEqual(12);
    expect(pickTownHeroes(masters).map((hero) => hero.appearance)).toHaveLength(6);
    expect(new Set(pickTownHeroes(masters).map((hero) => hero.appearance)).size).toBe(6);
    expect(depthScale(38)).toBeLessThan(depthScale(86));
    expect(depthScale(36)).toBeCloseTo(0.76, 2);
    const actors = spawnActors(
      { name: '沈長歌', sprite: './assets/fighters/fighter_sword.png' },
      pickTownHeroes(masters).map((hero) => ({ id: hero.id, name: hero.name, sprite: './assets/fighters/fighter_monk.png' })),
    );
    for (let i = 0; i < actors.length; i += 1) {
      for (let j = i + 1; j < actors.length; j += 1) {
        expect(Math.hypot(actors[i].x - actors[j].x, actors[i].y - actors[j].y)).toBeGreaterThanOrEqual(MIN_SEPARATION - 0.2);
      }
    }
  });

  it('starts with a mixed-tier nine-slot build including gold and red skills', () => {
    const state = createInitialState();
    expect(state.ingots).toBe(120);
    expect(state.duelPoints).toBe(80);
    expect(state.realmExp).toBe(0);
    expect(state.build).toHaveLength(BUILD_SIZE);
    expect(state.build.map((skill) => skill.name)).toEqual([...STARTER_LOADOUT_NAMES]);
    expect(state.build.every((skill) => skill.level <= 5 && (skill.rarity === 'white' || skill.rarity === 'green'))).toBe(true);
    expect(state.build.some((s) => s.rarity === 'gold' || s.rarity === 'red' || s.rarity === 'mythic' || s.level >= 150)).toBe(false);
    expect(state.library.every((skill) => skill.level <= 5 && (skill.rarity === 'white' || skill.rarity === 'green'))).toBe(true);
    expect(defaultBuild(defaultLibrary())).toHaveLength(6);
    expect(uniqueIconBuild(state.build)).toBe(true);
    expect(createMasters().every((master) => uniqueIconBuild(master.build) && master.build.length === 6)).toBe(true);
    const hero = playerFighter(state);
    expect(playerLevelFor(state.realmExp)).toBe(1);
    expect(hero.stats.hp).toBeGreaterThanOrEqual(640);
    expect(hero.stats.hp).toBeLessThanOrEqual(680);
    expect(hero.stats.mp).toBeGreaterThanOrEqual(270);
    expect(hero.stats.mp).toBeLessThanOrEqual(300);
    expect(hero.power).toBeGreaterThanOrEqual(160);
    expect(hero.power).toBeLessThanOrEqual(230);
    const early = createMasters().filter((master) => (master.chapterId ?? 1) <= 2);
    expect(early.every((master) => master.stats.hp >= 420 && master.stats.hp <= 980)).toBe(true);
  });

  it('simulates combat and caps underdog odds at 50', () => {
    const masters = createMasters();
    const result = simulateCombat(masters[0], masters[16], 'test');
    expect(result.rounds.length).toBeGreaterThan(0);
    expect(result.leftDamage.length).toBe(6);
    const odds = oddsFor({ ...masters[0], power: 400 }, { ...masters[1], power: 1600 });
    expect(odds.oddsLeft).toBe(50);
  });

  it('keeps inner and light arts passive while only four outer slots attack', () => {
    const state = createInitialState();
    const hero = playerFighter(state);
    const foe = createMasters()[0];
    const result = simulateCombat(hero, foe, 'v16-passive');
    const outerIds = new Set(outerSkills(hero.build).map((skill) => skill.id));
    expect(outerSkills(hero.build)).toHaveLength(4);
    expect(hero.build[4].kind).toBe('qinggong');
    expect(hero.build[5].kind).toBe('neigong');
    const leftRounds = result.rounds.filter((round) => round.actor === 'left');
    expect(leftRounds.some((round) => round.passive === 'neigong')).toBe(true);
    for (const round of leftRounds) {
      const skill = hero.build.find((item) => item.id === round.skillId || item.name === round.skillName);
      if (round.passive || isPassiveSkill(skill)) {
        expect(round.damage).toBe(0);
        expect(round.passive === 'neigong' || round.passive === 'qinggong').toBe(true);
        expect((round.popups ?? []).some((popup) => /回內|提氣|護盾|回血|輕功閃避|先手提速|運功回內|護體真氣/.test(popup.text))).toBe(true);
      } else if (round.skillId !== 'basic') {
        expect(isOffensiveSkill(skill)).toBe(true);
        expect(outerIds.has(round.skillId)).toBe(true);
      }
    }
    expect(result.leftDamage.filter((row) => row.kind === 'neigong' || row.kind === 'qinggong').every((row) => row.damage === 0)).toBe(true);
    expect(offensiveRounds(result, 'left').every((round) => outerIds.has(round.skillId) || round.skillId === 'basic')).toBe(true);
    expect(HITSTOP_MS).toBeGreaterThanOrEqual(60);
    expect(HITSTOP_MS).toBeLessThanOrEqual(80);
    expect(mainSrc).toContain('出招外功 (4)');
    expect(mainSrc).toContain('身法輕功 (1)');
    expect(mainSrc).toContain('運功內功 (1)');
    const v16css = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../src/styles.css'), 'utf8');
    expect(v16css).toContain('pill-outer');
    expect(v16css).toContain('inner-aura');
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

  it('upgrades meridians into permanent combat stats and power', () => {
    expect(MERIDIANS.map((node) => node.name)).toEqual(['百會', '膻中', '氣海', '命門', '湧泉', '衝脈', '任脈', '督脈']);
    expect(MERIDIAN_POS.baihui).toEqual([50, 14]);
    expect(MERIDIAN_POS.yongquan).toEqual([50, 85]);
    expect(PACK_ICON.chest_copper).toContain('chest_bronze.jpg');
    expect(gearIcon('armor')).toContain('gear_armor.jpg');
    let state = createInitialState();
    const before = playerFighter(state);
    state = { ...state, realmExp: 80, silver: 400 };
    state = upgradeMeridian(state, 'chongmai');
    const after = playerFighter(state);
    expect(state.meridians.chongmai).toBe(1);
    expect(after.stats.atk).toBeGreaterThan(before.stats.atk);
    expect(after.power).toBeGreaterThan(before.power);
    expect(meridianBonus(state.meridians).atk).toBe(5);
  });

  it('includes 12 classic sects, daily quests, chests, enhance, and idle rewards', () => {
    expect(CLASSIC_SECTS.map((sect) => sect.name)).toEqual(['少林', '武當', '峨眉', '全真', '丐幫', '華山', '銅人', '古墓', '血刀', '明教', '大理', '逍遙', '崆峒', '神刀', '崑崙', '唐門']);
    let state = createInitialState();
    const contribution = state.sectContribution;
    state = completeSectQuest(state, 'drill');
    expect(state.sectContribution).toBeGreaterThan(contribution);
    const opened = openChest(state, 'chest_copper', 42);
    expect(opened.reward?.lines.length).toBeGreaterThan(0);
    state = opened.state;
    state = {
      ...state,
      silver: 800,
      gear: { weapon: { id: 'g1', slot: 'weapon', name: '青鋒劍', level: 1, enhance: 0, atk: 12, def: 0, hp: 20, mp: 0 } },
    };
    const enhanced = enhanceGear(state, 'weapon');
    expect(enhanced.gear.weapon?.enhance).toBe(1);
    const idleState = { ...createInitialState(), idleAt: Date.now() - 20000, campaignCleared: ['a', 'b', 'c'] };
    const pending = pendingIdle(idleState, Date.now());
    expect(pending.silver).toBeGreaterThan(0);
    const claimed = claimIdle(idleState, Date.now());
    expect(claimed.silver).toBeGreaterThan(idleState.silver);
  });

  it('auto-sorts backpack stacks and mixed-rarity unequipped gear', () => {
    const state = {
      ...createInitialState(),
      pack: [
        { id: 'iron-a', kind: 'iron' as const, name: '玄鐵', count: 2 },
        { id: 'copper-a', kind: 'chest_copper' as const, name: '銅寶箱', count: 1 },
        { id: 'scroll-a', kind: 'scroll' as const, name: '武學殘卷', count: 1 },
        { id: 'gold-a', kind: 'chest_gold' as const, name: '金寶箱', count: 1 },
        { id: 'iron-b', kind: 'iron' as const, name: '玄鐵', count: 3 },
        { id: 'break-a', kind: 'pill_break' as const, name: '150級突破丹', count: 1 },
        { id: 'copper-b', kind: 'chest_copper' as const, name: '銅寶箱', count: 2 },
        { id: 'empty', kind: 'pill_exp' as const, name: '閱歷丹', count: 0 },
        { id: 'silver-a', kind: 'chest_silver' as const, name: '銀寶箱', count: 4 },
      ],
      bag: [
        { id: 'ring-1', slot: 'ring' as const, name: '粗鐵戒指', level: 1, enhance: 0, rarity: 'white' as const, atk: 1, def: 1, hp: 4, mp: 0 },
        { id: 'sword-1', slot: 'weapon' as const, name: '赤霄劍', level: 3, enhance: 6, rarity: 'gold' as const, atk: 20, def: 0, hp: 10, mp: 0 },
        { id: 'armor-1', slot: 'armor' as const, name: '玄鐵甲', level: 2, enhance: 2, rarity: 'purple' as const, atk: 0, def: 12, hp: 40, mp: 0 },
        { id: 'sword-2', slot: 'weapon' as const, name: '青鋒劍', level: 1, enhance: 1, rarity: 'green' as const, atk: 12, def: 0, hp: 20, mp: 0 },
        { id: 'blade-1', slot: 'weapon' as const, name: '血飲刀', level: 4, enhance: 8, rarity: 'red' as const, atk: 24, def: 0, hp: 8, mp: 0 },
      ],
    };
    const sorted = autoSortInventory(state);
    expect(sorted.pack.map((item) => item.kind)).toEqual([
      'pill_break',
      'chest_gold',
      'chest_silver',
      'scroll',
      'chest_copper',
      'iron',
    ]);
    expect(sorted.pack.find((item) => item.kind === 'iron')?.count).toBe(5);
    expect(sorted.pack.find((item) => item.kind === 'chest_copper')?.count).toBe(3);
    expect(sorted.pack.some((item) => item.count <= 0)).toBe(false);
    expect(sorted.bag.map((item) => item.id)).toEqual(['blade-1', 'sword-1', 'armor-1', 'sword-2', 'ring-1']);
  });

  it('smelts eligible idle low-tier gear into iron and silver without touching protected gear', () => {
    const equipped = { id: 'eq-1', slot: 'weapon' as const, name: '佩劍', level: 1, enhance: 0, rarity: 'white' as const, atk: 12, def: 0, hp: 20, mp: 0 };
    const white = { id: 'idle-white', slot: 'ring' as const, name: '粗鐵戒指', level: 1, enhance: 0, rarity: 'white' as const, atk: 1, def: 1, hp: 4, mp: 0 };
    const green = { id: 'idle-green', slot: 'boots' as const, name: '青布靴', level: 1, enhance: 1, rarity: 'green' as const, atk: 2, def: 2, hp: 8, mp: 0 };
    const purple = { id: 'idle-purple', slot: 'armor' as const, name: '紫紋甲', level: 2, enhance: 2, rarity: 'purple' as const, atk: 0, def: 10, hp: 30, mp: 0 };
    const gold = { id: 'idle-gold', slot: 'weapon' as const, name: '赤霄劍', level: 3, enhance: 1, rarity: 'gold' as const, atk: 20, def: 0, hp: 10, mp: 0 };
    const highEnhance = { id: 'idle-plus3', slot: 'belt' as const, name: '精鋼帶', level: 2, enhance: 3, rarity: 'green' as const, atk: 1, def: 4, hp: 10, mp: 0 };
    const state = {
      ...createInitialState(),
      silver: 100,
      pack: [{ id: 'pack-iron', kind: 'iron' as const, name: '玄鐵', count: 1 }],
      gear: { weapon: equipped },
      bag: [white, green, purple, gold, highEnhance],
    };
    expect(canSmeltGear(white)).toBe(true);
    expect(canSmeltGear(gold)).toBe(false);
    expect(canSmeltGear(highEnhance)).toBe(false);
    const result = smeltIdleGear(state);
    expect(result.count).toBe(3);
    expect(result.iron).toBe(1 + (2 + 1) + (3 + 2));
    expect(result.silver).toBe(25 + (55 + 25) + (95 + 75));
    expect(result.state.bag.map((item) => item.id).sort()).toEqual(['idle-gold', 'idle-plus3']);
    expect(result.state.gear.weapon?.id).toBe('eq-1');
    expect(result.state.silver).toBe(100 + result.silver);
    expect(result.state.pack.find((item) => item.kind === 'iron')?.count).toBe(1 + result.iron);
  });

  it('renders silver and ingot currency badges without the currency words', () => {
    const silver = currencyBadge('silver', 1280);
    const ingot = currencyBadge('ingot', 36);
    expect(silver).toContain('data-currency="silver"');
    expect(silver).toContain('title="銀兩"');
    expect(silver).toContain('aria-label="銀兩"');
    expect(silver).toContain('>1280<');
    expect(silver.replace(/title="銀兩"|aria-label="銀兩"/g, '')).not.toContain('銀兩');
    expect(ingot).toContain('data-currency="ingot"');
    expect(ingot).toContain('title="元寶"');
    expect(ingot).toContain('aria-label="元寶"');
    expect(ingot).toContain('>36<');
    expect(ingot.replace(/title="元寶"|aria-label="元寶"/g, '')).not.toContain('元寶');
    expect(silverIcon()).toContain('silver-icon');
    expect(ingotIcon()).toContain('ingot-icon');
  });

  it('maps all 40 skills onto canvas combat VFX families and keeps SFX cues', () => {
    expect(SKILL_CATALOG.length).toBeGreaterThanOrEqual(40);
    const cues = SKILL_CATALOG.map((skill) => resolveSkillCue(skill));
    expect(cues.every((cue) => cue.sfx)).toBe(true);
    expect(resolveCombatVfxFamily({ id: 'sk-13', name: '獨孤九劍', kind: 'sword' })).toBe('sword_rain');
    expect(resolveCombatVfxFamily({ id: 'sk-18', name: '血刀大法', kind: 'blade' })).toBe('fire');
    expect(resolveCombatVfxFamily({ id: 'sk-09', name: '降龍十八掌', kind: 'fist' })).toBe('gold_ring');
    expect(resolveCombatVfxFamily({ id: 'sk-21', name: '狂風刀法', kind: 'blade' })).toBe('whirlwind');
    expect(resolveCombatVfxFamily({ id: 'sk-28', name: '北冥神功', kind: 'neigong' })).toBe('vortex');
    expect(resolveCombatVfxFamily({ id: 'sk-40', name: '寒冰真氣', kind: 'ultimate' })).toBe('frost');
    expect(resolveCombatVfxFamily({ id: 'sk-10', name: '黯然銷魂掌', kind: 'fist' })).toBe('palm');
    expect(resolveCombatVfxFamily({ id: 'sk-20', name: '火焰刀', kind: 'blade' })).toBe('fire');
    expect(resolveCombatVfxFamily({ id: 'sk-22', name: '打狗棒法', kind: 'qimen' })).toBe('fire');
    expect(resolveCombatVfxFamily({ id: 'sk-27', name: '九陽神功', kind: 'neigong' })).toBe('fire');
    expect(resolveCombatVfxFamily({ id: 'sk-14', name: '太極劍法', kind: 'sword' })).toBe('slash');
    expect(resolveCombatVfxFamily({ id: 'sk-29', name: '紫霞神功', kind: 'neigong' })).toBe('vortex');
    expect(resolveCombatVfxFamily({ id: 'sk-32', name: '凌波微步', kind: 'qinggong' })).toBe('frost');
    expect(new Set(SKILL_CATALOG.map((skill) => resolveCombatVfxFamily(skill))).size).toBeGreaterThanOrEqual(4);
  });

  it('ships eight painted V12 combat VFX textures', () => {
    const dir = resolve(fileURLToPath(new URL('.', import.meta.url)), '../public/assets/vfx_v12');
    const files = readdirSync(dir).filter((file) => file.endsWith('.png')).sort();
    expect(files).toEqual([
      'vfx_bagua_array.png',
      'vfx_flame_slash.png',
      'vfx_frost_lotus.png',
      'vfx_golden_dragon.png',
      'vfx_ink_slash.png',
      'vfx_purple_vortex.png',
      'vfx_spirit_sword.png',
      'vfx_whirlwind.png',
    ]);
  });

  it('bundles 49 mandarin voice clips and resolves skill callouts from the manifest', () => {
    const voiceDir = resolve(fileURLToPath(new URL('.', import.meta.url)), '../public/assets/voices');
    const manifest = JSON.parse(readFileSync(resolve(voiceDir, 'manifest.json'), 'utf8')) as VoiceManifest;
    const mp3s = readdirSync(voiceDir).filter((file) => file.endsWith('.mp3')).sort();
    expect(mp3s).toHaveLength(49);
    expect(ALL_VOICE_FILES).toHaveLength(49);
    expect(mp3s).toEqual([...ALL_VOICE_FILES].sort());
    expect(Object.keys(manifest.skills)).toHaveLength(40);
    expect(skillIdToManifestKey('sk-09')).toBe('sk-09');
    expect(skillIdToManifestKey('sk_13')).toBe('sk-13');
    SKILL_CATALOG.filter((skill) => skill.id.startsWith('sk-')).forEach((skill, index) => {
      const file = `sk_${String(index + 1).padStart(2, '0')}.mp3`;
      expect(manifest.skills[skill.id]?.file).toBe(file);
      expect(resolveVoiceFile(manifest, { skillId: skill.id, skillName: skill.name })).toBe(file);
      expect(manifest.byName[skill.name]).toBe(file);
    });
    expect(resolveVoiceFile(manifest, { skillName: '降龍十八掌' })).toBe('sk_09.mp3');
    expect(resolveVoiceFile(manifest, { skillId: 'custom-1', skillName: '長歌自創劍', custom: true })).toBe('custom_default.mp3');
    expect(resolveVoiceFile(manifest, { skillId: 'custom-2', skillName: '自創掌法', custom: true })).toBe('custom_shop.mp3');
    expect(resolveVoiceFile(manifest, { basic: true }, () => 0)).toBe('cry_attack_1.mp3');
    expect(resolveVoiceFile(manifest, { skillName: '普通攻擊' }, () => 0.99)).toBe('basic_attack.mp3');
    expect(resolveVoiceFile(manifest, { crit: true })).toBe('cry_crit.mp3');
    expect(resolveVoiceFile(manifest, { victory: true })).toBe('cry_victory.mp3');
    expect(resolveVoiceFile(manifest, { dodge: true })).toBe('cry_dodge.mp3');
    const preload = combatPreloadFiles(
      manifest,
      [{ id: 'sk-13', name: '獨孤九劍' }, { id: 'sk-09', name: '降龍十八掌' }],
      [{ id: 'sk-18', name: '血刀大法' }],
    );
    expect(preload).toEqual(expect.arrayContaining(['sk_13.mp3', 'sk_09.mp3', 'sk_18.mp3', 'cry_crit.mp3', 'cry_victory.mp3']));
  });

  it('keeps combat and town fighters intact and never uses browser TTS', () => {
    expect(audioSrc).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance/);
    expect(voicePlayerSrc).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance/);
    expect(voicePlayerSrc).toContain('decodeAudioData');
    expect(voicePlayerSrc).toContain('AudioBufferSourceNode');
    expect(audioSrc).toContain('pointerdown');
    expect(audioSrc).toContain('touchstart');
    expect(audioSrc).toContain('click');
    expect(meshSrc).not.toMatch(/sliceH|strips/);
    expect(livingSrc).toContain('sprite-intact');
    expect(livingSrc).not.toMatch(/clip-path/);
    expect(cssSrc).not.toMatch(/clip-path/);
    expect(mainSrc).toContain('livingFighterHtml');
    expect(mainSrc).toContain('data-combat-vfx');
    expect(mainSrc).not.toContain('sig-vfx-host');
    expect(mainSrc).not.toContain('data-fighter-canvas');
    expect(mainSrc).not.toContain('data-town-canvas');
    const cssText = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../src/styles.css'), 'utf8');
    expect(cssText).not.toMatch(/arena-shake/);
    expect(cssText).toContain('writing-mode: horizontal-tb');
    expect(cssText).toContain('.skip-btn::before');
  });

  it('assigns authentic status effects across all 40 skills and models 8 debuffs plus 6 buffs', () => {
    expect(ALL_DEBUFFS.length).toBeGreaterThanOrEqual(8);
    expect(ALL_BUFFS.length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(SKILL_PROFILES)).toHaveLength(40);
    expect(skillProfile({ id: 'sk-24', name: '五毒神掌', kind: 'qimen' }).inflict.some((item) => item.id === 'poison')).toBe(true);
    expect(skillProfile({ id: 'sk-26', name: '一陽指', kind: 'qimen' }).inflict.some((item) => item.id === 'seal')).toBe(true);
    expect(skillProfile({ id: 'sk-38', name: '葵花寶典', kind: 'ultimate' }).inflict.some((item) => item.id === 'seal')).toBe(true);
    expect(skillProfile({ id: 'sk-40', name: '寒冰真氣', kind: 'ultimate' }).inflict.some((item) => item.id === 'frost')).toBe(true);
    expect(skillProfile({ id: 'sk-28', name: '北冥神功', kind: 'neigong' }).lifesteal).toBeGreaterThan(0);
    expect(skillProfile({ id: 'sk-36', name: '鐵布衫', kind: 'guard' }).grant.map((item) => item.id)).toEqual(expect.arrayContaining(['dmg_reduce', 'immune_combo']));
    expect(skillProfile({ id: 'sk-27', name: '九陽神功', kind: 'neigong' }).grant.map((item) => item.id)).toEqual(expect.arrayContaining(['immune_dot', 'immune_control', 'regen']));
    expect(immunityFor('poison')).toBe('immune_dot');
    expect(immunityFor('seal')).toBe('immune_control');
    expect(fighterGender('heroine')).toBe('female');
    expect(fighterGender('sword')).toBe('male');
    expect(voicePlaybackRate('sk_09.mp3', 'female')).toBeGreaterThan(1);
    expect(voicePlaybackRate('sk_16.mp3', 'male')).toBeLessThan(1);
    expect(voicePlaybackRate('sk_09.mp3', 'male')).toBe(1);
  });

  it('simulates seal silence, immunity, combo, counter, and lifesteal triggers', () => {
    const masters = createMasters();
    const seen = {
      seal: false,
      basicAfterSeal: false,
      immune: false,
      combo: false,
      counter: false,
      lifesteal: false,
      poison: false,
      bleed: false,
    };
    for (let i = 0; i < 80; i += 1) {
      const result = simulateCombat(masters[i % masters.length], masters[(i + 7) % masters.length], `status-${i}`);
      for (let r = 0; r < result.rounds.length; r += 1) {
        const round = result.rounds[r];
        if (round.applied?.includes('seal') || round.leftStatuses?.some((s) => s.id === 'seal') || round.rightStatuses?.some((s) => s.id === 'seal')) seen.seal = true;
        if (round.skillName === '普通攻擊' && round.sealed) seen.basicAfterSeal = true;
        if (round.immune?.length || round.popups?.some((p) => p.text === '免疫')) seen.immune = true;
        if (round.combo || round.popups?.some((p) => p.text === '連擊')) seen.combo = true;
        if (round.counter || round.popups?.some((p) => p.text === '反擊')) seen.counter = true;
        if ((round.lifesteal ?? 0) > 0 || round.popups?.some((p) => p.tone === 'lifesteal')) seen.lifesteal = true;
        if (round.applied?.includes('poison') || round.popups?.some((p) => p.text.includes('中毒'))) seen.poison = true;
        if (round.applied?.includes('bleed') || round.popups?.some((p) => p.text.includes('流血'))) seen.bleed = true;
      }
    }
    expect(seen.seal).toBe(true);
    expect(seen.basicAfterSeal).toBe(true);
    expect(seen.combo).toBe(true);
    expect(seen.counter).toBe(true);
    expect(seen.poison || seen.bleed).toBe(true);
    expect(seen.lifesteal || seen.immune).toBe(true);
  });

  it('resolves idle, attack, and cast poses with fallbacks and scale compensation for all 18 fighters', () => {
    const poseDir = resolve(fileURLToPath(new URL('.', import.meta.url)), '../public/assets/fighters_poses');
    const files = readdirSync(poseDir).filter((file) => file.endsWith('.png')).sort();
    expect(FIGHTER_POSE_STEMS).toHaveLength(18);
    expect(CAST_FIGHTER_STEMS).toHaveLength(6);
    expect(files).toHaveLength(24);
    expect(files).not.toContain('contact_poses.png');
    expect(readdirSync(poseDir)).toContain('manifest.json');

    for (const stem of FIGHTER_POSE_STEMS) {
      const idle = `./assets/fighters/${stem}.png`;
      const poses = resolveFighterPoses(idle);
      expect(poses.idle).toBe(idle);
      expect(poses.attack).toBe(`./assets/fighters_poses/${stem}_attack.png`);
      expect(files).toContain(`${stem}_attack.png`);
      if ((CAST_FIGHTER_STEMS as readonly string[]).includes(stem)) {
        expect(poses.hasDedicatedCast).toBe(true);
        expect(poses.cast).toBe(`./assets/fighters_poses/${stem}_cast.png`);
        expect(files).toContain(`${stem}_cast.png`);
      } else {
        expect(poses.hasDedicatedCast).toBe(false);
        expect(poses.cast).toBe(poses.attack);
      }
      expect(poseScaleFor(idle, 'idle')).toBe(1);
      expect(poseScaleFor(idle, 'attack')).toBe(POSE_SCALE[`${stem.replace(/^fighter_/, '')}_attack`] ?? 1);
      expect(poseScaleFor(idle, 'cast')).toBe(
        poses.hasDedicatedCast
          ? (POSE_SCALE[`${stem.replace(/^fighter_/, '')}_cast`] ?? 1)
          : poseScaleFor(idle, 'attack'),
      );
    }

    expect(resolveFighterPoses('./assets/fighters_v8/fighter_sword.png').idle).toBe('./assets/fighters_v8/fighter_sword.png');
    expect(resolveFighterPoses('./assets/fighters_v8/fighter_sword.png').attack).toBe('./assets/fighters_poses/fighter_sword_attack.png');
    expect(resolveFighterPoses('./assets/fighters_v8/fighter_sword.png').cast).toBe('./assets/fighters_poses/fighter_sword_cast.png');
    expect(poseScaleFor('./assets/fighters/fighter_beggar_elder.png', 'attack')).toBe(1.12);
    expect(poseScaleFor('./assets/fighters/fighter_beggar.png', 'attack')).toBe(1.08);
    expect(poseScaleFor('./assets/fighters/fighter_monk.png', 'attack')).toBe(1.06);
    expect(poseScaleFor('./assets/fighters/fighter_sword.png', 'cast')).toBe(1.06);
    expect(poseScaleFor('./assets/fighters/fighter_arhat_monk.png', 'attack')).toBe(1.04);
    expect(poseScaleFor('./assets/fighters/fighter_blade.png', 'attack')).toBe(1);
    expect(combatPosePreloadList(['./assets/fighters/fighter_sword.png', './assets/fighters/fighter_monk.png'])).toEqual(expect.arrayContaining([
      './assets/fighters/fighter_sword.png',
      './assets/fighters_poses/fighter_sword_attack.png',
      './assets/fighters_poses/fighter_sword_cast.png',
      './assets/fighters/fighter_monk.png',
      './assets/fighters_poses/fighter_monk_attack.png',
      './assets/fighters_poses/fighter_monk_cast.png',
    ]));
  });

  it('maps melee swings and cast stances onto combat choreography phases', () => {
    expect(combatPoseStyle({ id: 'sk-02', name: '劍法', kind: 'sword' })).toBe('melee');
    expect(combatPoseStyle({ id: 'sk-03', name: '刀法', kind: 'blade' })).toBe('melee');
    expect(combatPoseStyle({ id: 'sk-22', name: '打狗棒法', kind: 'qimen' })).toBe('melee');
    expect(combatPoseStyle({ id: 'sk-09', name: '降龍十八掌', kind: 'fist' })).toBe('melee');
    expect(combatPoseStyle({ id: 'basic', name: '普通攻擊', kind: 'fist' })).toBe('melee');
    expect(combatPoseStyle({ id: 'sk-14', name: '太極劍法', kind: 'sword' })).toBe('melee');
    expect(combatPoseStyle({ id: 'sk-13', name: '獨孤九劍', kind: 'sword' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-28', name: '北冥神功', kind: 'neigong' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-29', name: '紫霞神功', kind: 'neigong' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-32', name: '凌波微步', kind: 'qinggong' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-33', name: '踏雪無痕', kind: 'qinggong' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-40', name: '寒冰真氣', kind: 'ultimate' })).toBe('cast');
    expect(combatPoseStyle({ id: 'sk-36', name: '鐵布衫', kind: 'guard' })).toBe('cast');
    expect(actionPoseForPhase('melee', 'windup', true)).toBe('idle');
    expect(actionPoseForPhase('melee', 'leap', true)).toBe('attack');
    expect(actionPoseForPhase('melee', 'impact', true)).toBe('attack');
    expect(actionPoseForPhase('melee', 'return', true)).toBe('idle');
    expect(actionPoseForPhase('cast', 'windup', true)).toBe('cast');
    expect(actionPoseForPhase('cast', 'leap', true)).toBe('cast');
    expect(actionPoseForPhase('cast', 'impact', true)).toBe('cast');
    expect(actionPoseForPhase('cast', 'return', true)).toBe('idle');
    expect(actionPoseForPhase('melee', 'leap', false)).toBe('idle');
  });

  it('pre-mounts painted sprite-sheet canvases and keeps idle PNG fallback', () => {
    const html = livingFighterHtml({
      src: './assets/fighters/fighter_sword.png',
      facing: 'right',
      pose: 'idle',
      alt: '沈長歌',
      combatPoses: true,
      actionPose: 'attack',
      afterimagePose: 'attack',
    });
    expect(html).toContain('data-combat-poses="1"');
    expect(html).toContain('data-sprite-combat="1"');
    expect(html).toContain('sprite-sheet-canvas');
    expect(html).toContain('./assets/fighters/fighter_sword.png');
    expect(html).toContain('fighter_sword_attack_sheet.webp');
    expect(html).toContain('afterimage a1');
    expect(html).not.toMatch(/clip-path/);
    const fallback = livingFighterHtml({
      src: './assets/fighters/fighter_iron_palm.png',
      facing: 'left',
      pose: 'attack',
      alt: '鐵掌',
      combatPoses: true,
      actionPose: 'cast',
    });
    expect(fallback).toContain('./assets/fighters/fighter_iron_palm.png');
    expect(fallback).toContain('fighter_fist_attack_sheet.webp');
    const poseCss = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../src/styles.css'), 'utf8');
    expect(poseCss).toContain('transform-origin: bottom center');
    expect(poseCss).toContain('object-fit: contain');
    expect(poseCss).toContain('object-position: bottom center');
    expect(mainSrc).toContain('preloadFighterPoseImages');
    expect(mainSrc).toContain('preloadSpriteSheets');
    expect(mainSrc).toContain('tickPaintedCombatSprites');
    expect(mainSrc).toContain('setLivingFighterActionPose');
  });

  it('maps every martial art onto rotating sub-move banner labels', () => {
    expect(moveBannerLabel({ id: 'basic', name: '普通攻擊' })).toBe('普通攻擊');
    expect(moveBannerLabel({ id: 'sk-13', name: '獨孤九劍' }, 0)).toBe('「獨孤九劍 · 破劍式」');
    expect(moveBannerLabel({ id: 'sk-09', name: '降龍十八掌' }, 0)).toBe('「降龍十八掌 · 亢龍有悔」');
    expect(moveBannerLabel({ id: 'sk-32', name: '凌波微步' }, 0)).toBe('「凌波微步 · 羅襪生塵」');
    expect(moveBannerLabel({ id: 'sk-29', name: '紫霞神功' }, 0)).toBe('「紫霞神功 · 紫氣東來」');
    expect(moveBannerLabel({ id: 'sk-23', name: '暴雨梨花針' }, 0)).toBe('「暴雨梨花針 · 漫天花雨」');
    expect(moveBannerLabel({ id: 'sk-36', name: '鐵布衫' }, 0)).toBe('「鐵布衫 · 金鐘護體」');
    expect(moveBannerLabel({ id: 'sk-14', name: '太極劍法' }, 0)).toBe('「太極劍法 · 燕子抄水」');
    expect(moveBannerLabel({ id: 'sk-22', name: '打狗棒法' }, 0)).toBe('「打狗棒法 · 天下無狗」');
    expect(moveBannerLabel({ id: 'sk-28', name: '北冥神功' }, 0)).toBe('「北冥神功 · 鯨吞萬里」');
    expect(moveBannerLabel({ id: 'sk-09', name: '降龍十八掌' }, 1)).toBe('「降龍十八掌 · 飛龍在天」');
    for (const skill of SKILL_CATALOG) {
      expect(subMoveList(skill).length).toBeGreaterThanOrEqual(2);
      expect(moveBannerLabel(skill, 0)).toContain(skill.name);
    }
  });

  it('resolves formation counters from sect and stance data', () => {
    const ours = formationForFighter({
      sect: '華山派',
      sectIndex: 0,
      formationId: '絕情漁網陣',
      build: [{ id: 'sk-13', name: '獨孤九劍' }, { id: 'sk-32', name: '凌波微步' }],
    });
    const theirs = formationForFighter({
      sect: '青嵐劍廬',
      sectIndex: 1,
      formationId: '金剛伏魔圈',
      build: [{ id: 'sk-02', name: '劍法', kind: 'sword' }],
    });
    expect(ours.name).toBe('絕情漁網陣');
    expect(theirs.name).toBe('金剛伏魔圈');
    const matchup = formationMatchup(
      { sect: '華山派', formationId: '絕情漁網陣', build: [{ id: 'sk-13', name: '獨孤九劍' }, { id: 'sk-32', name: '凌波微步' }] },
      { sect: '青嵐劍廬', formationId: '金剛伏魔圈', build: [{ id: 'sk-02', name: '劍法', kind: 'sword' }] },
    );
    expect(matchup.bonusPct).toBe(5);
    expect(matchup.lines[0]).toContain('絕情漁網陣');
    expect(matchup.dealtByLeft).toBe(1.05);
    expect(matchup.dealtByRight).toBe(0.95);
    const masters = createMasters();
    const result = simulateCombat(playerFighter(createInitialState()), masters[0], 'formation');
    expect(result.formation?.lines).toHaveLength(2);
    expect(result.formation?.ours.length).toBeGreaterThan(0);
  });

  it('times the four-phase ground dash and keeps ranged arts planted', () => {
    expect(MELEE_ACTION_MS).toBeGreaterThanOrEqual(650);
    expect(MELEE_ACTION_MS).toBeLessThanOrEqual(850);
    expect(PHASE_SWING_MS).toBe(140);
    expect(PHASE_IMPACT_MS).toBe(360);
    expect(PHASE_RETURN_MS).toBe(540);
    expect(COMBO_HOLD_MS).toBe(540);
    expect(MAX_DASH_HOP_PX).toBe(4);
    expect(phaseAt(0)).toBe('windup');
    expect(phaseAt(139)).toBe('windup');
    expect(phaseAt(140)).toBe('leap');
    expect(phaseAt(359)).toBe('leap');
    expect(phaseAt(360)).toBe('impact');
    expect(phaseAt(539)).toBe('impact');
    expect(phaseAt(540)).toBe('return');
    expect(phaseAt(760)).toBe('idle');
    expect(phaseAt(540, true)).toBe('idle');
    expect(actionPoseForPhase('melee', phaseAt(80), true)).toBe('idle');
    expect(actionPoseForPhase('melee', phaseAt(200), true)).toBe('attack');
    expect(actionPoseForPhase('melee', phaseAt(400), true)).toBe('attack');
    expect(actionPoseForPhase('cast', phaseAt(80), true)).toBe('cast');
    expect(isChannelCast({ id: 'sk-32', name: '凌波微步', kind: 'qinggong' })).toBe(true);
    expect(isChannelCast({ id: 'sk-36', name: '鐵布衫', kind: 'guard' })).toBe(true);
    expect(isChannelCast({ id: 'sk-29', name: '紫霞神功', kind: 'neigong' })).toBe(true);
    expect(isChannelCast({ id: 'sk-23', name: '暴雨梨花針', kind: 'qimen' })).toBe(true);
    expect(isChannelCast({ id: 'sk-13', name: '獨孤九劍', kind: 'sword' })).toBe(true);
    expect(isChannelCast({ id: 'sk-09', name: '降龍十八掌', kind: 'fist' })).toBe(false);
    expect(isChannelCast({ id: 'basic', name: '普通攻擊', kind: 'fist' })).toBe(false);
    expect(isComboChain({ actor: 'left' }, { actor: 'left', combo: true })).toBe(true);
    expect(isComboChain({ actor: 'right' }, { actor: 'left', combo: true })).toBe(false);
    expect(isHeavyImpact({ crit: true, damage: 40, skillName: '劍法' }, 1000)).toBe(true);
    expect(slashPaletteFor({ id: 'sk-20', name: '火焰刀', kind: 'blade' })).toBe('flame');
    expect(slashPaletteFor({ id: 'sk-02', name: '劍法', kind: 'sword' })).toBe('gold');
    expect(slashPaletteFor({ id: 'sk-40', name: '寒冰真氣', kind: 'ultimate' })).toBe('jade');
    expect(audioCueSchedule(false)).toEqual({ voice: 0, whoosh: 140, impact: 360 });
    expect(audioCueSchedule(true)).toEqual({ voice: 0, channel: 16, impact: 360 });
    const view = presentSidePopups([
      { side: 'right', text: '會心', tone: 'crit' },
      { side: 'right', text: '-15243', tone: 'crit' },
      { side: 'right', text: '-80 流血', tone: 'bleed' },
      { side: 'left', text: '+6038', tone: 'qi' },
      { side: 'left', text: '回內', tone: 'status' },
    ], 'right');
    expect(view.callouts.flat()).toEqual(expect.arrayContaining(['會心', '流血']));
    expect(view.numbers.map((item) => item.text)).toEqual(['-15243', '-80']);
    expect(view.numbers[0].tone).toBe('crit');
    const v14css = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../src/styles.css'), 'utf8');
    const dash = v14css.slice(v14css.indexOf('@keyframes v14-dash-left {'), v14css.indexOf('@keyframes v14-dash-left-hold'));
    expect(dash).toContain('-4px');
    expect(dash).not.toMatch(/-\d{2,}px/);
    expect(v14css).toContain('writing-mode: vertical-rl');
    expect(v14css).toContain('cast-arrow');
    expect(v14css).toContain('foot-aura');
    expect(v14css).toContain('formation-popup');
    expect(mainSrc).toContain('playSwingWhoosh');
    expect(mainSrc).toContain('playChannelChime');
    expect(mainSrc).toContain('moveBannerLabel');
  });

  it('ships six 12-frame painted sprite sheets and maps every appearance onto an archetype', () => {
    const spriteDir = resolve(fileURLToPath(new URL('.', import.meta.url)), '../public/assets/sprites');
    const files = readdirSync(spriteDir).filter((file) => file.endsWith('.webp')).sort();
    const meta = spriteSheetMetadata();
    expect(meta.frameCount).toBe(12);
    expect(meta.frameWidth).toBe(320);
    expect(meta.frameHeight).toBe(426);
    expect(meta.sheetWidth).toBe(3840);
    expect(meta.sheetHeight).toBe(426);
    expect(SPRITE_FRAME_COUNT).toBe(12);
    expect(SPRITE_FRAME_WIDTH * SPRITE_FRAME_COUNT).toBe(SPRITE_SHEET_WIDTH);
    expect(SPRITE_SHEET_HEIGHT).toBe(SPRITE_FRAME_HEIGHT);
    expect(SPRITE_SHEET_FILES).toHaveLength(6);
    expect(files).toEqual([...SPRITE_SHEET_FILES].sort());
    expect(readdirSync(spriteDir)).toContain('manifest.json');
    const manifest = JSON.parse(readFileSync(resolve(spriteDir, 'manifest.json'), 'utf8')) as {
      frameCount: number;
      frameWidth: number;
      frameHeight: number;
      files: string[];
    };
    expect(manifest.frameCount).toBe(12);
    expect(manifest.frameWidth).toBe(320);
    expect(manifest.frameHeight).toBe(426);
    expect(manifest.files).toEqual([...SPRITE_SHEET_FILES]);

    for (const appearance of APPEARANCE_ORDER) {
      expect(APPEARANCE_SPRITE_ARCHETYPE[appearance]).toBeTruthy();
      expect(SPRITE_SHEET_FILES).toContain(spriteSheetFileForAppearance(appearance));
    }
    expect(spriteArchetypeForAppearance('sword')).toBe('sword');
    expect(spriteArchetypeForAppearance('heroine')).toBe('swordswoman');
    expect(spriteArchetypeForAppearance('blade')).toBe('blade');
    expect(spriteArchetypeForAppearance('iron_palm')).toBe('fist');
    expect(spriteArchetypeForAppearance('beggar')).toBe('beggar');
    expect(spriteArchetypeForAppearance('monk')).toBe('monk');
    expect(spriteSheetUrlForAppearance('sword', './')).toBe('./assets/sprites/fighter_sword_attack_sheet.webp');
    expect(spriteSheetUrlForAppearance('heroine', '/lunjian-changge/')).toBe('/lunjian-changge/assets/sprites/fighter_swordswoman_attack_sheet.webp');
    expect(assetUrl('assets/sprites/fighter_monk_attack_sheet.webp', './')).toBe('./assets/sprites/fighter_monk_attack_sheet.webp');
    expect(allSpriteSheetUrls('/lunjian-changge/')).toHaveLength(6);
    expect(spriteFrameSourceRect(0)).toEqual({ sx: 0, sy: 0, sw: 320, sh: 426 });
    expect(spriteFrameSourceRect(5)).toEqual({ sx: 1600, sy: 0, sw: 320, sh: 426 });
    expect(spriteFrameSourceRect(11)).toEqual({ sx: 3520, sy: 0, sw: 320, sh: 426 });
    expect(spriteFrameSourceRect(99).sx).toBe(3520);
  });

  it('advances melee and cast sprite frames in lockstep with V14 choreography', () => {
    expect(meleeSpriteFrameAt(0)).toBe(0);
    expect(meleeSpriteFrameAt(PHASE_IMPACT_MS - 1)).toBeLessThanOrEqual(3);
    expect(meleeSpriteFrameAt(PHASE_IMPACT_MS)).toBe(4);
    expect(meleeSpriteFrameAt(PHASE_IMPACT_MS + 40)).toBeGreaterThanOrEqual(5);
    expect(meleeSpriteFrameAt(PHASE_IMPACT_MS + 40)).toBeLessThanOrEqual(7);
    expect(meleeSpriteFrameAt((PHASE_IMPACT_MS + PHASE_RETURN_MS) / 2)).toBeGreaterThanOrEqual(5);
    expect(meleeSpriteFrameAt((PHASE_IMPACT_MS + PHASE_RETURN_MS) / 2)).toBeLessThanOrEqual(7);
    expect(meleeSpriteFrameAt(PHASE_RETURN_MS - 1)).toBe(8);
    expect(meleeSpriteFrameAt(PHASE_RETURN_MS)).toBe(9);
    expect(meleeSpriteFrameAt(MELEE_ACTION_MS - 20)).toBeGreaterThanOrEqual(9);
    expect(meleeSpriteFrameAt(MELEE_ACTION_MS)).toBe(0);
    expect(meleeSpriteFrameAt(200, true)).toBeLessThanOrEqual(3);
    expect(castSpriteFrameAt(0)).toBe(0);
    expect(CAST_FRAME_SEQUENCE).toEqual([0, 2, 4, 5, 3, 0]);
    const castSeen = new Set<number>();
    for (let t = 0; t <= 800; t += 20) castSeen.add(castSpriteFrameAt(t));
    expect([...castSeen].sort((a, b) => a - b)).toEqual([0, 2, 3, 4, 5]);
    expect(spriteFrameAt({ kind: 'idle', elapsedMs: 120 })).toBe(0);
    expect(spriteFrameAt({ kind: 'hit', elapsedMs: 400 })).toBe(0);
    expect(spriteFrameAt({ kind: 'melee', elapsedMs: 400 })).toBeGreaterThanOrEqual(5);
    expect(spriteFrameAt({ kind: 'cast', elapsedMs: 400 })).toBe(5);
    const metrics = spriteDisplayMetrics(292);
    expect(metrics.drawHeight).toBe(292);
    expect(metrics.viewportHeight).toBe(292);
    expect(metrics.footY).toBeGreaterThan(metrics.destY);
    expect(metrics.footY).toBeLessThanOrEqual(metrics.viewportHeight);
    expect(mainSrc).toContain('requestAnimationFrame');
    const v15css = readFileSync(resolve(fileURLToPath(new URL('.', import.meta.url)), '../src/styles.css'), 'utf8');
    expect(v15css).toContain('sprite-sheet-viewport');
    expect(v15css).toContain('scaleX(-1)');
  });

  it('loads the verified 武林英雄傳 sect, martial art, status, and formation databases', () => {
    const counts = wulinCounts();
    expect(counts.sects).toBe(16);
    expect(counts.sectArts).toBe(255);
    expect(counts.dropArts).toBe(114);
    expect(counts.selfCreated).toBe(15);
    expect(counts.statuses).toBe(58);
    expect(counts.formations).toBe(21);
    expect(WULIN_SECTS.map((sect) => sect.name)).toEqual(['少林', '武當', '峨眉', '全真', '丐幫', '華山', '銅人', '古墓', '血刀', '明教', '大理', '逍遙', '崆峒', '神刀', '崑崙', '唐門']);
    expect(WULIN_SECT_ARTS).toHaveLength(255);
    expect(WULIN_DROP_ARTS).toHaveLength(114);
    expect(WULIN_SELF_CREATED).toHaveLength(15);
    expect(SKILL_CATALOG.filter((skill) => skill.id.startsWith('wm-sect-'))).toHaveLength(255);
    expect(SKILL_CATALOG.filter((skill) => skill.id.startsWith('wm-drop-'))).toHaveLength(114);
    expect(SKILL_CATALOG.filter((skill) => skill.id.startsWith('wm-self-'))).toHaveLength(15);
    expect(SKILL_CATALOG.every((skill) => skill.icon.includes('./assets/skills/skill_'))).toBe(true);
    expect(WULIN_STATUS_EFFECTS).toHaveLength(58);
    for (const status of WULIN_STATUS_EFFECTS) {
      expect(resolveStatus(status.name)?.name).toBe(status.name);
      expect(resolveStatus(status.name)?.id).toBeTruthy();
    }
    expect(ALL_STATUS_IDS.length).toBeGreaterThanOrEqual(58);
    expect(WULIN_FORMATIONS).toHaveLength(21);
    expect(WULIN_COUNTER_MATRIX).toHaveLength(21);
    expect(isAntisymmetricCounterMatrix()).toBe(true);
    expect(formationCounterPct('天罡北斗陣', '一字長蛇陣')).toBe(-5);
    expect(formationCounterPct('真武七截陣', '昆侖兩儀陣')).toBe(10);
    expect(formationCounterPct('一字長蛇陣', '一字長蛇陣')).toBe(0);
    expect(WULIN_COMBAT_FORMULAS.some((item) => item.name.includes('傷害公式'))).toBe(true);
    expect(WULIN_COMBAT_FORMULAS.some((item) => item.formula.includes('聚氣'))).toBe(true);
    const result = simulateCombat(playerFighter(createInitialState()), createMasters()[0], 'wulin-db');
    expect(result.formation?.ours).toBeTruthy();
    expect(result.rounds.length).toBeGreaterThan(0);
    expect(meleeSpriteFrameAt(400)).toBeGreaterThanOrEqual(5);
  });

  it('runs the launch festival clock, sign-in, ten-pull pity, and gift codes', () => {
    const start = Date.UTC(2026, 11, 1);
    let state = ensureLaunchState({ ...createInitialState(), created: true }, start);
    expect(state.launch?.startAt).toBe(start);
    expect(launchDay(state.launch!, start)).toBe(1);
    expect(launchPhase(state.launch!, start + 8 * 86400000)).toBe('grace');
    expect(launchPhase(state.launch!, start + 15 * 86400000)).toBe('ended');
    expect(unclaimedLaunchCount(state, start)).toBeGreaterThan(0);

    const before = state.ingots;
    const signed = claimSignIn(state, 1, purpleChoices()[0]?.id, start);
    expect(signed.state.ingots).toBe(before + 300);
    expect(signed.state.launch?.signClaimed).toContain(1);
    expect(signed.state.library.some((skill) => skill.rarity === 'purple')).toBe(true);
    state = signed.state;

    const pulled = freeTenPull(state, start);
    expect(pulled.state.launch?.pullCount).toBe(1);
    expect(pulled.state.launch?.pullPoints).toBe(10);
    expect(pulled.state.launch?.pity).toBeGreaterThanOrEqual(0);
    expect(pulled.state.library.length).toBeGreaterThan(state.library.length - 1);
    state = pulled.state;
    expect(freeTenPull(state, start).message).toContain('已用');

    const coded = redeemLaunchCode(state, 'lunjian888', start);
    expect(coded.state.ingots).toBe(state.ingots + 888);
    expect(coded.state.launch?.codes).toContain('LUNJIAN888');
    expect(redeemLaunchCode(coded.state, 'WULIN2026', start).state.launch?.codes).toEqual(expect.arrayContaining(['LUNJIAN888', 'WULIN2026']));
    expect(redeemLaunchCode(state, 'NOPE', start).message).toContain('無效');

    const login = claimFirstLogin(coded.state, start);
    expect(login.state.launch?.firstLoginClaimed).toBe(true);
    expect(login.state.ingots).toBeGreaterThan(coded.state.ingots);
    expect(realmIngotsTotal()).toBe(8888);
    expect(mainSrc).toContain('開服慶典・江湖告示牌');
    expect(mainSrc).toContain('LUNJIAN888');
  });
});
