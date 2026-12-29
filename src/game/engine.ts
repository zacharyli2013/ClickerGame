import {
  ACHIEVEMENTS,
  AUTO_TAB_ORDER,
  AUTO_UPGRADE_BY_ID,
  BUFFS,
  CLICK_UPGRADE_BY_ID,
  FINISHES,
  GAME_VERSION,
  GENERATORS,
  GENERATOR_BY_ID,
  GENERATOR_CAP,
  GOLDEN_FIRST_MAX,
  GOLDEN_FIRST_MIN,
  GOLDEN_LATER_MAX,
  GOLDEN_LATER_MIN,
  GOLDEN_MIN_LIFETIME,
  GOLDEN_VISIBLE_SECONDS,
  IPO_DISCOVERY_THRESHOLD,
  IPO_THRESHOLD,
  MILESTONES,
  STREAK_MAX_LEVEL,
  STREAK_WINDOW,
  AWAY_REPORT_MIN_SECONDS,
  AWAY_CAP_SECONDS,
  AWAY_RATE_FACTOR,
} from './content';
import {
  allCashMultiplier,
  clamp,
  clickBase,
  clickCore,
  critChance,
  critMultiplier,
  effectiveStreakLevel,
  getMaxLevel,
  getNextUnitCost,
  getOwnedLevel,
  getPurchaseQuote,
  ipoSharesFor,
  isItemUnlocked,
  liveAutoRate,
  unbuffedAutoRate,
} from './economy';
import type {
  AchievementId,
  AwayReport,
  BuffType,
  BulkMode,
  ClickResult,
  GameEvent,
  GameEventResult,
  GameState,
  GeneratorId,
  IpoPreview,
  IpoResult,
  ItemCategory,
  NextUpSuggestion,
  PurchaseQuote,
  SettleAwayResult,
  TabId,
  UpgradeId,
} from './types';
import {
  ACHIEVEMENT_IDS,
  AUTO_UPGRADE_IDS,
  CLICK_UPGRADE_IDS,
  GENERATOR_IDS,
} from './types';

interface UnlockRef {
  category: ItemCategory;
  itemId: GeneratorId | UpgradeId;
  tab: TabId;
  name: string;
}

function buildUnlockOrder(): UnlockRef[] {
  const order: UnlockRef[] = [];
  for (const id of AUTO_TAB_ORDER) {
    if (id === 'operationsTeam') {
      order.push({
        category: 'auto',
        itemId: id,
        tab: 'auto',
        name: AUTO_UPGRADE_BY_ID[id].name,
      });
    } else {
      order.push({
        category: 'generator',
        itemId: id,
        tab: 'auto',
        name: GENERATOR_BY_ID[id].name,
      });
    }
  }
  for (const id of CLICK_UPGRADE_IDS) {
    order.push({
      category: 'click',
      itemId: id,
      tab: 'boost',
      name: CLICK_UPGRADE_BY_ID[id].name,
    });
  }
  return order;
}

export const UNLOCK_ORDER: readonly UnlockRef[] = buildUnlockOrder();

