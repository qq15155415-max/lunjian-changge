import './styles.css';
import {
  APPEARANCE_ORDER,
  APPEARANCES,
  CHAPTERS,
  KIND_BADGE,
  SHOP_ITEMS,
  GEAR_SLOTS,
  realmFor,
  starterGear,
  RARITY_META,
  TOWN_LINES,
  SKILL_CATALOG,
  createMasters,
  isAnimatedSkill,
  pickTownHeroes,
  playerFighter,
  sectCrest,
  skillIcon,
} from './data';
import { autoFillBuild, categoryPill, isOffensiveSkill, slotAccepts } from './deck';
import { currencyBadge, silverIcon } from './currency';
import { drawMeleeSlashArc, isRangedVfx, resolveCombatVfxFamily } from './combatCanvasVfx';
import { STATUS_META, fighterGender, skillEffectSummary, statusColumnHtml, type StatusId } from './status';
import { bindAudioUnlock, isAudioEnabled, playChannelChime, playCombatVoice, playImpactSfx, playSwingWhoosh, playVictoryGong, preloadFightVoices, toggleAudio } from './audio/wuxiaAudio';
import {
  CHANNEL_ACTION_MS,
  COMBO_HOLD_MS,
  FORMATION_MS,
  HITSTOP_MS,
  MELEE_ACTION_MS,
  PASSIVE_ACTION_MS,
  PHASE_IMPACT_MS,
  PHASE_RETURN_MS,
  PHASE_SWING_MS,
  isChannelCast,
  isComboChain,
  isHeavyImpact,
  presentSidePopups,
  slashPaletteFor,
} from './combatChoreo';
import { moveBannerLabel } from './data/subMoves';
import { FORMATION_LIST, formationActiveBonus, formationMatchup } from './formations';
import { WULIN_SYSTEMS } from './data/wulinDatabase';
import {
  LAUNCH_CODES,
  POWER_MILESTONES,
  REALM_MILESTONES,
  SIGN_REWARDS,
  TRIAL_CHESTS,
  TRIAL_TASKS,
  buyHalfPriceBun,
  bumpLaunchCounter,
  canClaimSign,
  claimFirstLogin,
  claimLunjianReward,
  claimPowerMilestone,
  claimRealmMilestone,
  claimSignIn,
  claimSparReward,
  claimTrialChest,
  claimTrialTask,
  ensureLaunchState,
  exchangePullReward,
  freeTenPull,
  goldChoices,
  importOpponentCode,
  launchDay,
  launchPhase,
  purpleChoices,
  redChoices,
  redeemLaunchCode,
  taskProgress,
  trialPoints,
  unclaimedLaunchCount,
} from './launchEvents';
import { livingFighterHtml, setLivingFighterActionPose } from './components/LivingFighter';
import {
  actionPoseForPhase,
  combatPoseStyle,
  preloadFighterPoseImages,
} from './data/fighterPoses';
import { allSpriteSheetUrls, preloadSpriteSheets } from './data/fighterSprites';
import { bindPaintedCombatSprites, tickPaintedCombatSprites } from './spriteSheetAnimator';
import { drawCombatVfx, preloadCombatVfxTextures, type CombatVfxCue } from './combatCanvasVfx';
import {
  CLASSIC_SECTS,
  MERIDIANS,
  MERIDIAN_MAX,
  MERIDIAN_POS,
  PACK_ICON,
  PACK_META,
  SECT_QUESTS,
  SECT_SHOP,
  gearIcon,
  addPackItem,
  autoSortInventory,
  buySectGoods,
  canSmeltGear,
  smeltIdleGear,
  claimIdle,
  completeSectQuest,
  upgradeMeridian,
  enhanceCost,
  enhanceGear,
  joinSect,
  meridianCost,
  openChest,
  packCount,
  pendingIdle,
  refreshSectDay,
  useConsumable,
} from './systems';
import { PORTRAIT_CHOICES } from './story';
import { counterBanner, oddsFor, simulateCombat } from './combat';
import { MASTERS, loadState, resetSave, saveState } from './state';
import { TOWN_LANDMARKS, clampToPlaza, depthScale, spawnActors, stepActors, type TownActor } from './town25d';
import { drawAirMotes, makeAirMotes, stepAirMotes } from './spriteMesh';
import type { AppearanceId, AuraStyleId, BetMatch, ChestReward, CombatRound, Fighter, FrameId, GameState, GearSlot, MeridianId, OwnedSkill, PackKind, Screen, SectQuestId } from './types';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('missing #app');

let state: GameState = loadState();
let masters: Fighter[] = createMasters();
let selectedHero: Fighter | null = null;
let drawer: 'tavern' | 'bounty' | 'looks' | 'build' | 'shop' | null = null;
let inspect: Fighter | null = null;
let combatTimer: number | null = null;
let liveRound = 0;
let currentFoe: Fighter = masters.find((m) => m.appearance === 'monk') ?? masters[16];
let betMatch: BetMatch = makeMatch(masters[2], masters[19]);
let speechTick = 0;
let combatLogOpen = false;
let townActors: TownActor[] = [];
let townLoop = 0;
let pendingNpc: string | null = null;
let pendingLand: string | null = null;
let shopPick: string | null = null;
let previewFoe: Fighter | null = null;
let victoryOpen = false;
let studioTab: 'gear' | 'meridians' | 'looks' = 'gear';
let lunjianTab: 'arena' | 'betting' | 'shop' = 'arena';
let lastReward: { ingots: number; silver: number; exp: number; drop: string } | null = null;
let combatStrikeTimer: number | null = null;
let combatPhaseTimers: number[] = [];
let combatLoop = 0;
const townMotes = makeAirMotes(24);
const combatMotes = makeAirMotes(18);
let chestReward: ChestReward | null = null;
let selectedMeridian: MeridianId = 'baihui';
let idleTimer: number | null = null;
let packPick: PackKind | null = null;
let selectedSectFull = '華山派';
let itemInspect: { type: 'pack'; kind: PackKind } | { type: 'gear'; slot: GearSlot; bagId?: string } | null = null;
let packFilter: 'all' | 'consumable' | 'material' | 'gear' = 'all';
let libraryRarity: 'all' | 'white' | 'green' | 'blue' | 'purple' | 'gold' | 'red' | 'mythic' = 'all';
let launchOpen = false;
let launchTab: 'sign' | 'trial' | 'power' | 'lunjian' | 'cangjing' | 'gather' = 'sign';
let launchNotice = '';
let launchChoice = '';
let bagNotice = '';

let townHeroes = pickTownHeroes(masters);
const PORTRAIT_POOL = PORTRAIT_CHOICES;
const AURAS: Array<[AuraStyleId, string]> = [
  ['jianqi', '劍氣流雲'], ['lotus', '金蓮梵光'], ['violet', '紫霧幽蘭'],
  ['taiji', '太極清風'], ['maple', '赤紅楓葉'], ['frost', '霜雪寒芒'],
];
const FRAMES: Array<[FrameId, string]> = [
  ['jade', '白玉'], ['bronze', '青銅'], ['silver', '玄銀'], ['gold', '鎏金'], ['mythic', '神級動態龍紋框'], ['dragon', '宗師龍紋金框'],
];
const TITLES = ['論劍新秀', '江湖少俠', '無名劍客', '華山門人', '自在散人'];
let studioDraft = {
  name: state.playerName,
  title: state.playerTitle,
  portrait: state.portrait,
  appearance: state.appearance,
  hue: state.hue,
  auraStyle: state.auraStyle,
  frame: state.frame,
};
let combatTrigger: 'idle' | 'windup' | 'leap' | 'impact' | 'return' = 'idle';
let statusInspect: { side: 'left' | 'right'; id: StatusId } | null = null;
let combatActionStartedAt = 0;
let combatVfxCue: CombatVfxCue | null = null;
let combatOpenedAt = 0;
let combatFreeze: '' | 'formation' | 'melee' | 'calligraphy' | 'channel' | 'hitstop' = '';
let combatSpeed: 1 | 2 = 1;
let atbFillStartedAt = 0;

function makeMatch(left: Fighter, right: Fighter): BetMatch {
  const odds = oddsFor(left, right);
  return {
    id: `${left.id}-${right.id}`,
    left,
    right,
    oddsLeft: odds.oddsLeft,
    oddsRight: odds.oddsRight,
    counter: counterBanner(left, right),
  };
}

function persist(): void {
  saveState(state);
}

function setScreen(screen: Screen): void {
  if (screen !== 'combat') stopCombatPlayback();
  if (screen === 'analytics' && state.lastCombat) liveRound = state.lastCombat.rounds.length;
  state = { ...state, screen };
  persist();
  render();
}

function player(): Fighter {
  return playerFighter(state);
}

function panelHead(title: string, seal: string): string {
  return `<div class="panel-head"><h2>${title}</h2><span class="zhu">${seal}</span></div>`;
}

function eavesHtml(): string {
  return `<div class="eaves" aria-hidden="true"></div>`;
}

function skillHtml(skill: OwnedSkill, compact = false, extras: { assist?: boolean; casting?: boolean; deck?: boolean } = {}): string {
  const animated = isAnimatedSkill(skill);
  const pill = categoryPill(skill);
  const sparks = animated
    ? '<span class="sparks"><i style="left:8%;top:12%"></i><i style="left:82%;top:18%;animation-delay:.3s"></i><i style="left:18%;top:78%;animation-delay:.6s"></i><i style="left:76%;top:72%;animation-delay:.9s"></i></span>'
    : '';
  return `
    <div class="skill-card rarity-${skill.rarity} ${animated ? 'animated' : ''} ${extras.casting ? 'casting' : ''} ${extras.assist ? 'assist' : ''} ${extras.deck ? 'deck-slot' : ''}" data-skill="${skill.id}">
      <div class="skill-frame">
        <img src="${skillIcon(skill)}" alt="${skill.name}" />
        <span class="kind-badge pill-${pill.tone}">${extras.deck ? pill.label : (KIND_BADGE[skill.kind] ?? '武')}</span>
        <span class="lv-badge">${skill.level}</span>
        ${extras.assist ? '<span class="assist-badge">助</span>' : ''}
        ${extras.casting ? '<span class="cast-arrow" aria-hidden="true"><svg viewBox="0 0 22 16"><path d="M11 15 L1 2 H21 Z" fill="#ffe14a" stroke="#5a3208" stroke-width="1.2"/></svg></span>' : ''}
        ${sparks}
      </div>
      ${compact ? '' : `<div class="skill-meta" style="color:${RARITY_META[skill.rarity].color}">${skill.name}</div>${extras.deck ? '' : `<div class="skill-effect">${skillEffectSummary(skill)}</div>`}`}
    </div>
  `;
}

function playedRounds(): CombatRound[] {
  const rounds = state.lastCombat?.rounds ?? [];
  if (state.screen !== 'combat' || victoryOpen) return rounds;
  return rounds.slice(0, Math.max(0, liveRound));
}

function currentCombatRound(): CombatRound | undefined {
  const rounds = playedRounds();
  return rounds[rounds.length - 1];
}

function combatHp(side: 'left' | 'right', includeCurrent = combatTrigger === 'idle' || combatTrigger === 'impact' || combatTrigger === 'return'): number {
  const result = state.lastCombat;
  if (!result) return side === 'left' ? player().stats.hp : currentFoe.stats.hp;
  const rounds = includeCurrent ? playedRounds() : playedRounds().slice(0, -1);
  const last = rounds[rounds.length - 1];
  if (last) return side === 'left' ? (last.leftHp ?? result.left.stats.hp) : (last.rightHp ?? result.right.stats.hp);
  return side === 'left' ? result.left.stats.hp : result.right.stats.hp;
}

function visibleCombatRound(): CombatRound | undefined {
  const rounds = playedRounds();
  if (combatTrigger === 'windup' || combatTrigger === 'leap') return rounds[rounds.length - 2];
  return rounds[rounds.length - 1];
}

function combatStatuses(side: 'left' | 'right') {
  const last = visibleCombatRound();
  const list = side === 'left' ? last?.leftStatuses : last?.rightStatuses;
  return (list ?? []) as Array<{ id: StatusId; turns: number }>;
}

function masteryLayer(kind: string): number {
  return Math.max(0, ...state.library.filter((skill) => skill.kind === kind).map((skill) => skill.level));
}

function miniBuild(fighter: Fighter): string {
  return `<div class="mini-grid">${fighter.build.map((s) => skillHtml(s, true)).join('')}</div>`;
}

function topbar(): string {
  const p = player();
  return `
    <header class="topbar">
      <button class="portrait-btn frame-${state.frame}" data-act="studio" title="易容創角">
        <img src="${state.portrait}" alt="${p.name}" />
      </button>
      <div class="who">
        <strong>${p.name} · ${state.playerTitle}</strong>
        <span>${p.sect} · 戰力 ${p.power}</span>
      </div>
      <button class="dress-pill" data-act="studio">易容</button>
      <button class="audio-toggle ${isAudioEnabled() ? '' : 'off'}" data-act="toggle-audio" title="${isAudioEnabled() ? '關閉音效' : '開啟音效'}" aria-label="${isAudioEnabled() ? '關閉音效' : '開啟音效'}">${isAudioEnabled() ? '🔊' : '🔇'}</button>
      <div class="res">
        <div class="res-row">${currencyBadge('silver', state.silver)}${currencyBadge('ingot', state.ingots)}</div>
        <div class="res-row res-sub">論劍點數 ${state.duelPoints} · 聲望 ${state.fame}</div>
      </div>
    </header>
  `;
}

function nav(): string {
  const items: Array<[Screen, string]> = [
    ['town', '主城'],
    ['campaign', '歷練'],
    ['studio', '角色'],
    ['backpack', '背包'],
    ['library', '武庫'],
    ['tournament', '論劍'],
  ];
  const icons: Record<string, string> = {
    town: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 15 L16 6 L28 15 V27 H4 Z" fill="#8b2e1c"/><path d="M3 15 L16 5 L29 15" fill="none" stroke="#e2c48a" stroke-width="1.6"/><rect x="13" y="18" width="6" height="9" fill="#3a2216"/><path d="M7 15 H25" stroke="#f0d089" stroke-width="1.2"/></svg>',
    campaign: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 6 H14 V26 H8 Z" fill="#9f1d16"/><path d="M14 8 L26 12 L14 16 Z" fill="#d6b885"/><path d="M7 26 H16" stroke="#e2c48a" stroke-width="1.6"/><path d="M20 18 L26 26 M26 18 L20 26" stroke="#f6ead2" stroke-width="1.5"/></svg>',
    studio: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="11" r="5" fill="#d6b885"/><path d="M7 26 C8 18 24 18 25 26" fill="#8b2e1c"/><path d="M10 26 H22" stroke="#e2c48a" stroke-width="1.4"/></svg>',
    backpack: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="12" width="18" height="14" rx="2" fill="#6b4423" stroke="#e2c48a"/><path d="M12 12 V9 H20 V12" fill="none" stroke="#d6b885" stroke-width="1.6"/><path d="M7 17 H25" stroke="#f0d089" stroke-width="1.2"/></svg>',
    library: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="6" width="18" height="20" rx="2" fill="#3a2216" stroke="#e2c48a"/><path d="M11 11 H21 M11 15 H21 M11 19 H18" stroke="#c9a15b" stroke-width="1.4"/><circle cx="22" cy="22" r="3" fill="#f0d089"/></svg>',
    tournament: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24 L16 6 L26 24 Z" fill="#3f4a38"/><path d="M16 8 V24" stroke="#f0d089" stroke-width="1.6"/><path d="M12 18 H20" stroke="#f6ead2" stroke-width="1.4"/></svg>',
  };
  const active = state.screen === 'betting' || state.screen === 'arena' ? 'tournament' : state.screen === 'sect' ? 'town' : state.screen;
  return `<nav class="nav nav6">${items.map(([id, label]) => `<button class="${active === id ? 'active' : ''}" data-screen="${id}">${icons[id]}<span>${label}</span></button>`).join('')}</nav>`;
}

