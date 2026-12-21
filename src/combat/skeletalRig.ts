import type { AppearanceId } from '../types';

export const BLEND_MS = 120;
export const IDLE_LOOP_MS = 1500;
export const TRAIL_FRAMES = 10;

export type BoneName =
  | 'root'
  | 'pelvis'
  | 'rearThigh'
  | 'rearShin'
  | 'rearFoot'
  | 'frontThigh'
  | 'frontShin'
  | 'frontFoot'
  | 'lowerRobeFront'
  | 'lowerRobeBack'
  | 'torso'
  | 'neck'
  | 'head'
  | 'hair1'
  | 'hair2'
  | 'hair3'
  | 'backCape1'
  | 'backCape2'
  | 'backCape3'
  | 'sash'
  | 'rearShoulder'
  | 'rearUpperArm'
  | 'rearForearm'
  | 'rearHand'
  | 'frontShoulder'
  | 'frontUpperArm'
  | 'frontForearm'
  | 'frontHand'
  | 'weapon';

export type AnimClipId =
  | 'idle'
  | 'dash'
  | 'melee_slash_1'
  | 'melee_slash_2'
  | 'melee_thrust'
  | 'palm_strike'
  | 'cast'
  | 'hit'
  | 'knockdown'
  | 'dodge';

export type EaseName = 'linear' | 'easeOutCubic' | 'easeInOutQuad' | 'snappy';
export type WeaponKind = 'longsword' | 'broadsword' | 'bamboo' | 'spear' | 'twin' | 'monkstaff' | 'palm';
export type HairStyle = 'topknot' | 'douli' | 'monk' | 'female' | 'headband' | 'daoist' | 'scholar';
export type TrailPalette = 'flame' | 'gold' | 'jade' | 'crimson';

export interface Vec2 {
  x: number;
  y: number;
}

export interface BoneDef {
  name: BoneName;
  parent: BoneName | null;
  length: number;
  restRot: number;
  ox: number;
  oy: number;
}

export interface SolvedBone {
  name: BoneName;
  x: number;
  y: number;
  rot: number;
  length: number;
  tipX: number;
  tipY: number;
}

export interface Pose {
  rootX: number;
  rootY: number;
  pelvisY: number;
  rot: Partial<Record<BoneName, number>>;
}

export interface Keyframe {
  t: number;
  ease?: EaseName;
  pose: Pose;
}

export interface AnimClip {
  id: AnimClipId;
  duration: number;
  loop: boolean;
  frames: Keyframe[];
}

export interface Archetype {
  id: string;
  appearance: AppearanceId | string;
  label: string;
  weapon: WeaponKind;
  hair: HairStyle;
  female: boolean;
  robe: string;
  robeDark: string;
  trim: string;
  sash: string;
  skin: string;
  hairColor: string;
  accent: string;
  metal: string;
  cape: string;
}

export interface WeaponPoints {
  weaponBase: Vec2;
  weaponTip: Vec2;
}

const DEG = Math.PI / 180;

export const BONE_ORDER: BoneName[] = [
  'root',
  'pelvis',
  'rearThigh',
  'rearShin',
  'rearFoot',
  'frontThigh',
  'frontShin',
  'frontFoot',
  'lowerRobeBack',
  'lowerRobeFront',
  'torso',
  'neck',
  'head',
  'hair1',
  'hair2',
  'hair3',
  'backCape1',
  'backCape2',
  'backCape3',
  'sash',
  'rearShoulder',
  'rearUpperArm',
  'rearForearm',
  'rearHand',
  'frontShoulder',
  'frontUpperArm',
  'frontForearm',
  'frontHand',
  'weapon',
];