export function randomBetween(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

export function pickGoldenPosition(rng: () => number): { x: number; y: number } {
  const top = rng() < 0.5;
  // The bottom-centre of the stage belongs to the Hot Streak meter, so bottom
  // lane positions use the side pockets only. Top-centre sits above the bill.
  const lanes = top ? [0.17, 0.5, 0.83] : [0.17, 0.83];
  const lane = lanes[Math.min(lanes.length - 1, Math.floor(rng() * lanes.length))] ?? 0.5;
  return {
    x: clamp(lane + (rng() - 0.5) * 0.06, 0.08, 0.92),
    y: top ? randomBetween(rng, 0.09, 0.16) : randomBetween(rng, 0.84, 0.91),
  };
}

export function generateSerial(rng: () => number = Math.random): string {
  const digits = Math.floor(rng() * 900_000) + 100_000;
  return `MC-${digits}`;
}

export function createInitialState(
  now: number = Date.now(),
  rng: () => number = Math.random,
): GameState {
  return {
    version: GAME_VERSION,
    savedAt: now,
    cash: 0,
    runEarnings: 0,
    lifetimeEarnings: 0,
    shares: 0,
    ipos: 0,
    clicks: 0,
    playSeconds: 0,
    levels: {
      generators: Object.fromEntries(GENERATOR_IDS.map((id) => [id, 0])) as GameState['levels']['generators'],
      click: Object.fromEntries(CLICK_UPGRADE_IDS.map((id) => [id, 0])) as GameState['levels']['click'],
      auto: Object.fromEntries(AUTO_UPGRADE_IDS.map((id) => [id, 0])) as GameState['levels']['auto'],
    },
    hotStreak: { level: 0, secondsLeft: 0 },
    buff: { type: null, secondsLeft: 0 },
    goldenBill: {
      phase: 'hidden',
      spawnIn: randomBetween(rng, GOLDEN_FIRST_MIN, GOLDEN_FIRST_MAX),
      x: 0.5,
      y: 0.14,
      secondsLeft: 0,
    },
    achievements: {},
    stats: {
      crits: 0,
      bestStreak: 0,
      goldenBills: 0,
      bestRate: 0,
      largestClick: 0,
      awayEarnings: 0,
    },
    billStyle: 'auto',
    serial: generateSerial(rng),
    settings: {
      muted: false,
      sfx: 0.7,
      music: 0.2,
      motion: 'auto',
      bulk: 1,
    },
  };
}

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    levels: {
      generators: { ...state.levels.generators },
      click: { ...state.levels.click },
      auto: { ...state.levels.auto },
    },
    hotStreak: { ...state.hotStreak },
    buff: { ...state.buff },
    goldenBill: { ...state.goldenBill },
    achievements: { ...state.achievements },
    stats: { ...state.stats },
    settings: { ...state.settings },
  };
}

const ACHIEVEMENT_CHECKS: Record<AchievementId, (state: GameState) => boolean> = {
  firstBuck: (state) => state.clicks >= 1,
  pocketChange: (state) => state.lifetimeEarnings >= 100,
  commaClub: (state) => state.lifetimeEarnings >= 1_000,
  sweetMillion: (state) => state.lifetimeEarnings >= 1_000_000,
  billionDollarBaby: (state) => state.lifetimeEarnings >= 1_000_000_000,
  trillionaire: (state) => state.lifetimeEarnings >= 1_000_000_000_000,
  thumbOfSteel: (state) => state.clicks >= 1_000,
  heatingUp: (state) => state.stats.bestStreak >= 10,
  fullyCooked: (state) => state.stats.bestStreak >= 20,
  firstInvestment: (state) => {
    const clickLevels = Object.values(state.levels.click).some((level) => level > 0);
    return clickLevels || state.levels.auto.operationsTeam > 0;
  },
  piggyBanker: (state) => state.levels.generators.piggy >= 10,
  centurion: (state) => GENERATOR_IDS.some((id) => state.levels.generators[id] >= GENERATOR_CAP),
  wellDiversified: (state) => GENERATOR_IDS.every((id) => state.levels.generators[id] >= 1),
  chaChing: (state) => state.stats.crits >= 10,
  goldenTicket: (state) => state.stats.goldenBills >= 1,
  goldenGoose: (state) => state.stats.goldenBills >= 25,
  goingPublic: (state) => state.ipos >= 1,
  serialFounder: (state) => state.ipos >= 5,
  moneyPrinter: (state) => state.stats.bestRate >= 1_000_000,
  idleHands: (state) => state.stats.awayEarnings > 0,
};

const TIMER_EPSILON = 1e-9;

/**
 * Adds unlock, finish, and achievement events for a state that has already
 * been advanced from `before`. Also stamps newly unlocked achievements.
 */
