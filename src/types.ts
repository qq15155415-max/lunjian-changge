export type Rarity = 'white' | 'green' | 'blue' | 'purple' | 'gold' | 'red' | 'mythic';
export type SkillKind = 'fist' | 'sword' | 'blade' | 'qimen' | 'neigong' | 'qinggong' | 'guard' | 'ultimate';
export type AppearanceId =
  | 'sword'
  | 'blade'
  | 'monk'
  | 'heroine'
  | 'daoist'
  | 'beggar'
  | 'tang_assassin'
  | 'xiaoyao_scholar'
  | 'blood_monk'
  | 'jinyiwei'
  | 'wudu_maiden'
  | 'gumu_fairy'
  | 'sect_grandmaster'
  | 'beggar_elder'
  | 'iron_palm'
  | 'shadow_killer'
  | 'kunlun_hooks'
  | 'arhat_monk';
export type Screen = 'town' | 'library' | 'arena' | 'betting' | 'combat' | 'analytics' | 'tournament' | 'campaign' | 'studio' | 'backpack' | 'sect';
export type HueId = 'origin' | 'ink' | 'azure' | 'flame' | 'frost' | 'violet' | 'gold' | 'jade';
export type AuraStyleId = 'jianqi' | 'lotus' | 'violet' | 'taiji' | 'maple' | 'frost';
export type FrameId = 'jade' | 'bronze' | 'silver' | 'gold' | 'mythic' | 'dragon';
export type GearSlot = 'weapon' | 'armor' | 'belt' | 'boots' | 'necklace' | 'charm' | 'bracer' | 'ring';
export type MeridianId = 'baihui' | 'shanzhong' | 'qihai' | 'mingmen' | 'yongquan' | 'chongmai' | 'renmai' | 'dumai';
export type PackKind = 'chest_copper' | 'chest_silver' | 'chest_gold' | 'pill_break' | 'scroll' | 'pill_exp' | 'iron' | 'gear';
export type SectQuestId = 'drill' | 'patrol' | 'copy';

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  level: number;
  enhance: number;
  rarity?: Rarity;
  atk: number;
  def: number;
  hp: number;
  mp: number;
}

export interface PackItem {
  id: string;
  kind: PackKind;
  name: string;
  count: number;
  gear?: GearItem;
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
  spriteScale: number;
  chapterId?: number;
  preBattle?: string;
  postBattle?: string;
  portraitId?: string;
  formationId?: string;
  formationLevel?: number;
}

export type CombatPopupTone = 'damage' | 'crit' | 'combo' | 'dodge' | 'counter' | 'lifesteal' | 'bleed' | 'poison' | 'heal' | 'qi' | 'status' | 'immune';

export interface CombatPopup {
  side: 'left' | 'right';
  text: string;
  tone: CombatPopupTone;
}

export interface CombatStatusSnapshot {
  id: string;
  turns: number;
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
  dodge?: boolean;
  counter?: boolean;
  lifesteal?: number;
  sealed?: boolean;
  applied?: string[];
  immune?: string[];
  leftHp?: number;
  rightHp?: number;
  leftMp?: number;
  rightMp?: number;
  leftQi?: number;
  rightQi?: number;
  leftStatuses?: CombatStatusSnapshot[];
  rightStatuses?: CombatStatusSnapshot[];
  popups?: CombatPopup[];
  passive?: 'neigong' | 'qinggong';
  buffLabel?: string;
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

export interface CombatFormationSnapshot {
  ours: string;
  theirs: string;
  emblem: string;
  lines: [string, string];
  bonusPct: number;
  relation: 'counter' | 'countered' | 'even';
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
  formation?: CombatFormationSnapshot;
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

export interface ChestReward {
  title: string;
  lines: string[];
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
  pack: PackItem[];
  meridians: Record<MeridianId, number>;
  sectContribution: number;
  sectJoined: boolean;
  sectQuestDay: string;
  sectQuestsDone: SectQuestId[];
  idleAt: number;
  build: OwnedSkill[];
  library: OwnedSkill[];
  friendship: Record<string, number>;
  feed: TownMessage[];
  lastCombat: CombatResult | null;
  pendingBet: { matchId: string; side: 'left' | 'right'; amount: number; odds: number } | null;
  screen: Screen;
  formationId: string;
  formationLevel: number;
  launch?: import('./launchEvents').LaunchEventState;
}