export const BONE_DEFS: BoneDef[] = [
  { name: 'root', parent: null, length: 0, restRot: 0, ox: 0, oy: 0 },
  { name: 'pelvis', parent: 'root', length: 8, restRot: -90, ox: 0, oy: -92 },
  { name: 'rearThigh', parent: 'pelvis', length: 40, restRot: 188, ox: -5, oy: 2 },
  { name: 'rearShin', parent: 'rearThigh', length: 38, restRot: 8, ox: 0, oy: 0 },
  { name: 'rearFoot', parent: 'rearShin', length: 13, restRot: -86, ox: 0, oy: 0 },
  { name: 'frontThigh', parent: 'pelvis', length: 40, restRot: 172, ox: 6, oy: 2 },
  { name: 'frontShin', parent: 'frontThigh', length: 38, restRot: -6, ox: 0, oy: 0 },
  { name: 'frontFoot', parent: 'frontShin', length: 14, restRot: -88, ox: 0, oy: 0 },
  { name: 'lowerRobeBack', parent: 'pelvis', length: 50, restRot: 176, ox: -8, oy: 4 },
  { name: 'lowerRobeFront', parent: 'pelvis', length: 48, restRot: 164, ox: 7, oy: 4 },
  { name: 'torso', parent: 'pelvis', length: 54, restRot: 0, ox: 0, oy: 0 },
  { name: 'neck', parent: 'torso', length: 10, restRot: 0, ox: 0, oy: 0 },
  { name: 'head', parent: 'neck', length: 26, restRot: 0, ox: 0, oy: 0 },
  { name: 'hair1', parent: 'head', length: 18, restRot: 168, ox: -6, oy: 4 },
  { name: 'hair2', parent: 'hair1', length: 16, restRot: 8, ox: 0, oy: 0 },
  { name: 'hair3', parent: 'hair2', length: 14, restRot: 10, ox: 0, oy: 0 },
  { name: 'backCape1', parent: 'torso', length: 26, restRot: 196, ox: -4, oy: 8 },
  { name: 'backCape2', parent: 'backCape1', length: 24, restRot: 8, ox: 0, oy: 0 },
  { name: 'backCape3', parent: 'backCape2', length: 20, restRot: 10, ox: 0, oy: 0 },
  { name: 'sash', parent: 'torso', length: 20, restRot: 188, ox: 2, oy: 32 },
  { name: 'rearShoulder', parent: 'torso', length: 9, restRot: 198, ox: -2, oy: 8 },
  { name: 'rearUpperArm', parent: 'rearShoulder', length: 30, restRot: 8, ox: 0, oy: 0 },
  { name: 'rearForearm', parent: 'rearUpperArm', length: 28, restRot: 14, ox: 0, oy: 0 },
  { name: 'rearHand', parent: 'rearForearm', length: 9, restRot: 4, ox: 0, oy: 0 },
  { name: 'frontShoulder', parent: 'torso', length: 9, restRot: 162, ox: 3, oy: 8 },
  { name: 'frontUpperArm', parent: 'frontShoulder', length: 30, restRot: 10, ox: 0, oy: 0 },
  { name: 'frontForearm', parent: 'frontUpperArm', length: 28, restRot: 16, ox: 0, oy: 0 },
  { name: 'frontHand', parent: 'frontForearm', length: 9, restRot: 4, ox: 0, oy: 0 },
  { name: 'weapon', parent: 'frontHand', length: 52, restRot: -92, ox: 0, oy: 0 },
];

const DEF_BY_NAME = new Map(BONE_DEFS.map((bone) => [bone.name, bone]));