export function applyProgressEvents(
  before: GameState,
  after: GameState,
  now: number = Date.now(),
): GameEvent[] {
  const events: GameEvent[] = [];

  for (const item of UNLOCK_ORDER) {
    const wasUnlocked = isItemUnlocked(before, item.category, item.itemId);
    const isUnlocked = isItemUnlocked(after, item.category, item.itemId);
    if (!wasUnlocked && isUnlocked) {
      events.push({
        type: 'unlock',
        category: item.category,
        itemId: item.itemId,
        name: item.name,
        tab: item.tab,
      });
    }
  }

  for (const finish of FINISHES) {
    if (finish.unlockAt > 0 && before.lifetimeEarnings < finish.unlockAt && after.lifetimeEarnings >= finish.unlockAt) {
      events.push({ type: 'finishUnlock', finishId: finish.id, name: finish.name });
    }
  }

  for (const id of ACHIEVEMENT_IDS) {
    if (after.achievements[id] === undefined && ACHIEVEMENT_CHECKS[id](after)) {
      after.achievements[id] = now;
      events.push({
        type: 'achievement',
        achievementId: id,
        name: ACHIEVEMENTS.find((achievement) => achievement.id === id)?.name ?? id,
      });
    }
  }

  return events;
}

export function goldenEligible(state: GameState): boolean {
  return state.lifetimeEarnings >= GOLDEN_MIN_LIFETIME && liveAutoRate(state) > 0;
}

export interface PurchaseResult extends GameEventResult {
  quote: PurchaseQuote;
  purchased: boolean;
}

/**
 * Registers one manual activation. The payout uses the Hot Streak level that
 * was live before this click, then advances the streak by one for the next
 * click. This is what makes a fresh game's first click exactly +$1.00.
 */
export function registerClick(
  state: GameState,
  now: number = Date.now(),
  rng: () => number = Math.random,
): ClickResult {
  const before = state;
  const after = cloneState(state);
  const streakUsed = effectiveStreakLevel(state);
  const core = clickCore(state, streakUsed);
  const base = clickBase(state, streakUsed);
  const chance = critChance(state);
  const crit = chance > 0 && rng() < chance;
  const multiplier = critMultiplier(state);
  const gain = crit ? base + core * (multiplier - 1) : base;

  after.cash += gain;
  after.runEarnings += gain;
  after.lifetimeEarnings += gain;
  after.clicks += 1;
  if (crit) {
    after.stats.crits += 1;
  }
  after.stats.largestClick = Math.max(after.stats.largestClick, gain);

  const streakAfter = Math.min(STREAK_MAX_LEVEL, streakUsed + 1);
  after.hotStreak = { level: streakAfter, secondsLeft: STREAK_WINDOW };
  after.stats.bestStreak = Math.max(after.stats.bestStreak, streakAfter);

  const events = applyProgressEvents(before, after, now);
  return {
    state: after,
    events,
    info: {
      gain,
      crit,
      critMultiplier: multiplier,
      streakUsed,
      streakAfter,
      baseBeforeCrit: base,
    },
  };
}

export function purchaseItem(
  state: GameState,
  category: ItemCategory,
  itemId: GeneratorId | UpgradeId,
  bulk: BulkMode,
  now: number = Date.now(),
): PurchaseResult {
  const before = state;
  const quote = getPurchaseQuote(state, category, itemId, bulk);
  const unlocked = isItemUnlocked(state, category, itemId);
  if (!unlocked || quote.maxed || !quote.canAfford || quote.quantity <= 0) {
    return { state, events: [], quote, purchased: false };
  }

  const after = cloneState(state);
  const previousLevel = getOwnedLevel(state, category, itemId);
  const nextLevel = previousLevel + quote.quantity;
  after.cash = Math.max(0, after.cash - quote.totalCost);

  if (category === 'generator') {
    after.levels.generators[itemId as GeneratorId] = nextLevel;
  } else if (category === 'click') {
    after.levels.click[itemId as keyof GameState['levels']['click']] = nextLevel;
  } else {
    after.levels.auto[itemId as keyof GameState['levels']['auto']] = nextLevel;
  }

  const events: GameEvent[] = [];
  if (category === 'generator') {
    const def = GENERATOR_BY_ID[itemId as GeneratorId];
    for (const milestone of MILESTONES) {
      if (milestone.owned > previousLevel && milestone.owned <= nextLevel) {
        events.push({
          type: 'milestone',
          generatorId: def.id,
          name: def.name,
          threshold: milestone.owned,
          multiplier: milestone.multiplier,
        });
      }
    }
  }

  events.push(...applyProgressEvents(before, after, now));
  return { state: after, events, quote, purchased: true };
}

