import {
  STATUS_META,
  hasStatus,
  immunityFor,
  resolveStatus,
  skillProfile,
  tickStatuses,
  upsertStatus,
  type ActiveStatus,
  type DebuffId,
  type StatusId,
} from './status';
import { formationMatchup } from './formations';
import { isOffensiveSkill, isPassiveSkill, neigongSkill, outerSkills, qinggongSkill } from './deck';
import type { CombatResult, CombatRound, Fighter, OwnedSkill, SkillDamageRow } from './types';

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function emptyRows(fighter: Fighter): SkillDamageRow[] {
  return fighter.build.map((skill) => ({
    skillId: skill.id,
    name: skill.name,
    kind: skill.kind,
    rarity: skill.rarity,
    level: skill.level,
    damage: 0,
    share: 0,
    crits: 0,
    combos: 0,
  }));
}

interface SideState {
  fighter: Fighter;
  hp: number;
  mp: number;
  qi: number;
  statuses: ActiveStatus[];
  rows: SkillDamageRow[];
  outerCursor: number;
}

function snapshot(round: number, actor: 'left' | 'right', skill: OwnedSkill, left: SideState, right: SideState, extra: Partial<CombatRound>): CombatRound {
  return {
    round,
    actor,
    skillName: skill.name,
    skillId: skill.id,
    damage: 0,
    crit: false,
    combo: false,
    text: '',
    leftHp: Math.max(0, Math.round(left.hp)),
    rightHp: Math.max(0, Math.round(right.hp)),
    leftMp: Math.max(0, Math.round(left.mp)),
    rightMp: Math.max(0, Math.round(right.mp)),
    leftQi: Math.max(0, Math.min(100, Math.round(left.qi))),
    rightQi: Math.max(0, Math.min(100, Math.round(right.qi))),
    leftStatuses: left.statuses.map((item) => ({ ...item })),
    rightStatuses: right.statuses.map((item) => ({ ...item })),
    popups: [],
    applied: [],
    immune: [],
    ...extra,
  };
}

function livingAtk(side: SideState): number {
  let atk = side.fighter.stats.atk;
  if (hasStatus(side.statuses, 'weaken')) atk *= 0.75;
  if (hasStatus(side.statuses, 'st_灼燒')) atk *= 0.82;
  if (hasStatus(side.statuses, 'st_昂揚')) atk *= 1.18;
  return atk;
}

function livingDef(side: SideState): number {
  let def = side.fighter.stats.def;
  if (hasStatus(side.statuses, 'armor_break')) def *= 0.7;
  if (hasStatus(side.statuses, 'st_灼燒')) def *= 0.82;
  if (hasStatus(side.statuses, 'st_固防')) def *= 1.16;
  return def;
}

function qiGain(side: SideState): number {
  let gain = 18 + side.fighter.stats.qi * 0.08;
  if (hasStatus(side.statuses, 'frost') || hasStatus(side.statuses, 'seal')) gain *= hasStatus(side.statuses, 'seal') ? 0 : 0.7;
  if (hasStatus(side.statuses, 'qi_boost') || hasStatus(side.statuses, 'st_提氣')) gain *= 1.3;
  const light = qinggongSkill(side.fighter.build);
  if (light) gain *= 1.08 + Math.min(0.22, light.level * 0.004);
  return gain;
}

