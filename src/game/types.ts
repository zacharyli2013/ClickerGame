export const GENERATOR_IDS = [
  'piggy',
  'lemonade',
  'cornerStore',
  'vending',
  'laundromat',
  'hedgeFund',
  'moneyPrinter',
  'offshore',
  'centralBank',
  'theMint',
  'fortune500',
  'globalReserve',
] as const;

export const CLICK_UPGRADE_IDS = [
  'firmHandshake',
  'luckyPenny',
  'powerSuit',
  'doubleDown',
  'delegation',
] as const;

export const AUTO_UPGRADE_IDS = ['operationsTeam'] as const;

export const ACHIEVEMENT_IDS = [
  'firstBuck',
  'pocketChange',
  'commaClub',
  'sweetMillion',
  'billionDollarBaby',
  'trillionaire',
  'thumbOfSteel',
  'heatingUp',
  'fullyCooked',
  'firstInvestment',
  'piggyBanker',
  'centurion',
  'wellDiversified',
  'chaChing',
  'goldenTicket',
  'goldenGoose',
  'goingPublic',
  'serialFounder',
  'moneyPrinter',
  'idleHands',
] as const;

export const FINISH_IDS = ['classic', 'emerald', 'gold', 'platinum'] as const;
export const BUFF_TYPES = ['cashRush', 'bullRun'] as const;

export type GeneratorId = (typeof GENERATOR_IDS)[number];
export type ClickUpgradeId = (typeof CLICK_UPGRADE_IDS)[number];
export type AutoUpgradeId = (typeof AUTO_UPGRADE_IDS)[number];
export type UpgradeId = ClickUpgradeId | AutoUpgradeId;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];
export type FinishId = (typeof FINISH_IDS)[number];
export type BuffType = (typeof BUFF_TYPES)[number];
export type ItemCategory = 'generator' | 'click' | 'auto';
export type TabId = 'auto' | 'boost';
export type BulkMode = 1 | 10 | 'max';
export type MotionSetting = 'auto' | 'full' | 'minimal';
export type FinishPreference = 'auto' | FinishId;

export interface Settings {
  muted: boolean;
  sfx: number;
  music: number;
  motion: MotionSetting;
  bulk: BulkMode;
}

export interface GameLevels {
  generators: Record<GeneratorId, number>;
  click: Record<ClickUpgradeId, number>;
  auto: Record<AutoUpgradeId, number>;
}

export interface GameStats {
  crits: number;
  bestStreak: number;
  goldenBills: number;
  bestRate: number;
  largestClick: number;
  awayEarnings: number;
}

export interface GoldenBillState {
  phase: 'hidden' | 'visible';
  /** Live seconds until the next appearance while hidden. */
  spawnIn: number;
  /** Normalized stage coordinates of the golden bill centre. */
  x: number;
  y: number;
  /** Live seconds left while visible. */
  secondsLeft: number;
}

export interface BuffState {
  type: BuffType | null;
  secondsLeft: number;
}

export interface GameState {
  version: 1;
  /** Wall-clock timestamp of this save snapshot. Only used to settle away time. */
  savedAt: number;
  cash: number;
  runEarnings: number;
  lifetimeEarnings: number;
  shares: number;
  ipos: number;
  clicks: number;
  playSeconds: number;
  levels: GameLevels;
  hotStreak: {
    level: number;
    secondsLeft: number;
  };
  buff: BuffState;
  goldenBill: GoldenBillState;
  achievements: Partial<Record<AchievementId, number>>;
  stats: GameStats;
  billStyle: FinishPreference;
  serial: string;
  settings: Settings;
}

