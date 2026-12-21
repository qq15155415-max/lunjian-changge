import { SKILL_CATALOG, cloneSkill, playerFighter } from './data';
import { FORMATION_LIST } from './formations';
import type { GameState, OwnedSkill, Rarity } from './types';

export const LAUNCH_ACTIVE_DAYS = 7;
export const LAUNCH_GRACE_DAYS = 14;
export const LAUNCH_CODES: Record<string, { ingots: number; silver: number; points: number; label: string }> = {
  LUNJIAN888: { ingots: 888, silver: 18888, points: 30, label: '論劍開山禮' },
  WULIN2026: { ingots: 666, silver: 12000, points: 20, label: '武林新歲禮' },
  KAIFU666: { ingots: 366, silver: 6666, points: 16, label: '開服吉慶禮' },
};

export interface LaunchEventState {
  startAt: number;
  maxSeenAt: number;
  signClaimed: number[];
  makeupDay: string;
  makeupCount: number;
  trialDone: string[];
  trialChests: number[];
  bunDay: string;
  powerClaimed: number[];
  realmClaimed: number[];
  lunjianClaimed: string[];
  pullDay: string;
  pullCount: number;
  pity: number;
  pullPoints: number;
  codes: string[];
  firstLoginClaimed: boolean;
  myCode: string;
  importedCode: string;
  sparWins: number;
  sparClaimed: boolean;
  counters: Record<string, number>;
  popupDay: number;
}

