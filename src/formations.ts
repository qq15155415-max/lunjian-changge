export interface FormationDef {
  id: string;
  name: string;
  emblem: string;
}

export interface FormationFighter {
  sect: string;
  sectIndex?: number;
  build?: Array<{ id?: string; name?: string; kind?: string }>;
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

export const FORMATIONS: Record<string, FormationDef> = {
  yu: { id: 'yu', name: '絕情漁網陣', emblem: '漁' },
  bagua: { id: 'bagua', name: '八卦劍陣', emblem: '卦' },
  zhenwu: { id: 'zhenwu', name: '真武七截陣', emblem: '武' },
  shaolin: { id: 'shaolin', name: '羅漢伏魔陣', emblem: '羅' },
  blood: { id: 'blood', name: '血煞刀陣', emblem: '煞' },
  han: { id: 'han', name: '寒冰玄冥陣', emblem: '冰' },
  dog: { id: 'dog', name: '打狗棒陣', emblem: '狗' },
  bell: { id: 'bell', name: '金鐘罩陣', emblem: '鐘' },
};

const COUNTER: Record<string, string> = {
  yu: 'bagua',
  bagua: 'zhenwu',
  zhenwu: 'shaolin',
  shaolin: 'blood',
  blood: 'han',
  han: 'dog',
  dog: 'bell',
  bell: 'yu',
};

const FALLBACK = ['yu', 'bagua', 'zhenwu', 'shaolin', 'blood', 'han', 'dog', 'bell'] as const;

function blobOf(fighter: FormationFighter): string {
  const skills = (fighter.build ?? []).map((skill) => `${skill.id ?? ''} ${skill.name ?? ''} ${skill.kind ?? ''}`).join(' ');
  return `${fighter.sect} ${skills}`;
}

export function formationForFighter(fighter: FormationFighter): FormationDef {
  const blob = blobOf(fighter);
  if (/sk-13|獨孤九劍/.test(blob) && /sk-32|凌波微步|華山/.test(blob)) return FORMATIONS.yu;
  if (/丐|打狗|sk-22/.test(blob)) return FORMATIONS.dog;
  if (/武當|真武|太極劍|sk-14/.test(blob)) return FORMATIONS.zhenwu;
  if (/少林|羅漢|達摩|sk-30|易筋/.test(blob)) return FORMATIONS.shaolin;
  if (/玄冥|寒冰|雪山|sk-40/.test(blob)) return FORMATIONS.han;
  if (/血刀|明教|火焰刀|sk-18/.test(blob)) return FORMATIONS.blood;
  if (/鐵布|金鐘|sk-36|護體/.test(blob)) return FORMATIONS.bell;
  if (/古墓|絕情|玉女|桃花/.test(blob)) return FORMATIONS.yu;
  if (/劍|華山/.test(blob)) return FORMATIONS.bagua;
  return FORMATIONS[FALLBACK[(fighter.sectIndex ?? 0) % FALLBACK.length]];
}

export function formationMatchup(left: FormationFighter, right: FormationFighter): FormationMatchup {
  const ours = formationForFighter(left);
  const theirs = formationForFighter(right);
  const counters = COUNTER[ours.id] === theirs.id;
  const countered = COUNTER[theirs.id] === ours.id;
  const relation: FormationRelation = counters ? 'counter' : countered ? 'countered' : 'even';
  const bonusPct = counters || countered ? 8 : 0;
  const dealtByLeft = counters ? 1.08 : countered ? 0.92 : 1;
  const dealtByRight = countered ? 1.08 : counters ? 0.92 : 1;
  const lines: [string, string] = counters
    ? [`我方【${ours.name}】剋制對方【${theirs.name}】，`, `我方啟用 +${bonusPct}% 增減傷效果！`]
    : countered
      ? [`對方【${theirs.name}】剋制我方【${ours.name}】，`, `對方啟用 +${bonusPct}% 增減傷效果！`]
      : [`我方【${ours.name}】對陣對方【${theirs.name}】，`, '雙方陣勢相持，增減傷 +0%。'];
  return { ours, theirs, relation, bonusPct, dealtByLeft, dealtByRight, lines };
}
