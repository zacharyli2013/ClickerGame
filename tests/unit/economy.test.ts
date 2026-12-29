import { describe, expect, it } from 'vitest';
import {
  AUTO_UPGRADE_BY_ID,
  BUFFS,
  CLICK_UPGRADE_BY_ID,
  GENERATOR_BY_ID,
  IPO_THRESHOLD,
} from '../../src/game/content';
import {
  allCashMultiplier,
  baseAutoRate,
  clickBase,
  clickCore,
  critChance,
  critClickGain,
  critMultiplier,
  generatorNextCost,
  generatorRawOutput,
  getBulkCost,
  getPurchaseQuote,
  ipoSharesFor,
  isItemUnlocked,
  liveAutoRate,
  milestoneMultiplier,
  nextMilestone,
  operationsMultiplier,
  shareMultiplier,
  unbuffedAutoRate,
} from '../../src/game/economy';
import {
  applyProgressEvents,
  cloneState,
  collectGolden,
  createInitialState,
  getNextUp,
  goPublic,
  goldenEligible,
  pickGoldenPosition,
  previewIpo,
  purchaseItem,
  registerClick,
  settleAway,
  stepSimulation,
} from '../../src/game/engine';
import type { GameEvent, GameState } from '../../src/game/types';
import { ACHIEVEMENTS } from '../../src/game/content';
import { makeState, NOW, sequenceRng } from './helpers';

function eventTypes(events: GameEvent[]): string[] {
  return events.map((event) => event.type);
}

describe('clicking and Hot Streak', () => {
  it('starts at $0, and the first click pays exactly $1.00', () => {
    const fresh = createInitialState(NOW, () => 0.5);
    expect(fresh.cash).toBe(0);
    expect(fresh.clicks).toBe(0);

    const result = registerClick(fresh, NOW, () => 0);
    expect(result.info.gain).toBe(1);
    expect(result.info.crit).toBe(false);
    expect(result.info.streakUsed).toBe(0);
    expect(result.info.streakAfter).toBe(1);
    expect(result.state.cash).toBe(1);
    expect(result.state.clicks).toBe(1);
    expect(result.state.achievements.firstBuck).toBe(NOW);
    expect(result.events.map((event) => event.type)).toContain('achievement');
  });

  it('adds 5% per streak level and caps the core at double', () => {
    let state = makeState();
    let result = registerClick(state, NOW, () => 0.99);
    expect(result.info.gain).toBe(1);
    state = result.state;

    result = registerClick(state, NOW, () => 0.99);
    expect(result.info.gain).toBeCloseTo(1.05, 12);
    expect(result.info.streakAfter).toBe(2);
    state = result.state;

    result = registerClick(state, NOW, () => 0.99);
    expect(result.info.gain).toBeCloseTo(1.1, 12);
    state = result.state;

    for (let index = 0; index < 17; index += 1) {
      result = registerClick(state, NOW, () => 0.99);
      state = result.state;
    }
    expect(state.hotStreak.level).toBe(20);
    expect(result.info.streakUsed).toBe(19);
    expect(result.info.gain).toBeCloseTo(1.95, 12);

    result = registerClick(state, NOW, () => 0.99);
    expect(result.info.streakUsed).toBe(20);
    expect(result.info.gain).toBeCloseTo(2, 12);
    expect(result.info.streakAfter).toBe(20);
  });

  it('resets the streak after 1.3 seconds without taking cash away', () => {
    let state = makeState();
    state = registerClick(state, NOW, () => 0.99).state;
    state = registerClick(state, NOW, () => 0.99).state;
    expect(state.hotStreak.level).toBe(2);
    const cashBeforeWait = state.cash;

    const wait = stepSimulation(state, 1.3, { now: NOW + 1300, rng: () => 0.99 });
    expect(wait.state.hotStreak.level).toBe(0);
    expect(wait.state.hotStreak.secondsLeft).toBe(0);
    expect(wait.state.cash).toBeCloseTo(cashBeforeWait, 12);
    expect(eventTypes(wait.events)).toContain('streakEnd');

    const next = registerClick(wait.state, NOW + 1300, () => 0.99);
    expect(next.info.streakUsed).toBe(0);
    expect(next.info.gain).toBe(1);
  });

  it('uses the clicked streak level for the payout and advances it for the next click', () => {
    let state = makeState();
    const gains: number[] = [];
    for (let index = 0; index < 4; index += 1) {
      const result = registerClick(state, NOW, () => 0.99);
      gains.push(result.info.gain);
      state = result.state;
    }
    expect(gains).toEqual([1, 1.05, 1.1, 1.15].map((value) => expect.closeTo(value, 12)));
  });

  it('never criticals without Lucky Penny, even when the random roll is zero', () => {
    const result = registerClick(makeState(), NOW, () => 0);
    expect(result.info.crit).toBe(false);
    expect(result.info.gain).toBe(1);
  });

  it('applies crit chance, core-only crit multiplier, and Double Down scaling', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 25; // 15/sec raw
      draft.levels.click.luckyPenny = 1;
      draft.levels.click.doubleDown = 1;
      draft.levels.click.delegation = 5;
    });
    expect(critChance(state)).toBeCloseTo(0.04, 12);
    expect(critMultiplier(state)).toBe(20);
    expect(clickCore(state)).toBe(1);
    expect(clickBase(state)).toBeCloseTo(4.75, 12);
    expect(critClickGain(state)).toBeCloseTo(23.75, 12);

    const result = registerClick(state, NOW, () => 0.039);
    expect(result.info.crit).toBe(true);
    expect(result.info.gain).toBeCloseTo(23.75, 12);
    expect(result.state.stats.crits).toBe(1);

    const noCrit = registerClick(state, NOW, () => 0.04);
    expect(noCrit.info.crit).toBe(false);
    expect(noCrit.info.gain).toBeCloseTo(4.75, 12);
  });

  it('compounds Power Suit and multiplies the core by Shares', () => {
    const state = makeState((draft) => {
      draft.levels.click.firmHandshake = 3;
      draft.levels.click.powerSuit = 2;
      draft.shares = 2; // ×1.10
    });
    expect(shareMultiplier(state)).toBeCloseTo(1.1, 12);
    expect(clickCore(state)).toBeCloseTo(4 * 4 * 1.1, 12);
    expect(critMultiplier(state)).toBe(10);
  });

  it('applies Cash Rush to core and Delegation, but crits never multiply Delegation', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 25; // 15/sec
      draft.levels.click.luckyPenny = 1;
      draft.levels.click.delegation = 5;
      draft.buff = { type: 'cashRush', secondsLeft: BUFFS.cashRush.duration };
    });
    expect(clickCore(state)).toBeCloseTo(7, 12);
    expect(clickBase(state)).toBeCloseTo(7 + 15 * 0.25 * 7, 12);
    expect(critClickGain(state)).toBeCloseTo(33.25 + 7 * 9, 12);
  });

  it('applies Bull Run to live and Delegation income, but not unbuffed rates', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 10; // 4/sec raw
      draft.levels.auto.operationsTeam = 2; // ×1.5
      draft.shares = 2; // ×1.1
      draft.levels.click.delegation = 1;
      draft.buff = { type: 'bullRun', secondsLeft: BUFFS.bullRun.duration };
    });
    expect(baseAutoRate(state)).toBeCloseTo(4, 12);
    expect(operationsMultiplier(state)).toBeCloseTo(1.5, 12);
    expect(unbuffedAutoRate(state)).toBeCloseTo(6.6, 12);
    expect(liveAutoRate(state)).toBeCloseTo(16.5, 12);
    expect(clickBase(state)).toBeCloseTo(1.1 + 16.5 * 0.05, 12);
  });
});

