import { resolveSkillCue, type SkillCueInput, type SfxKind } from '../combatVfx';

const STORAGE_KEY = 'lunjian-audio-enabled';

type AudioContextCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
let enabled = readEnabled();
let unlocked = false;
let lastVoiceAt = 0;
let lastGenericVoiceAt = 0;
let cachedVoice: SpeechSynthesisVoice | null = null;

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

export function isAudioEnabled(): boolean {
  return enabled;
}

export function setAudioEnabled(next: boolean): void {
  enabled = next;
  persistEnabled();
  if (!enabled) stopVoice();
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
  unlocked = true;
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.getVoices();
  }
}

export function bindAudioUnlock(target: Document | HTMLElement = document): void {
  const once = () => {
    unlockAudio();
    target.removeEventListener('pointerdown', once);
    target.removeEventListener('touchstart', once);
    target.removeEventListener('keydown', once);
  };
  target.addEventListener('pointerdown', once, { passive: true });
  target.addEventListener('touchstart', once, { passive: true });
  target.addEventListener('keydown', once);
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedVoice = pickVoice();
    });
  }
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang === 'zh-TW')
    || voices.find((voice) => voice.lang.toLowerCase().startsWith('zh-hk'))
    || voices.find((voice) => voice.lang.toLowerCase().startsWith('zh-cn'))
    || voices.find((voice) => voice.lang.toLowerCase().startsWith('zh'))
    || null;
}

export function stopVoice(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}

function speak(line: string, signature: boolean): void {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return;
  const now = performance.now();
  if (signature) {
    if (now - lastVoiceAt < 700) return;
    lastVoiceAt = now;
  } else {
    if (now - lastGenericVoiceAt < 2400 || now - lastVoiceAt < 900) return;
    lastGenericVoiceAt = now;
    lastVoiceAt = now;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(line);
  cachedVoice = cachedVoice ?? pickVoice();
  if (cachedVoice) utter.voice = cachedVoice;
  utter.lang = cachedVoice?.lang || 'zh-TW';
  utter.rate = signature ? 1.02 : 1.08;
  utter.pitch = signature ? 0.86 : 0.94;
  utter.volume = 1;
  window.speechSynthesis.speak(utter);
}

function envGain(duration: number, peak = 0.18): GainNode | null {
  if (!ctx) return null;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gain.connect(ctx.destination);
  return gain;
}

function tone(freq: number, duration: number, type: OscillatorType, peak = 0.16, slideTo?: number): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = envGain(duration, peak);
  if (!gain) return;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  osc.connect(gain);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

function noiseBurst(duration: number, peak: number, highpass = 800): void {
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
  filter.type = 'highpass';
  filter.frequency.value = highpass;
  src.connect(filter);
  filter.connect(gain);
  src.start();
}

function playSfx(kind: SfxKind): void {
  if (!enabled) return;
  unlockAudio();
  if (!ctx) return;
  if (kind === 'sword') {
    tone(1860, 0.16, 'triangle', 0.12, 920);
    noiseBurst(0.08, 0.08, 1800);
  } else if (kind === 'palm') {
    tone(92, 0.28, 'sine', 0.22, 48);
    noiseBurst(0.12, 0.1, 200);
  } else if (kind === 'dragon') {
    tone(78, 0.55, 'sawtooth', 0.14, 42);
    tone(156, 0.42, 'triangle', 0.08, 90);
    noiseBurst(0.3, 0.07, 120);
  } else if (kind === 'whoosh') {
    noiseBurst(0.18, 0.12, 600);
    tone(420, 0.16, 'sine', 0.06, 180);
  } else if (kind === 'needle') {
    tone(2400, 0.07, 'square', 0.05, 1400);
    noiseBurst(0.06, 0.07, 2400);
  } else if (kind === 'bell') {
    tone(660, 0.4, 'sine', 0.12, 640);
    tone(990, 0.32, 'triangle', 0.06);
  } else {
    tone(320, 0.22, 'sine', 0.1, 180);
    tone(640, 0.18, 'triangle', 0.05);
  }
}

export function playCritChime(): void {
  if (!enabled) return;
  unlockAudio();
  tone(1320, 0.18, 'triangle', 0.1, 1760);
  tone(1980, 0.22, 'sine', 0.06);
}

export function playVictoryGong(): void {
  if (!enabled) return;
  unlockAudio();
  stopVoice();
  tone(196, 0.9, 'sine', 0.2, 180);
  tone(392, 0.7, 'triangle', 0.08);
  tone(98, 1.1, 'sine', 0.12);
}

export function playSkillCast(skill: SkillCueInput, opts: { crit?: boolean; hit?: boolean } = {}): void {
  if (!enabled) return;
  if (!unlocked) unlockAudio();
  const cue = resolveSkillCue(skill);
  playSfx(cue.sfx);
  if (opts.hit !== false) {
    if (cue.sfx === 'sword') tone(1480, 0.1, 'triangle', 0.08, 760);
    if (opts.crit) playCritChime();
  }
  speak(cue.voice, cue.signature);
}
