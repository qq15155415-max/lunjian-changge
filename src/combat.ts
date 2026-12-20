import type { CombatResult, CombatRound, Fighter, SkillDamageRow } from './types';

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

export function simulateCombat(left: Fighter, right: Fighter, salt = 'huashan'): CombatResult {
  const rand = rng(hash(`${left.id}:${right.id}:${salt}:${left.power}:${right.power}`));
  let leftHp = left.stats.hp;
  let rightHp = right.stats.hp;
  const rounds: CombatRound[] = [];
  const leftRows = emptyRows(left);
  const rightRows = emptyRows(right);

  for (let round = 1; round <= 10; round += 1) {
    const order: Array<'left' | 'right'> = left.stats.qi + left.stats.dodge >= right.stats.qi + right.stats.dodge
      ? ['left', 'right']
      : ['right', 'left'];
    for (const actor of order) {
      if (leftHp <= 0 || rightHp <= 0) break;
      const self = actor === 'left' ? left : right;
      const foe = actor === 'left' ? right : left;
      const skill = self.build[(round + (actor === 'left' ? 0 : 2)) % self.build.length];
      const hitChance = Math.min(0.95, Math.max(0.45, (self.stats.hit - foe.stats.dodge) / 100 + 0.55));
      if (rand() > hitChance) {
        rounds.push({
          round,
          actor,
          skillName: skill.name,
          skillId: skill.id,
          damage: 0,
          crit: false,
          combo: false,
          text: `${self.name}使出「${skill.name}」，被${foe.name}閃過。`,
        });
        continue;
      }
      const crit = rand() * 100 < self.stats.crit;
      const combo = rand() * 100 < self.stats.combo;
      const raw = self.stats.atk + skill.power + skill.level * 0.35 - foe.stats.def * 0.45;
      let damage = Math.max(18, Math.round(raw * (crit ? 1.55 : 1) * (combo ? 1.28 : 1)));
      if (skill.kind === 'guard') damage = Math.round(damage * 0.55);
      if (actor === 'left') rightHp -= damage;
      else leftHp -= damage;
      const rows = actor === 'left' ? leftRows : rightRows;
      const row = rows.find((r) => r.skillId === skill.id);
      if (row) {
        row.damage += damage;
        if (crit) row.crits += 1;
        if (combo) row.combos += 1;
      }
      rounds.push({
        round,
        actor,
        skillName: skill.name,
        skillId: skill.id,
        damage,
        crit,
        combo,
        text: `${self.name}「${skill.name}」擊中${foe.name}，造成 ${damage} 傷害${crit ? '，暴擊！' : ''}${combo ? '，連擊！' : ''}`,
      });
    }
    if (leftHp <= 0 || rightHp <= 0) break;
  }

  const winner: 'left' | 'right' = leftHp === rightHp ? (left.power >= right.power ? 'left' : 'right') : leftHp > rightHp ? 'left' : 'right';
  const fillShare = (rows: SkillDamageRow[]) => {
    const total = rows.reduce((s, r) => s + r.damage, 0) || 1;
    rows.forEach((r) => {
      r.share = Math.round((r.damage / total) * 1000) / 10;
    });
    rows.sort((a, b) => b.damage - a.damage);
  };
  fillShare(leftRows);
  fillShare(rightRows);

  const playerWon = winner === 'left';
  const diagnosis = playerWon
    ? `${left.name}以更高的命中與絕學爆發壓過${right.name}。`
    : `${right.name}的防禦與閃避化解了多數攻勢，${left.name}需要改走剋制流派。`;
  const advice = playerWon
    ? '可維持目前九宮，並把主力絕學突破至一百五十級。'
    : '建議提高輕功與奇門比重，並把金、紅階武學放入前排。';

  return {
    winner,
    left,
    right,
    leftHp: Math.max(0, leftHp),
    rightHp: Math.max(0, rightHp),
    rounds,
    leftDamage: leftRows,
    rightDamage: rightRows,
    diagnosis,
    advice,
  };
}

export function oddsFor(left: Fighter, right: Fighter): { oddsLeft: number; oddsRight: number } {
  const total = left.power + right.power;
  const pLeft = left.power / total;
  const oddsLeft = Math.min(50, Math.max(1.15, Math.round((1 / pLeft) * 100) / 100));
  const oddsRight = Math.min(50, Math.max(1.15, Math.round((1 / (1 - pLeft)) * 100) / 100));
  if (Math.abs(left.power - right.power) > 280) {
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
  return `${left.sect}與${right.sect}勢均力敵，勝負看九宮配招與臨場爆發。`;
}