export interface LaunchRewardNote {
  state: GameState;
  message: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const SIGN_REWARDS: Array<{ day: number; title: string; ingots: number; silver: number; note: string }> = [
  { day: 1, title: '江湖初見', ingots: 300, silver: 8000, note: '紫色武學自選 ×1 · 體力包子 ×3' },
  { day: 2, title: '再入江湖', ingots: 120, silver: 50000, note: '門派武學殘頁 ×10' },
  { day: 3, title: '陣法啟蒙', ingots: 200, silver: 12000, note: '陣法書 ×1' },
  { day: 4, title: '千機初試', ingots: 160, silver: 16000, note: '千機券 ×5 · 金色殘頁 ×5' },
  { day: 5, title: '突破淬鍊', ingots: 180, silver: 18000, note: '突破丹 ×2 · 強化石 ×30' },
  { day: 6, title: '金章自選', ingots: 220, silver: 22000, note: '金色武學自選 ×1' },
  { day: 7, title: '開山弟子', ingots: 500, silver: 50000, note: '紅色殘頁自選 ×10 · 稱號開山弟子' },
];

export const TRIAL_TASKS: Array<{ id: string; day: number; name: string; counter: string; need: number; points: number }> = [
  { id: 'd1-stage', day: 1, name: '推圖過第 1 章任一關', counter: 'stages', need: 1, points: 8 },
  { id: 'd1-sect', day: 1, name: '完成 1 次門派任務', counter: 'sectQuests', need: 1, points: 8 },
  { id: 'd1-enhance', day: 1, name: '強化裝備 1 次', counter: 'enhances', need: 1, points: 6 },
  { id: 'd2-build', day: 2, name: '九宮上陣至少 6 門武學', counter: 'buildReady', need: 1, points: 8 },
  { id: 'd2-fight', day: 2, name: '江湖切磋 3 場', counter: 'fights', need: 3, points: 10 },
  { id: 'd3-shop', day: 3, name: '門派任務累計 3 次', counter: 'sectQuests', need: 3, points: 10 },
  { id: 'd4-bet', day: 4, name: '華山論劍押寶 1 次', counter: 'bets', need: 1, points: 10 },
  { id: 'd5-form', day: 5, name: '切換陣法 1 次', counter: 'formations', need: 1, points: 10 },
  { id: 'd6-smelt', day: 6, name: '裝備熔煉 1 次', counter: 'smelts', need: 1, points: 10 },
  { id: 'd7-fight', day: 7, name: '論劍對戰累計 5 場', counter: 'fights', need: 5, points: 12 },
];

export const TRIAL_CHESTS = [
  { points: 20, ingots: 80, silver: 4000 },
  { points: 40, ingots: 120, silver: 8000 },
  { points: 60, ingots: 180, silver: 12000 },
  { points: 80, ingots: 260, silver: 18000 },
  { points: 100, ingots: 400, silver: 30000 },
];

export const POWER_MILESTONES = [
  { power: 10000, ingots: 100, silver: 80000, note: '學習點與銀兩' },
  { power: 50000, ingots: 160, silver: 20000, note: '紫色殘頁' },
  { power: 100000, ingots: 220, silver: 30000, note: '金色殘頁 · 陣法書' },
  { power: 300000, ingots: 360, silver: 40000, note: '金色武學自選' },
  { power: 500000, ingots: 500, silver: 60000, note: '紅色武學自選' },
  { power: 800000, ingots: 700, silver: 80000, note: '紅色殘頁自選' },
  { power: 1000000, ingots: 1000, silver: 100000, note: '紅色內功／輕功 · 稱號百萬戰力' },
];

export const REALM_MILESTONES = [
  { exp: 40, ingots: 188 },
  { exp: 80, ingots: 288 },
  { exp: 120, ingots: 388 },
  { exp: 200, ingots: 588 },
  { exp: 400, ingots: 888 },
  { exp: 800, ingots: 1288 },
  { exp: 1600, ingots: 1888 },
  { exp: 3200, ingots: 3372 },
];

export function emptyLaunchState(now = Date.now(), seed = 'xk'): LaunchEventState {
  return {
    startAt: now,
    maxSeenAt: now,
    signClaimed: [],
    makeupDay: '',
    makeupCount: 0,
    trialDone: [],
    trialChests: [],
    bunDay: '',
    powerClaimed: [],
    realmClaimed: [],
    lunjianClaimed: [],
    pullDay: '',
    pullCount: 0,
    pity: 0,
    pullPoints: 0,
    codes: [],
    firstLoginClaimed: false,
    myCode: makeInviteCode(seed, now),
    importedCode: '',
    sparWins: 0,
    sparClaimed: false,
    counters: {},
    popupDay: 0,
  };
}

export function makeInviteCode(seed: string, now = Date.now()): string {
  const raw = `${seed}-${now}`.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return `XK-${String(1000 + (raw % 9000))}`;
}

export function ensureLaunchState(state: GameState, now = Date.now()): GameState {
  if (state.launch?.startAt) {
    const maxSeenAt = Math.max(state.launch.maxSeenAt ?? state.launch.startAt, now);
    return { ...state, launch: { ...emptyLaunchState(state.launch.startAt, state.playerName), ...state.launch, maxSeenAt } };
  }
  if (!state.created) return state;
  return { ...state, launch: emptyLaunchState(now, state.playerName) };
}

export function launchNow(launch: LaunchEventState, now = Date.now()): number {
  return Math.max(now, launch.maxSeenAt ?? now);
}

export function launchDay(launch: LaunchEventState, now = Date.now()): number {
  const elapsed = Math.max(0, launchNow(launch, now) - launch.startAt);
  return Math.floor(elapsed / DAY_MS) + 1;
}

export function launchPhase(launch: LaunchEventState, now = Date.now()): 'active' | 'grace' | 'ended' {
  const day = launchDay(launch, now);
  if (day <= LAUNCH_ACTIVE_DAYS) return 'active';
  if (day <= LAUNCH_GRACE_DAYS) return 'grace';
  return 'ended';
}

export function dayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

function skillsByRarity(rarity: Rarity): OwnedSkill[] {
  return SKILL_CATALOG.filter((skill) => skill.rarity === rarity).slice(0, 8).map((skill) => cloneSkill(skill, 1));
}

export function purpleChoices(): OwnedSkill[] {
  return skillsByRarity('purple');
}

export function goldChoices(): OwnedSkill[] {
  return skillsByRarity('gold');
}

export function redChoices(): OwnedSkill[] {
  const red = skillsByRarity('red');
  return red.length ? red : SKILL_CATALOG.filter((skill) => skill.rarity === 'mythic').slice(0, 8).map((skill) => cloneSkill(skill, 1));
}

function grantSkill(state: GameState, skill: OwnedSkill | undefined, level = 1): GameState {
  if (!skill) return state;
  if (state.library.some((item) => item.id === skill.id || item.name === skill.name)) {
    return {
      ...state,
      library: state.library.map((item) => (item.name === skill.name ? { ...item, level: Math.max(item.level, level) } : item)),
    };
  }
  return { ...state, library: [{ ...skill, level }, ...state.library] };
}

export function bumpLaunchCounter(state: GameState, key: string, amount = 1): GameState {
  const next = ensureLaunchState(state);
  if (!next.launch) return next;
  const counters = { ...next.launch.counters, [key]: (next.launch.counters[key] ?? 0) + amount };
  if (next.build.filter(Boolean).length >= 6) counters.buildReady = 1;
  return { ...next, launch: { ...next.launch, counters } };
}

export function trialPoints(launch: LaunchEventState): number {
  return TRIAL_TASKS.filter((task) => launch.trialDone.includes(task.id)).reduce((sum, task) => sum + task.points, 0);
}

export function taskProgress(state: GameState, task: (typeof TRIAL_TASKS)[number]): number {
  const launch = state.launch;
  if (!launch) return 0;
  if (task.counter === 'buildReady') return state.build.filter(Boolean).length >= 6 ? 1 : 0;
  if (task.counter === 'stages') return Math.max(launch.counters.stages ?? 0, state.campaignCleared.length);
  return launch.counters[task.counter] ?? 0;
}

export function canClaimSign(state: GameState, day: number, now = Date.now()): boolean {
  const launch = state.launch;
  if (!launch || day < 1 || day > 7) return false;
  if (launch.signClaimed.includes(day)) return false;
  const current = launchDay(launch, now);
  if (current > LAUNCH_GRACE_DAYS) return false;
  if (day <= Math.min(current, 7) && current <= 7) return day <= current;
  if (current >= 8 && current <= 14) {
    const used = launch.makeupDay === dayKey(now) ? launch.makeupCount : 0;
    return used < 2;
  }
  return false;
}

export function claimSignIn(state: GameState, day: number, choiceId?: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch || !canClaimSign(ready, day, now)) return { state: ready, message: '尚未到達可領天數，或今日補簽已滿。' };
  const reward = SIGN_REWARDS.find((item) => item.day === day);
  if (!reward) return { state: ready, message: '無此簽到。' };
  const current = launchDay(ready.launch, now);
  const makeup = current >= 8;
  const used = ready.launch.makeupDay === dayKey(now) ? ready.launch.makeupCount : 0;
  let next: GameState = {
    ...ready,
    ingots: ready.ingots + reward.ingots,
    silver: ready.silver + reward.silver,
    launch: {
      ...ready.launch,
      signClaimed: [...ready.launch.signClaimed, day],
      makeupDay: makeup ? dayKey(now) : ready.launch.makeupDay,
      makeupCount: makeup ? used + 1 : ready.launch.makeupCount,
    },
  };
  if (day === 1) next = grantSkill(next, purpleChoices().find((skill) => skill.id === choiceId) ?? purpleChoices()[0], 20);
  if (day === 3) next = { ...next, formationLevel: Math.min(5, next.formationLevel + 1) };
  if (day === 6) next = grantSkill(next, goldChoices().find((skill) => skill.id === choiceId) ?? goldChoices()[0], 30);
  if (day === 7) {
    next = grantSkill(next, redChoices().find((skill) => skill.id === choiceId) ?? redChoices()[0], 40);
    next = { ...next, playerTitle: '開山弟子', frame: 'gold' };
  }
  return { state: next, message: `領取第 ${day} 日簽到：元寶 +${reward.ingots}` };
}