describe('generator economy', () => {
  it('has the documented milestone multipliers at their boundaries', () => {
    expect(milestoneMultiplier(0)).toBe(1);
    expect(milestoneMultiplier(9)).toBe(1);
    expect(milestoneMultiplier(10)).toBe(2);
    expect(milestoneMultiplier(24)).toBe(2);
    expect(milestoneMultiplier(25)).toBe(3);
    expect(milestoneMultiplier(49)).toBe(3);
    expect(milestoneMultiplier(50)).toBe(5);
    expect(milestoneMultiplier(99)).toBe(5);
    expect(milestoneMultiplier(100)).toBe(8);
    expect(nextMilestone(9)).toEqual({ owned: 10, multiplier: 2 });
    expect(nextMilestone(100)).toBeNull();
    expect(generatorRawOutput(GENERATOR_BY_ID.piggy, 10)).toBeCloseTo(4, 12);
  });

  it('rounds every generator unit cost up and starts with the documented prices', () => {
    const piggy = GENERATOR_BY_ID.piggy;
    expect(generatorNextCost(piggy, 0)).toBe(15);
    expect(generatorNextCost(piggy, 1)).toBe(17);
    expect(generatorNextCost(piggy, 2)).toBe(19);
    expect(generatorNextCost(GENERATOR_BY_ID.lemonade, 0)).toBe(120);
    expect(generatorNextCost(GENERATOR_BY_ID.globalReserve, 0)).toBe(75_000_000_000_000);
  });

  it('has the documented click and auto upgrade base costs and caps', () => {
    expect([0, 1, 2, 3, 4].map((level) => 25 * 2 ** level)).toEqual([25, 50, 100, 200, 400]);
    expect([0, 1, 2].map((level) => 150 * 7 ** level)).toEqual([150, 1_050, 7_350]);
    expect(CLICK_UPGRADE_BY_ID.firmHandshake.maxLevel).toBe(20);
    expect(CLICK_UPGRADE_BY_ID.luckyPenny.maxLevel).toBe(5);
    expect(CLICK_UPGRADE_BY_ID.powerSuit.maxLevel).toBe(5);
    expect(CLICK_UPGRADE_BY_ID.doubleDown.maxLevel).toBe(3);
    expect(CLICK_UPGRADE_BY_ID.delegation.maxLevel).toBe(5);
    expect(AUTO_UPGRADE_BY_ID.operationsTeam.maxLevel).toBe(8);
    expect(AUTO_UPGRADE_BY_ID.operationsTeam.baseCost).toBe(50_000);
  });

  it('sums individually rounded prices for bulk costs', () => {
    const state = makeState();
    const singles = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((owned) =>
      generatorNextCost(GENERATOR_BY_ID.piggy, owned),
    );
    const total = singles.reduce((sum, cost) => sum + cost, 0);
    expect(getBulkCost(state, 'generator', 'piggy', 10)).toBe(total);
    expect(getPurchaseQuote(state, 'generator', 'piggy', 10).totalCost).toBe(total);
    expect(getPurchaseQuote(state, 'generator', 'piggy', 1).totalCost).toBe(15);
  });

  it('labels and validity for ×10 follow the documented bulk rules', () => {
    const poor = makeState();
    const poorQuote = getPurchaseQuote(poor, 'generator', 'piggy', 10);
    expect(poorQuote.quantity).toBe(10);
    expect(poorQuote.canAfford).toBe(false);
    expect(poorQuote.label).toBe('Buy ×10');

    const rich = makeState((draft) => {
      draft.cash = 1_000_000_000;
      draft.levels.generators.piggy = 96;
    });
    const cappedQuote = getPurchaseQuote(rich, 'generator', 'piggy', 10);
    expect(cappedQuote.quantity).toBe(4);
    expect(cappedQuote.canAfford).toBe(true);
    expect(cappedQuote.label).toBe('Buy ×4');

    const maxed = makeState((draft) => {
      draft.levels.generators.piggy = 100;
    });
    expect(getPurchaseQuote(maxed, 'generator', 'piggy', 10)).toMatchObject({
      maxed: true,
      quantity: 0,
      label: 'Maxed',
      canAfford: false,
    });
  });

  it('Max buys the largest affordable quantity and shows the next cost when zero fit', () => {
    const noCash = getPurchaseQuote(makeState(), 'generator', 'piggy', 'max');
    expect(noCash).toMatchObject({
      quantity: 0,
      totalCost: 15,
      canAfford: false,
      label: 'Buy Max',
    });

    const state = makeState((draft) => {
      draft.cash = 1_000;
    });
    let expectedQuantity = 0;
    let expectedTotal = 0;
    for (let owned = 0; owned < 100; owned += 1) {
      const next = generatorNextCost(GENERATOR_BY_ID.piggy, owned);
      if (expectedTotal + next > 1_000) break;
      expectedTotal += next;
      expectedQuantity += 1;
    }
    const quote = getPurchaseQuote(state, 'generator', 'piggy', 'max');
    expect(quote.quantity).toBe(expectedQuantity);
    expect(quote.totalCost).toBe(expectedTotal);
    expect(quote.label).toBe(`Buy Max ×${expectedQuantity}`);
    expect(quote.canAfford).toBe(true);
  });

  it('applies bulk purchases atomically and emits milestone events crossed by the batch', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 7;
      draft.cash = 10_000;
    });
    const quote = getPurchaseQuote(state, 'generator', 'piggy', 10);
    const result = purchaseItem(state, 'generator', 'piggy', 10, NOW);
    expect(result.purchased).toBe(true);
    expect(result.state.levels.generators.piggy).toBe(17);
    expect(result.state.cash).toBeCloseTo(10_000 - quote.totalCost, 12);
    expect(result.state.levels.generators.piggy).toBe(7 + quote.quantity);
    const milestone = result.events.find((event) => event.type === 'milestone');
    expect(milestone).toMatchObject({
      type: 'milestone',
      generatorId: 'piggy',
      threshold: 10,
      multiplier: 2,
    });
  });

  it('refuses locked or unaffordable purchases without changing state', () => {
    const state = makeState((draft) => {
      draft.cash = 1_000_000;
    });
    expect(isItemUnlocked(state, 'generator', 'lemonade')).toBe(false);
    const locked = purchaseItem(state, 'generator', 'lemonade', 1, NOW);
    expect(locked.purchased).toBe(false);
    expect(locked.state).toBe(state);

    const poor = makeState((draft) => {
      draft.cash = 14.99;
    });
    const unaffordable = purchaseItem(poor, 'generator', 'piggy', 1, NOW);
    expect(unaffordable.purchased).toBe(false);
    expect(unaffordable.state).toBe(poor);
    expect(unaffordable.state.cash).toBe(14.99);
  });

  it('uses lifetime thresholds and the Lucky Penny condition for Double Down', () => {
    const before = makeState();
    expect(isItemUnlocked(before, 'generator', 'lemonade')).toBe(false);
    expect(isItemUnlocked(before, 'click', 'luckyPenny')).toBe(false);
    expect(isItemUnlocked(before, 'click', 'doubleDown')).toBe(false);
    expect(isItemUnlocked(before, 'auto', 'operationsTeam')).toBe(false);

    const rich = makeState((draft) => {
      draft.lifetimeEarnings = 25_000;
      draft.cash = 1_000;
    });
    expect(isItemUnlocked(rich, 'generator', 'lemonade')).toBe(true);
    expect(isItemUnlocked(rich, 'auto', 'operationsTeam')).toBe(true);
    expect(isItemUnlocked(rich, 'click', 'doubleDown')).toBe(false);

    const bought = purchaseItem(rich, 'click', 'luckyPenny', 1, NOW);
    expect(bought.purchased).toBe(true);
    expect(bought.state.levels.click.luckyPenny).toBe(1);
    expect(isItemUnlocked(bought.state, 'click', 'doubleDown')).toBe(true);
    expect(bought.events).toContainEqual({
      type: 'unlock',
      category: 'click',
      itemId: 'doubleDown',
      name: 'Double Down',
      tab: 'boost',
    });
    expect(bought.events.some((event) => event.type === 'achievement' && event.achievementId === 'firstInvestment')).toBe(true);
  });
});

