export interface VoiceClipMeta {
  name: string;
  spokenText: string;
  file: string;
  voice?: string;
  rate?: string;
  pitch?: string;
  duration?: number;
  bytes?: number;
  kind?: string;
}

export interface VoiceManifest {
  game?: string;
  lookup?: string;
  skills: Record<string, VoiceClipMeta>;
  extras: Record<string, VoiceClipMeta>;
  cries: Record<string, VoiceClipMeta>;
  byName: Record<string, string>;
}

export interface VoiceResolveInput {
  skillId?: string;
  skillName?: string;
  custom?: boolean;
  basic?: boolean;
  crit?: boolean;
  victory?: boolean;
  dodge?: boolean;
  gender?: 'male' | 'female';
}

export function voicePlaybackRate(file: string, gender: 'male' | 'female' = 'male', manifest?: VoiceManifest): number {
  const femaleClip = file === 'sk_16.mp3' || file === 'sk_23.mp3' || file === 'sk_24.mp3' || file === 'sk_40.mp3' || file === 'cry_dodge.mp3'
    || Boolean(manifest && Object.values(manifest.skills).some((clip) => clip.file === file && /Xiaoxiao/i.test(clip.voice ?? '')));
  if (gender === 'female' && !femaleClip) return 1.12;
  if (gender === 'male' && femaleClip) return 0.9;
  return 1;
}

export const VOICE_DIR = './assets/voices';

export const BASIC_CRY_FILES = [
  'cry_attack_1.mp3',
  'cry_attack_2.mp3',
  'cry_attack_3.mp3',
  'basic_attack.mp3',
] as const;

export const CUSTOM_SKILL_FILE = 'custom_shop.mp3';
export const CUSTOM_SWORD_FILE = 'custom_default.mp3';
export const CRIT_FILE = 'cry_crit.mp3';
export const VICTORY_FILE = 'cry_victory.mp3';
export const DODGE_FILE = 'cry_dodge.mp3';

export const ALL_VOICE_FILES = [
  ...Array.from({ length: 40 }, (_, i) => `sk_${String(i + 1).padStart(2, '0')}.mp3`),
  CUSTOM_SKILL_FILE,
  CUSTOM_SWORD_FILE,
  'basic_attack.mp3',
  'cry_attack_1.mp3',
  'cry_attack_2.mp3',
  'cry_attack_3.mp3',
  CRIT_FILE,
  VICTORY_FILE,
  DODGE_FILE,
] as const;

export function voiceUrl(file: string): string {
  return `${VOICE_DIR}/${file}`;
}

export function skillIdToManifestKey(skillId?: string): string | null {
  if (!skillId) return null;
  const dashed = skillId.match(/^sk-(\d{1,2})$/i);
  if (dashed) return `sk-${dashed[1].padStart(2, '0')}`;
  const underscored = skillId.match(/^sk_(\d{1,2})$/i);
  if (underscored) return `sk-${underscored[1].padStart(2, '0')}`;
  return null;
}

function pickBasicCry(rng: () => number): string {
  const index = Math.min(BASIC_CRY_FILES.length - 1, Math.floor(rng() * BASIC_CRY_FILES.length));
  return BASIC_CRY_FILES[index];
}

function customFallback(skillName?: string): string {
  if (skillName && /劍|剑|刀/.test(skillName)) return CUSTOM_SWORD_FILE;
  return CUSTOM_SKILL_FILE;
}

export function resolveVoiceFile(
  manifest: VoiceManifest,
  input: VoiceResolveInput,
  rng: () => number = Math.random,
): string {
  if (input.victory) return manifest.cries.cry_victory?.file ?? VICTORY_FILE;
  if (input.dodge) return manifest.cries.cry_dodge?.file ?? DODGE_FILE;
  if (input.crit && !input.skillId && !input.skillName) return manifest.cries.cry_crit?.file ?? CRIT_FILE;

  const name = input.skillName?.trim() ?? '';
  const basic = input.basic || name === '普通攻擊' || (!input.skillId && !name);
  if (basic) return pickBasicCry(rng);

  const key = skillIdToManifestKey(input.skillId);
  if (key && manifest.skills[key]?.file) return manifest.skills[key].file;

  if (name && manifest.byName[name]) return manifest.byName[name];

  const namedSkill = Object.values(manifest.skills).find((clip) => clip.name === name);
  if (namedSkill?.file) return namedSkill.file;

  const extra = Object.values(manifest.extras).find((clip) => clip.name === name);
  if (extra?.file) return extra.file;

  if (input.custom || (input.skillId && !key) || name) return customFallback(name);
  return pickBasicCry(rng);
}

export function combatPreloadFiles(
  manifest: VoiceManifest,
  playerSkills: Array<{ id?: string; name?: string; custom?: boolean }>,
  enemySkills: Array<{ id?: string; name?: string; custom?: boolean }>,
): string[] {
  const files = new Set<string>([
    ...BASIC_CRY_FILES,
    CRIT_FILE,
    VICTORY_FILE,
    DODGE_FILE,
    CUSTOM_SKILL_FILE,
    CUSTOM_SWORD_FILE,
  ]);
  for (const skill of [...playerSkills, ...enemySkills]) {
    files.add(resolveVoiceFile(manifest, { skillId: skill.id, skillName: skill.name, custom: skill.custom }, () => 0));
  }
  return [...files];
}