export function claimTrialTask(state: GameState, taskId: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const task = TRIAL_TASKS.find((item) => item.id === taskId);
  if (!ready.launch || !task) return { state: ready, message: '無此試煉。' };
  if (launchDay(ready.launch, now) > LAUNCH_GRACE_DAYS) return { state: ready, message: '慶典已結束。' };
  if (launchDay(ready.launch, now) < task.day && launchPhase(ready.launch, now) === 'active') {
    return { state: ready, message: `第 ${task.day} 日才開放。` };
  }
  if (ready.launch.trialDone.includes(taskId)) return { state: ready, message: '已領取。' };
  if (taskProgress(ready, task) < task.need) return { state: ready, message: '任務尚未完成。' };
  return {
    state: {
      ...ready,
      ingots: ready.ingots + 20,
      launch: { ...ready.launch, trialDone: [...ready.launch.trialDone, taskId] },
    },
    message: `試煉完成：${task.name}`,
  };
}

export function claimTrialChest(state: GameState, points: number, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const chest = TRIAL_CHESTS.find((item) => item.points === points);
  if (!ready.launch || !chest) return { state: ready, message: '無此寶箱。' };
  if (ready.launch.trialChests.includes(points)) return { state: ready, message: '已領取。' };
  if (trialPoints(ready.launch) < points) return { state: ready, message: '試煉積分不足。' };
  return {
    state: {
      ...ready,
      ingots: ready.ingots + chest.ingots,
      silver: ready.silver + chest.silver,
      launch: { ...ready.launch, trialChests: [...ready.launch.trialChests, points] },
    },
    message: `試煉寶箱 ${points}：元寶 +${chest.ingots}`,
  };
}