export function ease(name: EaseName, t: number): number {
  const x = Math.max(0, Math.min(1, t));
  if (name === 'easeOutCubic') return 1 - (1 - x) ** 3;
  if (name === 'easeInOutQuad') return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2;
  if (name === 'snappy') return 1 - (1 - x) ** 4;
  return x;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function emptyPose(): Pose {
  return { rootX: 0, rootY: 0, pelvisY: 0, rot: {} };
}

export function clonePose(pose: Pose): Pose {
  return { rootX: pose.rootX, rootY: pose.rootY, pelvisY: pose.pelvisY, rot: { ...pose.rot } };
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const rot: Pose['rot'] = {};
  for (const name of BONE_ORDER) {
    rot[name] = lerp(a.rot[name] ?? 0, b.rot[name] ?? 0, t);
  }
  return {
    rootX: lerp(a.rootX, b.rootX, t),
    rootY: lerp(a.rootY, b.rootY, t),
    pelvisY: lerp(a.pelvisY, b.pelvisY, t),
    rot,
  };
}

function pose(partial: Partial<Pose> & { rot?: Pose['rot'] }): Pose {
  return {
    rootX: partial.rootX ?? 0,
    rootY: partial.rootY ?? 0,
    pelvisY: partial.pelvisY ?? 0,
    rot: { ...(partial.rot ?? {}) },
  };
}

const IDLE_A = pose({
  pelvisY: 0,
  rot: {
    torso: 2,
    neck: -1,
    head: 1,
    frontUpperArm: -18,
    frontForearm: 22,
    rearUpperArm: 8,
    rearForearm: 12,
    frontThigh: 4,
    rearThigh: -3,
    weapon: -6,
    hair1: 6,
    backCape1: 8,
  },
});

const IDLE_B = pose({
  pelvisY: -2.4,
  rot: {
    torso: -2,
    neck: 1,
    head: -1,
    frontUpperArm: 2,
    frontForearm: 6,
    rearUpperArm: -2,
    rearForearm: 4,
    frontThigh: -2,
    frontShin: 6,
    rearThigh: 3,
    rearShin: 4,
    weapon: 4,
    hair1: -8,
    hair2: 10,
    backCape1: -6,
    backCape2: 8,
    lowerRobeFront: 6,
    lowerRobeBack: -5,
  },
});

export const CLIPS: Record<AnimClipId, AnimClip> = {
  idle: {
    id: 'idle',
    duration: IDLE_LOOP_MS,
    loop: true,
    frames: [
      { t: 0, ease: 'easeInOutQuad', pose: IDLE_A },
      { t: 0.5, ease: 'easeInOutQuad', pose: IDLE_B },
      { t: 1, ease: 'easeInOutQuad', pose: IDLE_A },
    ],
  },
  dash: {
    id: 'dash',
    duration: 220,
    loop: false,
    frames: [
      { t: 0, ease: 'easeOutCubic', pose: IDLE_A },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: 18,
          pelvisY: 6,
          rot: {
            torso: 24,
            neck: 8,
            head: 6,
            frontThigh: -38,
            frontShin: 42,
            rearThigh: 28,
            rearShin: -18,
            frontUpperArm: 18,
            frontForearm: 24,
            rearUpperArm: -28,
            weapon: 36,
            backCape1: 28,
            backCape2: 16,
            hair1: 22,
            lowerRobeFront: 18,
          },
        }),
      },
    ],
  },
  melee_slash_1: {
    id: 'melee_slash_1',
    duration: 420,
    loop: false,
    frames: [
      {
        t: 0,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 4,
          rot: { torso: 10, frontThigh: -18, rearThigh: 12, frontUpperArm: -24, frontForearm: 18, weapon: 8 },
        }),
      },
      {
        t: 0.28,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 2,
          rot: {
            torso: -8,
            neck: -6,
            head: -4,
            frontShoulder: -12,
            frontUpperArm: -214,
            frontForearm: -28,
            frontHand: -12,
            weapon: -28,
            rearUpperArm: 18,
            rearForearm: 12,
            frontThigh: -12,
            rearThigh: 16,
          },
        }),
      },
      {
        t: 0.56,
        ease: 'snappy',
        pose: pose({
          rootX: 10,
          pelvisY: 8,
          rot: {
            torso: 18,
            neck: 10,
            head: 8,
            frontShoulder: 16,
            frontUpperArm: -68,
            frontForearm: -10,
            frontHand: 18,
            weapon: 24,
            rearUpperArm: -22,
            frontThigh: -28,
            frontShin: 22,
            rearThigh: 22,
            backCape1: 18,
            hair1: 16,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: 4,
          pelvisY: 3,
          rot: {
            torso: 8,
            frontUpperArm: -36,
            frontForearm: 8,
            weapon: 10,
            frontThigh: -8,
            rearThigh: 8,
          },
        }),
      },
    ],
  },
  melee_slash_2: {
    id: 'melee_slash_2',
    duration: 380,
    loop: false,
    frames: [
      {
        t: 0,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 12,
          rot: {
            torso: 16,
            frontThigh: -32,
            frontShin: 36,
            rearThigh: 18,
            rearShin: 22,
            frontUpperArm: -28,
            frontForearm: 18,
            weapon: 28,
            rearUpperArm: -18,
          },
        }),
      },
      {
        t: 0.55,
        ease: 'snappy',
        pose: pose({
          pelvisY: 2,
          rot: {
            torso: -12,
            neck: -8,
            head: -6,
            frontUpperArm: -188,
            frontForearm: -22,
            frontHand: -16,
            weapon: -36,
            rearUpperArm: 26,
            frontThigh: -8,
            rearThigh: 10,
            hair1: -14,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 4,
          rot: { torso: 4, frontUpperArm: -24, frontForearm: 10, weapon: -8 },
        }),
      },
    ],
  },
  melee_thrust: {
    id: 'melee_thrust',
    duration: 360,
    loop: false,
    frames: [
      {
        t: 0,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 10,
          rot: {
            torso: 18,
            frontThigh: -28,
            frontShin: 30,
            rearThigh: 22,
            rearUpperArm: -48,
            frontUpperArm: 28,
            frontForearm: 36,
            weapon: 8,
          },
        }),
      },
      {
        t: 0.58,
        ease: 'snappy',
        pose: pose({
          rootX: 16,
          pelvisY: 8,
          rot: {
            torso: 22,
            frontUpperArm: -8,
            frontForearm: -4,
            frontHand: 0,
            weapon: -2,
            rearUpperArm: -62,
            rearForearm: 8,
            frontThigh: -36,
            rearThigh: 26,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: 6,
          pelvisY: 4,
          rot: { torso: 10, frontUpperArm: 6, weapon: 4, rearUpperArm: -20 },
        }),
      },
    ],
  },
  palm_strike: {
    id: 'palm_strike',
    duration: 400,
    loop: false,
    frames: [
      {
        t: 0,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 10,
          rot: {
            torso: 14,
            frontThigh: -26,
            frontShin: 28,
            rearThigh: 16,
            frontUpperArm: 48,
            frontForearm: 52,
            rearUpperArm: 42,
            rearForearm: 48,
            weapon: 20,
          },
        }),
      },
      {
        t: 0.6,
        ease: 'snappy',
        pose: pose({
          rootX: 12,
          pelvisY: 6,
          rot: {
            torso: 20,
            frontUpperArm: -6,
            frontForearm: -8,
            rearUpperArm: -4,
            rearForearm: -6,
            weapon: 0,
            frontThigh: -30,
            rearThigh: 20,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          pelvisY: 4,
          rot: { torso: 8, frontUpperArm: 10, rearUpperArm: 8 },
        }),
      },
    ],
  },
  cast: {
    id: 'cast',
    duration: 800,
    loop: false,
    frames: [
      { t: 0, ease: 'easeOutCubic', pose: IDLE_A },
      {
        t: 0.35,
        ease: 'easeInOutQuad',
        pose: pose({
          pelvisY: -3,
          rot: {
            torso: -6,
            neck: -4,
            head: -2,
            frontUpperArm: -42,
            frontForearm: -34,
            frontHand: -6,
            weapon: -18,
            rearUpperArm: -38,
            rearForearm: -30,
            backCape1: -18,
            backCape2: -10,
            hair1: -12,
            lowerRobeFront: -6,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeInOutQuad',
        pose: pose({
          pelvisY: -2,
          rot: {
            torso: -4,
            frontUpperArm: -40,
            frontForearm: -32,
            weapon: -16,
            rearUpperArm: -36,
            rearForearm: -28,
            backCape1: -14,
            hair1: -8,
          },
        }),
      },
    ],
  },
  hit: {
    id: 'hit',
    duration: 280,
    loop: false,
    frames: [
      { t: 0, ease: 'snappy', pose: IDLE_A },
      {
        t: 0.35,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: -12,
          pelvisY: 3,
          rot: {
            torso: -22,
            neck: -14,
            head: -16,
            frontUpperArm: -38,
            frontForearm: -12,
            rearUpperArm: 46,
            rearForearm: 18,
            frontThigh: 10,
            rearThigh: -8,
            hair1: -20,
            backCape1: -16,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: -4,
          rot: { torso: -6, head: -4, frontUpperArm: -8, rearUpperArm: 10 },
        }),
      },
    ],
  },
  knockdown: {
    id: 'knockdown',
    duration: 420,
    loop: false,
    frames: [
      { t: 0, ease: 'snappy', pose: IDLE_A },
      {
        t: 0.42,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: -14,
          pelvisY: 16,
          rot: {
            torso: -38,
            neck: -18,
            head: -20,
            frontThigh: -28,
            frontShin: 48,
            rearThigh: -18,
            rearShin: 42,
            frontUpperArm: -52,
            rearUpperArm: 58,
            hair1: -24,
            backCape1: -20,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: -6,
          pelvisY: 4,
          rot: { torso: -8, frontThigh: -6, rearThigh: 4, frontUpperArm: -10 },
        }),
      },
    ],
  },
  dodge: {
    id: 'dodge',
    duration: 260,
    loop: false,
    frames: [
      { t: 0, ease: 'easeOutCubic', pose: IDLE_A },
      {
        t: 0.45,
        ease: 'easeOutCubic',
        pose: pose({
          rootX: -16,
          pelvisY: 4,
          rot: {
            torso: -16,
            head: -8,
            frontThigh: 12,
            rearThigh: -18,
            rearShin: 16,
            frontUpperArm: -22,
            rearUpperArm: 18,
            backCape1: -22,
            hair1: -18,
          },
        }),
      },
      {
        t: 1,
        ease: 'easeOutCubic',
        pose: pose({ rootX: -4, rot: { torso: -4 } }),
      },
    ],
  },
};