export interface SimulationOptions {
  now?: number;
  rng?: () => number;
}

/**
 * Advances live simulation by dt seconds. Call with the fixed 50ms step while
 * the tab is visible and no modal is open.
 */
export function stepSimulation(
  state: GameState,
  dt: number,
  options: SimulationOptions = {},
): GameEventResult {
  if (!Number.isFinite(dt) || dt <= 0) return { state, events: [] };
  const now = options.now ?? Date.now();
  const rng = options.rng ?? Math.random;
  const before = state;
  const after = cloneState(state);
  const events: GameEvent[] = [];

  const eligibleBefore = goldenEligible(state);
  const liveRateAtStart = liveAutoRate(state);
  const income = liveRateAtStart * dt;
  after.cash += income;
  after.runEarnings += income;
  after.lifetimeEarnings += income;
  after.playSeconds += dt;
  after.stats.bestRate = Math.max(after.stats.bestRate, liveRateAtStart);

  // Hot Streak timer. Its level is the bonus that will apply to the next click.
  if (after.hotStreak.level > 0) {
    after.hotStreak.secondsLeft -= dt;
    if (after.hotStreak.secondsLeft <= TIMER_EPSILON) {
      after.hotStreak.level = 0;
      after.hotStreak.secondsLeft = 0;
      events.push({ type: 'streakEnd' });
    }
  } else {
    after.hotStreak.secondsLeft = 0;
  }

  // Active buffs tick only during live simulation.
  if (after.buff.type !== null) {
    after.buff.secondsLeft -= dt;
    if (after.buff.secondsLeft <= TIMER_EPSILON) {
      const endedType = after.buff.type;
      after.buff = { type: null, secondsLeft: 0 };
      events.push({ type: 'buffEnd', buffType: endedType });
    }
  }

  // Golden Bills: a draining 10-second appearance, then a cooldown.
  const eligibleAfter = goldenEligible(after);
  if (after.goldenBill.phase === 'visible') {
    after.goldenBill.secondsLeft -= dt;
    if (after.goldenBill.secondsLeft <= TIMER_EPSILON) {
      after.goldenBill.phase = 'hidden';
      after.goldenBill.secondsLeft = 0;
      after.goldenBill.spawnIn = randomBetween(rng, GOLDEN_LATER_MIN, GOLDEN_LATER_MAX);
      events.push({ type: 'goldenExpire' });
    }
  } else {
    // Eligibility beginning now starts a fresh 15–25 second first-spawn clock.
    if (eligibleAfter && !eligibleBefore) {
      after.goldenBill.spawnIn = randomBetween(rng, GOLDEN_FIRST_MIN, GOLDEN_FIRST_MAX);
    }
    // A new bill is never counted down while a buff is active.
    if (eligibleAfter && after.buff.type === null) {
      if (!eligibleBefore) {
        // Give the first bill its full 15–25 seconds instead of shaving a tick.
      } else {
        after.goldenBill.spawnIn -= dt;
      }
      if (after.goldenBill.spawnIn <= TIMER_EPSILON) {
        const position = pickGoldenPosition(rng);
        after.goldenBill = {
          phase: 'visible',
          spawnIn: 0,
          x: position.x,
          y: position.y,
          secondsLeft: GOLDEN_VISIBLE_SECONDS,
        };
        events.push({ type: 'goldenAppear' });
      }
    }
  }

  events.push(...applyProgressEvents(before, after, now));
  return { state: after, events };
}

export interface CollectGoldenResult extends GameEventResult {
  collected: boolean;
  buffType: BuffType | null;
}