export function buyHalfPriceBun(state: GameState, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch) return { state: ready, message: '尚未開服。' };
  if (ready.launch.bunDay === dayKey(now)) return { state: ready, message: '今日已購買半價包子。' };
  if (ready.silver < 500) return { state: ready, message: '銀兩不足。' };
  return {
    state: {
      ...ready,
      silver: ready.silver - 500,
      wine: ready.wine + 1,
      launch: { ...ready.launch, bunDay: dayKey(now) },
    },
    message: '購得半價體力包子。',
  };
}

export function claimPowerMilestone(state: GameState, power: number, choiceId?: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const row = POWER_MILESTONES.find((item) => item.power === power);
  if (!ready.launch || !row) return { state: ready, message: '無此戰力檔。' };
  if (ready.launch.powerClaimed.includes(power)) return { state: ready, message: '已領取。' };
  if (playerFighter(ready).power < power) return { state: ready, message: '戰力尚未達標。' };
  let next: GameState = {
    ...ready,
    ingots: ready.ingots + row.ingots,
    silver: ready.silver + row.silver,
    launch: { ...ready.launch, powerClaimed: [...ready.launch.powerClaimed, power] },
  };
  if (power >= 500000) next = grantSkill(next, redChoices().find((skill) => skill.id === choiceId) ?? redChoices()[0], 50);
  if (power >= 1000000) next = { ...next, playerTitle: '百萬戰力' };
  return { state: next, message: `戰力達標 ${power}：元寶 +${row.ingots}` };
}

export function claimRealmMilestone(state: GameState, exp: number, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const row = REALM_MILESTONES.find((item) => item.exp === exp);
  if (!ready.launch || !row) return { state: ready, message: '無此閱歷檔。' };
  if (ready.launch.realmClaimed.includes(exp)) return { state: ready, message: '已領取。' };
  if (ready.realmExp < exp) return { state: ready, message: '閱歷尚未達標。' };
  return {
    state: {
      ...ready,
      ingots: ready.ingots + row.ingots,
      launch: { ...ready.launch, realmClaimed: [...ready.launch.realmClaimed, exp] },
    },
    message: `閱歷達標：元寶 +${row.ingots}`,
  };
}