function applyTick(side: SideState, tag: 'left' | 'right'): NonNullable<CombatRound['popups']> {
  const popups: NonNullable<CombatRound['popups']> = [];
  const maxHp = side.fighter.stats.hp;
  if (hasStatus(side.statuses, 'bleed')) {
    const dmg = Math.max(6, Math.round(maxHp * 0.035));
    side.hp -= dmg;
    popups.push({ side: tag, text: `-${dmg} 流血`, tone: 'bleed' });
  }
  if (hasStatus(side.statuses, 'poison')) {
    const dmg = Math.max(6, Math.round(maxHp * 0.04));
    side.hp -= dmg;
    popups.push({ side: tag, text: `-${dmg} 中毒`, tone: 'poison' });
  }
  if (hasStatus(side.statuses, 'st_內傷')) {
    const dmg = Math.max(4, Math.round(maxHp * 0.025));
    side.hp -= dmg;
    popups.push({ side: tag, text: `-${dmg} 內傷`, tone: 'status' });
  }
  if (hasStatus(side.statuses, 'regen') || hasStatus(side.statuses, 'st_活血')) {
    const heal = Math.max(8, Math.round(maxHp * 0.04));
    side.hp = Math.min(maxHp, side.hp + heal);
    popups.push({ side: tag, text: `+${heal}`, tone: 'heal' });
    popups.push({ side: tag, text: '回血', tone: 'status' });
  }
  if (hasStatus(side.statuses, 'disperse_qi')) {
    side.mp = Math.max(0, side.mp - 12);
  } else {
    side.mp = Math.min(side.fighter.stats.mp, side.mp + 8);
  }
  return popups;
}

function tryApplyDebuff(target: SideState, id: DebuffId, turns: number): { applied: boolean; immune: boolean } {
  const immuneId = immunityFor(id);
  if (immuneId && hasStatus(target.statuses, immuneId)) return { applied: false, immune: true };
  target.statuses = upsertStatus(target.statuses, id, turns);
  return { applied: true, immune: false };
}

function basicSkill(): OwnedSkill {
  return {
    id: 'basic',
    name: '普通攻擊',
    kind: 'fist',
    rarity: 'white',
    power: 8,
    desc: '封穴之下只能普通攻擊。',
    icon: './assets/skills/skill_01.jpg',
    level: 1,
  };
}

function withPassiveStats(fighter: Fighter): Fighter {
  const inner = neigongSkill(fighter.build);
  const light = qinggongSkill(fighter.build);
  const innerLv = inner?.level ?? 0;
  const lightLv = light?.level ?? 0;
  return {
    ...fighter,
    stats: {
      ...fighter.stats,
      atk: fighter.stats.atk + Math.round(innerLv * 0.35),
      def: fighter.stats.def + Math.round(innerLv * 0.28),
      hp: fighter.stats.hp + innerLv * 6,
      mp: fighter.stats.mp + innerLv * 5,
      qi: fighter.stats.qi + Math.round(lightLv * 0.7),
      dodge: fighter.stats.dodge + Math.round(lightLv * 0.55) + (light ? 4 : 0),
      hit: fighter.stats.hit + Math.round(lightLv * 0.25),
      combo: fighter.stats.combo + Math.round(lightLv * 0.2),
    },
  };
}

function nextOuterSkill(self: SideState, sealed: boolean): OwnedSkill {
  if (sealed) return basicSkill();
  const arts = outerSkills(self.fighter.build);
  if (!arts.length) return basicSkill();
  const skill = arts[self.outerCursor % arts.length];
  self.outerCursor += 1;
  return skill;
}

