import type { SkillKind } from '../types';

export type CombatActionPose = 'idle' | 'attack' | 'cast';
export type CombatPoseStyle = 'melee' | 'cast';

export const FIGHTER_POSE_STEMS = [
  'fighter_arhat_monk',
  'fighter_beggar',
  'fighter_beggar_elder',
  'fighter_blade',
  'fighter_blood_monk',
  'fighter_daoist',
  'fighter_gumu_fairy',
  'fighter_heroine',
  'fighter_iron_palm',
  'fighter_jinyiwei',
  'fighter_kunlun_hooks',
  'fighter_monk',
  'fighter_sect_grandmaster',
  'fighter_shadow_killer',
  'fighter_sword',
  'fighter_tang_assassin',
  'fighter_wudu_maiden',
  'fighter_xiaoyao_scholar',
] as const;

export const CAST_FIGHTER_STEMS = [
  'fighter_beggar',
  'fighter_blade',
  'fighter_daoist',
  'fighter_heroine',
  'fighter_monk',
  'fighter_sword',
] as const;

/** Scale so wide lunges stay as tall as the idle stance. Origin is bottom-center. */
export const POSE_SCALE: Record<string, number> = {
  beggar_elder_attack: 1.12,
  beggar_attack: 1.08,
  monk_attack: 1.06,
  sword_cast: 1.06,
  arhat_monk_attack: 1.04,
};

export interface FighterPoseSet {
  stem: string;
  idle: string;
  attack: string;
  cast: string;
  hasDedicatedCast: boolean;
  attackScale: number;
  castScale: number;
}

const CAST_SET = new Set<string>(CAST_FIGHTER_STEMS);
const poseImageCache = new Map<string, HTMLImageElement>();

const CAST_NAME = /獨孤九劍|北冥神功|紫霞神功|踏雪無痕|凌波微步|寒冰真氣|天罡伏魔|鐵布衫|吸星大法|九陽神功|易筋經|洗髓經|乾坤大挪移|暴雨梨花針|獅吼功|六脈神劍|神行百變|一陽指|內功|輕功|護體/;
const MELEE_NAME = /劍法|刀法|棍法|拳掌|普通攻擊|打狗棒|太極劍|辟邪|玉女|兩儀|血刀|胡家|火焰刀|狂風刀|降龍|黯然|七傷|綿掌|羅漢|五毒神掌|如來|太祖|葵花/;

export function fighterStemFromIdle(idleSrc: string): string {
  const file = idleSrc.split('/').pop() ?? '';
  return file.replace(/\.(png|jpg|jpeg|webp)$/i, '');
}

export function hasDedicatedCastPose(idleSrc: string): boolean {
  return CAST_SET.has(fighterStemFromIdle(idleSrc));
}

export function poseScaleFor(idleSrc: string, pose: CombatActionPose): number {
  if (pose === 'idle') return 1;
  const stem = fighterStemFromIdle(idleSrc).replace(/^fighter_/, '');
  const resolved: CombatActionPose = pose === 'cast' && !hasDedicatedCastPose(idleSrc) ? 'attack' : pose;
  return POSE_SCALE[`${stem}_${resolved}`] ?? 1;
}

export function resolveFighterPoses(idleSrc: string): FighterPoseSet {
  const stem = fighterStemFromIdle(idleSrc);
  const attack = `./assets/fighters_poses/${stem}_attack.png`;
  const hasDedicatedCast = CAST_SET.has(stem);
  const cast = hasDedicatedCast ? `./assets/fighters_poses/${stem}_cast.png` : attack;
  return {
    stem,
    idle: idleSrc,
    attack,
    cast,
    hasDedicatedCast,
    attackScale: poseScaleFor(idleSrc, 'attack'),
    castScale: poseScaleFor(idleSrc, 'cast'),
  };
}

export function combatPoseStyle(skill: { id?: string; name: string; kind?: SkillKind | string }): CombatPoseStyle {
  const kind = skill.kind;
  const name = skill.name ?? '';
  if (skill.id === 'basic' || name === '普通攻擊') return 'melee';
  if (skill.id === 'sk-13' || CAST_NAME.test(name)) return 'cast';
  if (kind === 'neigong' || kind === 'qinggong' || kind === 'guard') return 'cast';
  if (kind === 'qimen' && /針|指|神劍|奇門/.test(name)) return 'cast';
  if (MELEE_NAME.test(name)) return 'melee';
  if (kind === 'sword' || kind === 'blade' || kind === 'fist') return 'melee';
  if (kind === 'ultimate') return 'cast';
  return 'melee';
}

export function actionPoseForPhase(
  style: CombatPoseStyle,
  phase: 'idle' | 'windup' | 'leap' | 'impact' | 'return',
  attacking: boolean,
): CombatActionPose {
  if (!attacking || phase === 'idle' || phase === 'return') return 'idle';
  if (style === 'cast') return 'cast';
  if (phase === 'windup') return 'idle';
  return 'attack';
}

export function preloadFighterPoseImages(idleSrcs: string[]): void {
  if (typeof Image === 'undefined') return;
  for (const idleSrc of idleSrcs) {
    const poses = resolveFighterPoses(idleSrc);
    for (const src of [poses.idle, poses.attack, poses.cast]) {
      if (poseImageCache.has(src)) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      poseImageCache.set(src, img);
    }
  }
}

export function combatPosePreloadList(idleSrcs: string[]): string[] {
  const files = new Set<string>();
  for (const idleSrc of idleSrcs) {
    const poses = resolveFighterPoses(idleSrc);
    files.add(poses.idle);
    files.add(poses.attack);
    files.add(poses.cast);
  }
  return [...files];
}