export function claimLunjianReward(state: GameState, id: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch) return { state: ready, message: '尚未開服。' };
  if (ready.launch.lunjianClaimed.includes(id)) return { state: ready, message: '已領取。' };
  const day = launchDay(ready.launch, now);
  if (id === 'buff' && day >= 1) {
    return {
      state: { ...ready, duelPoints: ready.duelPoints + 80, launch: { ...ready.launch, lunjianClaimed: [...ready.launch.lunjianClaimed, id] } },
      message: '領取開服論劍雙倍犒賞。',
    };
  }
  if (id === 'upset' && (ready.launch.counters.betWins ?? 0) >= 1) {
    return {
      state: { ...ready, ingots: ready.ingots + 500, launch: { ...ready.launch, lunjianClaimed: [...ready.launch.lunjianClaimed, id] } },
      message: '領取 50 倍爆冷寶箱。',
    };
  }
  if (id === 'night7' && day >= 7) {
    return {
      state: { ...ready, ingots: ready.ingots + 300, playerTitle: ready.playerTitle === '開山弟子' ? ready.playerTitle : '論劍新魁', launch: { ...ready.launch, lunjianClaimed: [...ready.launch.lunjianClaimed, id] } },
      message: '領取第 7 晚論劍大會獎勵。',
    };
  }
  if (id === 'night14' && day >= 14) {
    return {
      state: { ...ready, ingots: ready.ingots + 400, playerTitle: '開服論劍', launch: { ...ready.launch, lunjianClaimed: [...ready.launch.lunjianClaimed, id] } },
      message: '領取第 14 晚總決賽紀念。',
    };
  }
  return { state: ready, message: '尚未達成。' };
}

function rollSkill(seed: number, goldPlus: boolean): OwnedSkill {
  const pool = SKILL_CATALOG.filter((skill) => (goldPlus ? skill.rarity === 'gold' || skill.rarity === 'red' || skill.rarity === 'mythic' : true));
  const skill = pool[Math.abs(seed) % pool.length] ?? SKILL_CATALOG[0];
  return cloneSkill(skill, 1);
}

export function freeTenPull(state: GameState, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch) return { state: ready, message: '尚未開服。' };
  const day = launchDay(ready.launch, now);
  if (day > LAUNCH_ACTIVE_DAYS) return { state: ready, message: '免費十連僅限開服七日。' };
  if (ready.launch.pullDay === dayKey(now)) return { state: ready, message: '今日免費十連已用。' };
  let next = ready;
  let pity = ready.launch.pity;
  let gotGold = false;
  for (let i = 0; i < 10; i += 1) {
    pity += 1;
    const forceGold = pity >= 30;
    const skill = rollSkill(now + i * 17 + ready.launch.pullCount * 13, forceGold || i === 9 && pity >= 20);
    if (skill.rarity === 'gold' || skill.rarity === 'red' || skill.rarity === 'mythic') {
      gotGold = true;
      pity = 0;
    }
    next = grantSkill(next, skill, 1);
  }
  if (!gotGold && ready.launch.pullCount + 1 >= 3 && pity >= 30) {
    next = grantSkill(next, goldChoices()[0], 1);
    pity = 0;
  }
  return {
    state: {
      ...next,
      launch: {
        ...ready.launch,
        pullDay: dayKey(now),
        pullCount: ready.launch.pullCount + 1,
        pity,
        pullPoints: ready.launch.pullPoints + 10,
      },
    },
    message: `免費十連完成，保底進度 ${pity}/30`,
  };
}

export function exchangePullReward(state: GameState, kind: 'gold' | 'red' | 'formation', choice: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch) return { state: ready, message: '尚未開服。' };
  const cost = kind === 'formation' ? 20 : kind === 'red' ? 40 : 25;
  if (ready.launch.pullPoints < cost) return { state: ready, message: '積分不足。' };
  let next: GameState = { ...ready, launch: { ...ready.launch, pullPoints: ready.launch.pullPoints - cost } };
  if (kind === 'formation') {
    const formation = FORMATION_LIST.find((item) => item.name === choice) ?? FORMATION_LIST[0];
    next = { ...next, formationId: formation.name };
  } else {
    const pool = kind === 'red' ? redChoices() : goldChoices();
    next = grantSkill(next, pool.find((skill) => skill.id === choice) ?? pool[0], 25);
  }
  return { state: next, message: '兌換成功。' };
}