function ensureTownActors(): void {
  if (townActors.length) return;
  townHeroes = pickTownHeroes(masters);
  townActors = spawnActors(
    { name: state.playerName, sprite: APPEARANCES[state.appearance].sprite, filter: 'sepia(0.1) saturate(0.9)', scale: 1 },
    townHeroes.map((hero) => ({
      id: hero.id,
      name: hero.name,
      sprite: APPEARANCES[hero.appearance].sprite,
      filter: hero.filter,
      scale: hero.spriteScale,
    })),
  );
}

function townView(): string {
  ensureTownActors();
  const speaker = townActors.filter((actor) => actor.npc)[speechTick % Math.max(1, townHeroes.length)];
  return `
    <section class="town town-25d" data-view="town">
      ${eavesHtml()}
      <div class="town-stage" data-town-stage>
        <img class="town-map" src="./assets/town/town_25d_map.jpg" alt="江南主城" />
        <canvas class="town-fx town-fx-back" data-town-fx-back></canvas>
        ${TOWN_LANDMARKS.map((lm) => `<button class="landmark" style="left:${lm.x}%;top:${lm.y}%" data-land="${lm.id}"><span class="plaque">${lm.label}</span></button>`).join('')}
        ${townActors.map((actor) => `
          <button class="town-actor ${actor.npc ? 'npc' : 'hero'} ${actor.walking ? 'walking' : ''}" data-actor="${actor.id}" style="left:${actor.x}%;top:${actor.y}%;z-index:${20 + Math.round(actor.y)}">
            ${speaker && actor.id === speaker.id ? `<span class="bubble">${TOWN_LINES[speechTick % TOWN_LINES.length]}</span>` : ''}
            ${livingFighterHtml({
              src: actor.sprite,
              facing: actor.facing,
              pose: actor.walking ? 'walk' : 'idle',
              alt: actor.name,
              scale: depthScale(actor.y) * actor.scale,
              filter: actor.filter,
              className: 'town-sprite',
            })}
            <span class="nameplate">${actor.name}</span>
          </button>
        `).join('')}
        <canvas class="town-fx town-fx-front" data-town-fx-front></canvas>
        <button class="launch-banner" data-act="open-launch" type="button">
          <b>開服慶典</b>
          <span>開服慶典・江湖告示牌</span>
          ${unclaimedLaunchCount(state) ? `<i class="launch-dot">${unclaimedLaunchCount(state)}</i>` : ''}
        </button>
      </div>
      ${launchOpen ? launchFestivalHtml() : ''}
    </section>
  `;
}

function launchFestivalHtml(): string {
  const ready = ensureLaunchState(state);
  const launch = ready.launch;
  const day = launch ? launchDay(launch) : 1;
  const phase = launch ? launchPhase(launch) : 'active';
  const tabs: Array<[typeof launchTab, string]> = [
    ['sign', '七日簽到'],
    ['trial', '七日試煉'],
    ['power', '戰力閱歷'],
    ['lunjian', '論劍大會'],
    ['cangjing', '藏經閣'],
    ['gather', '俠客集結'],
  ];
  return `
    <div class="launch-modal" data-launch-modal>
      <div class="launch-panel">
        <div class="launch-head">
          <strong>開服慶典</strong>
          <small>第 ${day} 日 · ${phase === 'active' ? '七日主活動' : phase === 'grace' ? '領獎寬限期' : '已結束'} · 可領 ${unclaimedLaunchCount(ready)}</small>
          <button class="ghost" data-act="close-launch">關閉</button>
        </div>
        <div class="launch-tabs">
          ${tabs.map(([id, label]) => `<button class="${launchTab === id ? 'primary' : 'ghost'}" data-launch-tab="${id}">${label}</button>`).join('')}
        </div>
        ${launchNotice ? `<p class="launch-notice">${launchNotice}</p>` : ''}
        <div class="launch-body">${launchTabBody(ready)}</div>
      </div>
    </div>
  `;
}

function launchTabBody(ready: typeof state): string {
  const launch = ready.launch;
  if (!launch) return '<p class="muted">建立角色後開啟開服慶典。</p>';
  if (launchTab === 'sign') {
    return SIGN_REWARDS.map((row) => `
      <div class="launch-card">
        <b>第 ${row.day} 日 · ${row.title}</b>
        <span>${row.note} · 元寶 ${row.ingots}</span>
        ${row.day === 1 || row.day === 6 || row.day === 7 ? `<select data-launch-choice="${row.day}">${(row.day === 1 ? purpleChoices() : row.day === 6 ? goldChoices() : redChoices()).map((skill) => `<option value="${skill.id}" ${launchChoice === skill.id ? 'selected' : ''}>${skill.name}</option>`).join('')}</select>` : ''}
        <button class="primary" data-claim-sign="${row.day}" ${canClaimSign(ready, row.day) ? '' : 'disabled'}>${launch.signClaimed.includes(row.day) ? '已領' : '領取／補簽'}</button>
      </div>
    `).join('');
  }
  if (launchTab === 'trial') {
    const points = trialPoints(launch);
    return `
      <p class="muted">試煉積分 ${points} · 第 8～14 日仍可補做。</p>
      ${TRIAL_TASKS.map((task) => `
        <div class="launch-card">
          <b>第 ${task.day} 日 · ${task.name}</b>
          <span>進度 ${Math.min(task.need, taskProgress(ready, task))}/${task.need} · ${task.points} 分</span>
          <button class="primary" data-claim-trial="${task.id}" ${launch.trialDone.includes(task.id) ? 'disabled' : ''}>${launch.trialDone.includes(task.id) ? '已領' : '領取'}</button>
        </div>
      `).join('')}
      <div class="launch-card">
        <b>階段寶箱</b>
        ${TRIAL_CHESTS.map((chest) => `<button class="ghost" data-claim-chest="${chest.points}" ${launch.trialChests.includes(chest.points) ? 'disabled' : ''}>${chest.points}分</button>`).join('')}
      </div>
      <button class="primary" data-act="buy-bun">半價體力包子 · 銀兩 500</button>
    `;
  }
  if (launchTab === 'power') {
    const power = player().power;
    return `
      <p class="muted">當前戰力 ${power} · 閱歷 ${ready.realmExp}</p>
      ${POWER_MILESTONES.map((row) => `
        <div class="launch-card">
          <b>戰力 ${row.power.toLocaleString('zh-Hant')}</b>
          <span>${row.note} · 元寶 ${row.ingots}</span>
          <button class="primary" data-claim-power="${row.power}" ${launch.powerClaimed.includes(row.power) ? 'disabled' : ''}>領取</button>
        </div>
      `).join('')}
      ${REALM_MILESTONES.map((row) => `
        <div class="launch-card">
          <b>閱歷 ${row.exp}</b>
          <span>元寶 ${row.ingots}</span>
          <button class="primary" data-claim-realm="${row.exp}" ${launch.realmClaimed.includes(row.exp) ? 'disabled' : ''}>領取</button>
        </div>
      `).join('')}
    `;
  }
  if (launchTab === 'lunjian') {
    return `
      <p class="muted">開服期間華山論劍獎勵加倍，押中高倍可領爆冷寶箱。第 7 晚與第 14 晚另有大會賞賜。</p>
      <button class="primary" data-claim-lunjian="buff">領取論劍雙倍犒賞</button>
      <button class="ghost" data-claim-lunjian="upset">50倍爆冷寶箱</button>
      <button class="ghost" data-claim-lunjian="night7">第 7 晚大會</button>
      <button class="ghost" data-claim-lunjian="night14">第 14 晚總決賽</button>
      <button class="primary" data-screen="tournament">前往華山論劍</button>
    `;
  }
  if (launchTab === 'cangjing') {
    return `
      <p class="muted">開服七日每日免費十連 · 保底 ${launch.pity}/30 · 積分 ${launch.pullPoints}</p>
      <button class="primary" data-act="free-pull">每日免費十連</button>
      <div class="launch-card">
        <b>積分兌換</b>
        <button class="ghost" data-exchange="gold">金色武學 · 25</button>
        <button class="ghost" data-exchange="red">紅色武學 · 40</button>
        <select data-formation-pick>${FORMATION_LIST.map((item) => `<option value="${item.name}">${item.name}</option>`).join('')}</select>
        <button class="ghost" data-exchange="formation">陣法書 · 20</button>
      </div>
    `;
  }
  return `
    <p class="muted">可測試禮包碼：${Object.keys(LAUNCH_CODES).join('、')}</p>
    <div class="launch-card">
      <b>江湖召集令</b>
      <button class="primary" data-act="first-login" ${launch.firstLoginClaimed ? 'disabled' : ''}>${launch.firstLoginClaimed ? '已領首登禮' : '領取首登禮'}</button>
    </div>
    <div class="launch-card">
      <b>禮包碼</b>
      <input id="launch-code" maxlength="16" placeholder="輸入 LUNJIAN888" />
      <button class="primary" data-act="redeem-code">兌換</button>
    </div>
    <div class="launch-card">
      <b>我的對手碼 ${launch.myCode}</b>
      <input id="opponent-code" maxlength="8" placeholder="匯入 XK-1234" />
      <button class="ghost" data-act="import-code">匯入對手碼</button>
      <button class="primary" data-act="claim-spar">領取切磋禮</button>
    </div>
  `;
}

function shopPanel(): string {
  return `
    <div class="shop-panel" data-view="shop">
      <h3>珍寶商城</h3>
      <p class="muted currency-line">${currencyBadge('ingot', state.ingots)} · 論劍點數 ${state.duelPoints}</p>
      <div class="shop-list">
        ${SHOP_ITEMS.map((item) => `
          <button class="shop-item ${state.inventory.includes(item.id) ? 'owned' : ''}" data-shop="${item.id}">
            <strong>${item.name}</strong>
            <span>${item.costIngots ? currencyBadge('ingot', item.costIngots) : `${item.costPoints} 論劍點數`}</span>
            <em>${item.desc}</em>
            <b>${state.inventory.includes(item.id) ? '已購' : '購買'}</b>
          </button>
        `).join('')}
      </div>
      ${shopPick === 'pill' ? `<div class="shop-pick">${state.build.map((skill, i) => `<button data-pill="${i}">${skill.name} Lv.${skill.level}</button>`).join('')}</div>` : ''}
    </div>
  `;
}

function filteredLibrary(): OwnedSkill[] {
  if (libraryRarity === 'all') return state.library;
  return state.library.filter((skill) => skill.rarity === libraryRarity);
}

function libraryView(): string {
  const p = player();
  return `
    <section class="panel library-panel" data-view="library">
      ${eavesHtml()}
      ${panelHead('六格配招 · 武庫', '武')}
      <div class="power-board">
        <div class="power-main">
          <small>當前戰力</small>
          <strong>${p.power}</strong>
        </div>
        <div class="core-attrs">
          <span>攻擊 <b>${p.stats.atk}</b></span>
          <span>防禦 <b>${p.stats.def}</b></span>
          <span>生命 <b>${p.stats.hp}</b></span>
          <span>內力 <b>${p.stats.mp}</b></span>
        </div>
        <div class="mastery-layers">
          <span>拳 ${masteryLayer('fist')}層</span>
          <span>刀 ${masteryLayer('blade')}層</span>
          <span>劍 ${masteryLayer('sword')}層</span>
          <span>奇 ${masteryLayer('qimen')}層</span>
        </div>
      </div>
      <div class="deck-equip" data-deck-equip>
        <div class="deck-group">
          <h3>出招外功 (4)</h3>
          <p class="muted">出招外功 4 格 · 僅此四門進入攻擊輪轉</p>
          <div class="skill-grid six-grid outer-grid">
            ${state.build.slice(0, 4).map((skill, i) => `<button class="slot-btn" data-slot="${i}">${skillHtml(skill, false, { deck: true })}</button>`).join('')}
          </div>
        </div>
        <div class="deck-group split-passives">
          <div>
            <h3>身法輕功 (1)</h3>
            <p class="muted">身法輕功 1 格 · 被動加速與閃避，不出招</p>
            <button class="slot-btn" data-slot="4">${skillHtml(state.build[4], false, { deck: true })}</button>
          </div>
          <div>
            <h3>運功內功 (1)</h3>
            <p class="muted">運功內功 1 格 · 被動回內護盾提氣，永不攻擊</p>
            <button class="slot-btn" data-slot="5">${skillHtml(state.build[5], false, { deck: true })}</button>
          </div>
        </div>
      </div>
      <div class="sub-attrs">
        <span>命中 ${p.stats.hit}</span>
        <span>閃避 ${p.stats.dodge}</span>
        <span>連擊 ${p.stats.combo}</span>
        <span>暴擊 ${p.stats.crit}</span>
        <span>聚氣 ${p.stats.qi}</span>
        <span>調息 ${Math.round(p.stats.mp / 36)}</span>
      </div>
      <div class="actions">
        <button class="primary" data-act="break150">突破至 150 級</button>
        <button class="primary" data-act="custom">自創功法</button>
      </div>
      <h3>陣法</h3>
      <div class="formation-switch" data-formation-switch>
        ${FORMATION_LIST.map((item) => `<button class="${state.formationId === item.name ? 'primary' : 'ghost'}" data-formation="${item.name}">${item.name}</button>`).join('')}
      </div>
      <p class="muted">當前陣法：${state.formationId} ${state.formationLevel}級 · ${formationActiveBonus(state.formationId, state.formationLevel)}</p>
      <h3>武學庫</h3>
      <div class="pack-tabs library-filters">
        ${['all', 'white', 'green', 'blue', 'purple', 'gold', 'red', 'mythic'].map((rarity) => `<button class="${libraryRarity === rarity ? 'on' : ''}" data-library-rarity="${rarity}">${rarity === 'all' ? '全部' : RARITY_META[rarity as keyof typeof RARITY_META].label}</button>`).join('')}
      </div>
      <div class="skill-grid" data-library-grid>
        ${filteredLibrary().map((skill) => skillHtml(skill)).join('')}
      </div>
    </section>
  `;
}

function lunjianTabs(): string {
  return `<div class="studio-tabs">
    <button class="${lunjianTab === 'arena' ? 'primary' : 'ghost'}" data-lunjian-tab="arena">論劍</button>
    <button class="${lunjianTab === 'betting' ? 'primary' : 'ghost'}" data-lunjian-tab="betting">押注</button>
    <button class="${lunjianTab === 'shop' ? 'primary' : 'ghost'}" data-lunjian-tab="shop">商城</button>
  </div>`;
}