export type GameEvent =
  | {
      type: 'milestone';
      generatorId: GeneratorId;
      name: string;
      threshold: number;
      multiplier: number;
    }
  | {
      type: 'unlock';
      category: ItemCategory;
      itemId: GeneratorId | ClickUpgradeId | AutoUpgradeId;
      name: string;
      tab: TabId;
    }
  | {
      type: 'finishUnlock';
      finishId: FinishId;
      name: string;
    }
  | {
      type: 'achievement';
      achievementId: AchievementId;
      name: string;
    }
  | { type: 'buffStart'; buffType: BuffType }
  | { type: 'buffEnd'; buffType: BuffType }
  | { type: 'goldenAppear' }
  | { type: 'goldenExpire' }
  | { type: 'streakEnd' }
  | {
      type: 'ipoComplete';
      sharesGained: number;
      ipos: number;
    };

export interface GameEventResult {
  state: GameState;
  events: GameEvent[];
}

export interface ClickInfo {
  gain: number;
  crit: boolean;
  critMultiplier: number;
  /** Hot Streak level that was applied to this click. */
  streakUsed: number;
  /** Hot Streak level now shown in the HUD for the next click. */
  streakAfter: number;
  baseBeforeCrit: number;
}

export interface ClickResult extends GameEventResult {
  info: ClickInfo;
}

export interface MilestoneDef {
  owned: number;
  multiplier: number;
}

export interface GeneratorDef {
  id: GeneratorId;
  name: string;
  flavor: string;
  baseCost: number;
  baseRate: number;
  unlockAt: number;
  /** Single-word or short plural used in receipt and quantity copy. */
  unit: string;
  plural: string;
}

export interface ClickUpgradeDef {
  id: ClickUpgradeId;
  name: string;
  flavor: string;
  unlockAt: number;
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
}

export interface AutoUpgradeDef {
  id: AutoUpgradeId;
  name: string;
  flavor: string;
  unlockAt: number;
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
}

export interface AchievementDef {
  id: AchievementId;
  name: string;
  requirement: string;
  icon: string;
}

export interface FinishDef {
  id: FinishId;
  name: string;
  unlockAt: number;
  flavor: string;
}

export interface BuffDef {
  id: BuffType;
  name: string;
  duration: number;
  multiplier: number;
  clickMultiplier: number;
  autoMultiplier: number;
  description: string;
  short: string;
}

export type ShopItemDef = GeneratorDef | ClickUpgradeDef | AutoUpgradeDef;

export interface PurchaseQuote {
  category: ItemCategory;
  itemId: GeneratorId | UpgradeId;
  bulk: BulkMode;
  maxed: boolean;
  /** Number that will be bought, or 0 for a disabled Max quote. */
  quantity: number;
  /** Cost of the quoted purchase. For a disabled Max quote this is the next single cost. */
  totalCost: number;
  canAfford: boolean;
  /** Visible button text: Buy ×1, Buy ×10, Buy Max ×12, Buy Max, or Maxed. */
  label: string;
  remaining: number;
}

export interface ItemAvailability {
  unlocked: boolean;
  /** Only present for Double Down, whose unlock has an extra current-run condition. */
  extraRequirementMet?: boolean;
}

export interface NextUpSuggestion {
  kind: 'firstClick' | 'ipoReady' | 'buy' | 'save' | 'ipoProgress';
  headline: string;
  /** Zero when no progress bar should be shown. */
  progress: number | null;
  current: number | null;
  target: number | null;
  action: 'show' | 'ipo' | null;
  targetTab: TabId | null;
  targetId: GeneratorId | UpgradeId | null;
  /** Small caption over the bar, for example cash progress. */
  progressLabel: string | null;
}

export interface AwayReport {
  /** Real seconds between the save and the return, before capping. */
  awaySeconds: number;
  creditedSeconds: number;
  capped: boolean;
  rate: number;
  gain: number;
  /** Whether the report is large enough to require the modal. */
  showModal: boolean;
}

export interface SettleAwayResult extends GameEventResult {
  report: AwayReport | null;
  changed: boolean;
}

export interface IpoPreview {
  eligible: boolean;
  runEarnings: number;
  threshold: number;
  progress: number;
  sharesGained: number;
  currentShares: number;
  newShares: number;
  currentMultiplier: number;
  newMultiplier: number;
}

export interface IpoResult extends GameEventResult {
  preview: IpoPreview;
}