export function redeemLaunchCode(state: GameState, raw: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const code = raw.trim().toUpperCase();
  const reward = LAUNCH_CODES[code];
  if (!ready.launch || !reward) return { state: ready, message: '禮包碼無效。' };
  if (ready.launch.codes.includes(code)) return { state: ready, message: '此禮包碼已兌換。' };
  return {
    state: {
      ...ready,
      ingots: ready.ingots + reward.ingots,
      silver: ready.silver + reward.silver,
      launch: {
        ...ready.launch,
        codes: [...ready.launch.codes, code],
        pullPoints: ready.launch.pullPoints + reward.points,
      },
    },
    message: `${reward.label}：元寶 +${reward.ingots}`,
  };
}

export function claimFirstLogin(state: GameState, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch || ready.launch.firstLoginClaimed) return { state: ready, message: '首登禮已領。' };
  return {
    state: {
      ...ready,
      ingots: ready.ingots + 200,
      silver: ready.silver + 5000,
      launch: { ...ready.launch, firstLoginClaimed: true },
    },
    message: '江湖召集令：元寶 +200',
  };
}

export function importOpponentCode(state: GameState, code: string, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  const clean = code.trim().toUpperCase();
  if (!ready.launch || !/^XK-\d{4}$/.test(clean)) return { state: ready, message: '對手碼格式應為 XK-1234。' };
  if (clean === ready.launch.myCode) return { state: ready, message: '不可匯入自己的對手碼。' };
  return { state: { ...ready, launch: { ...ready.launch, importedCode: clean } }, message: `已匯入對手碼 ${clean}，完成一場切磋即可領獎。` };
}

export function claimSparReward(state: GameState, now = Date.now()): LaunchRewardNote {
  const ready = ensureLaunchState(state, now);
  if (!ready.launch?.importedCode) return { state: ready, message: '請先匯入對手碼。' };
  if (ready.launch.sparClaimed) return { state: ready, message: '切磋禮已領。' };
  if (ready.launch.sparWins < 1) return { state: ready, message: '尚未完成切磋。' };
  return {
    state: {
      ...ready,
      silver: ready.silver + 8000,
      launch: { ...ready.launch, sparClaimed: true, pullPoints: ready.launch.pullPoints + 8 },
    },
    message: '俠客集結切磋禮已入庫。',
  };
}

export function unclaimedLaunchCount(state: GameState, now = Date.now()): number {
  const ready = ensureLaunchState(state, now);
  const launch = ready.launch;
  if (!launch || launchPhase(launch, now) === 'ended') return 0;
  let count = 0;
  for (let day = 1; day <= 7; day += 1) if (canClaimSign(ready, day, now)) count += 1;
  for (const task of TRIAL_TASKS) {
    if (!launch.trialDone.includes(task.id) && taskProgress(ready, task) >= task.need && launchDay(launch, now) >= task.day) count += 1;
  }
  for (const chest of TRIAL_CHESTS) if (!launch.trialChests.includes(chest.points) && trialPoints(launch) >= chest.points) count += 1;
  const power = playerFighter(ready).power;
  for (const row of POWER_MILESTONES) if (!launch.powerClaimed.includes(row.power) && power >= row.power) count += 1;
  for (const row of REALM_MILESTONES) if (!launch.realmClaimed.includes(row.exp) && ready.realmExp >= row.exp) count += 1;
  if (!launch.firstLoginClaimed) count += 1;
  if (launchDay(launch, now) <= 7 && launch.pullDay !== dayKey(now)) count += 1;
  if (!launch.lunjianClaimed.includes('buff')) count += 1;
  if (launch.importedCode && launch.sparWins >= 1 && !launch.sparClaimed) count += 1;
  return count;
}

export function realmIngotsTotal(): number {
  return REALM_MILESTONES.reduce((sum, row) => sum + row.ingots, 0);
}