export function collectGolden(
  state: GameState,
  now: number = Date.now(),
  rng: () => number = Math.random,
): CollectGoldenResult {
  if (state.goldenBill.phase !== 'visible') {
    return { state, events: [], collected: false, buffType: null };
  }
  const before = state;
  const after = cloneState(state);
  const buffType: BuffType = rng() < 0.5 ? 'cashRush' : 'bullRun';
  after.goldenBill = {
    ...after.goldenBill,
    phase: 'hidden',
    spawnIn: randomBetween(rng, GOLDEN_LATER_MIN, GOLDEN_LATER_MAX),
    secondsLeft: 0,
  };
  after.buff = { type: buffType, secondsLeft: BUFFS[buffType].duration };
  after.stats.goldenBills += 1;

  const events: GameEvent[] = [{ type: 'buffStart', buffType }];
  events.push(...applyProgressEvents(before, after, now));
  return { state: after, events, collected: true, buffType };
}

export function previewIpo(state: GameState): IpoPreview {
  const eligible = state.runEarnings >= IPO_THRESHOLD;
  const sharesGained = eligible ? ipoSharesFor(state.runEarnings) : 0;
  return {
    eligible,
    runEarnings: state.runEarnings,
    threshold: IPO_THRESHOLD,
    progress: clamp(state.runEarnings / IPO_THRESHOLD, 0, 1),
    sharesGained,
    currentShares: state.shares,
    newShares: state.shares + sharesGained,
    currentMultiplier: allCashMultiplier(state.shares),
    newMultiplier: allCashMultiplier(state.shares + sharesGained),
  };
}

/**
 * Resets the current run, issues shares, and preserves lifetime progress,
 * settings, achievements, stats, serial, and finish unlocks.
 */
export function goPublic(
  state: GameState,
  now: number = Date.now(),
  rng: () => number = Math.random,
): IpoResult {
  const preview = previewIpo(state);
  if (!preview.eligible || preview.sharesGained <= 0) {
    return { state, events: [], preview };
  }

  const before = state;
  const after = cloneState(state);
  after.cash = 0;
  after.runEarnings = 0;
  after.shares += preview.sharesGained;
  after.ipos += 1;
  after.levels = {
    generators: Object.fromEntries(GENERATOR_IDS.map((id) => [id, 0])) as GameState['levels']['generators'],
    click: Object.fromEntries(CLICK_UPGRADE_IDS.map((id) => [id, 0])) as GameState['levels']['click'],
    auto: Object.fromEntries(AUTO_UPGRADE_IDS.map((id) => [id, 0])) as GameState['levels']['auto'],
  };
  after.hotStreak = { level: 0, secondsLeft: 0 };
  after.buff = { type: null, secondsLeft: 0 };
  after.goldenBill = {
    phase: 'hidden',
    spawnIn: randomBetween(rng, GOLDEN_FIRST_MIN, GOLDEN_FIRST_MAX),
    x: 0.5,
    y: 0.14,
    secondsLeft: 0,
  };
  after.savedAt = now;

  const events: GameEvent[] = [
    { type: 'ipoComplete', sharesGained: preview.sharesGained, ipos: after.ipos },
  ];
  events.push(...applyProgressEvents(before, after, now));
  return { state: after, events, preview };
}

/**
 * Credits income earned while away. Only savedAt is wall-clock based; buffs
 * and timers are left exactly as they were saved.
 */
export function settleAway(
  state: GameState,
  now: number = Date.now(),
  _rng: () => number = Math.random,
): SettleAwayResult {
  const elapsedSeconds = (now - state.savedAt) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
    return { state, events: [], report: null, changed: false };
  }

  const before = state;
  const after = cloneState(state);
  after.savedAt = now;
  const creditedSeconds = Math.min(elapsedSeconds, AWAY_CAP_SECONDS);
  const rate = unbuffedAutoRate(state);
  const gain = rate * AWAY_RATE_FACTOR * creditedSeconds;

  if (gain <= 0) {
    return { state: after, events: [], report: null, changed: false };
  }

  after.cash += gain;
  after.runEarnings += gain;
  after.lifetimeEarnings += gain;
  after.stats.awayEarnings += gain;

  const events = applyProgressEvents(before, after, now);
  const report: AwayReport = {
    awaySeconds: elapsedSeconds,
    creditedSeconds,
    capped: elapsedSeconds > AWAY_CAP_SECONDS,
    rate,
    gain,
    showModal: elapsedSeconds >= AWAY_REPORT_MIN_SECONDS,
  };
  return { state: after, events, report, changed: true };
}

