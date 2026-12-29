import type {
  AchievementDef,
  AutoUpgradeDef,
  BuffDef,
  BuffType,
  ClickUpgradeDef,
  ClickUpgradeId,
  FinishDef,
  FinishId,
  GeneratorDef,
  GeneratorId,
  MilestoneDef,
  ShopItemDef,
  TabId,
} from './types';

export const GAME_VERSION = 1 as const;
export const STEP_SECONDS = 0.05;

export const GENERATOR_CAP = 100;

export const MILESTONES: readonly MilestoneDef[] = [
  { owned: 10, multiplier: 2 },
  { owned: 25, multiplier: 3 },
  { owned: 50, multiplier: 5 },
  { owned: 100, multiplier: 8 },
] as const;

export const STREAK_WINDOW = 1.3;
export const STREAK_MAX_LEVEL = 20;
export const STREAK_STEP_BONUS = 0.05;

export const CRIT_CHANCE_PER_LEVEL = 0.04;
export const CRIT_MULT_BASE = 10;
export const DELEGATION_SHARE = 0.05;
export const OPERATIONS_STEP = 0.25;

export const SHARE_BONUS = 0.05;
export const IPO_THRESHOLD = 25_000_000;
export const IPO_DISCOVERY_THRESHOLD = 1_000_000;
export const IPO_BASE_SHARES = 10;

export const GOLDEN_MIN_LIFETIME = 100;
export const GOLDEN_FIRST_MIN = 15;
export const GOLDEN_FIRST_MAX = 25;
export const GOLDEN_LATER_MIN = 45;
export const GOLDEN_LATER_MAX = 90;
export const GOLDEN_VISIBLE_SECONDS = 10;
export const AWAY_REPORT_MIN_SECONDS = 120;

export const AWAY_CAP_SECONDS = 14_400;
export const AWAY_RATE_FACTOR = 0.5;

export const AUTOSAVE_INTERVAL_MS = 5000;

export const GENERATORS: readonly GeneratorDef[] = [
  {
    id: 'piggy',
    name: 'Piggy Bank',
    flavor: 'It squeaks when you feed it.',
    baseCost: 15,
    baseRate: 0.2,
    unlockAt: 0,
    unit: 'Piggy Bank',
    plural: 'Piggy Banks',
  },
  {
    id: 'lemonade',
    name: 'Lemonade Stand',
    flavor: 'Location, location, hydration.',
    baseCost: 120,
    baseRate: 1.5,
    unlockAt: 50,
    unit: 'Lemonade Stand',
    plural: 'Lemonade Stands',
  },
  {
    id: 'cornerStore',
    name: 'Corner Store',
    flavor: 'Open 24/7. The register never sleeps.',
    baseCost: 1_100,
    baseRate: 11,
    unlockAt: 600,
    unit: 'Corner Store',
    plural: 'Corner Stores',
  },
  {
    id: 'vending',
    name: 'Vending Machine',
    flavor: 'One more bag of chips. One more.',
    baseCost: 12_000,
    baseRate: 100,
    unlockAt: 6_000,
    unit: 'Vending Machine',
    plural: 'Vending Machines',
  },
  {
    id: 'laundromat',
    name: 'Laundromat',
    flavor: 'The coins come out cleaner than they went in.',
    baseCost: 130_000,
    baseRate: 900,
    unlockAt: 70_000,
    unit: 'Laundromat',
    plural: 'Laundromats',
  },
  {
    id: 'hedgeFund',
    name: 'Hedge Fund',
    flavor: "It's not a gamble if you wear a nice tie.",
    baseCost: 1_500_000,
    baseRate: 8_500,
    unlockAt: 800_000,
    unit: 'Hedge Fund',
    plural: 'Hedge Funds',
  },
  {
    id: 'moneyPrinter',
    name: 'Money Printer',
    flavor: 'Whirrrrrrrr. Cha-ching.',
    baseCost: 20_000_000,
    baseRate: 90_000,
    unlockAt: 10_000_000,
    unit: 'Money Printer',
    plural: 'Money Printers',
  },
  {
    id: 'offshore',
    name: 'Offshore Account',
    flavor: 'A lovely little island with excellent paperwork.',
    baseCost: 300_000_000,
    baseRate: 1_100_000,
    unlockAt: 120_000_000,
    unit: 'Offshore Account',
    plural: 'Offshore Accounts',
  },
  {
    id: 'centralBank',
    name: 'Central Bank',
    flavor: "Now that's what we call monetary policy.",
    baseCost: 5_000_000_000,
    baseRate: 15_000_000,
    unlockAt: 1_000_000_000,
    unit: 'Central Bank',
    plural: 'Central Banks',
  },
  {
    id: 'theMint',
    name: 'The Mint',
    flavor: 'Freshly pressed. Still warm.',
    baseCost: 100_000_000_000,
    baseRate: 240_000_000,
    unlockAt: 15_000_000_000,
    unit: 'The Mint',
    plural: 'Mints',
  },
  {
    id: 'fortune500',
    name: 'Fortune 500',
    flavor: 'A corner office in every portfolio.',
    baseCost: 2_500_000_000_000,
    baseRate: 4_500_000_000,
    unlockAt: 250_000_000_000,
    unit: 'Fortune 500',
    plural: 'Fortune 500s',
  },
  {
    id: 'globalReserve',
    name: 'Global Reserve',
    flavor: 'The buck stops everywhere.',
    baseCost: 75_000_000_000_000,
    baseRate: 90_000_000_000,
    unlockAt: 10_000_000_000_000,
    unit: 'Global Reserve',
    plural: 'Global Reserves',
  },
] as const;

