import { describe, expect, it } from 'vitest';
import { FINISHES } from '../../src/game/content';
import {
  getActiveFinish,
  getUnlockedFinishes,
  isFinishUnlocked,
} from '../../src/game/economy';
import {
  applyProgressEvents,
  cloneState,
  goPublic,
  registerClick,
} from '../../src/game/engine';
import { makeState, NOW } from './helpers';

describe('bill finishes', () => {
  it('matches the documented unlock thresholds', () => {
    expect(FINISHES.map((finish) => [finish.id, finish.unlockAt])).toEqual([
      ['classic', 0],
      ['emerald', 1_000_000],
      ['gold', 25_000_000],
      ['platinum', 1_000_000_000],
    ]);
  });

  it('unlocks finishes at their lifetime boundaries', () => {
    expect(isFinishUnlocked(0, 'classic')).toBe(true);
    expect(isFinishUnlocked(999_999, 'emerald')).toBe(false);
    expect(isFinishUnlocked(1_000_000, 'emerald')).toBe(true);
    expect(isFinishUnlocked(24_999_999, 'gold')).toBe(false);
    expect(isFinishUnlocked(25_000_000, 'gold')).toBe(true);
    expect(isFinishUnlocked(999_999_999, 'platinum')).toBe(false);
    expect(isFinishUnlocked(1_000_000_000, 'platinum')).toBe(true);
    expect(getUnlockedFinishes(0).map((finish) => finish.id)).toEqual(['classic']);
    expect(getUnlockedFinishes(1_000_000).map((finish) => finish.id)).toEqual(['classic', 'emerald']);
    expect(getUnlockedFinishes(25_000_000).map((finish) => finish.id)).toEqual([
      'classic',
      'emerald',
      'gold',
    ]);
    expect(getUnlockedFinishes(1_000_000_000).map((finish) => finish.id)).toEqual([
      'classic',
      'emerald',
      'gold',
      'platinum',
    ]);
  });

  it('resolves Auto to the best unlocked finish and honors only unlocked manual picks', () => {
    expect(getActiveFinish(0, 'auto')).toBe('classic');
    expect(getActiveFinish(1_000_000, 'auto')).toBe('emerald');
    expect(getActiveFinish(25_000_000, 'auto')).toBe('gold');
    expect(getActiveFinish(1_000_000_000, 'auto')).toBe('platinum');
    expect(getActiveFinish(1_000_000_000, 'classic')).toBe('classic');
    expect(getActiveFinish(500_000_000, 'emerald')).toBe('emerald');
    // A finish that is not unlocked falls back to Auto.
    expect(getActiveFinish(1_000_000, 'gold')).toBe('emerald');
    expect(getActiveFinish(0, 'platinum')).toBe('classic');
  });

  it('emits a finish unlock when a click crosses $1M lifetime', () => {
    const state = makeState((draft) => {
      draft.clicks = 1;
      draft.lifetimeEarnings = 999_999;
    });
    const result = registerClick(state, NOW, () => 0.99);
    expect(result.state.lifetimeEarnings).toBe(1_000_000);
    expect(result.events).toContainEqual({
      type: 'finishUnlock',
      finishId: 'emerald',
      name: 'Emerald Foil',
    });
    expect(getActiveFinish(result.state.lifetimeEarnings, 'auto')).toBe('emerald');
  });

  it('emits every crossed finish unlock in order after a large jump', () => {
    const before = makeState((draft) => {
      draft.lifetimeEarnings = 999_999;
    });
    const after = cloneState(before);
    after.lifetimeEarnings = 1_100_000_000;
    const events = applyProgressEvents(before, after, NOW);
    expect(events.filter((event) => event.type === 'finishUnlock')).toEqual([
      { type: 'finishUnlock', finishId: 'emerald', name: 'Emerald Foil' },
      { type: 'finishUnlock', finishId: 'gold', name: 'Gold Standard' },
      { type: 'finishUnlock', finishId: 'platinum', name: 'Platinum Reserve' },
    ]);
  });

  it('keeps the chosen finish, finish unlocks, and serial through an IPO', () => {
    const state = makeState((draft) => {
      draft.runEarnings = 100_000_000;
      draft.lifetimeEarnings = 500_000_000;
      draft.billStyle = 'emerald';
      draft.serial = 'MC-654321';
    });
    const result = goPublic(state, NOW, () => 0.5);
    expect(result.state.billStyle).toBe('emerald');
    expect(result.state.serial).toBe('MC-654321');
    expect(result.state.lifetimeEarnings).toBe(500_000_000);
    expect(getActiveFinish(result.state.lifetimeEarnings, 'auto')).toBe('gold');
    expect(getActiveFinish(result.state.lifetimeEarnings, result.state.billStyle)).toBe('emerald');
  });
});
