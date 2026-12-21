import { resolveSkillCue, type SkillCueInput, type SfxKind } from '../combatVfx';
import {
  loadVoiceManifest,
  playVoiceCallout,
  preloadCombatVoices,
  stopVoiceCallout,
  unlockVoicePlayback,
} from './voicePlayer';
import type { VoiceResolveInput } from './voiceManifest';

const STORAGE_KEY = 'lunjian-audio-enabled';
const SFX_GAIN = 0.5;

type AudioContextCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let enabled = readEnabled();
let unlocked = false;

function readEnabled(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw !== '0';
  } catch {
    return true;
  }
}

function persistEnabled(): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    /* ignore quota / private mode */
  }
}

function audioCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext || null;
}

function ensureSfxBus(): GainNode | null {
  if (!ctx) return null;
  if (!sfxBus || sfxBus.context !== ctx) {
    sfxBus = ctx.createGain();
    sfxBus.gain.value = SFX_GAIN;
    sfxBus.connect(ctx.destination);
  }
  return sfxBus;
}

export function isAudioEnabled(): boolean {
  return enabled;
}

export function setAudioEnabled(next: boolean): void {
  enabled = next;
  persistEnabled();
  if (!enabled) stopVoiceCallout(ctx);
}

export function toggleAudio(): boolean {
  setAudioEnabled(!enabled);
  if (enabled) unlockAudio();
  return enabled;
}

export function unlockAudio(): void {
  const Ctor = audioCtor();
  if (Ctor && !ctx) ctx = new Ctor();
  if (ctx?.state === 'suspended') void ctx.resume();
  ensureSfxBus();
  unlockVoicePlayback(ctx);
  unlocked = true;
  void loadVoiceManifest().catch(() => undefined);
}

export function bindAudioUnlock(target: Document | HTMLElement = document): void {
  const unlock = () => {
    unlockAudio();
  };
  target.addEventListener('pointerdown', unlock, { passive: true, capture: true });
  target.addEventListener('touchstart', unlock, { passive: true, capture: true });
  target.addEventListener('click', unlock, { capture: true });
}

function envGain(duration: number, peak = 0.18): GainNode | null {
  if (!ctx) return null;
  const bus = ensureSfxBus();
  if (!bus) return null;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gain.connect(bus);
  return gain;
}

function tone(freq: number, duration: number, type: OscillatorType, peak = 0.16, slideTo?: number, delay = 0): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = envGain(duration, peak);
  if (!gain) return;
  const start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
  osc.connect(gain);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(duration: number, peak: number, highpass = 800, band = 0): void {
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = envGain(duration, peak);
  if (!gain) return;
  src.buffer = buffer;
  filter.type = band > 0 ? 'bandpass' : 'highpass';
  filter.frequency.value = highpass;
  if (band > 0) filter.Q.value = band;
  src.connect(filter);
  filter.connect(gain);
  src.start();
}

function playSfx(kind: SfxKind): void {
  if (!enabled) return;
  unlockAudio();
  if (!ctx) return;
  if (kind === 'sword') {
    tone(2140, 0.14, 'triangle', 0.11, 980);
    tone(3280, 0.09, 'sine', 0.05, 1640);
    noiseBurst(0.07, 0.07, 2200, 8);
  } else if (kind === 'palm') {
    tone(86, 0.32, 'sine', 0.24, 42);
    tone(48, 0.38, 'triangle', 0.12, 32);
    noiseBurst(0.14, 0.09, 180);
  } else if (kind === 'dragon') {
    tone(72, 0.58, 'sawtooth', 0.12, 38);
    tone(144, 0.44, 'triangle', 0.08, 84);
    noiseBurst(0.32, 0.07, 140);
    tone(520, 0.22, 'sine', 0.04, 240);
  } else if (kind === 'whoosh') {
    noiseBurst(0.2, 0.13, 700, 3);
    tone(460, 0.16, 'sine', 0.05, 160);
  } else if (kind === 'needle') {
    tone(2480, 0.06, 'triangle', 0.05, 1500);
    noiseBurst(0.05, 0.06, 2600, 10);
  } else if (kind === 'bell') {
    tone(784, 0.42, 'sine', 0.11, 760);
    tone(1176, 0.3, 'triangle', 0.05);
  } else {
    noiseBurst(0.28, 0.05, 420, 2);
    tone(280, 0.26, 'sine', 0.08, 160);
    tone(560, 0.2, 'triangle', 0.04);
  }
}