export function evaluateClip(clip: AnimClip, timeMs: number): Pose {
  const duration = Math.max(1, clip.duration);
  let t = timeMs / duration;
  if (clip.loop) {
    t = ((t % 1) + 1) % 1;
  } else {
    t = Math.max(0, Math.min(1, t));
  }
  const frames = clip.frames;
  if (frames.length === 1) return clonePose(frames[0].pose);
  let i = 0;
  while (i < frames.length - 2 && t > frames[i + 1].t) i += 1;
  const a = frames[i];
  const b = frames[i + 1];
  const span = Math.max(0.0001, b.t - a.t);
  const local = ease(b.ease ?? 'easeInOutQuad', (t - a.t) / span);
  return lerpPose(a.pose, b.pose, local);
}

export function blendPose(from: Pose, to: Pose, elapsedMs: number, durationMs = BLEND_MS): Pose {
  if (elapsedMs >= durationMs) return clonePose(to);
  return lerpPose(from, to, ease('easeOutCubic', elapsedMs / durationMs));
}

function rotateOffset(rotDeg: number, ox: number, oy: number): Vec2 {
  const r = rotDeg * DEG;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: ox * c - oy * s, y: ox * s + oy * c };
}

export function solveSkeleton(poseIn: Pose, facing: 1 | -1 = 1, origin: Vec2 = { x: 0, y: 0 }): Record<BoneName, SolvedBone> {
  const solved = {} as Record<BoneName, SolvedBone>;
  for (const name of BONE_ORDER) {
    const def = DEF_BY_NAME.get(name)!;
    const localRot = def.restRot + (poseIn.rot[name] ?? 0);
    if (!def.parent) {
      const x = origin.x + poseIn.rootX;
      const y = origin.y + poseIn.rootY;
      solved[name] = { name, x, y, rot: localRot, length: def.length, tipX: x, tipY: y };
      continue;
    }
    const parent = solved[def.parent];
    const attachX = parent.tipX;
    const attachY = parent.tipY + (name === 'pelvis' ? poseIn.pelvisY : 0);
    const extra = rotateOffset(parent.rot, def.ox, def.oy);
    const worldRot = parent.rot + localRot;
    const x = attachX + extra.x;
    const y = attachY + extra.y;
    const length = def.length;
    const rad = worldRot * DEG;
    solved[name] = {
      name,
      x,
      y,
      rot: worldRot,
      length,
      tipX: x + Math.cos(rad) * length,
      tipY: y + Math.sin(rad) * length,
    };
  }
  if (facing < 0) {
    for (const name of BONE_ORDER) {
      const bone = solved[name];
      bone.x = origin.x - (bone.x - origin.x);
      bone.tipX = origin.x - (bone.tipX - origin.x);
      bone.rot = 180 - bone.rot;
    }
  }
  return solved;
}