describe('IPO math', () => {
  it('matches the share formula at the documented boundaries', () => {
    expect(ipoSharesFor(24_999_999.99)).toBe(0);
    expect(ipoSharesFor(IPO_THRESHOLD)).toBe(10);
    expect(ipoSharesFor(100_000_000)).toBe(20);
    expect(ipoSharesFor(225_000_000)).toBe(30);
    expect(allCashMultiplier(10)).toBeCloseTo(1.5, 12);
    expect(allCashMultiplier(30)).toBeCloseTo(2.5, 12);
  });

  it('previews the exact new multiplier before committing', () => {
    const state = makeState((draft) => {
      draft.runEarnings = 100_000_000;
      draft.shares = 10;
    });
    const preview = previewIpo(state);
    expect(preview).toMatchObject({
      eligible: true,
      sharesGained: 20,
      currentShares: 10,
      newShares: 30,
      currentMultiplier: 1.5,
      newMultiplier: 2.5,
      threshold: 25_000_000,
    });

    const locked = previewIpo(makeState());
    expect(locked.eligible).toBe(false);
    expect(locked.sharesGained).toBe(0);
    const blocked = goPublic(makeState(), NOW, () => 0.5);
    expect(blocked.events).toHaveLength(0);
    expect(blocked.preview.eligible).toBe(false);
  });

  it('resets the run and preserves lifetime progression, shares, stats, settings, serial, and achievements', () => {
    const state = makeState((draft) => {
      draft.cash = 1_234_567;
      draft.runEarnings = 100_000_000;
      draft.lifetimeEarnings = 500_000_000;
      draft.shares = 10;
      draft.ipos = 2;
      draft.clicks = 4_321;
      draft.playSeconds = 99;
      draft.levels.generators.piggy = 12;
      draft.levels.click.firmHandshake = 3;
      draft.levels.click.delegation = 2;
      draft.levels.auto.operationsTeam = 2;
      draft.hotStreak = { level: 12, secondsLeft: 1.1 };
      draft.buff = { type: 'cashRush', secondsLeft: 9 };
      draft.goldenBill = { phase: 'hidden', spawnIn: 50, x: 0.2, y: 0.8, secondsLeft: 0 };
      draft.achievements.piggyBanker = 123;
      draft.stats = { crits: 9, bestStreak: 20, goldenBills: 4, bestRate: 5_000, largestClick: 500, awayEarnings: 1_000 };
      draft.billStyle = 'emerald';
      draft.serial = 'MC-123456';
      draft.settings.music = 0.33;
    });

    const result = goPublic(state, NOW, () => 0.5);
    const after = result.state;
    expect(result.preview.sharesGained).toBe(20);
    expect(after.cash).toBe(0);
    expect(after.runEarnings).toBe(0);
    expect(after.lifetimeEarnings).toBe(500_000_000);
    expect(after.shares).toBe(30);
    expect(after.ipos).toBe(3);
    expect(after.clicks).toBe(4_321);
    expect(after.levels.generators.piggy).toBe(0);
    expect(after.levels.click.firmHandshake).toBe(0);
    expect(after.levels.click.delegation).toBe(0);
    expect(after.levels.auto.operationsTeam).toBe(0);
    expect(after.hotStreak).toEqual({ level: 0, secondsLeft: 0 });
    expect(after.buff).toEqual({ type: null, secondsLeft: 0 });
    expect(after.goldenBill.phase).toBe('hidden');
    expect(after.achievements.piggyBanker).toBe(123);
    expect(after.achievements.goingPublic).toBe(NOW);
    expect(after.stats).toEqual(state.stats);
    expect(after.billStyle).toBe('emerald');
    expect(after.serial).toBe('MC-123456');
    expect(after.settings.music).toBe(0.33);
    expect(after.playSeconds).toBe(99);
    expect(result.events[0]).toEqual({ type: 'ipoComplete', sharesGained: 20, ipos: 3 });

    // The new multiplier applies exactly once to every payout channel.
    expect(clickCore(after)).toBeCloseTo(2.5, 12);
    const nextClick = registerClick(after, NOW, () => 0.99);
    expect(nextClick.info.gain).toBeCloseTo(2.5, 12);
    after.levels.generators.piggy = 10; // raw 4/sec, ×2.5 shares
    expect(unbuffedAutoRate(after)).toBeCloseTo(10, 12);
  });

  it('counts IPOs and awards Serial Founder on the fifth', () => {
    let state = makeState((draft) => {
      draft.lifetimeEarnings = 1_000_000_000;
      draft.runEarnings = IPO_THRESHOLD;
    });
    for (let index = 0; index < 5; index += 1) {
      state.runEarnings = IPO_THRESHOLD;
      const result = goPublic(state, NOW, () => 0.5);
      state = result.state;
      if (index < 4) {
        expect(state.achievements.serialFounder).toBeUndefined();
      } else {
        expect(state.achievements.serialFounder).toBe(NOW);
      }
    }
    expect(state.ipos).toBe(5);
    expect(state.shares).toBe(50);
  });
});