export function playCritChime(): void {
  if (!enabled) return;
  unlockAudio();
  tone(1318, 0.16, 'triangle', 0.1, 1760);
  tone(1976, 0.22, 'sine', 0.06);
  tone(2637, 0.18, 'sine', 0.03);
}

export function playVictoryGong(): void {
  if (!enabled) return;
  unlockAudio();
  const notes = [392, 440, 523.25, 587.33, 659.25, 784];
  notes.forEach((freq, index) => {
    tone(freq, 0.42, 'triangle', 0.09, freq * 0.98, index * 0.09);
    tone(freq * 2, 0.28, 'sine', 0.03, undefined, index * 0.09);
  });
  void playVoiceCallout(ctx, { victory: true }, enabled);
}

export function playSwingWhoosh(skill: SkillCueInput): void {
  if (!enabled) return;
  if (!unlocked) unlockAudio();
  const cue = resolveSkillCue(skill);
  if (cue.sfx === 'palm' || cue.sfx === 'dragon') {
    noiseBurst(0.12, 0.1, 480, 2);
    tone(210, 0.1, 'sine', 0.06, 80);
  } else if (cue.sfx === 'needle') {
    tone(1760, 0.07, 'triangle', 0.05, 2400);
    noiseBurst(0.05, 0.05, 2200, 6);
  } else {
    noiseBurst(0.16, 0.14, 860, 4);
    tone(620, 0.12, 'sine', 0.06, 200);
  }
}

export function playChannelChime(skill: SkillCueInput): void {
  if (!enabled) return;
  if (!unlocked) unlockAudio();
  const cue = resolveSkillCue(skill);
  if (cue.sfx === 'bell') playSfx('bell');
  else {
    playSfx('qi');
    tone(988, 0.16, 'sine', 0.05, 740);
  }
}

export function playSkillCast(skill: SkillCueInput, opts: { crit?: boolean; hit?: boolean } = {}): void {
  playSwingWhoosh(skill);
  playImpactSfx(skill, opts);
}

export function playCombatVoice(input: VoiceResolveInput): void {
  if (!enabled) return;
  if (!unlocked) unlockAudio();
  void playVoiceCallout(ctx, input, enabled);
}

export function playImpactSfx(skill: SkillCueInput, opts: { crit?: boolean; hit?: boolean } = {}): void {
  if (!enabled) return;
  if (!unlocked) unlockAudio();
  const cue = resolveSkillCue(skill);
  if (opts.hit === false) {
    noiseBurst(0.08, 0.04, 1400, 3);
  } else if (cue.sfx === 'palm' || cue.sfx === 'dragon') {
    tone(88, 0.18, 'sine', 0.24, 38);
    noiseBurst(0.1, 0.12, 180);
    if (cue.sfx === 'dragon') tone(520, 0.16, 'sine', 0.04, 240);
  } else if (cue.sfx === 'needle') {
    tone(2480, 0.05, 'triangle', 0.06, 1200);
    noiseBurst(0.04, 0.07, 2800, 8);
  } else if (cue.sfx === 'sword' || cue.sfx === 'whoosh') {
    tone(1480, 0.07, 'triangle', 0.1, 640);
    noiseBurst(0.06, 0.1, 1800, 6);
  } else {
    playSfx(cue.sfx);
  }
  if (opts.crit && opts.hit !== false) {
    playCritChime();
    playCombatVoice({ crit: true });
  }
}

export function preloadFightVoices(
  playerSkills: Array<{ id?: string; name?: string; custom?: boolean }>,
  enemySkills: Array<{ id?: string; name?: string; custom?: boolean }>,
): void {
  if (!unlocked) unlockAudio();
  void preloadCombatVoices(ctx, playerSkills, enemySkills);
}

export function getAudioContext(): AudioContext | null {
  return ctx;
}