function procInner(round: number, actor: 'left' | 'right', left: SideState, right: SideState, rand: () => number): CombatRound | null {
  const self = actor === 'left' ? left : right;
  const skill = neigongSkill(self.fighter.build);
  if (!skill) return null;
  const popups: NonNullable<CombatRound['popups']> = [];
  const applied: StatusId[] = [];
  const cycle = (round + (actor === 'left' ? 0 : 1)) % 4;
  let label = '回內';
  if (cycle === 0) {
    const gain = Math.max(18, Math.round(self.fighter.stats.mp * 0.08) + skill.level);
    self.mp = Math.min(self.fighter.stats.mp, self.mp + gain);
    popups.push({ side: actor, text: `+${gain}`, tone: 'qi' });
    popups.push({ side: actor, text: '回內', tone: 'status' });
    popups.push({ side: actor, text: '運功回內', tone: 'status' });
    label = '回內';
  } else if (cycle === 1) {
    self.statuses = upsertStatus(self.statuses, 'qi_boost', 2);
    applied.push('qi_boost');
    self.qi = Math.min(100, self.qi + 10);
    popups.push({ side: actor, text: '提氣', tone: 'status' });
    label = '提氣';
  } else if (cycle === 2) {
    self.statuses = upsertStatus(self.statuses, 'dmg_reduce', 2);
    self.statuses = upsertStatus(self.statuses, 'immune_dot', 2);
    applied.push('dmg_reduce', 'immune_dot');
    popups.push({ side: actor, text: '護盾', tone: 'status' });
    popups.push({ side: actor, text: '護體真氣', tone: 'status' });
    label = '護盾';
  } else {
    const heal = Math.max(8, Math.round(self.fighter.stats.hp * 0.018) + Math.round(skill.level * 0.4));
    self.hp = Math.min(self.fighter.stats.hp, self.hp + heal);
    popups.push({ side: actor, text: `+${heal}`, tone: 'heal' });
    popups.push({ side: actor, text: '回血', tone: 'status' });
    label = '回血';
  }
  if (rand() < 0.28) {
    self.statuses = self.statuses.filter((item) => item.id !== 'poison' && item.id !== 'bleed' && item.id !== 'weaken');
    popups.push({ side: actor, text: '淨化', tone: 'status' });
  }
  return snapshot(round, actor, skill, left, right, {
    damage: 0,
    text: `${self.fighter.name}運轉「${skill.name}」，${label}。`,
    popups,
    applied,
    passive: 'neigong',
    buffLabel: label,
  });
}

function procLight(round: number, actor: 'left' | 'right', left: SideState, right: SideState, rand: () => number): CombatRound | null {
  const self = actor === 'left' ? left : right;
  const skill = qinggongSkill(self.fighter.build);
  if (!skill) return null;
  if (rand() > 0.62) return null;
  const popups: NonNullable<CombatRound['popups']> = [];
  const applied: StatusId[] = [];
  const first = rand() < 0.5;
  const label = first ? '先手提速' : '輕功閃避';
  self.qi = Math.min(100, self.qi + 8 + Math.round(skill.level * 0.2));
  self.statuses = upsertStatus(self.statuses, 'qi_boost', 1);
  applied.push('qi_boost');
  popups.push({ side: actor, text: label, tone: 'status' });
  popups.push({ side: actor, text: '提氣', tone: 'status' });
  return snapshot(round, actor, skill, left, right, {
    damage: 0,
    text: `${self.fighter.name}展開「${skill.name}」，${label}。`,
    popups,
    applied,
    passive: 'qinggong',
    buffLabel: label,
  });
}