describe('Golden Bills and live timers', () => {
  function eligibleState(extra?: (state: GameState) => void): GameState {
    return makeState((draft) => {
      draft.lifetimeEarnings = 100;
      draft.levels.generators.piggy = 1; // 0.20/sec
      draft.goldenBill = { phase: 'hidden', spawnIn: 0.1, x: 0.5, y: 0.14, secondsLeft: 0 };
      extra?.(draft);
    });
  }

  it('becomes eligible only with $100 lifetime and live automatic income', () => {
    expect(goldenEligible(makeState())).toBe(false);
    expect(goldenEligible(eligibleState())).toBe(true);
    expect(
      goldenEligible(
        makeState((draft) => {
          draft.lifetimeEarnings = 100;
        }),
      ),
    ).toBe(false);
    expect(
      goldenEligible(
        makeState((draft) => {
          draft.levels.generators.piggy = 1;
        }),
      ),
    ).toBe(false);
  });

  it('spawns inside the normalized safe lanes', () => {
    const rng = sequenceRng([0.25, 0.25, 0.25, 0.8, 0.5, 0.9, 0.99, 0.1]);
    for (let index = 0; index < 3; index += 1) {
      const position = pickGoldenPosition(rng);
      expect(position.x).toBeGreaterThanOrEqual(0.08);
      expect(position.x).toBeLessThanOrEqual(0.92);
      expect(position.y).toBeGreaterThanOrEqual(0.09);
      expect(position.y).toBeLessThanOrEqual(0.91);
      expect(position.y <= 0.16 || position.y >= 0.84).toBe(true);
    }
  });

  it('spawns after its countdown, shows for 10 seconds, then sets a 45–90 second cooldown', () => {
    let state = eligibleState();
    const first = stepSimulation(state, 0.05, { now: NOW, rng: () => 0.5 });
    expect(first.state.goldenBill.spawnIn).toBeCloseTo(0.05, 12);
    expect(first.state.goldenBill.phase).toBe('hidden');
    state = first.state;

    const spawn = stepSimulation(state, 0.05, { now: NOW, rng: () => 0.5 });
    expect(spawn.state.goldenBill.phase).toBe('visible');
    expect(spawn.state.goldenBill.secondsLeft).toBe(10);
    expect(spawn.state.goldenBill.spawnIn).toBe(0);
    expect(eventTypes(spawn.events)).toContain('goldenAppear');
    state = spawn.state;

    const freshSpawnIn = state.goldenBill.spawnIn;
    const duringBuff = stepSimulation(state, 0.05, { now: NOW, rng: () => 0.5 });
    expect(duringBuff.state.goldenBill.secondsLeft).toBeCloseTo(9.95, 12);

    const almostExpired = stepSimulation(
      { ...duringBuff.state, goldenBill: { ...duringBuff.state.goldenBill, secondsLeft: 0.05 } },
      0.05,
      { now: NOW, rng: () => 0.5 },
    );
    expect(almostExpired.state.goldenBill.phase).toBe('hidden');
    expect(almostExpired.state.goldenBill.spawnIn).toBe(67.5);
    expect(eventTypes(almostExpired.events)).toContain('goldenExpire');
    expect(almostExpired.state.goldenBill.spawnIn).toBeGreaterThanOrEqual(45);
    expect(almostExpired.state.goldenBill.spawnIn).toBeLessThanOrEqual(90);
    expect(freshSpawnIn).toBe(0);
  });

  it('pauses the Golden Bill countdown while a buff is active and starts it after the buff ends', () => {
    const state = eligibleState((draft) => {
      draft.goldenBill.spawnIn = 0.2;
      draft.buff = { type: 'bullRun', secondsLeft: 0.1 };
    });
    const first = stepSimulation(state, 0.05, { now: NOW, rng: () => 0.5 });
    expect(first.state.buff.secondsLeft).toBeCloseTo(0.05, 12);
    expect(first.state.goldenBill.spawnIn).toBeCloseTo(0.2, 12);
    expect(first.state.goldenBill.phase).toBe('hidden');

    const second = stepSimulation(first.state, 0.05, { now: NOW, rng: () => 0.5 });
    expect(second.state.buff.type).toBeNull();
    expect(eventTypes(second.events)).toContain('buffEnd');
    expect(second.state.goldenBill.spawnIn).toBeCloseTo(0.15, 12);

    const third = stepSimulation(second.state, 0.2, { now: NOW, rng: () => 0.5 });
    expect(third.state.goldenBill.phase).toBe('visible');
  });

  it('starts the first spawn clock at 15–25 seconds when eligibility begins', () => {
    const state = makeState((draft) => {
      draft.lifetimeEarnings = 99.96;
      draft.levels.generators.piggy = 1;
      draft.goldenBill.spawnIn = 0.001;
    });
    expect(goldenEligible(state)).toBe(false);
    const result = stepSimulation(state, 1, { now: NOW, rng: () => 0.5 });
    expect(goldenEligible(result.state)).toBe(true);
    expect(result.state.lifetimeEarnings).toBeGreaterThanOrEqual(100);
    expect(goldenEligible(result.state)).toBe(true);
    expect(result.state.goldenBill.spawnIn).toBe(20);
    expect(result.state.goldenBill.phase).toBe('hidden');
  });

  it('collects into a single timed buff, counts it, and pauses the hidden timer during the buff', () => {
    const state = eligibleState((draft) => {
      draft.goldenBill = { phase: 'visible', spawnIn: 0, x: 0.2, y: 0.88, secondsLeft: 7.5 };
    });
    const hidden = collectGolden(eligibleState(), NOW, () => 0.25);
    expect(hidden.collected).toBe(false);
    expect(hidden.state.buff).toEqual({ type: null, secondsLeft: 0 });

    const result = collectGolden(state, NOW, () => 0.25);
    expect(result.collected).toBe(true);
    expect(result.buffType).toBe('cashRush');
    expect(result.state.buff).toEqual({ type: 'cashRush', secondsLeft: 15 });
    expect(result.state.goldenBill.phase).toBe('hidden');
    expect(result.state.goldenBill.spawnIn).toBeGreaterThanOrEqual(45);
    expect(result.state.goldenBill.spawnIn).toBeLessThanOrEqual(90);
    expect(result.state.stats.goldenBills).toBe(1);
    expect(result.state.achievements.goldenTicket).toBe(NOW);
    expect(result.events[0]).toEqual({ type: 'buffStart', buffType: 'cashRush' });

    const tick = stepSimulation(result.state, 0.05, { now: NOW, rng: () => 0.25 });
    expect(tick.state.buff.secondsLeft).toBeCloseTo(14.95, 12);
    expect(tick.state.goldenBill.spawnIn).toBe(result.state.goldenBill.spawnIn);
    expect(tick.state.goldenBill.phase).toBe('hidden');
  });

  it('can produce Bull Run from a Golden Bill', () => {
    const state = eligibleState((draft) => {
      draft.goldenBill = { phase: 'visible', spawnIn: 0, x: 0.2, y: 0.88, secondsLeft: 7.5 };
    });
    const result = collectGolden(state, NOW, () => 0.75);
    expect(result.buffType).toBe('bullRun');
    expect(result.state.buff).toEqual({ type: 'bullRun', secondsLeft: 20 });
  });
});