export function getNextUp(state: GameState): NextUpSuggestion {
  if (state.clicks === 0) {
    return {
      kind: 'firstClick',
      headline: 'Click the bill to earn your first dollar.',
      progress: null,
      current: null,
      target: null,
      action: null,
      targetTab: null,
      targetId: null,
      progressLabel: null,
    };
  }

  const ipo = previewIpo(state);
  if (ipo.eligible) {
    return {
      kind: 'ipoReady',
      headline: "You're ready to go public.",
      progress: 1,
      current: state.runEarnings,
      target: IPO_THRESHOLD,
      action: 'ipo',
      targetTab: null,
      targetId: null,
      progressLabel: 'IPO ready',
    };
  }

  // First copy of any unlocked generator not yet owned this run.
  const firstMissing = GENERATORS.find(
    (generator) =>
      isItemUnlocked(state, 'generator', generator.id) &&
      state.levels.generators[generator.id] === 0,
  );
  if (firstMissing) {
    const cost = getNextUnitCost(state, 'generator', firstMissing.id);
    const affordable = state.cash >= cost;
    return {
      kind: affordable ? 'buy' : 'save',
      headline: `${affordable ? 'Buy' : 'Save for'} a ${firstMissing.name}`,
      progress: clamp(state.cash / cost, 0, 1),
      current: Math.min(state.cash, cost),
      target: cost,
      action: 'show',
      targetTab: 'auto',
      targetId: firstMissing.id,
      progressLabel: null,
    };
  }

  // Otherwise the cheapest next purchase among every unlocked, non-maxed item.
  let best: { ref: UnlockRef; cost: number } | null = null;
  for (const ref of UNLOCK_ORDER) {
    if (!isItemUnlocked(state, ref.category, ref.itemId)) continue;
    const level = getOwnedLevel(state, ref.category, ref.itemId);
    if (level >= getMaxLevel(ref.category, ref.itemId)) continue;
    const cost = getNextUnitCost(state, ref.category, ref.itemId);
    if (!best || cost < best.cost) best = { ref, cost };
  }

  if (best) {
    const affordable = state.cash >= best.cost;
    return {
      kind: affordable ? 'buy' : 'save',
      headline: `${affordable ? 'Buy' : 'Save for'} ${best.ref.name}`,
      progress: clamp(state.cash / best.cost, 0, 1),
      current: Math.min(state.cash, best.cost),
      target: best.cost,
      action: 'show',
      targetTab: best.ref.tab,
      targetId: best.ref.itemId,
      progressLabel: null,
    };
  }

  return {
    kind: 'ipoProgress',
    headline: 'Your empire is maxed. Build toward your next IPO.',
    progress: ipo.progress,
    current: Math.min(state.runEarnings, IPO_THRESHOLD),
    target: IPO_THRESHOLD,
    action: null,
    targetTab: null,
    targetId: null,
    progressLabel: null,
  };
}

export function shouldShowIpoFooter(state: GameState): boolean {
  return state.lifetimeEarnings >= IPO_DISCOVERY_THRESHOLD || state.ipos > 0;
}

export function effectiveCoinMultiplierFromLevels(levels: {
  firmHandshake: number;
  powerSuit: number;
}): number {
  return (1 + levels.firmHandshake) * 2 ** levels.powerSuit;
}

/** Progress for a Double Down teaser: lifetime threshold and Lucky Penny level. */
export function doubleDownRequirements(state: GameState): {
  lifetimeMet: boolean;
  luckyNeeded: boolean;
  lifetimeProgress: number;
} {
  const def = CLICK_UPGRADE_BY_ID.doubleDown;
  return {
    lifetimeMet: state.lifetimeEarnings >= def.unlockAt,
    luckyNeeded: state.levels.click.luckyPenny < 1,
    lifetimeProgress: clamp(state.lifetimeEarnings / def.unlockAt, 0, 1),
  };
}