export function weaponPoints(solved: Record<BoneName, SolvedBone>): WeaponPoints {
  const weapon = solved.weapon;
  return {
    weaponBase: { x: weapon.x, y: weapon.y },
    weaponTip: { x: weapon.tipX, y: weapon.tipY },
  };
}

export function applyCloth(poseIn: Pose, timeMs: number, speed: number): Pose {
  const next = clonePose(poseIn);
  const t = timeMs / 1000;
  const wind = Math.sin(t * 4.2) * 7 + speed * 0.18;
  next.rot.hair1 = (next.rot.hair1 ?? 0) + wind;
  next.rot.hair2 = (next.rot.hair2 ?? 0) + Math.sin(t * 5.1 + 0.6) * 8 + speed * 0.12;
  next.rot.hair3 = (next.rot.hair3 ?? 0) + Math.sin(t * 6.2 + 1.1) * 9;
  next.rot.backCape1 = (next.rot.backCape1 ?? 0) + Math.sin(t * 3.4) * 8 + speed * 0.22;
  next.rot.backCape2 = (next.rot.backCape2 ?? 0) + Math.sin(t * 4.0 + 0.4) * 9;
  next.rot.backCape3 = (next.rot.backCape3 ?? 0) + Math.sin(t * 4.8 + 0.9) * 10;
  next.rot.sash = (next.rot.sash ?? 0) + Math.sin(t * 3.8) * 6;
  next.rot.lowerRobeFront = (next.rot.lowerRobeFront ?? 0) + Math.sin(t * 3.1) * 4 + (next.rot.frontThigh ?? 0) * 0.18;
  next.rot.lowerRobeBack = (next.rot.lowerRobeBack ?? 0) + Math.sin(t * 2.8 + 0.5) * 4 + (next.rot.rearThigh ?? 0) * 0.16;
  return next;
}