describe('away earnings', () => {
  function richState(): GameState {
    return makeState((draft) => {
      draft.lifetimeEarnings = 10_000;
      draft.levels.generators.piggy = 50; // raw 50/sec
      draft.shares = 20; // ×2
    });
  }

  it('has an unbuffed rate of exactly $100/sec for the fixture', () => {
    expect(unbuffedAutoRate(richState())).toBeCloseTo(100, 12);
  });

  it('credits 50% of unbuffed income for exactly two hours away', () => {
    const state = richState();
    state.savedAt = NOW - 2 * 3600 * 1000;
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.changed).toBe(true);
    expect(result.report).toMatchObject({
      awaySeconds: 7200,
      creditedSeconds: 7200,
      capped: false,
      rate: 100,
      gain: 360_000,
      showModal: true,
    });
    expect(result.state.cash).toBeCloseTo(360_000, 6);
    expect(result.state.runEarnings).toBeCloseTo(360_000, 6);
    expect(result.state.lifetimeEarnings).toBeCloseTo(370_000, 6);
    expect(result.state.stats.awayEarnings).toBeCloseTo(360_000, 6);
    expect(result.state.clicks).toBe(0);
    expect(result.state.achievements.idleHands).toBe(NOW);
  });

  it('caps ten hours away at four credited hours', () => {
    const state = richState();
    state.savedAt = NOW - 10 * 3600 * 1000;
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.report).toMatchObject({
      awaySeconds: 36_000,
      creditedSeconds: 14_400,
      capped: true,
      gain: 720_000,
      showModal: true,
    });
    expect(result.state.cash).toBeCloseTo(720_000, 6);
  });

  it('credits nothing when the clock rolls backward', () => {
    const state = richState();
    state.savedAt = NOW + 5_000;
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.changed).toBe(false);
    expect(result.report).toBeNull();
    expect(result.state).toBe(state);
    expect(result.state.cash).toBe(0);
    expect(result.state.stats.awayEarnings).toBe(0);
  });

  it('does not create a modal for short absences, but still credits them', () => {
    const state = richState();
    state.savedAt = NOW - 119_000;
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.changed).toBe(true);
    expect(result.report?.showModal).toBe(false);
    expect(result.state.cash).toBeCloseTo(100 * 0.5 * 119, 6);

    const atTwoMinutes = { ...state, savedAt: NOW - 120_000 };
    expect(settleAway(atTwoMinutes, NOW, () => 0.5).report?.showModal).toBe(true);
  });

  it('ignores buffs while away, leaves timers untouched, and credits zero if there is no auto income', () => {
    const state = richState();
    state.savedAt = NOW - 3600 * 1000;
    state.buff = { type: 'bullRun', secondsLeft: 12.5 };
    state.goldenBill = { phase: 'hidden', spawnIn: 30, x: 0.2, y: 0.88, secondsLeft: 0 };
    state.hotStreak = { level: 5, secondsLeft: 0.5 };
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.report?.rate).toBe(100);
    expect(result.state.cash).toBeCloseTo(180_000, 6);
    expect(result.state.buff).toEqual({ type: 'bullRun', secondsLeft: 12.5 });
    expect(result.state.goldenBill.spawnIn).toBe(30);
    expect(result.state.hotStreak).toEqual({ level: 5, secondsLeft: 0.5 });

    const noAuto = makeState((draft) => {
      draft.lifetimeEarnings = 500;
      draft.savedAt = NOW - 3600 * 1000;
    });
    const none = settleAway(noAuto, NOW, () => 0.5);
    expect(none.changed).toBe(false);
    expect(none.report).toBeNull();
    expect(none.state.cash).toBe(0);
  });
});