function tournamentView(): string {
  if (lunjianTab === 'betting') return bettingView();
  if (lunjianTab === 'shop') {
    return `<section class="panel" data-view="shop">${lunjianTabs()}${shopPanel()}</section>`;
  }
  return `
    <section class="panel" data-view="tournament" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${lunjianTabs()}
      ${panelHead('華山論劍', '論')}
      <p class="muted">五十位高手各有形貌，點選即可約戰。</p>
      <div class="skill-grid">
        ${masters.slice(0, 12).map((m) => `
          <button class="foe-card" data-fight="${m.id}">
            <span class="mini-face" style="width:64px;height:64px;margin:0 auto 6px"><img src="${m.portrait}" alt="${m.name}" /></span>
            <div>${m.name}</div>
            <div class="muted">${m.sect} · ${m.power}</div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function bettingView(): string {
  const m = betMatch;
  return `
    <section class="panel" data-view="betting" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${lunjianTabs()}
      ${eavesHtml()}
      ${panelHead('助威押注', '賭')}
      <div class="vs">
        <div>
          <div class="mini-face"><img src="${m.left.portrait}" alt="${m.left.name}" /></div>
          <div>${m.left.name}</div>
          <div class="muted">${sectCrest(m.left.sectIndex, m.left.sect)} ${m.left.sect} · ${m.left.power}</div>
          <div class="odds">${m.oddsLeft.toFixed(2)} 倍</div>
        </div>
        <div>VS</div>
        <div>
          <div class="mini-face"><img src="${m.right.portrait}" alt="${m.right.name}" /></div>
          <div>${m.right.name}</div>
          <div class="muted">${sectCrest(m.right.sectIndex, m.right.sect)} ${m.right.sect} · ${m.right.power}</div>
          <div class="odds">${m.oddsRight.toFixed(2)} 倍</div>
        </div>
      </div>
      <div class="banner">${m.counter}</div>
      <div class="row">
        <div style="flex:1"><h3>${m.left.name} 六格</h3>${miniBuild(m.left)}</div>
        <div style="flex:1"><h3>${m.right.name} 六格</h3>${miniBuild(m.right)}</div>
      </div>
      <div class="actions">
        ${[10, 30, 80, 200].map((n) => `<button class="chip" data-chip="${n}">${currencyBadge('ingot', n)}</button>`).join('')}
        <button class="primary" data-act="open-shop">珍寶商城</button>
      </div>
      <div class="actions">
        <button class="primary" data-bet="left">押 ${m.left.name}</button>
        <button class="primary" data-bet="right">押 ${m.right.name}</button>
        <button class="ghost" data-act="resolve-bet">開盤結算</button>
        <button class="ghost" data-act="new-match">換一場</button>
      </div>
      <p class="muted currency-line">${state.pendingBet ? `已押 ${currencyBadge('ingot', state.pendingBet.amount)}，賠率 ${state.pendingBet.odds.toFixed(2)}` : '請先選擇押注金額與對象。'}</p>
      ${shopPanel()}
    </section>
  `;
}

function combatMp(side: 'left' | 'right'): number {
  const result = state.lastCombat;
  const fighter = side === 'left' ? (result?.left ?? player()) : (result?.right ?? currentFoe);
  const last = visibleCombatRound();
  if (last) return side === 'left' ? (last.leftMp ?? fighter.stats.mp) : (last.rightMp ?? fighter.stats.mp);
  return fighter.stats.mp;
}

function skillKindForRound(round: CombatRound, fighter: Fighter): string | undefined {
  return fighter.build.find((skill) => skill.id === round.skillId || skill.name === round.skillName)?.kind;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char] ?? char));
}

function roundSkill(round: CombatRound): { id: string; name: string; kind?: string } {
  const fighter = round.actor === 'left' ? (state.lastCombat?.left ?? player()) : (state.lastCombat?.right ?? currentFoe);
  return { id: round.skillId, name: round.skillName, kind: skillKindForRound(round, fighter) };
}

function previousCombatRound(): CombatRound | undefined {
  const rounds = playedRounds();
  return rounds[rounds.length - 2];
}

function combatFxHtml(round: CombatRound | undefined, side: 'left' | 'right', show: boolean): string {
  if (!show || !round) return '';
  const view = presentSidePopups(round.popups, side);
  const brushes = view.callouts.length
    ? `<div class="brush-popups ${side}">${view.callouts.map((column) => `<div class="brush-col"><i class="brush-ribbon" aria-hidden="true"></i><b>${column.map((word) => escapeHtml(word)).join('')}</b></div>`).join('')}</div>`
    : '';
  const numbers = view.numbers.map((item, index) => `<div class="dmg-pop floater tone-${item.tone}" style="bottom:${16 + index * 7}%">${escapeHtml(item.text)}</div>`).join('');
  return `${brushes}${numbers}`;
}

function fighterBlock(fighter: Fighter, side: 'left' | 'right'): string {
  const facing = side === 'left' ? 'right' : 'left';
  const last = currentCombatRound();
  const acting = Boolean(last) && combatTrigger !== 'idle';
  const attacking = acting && last?.actor === side;
  const passive = Boolean(last?.passive);
  const hit = Boolean(acting && last && last.damage > 0 && last.actor !== side && (combatTrigger === 'impact' || combatTrigger === 'return'));
  const skill = last ? roundSkill(last) : null;
  const channel = Boolean(attacking && skill && !passive && isChannelCast(skill));
  const melee = Boolean(attacking && skill && !channel && !passive);
  const chain = melee && isComboChain(last, previousCombatRound());
  const hold = melee && Boolean(last?.combo);
  const heavy = hit && last ? isHeavyImpact(last, fighter.stats.hp) : false;
  const flashHold = hit && (combatFreeze === 'melee' || combatFreeze === 'calligraphy');
  const pose = attacking ? 'attack' : hit ? 'hit' : 'idle';
  const style = skill ? combatPoseStyle(skill) : 'melee';
  const actionPose = actionPoseForPhase(style, combatTrigger, Boolean(attacking));
  const showFx = Boolean(acting && last && (combatTrigger === 'impact' || combatTrigger === 'return' || combatFreeze === 'melee' || combatFreeze === 'calligraphy'));
  return `
    <div class="fighter ${side} ${melee ? `striking melee-dash phase-${combatTrigger}` : ''} ${channel ? `striking channeling phase-${combatTrigger}` : ''} ${passive && attacking ? `passive-proc ${last?.passive}` : ''} ${chain ? 'combo-chain' : ''} ${hold ? 'combo-hold' : ''} ${hit ? 'recoil' : ''} ${heavy ? 'heavy' : ''} ${flashHold ? 'hit-flash-hold' : ''}" data-side="${side}" data-appearance="${fighter.appearance}">
      <span class="foot-aura ${side === 'left' ? 'aura-blue' : 'aura-jade'} ${channel ? 'channel-pulse' : ''} ${passive && attacking && last?.passive === 'neigong' ? 'inner-aura' : ''} ${passive && attacking && last?.passive === 'qinggong' ? 'light-aura' : ''}" aria-hidden="true"></span>
      <div class="fighter-body">
        <span class="dust-puff" aria-hidden="true"></span>
        <span class="hit-burst" aria-hidden="true"></span>
        ${livingFighterHtml({
          src: APPEARANCES[fighter.appearance].sprite,
          facing,
          pose,
          alt: fighter.name,
          scale: 1,
          filter: fighter.filter,
          combatPoses: true,
          actionPose: hit ? 'idle' : actionPose,
          afterimagePose: style === 'cast' ? 'cast' : 'attack',
        })}
      </div>
      ${combatFxHtml(last, side, showFx)}
    </div>
  `;
}

function hudSide(fighter: Fighter, side: 'left' | 'right'): string {
  const hp = combatHp(side);
  const maxHp = fighter.stats.hp;
  const mp = combatMp(side);
  const maxMp = fighter.stats.mp;
  const last = visibleCombatRound();
  const atb = last ? (side === 'left' ? (last.leftQi ?? 38) : (last.rightQi ?? 38)) : 38;
  return `
    <div class="hud-side ${side}">
      <div class="hud-face-wrap">
        <div class="hud-face"><img src="${fighter.portrait}" alt="${fighter.name}" /></div>
      </div>
      <div class="hud-bars">
        <div class="gauge hp" title="生命"><i style="width:${Math.max(0, (hp / maxHp) * 100)}%"></i><span>${hp}/${maxHp}</span></div>
        <div class="gauge qi" title="內力"><i style="width:${Math.max(0, (mp / maxMp) * 100)}%"></i><span>${mp}/${maxMp}</span></div>
        <div class="gauge act" title="聚氣" data-atb="${side}"><i style="width:${atb}%"></i></div>
      </div>
    </div>
  `;
}

function combatTrayHtml(castingId?: string): string {
  const last = currentCombatRound();
  const actingOuter = Boolean(last && !last.passive && last.actor === 'left' && combatTrigger !== 'idle');
  return Array.from({ length: 6 }, (_, index) => {
    const skill = state.build[index];
    if (!skill) {
      return `
        <div class="skill-card empty-slot" data-slot="${index}">
          <div class="skill-frame walnut"><b>${index + 1}</b><em>普通攻擊</em></div>
          <div class="skill-meta">普通攻擊</div>
        </div>
      `;
    }
    const casting = Boolean(actingOuter && castingId === skill.id && isOffensiveSkill(skill));
    return skillHtml(skill, false, { casting, deck: true });
  }).join('');
}

function combatView(): string {
  const result = state.lastCombat;
  const left = result?.left ?? player();
  const right = result?.right ?? currentFoe;
  const last = currentCombatRound();
  const roundNo = last?.round ?? 1;
  const family = last && combatTrigger !== 'idle' ? resolveCombatVfxFamily({ id: last.skillId, name: last.skillName }) : '';
  const ranged = family ? isRangedVfx(family) : false;
  const chapter = CHAPTERS.find((c) => c.id === right.chapterId) ?? CHAPTERS.find((c) => {
    const foeIndex = masters.findIndex((m) => m.id === right.id);
    return foeIndex >= c.start && foeIndex < c.start + c.count;
  }) ?? CHAPTERS[5];
  const modeLabel = right.chapterId ? '劇情對戰' : '江湖切磋';
  const formation = result?.formation ?? (() => {
    const matchup = formationMatchup(left, right);
    return { ours: matchup.ours.name, theirs: matchup.theirs.name, emblem: matchup.ours.emblem, lines: matchup.lines, bonusPct: matchup.bonusPct, relation: matchup.relation };
  })();
  const formationElapsed = combatOpenedAt ? Math.max(0, performance.now() - combatOpenedAt) : FORMATION_MS;
  const showFormation = combatFreeze === 'formation' || (combatOpenedAt > 0 && formationElapsed < FORMATION_MS && !victoryOpen);
  const inspect = statusInspect ? STATUS_META[statusInspect.id] : null;
  const banner = last && combatTrigger !== 'idle' && !last.passive ? moveBannerLabel({ id: last.skillId, name: last.skillName }, Math.max(0, last.round - 1)) : '';
  return `
    <section class="combat-panel" data-view="combat">
      <div class="combat-tools">
        <button class="speed-toggle" data-act="toggle-speed" aria-label="戰鬥速度">${combatSpeed}x</button>
        <button class="audio-toggle combat-audio ${isAudioEnabled() ? '' : 'off'}" data-act="toggle-audio" title="${isAudioEnabled() ? '關閉音效' : '開啟音效'}" aria-label="${isAudioEnabled() ? '關閉音效' : '開啟音效'}">${isAudioEnabled() ? '🔊' : '🔇'}</button>
      </div>
      <div class="vs-hud">
        ${hudSide(left, 'left')}
        <div class="round-diamond"><b>${roundNo}</b></div>
        ${hudSide(right, 'right')}
      </div>
      <div class="arena combat-arena ${ranged ? 'ranged-cast' : ''}" data-combat-phase="${combatTrigger}" data-freeze="${combatFreeze}" data-vfx-family="${family}" data-skill-name="${last && combatTrigger !== 'idle' ? last.skillName : ''}" data-crit="${last?.crit ? '1' : '0'}" data-trigger="${last?.combo ? 'combo' : last?.counter ? 'counter' : last?.dodge ? 'dodge' : last?.lifesteal ? 'lifesteal' : last?.immune?.length ? 'immune' : ''}" style="background-image:url('${chapter.map}')">
        <canvas class="combat-fx combat-fx-back" data-combat-fx-back></canvas>
        ${showFormation ? `<div class="formation-popup" style="animation-delay:-${combatFreeze === 'formation' ? 0 : formationElapsed}ms">
          <div class="formation-emblem"><img src="${left.portrait}" alt="" /></div>
          <div class="formation-title">陣法</div>
          <p>${formation.lines[0]}</p>
          <p>${formation.lines[1]}</p>
        </div>` : ''}
        ${statusColumnHtml(combatStatuses('left'), 'left')}
        ${statusColumnHtml(combatStatuses('right'), 'right')}
        ${inspect ? `<div class="status-readout edge">${inspect.name} · ${inspect.desc}</div>` : ''}
        ${fighterBlock(left, 'left')}
        ${fighterBlock(right, 'right')}
        ${banner ? `<div class="move-banner from-${last!.actor}"><span>${banner}</span></div>` : ''}
        <canvas class="combat-fx combat-vfx" data-combat-vfx></canvas>
        <div class="ink-seam" aria-hidden="true">
          <svg viewBox="0 0 390 54" preserveAspectRatio="none">
            <path d="M0 30 C28 10 54 42 86 24 C118 8 146 40 180 22 C214 6 246 38 280 20 C314 4 348 36 390 18 L390 54 L0 54 Z" fill="#16100c"/>
            <path d="M0 34 C36 18 62 44 98 28 C132 14 164 42 198 26 C236 10 268 40 308 24 C340 12 364 34 390 22" fill="none" stroke="rgba(214,184,133,0.18)" stroke-width="1.4"/>
          </svg>
        </div>
        <button class="skip-btn" data-act="to-analytics" aria-label="跳過"><i class="skip-runner" aria-hidden="true"></i><span>跳過</span></button>
        <canvas class="combat-fx combat-fx-front" data-combat-fx-front></canvas>
      </div>
      ${combatLogOpen ? `<div class="timeline log-drawer">
        ${right.preBattle ? `<p>${right.preBattle}</p>` : ''}
        ${(result?.rounds ?? []).map((r) => `<p>${r.text}</p>`).join('') || '<p class="muted">雙方抱拳，論劍開始。</p>'}
      </div>` : ''}
      <div class="tray tray-6">
        ${combatTrayHtml(last && combatTrigger !== 'idle' ? last.skillId : undefined)}
      </div>
    </section>
  `;
}

