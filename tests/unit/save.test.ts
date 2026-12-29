import { describe, expect, it } from 'vitest';
import { createInitialState, settleAway } from '../../src/game/engine';
import {
  BACKUP_KEY,
  SAVE_KEY,
  loadGame,
  parseSave,
  resetStoredSaves,
  sanitizeSave,
  writeGame,
  type LoadResult,
  type StorageLike,
} from '../../src/game/save';
import type { GameState } from '../../src/game/types';
import { makeState, NOW } from './helpers';

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe('save round trips', () => {
  it('restores cash, levels, shares, achievements, settings, streak, buff, and active Golden Bill state', () => {
    const storage = new MemoryStorage();
    const original = makeState((draft) => {
      draft.cash = 1_284.56;
      draft.runEarnings = 240_550.25;
      draft.lifetimeEarnings = 5_000_000;
      draft.shares = 10;
      draft.ipos = 1;
      draft.clicks = 812;
      draft.playSeconds = 2_480.5;
      draft.levels.generators.piggy = 12;
      draft.levels.generators.lemonade = 8;
      draft.levels.click.firmHandshake = 4;
      draft.levels.click.luckyPenny = 1;
      draft.levels.click.powerSuit = 1;
      draft.levels.auto.operationsTeam = 2;
      draft.hotStreak = { level: 4, secondsLeft: 0.8 };
      draft.buff = { type: 'cashRush', secondsLeft: 9.4 };
      draft.goldenBill = { phase: 'hidden', spawnIn: 38.4, x: 0.72, y: 0.3, secondsLeft: 0 };
      draft.achievements.firstBuck = 100;
      draft.achievements.sweetMillion = 200;
      draft.stats = { crits: 12, bestStreak: 20, goldenBills: 3, bestRate: 264, largestClick: 860, awayEarnings: 42 };
      draft.billStyle = 'emerald';
      draft.serial = 'MC-482913';
      draft.settings = { muted: true, sfx: 0.5, music: 0.15, motion: 'minimal', bulk: 'max' };
    });
    const saved = writeGame(original, NOW, storage);
    expect(saved.ok).toBe(true);
    const loaded = loadGame(NOW, storage);
    expect(loaded.source).toBe('primary');
    expect(loaded.recovered).toBe(false);
    expect(loaded.state).toEqual({ ...original, savedAt: NOW });
  });

  it('restores a visible Golden Bill without an active buff', () => {
    const storage = new MemoryStorage();
    const state = makeState((draft) => {
      draft.lifetimeEarnings = 1_000;
      draft.levels.generators.piggy = 1;
      draft.goldenBill = { phase: 'visible', spawnIn: 0, x: 0.22, y: 0.86, secondsLeft: 4.25 };
    });
    writeGame(state, NOW, storage);
    const loaded = loadGame(NOW, storage).state;
    expect(loaded.goldenBill).toEqual(state.goldenBill);
    expect(loaded.buff).toEqual({ type: null, secondsLeft: 0 });
  });

  it('uses the versioned primary key and keeps the previous valid save in the backup slot', () => {
    const storage = new MemoryStorage();
    const first = makeState((draft) => {
      draft.cash = 111;
    });
    const second = makeState((draft) => {
      draft.cash = 222;
    });
    writeGame(first, NOW, storage);
    writeGame(second, NOW + 1000, storage);
    expect(JSON.parse(storage.getItem(SAVE_KEY) ?? '{}').cash).toBe(222);
    expect(JSON.parse(storage.getItem(BACKUP_KEY) ?? '{}').cash).toBe(111);
  });

  it('falls back to the backup when the primary is corrupt and reports recovery', () => {
    const storage = new MemoryStorage();
    writeGame(makeState((draft) => { draft.cash = 111; }), NOW, storage);
    writeGame(makeState((draft) => { draft.cash = 222; }), NOW + 1000, storage);
    storage.setItem(SAVE_KEY, '{not valid json');
    const loaded = loadGame(NOW + 2000, storage);
    expect(loaded.source).toBe('backup');
    expect(loaded.recovered).toBe(true);
    expect(loaded.corruptPrimary).toBe(true);
    expect(loaded.state.cash).toBe(111);
  });

  it('falls back to backup when the primary is valid JSON but fails validation', () => {
    const storage = new MemoryStorage();
    writeGame(makeState((draft) => { draft.cash = 111; }), NOW, storage);
    writeGame(makeState((draft) => { draft.cash = 222; }), NOW + 1000, storage);
    storage.setItem(SAVE_KEY, JSON.stringify({ version: 99, cash: 999 }));
    const loaded = loadGame(NOW + 2000, storage);
    expect(loaded.source).toBe('backup');
    expect(loaded.recovered).toBe(true);
    expect(loaded.state.cash).toBe(111);
  });

  it('starts fresh without throwing when both slots are corrupt or missing', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, 'oops');
    storage.setItem(BACKUP_KEY, 'also oops');
    const loaded = loadGame(NOW, storage);
    expect(loaded.source).toBe('fresh');
    expect(loaded.recovered).toBe(false);
    expect(loaded.corruptPrimary).toBe(true);
    expect(loaded.state.cash).toBe(0);
    expect(loaded.state.version).toBe(1);
    expect(loaded.state.serial).toMatch(/^MC-\d{6}$/);
  });
});

