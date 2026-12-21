import {
  ALL_VOICE_FILES,
  type VoiceManifest,
  combatPreloadFiles,
  resolveVoiceFile,
  voicePlaybackRate,
  voiceUrl,
  type VoiceResolveInput,
} from './voiceManifest';

const VOICE_GAIN = 0.95;
const FADE_SEC = 0.06;

type AudioContextCtor = typeof AudioContext;

let manifest: VoiceManifest | null = null;
let manifestPromise: Promise<VoiceManifest> | null = null;
const buffers = new Map<string, AudioBuffer>();
const inflight = new Map<string, Promise<AudioBuffer | null>>();
let currentSource: AudioBufferSourceNode | null = null;
let currentGain: GainNode | null = null;
let fallbackAudio: HTMLAudioElement | null = null;
let fallbackFadeTimer: number | null = null;
let voiceBus: GainNode | null = null;

function audioCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext || null;
}

export function getVoiceManifest(): VoiceManifest | null {
  return manifest;
}

export async function loadVoiceManifest(): Promise<VoiceManifest> {
  if (manifest) return manifest;
  if (!manifestPromise) {
    manifestPromise = fetch(voiceUrl('manifest.json'))
      .then(async (res) => {
        if (!res.ok) throw new Error(`voice manifest ${res.status}`);
        manifest = (await res.json()) as VoiceManifest;
        return manifest;
      })
      .catch((err) => {
        manifestPromise = null;
        throw err;
      });
  }
  return manifestPromise;
}

function ensureVoiceBus(ctx: AudioContext): GainNode {
  if (!voiceBus || voiceBus.context !== ctx) {
    voiceBus = ctx.createGain();
    voiceBus.gain.value = VOICE_GAIN;
    voiceBus.connect(ctx.destination);
  }
  return voiceBus;
}

function ensureFallback(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!fallbackAudio) {
    fallbackAudio = new Audio();
    fallbackAudio.preload = 'auto';
    fallbackAudio.setAttribute('playsinline', 'true');
    fallbackAudio.setAttribute('webkit-playsinline', 'true');
  }
  return fallbackAudio;
}

export function unlockVoicePlayback(ctx: AudioContext | null): void {
  const audio = ensureFallback();
  if (audio) {
    audio.muted = true;
    const play = audio.play();
    if (play) {
      void play.then(() => {
        audio.pause();
        audio.muted = false;
        audio.currentTime = 0;
      }).catch(() => {
        audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  }
  if (!ctx) return;
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    /* ignore unlock probe failures */
  }
}

async function decodeFile(ctx: AudioContext, file: string): Promise<AudioBuffer | null> {
  const cached = buffers.get(file);
  if (cached) return cached;
  const pending = inflight.get(file);
  if (pending) return pending;
  const task = (async () => {
    try {
      const res = await fetch(voiceUrl(file));
      if (!res.ok) return null;
      const raw = await res.arrayBuffer();
      const copy = raw.slice(0);
      const buffer = await ctx.decodeAudioData(copy);
      buffers.set(file, buffer);
      return buffer;
    } catch {
      return null;
    } finally {
      inflight.delete(file);
    }
  })();
  inflight.set(file, task);
  return task;
}

export async function preloadVoiceFiles(ctx: AudioContext | null, files: string[]): Promise<void> {
  if (!ctx) return;
  await Promise.all(files.map((file) => decodeFile(ctx, file)));
}

export async function preloadCombatVoices(
  ctx: AudioContext | null,
  playerSkills: Array<{ id?: string; name?: string; custom?: boolean }>,
  enemySkills: Array<{ id?: string; name?: string; custom?: boolean }>,
): Promise<void> {
  try {
    const data = await loadVoiceManifest();
    await preloadVoiceFiles(ctx, combatPreloadFiles(data, playerSkills, enemySkills));
  } catch {
    /* combat can still fall back to HTMLAudio */
  }
}

function stopFallback(fadeMs = FADE_SEC * 1000): void {
  const audio = fallbackAudio;
  if (!audio) return;
  if (fallbackFadeTimer) {
    window.clearInterval(fallbackFadeTimer);
    fallbackFadeTimer = null;
  }
  if (audio.paused) return;
  const startVol = audio.volume;
  const steps = 4;
  let step = 0;
  fallbackFadeTimer = window.setInterval(() => {
    step += 1;
    audio.volume = Math.max(0, startVol * (1 - step / steps));
    if (step >= steps) {
      if (fallbackFadeTimer) window.clearInterval(fallbackFadeTimer);
      fallbackFadeTimer = null;
      audio.pause();
      audio.volume = VOICE_GAIN;
    }
  }, Math.max(8, fadeMs / steps));
}

export function stopVoiceCallout(ctx: AudioContext | null): void {
  stopFallback();
  if (!ctx || !currentGain || !currentSource) {
    currentSource = null;
    currentGain = null;
    return;
  }
  const now = ctx.currentTime;
  try {
    currentGain.gain.cancelScheduledValues(now);
    currentGain.gain.setValueAtTime(Math.max(0.0001, currentGain.gain.value), now);
    currentGain.gain.linearRampToValueAtTime(0.0001, now + FADE_SEC);
    currentSource.stop(now + FADE_SEC + 0.01);
  } catch {
    try {
      currentSource.stop();
    } catch {
      /* already stopped */
    }
  }
  currentSource = null;
  currentGain = null;
}

function playFallback(file: string, rate = 1): void {
  const audio = ensureFallback();
  if (!audio) return;
  stopFallback(0);
  audio.src = voiceUrl(file);
  audio.volume = VOICE_GAIN;
  audio.muted = false;
  audio.playbackRate = rate;
  void audio.play().catch(() => undefined);
}

function playBuffer(ctx: AudioContext, buffer: AudioBuffer, rate = 1): void {
  stopVoiceCallout(ctx);
  const bus = ensureVoiceBus(ctx);
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(1, now + 0.012);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  src.connect(gain);
  gain.connect(bus);
  src.start(now + FADE_SEC * 0.35);
  currentSource = src;
  currentGain = gain;
  src.onended = () => {
    if (currentSource === src) {
      currentSource = null;
      currentGain = null;
    }
  };
}

export async function playVoiceCallout(
  ctx: AudioContext | null,
  input: VoiceResolveInput,
  enabled: boolean,
): Promise<string | null> {
  if (!enabled) return null;
  let data = manifest;
  if (!data) {
    try {
      data = await loadVoiceManifest();
    } catch {
      data = null;
    }
  }
  const file = data
    ? resolveVoiceFile(data, input)
    : resolveVoiceFile(
        { skills: {}, extras: {}, cries: {}, byName: {} },
        input,
      );
  const rate = voicePlaybackRate(file, input.gender ?? 'male', data ?? undefined);
  if (ctx) {
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* fall through */
      }
    }
    const buffer = await decodeFile(ctx, file);
    if (buffer) {
      playBuffer(ctx, buffer, rate);
      return file;
    }
  }
  playFallback(file, rate);
  return file;
}

export function listBundledVoiceFiles(): readonly string[] {
  return ALL_VOICE_FILES;
}

export function peekAudioContextCtor(): AudioContextCtor | null {
  return audioCtor();
}