export function simulateCombat(leftFighter: Fighter, rightFighter: Fighter, salt = 'huashan'): CombatResult {
  const leftReady = withPassiveStats(leftFighter);
  const rightReady = withPassiveStats(rightFighter);
  const rand = rng(hash(`${leftReady.id}:${rightReady.id}:${salt}:${leftReady.power}:${rightReady.power}`));
  const left: SideState = {
    fighter: leftReady,
    hp: leftReady.stats.hp,
    mp: leftReady.stats.mp,
    qi: 36,
    statuses: [],
    rows: emptyRows(leftReady),
    outerCursor: 0,
  };
  const right: SideState = {
    fighter: rightReady,
    hp: rightReady.stats.hp,
    mp: rightReady.stats.mp,
    qi: 36,
    statuses: [],
    rows: emptyRows(rightReady),
    outerCursor: 0,
  };
  const rounds: CombatRound[] = [];
  const matchup = formationMatchup(leftReady, rightReady);

  const strike = (
    round: number,
    actor: 'left' | 'right',
    skill: OwnedSkill,
    opts: { comboFollow?: boolean; counter?: boolean; allowTriggers: boolean },
  ): void => {
    const self = actor === 'left' ? left : right;
    const foe = actor === 'left' ? right : left;
    const foeSide: 'left' | 'right' = actor === 'left' ? 'right' : 'left';
    if (isPassiveSkill(skill)) return;
    const profile = skillProfile(skill);
    const popups: CombatRound['popups'] = [];
    const applied: StatusId[] = [];
    const immune: StatusId[] = [];

    const hitDelta = (self.fighter.stats.hit - foe.fighter.stats.dodge) / 220;
    const blind = hasStatus(self.statuses, 'st_目盲') ? 0.12 : 0;
    const light = qinggongSkill(foe.fighter.build);
    const lightDodge = light ? 0.04 + Math.min(0.12, light.level * 0.003) : 0;
    const hitChance = Math.min(0.95, Math.max(0.45, 0.95 + Math.max(-0.2, Math.min(0.45, hitDelta)) - blind - lightDodge));
    if (!opts.comboFollow && !opts.counter && rand() > hitChance) {
      rounds.push(snapshot(round, actor, skill, left, right, {
        dodge: true,
        text: `${self.fighter.name}使出「${skill.name}」，被${foe.fighter.name}閃過。`,
        popups: [{ side: foeSide, text: light ? '輕功閃避' : '閃避', tone: 'dodge' }],
      }));
      return;
    }

    const crit = rand() * 100 < self.fighter.stats.crit;
    let combo = false;
    if (opts.allowTriggers && !opts.comboFollow && !opts.counter) {
      const wantsCombo = rand() * 100 < self.fighter.stats.combo || Boolean(profile.combo && rand() < 0.45);
      if (wantsCombo && hasStatus(foe.statuses, 'immune_combo')) {
        immune.push('immune_combo');
        popups.push({ side: foeSide, text: '免疫', tone: 'immune' });
      } else {
        combo = wantsCombo;
      }
    }

    const power = skill.power + skill.level * 0.7;
    let raw = (livingAtk(self) - livingDef(foe) * 0.55) * 0.72 + power * 1.35 + 8;
    if (hasStatus(self.statuses, 'st_加力') || hasStatus(self.statuses, 'st_會心')) raw += 8;
    if (hasStatus(foe.statuses, 'dmg_amplify') || hasStatus(foe.statuses, 'st_破綻')) raw *= 1.25;
    if (hasStatus(foe.statuses, 'dmg_reduce')) raw *= 0.7;
    const mpRatio = Math.max(0, Math.min(1, foe.mp / Math.max(1, foe.fighter.stats.mp)));
    raw *= 1 - mpRatio * 0.18;
    raw *= 0.95 + rand() * 0.1;
    const cap = Math.max(36, self.fighter.stats.atk * 2.8);
    let damage = Math.max(16, Math.min(cap, Math.round(raw * (crit ? 1.55 : 1) * (opts.comboFollow ? 0.72 : 1))));
    if (skill.kind === 'guard') damage = Math.round(damage * 0.55);
    damage = Math.max(1, Math.round(damage * (actor === 'left' ? matchup.dealtByLeft : matchup.dealtByRight)));
    foe.hp -= damage;

    const row = self.rows.find((item) => item.skillId === skill.id);
    if (row) {
      row.damage += damage;
      if (crit) row.crits += 1;
      if (combo || opts.comboFollow) row.combos += 1;
    }

    if (crit) {
      popups.push({ side: foeSide, text: '會心', tone: 'crit' });
      popups.push({ side: foeSide, text: '暴擊', tone: 'crit' });
    }
    popups.push({ side: foeSide, text: `-${damage}`, tone: crit ? 'crit' : 'damage' });
    if (opts.comboFollow) popups.push({ side: actor, text: '連擊', tone: 'combo' });
    if (opts.counter) popups.push({ side: actor, text: '反擊', tone: 'counter' });

    let lifesteal = 0;
    if (profile.lifesteal && damage > 0) {
      lifesteal = Math.max(4, Math.round(damage * profile.lifesteal));
      self.hp = Math.min(self.fighter.stats.hp, self.hp + lifesteal);
      popups.push({ side: actor, text: `+${lifesteal} 吸血`, tone: 'lifesteal' });
    }

    if (!opts.comboFollow && !opts.counter) {
      for (const grant of profile.grant) {
        if (skill.kind === 'neigong' || skill.kind === 'qinggong') continue;
        self.statuses = upsertStatus(self.statuses, grant.id, grant.turns);
        applied.push(grant.id);
        popups.push({ side: actor, text: `${grant.id === 'dmg_reduce' ? '傷害減免' : grant.id === 'regen' ? '回血' : grant.id === 'qi_boost' ? '聚氣提升' : grant.id === 'immune_combo' ? '免疫連擊' : grant.id === 'immune_dot' ? '免疫毒血' : '免疫控制'}!`, tone: 'status' });
        if (grant.id === 'qi_boost') popups.push({ side: actor, text: '提氣', tone: 'status' });
      }
      for (const inflict of profile.inflict) {
        if (rand() > inflict.chance) continue;
        const result = tryApplyDebuff(foe, inflict.id, inflict.turns);
        if (result.immune) {
          immune.push(inflict.id);
          popups.push({ side: foeSide, text: '免疫', tone: 'immune' });
        } else if (result.applied) {
          applied.push(inflict.id);
          const label = resolveStatus(inflict.id)?.name ?? STATUS_META[inflict.id]?.name ?? inflict.id;
          popups.push({ side: foeSide, text: `${label}!`, tone: 'status' });
        }
      }
    }

    const textBits = [
      `${self.fighter.name}「${skill.name}」擊中${foe.fighter.name}，造成 ${damage} 傷害`,
      crit ? '會心' : '',
      combo ? '連擊' : '',
      opts.counter ? '反擊' : '',
      lifesteal ? `吸血 ${lifesteal}` : '',
    ].filter(Boolean);

    rounds.push(snapshot(round, actor, skill, left, right, {
      damage,
      crit,
      combo,
      counter: Boolean(opts.counter),
      lifesteal,
      sealed: skill.id === 'basic',
      applied,
      immune,
      popups,
      text: `${textBits.join('，')}。`,
    }));

    if (combo) {
      strike(round, actor, skill, { comboFollow: true, allowTriggers: false });
    }

    if (opts.allowTriggers && !opts.counter && foe.hp > 0 && self.hp > 0) {
      const counterChance = 0.14 + (skillProfile(outerSkills(foe.fighter.build)[0] ?? skill).counterBonus ?? 0) + (hasStatus(foe.statuses, 'dmg_reduce') ? 0.06 : 0);
      if (rand() < counterChance) {
        const counterSkill = hasStatus(foe.statuses, 'seal') ? basicSkill() : nextOuterSkill(foe, false);
        if (isOffensiveSkill(counterSkill)) {
          strike(round, foeSide, counterSkill, { counter: true, allowTriggers: false });
        }
      }
    }
  };

  for (let round = 1; round <= 10; round += 1) {
    const order: Array<'left' | 'right'> = left.qi > right.qi
      ? ['left', 'right']
      : right.qi > left.qi
        ? ['right', 'left']
        : ['left', 'right'];
    for (const actor of order) {
      if (left.hp <= 0 || right.hp <= 0) break;
      const self = actor === 'left' ? left : right;
      const tickPopups = applyTick(self, actor);
      self.qi = Math.min(100, self.qi + qiGain(self));
      if (left.hp <= 0 || right.hp <= 0) {
        const skill = outerSkills(self.fighter.build)[0] ?? basicSkill();
        rounds.push(snapshot(round, actor, skill, left, right, {
          text: `${self.fighter.name}的異常狀態發作。`,
          popups: tickPopups,
        }));
        break;
      }
      const innerRound = procInner(round, actor, left, right, rand);
      if (innerRound) {
        if (tickPopups.length) innerRound.popups = [...tickPopups, ...(innerRound.popups ?? [])];
        rounds.push(innerRound);
      }
      const lightRound = procLight(round, actor, left, right, rand);
      if (lightRound) rounds.push(lightRound);
      if (left.hp <= 0 || right.hp <= 0) break;
      const sealed = hasStatus(self.statuses, 'seal') || hasStatus(self.statuses, 'st_繳械');
      const skill = nextOuterSkill(self, sealed);
      const before = rounds.length;
      strike(round, actor, skill, { allowTriggers: true });
      if (!innerRound && rounds[before] && tickPopups.length) {
        rounds[before] = { ...rounds[before], popups: [...tickPopups, ...(rounds[before].popups ?? [])] };
      }
      self.statuses = tickStatuses(self.statuses);
      if (rounds.length > 64) break;
    }
    if (left.hp <= 0 || right.hp <= 0 || rounds.length > 64) break;
  }

  const winner: 'left' | 'right' = left.hp === right.hp ? (leftReady.power >= rightReady.power ? 'left' : 'right') : left.hp > right.hp ? 'left' : 'right';
  const fillShare = (rows: SkillDamageRow[]) => {
    const total = rows.reduce((s, r) => s + r.damage, 0) || 1;
    rows.forEach((r) => {
      r.share = Math.round((r.damage / total) * 1000) / 10;
    });
    rows.sort((a, b) => b.damage - a.damage);
  };
  fillShare(left.rows);
  fillShare(right.rows);

  const playerWon = winner === 'left';
  return {
    winner,
    left: leftReady,
    right: rightReady,
    leftHp: Math.max(0, Math.round(left.hp)),
    rightHp: Math.max(0, Math.round(right.hp)),
    rounds,
    leftDamage: left.rows,
    rightDamage: right.rows,
    diagnosis: playerWon
      ? `${leftReady.name}以出招外功與內功輕功配合壓過${rightReady.name}。`
      : `${rightReady.name}的防禦、免疫與閃避化解了多數攻勢，${leftReady.name}需要改走剋制流派。`,
    advice: playerWon
      ? '可維持目前六格配招，並逐步把外功突破至更高品階。'
      : '建議提高輕功閃避與內功護體，並把更強的外功放入出招四格。',
    formation: {
      ours: matchup.ours.name,
      theirs: matchup.theirs.name,
      emblem: matchup.ours.emblem,
      lines: matchup.lines,
      bonusPct: matchup.bonusPct,
      relation: matchup.relation,
    },
  };
}