describe('save validation', () => {
  const valid = () => {
    const state = createInitialState(NOW, () => 0.5);
    return JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
  };

  it('rejects missing or unknown versions', () => {
    expect(sanitizeSave(null)).toBeNull();
    expect(sanitizeSave({})).toBeNull();
    expect(sanitizeSave({ ...valid(), version: 2 })).toBeNull();
    expect(parseSave('{broken')).toBeNull();
  });

  it('fills missing fields and clamps impossible values', () => {
    const raw = valid();
    raw.cash = -50;
    raw.runEarnings = -5;
    raw.lifetimeEarnings = 'not a number';
    raw.shares = -2.4;
    raw.ipos = 3.7;
    raw.clicks = -10;
    raw.playSeconds = 'bad';
    raw.levels = {
      generators: { piggy: 999, lemonade: -3 },
      click: { firmHandshake: 100, luckyPenny: 2 },
      auto: { operationsTeam: 99 },
    };
    raw.hotStreak = { level: 99, secondsLeft: 99 };
    raw.buff = { type: 'bullRun', secondsLeft: 999 };
    raw.goldenBill = { phase: 'visible', secondsLeft: 999, x: 9, y: -2, spawnIn: 500 };
    raw.achievements = { firstBuck: 123, nope: 4, commaClub: 'x' };
    raw.stats = { crits: -5, bestStreak: 99, bestRate: 'x', goldenBills: -2, largestClick: -1 };
    raw.billStyle = 'platinum';
    raw.serial = 'bad';
    raw.settings = { muted: 'yes', sfx: 5, music: -1, motion: 'fast', bulk: 99 };

    const state = sanitizeSave(raw, NOW, () => 0.5) as GameState;
    expect(state.cash).toBe(0);
    expect(state.runEarnings).toBe(0);
    expect(state.lifetimeEarnings).toBe(0);
    expect(state.shares).toBe(0);
    expect(state.ipos).toBe(3);
    expect(state.clicks).toBe(0);
    expect(state.playSeconds).toBe(0);
    expect(state.levels.generators.piggy).toBe(100);
    expect(state.levels.generators.lemonade).toBe(0);
    expect(state.levels.generators.cornerStore).toBe(0);
    expect(state.levels.click.firmHandshake).toBe(20);
    expect(state.levels.click.luckyPenny).toBe(2);
    expect(state.levels.auto.operationsTeam).toBe(8);
    expect(state.hotStreak).toEqual({ level: 20, secondsLeft: 1.3 });
    expect(state.buff).toEqual({ type: 'bullRun', secondsLeft: 20 });
    expect(state.goldenBill.phase).toBe('hidden');
    expect(state.goldenBill.secondsLeft).toBe(0);
    expect(state.goldenBill.x).toBe(0.95);
    expect(state.goldenBill.y).toBe(0.05);
    expect(state.achievements).toEqual({ firstBuck: 123 });
    expect(state.stats.crits).toBe(0);
    expect(state.stats.bestStreak).toBe(20);
    expect(state.stats.bestRate).toBe(0);
    expect(state.stats.goldenBills).toBe(0);
    expect(state.billStyle).toBe('auto'); // Platinum is not unlocked at this lifetime.
    expect(state.serial).toMatch(/^MC-\d{6}$/);
    expect(state.settings).toEqual({
      muted: false,
      sfx: 1,
      music: 0,
      motion: 'auto',
      bulk: 1,
    });
    expect(state.version).toBe(1);
  });

  it('keeps a valid unlocked finish selection and rejects locked ones', () => {
    const raw = valid();
    raw.lifetimeEarnings = 2_000_000;
    raw.billStyle = 'emerald';
    expect(sanitizeSave(raw, NOW, () => 0.5)?.billStyle).toBe('emerald');
    raw.billStyle = 'gold';
    expect(sanitizeSave(raw, NOW, () => 0.5)?.billStyle).toBe('auto');
  });

  it('keeps the first spawn clock usable if a save says a Golden Bill is visible with no time left', () => {
    const raw = valid();
    raw.goldenBill = { phase: 'visible', secondsLeft: 0, spawnIn: 12, x: 0.5, y: 0.5 };
    const state = sanitizeSave(raw, NOW, () => 0.5);
    expect(state?.goldenBill.phase).toBe('hidden');
    expect(state?.goldenBill.secondsLeft).toBe(0);
  });
});

