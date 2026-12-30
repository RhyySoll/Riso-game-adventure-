export type WorldId =
  | 'risol-village'
  | 'chocolate-kingdom'
  | 'chili-mountain'
  | 'jajanan-city';

export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover';

export interface WorldMeta {
  id: WorldId;
  index: number;
  name: string;
  subtitle: string;
  bossName: string;
  recipeName: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  accentColor: string;
  surfaceTint: string;
  hazardType: 'none' | 'chocolate' | 'lava' | 'night-pit';
  description: string;
}

export const WORLDS: WorldMeta[] = [
  {
    id: 'risol-village',
    index: 1,
    name: 'Risol Village',
    subtitle: 'Sunlit Snack Hamlet',
    bossName: 'Penjaga Gerbang Risol',
    recipeName: 'Resep Risol Mayo Klasik',
    skyTop: '#56b4f5',
    skyHorizon: '#fff1cc',
    fogColor: '#fdeec9',
    accentColor: '#e67e22',
    surfaceTint: '#c7812c',
    hazardType: 'none',
    description: 'Crispy crumb roads, food-box homes, and wooden flour bridges.',
  },
  {
    id: 'chocolate-kingdom',
    index: 2,
    name: 'Chocolate Kingdom',
    subtitle: 'Cocoa River Valley',
    bossName: 'Chocolate Golem',
    recipeName: 'Resep Risol Cokelat Lumer',
    skyTop: '#9c66c4',
    skyHorizon: '#ffd9d2',
    fogColor: '#f7cfc8',
    accentColor: '#7c3f26',
    surfaceTint: '#8b4a2b',
    hazardType: 'chocolate',
    description: 'Flowing cocoa rivers, marshmallow peaks, and wafer bridges.',
  },
  {
    id: 'chili-mountain',
    index: 3,
    name: 'Chili Mountain',
    subtitle: 'Fiery Sauce Caldera',
    bossName: 'Raja Cabai',
    recipeName: 'Resep Sambal Lava Pedas',
    skyTop: '#7a2538',
    skyHorizon: '#ff9d57',
    fogColor: '#e87e4d',
    accentColor: '#dc2626',
    surfaceTint: '#b91c1c',
    hazardType: 'lava',
    description: 'Spicy sauce lava, crumbling stones, and rising thermal winds.',
  },
  {
    id: 'jajanan-city',
    index: 4,
    name: 'Jajanan City',
    subtitle: 'Modern Street-Food Skyline',
    bossName: 'Chef Megabox',
    recipeName: 'Resep Bento Kota Spesial',
    skyTop: '#1e3a5f',
    skyHorizon: '#ffbd87',
    fogColor: '#d9987a',
    accentColor: '#0284c7',
    surfaceTint: '#0369a1',
    hazardType: 'night-pit',
    description: 'Glowing snack stalls, boba towers, and rooftop wafer skybridges.',
  },
];

export interface WorldProgress {
  completed: boolean;
  bestCoins: number;
  bestStars: number;
  recipeFound: boolean;
  bestTimeSec: number | null;
}

export interface SaveData {
  unlockedWorldIndex: number;
  totalCoins: number;
  muted: boolean;
  worlds: Record<WorldId, WorldProgress>;
}

export const DEFAULT_SAVE: SaveData = {
  unlockedWorldIndex: 1,
  totalCoins: 0,
  muted: false,
  worlds: {
    'risol-village': { completed: false, bestCoins: 0, bestStars: 0, recipeFound: false, bestTimeSec: null },
    'chocolate-kingdom': { completed: false, bestCoins: 0, bestStars: 0, recipeFound: false, bestTimeSec: null },
    'chili-mountain': { completed: false, bestCoins: 0, bestStars: 0, recipeFound: false, bestTimeSec: null },
    'jajanan-city': { completed: false, bestCoins: 0, bestStars: 0, recipeFound: false, bestTimeSec: null },
  },
};

export type PowerAbility = 'none' | 'choco' | 'spicy' | 'inferno' | 'spark';

export interface HudSnapshot {
  mode: GameMode;
  worldId: WorldId;
  worldName: string;
  worldIndex: number;
  hp: number;
  maxHp: number;
  coins: number;
  stars: number;
  totalStars: number;
  recipeFound: boolean;
  hasShield: boolean;
  ability: PowerAbility;
  chocoTimer: number; // seconds left (0..20)
  chocoMax: number;
  giantTimer: number; // seconds left (0..16)
  giantMax: number;
  isInhaling: boolean;
  dashReady: boolean;
  dashCooldownRatio: number; // 0 = ready, 1 = cooling
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  elapsedSec: number;
  progressRatio: number; // 0..1 across level
  bannerText: string | null;
  checkpointReached: boolean;
  score: number;
  muted: boolean;
  webglError: string | null;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  style:
    | 'ground'
    | 'wood'
    | 'flour'
    | 'wafer'
    | 'biscuit-moving'
    | 'rock'
    | 'crumble'
    | 'city-deck'
    | 'spring'
    | 'bridge';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface WindZoneDef {
  x: number;
  y: number;
  w: number;
  h: number;
  strength: number;
}

export interface TrapDef {
  id: string;
  kind: 'spikes' | 'saw' | 'pendulum' | 'geyser';
  x: number;
  y: number;
  /** Width for spikes, patrol radius for saw, arm length for pendulum, max height for geyser */
  size: number;
  speed?: number;
  phase?: number;
  /** For spikes: if true, rhythmically pops up and down */
  timed?: boolean;
}

export interface EnemyDef {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  kind: 'chili' | 'cocoa-slime' | 'ember-chili' | 'snack-bot' | 'bee' | 'butterfly';
  speed: number;
  flyAmp?: number;
  flySpeed?: number;
}

export interface PickupDef {
  x: number;
  y: number;
  kind: 'coin' | 'star' | 'shield' | 'choco' | 'mushroom' | 'chest';
}

export interface CheckpointDef {
  x: number;
  y: number;
}

export interface LevelDef {
  meta: WorldMeta;
  length: number;
  spawnX: number;
  spawnY: number;
  checkpointX: number;
  checkpointY: number;
  extraCheckpoints?: CheckpointDef[];
  bossArenaX: number;
  bossArenaEndX: number;
  bossGroundY: number;
  killY: number;
  platforms: PlatformDef[];
  windZones: WindZoneDef[];
  traps: TrapDef[];
  enemies: EnemyDef[];
  pickups: PickupDef[];
  hazardY?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  powerPressed: boolean;
  inhaleHeld: boolean;
}
