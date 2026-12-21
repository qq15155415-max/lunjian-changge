import { slashPaletteFor } from '../combatChoreo';
import {
  BLEND_MS,
  CLIPS,
  blendPose,
  clipForSkill,
  evaluateClip,
  resolveArchetype,
  solvePoseRig,
  type AnimClipId,
  type Pose,
  type TrailPalette,
} from './skeletalRig';
import { drawSkeletalFighter, pushTrail, setupHiDpiCanvas, type TrailSample } from './skeletalRenderer';

export interface SkeletalSideState {
  clip: AnimClipId;
  clipStartedAt: number;
  blendFrom: Pose | null;
  blendStartedAt: number;
  lastPose: Pose;
  trail: TrailSample[];
}

export interface SkeletalFrameInput {
  appearance: string;
  facing: 1 | -1;
  now: number;
  attacking: boolean;
  channel: boolean;
  hit: boolean;
  heavy: boolean;
  dodge: boolean;
  combo: boolean;
  comboChain: boolean;
  phase: 'idle' | 'windup' | 'leap' | 'impact' | 'return';
  skill: { id?: string; name?: string; kind?: string } | null;
  freeze?: boolean;
  freezeClip?: AnimClipId;
  freezeTime?: number;
}

const sides: Record<'left' | 'right', SkeletalSideState> = {
  left: freshState(),
  right: freshState(),
};

function freshState(): SkeletalSideState {
  return {
    clip: 'idle',
    clipStartedAt: 0,
    blendFrom: null,
    blendStartedAt: 0,
    lastPose: evaluateClip(CLIPS.idle, 0),
    trail: [],
  };
}

export function resetSkeletalCombat(): void {
  sides.left = freshState();
  sides.right = freshState();
}

export function skeletalClipFor(input: SkeletalFrameInput): AnimClipId {
  if (input.freezeClip) return input.freezeClip;
  if (input.dodge) return 'dodge';
  if (input.hit) return input.heavy ? 'knockdown' : 'hit';
  if (!input.attacking || input.phase === 'idle') return 'idle';
  if (input.channel) return 'cast';
  if (input.phase === 'windup') return 'dash';
  if (input.comboChain || (input.combo && input.phase !== 'return')) {
    const clip = clipForSkill(input.skill ?? {}, 1);
    return clip === 'palm_strike' || clip === 'melee_thrust' ? clip : 'melee_slash_2';
  }
  if (input.phase === 'return') return 'idle';
  return clipForSkill(input.skill ?? {}, 0);
}

function trailPalette(skill: { id?: string; name?: string; kind?: string } | null, appearance: string): TrailPalette {
  if (resolveArchetype(appearance).weapon === 'broadsword') return 'crimson';
  const palette = slashPaletteFor({ id: skill?.id, name: skill?.name ?? '', kind: skill?.kind });
  if (palette === 'flame') return 'flame';
  if (palette === 'jade') return 'jade';
  return 'gold';
}

export function tickSkeletalSide(side: 'left' | 'right', input: SkeletalFrameInput): SkeletalSideState {
  const state = sides[side];
  const nextClip = skeletalClipFor(input);
  if (nextClip !== state.clip) {
    state.blendFrom = state.lastPose;
    state.blendStartedAt = input.now;
    state.clip = nextClip;
    state.clipStartedAt = input.now;
    if (nextClip === 'idle' || nextClip === 'cast' || nextClip === 'hit' || nextClip === 'dodge' || nextClip === 'knockdown') {
      state.trail = [];
    }
  }
  return state;
}

export interface SkeletalDrawInput extends SkeletalFrameInput {
  originX: number;
  originY: number;
}

function poseForSide(side: 'left' | 'right', input: SkeletalFrameInput): { pose: ReturnType<typeof evaluateClip>; clipTime: number } {
  const state = tickSkeletalSide(side, input);
  const clipTime = input.freeze
    ? (input.freezeTime ?? 220)
    : Math.max(0, input.now - (state.clipStartedAt || input.now));
  const evaluated = evaluateClip(CLIPS[state.clip], state.clip === 'idle' ? input.now : clipTime);
  let pose = evaluated;
  if (state.blendFrom && !input.freeze) {
    pose = blendPose(state.blendFrom, evaluated, input.now - state.blendStartedAt, BLEND_MS);
    if (input.now - state.blendStartedAt >= BLEND_MS) state.blendFrom = null;
  }
  state.lastPose = pose;
  return { pose, clipTime };
}

export function drawCombatSkeletalSide(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  input: SkeletalDrawInput,
): void {
  const state = sides[side];
  const { pose, clipTime } = poseForSide(side, input);
  const origin = { x: input.originX, y: input.originY };
  const speed = input.attacking && input.phase !== 'idle' ? 46 : 7;
  const live = solvePoseRig(input.appearance, pose, input.facing, origin, input.now, speed);
  const swinging = Boolean(
    input.attacking
    && !input.channel
    && (input.phase === 'leap' || input.phase === 'impact' || input.freeze),
  );
  if (swinging) {
    if (input.freeze && state.trail.length < 2) {
      for (let i = 9; i >= 0; i -= 1) {
        const sample = solvePoseRig(
          input.appearance,
          evaluateClip(CLIPS[state.clip], Math.max(0, clipTime - i * 16)),
          input.facing,
          origin,
          input.now,
          speed,
        );
        state.trail = pushTrail(state.trail, sample.weapon);
      }
    } else {
      state.trail = pushTrail(state.trail, live.weapon);
    }
  } else if (!input.freeze) state.trail = input.phase === 'return' ? state.trail.slice(-4) : [];

  const afterimages = input.attacking && !input.channel && (input.phase === 'windup' || input.phase === 'leap' || Boolean(input.freeze))
    ? [22, 42, 62].map((dx, index) => ({
      solved: live.solved,
      alpha: 0.28 - index * 0.07,
      dx: input.facing === 1 ? -dx : dx,
    }))
    : undefined;

  const flash = input.hit ? (input.freeze ? 0.55 : Math.max(0, 1 - clipTime / 90)) : 0;
  drawSkeletalFighter(ctx, {
    solved: live.solved,
    archetype: live.archetype,
    facing: input.facing,
    flash,
    trail: swinging || (input.freeze && state.trail.length > 1) ? state.trail : undefined,
    trailPalette: trailPalette(input.skill, input.appearance),
    afterimages,
    palmQi: live.archetype.weapon === 'palm' || /掌|拳/.test(input.skill?.name ?? ''),
  });
}

export function drawCombatSkeletalArena(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  left: SkeletalDrawInput,
  right: SkeletalDrawInput,
): void {
  const ctx = setupHiDpiCanvas(canvas, width, height);
  if (!ctx) return;
  drawCombatSkeletalSide(ctx, 'left', left);
  drawCombatSkeletalSide(ctx, 'right', right);
}