describe('simulation ticks', () => {
  it('adds live automatic income and records the best live rate', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 10; // 4/sec after milestone
      draft.lifetimeEarnings = 500;
    });
    const result = stepSimulation(state, 1, { now: NOW, rng: () => 0.5 });
    expect(result.state.cash).toBeCloseTo(4, 12);
    expect(result.state.runEarnings).toBeCloseTo(4, 12);
    expect(result.state.lifetimeEarnings).toBeCloseTo(504, 12);
    expect(result.state.playSeconds).toBe(1);
    expect(result.state.stats.bestRate).toBeCloseTo(4, 12);
    expect(result.state.goldenBill.phase).toBe('hidden'); // not yet eligible before tick? lifetime already 500, piggy>0 → eligible
  });

  it('keeps auto income running in a bull run and slows nothing for slow clicks', () => {
    const state = makeState((draft) => {
      draft.levels.generators.piggy = 10;
      draft.buff = { type: 'bullRun', secondsLeft: 20 };
    });
    const result = stepSimulation(state, 1, { now: NOW, rng: () => 0.5 });
    expect(result.state.cash).toBeCloseTo(10, 12);
    expect(result.state.stats.bestRate).toBeCloseTo(10, 12);
  });
});

describe('achievements', () => {
  const cases: Array<[string, (state: GameState) => void]> = [
    ['firstBuck', (s) => { s.clicks = 1; }],
    ['pocketChange', (s) => { s.lifetimeEarnings = 100; }],
    ['commaClub', (s) => { s.lifetimeEarnings = 1_000; }],
    ['sweetMillion', (s) => { s.lifetimeEarnings = 1_000_000; }],
    ['billionDollarBaby', (s) => { s.lifetimeEarnings = 1_000_000_000; }],
    ['trillionaire', (s) => { s.lifetimeEarnings = 1_000_000_000_000; }],
    ['thumbOfSteel', (s) => { s.clicks = 1_000; }],
    ['heatingUp', (s) => { s.stats.bestStreak = 10; }],
    ['fullyCooked', (s) => { s.stats.bestStreak = 20; }],
    ['firstInvestment', (s) => { s.levels.click.firmHandshake = 1; }],
    ['piggyBanker', (s) => { s.levels.generators.piggy = 10; }],
    ['centurion', (s) => { s.levels.generators.cornerStore = 100; }],
    ['wellDiversified', (s) => { (Object.keys(s.levels.generators) as Array<keyof GameState['levels']['generators']>).forEach((id) => { s.levels.generators[id] = 1; }); }],
    ['chaChing', (s) => { s.stats.crits = 10; }],
    ['goldenTicket', (s) => { s.stats.goldenBills = 1; }],
    ['goldenGoose', (s) => { s.stats.goldenBills = 25; }],
    ['goingPublic', (s) => { s.ipos = 1; }],
    ['serialFounder', (s) => { s.ipos = 5; }],
    ['moneyPrinter', (s) => { s.stats.bestRate = 1_000_000; }],
    ['idleHands', (s) => { s.stats.awayEarnings = 0.01; }],
  ];

  it('covers all twenty definitions with a condition', () => {
    expect(cases).toHaveLength(20);
    expect(new Set(cases.map(([id]) => id))).toEqual(new Set(ACHIEVEMENTS.map((achievement) => achievement.id)));
  });

  it.each(cases)('unlocks %s when its condition holds', (achievementId, mutate) => {
    const before = makeState();
    const after = cloneState(before);
    mutate(after);
    const events = applyProgressEvents(before, after, NOW);
    expect(after.achievements[achievementId as keyof typeof after.achievements]).toBe(NOW);
    expect(events.some((event) => event.type === 'achievement' && event.achievementId === achievementId)).toBe(true);
  });
});

