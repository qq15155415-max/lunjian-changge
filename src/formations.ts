import {
  WULIN_COUNTER_MATRIX,
  WULIN_FORMATION_NAMES,
  WULIN_FORMATIONS,
  formationCounterPct,
} from './data/wulinDatabase';

export interface FormationDef {
  id: string;
  name: string;
  emblem: string;
}

export interface FormationFighter {
  sect: string;
  sectIndex?: number;
  build?: Array<{ id?: string; name?: string; kind?: string }>;
  formationId?: string;
  formationLevel?: number;
}

export type FormationRelation = 'counter' | 'countered' | 'even';

export interface FormationMatchup {
  ours: FormationDef;
  theirs: FormationDef;
  relation: FormationRelation;
  bonusPct: number;
  dealtByLeft: number;
  dealtByRight: number;
  lines: [string, string];
}

function emblemFor(name: string): string {
  return name.replace(/陣|圈/, '').slice(0, 1) || '陣';
}

export const FORMATIONS: Record<string, FormationDef> = Object.fromEntries(
  WULIN_FORMATION_NAMES.map((name) => [name, { id: name, name, emblem: emblemFor(name) }]),
);

export const FORMATION_LIST = WULIN_FORMATIONS;

const SECT_FORMATION: Record<string, string> = {
  華山: '絕情漁網陣',
  華山派: '絕情漁網陣',
  武當: '真武七截陣',
  武當派: '真武七截陣',
  少林: '少林羅漢陣',
  少林派: '少林羅漢陣',
  丐幫: '丐幫打狗陣',
  明教: '明教五行陣',
  崑崙: '昆侖兩儀陣',
  崑崙派: '昆侖兩儀陣',
  大理: '六脈神劍陣',
  大理段氏: '六脈神劍陣',
  唐門: '天風銀雨陣',
  血刀: '千面搜殺陣',
  血刀門: '千面搜殺陣',
  古墓: '恒山七劍陣',
  古墓派: '恒山七劍陣',
  峨眉: '大五行劍陣',
  峨眉派: '大五行劍陣',
  全真: '天罡北斗陣',
  全真教: '天罡北斗陣',
  逍遙: '斗轉七星陣',
  逍遙派: '斗轉七星陣',
  銅人: '金剛伏魔圈',
  銅人門: '金剛伏魔圈',
  崆峒: '正反四象陣',
  崆峒派: '正反四象陣',
  神刀: '七星飛錘陣',
  神刀門: '七星飛錘陣',
};

function blobOf(fighter: FormationFighter): string {
  const skills = (fighter.build ?? []).map((skill) => `${skill.id ?? ''} ${skill.name ?? ''} ${skill.kind ?? ''}`).join(' ');
  return `${fighter.sect} ${skills}`;
}

export function formationForFighter(fighter: FormationFighter): FormationDef {
  if (fighter.formationId && FORMATIONS[fighter.formationId]) return FORMATIONS[fighter.formationId];
  const mapped = SECT_FORMATION[fighter.sect];
  if (mapped && FORMATIONS[mapped]) return FORMATIONS[mapped];
  const blob = blobOf(fighter);
  if (/獨孤|華山|劍/.test(blob)) return FORMATIONS['絕情漁網陣'];
  if (/丐|打狗/.test(blob)) return FORMATIONS['丐幫打狗陣'];
  if (/武當|真武|太極/.test(blob)) return FORMATIONS['真武七截陣'];
  if (/少林|羅漢/.test(blob)) return FORMATIONS['少林羅漢陣'];
  const fallback = WULIN_FORMATION_NAMES[(fighter.sectIndex ?? 0) % WULIN_FORMATION_NAMES.length];
  return FORMATIONS[fallback];
}

export function formationMatchup(left: FormationFighter, right: FormationFighter): FormationMatchup {
  const ours = formationForFighter(left);
  const theirs = formationForFighter(right);
  const pct = formationCounterPct(ours.name, theirs.name);
  const relation: FormationRelation = pct > 0 ? 'counter' : pct < 0 ? 'countered' : 'even';
  const bonusPct = Math.abs(pct);
  const dealtByLeft = 1 + pct / 100;
  const dealtByRight = 1 - pct / 100;
  const sign = pct > 0 ? `+${pct}%` : `${pct}%`;
  const lines: [string, string] = pct > 0
    ? [`我方【${ours.name}】剋制對方【${theirs.name}】，`, `陣法相剋 ${sign}，我方啟用 ${sign} 增減傷效果！`]
    : pct < 0
      ? [`對方【${theirs.name}】剋制我方【${ours.name}】，`, `被剋 ${sign}，我方增減傷 ${sign}！`]
      : [`我方【${ours.name}】對陣對方【${theirs.name}】，`, '雙方陣勢相持，增減傷 +0%。'];
  return { ours, theirs, relation, bonusPct, dealtByLeft, dealtByRight, lines };
}

export function formationActiveBonus(name: string, level: number): string {
  const entry = WULIN_FORMATIONS.find((item) => item.name === name);
  const key = `${Math.max(1, Math.min(5, level))}級`;
  return entry?.active_by_level[key] ?? '';
}

export { WULIN_COUNTER_MATRIX, WULIN_FORMATION_NAMES };
