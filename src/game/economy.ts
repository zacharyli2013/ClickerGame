import {
  AUTO_UPGRADE_BY_ID,
  BUFFS,
  CLICK_UPGRADE_BY_ID,
  CRIT_CHANCE_PER_LEVEL,
  CRIT_MULT_BASE,
  DELEGATION_SHARE,
  FINISHES,
  FINISH_BY_ID,
  GENERATOR_BY_ID,
  GENERATOR_CAP,
  IPO_BASE_SHARES,
  IPO_THRESHOLD,
  MILESTONES,
  OPERATIONS_STEP,
  SHARE_BONUS,
  STREAK_STEP_BONUS,
} from './content';
import type {
  AutoUpgradeDef,
  AutoUpgradeId,
  BulkMode,
  ClickUpgradeDef,
  ClickUpgradeId,
  FinishId,
  FinishPreference,
  GeneratorDef,
  GeneratorId,
  GameState,
  ItemCategory,
  PurchaseQuote,
  ShopItemDef,
  UpgradeId,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function milestoneMultiplier(owned: number): number {
  let multiplier = 1;
  for (const milestone of MILESTONES) {
    if (owned >= milestone.owned) multiplier = milestone.multiplier;
  }
  return multiplier;
}

export function nextMilestone(owned: number) {
  return MILESTONES.find((milestone) => owned < milestone.owned) ?? null;
}

export function previousMilestone(owned: number) {
  let previous: (typeof MILESTONES)[number] | null = null;
  for (const milestone of MILESTONES) {
    if (owned >= milestone.owned) previous = milestone;
  }
  return previous;
}

export function generatorNextCost(generator: GeneratorDef, owned: number): number {
  return Math.ceil(generator.baseCost * 1.12 ** owned);
}

export function clickUpgradeNextCost(upgrade: ClickUpgradeDef, level: number): number {
  return Math.ceil(upgrade.baseCost * upgrade.costMultiplier ** level);
}

export function autoUpgradeNextCost(upgrade: AutoUpgradeDef, level: number): number {
  return Math.ceil(upgrade.baseCost * upgrade.costMultiplier ** level);
}

export function getItemDef(category: ItemCategory, itemId: GeneratorId | UpgradeId): ShopItemDef {
  if (category === 'generator') return GENERATOR_BY_ID[itemId as GeneratorId];
  if (category === 'click') return CLICK_UPGRADE_BY_ID[itemId as ClickUpgradeId];
  return AUTO_UPGRADE_BY_ID[itemId as AutoUpgradeId];
}

export function getMaxLevel(category: ItemCategory, itemId: GeneratorId | UpgradeId): number {
  if (category === 'generator') return GENERATOR_CAP;
  return (getItemDef(category, itemId) as ClickUpgradeDef | AutoUpgradeDef).maxLevel;
}

export function getOwnedLevel(state: GameState, category: ItemCategory, itemId: string): number {
  if (category === 'generator') return state.levels.generators[itemId as GeneratorId] ?? 0;
  if (category === 'click') return state.levels.click[itemId as ClickUpgradeId] ?? 0;
  return state.levels.auto[itemId as AutoUpgradeId] ?? 0;
}

export function getNextUnitCost(
  state: GameState,
  category: ItemCategory,
  itemId: GeneratorId | UpgradeId,
): number {
  const level = getOwnedLevel(state, category, itemId);
  if (category === 'generator') {
    return generatorNextCost(GENERATOR_BY_ID[itemId as GeneratorId], level);
  }
  if (category === 'click') {
    return clickUpgradeNextCost(CLICK_UPGRADE_BY_ID[itemId as ClickUpgradeId], level);
  }
  return autoUpgradeNextCost(AUTO_UPGRADE_BY_ID[itemId as AutoUpgradeId], level);
}

/** Sum of individually rounded unit costs, starting from the current level. */
export function getBulkCost(
  state: GameState,
  category: ItemCategory,
  itemId: GeneratorId | UpgradeId,
  quantity: number,
): number {
  const level = getOwnedLevel(state, category, itemId);
  let total = 0;
  for (let offset = 0; offset < quantity; offset += 1) {
    if (category === 'generator') {
      total += generatorNextCost(GENERATOR_BY_ID[itemId as GeneratorId], level + offset);
    } else if (category === 'click') {
      total += clickUpgradeNextCost(CLICK_UPGRADE_BY_ID[itemId as ClickUpgradeId], level + offset);
    } else {
      total += autoUpgradeNextCost(AUTO_UPGRADE_BY_ID[itemId as AutoUpgradeId], level + offset);
    }
  }
  return total;
}

export function isItemUnlocked(
  state: GameState,
  category: ItemCategory,
  itemId: GeneratorId | UpgradeId,
): boolean {
  const def = getItemDef(category, itemId);
  if (state.lifetimeEarnings < def.unlockAt) return false;
  if (itemId === 'doubleDown') return state.levels.click.luckyPenny >= 1;
  return true;
}

export function getPurchaseQuote(
  state: GameState,
  category: ItemCategory,
  itemId: GeneratorId | UpgradeId,
  bulk: BulkMode,
): PurchaseQuote {
  const level = getOwnedLevel(state, category, itemId);
  const maxLevel = getMaxLevel(category, itemId);
  const remaining = Math.max(0, maxLevel - level);

  if (remaining <= 0) {
    return {
      category,
      itemId,
      bulk,
      maxed: true,
      quantity: 0,
      totalCost: 0,
      canAfford: false,
      label: 'Maxed',
      remaining: 0,
    };
  }

  if (bulk === 1) {
    const totalCost = getNextUnitCost(state, category, itemId);
    return {
      category,
      itemId,
      bulk,
      maxed: false,
      quantity: 1,
      totalCost,
      canAfford: state.cash >= totalCost,
      label: 'Buy ×1',
      remaining,
    };
  }

  if (bulk === 10) {
    const quantity = Math.min(10, remaining);
    const totalCost = getBulkCost(state, category, itemId, quantity);
    return {
      category,
      itemId,
      bulk,
      maxed: false,
      quantity,
      totalCost,
      canAfford: state.cash >= totalCost,
      label: `Buy ×${quantity}`,
      remaining,
    };
  }

  // Max: buy the largest affordable count, summing the real rounded prices.
  let quantity = 0;
  let totalCost = 0;
  for (let offset = 0; offset < remaining; offset += 1) {
    const nextUnit = getBulkCost(state, category, itemId, offset + 1) - totalCost;
    if (totalCost + nextUnit > state.cash) break;
    totalCost += nextUnit;
    quantity += 1;
  }

  if (quantity === 0) {
    return {
      category,
      itemId,
      bulk,
      maxed: false,
      quantity: 0,
      totalCost: getNextUnitCost(state, category, itemId),
      canAfford: false,
      label: 'Buy Max',
      remaining,
    };
  }

  return {
    category,
    itemId,
    bulk,
    maxed: false,
    quantity,
    totalCost,
    canAfford: true,
    label: `Buy Max ×${quantity}`,
    remaining,
  };
}

export function shareMultiplier(state: GameState): number {
  return 1 + SHARE_BONUS * state.shares;
}

export function operationsMultiplier(state: GameState): number {
  return 1 + OPERATIONS_STEP * state.levels.auto.operationsTeam;
}

export function generatorRawOutput(generator: GeneratorDef, owned: number): number {
  return generator.baseRate * owned * milestoneMultiplier(owned);
}

export function baseAutoRate(state: GameState): number {
  let total = 0;
  for (const generator of Object.values(GENERATOR_BY_ID)) {
    total += generatorRawOutput(generator, state.levels.generators[generator.id]);
  }
  return total;
}

export function buffAutoMultiplier(state: GameState): number {
  return state.buff.type === 'bullRun' ? BUFFS.bullRun.autoMultiplier : 1;
}

export function buffClickMultiplier(state: GameState): number {
  return state.buff.type === 'cashRush' ? BUFFS.cashRush.clickMultiplier : 1;
}

export function unbuffedAutoRate(state: GameState): number {
  return shareMultiplier(state) * operationsMultiplier(state) * baseAutoRate(state);
}

export function liveAutoRate(state: GameState): number {
  return unbuffedAutoRate(state) * buffAutoMultiplier(state);
}

export function effectiveStreakLevel(state: GameState): number {
  return state.hotStreak.secondsLeft > 0 ? state.hotStreak.level : 0;
}

export function clickCore(state: GameState, streakLevel = effectiveStreakLevel(state)): number {
  const handshake = 1 + state.levels.click.firmHandshake;
  const powerSuit = 2 ** state.levels.click.powerSuit;
  const streak = 1 + STREAK_STEP_BONUS * streakLevel;
  return (
    handshake *
    powerSuit *
    streak *
    shareMultiplier(state) *
    buffClickMultiplier(state)
  );
}

export function delegationShare(
  state: GameState,
  streakLevel = effectiveStreakLevel(state),
): number {
  void streakLevel;
  return (
    liveAutoRate(state) *
    DELEGATION_SHARE *
    state.levels.click.delegation *
    buffClickMultiplier(state)
  );
}

export function clickBase(state: GameState, streakLevel = effectiveStreakLevel(state)): number {
  return clickCore(state, streakLevel) + delegationShare(state, streakLevel);
}

export function critChance(state: GameState): number {
  return CRIT_CHANCE_PER_LEVEL * state.levels.click.luckyPenny;
}

export function critMultiplier(state: GameState): number {
  return CRIT_MULT_BASE * 2 ** state.levels.click.doubleDown;
}

export function critClickGain(
  state: GameState,
  streakLevel = effectiveStreakLevel(state),
): number {
  const core = clickCore(state, streakLevel);
  const base = clickBase(state, streakLevel);
  return base + core * (critMultiplier(state) - 1);
}

export function generatorLiveOutput(state: GameState, id: GeneratorId): number {
  return (
    generatorRawOutput(GENERATOR_BY_ID[id], state.levels.generators[id]) *
    shareMultiplier(state) *
    operationsMultiplier(state) *
    buffAutoMultiplier(state)
  );
}

export function generatorShareOfAuto(state: GameState, id: GeneratorId): number {
  const base = baseAutoRate(state);
  if (base <= 0) return 0;
  return generatorRawOutput(GENERATOR_BY_ID[id], state.levels.generators[id]) / base;
}

/** Live output delta for owning one more of the same generator. */
export function generatorNextUnitOutputDelta(state: GameState, id: GeneratorId): number {
  const generator = GENERATOR_BY_ID[id];
  const owned = state.levels.generators[id];
  const before = generatorRawOutput(generator, owned);
  const after = generatorRawOutput(generator, owned + 1);
  return (
    (after - before) *
    shareMultiplier(state) *
    operationsMultiplier(state) *
    buffAutoMultiplier(state)
  );
}

export function ipoSharesFor(runEarnings: number): number {
  if (!Number.isFinite(runEarnings) || runEarnings < IPO_THRESHOLD) return 0;
  return Math.floor(IPO_BASE_SHARES * Math.sqrt(runEarnings / IPO_THRESHOLD));
}

export function allCashMultiplier(shares: number): number {
  return 1 + SHARE_BONUS * Math.max(0, shares);
}

export function isFinishUnlocked(lifetimeEarnings: number, finishId: FinishId): boolean {
  const finish = FINISH_BY_ID[finishId];
  return finish !== undefined && lifetimeEarnings >= finish.unlockAt;
}

/** Finishes in unlock order, including Classic from the very first run. */
export function getUnlockedFinishes(lifetimeEarnings: number) {
  return FINISHES.filter((finish) => lifetimeEarnings >= finish.unlockAt);
}

/**
 * Resolves the finish that should be shown. Auto picks the best unlocked
 * finish; an explicitly chosen finish is honored only while it is unlocked.
 */
export function getActiveFinish(
  lifetimeEarnings: number,
  preference: FinishPreference,
): FinishId {
  if (preference !== 'auto' && isFinishUnlocked(lifetimeEarnings, preference)) {
    return preference;
  }
  let active: FinishId = 'classic';
  for (const finish of FINISHES) {
    if (lifetimeEarnings >= finish.unlockAt) active = finish.id;
  }
  return active;
}
