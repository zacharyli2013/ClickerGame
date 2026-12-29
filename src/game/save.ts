import {
  BUFFS,
  CLICK_UPGRADE_BY_ID,
  FINISHES,
  GAME_VERSION,
  GENERATOR_CAP,
  GOLDEN_LATER_MIN,
  GOLDEN_VISIBLE_SECONDS,
  STREAK_MAX_LEVEL,
  STREAK_WINDOW,
} from './content';
import { clamp, getMaxLevel } from './economy';
import { cloneState, createInitialState } from './engine';
import type {
  AchievementId,
  BulkMode,
  BuffType,
  FinishId,
  FinishPreference,
  GameState,
  MotionSetting,
  Settings,
} from './types';
import {
  ACHIEVEMENT_IDS,
  AUTO_UPGRADE_IDS,
  BUFF_TYPES,
  CLICK_UPGRADE_IDS,
  FINISH_IDS,
  GENERATOR_IDS,
} from './types';

export const SAVE_KEY = 'money-clicker-save-v1';
export const BACKUP_KEY = 'money-clicker-save-backup-v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveResult {
  ok: boolean;
  savedAt: number;
  error: string | null;
}

export interface LoadResult {
  state: GameState;
  source: 'primary' | 'backup' | 'fresh';
  recovered: boolean;
  corruptPrimary: boolean;
  storageAvailable: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function nonNegative(value: unknown, fallback: number): number {
  const number = finiteNumber(value, fallback);
  return Math.max(0, number);
}

function integerInRange(value: unknown, fallback: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(finiteNumber(value, fallback))));
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function sanitizeSettings(raw: unknown, defaults: Settings): Settings {
  const source = isRecord(raw) ? raw : {};
  const motion = oneOf<MotionSetting>(source.motion, ['auto', 'full', 'minimal'], defaults.motion);
  let bulk: BulkMode = defaults.bulk;
  if (source.bulk === 1 || source.bulk === 10) bulk = source.bulk;
  else if (source.bulk === 'max') bulk = 'max';
  return {
    muted: booleanOr(source.muted, defaults.muted),
    sfx: clamp(finiteNumber(source.sfx, defaults.sfx), 0, 1),
    music: clamp(finiteNumber(source.music, defaults.music), 0, 1),
    motion,
    bulk,
  };
}

/**
 * Validates and normalizes an arbitrary parsed save object. Missing values are
 * filled from a fresh game and impossible values are clamped.
 */