function analyticsView(): string {
  const result = state.lastCombat;
  if (!result) {
    return `<section class="panel" data-view="analytics" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.82), rgba(16,10,8,0.94)), url('./assets/bg_huashan_arena.jpg')">${panelHead('戰鬥解析', '析')}<p>尚無戰報。</p><button class="primary" data-screen="town">返回主城</button></section>`;
  }
  const win = result.winner === 'left';
  const stats: Array<[string, number, number]> = [
    ['攻擊', result.left.stats.atk, result.right.stats.atk],
    ['防禦', result.left.stats.def, result.right.stats.def],
    ['生命', result.left.stats.hp, result.right.stats.hp],
    ['內力', result.left.stats.mp, result.right.stats.mp],
    ['聚氣', result.left.stats.qi, result.right.stats.qi],
    ['命中', result.left.stats.hit, result.right.stats.hit],
    ['閃避', result.left.stats.dodge, result.right.stats.dodge],
    ['暴擊', result.left.stats.crit, result.right.stats.crit],
    ['連擊', result.left.stats.combo, result.right.stats.combo],
  ];
  return `
    <section class="panel" data-view="analytics" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.82), rgba(16,10,8,0.94)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('戰鬥解析', '析')}
      <div class="seal">
        <div class="stamp">${win ? '勝' : '敗'}</div>
        <div class="vs" style="margin-top:10px">
          <div>
            <div class="mini-face"><img src="${result.left.portrait}" alt="${result.left.name}" /></div>
            <div>${result.left.name}</div>
            <div class="muted">${result.left.sect} · 當前戰力 ${result.left.power}</div>
          </div>
          <div>VS</div>
          <div>
            <div class="mini-face"><img src="${result.right.portrait}" alt="${result.right.name}" /></div>
            <div>${result.right.name}</div>
            <div class="muted">${result.right.sect} · 當前戰力 ${result.right.power}</div>
          </div>
        </div>
      </div>
      <h3>雙方核心屬性對比</h3>
      ${stats.map(([label, l, r]) => {
        const max = Math.max(l, r, 1);
        return `<div class="stat-row"><span>${l}</span><div><div class="muted" style="text-align:center">${label}</div><div class="bar"><b class="l" style="width:${(l / max) * 50}%"></b><b class="r" style="width:${(r / max) * 50}%"></b></div></div><span>${r}</span></div>`;
      }).join('')}
      <h3>武學傷害佔比</h3>
      ${result.leftDamage.filter((r) => r.damage > 0).map((row) => `
        <div class="dmg-row">
          ${skillHtml({ id: row.skillId, name: row.name, kind: row.kind, rarity: row.rarity, power: 0, desc: '', icon: state.library.find((s) => s.id === row.skillId)?.icon || './assets/skills/skill_01.jpg', level: row.level }, true)}
          <div>
            <div>${row.name} · ${row.share}% ${row.crits ? `<span class="badge">暴擊 ${row.crits}</span>` : ''} ${row.combos ? `<span class="badge">連擊 ${row.combos}</span>` : ''}</div>
            <div class="dmg-bar"><i style="width:${row.share}%"></i></div>
          </div>
        </div>
      `).join('')}
      <div class="banner">${result.diagnosis}<br/>${result.advice}</div>
      <div class="actions"><button class="primary" data-act="rebuild">一鍵改招</button></div>
      <h3>逐回合捲軸</h3>
      <div class="timeline">
        ${result.rounds.map((r) => `<p>第${r.round}回合 · ${r.text}</p>`).join('')}
      </div>
      <div class="actions" style="padding-bottom:24px">
        <button class="primary" data-screen="town">返回主城</button>
      </div>
    </section>
  `;
}

function characterTabs(): string {
  return `<div class="studio-tabs">
    <button class="${studioTab === 'gear' ? 'primary' : 'ghost'}" data-studio-tab="gear">角色裝備</button>
    <button class="${studioTab === 'meridians' ? 'primary' : 'ghost'}" data-studio-tab="meridians">經脈衝穴</button>
    <button class="${studioTab === 'looks' ? 'primary' : 'ghost'}" data-studio-tab="looks">易容創角</button>
  </div>`;
}

function meridiansPanel(): string {
  const p = player();
  const node = MERIDIANS.find((item) => item.id === selectedMeridian) ?? MERIDIANS[0];
  const tier = state.meridians[node.id] ?? 0;
  const cost = meridianCost(tier);
  return `
    <section class="panel gear-panel" data-view="meridians">
      ${panelHead('經脈衝穴', '脈')}
      ${characterTabs()}
      <div class="meridian-board">
        <img class="meridian-body" src="./assets/ui/meridian_body_bg.jpg" alt="經脈人體圖" />
        ${MERIDIANS.map((item) => {
          const pos = MERIDIAN_POS[item.id] ?? [50, 50];
          const lv = state.meridians[item.id] ?? 0;
          return `<button class="meridian-orb ${selectedMeridian === item.id ? 'on' : ''} ${lv ? 'lit' : ''}" data-meridian="${item.id}" style="left:${pos[0]}%;top:${pos[1]}%"><b>${item.name}</b><small>${lv}/${MERIDIAN_MAX}</small></button>`;
        }).join('')}
      </div>
      <div class="meridian-detail">
        <strong>${node.name}</strong>
        <p class="muted">${node.hint} · 每重 +${node.perTier} ${node.stat === 'hp' ? '生命' : node.stat === 'mp' ? '內力' : node.stat === 'atk' ? '攻擊' : node.stat === 'def' ? '防禦' : node.stat === 'qi' ? '聚氣' : '暴擊'}</p>
        <p class="currency-line">當前 ${tier} 重 ${tier >= MERIDIAN_MAX ? '· 已圓滿' : `· 下一重需閱歷 ${cost.exp}、${currencyBadge('silver', cost.silver)}`}</p>
        <button class="primary" data-act="upgrade-meridian" ${tier >= MERIDIAN_MAX ? 'disabled' : ''}>衝穴</button>
      </div>
      <div class="gear-stats">
        <div><small>當前戰力</small><strong>${p.power}</strong></div>
        <div><small>閱歷</small><strong>${state.realmExp}</strong></div>
        <span>生命 ${p.stats.hp}</span>
        <span>內力 ${p.stats.mp}</span>
        <span>攻擊 ${p.stats.atk}</span>
        <span>防禦 ${p.stats.def}</span>
        <span>聚氣 ${p.stats.qi}</span>
        <span>暴擊 ${p.stats.crit}</span>
      </div>
      <p class="muted">奇針：${String(WULIN_SYSTEMS.meridians.needle_types_total ?? '')} · ${String(WULIN_SYSTEMS.meridians.needle_fusion ?? '')}</p>
      <p class="muted">經脈穴位：${Array.isArray(WULIN_SYSTEMS.meridians.named_meridians_mentioned) ? (WULIN_SYSTEMS.meridians.named_meridians_mentioned as string[]).join('、') : ''}</p>
    </section>
  `;
}

function gearPanel(): string {
  const p = player();
  const realm = realmFor(state.realmExp);
  const facing = APPEARANCES[state.appearance].facesRight ? 'right' : 'left';
  return `
    <section class="panel gear-panel" data-view="character">
      ${panelHead('角色與裝備', '俠')}
      ${characterTabs()}
      <div class="entry-row">
        <button class="ghost" data-screen="sect">門派</button>
        <button class="ghost" data-screen="backpack">背包</button>
      </div>
      <div class="gear-showcase">
        ${livingFighterHtml({ src: APPEARANCES[state.appearance].sprite, facing, pose: 'idle', alt: state.playerName, className: 'studio-sprite' })}
        <div class="realm-scroll">
          <span>${realm.name}</span>
        </div>
      </div>
      <div class="inv-grid">
        ${GEAR_SLOTS.map((slot) => {
          const item = state.gear[slot.id];
          return `<button class="inv-tile ${item ? 'filled' : 'empty'}" data-gear-slot="${slot.id}">
            <span class="inv-art"><img src="${gearIcon(slot.id)}" alt="${slot.label}" />${item ? `<i class="inv-badge">+${item.enhance ?? 0}</i>` : ''}</span>
            <em>${item ? item.name : slot.label}</em>
          </button>`;
        }).join('')}
      </div>
      <div class="gear-stats">
        <div><small>當前戰力</small><strong>${p.power}</strong></div>
        <div><small>稱號</small><strong>${state.playerTitle}</strong></div>
        <span>生命 ${p.stats.hp}</span>
        <span>內力 ${p.stats.mp}</span>
        <span>攻擊 ${p.stats.atk}</span>
        <span>防禦 ${p.stats.def}</span>
      </div>
      <div class="realm-bar"><i style="width:${realm.progress}%"></i><span>閱歷 ${state.realmExp} / ${realm.next}</span></div>
      <div class="late-ref">
        <h3>化宗 ${WULIN_SYSTEMS.huazong.realms} 階</h3>
        <p class="muted">${WULIN_SYSTEMS.huazong.unlock}</p>
        <div class="sect-arts">${WULIN_SYSTEMS.huazong.realm_stats.map((row) => `<span class="sect-art"><b>${row[0]}</b>${row[1]} ${row[2]} · ${row[3]} ${row[4]}</span>`).join('')}</div>
      </div>
    </section>
  `;
}

function studioView(): string {
  if (state.created && studioTab === 'gear') return gearPanel();
  if (state.created && studioTab === 'meridians') return meridiansPanel();
  const facing = APPEARANCES[studioDraft.appearance].facesRight ? 'right' : 'left';
  return `
    <section class="panel cityish" data-view="studio" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.94)), url('./assets/bg_main_city.jpg')">
      ${state.created ? characterTabs() : ''}
      ${panelHead('易容創角', '易')}
      <p class="muted">每位玩家都能創出獨一無二的江湖人物，設定會存於本機。</p>
      <div class="studio-preview">
        ${livingFighterHtml({ src: APPEARANCES[studioDraft.appearance].sprite, facing, pose: 'idle', alt: studioDraft.name, className: 'studio-sprite' })}
        <div class="mini-face frame-${studioDraft.frame}" style="width:72px;height:72px"><img src="${studioDraft.portrait}" alt="頭像預覽" onerror="this.style.display='none'" /></div>
      </div>
      <label>俠名 <input id="studio-name" maxlength="8" value="${studioDraft.name}" /></label>
      <label>江湖稱號
        <select id="studio-title">${TITLES.map((t) => `<option ${t === studioDraft.title ? 'selected' : ''}>${t}</option>`).join('')}</select>
      </label>
      <input id="studio-title-custom" maxlength="10" placeholder="或自訂稱號" />
      <h3>頭像庫 · ${PORTRAIT_POOL.length} 張</h3>
      <div class="portrait-grid">
        ${PORTRAIT_POOL.map((item) => `<button class="portrait-pick ${studioDraft.portrait === item.src ? 'on' : ''}" data-portrait="${item.src}" title="${item.label}"><img src="${item.src}" alt="${item.label}" /><span>${item.label}</span></button>`).join('')}
      </div>
      <h3>全身戰鬥體型 · 十八形貌</h3>
      <div class="looks">
        ${APPEARANCE_ORDER.map((id) => `<button class="${studioDraft.appearance === id ? 'on' : ''}" data-body="${id}"><img src="${APPEARANCES[id].sprite}" alt="${APPEARANCES[id].label}" /><div>${APPEARANCES[id].label}</div></button>`).join('')}
      </div>
      <h3>周身真氣與飄帶</h3>
      <div class="emotes">${AURAS.map(([id, label]) => `<button class="${studioDraft.auraStyle === id ? 'primary' : ''}" data-aura="${id}">${label}</button>`).join('')}</div>
      <h3>頭像框</h3>
      <div class="emotes">${FRAMES.map(([id, label]) => `<button class="${studioDraft.frame === id ? 'primary' : ''}" data-frame="${id}">${label}</button>`).join('')}</div>
      <div class="actions"><button class="primary" data-act="save-studio">踏入江湖</button>${state.created ? '<button class="ghost" data-act="reset-save">重置存檔</button>' : ''}</div>
    </section>
  `;
}

function idleBar(): string {
  const pending = pendingIdle(state);
  return `
    <div class="idle-bar" data-idle-bar>
      <div>
        <b>歷練掛機</b>
        <span data-idle-silver>${currencyBadge('silver', pending.silver)}</span>
        <span data-idle-exp>閱歷 ${pending.exp}</span>
        <span data-idle-chest>銅寶箱 ${pending.chests}</span>
      </div>
      <button class="primary" data-act="claim-idle">領取收益</button>
    </div>
  `;
}