export const GENERATOR_BY_ID: Record<GeneratorId, GeneratorDef> = Object.fromEntries(
  GENERATORS.map((generator) => [generator.id, generator]),
) as Record<GeneratorId, GeneratorDef>;

export const CLICK_UPGRADES: readonly ClickUpgradeDef[] = [
  {
    id: 'firmHandshake',
    name: 'Firm Handshake',
    flavor: 'A firm handshake opens doors. And wallets.',
    unlockAt: 0,
    baseCost: 25,
    costMultiplier: 2,
    maxLevel: 20,
  },
  {
    id: 'luckyPenny',
    name: 'Lucky Penny',
    flavor: 'It only lands heads. Suspicious.',
    unlockAt: 150,
    baseCost: 150,
    costMultiplier: 7,
    maxLevel: 5,
  },
  {
    id: 'powerSuit',
    name: 'Power Suit',
    flavor: 'Shoulders first, profits second.',
    unlockAt: 1_500,
    baseCost: 2_500,
    costMultiplier: 12,
    maxLevel: 5,
  },
  {
    id: 'doubleDown',
    name: 'Double Down',
    flavor: 'The fine print is just a suggestion.',
    unlockAt: 25_000,
    baseCost: 60_000,
    costMultiplier: 15,
    maxLevel: 3,
  },
  {
    id: 'delegation',
    name: 'Delegation',
    flavor: 'Your empire clicks back.',
    unlockAt: 250_000,
    baseCost: 1_000_000,
    costMultiplier: 15,
    maxLevel: 5,
  },
] as const;

export const CLICK_UPGRADE_BY_ID: Record<ClickUpgradeId, ClickUpgradeDef> = Object.fromEntries(
  CLICK_UPGRADES.map((upgrade) => [upgrade.id, upgrade]),
) as Record<ClickUpgradeId, ClickUpgradeDef>;

export const AUTO_UPGRADES: readonly AutoUpgradeDef[] = [
  {
    id: 'operationsTeam',
    name: 'Operations Team',
    flavor: "They brought a slide deck. It's working.",
    unlockAt: 25_000,
    baseCost: 50_000,
    costMultiplier: 8,
    maxLevel: 8,
  },
] as const;

export const AUTO_UPGRADE_BY_ID = Object.fromEntries(
  AUTO_UPGRADES.map((upgrade) => [upgrade.id, upgrade]),
) as Record<(typeof AUTO_UPGRADES)[number]['id'], AutoUpgradeDef>;