export function oddsFor(left: Fighter, right: Fighter): { oddsLeft: number; oddsRight: number } {
  const total = left.power + right.power;
  const pLeft = left.power / total;
  const oddsLeft = Math.min(50, Math.max(1.15, Math.round((1 / pLeft) * 100) / 100));
  const oddsRight = Math.min(50, Math.max(1.15, Math.round((1 / (1 - pLeft)) * 100) / 100));
  if (Math.abs(left.power - right.power) > 90) {
    return left.power < right.power ? { oddsLeft: 50, oddsRight: 1.18 } : { oddsLeft: 1.18, oddsRight: 50 };
  }
  return { oddsLeft, oddsRight };
}

export function counterBanner(left: Fighter, right: Fighter): string {
  const order = ['華山派', '血刀門', '少林派', '幽冥教', '武當派', '百花宮'];
  const a = order.indexOf(left.sect);
  const b = order.indexOf(right.sect);
  if ((a + 1) % 6 === b) return `${left.sect}剋制${right.sect}，劍走偏鋒可擴大優勢。`;
  if ((b + 1) % 6 === a) return `${right.sect}剋制${left.sect}，宜以奇門與輕功拆招。`;
  return `${left.sect}與${right.sect}勢均力敵，勝負看出招外功與內功輕功配合。`;
}

export function offensiveRounds(result: CombatResult, actor?: 'left' | 'right'): CombatRound[] {
  return result.rounds.filter((round) => {
    if (round.passive) return false;
    if (actor && round.actor !== actor) return false;
    const fighter = round.actor === 'left' ? result.left : result.right;
    const skill = fighter.build.find((item) => item.id === round.skillId || item.name === round.skillName);
    if (round.skillId === 'basic') return true;
    return isOffensiveSkill(skill);
  });
}