export function sanitizeSave(
  raw: unknown,
  now: number = Date.now(),
  rng: () => number = Math.random,
): GameState | null {
  if (!isRecord(raw) || raw.version !== GAME_VERSION) return null;
  const defaults = createInitialState(now, rng);
  const state: GameState = cloneState(defaults);

  state.savedAt = nonNegative(raw.savedAt, now) || now;
  state.cash = nonNegative(raw.cash, 0);
  state.runEarnings = nonNegative(raw.runEarnings, 0);
  state.lifetimeEarnings = Math.max(nonNegative(raw.lifetimeEarnings, 0), state.runEarnings);
  state.shares = Math.floor(nonNegative(raw.shares, 0));
  state.ipos = Math.floor(nonNegative(raw.ipos, 0));
  state.clicks = Math.floor(nonNegative(raw.clicks, 0));
  state.playSeconds = nonNegative(raw.playSeconds, 0);

  const levels = isRecord(raw.levels) ? raw.levels : {};
  const rawGenerators = isRecord(levels.generators) ? levels.generators : {};
  for (const id of GENERATOR_IDS) {
    state.levels.generators[id] = integerInRange(rawGenerators[id], 0, 0, GENERATOR_CAP);
  }
  const rawClick = isRecord(levels.click) ? levels.click : {};
  for (const id of CLICK_UPGRADE_IDS) {
    const max = CLICK_UPGRADE_BY_ID[id].maxLevel;
    state.levels.click[id] = integerInRange(rawClick[id], 0, 0, max);
  }
  const rawAuto = isRecord(levels.auto) ? levels.auto : {};
  for (const id of AUTO_UPGRADE_IDS) {
    const max = getMaxLevel('auto', id);
    state.levels.auto[id] = integerInRange(rawAuto[id], 0, 0, max);
  }

  const rawStreak = isRecord(raw.hotStreak) ? raw.hotStreak : {};
  let streakLevel = integerInRange(rawStreak.level, 0, 0, STREAK_MAX_LEVEL);
  let streakSeconds = clamp(finiteNumber(rawStreak.secondsLeft, 0), 0, STREAK_WINDOW);
  if (streakLevel <= 0 || streakSeconds <= 0) {
    streakLevel = 0;
    streakSeconds = 0;
  }
  state.hotStreak = { level: streakLevel, secondsLeft: streakSeconds };

  const rawBuff = isRecord(raw.buff) ? raw.buff : {};
  const buffType =
    typeof rawBuff.type === 'string' && (BUFF_TYPES as readonly string[]).includes(rawBuff.type)
      ? (rawBuff.type as BuffType)
      : null;
  if (buffType) {
    const seconds = clamp(finiteNumber(rawBuff.secondsLeft, 0), 0, BUFFS[buffType].duration);
    state.buff = seconds > 0 ? { type: buffType, secondsLeft: seconds } : { type: null, secondsLeft: 0 };
  } else {
    state.buff = { type: null, secondsLeft: 0 };
  }

  const rawGolden = isRecord(raw.goldenBill) ? raw.goldenBill : {};
  const goldenVisible = rawGolden.phase === 'visible';
  let goldenSeconds = clamp(finiteNumber(rawGolden.secondsLeft, 0), 0, GOLDEN_VISIBLE_SECONDS);
  const goldenSpawn = clamp(finiteNumber(rawGolden.spawnIn, 45), 0, 90);
  if (!goldenVisible || goldenSeconds <= 0) {
    goldenSeconds = 0;
  }
  state.goldenBill = {
    phase: goldenVisible && goldenSeconds > 0 ? 'visible' : 'hidden',
    spawnIn: goldenVisible && goldenSeconds > 0 ? 0 : goldenSpawn,
    x: clamp(finiteNumber(rawGolden.x, 0.5), 0.05, 0.95),
    y: clamp(finiteNumber(rawGolden.y, 0.14), 0.05, 0.95),
    secondsLeft: goldenVisible && goldenSeconds > 0 ? goldenSeconds : 0,
  };
  // A buff and a visible Golden Bill are mutually exclusive by design.
  if (state.buff.type !== null && state.goldenBill.phase === 'visible') {
    state.goldenBill.phase = 'hidden';
    state.goldenBill.secondsLeft = 0;
    state.goldenBill.spawnIn = Math.max(state.goldenBill.spawnIn, GOLDEN_LATER_MIN);
  }

  const rawAchievements = isRecord(raw.achievements) ? raw.achievements : {};
  state.achievements = {};
  for (const id of ACHIEVEMENT_IDS) {
    const timestamp = rawAchievements[id];
    if (typeof timestamp === 'number' && Number.isFinite(timestamp) && timestamp >= 0) {
      state.achievements[id as AchievementId] = timestamp;
    }
  }

  const rawStats = isRecord(raw.stats) ? raw.stats : {};
  state.stats = {
    crits: Math.floor(nonNegative(rawStats.crits, 0)),
    bestStreak: integerInRange(rawStats.bestStreak, 0, 0, STREAK_MAX_LEVEL),
    goldenBills: Math.floor(nonNegative(rawStats.goldenBills, 0)),
    bestRate: nonNegative(rawStats.bestRate, 0),
    largestClick: nonNegative(rawStats.largestClick, 0),
    awayEarnings: nonNegative(rawStats.awayEarnings, 0),
  };

  const rawBillStyle = raw.billStyle;
  let billStyle: FinishPreference = 'auto';
  if (rawBillStyle === 'auto') {
    billStyle = 'auto';
  } else if (
    typeof rawBillStyle === 'string' &&
    (FINISH_IDS as readonly string[]).includes(rawBillStyle)
  ) {
    const finishId = rawBillStyle as FinishId;
    const finish = FINISHES.find((item) => item.id === finishId);
    if (finish && state.lifetimeEarnings >= finish.unlockAt) billStyle = finishId;
  }
  state.billStyle = billStyle;

  state.serial =
    typeof raw.serial === 'string' && /^MC-\d{6}$/.test(raw.serial) ? raw.serial : defaults.serial;
  state.settings = sanitizeSettings(raw.settings, defaults.settings);
  state.version = GAME_VERSION;
  return state;
}