function campaignView(): string {
  const chapter = CHAPTERS[Math.max(0, Math.min(5, state.campaignChapter - 1))];
  const foes = masters.slice(chapter.start, chapter.start + chapter.count);
  return `
    <section class="panel" data-view="campaign" style="background-image:linear-gradient(180deg, ${chapter.tint}, rgba(16,10,8,0.9)), url('${chapter.map}')">
      ${eavesHtml()}
      ${idleBar()}
      ${panelHead('江湖歷練・主線', '歷')}
      <div class="chapter-tabs">
        ${CHAPTERS.map((c) => `<button class="${c.id === chapter.id ? 'primary' : 'ghost'}" data-chapter="${c.id}">${c.id}</button>`).join('')}
      </div>
      <div class="chapter-banner" style="background-image:url('${chapter.map}')"></div>
      <h3>${chapter.title}</h3>
      <p class="muted">${chapter.subtitle} · ${chapter.region} · 難度 ${chapter.difficulty}</p>
      <p class="story-intro">${chapter.story}</p>
      <div class="skill-grid">
        ${foes.map((m) => `
          <button class="foe-card" data-stage-preview="${m.id}" data-campaign-fight="${m.id}">
            <span class="mini-face foe-sprite" style="width:72px;height:90px;margin:0 auto 6px"><img src="${APPEARANCES[m.appearance].sprite}" alt="${m.name}" style="filter:${m.filter};transform:scale(${m.spriteScale})" /></span>
            <div>${m.name}</div>
            <div class="muted">${state.campaignCleared.includes(m.id) ? '已勝' : `${m.sect} · ${m.title}`}</div>
            <div class="muted">${m.preBattle ?? ''}</div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function backpackView(): string {
  const consumables = state.pack.filter((item) => item.kind !== 'gear' && item.kind !== 'iron');
  const materials = state.pack.filter((item) => item.kind === 'iron');
  const showConsumable = packFilter === 'all' || packFilter === 'consumable';
  const showMaterial = packFilter === 'all' || packFilter === 'material';
  const showGear = packFilter === 'all' || packFilter === 'gear';
  return `
    <section class="panel" data-view="backpack">
      ${panelHead('行囊背包', '囊')}
      <div class="pack-toolbar">
        <div class="pack-tabs">
          <button class="${packFilter === 'all' ? 'on' : ''}" data-pack-filter="all">全部</button>
          <button class="${packFilter === 'consumable' ? 'on' : ''}" data-pack-filter="consumable">寶箱道具</button>
          <button class="${packFilter === 'material' ? 'on' : ''}" data-pack-filter="material">強化材料</button>
          <button class="${packFilter === 'gear' ? 'on' : ''}" data-pack-filter="gear">裝備</button>
        </div>
        <div class="pack-actions">
          <button class="primary pack-sort" data-act="auto-sort">自動整理</button>
          <button class="pack-smelt" data-act="smelt-all">一鍵熔煉</button>
        </div>
      </div>
      ${bagNotice ? `<div class="pack-toast" data-view="pack-toast">${bagNotice}</div>` : ''}
      <p class="muted currency-line">${currencyBadge('silver', state.silver)} · 玄鐵 ${packCount(state, 'iron')} · 點選格子查看詳情。</p>
      <p class="muted">熔煉：${Array.isArray(WULIN_SYSTEMS.equipment.notes) ? (WULIN_SYSTEMS.equipment.notes as string[]).find((note) => note.includes('熔煉')) ?? '' : ''} 八卦：裝備可變卦淬煉，湊齊四象啟動組合。</p>
      ${showConsumable ? `<h3>寶箱與道具</h3>
      <div class="inv-grid">
        ${consumables.map((item) => `
          <button class="inv-tile filled rarity-gold" data-pack="${item.kind}">
            <span class="inv-art"><img src="${PACK_ICON[item.kind]}" alt="${item.name}" /><i class="inv-badge">×${item.count}</i></span>
            <em>${item.name}</em>
          </button>
        `).join('') || '<p class="muted">沒有寶箱或道具。</p>'}
      </div>` : ''}
      ${showMaterial ? `<h3>強化材料</h3>
      <div class="inv-grid">
        ${materials.map((item) => `
          <button class="inv-tile filled rarity-gold" data-pack="${item.kind}">
            <span class="inv-art"><img src="${PACK_ICON[item.kind]}" alt="${item.name}" /><i class="inv-badge">×${item.count}</i></span>
            <em>${item.name}</em>
          </button>
        `).join('') || '<p class="muted">沒有強化材料。</p>'}
      </div>` : ''}
      ${showGear ? `<h3>已裝備</h3>
      <div class="inv-grid">
        ${GEAR_SLOTS.map((slot) => {
          const item = state.gear[slot.id];
          return `<button class="inv-tile ${item ? 'filled rarity-purple' : 'empty'}" data-gear-slot="${slot.id}">
            <span class="inv-art"><img src="${gearIcon(slot.id)}" alt="${slot.label}" />${item ? `<i class="inv-badge">+${item.enhance ?? 0}</i>` : ''}</span>
            <em>${item ? item.name : slot.label}</em>
          </button>`;
        }).join('')}
      </div>
      <h3>未裝備</h3>
      <div class="inv-grid">
        ${state.bag.map((item) => `
          <button class="inv-tile filled rarity-green" data-equip-bag="${item.id}">
            <span class="inv-art"><img src="${gearIcon(item.slot)}" alt="${item.name}" /><i class="inv-badge">+${item.enhance ?? 0}</i></span>
            <em>${item.name}</em>
          </button>
        `).join('') || '<p class="muted">沒有閒置裝備。</p>'}
      </div>` : ''}
    </section>
  `;
}

function sectView(): string {
  state = refreshSectDay(state);
  const preview = CLASSIC_SECTS.find((sect) => sect.full === selectedSectFull) ?? CLASSIC_SECTS.find((sect) => sect.full === state.playerSect) ?? CLASSIC_SECTS[5];
  const joinedHere = state.sectJoined && state.playerSect === preview.full;
  return `
    <section class="panel" data-view="sects">
      ${panelHead('十六大門派', '派')}
      <div class="sect-showcase" style="background-image:linear-gradient(90deg, rgba(18,12,9,0.82), rgba(18,12,9,0.28) 46%, rgba(18,12,9,0.72)), url('${preview.backdrop}')">
        <div class="sect-showcase-copy">
          <strong>${preview.name}</strong>
          <span>${preview.motto}</span>
          <em>${preview.specialty}</em>
        </div>
        <img class="sect-showcase-fighter" src="${preview.fighter}" alt="${preview.name}代表" />
        <div class="sect-showcase-skills">
          ${preview.skills.map((src, i) => `<figure><img src="${src}" alt="${preview.skillNames[i]}" /><figcaption>${preview.skillNames[i]}</figcaption></figure>`).join('')}
        </div>
      </div>
      <p class="muted">${preview.description ?? preview.motto}</p>
      <p class="muted">兵器傾向：${preview.specialty} · 鎮派絕學：${preview.ultimate ?? preview.skillNames[1] ?? ''}</p>
      <div class="sect-arts" data-sect-arts="${preview.name}">
        ${(preview.martialArts ?? []).map((art) => `<span class="sect-art"><b>${art.tier}</b>${art.name}</span>`).join('')}
      </div>
      <div class="sect-strip">
        ${CLASSIC_SECTS.map((sect) => `
          <button class="sect-crest ${selectedSectFull === sect.full ? 'on' : ''} ${state.playerSect === sect.full ? 'joined' : ''}" data-preview-sect="${sect.full}" title="${sect.full}">
            <img src="${sect.fighter}" alt="${sect.name}" />
            <span>${sect.name}</span>
          </button>
        `).join('')}
      </div>
      <div class="actions">
        <button class="primary" data-join-sect="${preview.full}">${joinedHere ? '本門弟子' : state.sectJoined ? '轉投此派' : '拜師此派'}</button>
      </div>
      <p class="muted">目前門派：${state.sectJoined ? state.playerSect : '尚未拜師'} · 師門貢獻 ${state.sectContribution}</p>
      <h3>每日師門任務</h3>
      <div class="quest-list painted-quests">
        ${SECT_QUESTS.map((quest) => {
          const done = state.sectQuestsDone.includes(quest.id);
          return `<button class="quest-item painted-row" data-sect-quest="${quest.id}" ${done ? 'disabled' : ''}>
            <img src="./assets/items/exp_pill.jpg" alt="" />
            <span><b>${quest.name}</b><small class="currency-line">${done ? '已完成' : `貢獻 ${quest.contribution} · 閱歷 ${quest.exp} · ${currencyBadge('silver', quest.silver)}`}</small></span>
          </button>`;
        }).join('')}
      </div>
      <h3>師門貢獻堂</h3>
      <div class="inv-grid shop-icons">
        ${SECT_SHOP.map((item) => `
          <button class="inv-tile filled rarity-gold" data-sect-shop="${item.id}">
            <span class="inv-art"><img src="${item.id === 'sect-pill' ? './assets/items/breakthrough_pill.jpg' : './assets/items/skill_scroll.jpg'}" alt="${item.name}" /><i class="inv-badge">${item.cost}</i></span>
            <em>${item.name}</em>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function arenaLobby(): string {
  return `
    <section class="panel" data-view="arena" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('演武擂台', '演')}
      <p class="muted">選擇對手，立即以不同形貌開戰。</p>
      <div class="actions">
        <button class="primary" data-fight="${(masters.find((m) => m.appearance === 'monk') ?? masters[16]).id}">挑戰少林武僧</button>
        <button class="primary" data-fight="${(masters.find((m) => m.appearance === 'shadow_killer') ?? masters[19]).id}">挑戰影堂刺客</button>
      </div>
    </section>
  `;
}

function stagePreviewHtml(): string {
  if (!previewFoe) return '';
  const foe = previewFoe;
  const chapter = CHAPTERS.find((c) => c.id === foe.chapterId) ?? CHAPTERS[0];
  const cleared = state.campaignCleared.includes(foe.id);
  const stageNo = masters.findIndex((m) => m.id === foe.id) + 1;
  return `
    <div class="modal-back" data-act="close-preview">
      <div class="modal stage-preview" data-view="stage-preview" data-stop>
        <p class="muted">${chapter.difficulty} · 第 ${stageNo} 關</p>
        <h3>${foe.name}</h3>
        <p class="muted">${foe.sect} · ${foe.title} · 戰力 ${foe.power}</p>
        <p class="story-intro">${foe.preBattle ?? foe.title}</p>
        <div class="mini-grid preview-skills">${foe.build.slice(0, 6).map((skill) => skillHtml(skill)).join('')}</div>
        <div class="reward-box">
          <b>首通獎勵</b>
          <span class="currency-line">${currencyBadge('ingot', '+50')} · 青鋒劍</span>
          <b>機率掉落</b>
          <span class="currency-line">${silverIcon()} · 武學秘籍 · 銅寶箱</span>
        </div>
        <div class="actions">
          <button class="primary fight-btn" data-act="start-preview-fight">⚔ 戰鬥</button>
          <button class="ghost" data-act="sweep-stage" ${cleared ? '' : 'disabled'}>掃蕩</button>
        </div>
      </div>
    </div>
  `;
}

function victoryHtml(): string {
  if (!victoryOpen || !state.lastCombat || state.lastCombat.winner !== 'left') return '';
  const realm = realmFor(state.realmExp);
  const reward = lastReward ?? { ingots: 50, silver: 80, exp: 18, drop: '青鋒劍' };
  return `
    <div class="modal-back victory-back">
      <div class="modal victory-modal" data-view="victory" data-stop>
        <div class="victory-title">挑戰成功</div>
        <div class="realm-bar"><i style="width:${realm.progress}%"></i></div>
        <p class="muted" style="text-align:center">${realm.name} · 閱歷 ${state.realmExp}/${realm.next}</p>
        <div class="reward-box">
          <span class="currency-line">${currencyBadge('ingot', `+${reward.ingots}`)}</span>
          <span class="currency-line">${currencyBadge('silver', `+${reward.silver}`)}</span>
          <span>+${reward.exp} 閱歷</span>
          <span>掉落 ${reward.drop}</span>
        </div>
        <div class="actions">
          <button class="ghost" data-act="replay-fight">戰鬥回放</button>
          <button class="primary" data-act="retry-fight">再次挑戰</button>
          <button class="primary" data-act="close-victory">確定</button>
        </div>
      </div>
    </div>
  `;
}

function itemDetailHtml(): string {
  const inspect = itemInspect;
  if (!inspect) return '';
  if (inspect.type === 'pack') {
    const kind = inspect.kind;
    const count = packCount(state, kind);
    const action = kind.startsWith('chest') ? '開啟寶箱' : kind === 'pill_exp' || kind === 'pill_break' ? '服用' : kind === 'scroll' ? '研讀' : '';
    return `
      <div class="modal-back" data-act="close-item">
        <div class="modal item-modal" data-view="item-detail" data-stop>
          <h3>物品詳情</h3>
          <img class="item-hero" src="${PACK_ICON[kind]}" alt="${PACK_META[kind].name}" />
          <strong>${PACK_META[kind].name}</strong>
          <p class="muted">持有 ×${count}</p>
          <p>${PACK_META[kind].desc}</p>
          ${packPick === 'pill_break' ? `<div class="shop-pick">${state.build.map((skill, i) => `<button data-break-skill="${i}">${skill.name} Lv.${skill.level}</button>`).join('')}</div>` : ''}
          <div class="actions">
            ${action ? `<button class="primary" data-item-act="use-pack">${action}</button>` : ''}
            <button class="ghost" data-act="close-item">關閉</button>
          </div>
        </div>
      </div>
    `;
  }
  const bagItem = inspect.bagId ? state.bag.find((item) => item.id === inspect.bagId) : undefined;
  const item = bagItem ?? state.gear[inspect.slot];
  const slot = inspect.slot;
  const enhance = item?.enhance ?? 0;
  const cost = enhanceCost(enhance);
  return `
    <div class="modal-back" data-act="close-item">
      <div class="modal item-modal" data-view="item-detail" data-stop>
        <h3>物品詳情</h3>
        <img class="item-hero" src="${gearIcon(slot)}" alt="${item?.name ?? slot}" />
        <strong>${item?.name ?? '空格'}</strong>
        <p class="muted">${slot} · 強化 +${enhance}</p>
        <p>${item ? `攻擊 ${item.atk} · 防禦 ${item.def} · 生命 ${item.hp} · 內力 ${item.mp}` : '此格尚未裝備。'}</p>
        <div class="actions">
          ${bagItem ? `<button class="primary" data-item-act="equip-bag">裝備</button>` : ''}
          ${bagItem && canSmeltGear(bagItem) ? `<button class="pack-smelt" data-item-act="smelt-one">熔煉</button>` : ''}
          ${item && !bagItem ? `<button class="primary currency-line" data-enhance="${slot}" ${enhance >= 10 ? 'disabled' : ''}>強化 +1 · ${currencyBadge('silver', cost.silver)} · ${cost.iron}玄鐵</button>` : ''}
          <button class="ghost" data-act="close-item">關閉</button>
        </div>
      </div>
    </div>
  `;
}

function modalHtml(): string {
  if (previewFoe) return stagePreviewHtml();
  if (victoryOpen) return victoryHtml();
  if (itemInspect) return itemDetailHtml();
  if (chestReward) {
    return `
      <div class="modal-back" data-act="close-chest">
        <div class="modal chest-modal" data-view="chest-reward" data-stop>
          <div class="victory-title">${chestReward.title}</div>
          <div class="reward-box">${chestReward.lines.map((line) => `<span>${line}</span>`).join('')}</div>
          <div class="actions"><button class="primary" data-act="close-chest">收入行囊</button></div>
        </div>
      </div>
    `;
  }
  if (drawer === 'looks') {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>更換人物外觀</h3>
          <div class="looks">
            ${APPEARANCE_ORDER.map((id) => `
              <button data-look="${id}">
                <img src="${APPEARANCES[id].sprite}" alt="${APPEARANCES[id].label}" />
                <div>${APPEARANCES[id].label}</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }
  if (drawer === 'shop') {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          ${shopPanel()}
        </div>
      </div>
    `;
  }
  if (drawer === 'tavern' || drawer === 'bounty') {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>${drawer === 'tavern' ? '醉仙客棧' : '每日懸賞'}</h3>
          <p>${drawer === 'tavern' ? '店小二捧上花雕，江湖消息也在此交換。' : '今日懸賞：戰勝一名華山高手，賞銀八十兩。'}</p>
          <button class="primary" data-act="${drawer === 'tavern' ? 'drink' : 'claim'}">${drawer === 'tavern' ? '喝一碗花雕' : '領取懸賞'}</button>
        </div>
      </div>
    `;
  }
  if (selectedHero) {
    const hero = selectedHero;
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <div class="hero-face"><img src="${hero.portrait}" alt="${hero.name}" /></div>
          <h3>${hero.name} · ${hero.title}</h3>
          <p class="muted">${hero.sect} · 戰力 ${hero.power} · 交情 ${state.friendship[hero.id] ?? 0}</p>
          <div class="actions">
            <button class="primary" data-hero-act="salute">抱拳結交</button>
            <button class="primary" data-hero-act="wine">請喝花雕酒</button>
            <button class="primary" data-hero-act="inspect">查看六格配招</button>
            <button class="primary" data-hero-act="duel">當場約戰切磋</button>
          </div>
        </div>
      </div>
    `;
  }
  if (inspect) {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>${inspect.name} 的六格配招</h3>
          <div class="skill-grid">${inspect.build.map((s) => skillHtml(s)).join('')}</div>
        </div>
      </div>
    `;
  }
  return '';
}

function render(): void {
  let body = townView();
  if (state.screen === 'library') body = libraryView();
  if (state.screen === 'tournament') body = tournamentView();
  if (state.screen === 'betting') body = bettingView();
  if (state.screen === 'arena') body = arenaLobby();
  if (state.screen === 'combat') body = combatView();
  if (state.screen === 'analytics') body = analyticsView();
  if (state.screen === 'studio') body = studioView();
  if (state.screen === 'campaign') body = campaignView();
  if (state.screen === 'backpack') body = backpackView();
  if (state.screen === 'sect') body = sectView();
  if (state.created) state = ensureLaunchState(state);
  const combatScreen = state.screen === 'combat' && !victoryOpen;
  app!.innerHTML = `<div class="shell ${combatScreen ? 'combat-shell' : ''}">${combatScreen ? '' : topbar()}${body}${combatScreen ? '' : nav()}${modalHtml()}</div>`;
  bind();
  startTownLoop();
  startCombatLoop();
  startIdleLoop();
  window.scrollTo(0, 0);
}

function startIdleLoop(): void {
  if (idleTimer) window.clearInterval(idleTimer);
  idleTimer = window.setInterval(() => {
    if (state.screen !== 'campaign') return;
    const pending = pendingIdle(state);
    const silver = app!.querySelector('[data-idle-silver]');
    const exp = app!.querySelector('[data-idle-exp]');
    const chest = app!.querySelector('[data-idle-chest]');
    if (silver) silver.innerHTML = currencyBadge('silver', pending.silver);
    if (exp) exp.textContent = `閱歷 ${pending.exp}`;
    if (chest) chest.textContent = `銅寶箱 ${pending.chests}`;
  }, 250);
}

function buyShopItem(id: string): void {
  const item = SHOP_ITEMS.find((entry) => entry.id === id);
  if (!item || state.inventory.includes(id)) return;
  if (state.ingots < item.costIngots || state.duelPoints < item.costPoints) return;
  if (id === 'pill') {
    state.ingots -= item.costIngots;
    state.inventory = [...state.inventory, id];
    state = addPackItem(state, 'pill_break', 1);
    persist();
    render();
    return;
  }
  state.ingots -= item.costIngots;
  state.duelPoints -= item.costPoints;
  state.inventory = [...state.inventory, id];
  if (id === 'scroll') {
    state = addPackItem(state, 'scroll', 1);
    const mythic = state.library.find((skill) => skill.rarity === 'mythic') ?? state.library[state.library.length - 1];
    if (!state.library.some((skill) => skill.id === `shop-${mythic.id}`)) {
      state.library = [{ ...mythic, id: `shop-${mythic.id}`, name: `${mythic.name}·殘卷`, rarity: 'mythic', level: 150 }, ...state.library];
    }
  }
  if (id === 'manual') {
    state.skillPowerBonus = 0.05;
    const used = new Set(state.build.map((skill) => skill.icon));
    const icon = state.library.find((skill) => !used.has(skill.icon))?.icon ?? './assets/skills/skill_40.jpg';
    const custom: OwnedSkill = {
      id: `custom-shop-${Date.now()}`,
      name: '長歌自創功',
      kind: 'ultimate',
      rarity: 'mythic',
      power: 62,
      desc: '珍寶商城所授自創功法。',
      icon,
      level: 150,
      custom: true,
    };
    state.library = [custom, ...state.library];
  }
  if (id === 'weapon') {
    state.atkBonus += 25;
    state.powerBonus += 200;
  }
  if (id === 'dragon') state.frame = 'dragon';
  persist();
  render();
}

function startTownLoop(): void {
  if (townLoop) cancelAnimationFrame(townLoop);
  if (state.screen !== 'town') return;
  const back = app!.querySelector<HTMLCanvasElement>('[data-town-fx-back]');
  const front = app!.querySelector<HTMLCanvasElement>('[data-town-fx-front]');
  const backCtx = back?.getContext('2d');
  const frontCtx = front?.getContext('2d');
  let last = performance.now();
  const tick = (now: number) => {
    if (state.screen !== 'town') return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;
    stepActors(townActors, dt, time);
    stepAirMotes(townMotes, dt, now);
    document.body.dataset.townFrame = String((Number(document.body.dataset.townFrame || '0') + 1) % 100000);
    townActors.forEach((actor) => {
      const el = app!.querySelector<HTMLElement>(`[data-actor="${actor.id}"]`);
      if (!el) return;
      el.style.left = `${actor.x}%`;
      el.style.top = `${actor.y}%`;
      el.style.zIndex = String(20 + Math.round(actor.y));
      el.classList.toggle('walking', actor.walking);
      const sprite = el.querySelector<HTMLElement>('[data-living-fighter]');
      if (!sprite) return;
      sprite.classList.toggle('face-left', actor.facing === 'left');
      sprite.classList.toggle('face-right', actor.facing === 'right');
      sprite.classList.toggle('pose-walk', actor.walking);
      sprite.classList.toggle('pose-idle', !actor.walking);
      sprite.style.setProperty('--fighter-scale', String(depthScale(actor.y) * actor.scale));
    });
    const hero = townActors.find((actor) => actor.id === 'player');
    if (hero && !hero.walking && pendingNpc) {
      selectedHero = masters.find((m) => m.id === pendingNpc) ?? null;
      pendingNpc = null;
      render();
      return;
    }
    if (hero && !hero.walking && pendingLand) {
      const id = pendingLand;
      pendingLand = null;
      if (id === 'tavern') drawer = 'tavern';
      if (id === 'bounty') drawer = 'bounty';
      if (id === 'shop') {
        lunjianTab = 'shop';
        return setScreen('tournament');
      }
      if (id === 'library') return setScreen('library');
      if (id === 'arena') return setScreen('arena');
      if (id === 'huashan') {
        lunjianTab = 'betting';
        return setScreen('tournament');
      }
      if (id === 'sect') return setScreen('sect');
      if (id === 'pack') return setScreen('backpack');
      render();
      return;
    }
    const stage = back?.parentElement;
    const width = stage?.clientWidth || 320;
    const height = stage?.clientHeight || 420;
    if (back && backCtx) {
      back.width = width;
      back.height = height;
      backCtx.clearRect(0, 0, width, height);
      drawAirMotes(backCtx, townMotes, 'back', width, height);
    }
    if (front && frontCtx) {
      front.width = width;
      front.height = height;
      frontCtx.clearRect(0, 0, width, height);
      drawAirMotes(frontCtx, townMotes, 'front', width, height);
    }
    townLoop = requestAnimationFrame(tick);
  };
  townLoop = requestAnimationFrame(tick);
}

function startCombatLoop(): void {
  if (combatLoop) cancelAnimationFrame(combatLoop);
  if (state.screen !== 'combat') return;
  preloadCombatVfxTextures();
  const left = state.lastCombat?.left ?? player();
  const right = state.lastCombat?.right ?? currentFoe;
  preloadFighterPoseImages([
    APPEARANCES[left.appearance].sprite,
    APPEARANCES[right.appearance].sprite,
  ]);
  void preloadSpriteSheets(allSpriteSheetUrls());
  bindPaintedCombatSprites(app!);
  const back = app!.querySelector<HTMLCanvasElement>('[data-combat-fx-back]');
  const front = app!.querySelector<HTMLCanvasElement>('[data-combat-fx-front]');
  const vfx = app!.querySelector<HTMLCanvasElement>('[data-combat-vfx]');
  const backCtx = back?.getContext('2d');
  const frontCtx = front?.getContext('2d');
  const vfxCtx = vfx?.getContext('2d');
  let last = performance.now();
  const tick = (now: number) => {
    if (state.screen !== 'combat') return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepAirMotes(combatMotes, dt, now);
    const stage = back?.parentElement;
    const width = stage?.clientWidth || 320;
    const height = stage?.clientHeight || 280;
    if (back && backCtx) {
      back.width = width;
      back.height = height;
      backCtx.clearRect(0, 0, width, height);
      drawAirMotes(backCtx, combatMotes, 'back', width, height);
    }
    if (front && frontCtx) {
      front.width = width;
      front.height = height;
      frontCtx.clearRect(0, 0, width, height);
      drawAirMotes(frontCtx, combatMotes, 'front', width, height);
      const freeze = stage?.dataset.freeze ?? '';
      const last = currentCombatRound();
      const channel = Boolean(last && isChannelCast(roundSkill(last)));
      const drawNow = freeze ? combatActionStartedAt + (freeze === 'channel' ? 520 : freeze === 'melee' ? 300 : 360) : now;
      drawMeleeSlashArc(frontCtx, combatVfxCue, width, height, drawNow, {
        channel,
        freeze: freeze === 'melee',
        palette: last ? slashPaletteFor(roundSkill(last)) : 'gold',
      });
    }
    if (vfx && vfxCtx) {
      vfx.width = width;
      vfx.height = height;
      vfxCtx.clearRect(0, 0, width, height);
      const freeze = stage?.dataset.freeze ?? '';
      const drawNow = freeze ? combatActionStartedAt + (freeze === 'channel' ? 520 : freeze === 'melee' ? 300 : 360) : now;
      drawCombatVfx(vfxCtx, combatVfxCue, width, height, drawNow);
    }
    const freeze = stage?.dataset.freeze ?? '';
    const lastRound = currentCombatRound();
    const channel = Boolean(lastRound && !lastRound.passive && isChannelCast(roundSkill(lastRound)));
    const drawNow = freeze ? combatActionStartedAt + (freeze === 'channel' ? 520 : freeze === 'melee' ? 420 : 360) : now;
    const elapsedMs = combatActionStartedAt ? Math.max(0, drawNow - combatActionStartedAt) : 0;
    const acting = Boolean(lastRound) && combatTrigger !== 'idle' && !lastRound?.passive;
    tickPaintedCombatSprites(app!, {
      now,
      elapsedMs,
      actor: acting && lastRound ? lastRound.actor : null,
      kind: !acting ? 'idle' : channel ? 'cast' : 'melee',
      hold: Boolean(acting && lastRound?.combo && !channel),
      freeze: Boolean(freeze),
    });
    fillLiveAtb(now);
    combatLoop = requestAnimationFrame(tick);
  };
  combatLoop = requestAnimationFrame(tick);
}

function pace(ms: number): number {
  return Math.max(16, Math.round(ms / combatSpeed));
}

function fillLiveAtb(now: number): void {
  const last = visibleCombatRound();
  const prevRounds = playedRounds();
  const prev = prevRounds[prevRounds.length - 2];
  (['left', 'right'] as const).forEach((side) => {
    const bar = app!.querySelector<HTMLElement>(`.hud-side.${side} .gauge.act > i`);
    if (!bar) return;
    const current = last ? (side === 'left' ? (last.leftQi ?? 38) : (last.rightQi ?? 38)) : 38;
    const before = prev ? (side === 'left' ? (prev.leftQi ?? 36) : (prev.rightQi ?? 36)) : 36;
    const span = Math.max(1, pace(MELEE_ACTION_MS));
    const t = atbFillStartedAt ? Math.min(1, (now - atbFillStartedAt) / span) : 1;
    const value = before + (current - before) * t;
    bar.style.width = `${Math.max(0, Math.min(100, value))}%`;
  });
}

function creditVictory(foe: Fighter, firstClear: boolean): void {
  const drop = starterGear(foe.id);
  const ingots = firstClear ? 50 : 12;
  const silver = firstClear ? 80 : 24;
  const exp = firstClear ? 18 : 8;
  state.ingots += ingots;
  state.silver += silver;
  state.realmExp += exp;
  if (firstClear) {
    state.campaignCleared = [...state.campaignCleared, foe.id];
    if (!state.gear.weapon) state.gear = { ...state.gear, weapon: drop };
    else state.bag = [...state.bag, drop];
    if (!state.library.some((skill) => skill.id === `drop-${foe.id}`)) {
      const chapter = foe.chapterId ?? 1;
      const want = chapter <= 1 ? 'green' : chapter === 2 ? 'blue' : chapter === 3 ? 'purple' : chapter === 4 ? 'gold' : chapter === 5 ? 'red' : 'mythic';
      const pool = SKILL_CATALOG.filter((skill) => skill.rarity === want);
      const scroll = pool[(foe.sectIndex + chapter) % Math.max(1, pool.length)] ?? foe.build[0];
      state.library = [{ ...scroll, id: `drop-${foe.id}`, name: `${scroll.name}·秘籍`, level: Math.max(1, chapter * 4) }, ...state.library];
    }
  }
  state = addPackItem(state, firstClear ? 'chest_copper' : 'iron', firstClear ? 1 : 1);
  if (firstClear && foe.highTier) state = addPackItem(state, 'chest_silver', 1);
  state = bumpLaunchCounter(state, 'stages');
  lastReward = { ingots, silver, exp, drop: firstClear ? drop.name : '銅寶箱' };
}

function stopCombatPlayback(): void {
  if (combatStrikeTimer) window.clearTimeout(combatStrikeTimer);
  combatStrikeTimer = null;
  combatPhaseTimers.forEach((id) => window.clearTimeout(id));
  combatPhaseTimers = [];
  combatVfxCue = null;
}

function syncCombatFighterPoses(phase: typeof combatTrigger): void {
  const last = currentCombatRound();
  if (!last) return;
  const actorFighter = last.actor === 'left' ? (state.lastCombat?.left ?? player()) : (state.lastCombat?.right ?? currentFoe);
  const style = combatPoseStyle({ id: last.skillId, name: last.skillName, kind: skillKindForRound(last, actorFighter) });
  (['left', 'right'] as const).forEach((side) => {
    const host = app!.querySelector<HTMLElement>(`.fighter.${side}`);
    if (!host) return;
    const attacking = last.actor === side;
    const hit = Boolean(last.damage > 0 && last.actor !== side && (phase === 'impact' || phase === 'return'));
    const actionPose = hit ? 'idle' : actionPoseForPhase(style, phase, attacking);
    setLivingFighterActionPose(host, actionPose, {
      punch: attacking && phase === 'impact',
      hit,
    });
  });
}

function setCombatPhase(phase: typeof combatTrigger): void {
  combatTrigger = phase;
  const arena = app!.querySelector<HTMLElement>('.combat-arena');
  if (arena) arena.dataset.combatPhase = phase;
  app!.querySelectorAll<HTMLElement>('.fighter.striking').forEach((el) => {
    el.classList.remove('phase-windup', 'phase-leap', 'phase-impact', 'phase-return');
    if (phase !== 'idle') el.classList.add(`phase-${phase}`);
  });
  syncCombatFighterPoses(phase);
}

function applyImpactFrame(round: CombatRound): void {
  setCombatPhase('impact');
  const defender = round.actor === 'left' ? 'right' : 'left';
  const foeEl = app!.querySelector<HTMLElement>(`.fighter.${defender}`);
  const foe = defender === 'left' ? (state.lastCombat?.left ?? player()) : (state.lastCombat?.right ?? currentFoe);
  const heavy = round.damage > 0 && isHeavyImpact(round, foe.stats.hp);
  app!.querySelectorAll('.dmg-pop, .brush-popups').forEach((el) => el.remove());
  (['left', 'right'] as const).forEach((side) => {
    const host = app!.querySelector<HTMLElement>(`.fighter.${side}`);
    if (!host) return;
    host.insertAdjacentHTML('beforeend', combatFxHtml(round, side, true));
  });
  if (foeEl && round.damage > 0) {
    foeEl.classList.add('recoil');
    if (heavy) foeEl.classList.add('heavy');
    setLivingFighterActionPose(foeEl, 'idle', { hit: true });
  }
  if (heavy) {
    const arena = app!.querySelector<HTMLElement>('.combat-arena');
    arena?.classList.add('micro-shake');
    combatFreeze = 'hitstop';
    window.setTimeout(() => {
      arena?.classList.remove('micro-shake');
      if (combatFreeze === 'hitstop') combatFreeze = '';
    }, HITSTOP_MS);
  }
  syncCombatFighterPoses('impact');
  (['left', 'right'] as const).forEach((side) => {
    const fighter = side === 'left' ? (state.lastCombat?.left ?? player()) : (state.lastCombat?.right ?? currentFoe);
    const hp = combatHp(side, true);
    const bar = app!.querySelector<HTMLElement>(`.hud-side.${side} .gauge.hp`);
    const fill = bar?.querySelector('i');
    const label = bar?.querySelector('span');
    if (fill) fill.style.width = `${Math.max(0, (hp / fighter.stats.hp) * 100)}%`;
    if (label) label.textContent = `${hp}/${fighter.stats.hp}`;
    const mp = side === 'left' ? (round.leftMp ?? fighter.stats.mp) : (round.rightMp ?? fighter.stats.mp);
    const mpBar = app!.querySelector<HTMLElement>(`.hud-side.${side} .gauge.qi`);
    const mpFill = mpBar?.querySelector('i');
    const mpLabel = mpBar?.querySelector('span');
    if (mpFill) mpFill.style.width = `${Math.max(0, (mp / fighter.stats.mp) * 100)}%`;
    if (mpLabel) mpLabel.textContent = `${mp}/${fighter.stats.mp}`;
    const column = app!.querySelector(`.status-col.${side}`);
    if (column) {
      column.outerHTML = statusColumnHtml(
        ((side === 'left' ? round.leftStatuses : round.rightStatuses) ?? []) as Array<{ id: StatusId; turns: number }>,
        side,
      );
    }
  });
  bindStatusPills();
  if (!round.passive) {
    playImpactSfx(
      { id: round.skillId, name: round.skillName },
      { crit: round.crit, hit: round.damage > 0 },
    );
    if (round.damage <= 0) playCombatVoice({ dodge: true });
  }
}

function finishCombat(foe: Fighter, result: NonNullable<GameState['lastCombat']>): void {
  combatTrigger = 'idle';
  combatVfxCue = null;
  combatOpenedAt = 0;
  combatFreeze = '';
  liveRound = result.rounds.length;
  if (result.winner === 'left') {
    const firstClear = Boolean(foe.chapterId) && !state.campaignCleared.includes(foe.id);
    creditVictory(foe, firstClear || !state.campaignCleared.includes(foe.id));
    victoryOpen = true;
    playVictoryGong();
    persist();
  }
  render();
}

function playCombatStep(foe: Fighter, result: NonNullable<GameState['lastCombat']>): void {
  if (state.screen !== 'combat' || victoryOpen) return;
  combatPhaseTimers.forEach((id) => window.clearTimeout(id));
  combatPhaseTimers = [];
  liveRound += 1;
  const round = result.rounds[liveRound - 1];
  atbFillStartedAt = performance.now();
  if (round) {
    combatTrigger = round.passive ? 'impact' : 'windup';
    combatActionStartedAt = performance.now();
    combatVfxCue = round.passive ? null : {
      family: resolveCombatVfxFamily({ id: round.skillId, name: round.skillName }),
      actor: round.actor,
      startedAt: combatActionStartedAt,
      crit: round.crit,
      hit: round.damage > 0,
      skillName: round.skillName,
      applied: round.applied,
    };
    const actorFighter = round.actor === 'left' ? (result.left ?? player()) : (result.right ?? foe);
    if (!round.passive) {
      playCombatVoice({
        skillId: round.skillId,
        skillName: round.skillName,
        basic: !round.skillId || round.skillName === '普通攻擊',
        gender: fighterGender(actorFighter.appearance),
      });
      const skill = { id: round.skillId, name: round.skillName, kind: skillKindForRound(round, actorFighter) };
      const channel = isChannelCast(skill);
      if (channel) {
        combatPhaseTimers.push(window.setTimeout(() => playChannelChime(skill), pace(16)));
      } else {
        combatPhaseTimers.push(window.setTimeout(() => playSwingWhoosh(skill), pace(PHASE_SWING_MS)));
      }
    }
  }
  render();
  if (!round) {
    finishCombat(foe, result);
    return;
  }
  if (round.passive) {
    combatPhaseTimers.push(window.setTimeout(() => {
      if (state.screen !== 'combat' || victoryOpen) return;
      applyImpactFrame(round);
    }, pace(80)));
    combatStrikeTimer = window.setTimeout(() => {
      if (liveRound >= result.rounds.length) finishCombat(foe, result);
      else playCombatStep(foe, result);
    }, pace(PASSIVE_ACTION_MS));
    return;
  }
  const actorFighter = round.actor === 'left' ? (result.left ?? player()) : (result.right ?? foe);
  const channel = isChannelCast({ id: round.skillId, name: round.skillName, kind: skillKindForRound(round, actorFighter) });
  const hold = !channel && Boolean(round.combo);
  combatPhaseTimers.push(window.setTimeout(() => setCombatPhase('leap'), pace(PHASE_SWING_MS)));
  combatPhaseTimers.push(window.setTimeout(() => {
    if (state.screen !== 'combat' || victoryOpen) return;
    applyImpactFrame(round);
  }, pace(PHASE_IMPACT_MS)));
  if (!hold) {
    combatPhaseTimers.push(window.setTimeout(() => {
      if (state.screen !== 'combat' || victoryOpen) return;
      setCombatPhase('return');
    }, pace(PHASE_RETURN_MS + (round.crit || round.damage >= ((round.actor === 'left' ? result.right : result.left).stats.hp * 0.18) ? HITSTOP_MS : 0))));
  }
  const actionMs = pace(channel ? CHANNEL_ACTION_MS : hold ? COMBO_HOLD_MS : MELEE_ACTION_MS);
  const done = () => {
    if (liveRound >= result.rounds.length) finishCombat(foe, result);
    else playCombatStep(foe, result);
  };
  combatStrikeTimer = window.setTimeout(done, actionMs);
}

function startFight(foe: Fighter): void {
  state = bumpLaunchCounter(state, 'fights');
  if (state.launch?.importedCode) state = bumpLaunchCounter(state, 'sparWins');
  if (state.launch) state = { ...state, launch: { ...state.launch, sparWins: state.launch.counters.sparWins ?? state.launch.sparWins } };
  currentFoe = foe;
  combatTrigger = 'idle';
  combatVfxCue = null;
  combatFreeze = '';
  combatOpenedAt = performance.now();
  previewFoe = null;
  victoryOpen = false;
  const self = player();
  const result = simulateCombat(self, foe, `fight-${Date.now()}`);
  state = { ...state, lastCombat: result, screen: 'combat' };
  liveRound = 0;
  persist();
  stopCombatPlayback();
  preloadFightVoices(self.build, foe.build);
  preloadFighterPoseImages([
    APPEARANCES[self.appearance].sprite,
    APPEARANCES[foe.appearance].sprite,
  ]);
  void preloadSpriteSheets(allSpriteSheetUrls());
  render();
  combatStrikeTimer = window.setTimeout(() => playCombatStep(foe, result), pace(780));
}

function bindStatusPills(): void {
  app!.querySelectorAll<HTMLElement>('[data-status-pill]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = el.dataset.statusPill as StatusId;
      const side = el.dataset.statusSide === 'right' ? 'right' : 'left';
      statusInspect = statusInspect?.id === id && statusInspect.side === side ? null : { side, id };
      render();
    });
  });
}

function bind(): void {
  app!.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => {
    el.addEventListener('click', () => {
      const screen = el.dataset.screen as Screen;
      if (screen === 'studio') studioTab = state.created ? 'gear' : 'looks';
      if (screen === 'tournament') lunjianTab = 'arena';
      setScreen(screen);
    });
  });
  app!.querySelector('[data-act="toggle-audio"]')?.addEventListener('click', () => {
    toggleAudio();
    render();
  });
  app!.querySelector('[data-act="toggle-speed"]')?.addEventListener('click', () => {
    combatSpeed = combatSpeed === 1 ? 2 : 1;
    render();
  });
  app!.querySelector('[data-act="reset-save"]')?.addEventListener('click', () => {
    resetSave();
    window.location.reload();
  });
  bindStatusPills();
  app!.querySelector('[data-act="studio"]')?.addEventListener('click', () => {
    studioTab = state.created ? 'gear' : 'looks';
    studioDraft = {
      name: state.playerName,
      title: state.playerTitle,
      portrait: state.portrait,
      appearance: state.appearance,
      hue: state.hue,
      auraStyle: state.auraStyle,
      frame: state.frame,
    };
    setScreen('studio');
  });
  app!.querySelectorAll<HTMLElement>('[data-land]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = el.dataset.land ?? '';
      const land = TOWN_LANDMARKS.find((item) => item.id === id);
      const hero = townActors.find((actor) => actor.id === 'player');
      if (land && hero) {
        const dest = clampToPlaza(land.x, land.y + 4);
        hero.tx = dest.x;
        hero.ty = dest.y;
        pendingLand = id;
      }
    });
  });
  app!.querySelector<HTMLElement>('[data-town-stage]')?.addEventListener('click', (ev) => {
    const stage = ev.currentTarget as HTMLElement;
    const rect = stage.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 100;
    const y = ((ev.clientY - rect.top) / rect.height) * 100;
    const dest = clampToPlaza(x, y);
    const hero = townActors.find((actor) => actor.id === 'player');
    if (!hero) return;
    hero.tx = dest.x;
    hero.ty = dest.y;
    pendingNpc = null;
    pendingLand = null;
  });
  app!.querySelectorAll<HTMLElement>('[data-actor]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = el.dataset.actor;
      if (!id || id === 'player') return;
      const npc = townActors.find((actor) => actor.id === id);
      const hero = townActors.find((actor) => actor.id === 'player');
      if (!npc || !hero) return;
      const dest = clampToPlaza(npc.x + (hero.x < npc.x ? -4 : 4), npc.y + 1);
      hero.tx = dest.x;
      hero.ty = dest.y;
      pendingNpc = id;
      speechTick = (speechTick + 1) % townHeroes.length;
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-emote]').forEach((el) => {
    el.addEventListener('click', () => {
      state.feed.push({ id: `e-${Date.now()}`, author: state.playerName, text: `${el.dataset.emote}！` });
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="send"]')?.addEventListener('click', () => {
    const input = app!.querySelector<HTMLInputElement>('#town-msg');
    const text = input?.value.trim();
    if (!text) return;
    state.feed.push({ id: `m-${Date.now()}`, author: state.playerName, text });
    persist();
    render();
  });
  app!.querySelector('[data-act="close"]')?.addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).dataset.act === 'close') {
      drawer = null;
      selectedHero = null;
      inspect = null;
      render();
    }
  });
  app!.querySelector('[data-stop]')?.addEventListener('click', (ev) => ev.stopPropagation());
  app!.querySelectorAll<HTMLElement>('[data-look]').forEach((el) => {
    el.addEventListener('click', () => {
      state = { ...state, appearance: el.dataset.look as AppearanceId };
      drawer = null;
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-hero-act]').forEach((el) => {
    el.addEventListener('click', () => {
      if (!selectedHero) return;
      const act = el.dataset.heroAct;
      if (act === 'salute') {
        state.friendship[selectedHero.id] = (state.friendship[selectedHero.id] ?? 0) + 1;
        state.feed.push({ id: `s-${Date.now()}`, author: selectedHero.name, text: '抱拳！今日得見，幸甚。' });
      }
      if (act === 'wine') {
        if (state.wine > 0) {
          state.wine -= 1;
          state.fame += 2;
          state.friendship[selectedHero.id] = (state.friendship[selectedHero.id] ?? 0) + 2;
          state.feed.push({ id: `w-${Date.now()}`, author: selectedHero.name, text: '好酒！改日華山再敘。' });
        }
      }
      if (act === 'inspect') {
        inspect = selectedHero;
        selectedHero = null;
        persist();
        render();
        return;
      }
      if (act === 'duel') {
        const foe = selectedHero;
        selectedHero = null;
        startFight(foe);
        return;
      }
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="drink"]')?.addEventListener('click', () => {
    state.wine += 1;
    state.silver = Math.max(0, state.silver - 20);
    drawer = null;
    persist();
    render();
  });
  app!.querySelector('[data-act="claim"]')?.addEventListener('click', () => {
    state.silver += 80;
    state.fame += 3;
    drawer = null;
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
    el.addEventListener('click', () => {
      const index = Number(el.dataset.slot);
      const current = state.build[index];
      const at = state.library.findIndex((s) => s.id === current.id);
      const used = new Set(state.build.filter((_, i) => i !== index).map((s) => s.icon));
      let next = current;
      for (let step = 1; step <= state.library.length; step += 1) {
        const candidate = state.library[(Math.max(0, at) + step) % state.library.length];
        if (!used.has(candidate.icon) && slotAccepts(index, candidate)) {
          next = candidate;
          break;
        }
      }
      state.build[index] = { ...next };
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="break150"]')?.addEventListener('click', () => {
    state.build = state.build.map((s, i) => (i === 0 ? { ...s, level: 150 } : s));
    state.library = state.library.map((s) => (s.id === state.build[0].id ? { ...s, level: 150 } : s));
    persist();
    render();
  });
  app!.querySelector('[data-act="custom"]')?.addEventListener('click', () => {
    const name = window.prompt('為自創功法命名', '長歌自創劍');
    if (!name) return;
    const used = new Set(state.build.map((skill) => skill.icon));
    const icon = ['./assets/skills/skill_40.jpg', ...state.library.map((skill) => skill.icon)].find((src) => !used.has(src)) || './assets/skills/skill_40.jpg';
    const custom: OwnedSkill = {
      id: `custom-${Date.now()}`,
      name,
      kind: 'ultimate',
      rarity: 'mythic',
      power: 58,
      desc: '玩家自創的神級功法。',
      icon,
      level: 150,
      custom: true,
    };
    state.library = [custom, ...state.library];
    state.build[0] = custom;
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-fight]').forEach((el) => {
    el.addEventListener('click', () => {
      const foe = masters.find((m) => m.id === el.dataset.fight);
      if (foe) startFight(foe);
    });
  });
  let chip = 30;
  app!.querySelectorAll<HTMLElement>('[data-chip]').forEach((el) => {
    el.addEventListener('click', () => {
      chip = Number(el.dataset.chip);
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-bet]').forEach((el) => {
    el.addEventListener('click', () => {
      const side = el.dataset.bet as 'left' | 'right';
      if (state.ingots < chip) return;
      state.ingots -= chip;
      state = bumpLaunchCounter(state, 'bets');
      state.pendingBet = {
        matchId: betMatch.id,
        side,
        amount: chip,
        odds: side === 'left' ? betMatch.oddsLeft : betMatch.oddsRight,
      };
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="resolve-bet"]')?.addEventListener('click', () => {
    if (!state.pendingBet) return;
    const result = simulateCombat(betMatch.left, betMatch.right, betMatch.id);
    const won = (result.winner === 'left' && state.pendingBet.side === 'left') || (result.winner === 'right' && state.pendingBet.side === 'right');
    if (won) {
      state.ingots += Math.round(state.pendingBet.amount * state.pendingBet.odds);
      state.duelPoints += 12;
      state = bumpLaunchCounter(state, 'betWins');
    }
    state.pendingBet = null;
    state.lastCombat = result;
    persist();
    render();
  });
  app!.querySelector('[data-act="new-match"]')?.addEventListener('click', () => {
    const a = masters[Math.floor(Math.random() * masters.length)];
    let b = masters[Math.floor(Math.random() * masters.length)];
    if (b.appearance === a.appearance) b = masters[(masters.indexOf(b) + 3) % masters.length];
    betMatch = makeMatch(a, b);
    render();
  });
  app!.querySelector('[data-act="open-launch"]')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    launchOpen = true;
    launchNotice = '';
    render();
  });
  app!.querySelector('[data-act="close-launch"]')?.addEventListener('click', () => {
    launchOpen = false;
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-launch-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      launchTab = (el.dataset.launchTab as typeof launchTab) || 'sign';
      render();
    });
  });
  app!.querySelectorAll<HTMLSelectElement>('[data-launch-choice]').forEach((el) => {
    el.addEventListener('change', () => {
      launchChoice = el.value;
    });
  });
  const applyLaunch = (result: { state: typeof state; message: string }) => {
    state = result.state;
    launchNotice = result.message;
    persist();
    render();
  };
  app!.querySelectorAll<HTMLElement>('[data-claim-sign]').forEach((el) => {
    el.addEventListener('click', () => {
      const day = Number(el.dataset.claimSign);
      const select = app!.querySelector<HTMLSelectElement>(`[data-launch-choice="${day}"]`);
      applyLaunch(claimSignIn(state, day, select?.value || launchChoice));
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-claim-trial]').forEach((el) => {
    el.addEventListener('click', () => applyLaunch(claimTrialTask(state, el.dataset.claimTrial || '')));
  });
  app!.querySelectorAll<HTMLElement>('[data-claim-chest]').forEach((el) => {
    el.addEventListener('click', () => applyLaunch(claimTrialChest(state, Number(el.dataset.claimChest))));
  });
  app!.querySelector('[data-act="buy-bun"]')?.addEventListener('click', () => applyLaunch(buyHalfPriceBun(state)));
  app!.querySelectorAll<HTMLElement>('[data-claim-power]').forEach((el) => {
    el.addEventListener('click', () => applyLaunch(claimPowerMilestone(state, Number(el.dataset.claimPower), launchChoice)));
  });
  app!.querySelectorAll<HTMLElement>('[data-claim-realm]').forEach((el) => {
    el.addEventListener('click', () => applyLaunch(claimRealmMilestone(state, Number(el.dataset.claimRealm))));
  });
  app!.querySelectorAll<HTMLElement>('[data-claim-lunjian]').forEach((el) => {
    el.addEventListener('click', () => applyLaunch(claimLunjianReward(state, el.dataset.claimLunjian || '')));
  });
  app!.querySelector('[data-act="free-pull"]')?.addEventListener('click', () => applyLaunch(freeTenPull(state)));
  app!.querySelectorAll<HTMLElement>('[data-exchange]').forEach((el) => {
    el.addEventListener('click', () => {
      const kind = (el.dataset.exchange as 'gold' | 'red' | 'formation') || 'gold';
      const formation = app!.querySelector<HTMLSelectElement>('[data-formation-pick]')?.value || state.formationId;
      applyLaunch(exchangePullReward(state, kind, kind === 'formation' ? formation : launchChoice));
    });
  });
  app!.querySelector('[data-act="first-login"]')?.addEventListener('click', () => applyLaunch(claimFirstLogin(state)));
  app!.querySelector('[data-act="redeem-code"]')?.addEventListener('click', () => {
    const input = app!.querySelector<HTMLInputElement>('#launch-code');
    applyLaunch(redeemLaunchCode(state, input?.value || ''));
  });
  app!.querySelector('[data-act="import-code"]')?.addEventListener('click', () => {
    const input = app!.querySelector<HTMLInputElement>('#opponent-code');
    applyLaunch(importOpponentCode(state, input?.value || ''));
  });
  app!.querySelector('[data-act="claim-spar"]')?.addEventListener('click', () => applyLaunch(claimSparReward(state)));
  app!.querySelector('[data-act="to-analytics"]')?.addEventListener('click', () => setScreen('analytics'));
  app!.querySelector('[data-act="open-shop"]')?.addEventListener('click', () => {
    drawer = 'shop';
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-shop]').forEach((el) => {
    el.addEventListener('click', () => buyShopItem(el.dataset.shop || ''));
  });
  app!.querySelectorAll<HTMLElement>('[data-pill]').forEach((el) => {
    el.addEventListener('click', () => {
      const index = Number(el.dataset.pill);
      state.build[index] = { ...state.build[index], level: 150 };
      state.library = state.library.map((skill) => (skill.id === state.build[index].id ? { ...skill, level: 150 } : skill));
      shopPick = null;
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="toggle-log"]')?.addEventListener('click', () => {
    combatLogOpen = !combatLogOpen;
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-portrait]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.portrait = el.dataset.portrait || studioDraft.portrait;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-body]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.appearance = el.dataset.body as AppearanceId;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-aura]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.auraStyle = el.dataset.aura as AuraStyleId;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-frame]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.frame = el.dataset.frame as FrameId;
      render();
    });
  });
  app!.querySelector('[data-act="save-studio"]')?.addEventListener('click', () => {
    const name = app!.querySelector<HTMLInputElement>('#studio-name')?.value.trim() || studioDraft.name;
    const customTitle = app!.querySelector<HTMLInputElement>('#studio-title-custom')?.value.trim();
    const title = customTitle || app!.querySelector<HTMLSelectElement>('#studio-title')?.value || studioDraft.title;
    state = {
      ...state,
      created: true,
      playerName: name,
      playerTitle: title,
      portrait: studioDraft.portrait,
      appearance: studioDraft.appearance,
      hue: 'origin',
      auraStyle: studioDraft.auraStyle,
      frame: studioDraft.frame,
      screen: 'town',
    };
    state = ensureLaunchState(state);
    studioTab = 'gear';
    townActors = [];
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
    el.addEventListener('click', () => {
      state = { ...state, campaignChapter: Number(el.dataset.chapter) };
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-stage-preview]').forEach((el) => {
    el.addEventListener('click', () => {
      previewFoe = masters.find((m) => m.id === el.dataset.stagePreview) ?? null;
      render();
    });
  });
  app!.querySelector('[data-act="close-preview"]')?.addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).dataset.act === 'close-preview') {
      previewFoe = null;
      render();
    }
  });
  app!.querySelector('[data-act="start-preview-fight"]')?.addEventListener('click', () => {
    if (previewFoe) startFight(previewFoe);
  });
  app!.querySelector('[data-act="sweep-stage"]')?.addEventListener('click', () => {
    if (!previewFoe || !state.campaignCleared.includes(previewFoe.id)) return;
    creditVictory(previewFoe, false);
    previewFoe = null;
    victoryOpen = true;
    persist();
    render();
  });
  app!.querySelector('[data-act="close-victory"]')?.addEventListener('click', () => {
    victoryOpen = false;
    setScreen('campaign');
  });
  app!.querySelector('[data-act="replay-fight"]')?.addEventListener('click', () => {
    victoryOpen = false;
    startFight(currentFoe);
  });
  app!.querySelector('[data-act="retry-fight"]')?.addEventListener('click', () => {
    victoryOpen = false;
    startFight(currentFoe);
  });
  app!.querySelectorAll<HTMLElement>('[data-studio-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      const tab = el.dataset.studioTab;
      studioTab = tab === 'looks' ? 'looks' : tab === 'meridians' ? 'meridians' : 'gear';
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-lunjian-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      const tab = el.dataset.lunjianTab;
      lunjianTab = tab === 'betting' ? 'betting' : tab === 'shop' ? 'shop' : 'arena';
      setScreen('tournament');
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-meridian]').forEach((el) => {
    el.addEventListener('click', () => {
      selectedMeridian = (el.dataset.meridian as MeridianId) || 'baihui';
      render();
    });
  });
  app!.querySelector('[data-act="upgrade-meridian"]')?.addEventListener('click', () => {
    state = upgradeMeridian(state, selectedMeridian);
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-pack-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      const next = el.dataset.packFilter;
      packFilter = next === 'consumable' || next === 'material' || next === 'gear' ? next : 'all';
      render();
    });
  });
  app!.querySelector('[data-act="auto-sort"]')?.addEventListener('click', () => {
    state = autoSortInventory(state);
    bagNotice = '已自動整理行囊：依品質、類別與戰力排列';
    persist();
    render();
  });
  app!.querySelector('[data-act="smelt-all"]')?.addEventListener('click', () => {
    const result = smeltIdleGear(state);
    state = result.count ? bumpLaunchCounter(result.state, 'smelts', result.count) : result.state;
    bagNotice = result.count
      ? `一鍵熔煉 ${result.count} 件閒置裝備，獲得玄鐵 ×${result.iron}、${currencyBadge('silver', `+${result.silver}`)}`
      : '目前沒有可熔煉的低階閒置裝備';
    persist();
    render();
  });
  app!.querySelector('[data-act="claim-idle"]')?.addEventListener('click', () => {
    state = claimIdle(state);
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-library-rarity]').forEach((el) => {
    el.addEventListener('click', () => {
      libraryRarity = (el.dataset.libraryRarity as typeof libraryRarity) || 'all';
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-formation]').forEach((el) => {
    el.addEventListener('click', () => {
      state = bumpLaunchCounter({ ...state, formationId: el.dataset.formation || state.formationId }, 'formations');
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-preview-sect]').forEach((el) => {
    el.addEventListener('click', () => {
      selectedSectFull = el.dataset.previewSect || selectedSectFull;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-join-sect]').forEach((el) => {
    el.addEventListener('click', () => {
      state = joinSect(state, el.dataset.joinSect || state.playerSect);
      selectedSectFull = state.playerSect;
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-sect-quest]').forEach((el) => {
    el.addEventListener('click', () => {
      state = bumpLaunchCounter(completeSectQuest(state, el.dataset.sectQuest as SectQuestId), 'sectQuests');
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-sect-shop]').forEach((el) => {
    el.addEventListener('click', () => {
      state = buySectGoods(state, el.dataset.sectShop || '');
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-pack]').forEach((el) => {
    el.addEventListener('click', () => {
      itemInspect = { type: 'pack', kind: el.dataset.pack as PackKind };
      packPick = null;
      render();
    });
  });
  app!.querySelector('[data-item-act="use-pack"]')?.addEventListener('click', () => {
    if (!itemInspect || itemInspect.type !== 'pack') return;
    const kind = itemInspect.kind;
    if (kind === 'chest_copper' || kind === 'chest_silver' || kind === 'chest_gold') {
      const opened = openChest(state, kind);
      state = opened.state;
      chestReward = opened.reward;
      itemInspect = null;
    } else if (kind === 'pill_break') {
      packPick = 'pill_break';
    } else if (kind === 'pill_exp' || kind === 'scroll') {
      state = useConsumable(state, kind);
      itemInspect = null;
    }
    persist();
    render();
  });
  app!.querySelector('[data-item-act="smelt-one"]')?.addEventListener('click', () => {
    if (!itemInspect || itemInspect.type !== 'gear' || !itemInspect.bagId) return;
    const result = smeltIdleGear(state, [itemInspect.bagId]);
    state = result.count ? bumpLaunchCounter(result.state, 'smelts', result.count) : result.state;
    bagNotice = result.count
      ? `熔煉完成，獲得玄鐵 ×${result.iron}、${currencyBadge('silver', `+${result.silver}`)}`
      : '此裝備不可熔煉';
    itemInspect = null;
    persist();
    render();
  });
  app!.querySelector('[data-item-act="equip-bag"]')?.addEventListener('click', () => {
    if (!itemInspect || itemInspect.type !== 'gear' || !itemInspect.bagId) return;
    const found = state.bag.find((item) => item.id === (itemInspect && itemInspect.type === 'gear' ? itemInspect.bagId : undefined));
    if (!found) return;
    const previous = state.gear[found.slot];
    state.gear = { ...state.gear, [found.slot]: found };
    state.bag = state.bag.filter((item) => item.id !== found.id);
    if (previous) state.bag = [...state.bag, previous];
    itemInspect = null;
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-act="close-item"]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (el.classList.contains('modal-back') && (ev.target as HTMLElement).closest('[data-stop]')) return;
      itemInspect = null;
      packPick = null;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-break-skill]').forEach((el) => {
    el.addEventListener('click', () => {
      state = useConsumable(state, 'pill_break', Number(el.dataset.breakSkill));
      packPick = null;
      itemInspect = null;
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-enhance]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      state = bumpLaunchCounter(enhanceGear(state, el.dataset.enhance as GearSlot), 'enhances');
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-equip-bag]').forEach((el) => {
    el.addEventListener('click', () => {
      const found = state.bag.find((item) => item.id === el.dataset.equipBag);
      if (!found) return;
      itemInspect = { type: 'gear', slot: found.slot, bagId: found.id };
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-act="close-chest"]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (el.classList.contains('modal-back') && (ev.target as HTMLElement).closest('[data-stop]')) return;
      chestReward = null;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-gear-slot]').forEach((el) => {
    el.addEventListener('click', () => {
      const slot = el.dataset.gearSlot as GearSlot;
      itemInspect = { type: 'gear', slot };
      render();
    });
  });
  app!.querySelector('[data-act="rebuild"]')?.addEventListener('click', () => {
    state.build = autoFillBuild(state.library);
    persist();
    setScreen('library');
  });
}

window.setInterval(() => {
  if (state.screen !== 'town' || drawer || selectedHero || inspect) return;
  speechTick = (speechTick + 1) % TOWN_LINES.length;
  const speaker = townActors.filter((actor) => actor.npc)[speechTick % Math.max(1, townHeroes.length)];
  app!.querySelectorAll('.town-actor .bubble').forEach((el) => el.remove());
  if (!speaker) return;
  const host = app!.querySelector(`[data-actor="${speaker.id}"]`);
  if (!host) return;
  const bubble = document.createElement('span');
  bubble.className = 'bubble';
  bubble.textContent = TOWN_LINES[speechTick % TOWN_LINES.length];
  host.prepend(bubble);
}, 4200);

function presentV14Frame(mode: 'formation' | 'melee' | 'calligraphy' | 'channel'): void {
  stopCombatPlayback();
  combatFreeze = mode;
  const base = masters.find((master) => master.sect.includes('劍')) ?? masters[6];
  const swordArts = state.library.filter((skill) => ['sk-02', 'sk-15', 'sk-17'].includes(skill.id));
  const foe: Fighter = {
    ...base,
    sect: '青嵐劍廬',
    build: swordArts.length ? swordArts : base.build.slice(0, 1),
  };
  currentFoe = foe;
  const self = player();
  const result = simulateCombat(self, foe, `v14-${mode}`);
  const matchup = formationMatchup(self, foe);
  result.formation = {
    ours: matchup.ours.name,
    theirs: matchup.theirs.name,
    emblem: matchup.ours.emblem,
    lines: matchup.lines,
    bonusPct: matchup.bonusPct,
    relation: matchup.relation,
  };
  state = { ...state, created: true, lastCombat: result, screen: 'combat' };
  victoryOpen = false;
  combatOpenedAt = mode === 'formation' ? performance.now() : 0;
  if (mode === 'formation') {
    liveRound = 0;
    combatTrigger = 'idle';
    combatVfxCue = null;
    render();
    return;
  }
  const skill = mode === 'channel' ? { id: 'sk-13', name: '獨孤九劍' } : { id: 'sk-09', name: '降龍十八掌' };
  const round: CombatRound = {
    round: 1,
    actor: 'left',
    skillName: skill.name,
    skillId: skill.id,
    damage: mode === 'channel' ? 860 : 15243,
    crit: mode !== 'channel',
    combo: false,
    text: '展示',
    leftHp: self.stats.hp,
    rightHp: Math.max(1, foe.stats.hp - (mode === 'channel' ? 860 : 15243)),
    leftMp: self.stats.mp,
    rightMp: foe.stats.mp,
    leftQi: 62,
    rightQi: 40,
    leftStatuses: [
      { id: 'qi_boost', turns: 3 },
      { id: 'dmg_reduce', turns: 2 },
      { id: 'regen', turns: 2 },
    ],
    rightStatuses: [
      { id: 'bleed', turns: 2 },
      { id: 'poison', turns: 3 },
      { id: 'seal', turns: 1 },
      { id: 'frost', turns: 2 },
    ],
    popups: mode === 'channel'
      ? [
          { side: 'left', text: '提氣', tone: 'status' },
          { side: 'left', text: '回內', tone: 'status' },
          { side: 'left', text: '+6038', tone: 'qi' },
          { side: 'right', text: '-860', tone: 'damage' },
        ]
      : [
          { side: 'right', text: '會心', tone: 'crit' },
          { side: 'right', text: '暴擊', tone: 'crit' },
          { side: 'right', text: '-15243', tone: 'crit' },
          { side: 'right', text: '-80 流血', tone: 'bleed' },
          { side: 'right', text: '破甲', tone: 'status' },
          { side: 'right', text: '中毒', tone: 'status' },
          { side: 'left', text: '連擊', tone: 'combo' },
          { side: 'left', text: '反擊', tone: 'counter' },
          { side: 'left', text: '回內', tone: 'status' },
          { side: 'left', text: '+6038', tone: 'qi' },
          { side: 'left', text: '提氣', tone: 'status' },
        ],
  };
  result.rounds = [round, ...result.rounds];
  liveRound = 1;
  combatTrigger = 'impact';
  combatActionStartedAt = performance.now() - (mode === 'channel' ? 520 : 420);
  combatVfxCue = {
    family: resolveCombatVfxFamily(skill),
    actor: 'left',
    startedAt: combatActionStartedAt,
    crit: round.crit,
    hit: true,
    skillName: skill.name,
  };
  render();
}

bindAudioUnlock();
render();

const v14shot = new URLSearchParams(location.search).get('v14shot');
if (v14shot === 'formation' || v14shot === 'melee' || v14shot === 'calligraphy' || v14shot === 'channel') {
  presentV14Frame(v14shot);
}

void combatTimer;
void MASTERS;