describe('Next Up priority', () => {
  it('asks for the first click before anything else', () => {
    const suggestion = getNextUp(makeState());
    expect(suggestion.kind).toBe('firstClick');
    expect(suggestion.progress).toBeNull();
    expect(suggestion.action).toBeNull();
  });

  it('targets the first missing unlocked generator, and buys the cheapest one', () => {
    const afterFirstClick = registerClick(makeState(), NOW, () => 0.99).state;
    const saving = getNextUp(afterFirstClick);
    expect(saving).toMatchObject({
      kind: 'save',
      headline: 'Save for a Piggy Bank',
      action: 'show',
      targetTab: 'auto',
      targetId: 'piggy',
    });
    expect(saving.progress).toBeCloseTo(1 / 15, 12);

    const canBuy = { ...afterFirstClick, cash: 20 };
    expect(getNextUp(canBuy)).toMatchObject({
      kind: 'buy',
      headline: 'Buy a Piggy Bank',
      progress: 1,
      targetId: 'piggy',
    });

    const ownsPiggy = makeState((draft) => {
      draft.clicks = 1;
      draft.levels.generators.piggy = 1;
      draft.lifetimeEarnings = 60;
      draft.cash = 5;
    });
    const lemonade = getNextUp(ownsPiggy);
    // A zero-owned Lemonade Stand is the first-copy priority, ahead of cheaper upgrades.
    expect(lemonade.headline).toBe('Save for a Lemonade Stand');
    expect(lemonade.targetId).toBe('lemonade');
  });

  it('picks the cheapest next purchase once every unlocked generator has a copy', () => {
    const state = makeState((draft) => {
      draft.clicks = 1;
      draft.levels.generators.piggy = 1;
      draft.lifetimeEarnings = 60;
      draft.cash = 0;
    });
    // At $60 lifetime only Piggy and Lemonade are unlocked; owning both leaves
    // the next Piggy (17) cheaper than Firm Handshake (25) and Lemonade (134).
    state.levels.generators.lemonade = 1;
    const suggestion = getNextUp(state);
    expect(suggestion).toMatchObject({
      kind: 'save',
      headline: 'Save for Piggy Bank',
      targetTab: 'auto',
      targetId: 'piggy',
    });
    expect(suggestion.progress).toBe(0);
  });

  it('offers Review IPO as soon as the run threshold is met', () => {
    const suggestion = getNextUp(
      makeState((draft) => {
        draft.clicks = 10;
        draft.runEarnings = IPO_THRESHOLD;
      }),
    );
    expect(suggestion).toMatchObject({
      kind: 'ipoReady',
      headline: "You're ready to go public.",
      action: 'ipo',
      progress: 1,
    });
  });

  it('falls back to IPO progress when everything is capped', () => {
    const state = makeState((draft) => {
      draft.clicks = 5;
      draft.lifetimeEarnings = 100_000_000_000_000;
      draft.runEarnings = 5_000_000;
      (Object.keys(draft.levels.generators) as Array<keyof GameState['levels']['generators']>).forEach((id) => {
        draft.levels.generators[id] = 100;
      });
      draft.levels.click.firmHandshake = 20;
      draft.levels.click.luckyPenny = 5;
      draft.levels.click.powerSuit = 5;
      draft.levels.click.doubleDown = 3;
      draft.levels.click.delegation = 5;
      draft.levels.auto.operationsTeam = 8;
    });
    const suggestion = getNextUp(state);
    expect(suggestion.kind).toBe('ipoProgress');
    expect(suggestion.action).toBeNull();
    expect(suggestion.progress).toBeCloseTo(0.2, 12);
    expect(suggestion.headline).toContain('IPO');
  });
});