describe('storage failure handling and reset', () => {
  it('returns a fresh state and reports storage unavailable when storage cannot be accessed', () => {
    const loaded: LoadResult = loadGame(NOW, null);
    expect(loaded.source).toBe('fresh');
    expect(loaded.storageAvailable).toBe(false);
    expect(writeGame(makeState(), NOW, null).ok).toBe(false);
  });

  it('catches storage exceptions on load and save', () => {
    const throwing: StorageLike = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('quota');
      },
      removeItem() {
        throw new Error('denied');
      },
    };
    const loaded = loadGame(NOW, throwing);
    expect(loaded.source).toBe('fresh');
    expect(loaded.storageAvailable).toBe(false);
    const saved = writeGame(makeState(), NOW, throwing);
    expect(saved.ok).toBe(false);
    expect(saved.error).toBe('denied');
  });

  it('wipes old progress in both primary and backup slots on typed reset', () => {
    const storage = new MemoryStorage();
    writeGame(makeState((draft) => { draft.cash = 999; draft.clicks = 10; }), NOW, storage);
    writeGame(makeState((draft) => { draft.cash = 1999; }), NOW + 1000, storage);
    const fresh = makeState((draft) => {
      draft.settings = { muted: true, sfx: 0.3, music: 0.1, motion: 'minimal', bulk: 10 };
    }, NOW + 2000);
    const saved = resetStoredSaves(fresh, NOW + 2000, storage);
    expect(saved.ok).toBe(true);
    const primary = JSON.parse(storage.getItem(SAVE_KEY) ?? '{}');
    const backup = JSON.parse(storage.getItem(BACKUP_KEY) ?? '{}');
    expect(primary.cash).toBe(0);
    expect(backup.cash).toBe(0);
    expect(primary.serial).toBe(fresh.serial);
    expect(primary.settings).toEqual(fresh.settings);
    // Corrupting the primary after reset must not resurrect the old backup.
    storage.setItem(SAVE_KEY, 'broken');
    const reloaded = loadGame(NOW + 3000, storage).state;
    expect(reloaded.cash).toBe(0);
    expect(reloaded.clicks).toBe(0);
  });
});

describe('away settlement and reloads', () => {
  it('credits away income once and never double-pays after saving and reloading', () => {
    const storage = new MemoryStorage();
    const start = makeState((draft) => {
      draft.lifetimeEarnings = 10_000;
      draft.levels.generators.piggy = 50; // raw 50/sec
      draft.shares = 20; // ×2 → $100/sec
    }, NOW - 2 * 3600 * 1000);
    writeGame(start, NOW - 2 * 3600 * 1000, storage);

    // Simulate closing the tab: savedAt is two hours ago. Returning at NOW
    // credits the away income and the caller saves before showing any modal.
    const loaded = loadGame(NOW, storage);
    expect(loaded.state.cash).toBe(0);
    const settled = settleAway(loaded.state, NOW, () => 0.5);
    expect(settled.report?.gain).toBe(360_000);
    writeGame(settled.state, NOW, storage);

    const reloaded = loadGame(NOW, storage);
    expect(reloaded.state.cash).toBeCloseTo(360_000, 6);
    const settledAgain = settleAway(reloaded.state, NOW, () => 0.5);
    expect(settledAgain.report).toBeNull();
    expect(settledAgain.state.cash).toBeCloseTo(360_000, 6);
    expect(settledAgain.changed).toBe(false);
  });

  it('awards away achievements and unlocks when away income crosses a threshold', () => {
    const state = makeState((draft) => {
      draft.lifetimeEarnings = 10_000;
      draft.levels.generators.piggy = 50;
      draft.shares = 20;
      draft.savedAt = NOW - 3600 * 1000;
    });
    const result = settleAway(state, NOW, () => 0.5);
    expect(result.events.some((event) => event.type === 'achievement' && event.achievementId === 'idleHands')).toBe(true);
    expect(result.state.stats.bestRate).toBe(0); // away income never masquerades as a live rate record
  });
});