export function parseSave(
  raw: string,
  now: number = Date.now(),
  rng: () => number = Math.random,
): GameState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSave(parsed, now, rng);
  } catch {
    return null;
  }
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isVersionedObject(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) && parsed.version === GAME_VERSION;
  } catch {
    return false;
  }
}

/**
 * Loads the primary save, falling back to the known-good backup if the primary
 * is missing or corrupt. Never throws when storage is disabled.
 */
export function loadGame(
  now: number = Date.now(),
  storage?: StorageLike | null,
  rng: () => number = Math.random,
): LoadResult {
  const store = resolveStorage(storage);
  const fresh = (): LoadResult => ({
    state: createInitialState(now, rng),
    source: 'fresh',
    recovered: false,
    corruptPrimary: false,
    storageAvailable: store !== null,
  });
  if (!store) return fresh();

  let primaryRaw: string | null = null;
  let corruptPrimary = false;
  let storageAvailable = true;
  try {
    primaryRaw = store.getItem(SAVE_KEY);
  } catch {
    storageAvailable = false;
  }
  if (!storageAvailable) {
    return { ...fresh(), storageAvailable: false };
  }

  if (primaryRaw !== null) {
    const primary = parseSave(primaryRaw, now, rng);
    if (primary) {
      return {
        state: primary,
        source: 'primary',
        recovered: false,
        corruptPrimary: false,
        storageAvailable: true,
      };
    }
    corruptPrimary = true;
  }

  let backupRaw: string | null = null;
  try {
    backupRaw = store.getItem(BACKUP_KEY);
  } catch {
    return {
      state: createInitialState(now, rng),
      source: 'fresh',
      recovered: false,
      corruptPrimary,
      storageAvailable: false,
    };
  }
  if (backupRaw !== null) {
    const backup = parseSave(backupRaw, now, rng);
    if (backup) {
      return {
        state: backup,
        source: 'backup',
        recovered: true,
        corruptPrimary,
        storageAvailable: true,
      };
    }
  }

  return {
    state: createInitialState(now, rng),
    source: 'fresh',
    recovered: false,
    corruptPrimary,
    storageAvailable: true,
  };
}

/**
 * Saves with `savedAt = now`. The previous valid primary becomes the backup.
 */
export function writeGame(
  state: GameState,
  now: number = Date.now(),
  storage?: StorageLike | null,
): SaveResult {
  const store = resolveStorage(storage);
  if (!store) {
    return { ok: false, savedAt: now, error: 'Local storage is unavailable in this browser.' };
  }
  const snapshot: GameState = { ...state, version: GAME_VERSION, savedAt: now };
  try {
    const existing = store.getItem(SAVE_KEY);
    if (existing !== null && isVersionedObject(existing)) {
      store.setItem(BACKUP_KEY, existing);
    }
    store.setItem(SAVE_KEY, JSON.stringify(snapshot));
    return { ok: true, savedAt: now, error: null };
  } catch (error) {
    return {
      ok: false,
      savedAt: now,
      error: error instanceof Error ? error.message : 'The browser refused to write local storage.',
    };
  }
}

/**
 * Wipes both the primary and backup slots before writing a fresh reset save,
 * so old progress cannot be recovered after a typed reset.
 */
export function resetStoredSaves(
  state: GameState,
  now: number = Date.now(),
  storage?: StorageLike | null,
): SaveResult {
  const store = resolveStorage(storage);
  if (!store) {
    return { ok: false, savedAt: now, error: 'Local storage is unavailable in this browser.' };
  }
  const snapshot: GameState = { ...state, version: GAME_VERSION, savedAt: now };
  try {
    const serialized = JSON.stringify(snapshot);
    store.removeItem(SAVE_KEY);
    store.removeItem(BACKUP_KEY);
    store.setItem(SAVE_KEY, serialized);
    store.setItem(BACKUP_KEY, serialized);
    return { ok: true, savedAt: now, error: null };
  } catch (error) {
    return {
      ok: false,
      savedAt: now,
      error: error instanceof Error ? error.message : 'The browser refused to write local storage.',
    };
  }
}