/** Auto Income tab order, interleaved by unlock threshold. */
export const AUTO_TAB_ORDER: readonly (GeneratorId | 'operationsTeam')[] = [
  'piggy',
  'lemonade',
  'cornerStore',
  'vending',
  'operationsTeam',
  'laundromat',
  'hedgeFund',
  'moneyPrinter',
  'offshore',
  'centralBank',
  'theMint',
  'fortune500',
  'globalReserve',
] as const;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'firstBuck', name: 'First Buck', requirement: 'Make your first click', icon: 'coin' },
  { id: 'pocketChange', name: 'Pocket Change', requirement: 'Earn $100 lifetime', icon: 'wallet' },
  { id: 'commaClub', name: 'Comma Club', requirement: 'Earn $1,000 lifetime', icon: 'comma' },
  { id: 'sweetMillion', name: 'Sweet Million', requirement: 'Earn $1M lifetime', icon: 'gem' },
  { id: 'billionDollarBaby', name: 'Billion Dollar Baby', requirement: 'Earn $1B lifetime', icon: 'globe' },
  { id: 'trillionaire', name: 'Trillionaire', requirement: 'Earn $1T lifetime', icon: 'infinity' },
  { id: 'thumbOfSteel', name: 'Thumb of Steel', requirement: 'Make 1,000 manual clicks', icon: 'cursor' },
  { id: 'heatingUp', name: 'Heating Up', requirement: 'Reach Hot Streak level 10 (×1.50)', icon: 'flame' },
  { id: 'fullyCooked', name: 'Fully Cooked', requirement: 'Reach Hot Streak level 20 (×2.00)', icon: 'fire' },
  { id: 'firstInvestment', name: 'First Investment', requirement: 'Buy any upgrade', icon: 'trendUp' },
  { id: 'piggyBanker', name: 'Piggy Banker', requirement: 'Own 10 Piggy Banks', icon: 'piggy' },
  { id: 'centurion', name: 'Centurion', requirement: 'Own 100 of any generator', icon: 'columns' },
  { id: 'wellDiversified', name: 'Well Diversified', requirement: 'Own at least one of every generator', icon: 'grid' },
  { id: 'chaChing', name: 'Cha-Ching!', requirement: 'Land 10 critical clicks', icon: 'spark' },
  { id: 'goldenTicket', name: 'Golden Ticket', requirement: 'Collect your first Golden Bill', icon: 'ticket' },
  { id: 'goldenGoose', name: 'Golden Goose', requirement: 'Collect 25 Golden Bills', icon: 'goose' },
  { id: 'goingPublic', name: 'Going Public', requirement: 'Complete your first IPO', icon: 'bell' },
  { id: 'serialFounder', name: 'Serial Founder', requirement: 'Complete 5 IPOs', icon: 'laurel' },
  { id: 'moneyPrinter', name: 'Money Printer Goes Brrr', requirement: 'Reach $1,000,000/sec', icon: 'printer' },
  { id: 'idleHands', name: 'Idle Hands', requirement: 'Receive away earnings for the first time', icon: 'moon' },
] as const;

export const ACHIEVEMENT_BY_ID = Object.fromEntries(
  ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]),
) as Record<(typeof ACHIEVEMENTS)[number]['id'], AchievementDef>;

export const FINISHES: readonly FinishDef[] = [
  {
    id: 'classic',
    name: 'Classic',
    unlockAt: 0,
    flavor: 'Emerald ink on warm cream, with a subtle foil.',
  },
  {
    id: 'emerald',
    name: 'Emerald Foil',
    unlockAt: 1_000_000,
    flavor: 'Deeper emerald guilloche and a bright green foil thread.',
  },
  {
    id: 'gold',
    name: 'Gold Standard',
    unlockAt: 25_000_000,
    flavor: 'A brass-gold seal and thread on warmer paper.',
  },
  {
    id: 'platinum',
    name: 'Platinum Reserve',
    unlockAt: 1_000_000_000,
    flavor: 'Blue-gray ink, an iridescent platinum strip, cool paper.',
  },
] as const;

export const FINISH_BY_ID = Object.fromEntries(
  FINISHES.map((finish) => [finish.id, finish]),
) as Record<FinishId, FinishDef>;

export const BUFFS: Record<BuffType, BuffDef> = {
  cashRush: {
    id: 'cashRush',
    name: 'Cash Rush',
    duration: 15,
    multiplier: 7,
    clickMultiplier: 7,
    autoMultiplier: 1,
    description: '×7 click core and Delegation share',
    short: 'Clicks ×7',
  },
  bullRun: {
    id: 'bullRun',
    name: 'Bull Run',
    duration: 20,
    multiplier: 2.5,
    clickMultiplier: 1,
    autoMultiplier: 2.5,
    description: '×2.5 live automatic income',
    short: 'Auto ×2.5',
  },
};

export const TAB_IDS: readonly TabId[] = ['auto', 'boost'] as const;

export const AUTO_ITEM_ORDER = AUTO_TAB_ORDER;

export function getAutoItemDef(id: GeneratorId | 'operationsTeam'): ShopItemDef {
  return id === 'operationsTeam' ? AUTO_UPGRADE_BY_ID.operationsTeam : GENERATOR_BY_ID[id];
}

export const COPY = {
  title: 'Money Clicker',
  tagline: 'In clicks we trust.',
  billMotto: 'IN CLICKS WE TRUST',
  billTitle: 'ONE CLICK NOTE',
  billBank: 'THE BANK OF MONEY CLICKER',
  billLegal: 'THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE',
  founder: 'Buck T. Founder',
} as const;
