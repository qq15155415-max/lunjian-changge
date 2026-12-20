export type Rarity = 'white' | 'green' | 'purple' | 'gold' | 'red' | 'mythic';
export type SkillKind = 'fist' | 'sword' | 'blade' | 'qimen' | 'neigong' | 'qinggong' | 'guard' | 'ultimate';
export type AppearanceId = 'sword' | 'blade' | 'monk' | 'poison' | 'daoist' | 'flute';
export type Screen = 'town' | 'library' | 'arena' | 'betting' | 'combat' | 'analytics' | 'tournament' | 'campaign' | 'studio';
export type HueId = 'origin' | 'ink' | 'azure' | 'flame' | 'frost' | 'violet' | 'gold' | 'jade';
export type AuraStyleId = 'jianqi' | 'lotus' | 'violet' | 'taiji' | 'maple' | 'frost';
export type FrameId = 'jade' | 'bronze' | 'silver' | 'gold' | 'mythic' | 'dragon';
export type GearSlot = 'weapon' | 'armor' | 'belt' | 'boots' | 'necklace' | 'charm' | 'bracer' | 'ring';

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  level: number;
  atk: number;
  def: number;
  hp: number;
  mp: number;
}

export interface SkillDef {
  id: string;
  name: string;
  kind: SkillKind;
  rarity: Rarity;
  power: number;
  desc: string;
  icon: string;
}

export interface OwnedSkill extends SkillDef {
  level: number;
  custom?: boolean;
}

export interface Stats {
  atk: number;
  def: number;
  hp: number;
  mp: number;
  qi: number;
  hit: number;
  dodge: number;
  crit: number;
  combo: number;
}

export interface Fighter {
  id: string;
  name: string;
  title: string;
  sect: string;
  sectIndex: number;
  appearance: AppearanceId;
  portrait: string;
  hue: HueId;
  auraStyle: AuraStyleId;
  power: number;
  stats: Stats;
  build: OwnedSkill[];
  friendship: number;
  highTier: boolean;
  aura: string;
  slash: string;
  filter: string;
  chapterId?: number;
  preBattle?: string;
  postBattle?: string;
  portraitId?: string;
}

export interface CombatRound {
  round: number;
  actor: 'left' | 'right';
  skillName: string;
  skillId: string;
  damage: number;
  crit: boolean;
  combo: boolean;
  text: string;
}

export interface SkillDamageRow {
  skillId: string;
  name: string;
  kind: SkillKind;
  rarity: Rarity;
  level: number;
  damage: number;
  share: number;
  crits: number;
  combos: number;
}

export interface CombatResult {
  winner: 'left' | 'right';
  left: Fighter;
  right: Fighter;
  leftHp: number;
  rightHp: number;
  rounds: CombatRound[];
  leftDamage: SkillDamageRow[];
  rightDamage: SkillDamageRow[];
  diagnosis: string;
  advice: string;
}

export interface BetMatch {
  id: string;
  left: Fighter;
  right: Fighter;
  oddsLeft: number;
  oddsRight: number;
  counter: string;
}

export interface TownMessage {
  id: string;
  author: string;
  text: string;
}

export interface GameState {
  created: boolean;
  playerName: string;
  playerTitle: string;
  playerSect: string;
  appearance: AppearanceId;
  portrait: string;
  hue: HueId;
  auraStyle: AuraStyleId;
  frame: FrameId;
  campaignChapter: number;
  campaignCleared: string[];
  silver: number;
  fame: number;
  ingots: number;
  duelPoints: number;
  wine: number;
  inventory: string[];
  atkBonus: number;
  powerBonus: number;
  skillPowerBonus: number;
  realmExp: number;
  gear: Partial<Record<GearSlot, GearItem>>;
  bag: GearItem[];
  build: OwnedSkill[];
  library: OwnedSkill[];
  friendship: Record<string, number>;
  feed: TownMessage[];
  lastCombat: CombatResult | null;
  pendingBet: { matchId: string; side: 'left' | 'right'; amount: number; odds: number } | null;
  screen: Screen;
}
