import type { OwnedSkill, SkillKind } from './types';

export const BUILD_SIZE = 6;
export const OUTER_SLOT_COUNT = 4;
export const QINGGONG_SLOT = 4;
export const NEIGONG_SLOT = 5;

export const OUTER_KINDS: SkillKind[] = ['fist', 'sword', 'blade', 'qimen', 'guard', 'ultimate'];

export type DeckRole = 'outer' | 'qinggong' | 'neigong';

export function isOuterKind(kind: SkillKind | string | undefined): boolean {
  return kind === 'fist' || kind === 'sword' || kind === 'blade' || kind === 'qimen' || kind === 'guard' || kind === 'ultimate';
}

export function isQinggong(skill: Pick<OwnedSkill, 'kind'> | undefined): boolean {
  return skill?.kind === 'qinggong';
}

export function isNeigong(skill: Pick<OwnedSkill, 'kind'> | undefined): boolean {
  return skill?.kind === 'neigong';
}

export function isPassiveSkill(skill: Pick<OwnedSkill, 'kind'> | undefined): boolean {
  return isQinggong(skill) || isNeigong(skill);
}

export function isOffensiveSkill(skill: Pick<OwnedSkill, 'kind' | 'id' | 'name'> | undefined): boolean {
  if (!skill) return false;
  if (skill.id === 'basic' || skill.name === '普通攻擊') return true;
  return isOuterKind(skill.kind);
}

export function deckRoleForSlot(index: number): DeckRole {
  if (index === QINGGONG_SLOT) return 'qinggong';
  if (index === NEIGONG_SLOT) return 'neigong';
  return 'outer';
}

export function slotAccepts(index: number, skill: Pick<OwnedSkill, 'kind'>): boolean {
  const role = deckRoleForSlot(index);
  if (role === 'qinggong') return skill.kind === 'qinggong';
  if (role === 'neigong') return skill.kind === 'neigong';
  return isOuterKind(skill.kind);
}

export function outerSkills(build: OwnedSkill[]): OwnedSkill[] {
  return build.slice(0, OUTER_SLOT_COUNT).filter((skill) => isOffensiveSkill(skill));
}

export function qinggongSkill(build: OwnedSkill[]): OwnedSkill | undefined {
  const slotted = build[QINGGONG_SLOT];
  if (isQinggong(slotted)) return slotted;
  return build.find((skill) => isQinggong(skill));
}

export function neigongSkill(build: OwnedSkill[]): OwnedSkill | undefined {
  const slotted = build[NEIGONG_SLOT];
  if (isNeigong(slotted)) return slotted;
  return build.find((skill) => isNeigong(skill));
}

export function categoryPill(skill: Pick<OwnedSkill, 'kind'>): { label: string; tone: 'outer' | 'qing' | 'nei' } {
  if (skill.kind === 'qinggong') return { label: '輕', tone: 'qing' };
  if (skill.kind === 'neigong') return { label: '內', tone: 'nei' };
  return { label: '外', tone: 'outer' };
}

function firstOf(
  library: OwnedSkill[],
  pred: (skill: OwnedSkill) => boolean,
  usedIcons: Set<string>,
): OwnedSkill | undefined {
  return library.find((skill) => pred(skill) && !usedIcons.has(skill.icon))
    ?? library.find((skill) => pred(skill));
}

export function normalizeBuild(build: OwnedSkill[] | undefined, library: OwnedSkill[]): OwnedSkill[] {
  const source = build ?? [];
  const used = new Set<string>();
  const pick = (skill: OwnedSkill | undefined, fallback: OwnedSkill): OwnedSkill => {
    const chosen = skill ?? fallback;
    used.add(chosen.icon);
    return { ...chosen };
  };

  const outerPool = [
    ...source.filter((skill) => isOuterKind(skill.kind)),
    ...library.filter((skill) => isOuterKind(skill.kind)),
  ];
  const qingPool = [
    ...source.filter((skill) => skill.kind === 'qinggong'),
    ...library.filter((skill) => skill.kind === 'qinggong'),
  ];
  const neiPool = [
    ...source.filter((skill) => skill.kind === 'neigong'),
    ...library.filter((skill) => skill.kind === 'neigong'),
  ];

  const fallbackOuter = library.find((skill) => isOuterKind(skill.kind)) ?? library[0];
  const fallbackQing = library.find((skill) => skill.kind === 'qinggong') ?? fallbackOuter;
  const fallbackNei = library.find((skill) => skill.kind === 'neigong') ?? fallbackOuter;

  const next: OwnedSkill[] = [];
  for (let i = 0; i < OUTER_SLOT_COUNT; i += 1) {
    const preferred = source[i] && isOuterKind(source[i].kind) ? source[i] : undefined;
    const found = preferred && !used.has(preferred.icon)
      ? preferred
      : firstOf(outerPool, (skill) => isOuterKind(skill.kind), used) ?? fallbackOuter;
    next.push(pick(found, fallbackOuter));
  }
  const qingPreferred = source[QINGGONG_SLOT]?.kind === 'qinggong' ? source[QINGGONG_SLOT] : source.find((skill) => skill.kind === 'qinggong');
  next.push(pick(
    qingPreferred && !used.has(qingPreferred.icon) ? qingPreferred : firstOf(qingPool, (skill) => skill.kind === 'qinggong', used),
    fallbackQing,
  ));
  const neiPreferred = source[NEIGONG_SLOT]?.kind === 'neigong' ? source[NEIGONG_SLOT] : source.find((skill) => skill.kind === 'neigong');
  next.push(pick(
    neiPreferred && !used.has(neiPreferred.icon) ? neiPreferred : firstOf(neiPool, (skill) => skill.kind === 'neigong', used),
    fallbackNei,
  ));
  return next;
}

export function autoFillBuild(library: OwnedSkill[]): OwnedSkill[] {
  const ranked = [...library].sort((a, b) => (b.power + b.level) - (a.power + a.level));
  return normalizeBuild([
    ...ranked.filter((skill) => isOuterKind(skill.kind)).slice(0, 4),
    ranked.find((skill) => skill.kind === 'qinggong') ?? ranked[0],
    ranked.find((skill) => skill.kind === 'neigong') ?? ranked[0],
  ], library);
}