const ARCHETYPES: Record<string, Omit<Archetype, 'id' | 'appearance'>> = {
  sword: { label: '華山劍俠', weapon: 'longsword', hair: 'topknot', female: false, robe: '#d9d1c3', robeDark: '#5c6b78', trim: '#d4b06a', sash: '#3d4d5c', skin: '#e6c2a0', hairColor: '#1b1410', accent: '#8aa0b4', metal: '#dfe7ee', cape: '#6d7c8a' },
  blade: { label: '血刀狂客', weapon: 'broadsword', hair: 'headband', female: false, robe: '#6b1d1a', robeDark: '#1a1010', trim: '#c9a15b', sash: '#3a0d0c', skin: '#d7ae8a', hairColor: '#140e0c', accent: '#9f1d16', metal: '#c9b8a4', cape: '#4a1210' },
  beggar: { label: '丐幫弟子', weapon: 'bamboo', hair: 'douli', female: false, robe: '#b08948', robeDark: '#5a3d1c', trim: '#6b8f4e', sash: '#3f5a32', skin: '#d2a57a', hairColor: '#2a1c12', accent: '#7a9a4a', metal: '#c4b48a', cape: '#6a4a22' },
  heroine: { label: '江湖女俠', weapon: 'longsword', hair: 'female', female: true, robe: '#7ea38a', robeDark: '#8a3d58', trim: '#e0c48a', sash: '#c45b78', skin: '#efd0b4', hairColor: '#1a1210', accent: '#d48aa0', metal: '#e8eef2', cape: '#5d7d6c' },
  monk: { label: '少林武僧', weapon: 'monkstaff', hair: 'monk', female: false, robe: '#d08a2a', robeDark: '#8a4a12', trim: '#f0d089', sash: '#7a2e12', skin: '#e0b48a', hairColor: '#c4a070', accent: '#f6e2a8', metal: '#d6b885', cape: '#a85a18' },
  daoist: { label: '武當道長', weapon: 'longsword', hair: 'daoist', female: false, robe: '#2c3d62', robeDark: '#1a2438', trim: '#d8d0c4', sash: '#8aa0b8', skin: '#e4c4a4', hairColor: '#1c1814', accent: '#c9d4e4', metal: '#e4edf4', cape: '#243656' },
  tang_assassin: { label: '唐門刺客', weapon: 'twin', hair: 'headband', female: false, robe: '#2a3340', robeDark: '#14181e', trim: '#7a9a78', sash: '#3d4a38', skin: '#d8b494', hairColor: '#12100e', accent: '#8aa090', metal: '#c5d0c8', cape: '#1c242c' },
  xiaoyao_scholar: { label: '逍遙書生', weapon: 'longsword', hair: 'scholar', female: false, robe: '#4a3d78', robeDark: '#241c40', trim: '#c9b48a', sash: '#6a58a0', skin: '#e8c8aa', hairColor: '#1a1410', accent: '#9a88c8', metal: '#e6e0f0', cape: '#32285a' },
  blood_monk: { label: '血刀僧', weapon: 'broadsword', hair: 'monk', female: false, robe: '#7a2420', robeDark: '#2a1010', trim: '#d6b885', sash: '#4a1210', skin: '#d8ae88', hairColor: '#c4a070', accent: '#c45a48', metal: '#d0c0b0', cape: '#5a1814' },
  jinyiwei: { label: '錦衣衛', weapon: 'broadsword', hair: 'headband', female: false, robe: '#2a3348', robeDark: '#12161e', trim: '#d4b06a', sash: '#8a6230', skin: '#e0b890', hairColor: '#161210', accent: '#c4a46a', metal: '#e8d8b0', cape: '#1c2434' },
  wudu_maiden: { label: '五毒聖女', weapon: 'twin', hair: 'female', female: true, robe: '#4d6a48', robeDark: '#3a2450', trim: '#c9a0d4', sash: '#6a3d78', skin: '#ecc8ae', hairColor: '#1a1214', accent: '#9aaa78', metal: '#d8c8e0', cape: '#2e4030' },
  gumu_fairy: { label: '古墓仙子', weapon: 'longsword', hair: 'female', female: true, robe: '#e8e2d6', robeDark: '#8aa0a8', trim: '#d8d0c4', sash: '#b8c8c4', skin: '#f0d4bc', hairColor: '#1c1612', accent: '#d8d0c4', metal: '#f2f4f6', cape: '#c8c0b4' },
  sect_grandmaster: { label: '門派宗師', weapon: 'longsword', hair: 'topknot', female: false, robe: '#c9b48a', robeDark: '#5a4630', trim: '#f0d089', sash: '#8a6230', skin: '#e2be9c', hairColor: '#2a2218', accent: '#d6b885', metal: '#efe2c6', cape: '#6a5438' },
  beggar_elder: { label: '丐幫長老', weapon: 'bamboo', hair: 'douli', female: false, robe: '#8a6a38', robeDark: '#3f2c16', trim: '#6b8f4e', sash: '#3f5a32', skin: '#c89870', hairColor: '#3a2a1c', accent: '#7a9a4a', metal: '#c4b48a', cape: '#5a3d1c' },
  iron_palm: { label: '鐵掌門人', weapon: 'palm', hair: 'headband', female: false, robe: '#8a5a38', robeDark: '#3a2418', trim: '#c4a070', sash: '#5a3018', skin: '#d2a57a', hairColor: '#1c1410', accent: '#b08968', metal: '#c8b8a0', cape: '#4a2c1c' },
  shadow_killer: { label: '影堂殺手', weapon: 'twin', hair: 'headband', female: false, robe: '#2a2826', robeDark: '#121110', trim: '#8a8478', sash: '#3a3834', skin: '#d0b090', hairColor: '#0e0c0a', accent: '#8a8478', metal: '#c8c0b4', cape: '#1a1918' },
  kunlun_hooks: { label: '崑崙鉤客', weapon: 'twin', hair: 'headband', female: false, robe: '#5a5348', robeDark: '#2a261f', trim: '#d6b885', sash: '#6a5a40', skin: '#d8b08c', hairColor: '#1a1410', accent: '#a89878', metal: '#ddd0b4', cape: '#3a342c' },
  arhat_monk: { label: '羅漢武僧', weapon: 'monkstaff', hair: 'monk', female: false, robe: '#c9842a', robeDark: '#7a4010', trim: '#f0d089', sash: '#7a2e12', skin: '#deb088', hairColor: '#c4a070', accent: '#f6e2a8', metal: '#d6b885', cape: '#9a5014' },
  elder: { label: '前輩高人', weapon: 'longsword', hair: 'daoist', female: false, robe: '#4a5560', robeDark: '#242a30', trim: '#d6b885', sash: '#8a7a58', skin: '#d8b494', hairColor: '#4a4038', accent: '#c9b48a', metal: '#e8e0d0', cape: '#343c44' },
  demon: { label: '魔教高手', weapon: 'broadsword', hair: 'headband', female: false, robe: '#3a1848', robeDark: '#140c18', trim: '#c45b78', sash: '#6a2048', skin: '#d4a888', hairColor: '#120c10', accent: '#9a58b0', metal: '#d8c0d0', cape: '#241028' },
  shaolin: { label: '少林弟子', weapon: 'monkstaff', hair: 'monk', female: false, robe: '#d08a2a', robeDark: '#8a4a12', trim: '#f0d089', sash: '#7a2e12', skin: '#e0b48a', hairColor: '#c4a070', accent: '#f6e2a8', metal: '#d6b885', cape: '#a85a18' },
  emei: { label: '峨眉弟子', weapon: 'longsword', hair: 'female', female: true, robe: '#7ea38a', robeDark: '#8a3d58', trim: '#e0c48a', sash: '#c45b78', skin: '#efd0b4', hairColor: '#1a1210', accent: '#d48aa0', metal: '#e8eef2', cape: '#5d7d6c' },
  wudang: { label: '武當弟子', weapon: 'longsword', hair: 'daoist', female: false, robe: '#2c3d62', robeDark: '#1a2438', trim: '#d8d0c4', sash: '#8aa0b8', skin: '#e4c4a4', hairColor: '#1c1814', accent: '#c9d4e4', metal: '#e4edf4', cape: '#243656' },
  tang: { label: '唐門弟子', weapon: 'twin', hair: 'headband', female: false, robe: '#2a3340', robeDark: '#14181e', trim: '#7a9a78', sash: '#3d4a38', skin: '#d8b494', hairColor: '#12100e', accent: '#8aa090', metal: '#c5d0c8', cape: '#1c242c' },
  mingjiao: { label: '明教弟子', weapon: 'broadsword', hair: 'headband', female: false, robe: '#6b1d2a', robeDark: '#1a1014', trim: '#d4b06a', sash: '#4a1830', skin: '#d7ae8a', hairColor: '#140e0c', accent: '#c45b78', metal: '#e0c8b0', cape: '#3a1420' },
};

export function resolveArchetype(id: string): Archetype {
  const key = id.replace(/^fighter_/, '').replace(/\.png$/i, '');
  const found = ARCHETYPES[key] ?? ARCHETYPES.sword;
  return { id: key, appearance: key, ...found };
}

export function allArchetypeIds(): string[] {
  return Object.keys(ARCHETYPES);
}

export function clipForSkill(skill: { id?: string; name?: string; kind?: string }, comboIndex = 0): AnimClipId {
  const name = skill.name ?? '';
  const kind = skill.kind ?? '';
  if (/降龍|掌|拳|綿掌|七傷|黯然|鐵掌|太祖|羅漢拳|五毒神掌/.test(name) || kind === 'fist') return 'palm_strike';
  if (/槍|刺|白虹貫日|穿喉|六脈|一陽指/.test(name)) return 'melee_thrust';
  if (comboIndex % 2 === 1) return 'melee_slash_2';
  return 'melee_slash_1';
}

export function weaponLengthFor(kind: WeaponKind): number {
  if (kind === 'spear' || kind === 'bamboo' || kind === 'monkstaff') return 78;
  if (kind === 'broadsword') return 50;
  if (kind === 'twin') return 28;
  if (kind === 'palm') return 10;
  return 52;
}

export function solvePoseRig(
  appearance: string,
  poseIn: Pose,
  facing: 1 | -1,
  origin: Vec2,
  clothTime = 0,
  speed = 0,
): {
  archetype: Archetype;
  pose: Pose;
  solved: Record<BoneName, SolvedBone>;
  weapon: WeaponPoints;
} {
  const archetype = resolveArchetype(appearance);
  const dressed = applyCloth(poseIn, clothTime, speed);
  const solved = solveSkeleton(dressed, facing, origin);
  const weaponBone = solved.weapon;
  const length = weaponLengthFor(archetype.weapon);
  const rad = weaponBone.rot * DEG;
  weaponBone.length = length;
  weaponBone.tipX = weaponBone.x + Math.cos(rad) * length;
  weaponBone.tipY = weaponBone.y + Math.sin(rad) * length;
  return { archetype, pose: dressed, solved, weapon: weaponPoints(solved) };
}

export function createRigPose(appearance: string, clip: AnimClipId, timeMs: number, facing: 1 | -1, origin: Vec2, clothTime = timeMs, speed = 0): {
  archetype: Archetype;
  pose: Pose;
  solved: Record<BoneName, SolvedBone>;
  weapon: WeaponPoints;
} {
  return solvePoseRig(appearance, evaluateClip(CLIPS[clip], timeMs), facing, origin, clothTime, speed);
}
