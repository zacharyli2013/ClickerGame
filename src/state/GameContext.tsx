import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { audio } from '../audio/AudioEngine';
import {
  AUTOSAVE_INTERVAL_MS,
  BUFFS,
  FINISH_BY_ID,
  STEP_SECONDS,
} from '../game/content';
import { getActiveFinish, getItemDef, liveAutoRate } from '../game/economy';
import {
  cloneState,
  collectGolden as collectGoldenFromEngine,
  createInitialState,
  goPublic,
  goldenEligible,
  purchaseItem,
  registerClick,
  settleAway,
  stepSimulation,
} from '../game/engine';
import { formatMoneyExact } from '../game/format';
import { loadGame, resetStoredSaves, writeGame } from '../game/save';
import type {
  AwayReport,
  BuffType,
  BulkMode,
  ClickInfo,
  FinishId,
  FinishPreference,
  GameEvent,
  GameState,
  GeneratorDef,
  GeneratorId,
  ItemCategory,
  Settings,
  TabId,
  UpgradeId,
} from '../game/types';
import { useMediaQuery } from '../hooks/useMediaQuery';

export type ToastKind =
  | 'receipt'
  | 'achievement'
  | 'unlock'
  | 'golden'
  | 'generic'
  | 'finish'
  | 'milestone';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
}

export interface IpoOutcome {
  sharesGained: number;
  newShares: number;
  newMultiplier: number;
  ipos: number;
}

interface BootResult {
  state: GameState;
  awayReport: AwayReport | null;
  events: GameEvent[];
  recovered: boolean;
  corruptPrimary: boolean;
  lastSavedAt: number | null;
  saveError: string | null;
}

interface GameContextValue {
  state: GameState;
  awayReport: AwayReport | null;
  clearAwayReport(): void;
  clickBill(): ClickInfo | null;
  purchase(category: ItemCategory, itemId: GeneratorId | UpgradeId): boolean;
  collectGolden(): BuffType | null;
  confirmIpo(): IpoOutcome | null;
  resetProgress(): void;
  updateSettings(patch: Partial<Settings>): void;
  setBulk(bulk: BulkMode): void;
  setBillStyle(style: FinishPreference): void;
  toggleMute(): void;
  setSimulationPaused(paused: boolean): void;
  motionMinimal: boolean;
  activeFinish: FinishId;
  announce(text: string): void;
  toasts: Toast[];
  tabDots: Record<TabId, boolean>;
  markTabViewed(tab: TabId): void;
  lastSavedAt: number | null;
  saveError: string | null;
}

const GameContext = createContext<GameContextValue | null>(null);

function bootstrapGame(): BootResult {
  const now = Date.now();
  const loaded = loadGame(now, undefined, Math.random);
  const settled = settleAway(loaded.state, now, Math.random);
  const save = writeGame(settled.state, now);
  return {
    state: settled.state,
    awayReport: settled.report?.showModal ? settled.report : null,
    events: settled.events,
    recovered: loaded.recovered,
    corruptPrimary: loaded.corruptPrimary && !loaded.recovered,
    lastSavedAt: save.ok ? save.savedAt : null,
    saveError: save.ok ? null : save.error,
  };
}

function hasDynamicSystems(state: GameState): boolean {
  return (
    liveAutoRate(state) > 0 ||
    state.hotStreak.level > 0 ||
    state.buff.type !== null ||
    state.goldenBill.phase === 'visible' ||
    goldenEligible(state)
  );
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [boot] = useState<BootResult>(() => bootstrapGame());
  const [state, setState] = useState<GameState>(boot.state);
  const stateRef = useRef(state);
  const [awayReport, setAwayReport] = useState<AwayReport | null>(boot.awayReport);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tabDots, setTabDots] = useState<Record<TabId, boolean>>({ auto: false, boost: false });
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(boot.lastSavedAt);
  const [saveError, setSaveError] = useState<string | null>(boot.saveError);
  const [announcement, setAnnouncement] = useState('');

  const pausedRef = useRef(false);
  const lastFrameRef = useRef(0);
  const accumulatorRef = useRef(0);
  const skipNextFrameRef = useRef(false);
  const idleRenderCounterRef = useRef(0);
  const hiddenAtRef = useRef<number | null>(null);

  const toastIdRef = useRef(0);
  const toastTimersRef = useRef<Map<number, number>>(new Map());

  // ----- Screen-reader announcement queue -------------------------------
  const announcementQueueRef = useRef<string[]>([]);
  const announcementTimerRef = useRef<number | null>(null);
  const pumpRef = useRef<() => void>(() => undefined);

  const pumpAnnouncements = useCallback(() => {
    if (announcementTimerRef.current !== null) return;
    const next = announcementQueueRef.current.shift();
    if (next === undefined) return;
    setAnnouncement(next);
    announcementTimerRef.current = window.setTimeout(() => {
      announcementTimerRef.current = null;
      pumpRef.current();
    }, 850);
  }, []);
  pumpRef.current = pumpAnnouncements;

  const announce = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const queue = announcementQueueRef.current;
      if (queue.includes(trimmed)) return;
      queue.push(trimmed);
      if (queue.length > 10) queue.splice(0, queue.length - 10);
      pumpRef.current();
    },
    [],
  );

  const pushToast = useCallback(
    (toast: Omit<Toast, 'id'>, announceText?: string) => {
      const id = toastIdRef.current + 1;
      toastIdRef.current = id;
      setToasts((previous) => [...previous, { ...toast, id }].slice(-10));
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((previous) => previous.filter((item) => item.id !== id));
      }, 3800);
      toastTimersRef.current.set(id, timer);
      if (announceText !== undefined) announce(announceText);
    },
    [announce],
  );

  const processEvents = useCallback(
    (events: GameEvent[]) => {
      if (events.length === 0) return;
      const played = { milestone: false, unlock: false, stamp: false };
      for (const event of events) {
        switch (event.type) {
          case 'milestone': {
            pushToast(
              {
                kind: 'milestone',
                title: `${event.name} milestone`,
                detail: `${event.threshold} owned · output ×${event.multiplier}`,
              },
              `${event.name} reached ${event.threshold} owned. Output multiplied by ${event.multiplier}.`,
            );
            if (!played.milestone) {
              played.milestone = true;
              audio.play('milestone');
            }
            break;
          }
          case 'unlock': {
            pushToast(
              { kind: 'unlock', title: 'New in The Exchange', detail: `${event.name} unlocked` },
              `${event.name} is now available in The Exchange.`,
            );
            setTabDots((previous) => (previous[event.tab] ? previous : { ...previous, [event.tab]: true }));
            if (!played.unlock) {
              played.unlock = true;
              audio.play('unlock');
            }
            break;
          }
          case 'finishUnlock': {
            pushToast(
              {
                kind: 'finish',
                title: 'New bill finish unlocked',
                detail: `${event.name} · select it in Settings`,
              },
              `${event.name} bill finish unlocked. Choose it in Settings.`,
            );
            if (!played.unlock) {
              played.unlock = true;
              audio.play('unlock');
            }
            break;
          }
          case 'achievement': {
            pushToast(
              { kind: 'achievement', title: 'Achievement unlocked', detail: event.name },
              `Achievement unlocked: ${event.name}.`,
            );
            if (!played.stamp) {
              played.stamp = true;
              audio.play('stamp');
            }
            break;
          }
          case 'buffStart': {
            const def = BUFFS[event.buffType];
            pushToast(
              {
                kind: 'golden',
                title: `${def.name} is live!`,
                detail: `${def.description} for ${def.duration} seconds.`,
              },
              `Golden Bill collected. ${def.name}: ${def.description} for ${def.duration} seconds.`,
            );
            audio.play('goldenCollect');
            break;
          }
          case 'buffEnd': {
            const def = BUFFS[event.buffType];
            pushToast(
              { kind: 'generic', title: `${def.name} ended`, detail: 'The bonus has faded. Back to business.' },
              `${def.name} ended.`,
            );
            audio.play('buffEnd');
            break;
          }
          case 'goldenAppear': {
            pushToast(
              {
                kind: 'golden',
                title: 'A Golden Bill appeared!',
                detail: 'Catch it within 10 seconds — tap it or press G.',
              },
              'A Golden Bill appeared. Catch it within 10 seconds.',
            );
            audio.play('goldenAppear');
            break;
          }
          case 'goldenExpire': {
            pushToast(
              { kind: 'generic', title: 'Golden Bill slipped away', detail: 'No harm done. Another will turn up later.' },
              'The Golden Bill slipped away. Another will appear later.',
            );
            break;
          }
          case 'streakEnd': {
            audio.play('streakDown');
            break;
          }
          case 'ipoComplete':
            // The celebration modal delivers this feedback.
            break;
        }
      }
    },
    [pushToast],
  );

  const persistWithState = useCallback((snapshot: GameState) => {
    const result = writeGame(snapshot, Date.now());
    if (result.ok) {
      setLastSavedAt(result.savedAt);
      setSaveError(null);
    } else {
      setSaveError(result.error);
    }
    return result;
  }, []);

  // ----- Initial notices and events from the boot settlement -------------
  useEffect(() => {
    if (boot.recovered) {
      pushToast(
        {
          kind: 'generic',
          title: 'Progress recovered',
          detail: 'The primary save was unreadable, so the last backup was restored.',
        },
        'Your primary save was unreadable. Progress was recovered from the last backup.',
      );
    } else if (boot.corruptPrimary) {
      pushToast(
        {
          kind: 'generic',
          title: 'Save could not be read',
          detail: 'Starting fresh. A new save has been created.',
        },
        'The save could not be read. Starting fresh.',
      );
    }
    processEvents(boot.events);
    // This intentionally runs once for the boot result only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ----- Audio configuration and first-gesture unlock --------------------
  useEffect(() => {
    audio.configure({
      muted: state.settings.muted,
      sfx: state.settings.sfx,
      music: state.settings.music,
    });
  }, [state.settings.muted, state.settings.sfx, state.settings.music]);

  useEffect(() => {
    const unlock = () => {
      void audio.unlock();
    };
    // Capture phase ensures the AudioContext exists before React's click
    // handlers try to play the very first click sound.
    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    audio.setPageHidden(document.hidden);
    if (document.hidden) {
      hiddenAtRef.current = Date.now();
    }
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, []);

  // ----- Motion preference ------------------------------------------------
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const motionMinimal =
    state.settings.motion === 'minimal' ||
    (state.settings.motion === 'auto' && prefersReducedMotion);

  useEffect(() => {
    document.documentElement.dataset.motion = motionMinimal ? 'minimal' : 'full';
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [motionMinimal]);

  // ----- Core actions -----------------------------------------------------
  const clickBill = useCallback((): ClickInfo | null => {
    const result = registerClick(stateRef.current, Date.now(), Math.random);
    stateRef.current = result.state;
    setState(result.state);
    audio.click(result.info.streakUsed, result.info.crit);
    if (result.events.length > 0) {
      processEvents(result.events);
      persistWithState(result.state);
    }
    return result.info;
  }, [persistWithState, processEvents]);

  const purchase = useCallback(
    (category: ItemCategory, itemId: GeneratorId | UpgradeId): boolean => {
      const current = stateRef.current;
      const result = purchaseItem(current, category, itemId, current.settings.bulk, Date.now());
      if (!result.purchased) return false;

      stateRef.current = result.state;
      setState(result.state);

      const def = getItemDef(category, itemId);
      let detail: string;
      if (category === 'generator') {
        const generator = def as GeneratorDef;
        detail = `${result.quote.quantity === 1 ? generator.unit : generator.plural} ×${result.quote.quantity}`;
      } else {
        detail = `${def.name} ×${result.quote.quantity}`;
      }
      const paid = formatMoneyExact(result.quote.totalCost);
      pushToast(
        { kind: 'receipt', title: `Paid ${paid}`, detail },
        `Paid ${paid} for ${detail}.`,
      );
      audio.play('purchase');
      processEvents(result.events);
      persistWithState(result.state);
      return true;
    },
    [persistWithState, processEvents, pushToast],
  );

  const collectGolden = useCallback((): BuffType | null => {
    const result = collectGoldenFromEngine(stateRef.current, Date.now(), Math.random);
    if (!result.collected) return null;
    stateRef.current = result.state;
    setState(result.state);
    processEvents(result.events);
    persistWithState(result.state);
    return result.buffType;
  }, [persistWithState, processEvents]);

  const confirmIpo = useCallback((): IpoOutcome | null => {
    const result = goPublic(stateRef.current, Date.now(), Math.random);
    if (!result.preview.eligible || result.preview.sharesGained <= 0) return null;

    stateRef.current = result.state;
    setState(result.state);
    audio.play('ipo');
    processEvents(result.events);
    persistWithState(result.state);
    return {
      sharesGained: result.preview.sharesGained,
      newShares: result.preview.newShares,
      newMultiplier: result.preview.newMultiplier,
      ipos: result.state.ipos,
    };
  }, [persistWithState, processEvents]);

  const resetProgress = useCallback(() => {
    const now = Date.now();
    const fresh = createInitialState(now, Math.random);
    fresh.settings = { ...stateRef.current.settings };
    const saved = resetStoredSaves(fresh, now);

    stateRef.current = fresh;
    setState(fresh);
    for (const timer of toastTimersRef.current.values()) window.clearTimeout(timer);
    toastTimersRef.current.clear();
    setToasts([]);
    setTabDots({ auto: false, boost: false });
    setAwayReport(null);
    if (saved.ok) {
      setLastSavedAt(saved.savedAt);
      setSaveError(null);
    } else {
      setSaveError(saved.error);
    }
    pushToast(
      { kind: 'generic', title: 'Fresh start', detail: 'Progress reset. Your settings were kept.' },
      'Progress reset. A fresh run has begun with your settings kept.',
    );
  }, [pushToast]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      const next = cloneState(stateRef.current);
      next.settings = { ...next.settings, ...patch };
      stateRef.current = next;
      setState(next);
      persistWithState(next);
    },
    [persistWithState],
  );

  const setBulk = useCallback(
    (bulk: BulkMode) => {
      if (stateRef.current.settings.bulk === bulk) return;
      updateSettings({ bulk });
      audio.play('ui');
    },
    [updateSettings],
  );

  const setBillStyle = useCallback(
    (style: FinishPreference) => {
      if (style !== 'auto') {
        const finish = FINISH_BY_ID[style];
        if (!finish || stateRef.current.lifetimeEarnings < finish.unlockAt) return;
      }
      if (stateRef.current.billStyle === style) return;
      const next = cloneState(stateRef.current);
      next.billStyle = style;
      stateRef.current = next;
      setState(next);
      audio.play('ui');
      persistWithState(next);
    },
    [persistWithState],
  );

  const toggleMute = useCallback(() => {
    updateSettings({ muted: !stateRef.current.settings.muted });
  }, [updateSettings]);

  const clearAwayReport = useCallback(() => setAwayReport(null), []);

  const markTabViewed = useCallback((tab: TabId) => {
    setTabDots((previous) => (previous[tab] ? { ...previous, [tab]: false } : previous));
  }, []);

  const setSimulationPaused = useCallback((paused: boolean) => {
    if (pausedRef.current === paused) return;
    pausedRef.current = paused;
    accumulatorRef.current = 0;
    lastFrameRef.current = performance.now();
    if (paused) {
      // Sync the UI to the latest simulation state when a modal opens.
      setState(stateRef.current);
    }
  }, []);

  // ----- Live simulation loop (fixed 50ms steps) --------------------------
  useEffect(() => {
    let raf = 0;
    const frame = (time: number) => {
      raf = window.requestAnimationFrame(frame);
      if (document.hidden || pausedRef.current) {
        lastFrameRef.current = time;
        accumulatorRef.current = 0;
        return;
      }
      if (skipNextFrameRef.current) {
        skipNextFrameRef.current = false;
        lastFrameRef.current = time;
        accumulatorRef.current = 0;
        return;
      }
      const elapsed = (time - lastFrameRef.current) / 1000;
      lastFrameRef.current = time;
      if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 0.35) {
        accumulatorRef.current = 0;
        return;
      }
      accumulatorRef.current += elapsed;

      let current = stateRef.current;
      let events: GameEvent[] = [];
      let steps = 0;
      const now = Date.now();
      while (accumulatorRef.current >= STEP_SECONDS && steps < 10) {
        const result = stepSimulation(current, STEP_SECONDS, { now, rng: Math.random });
        current = result.state;
        if (result.events.length > 0) events = events.concat(result.events);
        accumulatorRef.current -= STEP_SECONDS;
        steps += 1;
      }
      if (accumulatorRef.current > 0.25) accumulatorRef.current = 0;
      if (steps === 0) return;

      stateRef.current = current;
      idleRenderCounterRef.current += 1;
      const dynamic = hasDynamicSystems(current);
      if (events.length > 0 || dynamic || idleRenderCounterRef.current % 4 === 0) {
        setState(current);
      }
      if (events.length > 0) {
        processEvents(events);
        if (events.some((event) => event.type !== 'streakEnd')) {
          persistWithState(current);
        }
      }
    };
    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
  }, [persistWithState, processEvents]);

  // ----- Autosave, page hide, and away settlement -------------------------
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      persistWithState(stateRef.current);
    }, AUTOSAVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [persistWithState]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        const now = Date.now();
        hiddenAtRef.current = now;
        writeGame(stateRef.current, now);
        accumulatorRef.current = 0;
        audio.setPageHidden(true);
        return;
      }

      skipNextFrameRef.current = true;
      lastFrameRef.current = performance.now();
      accumulatorRef.current = 0;
      audio.setPageHidden(false);
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (hiddenAt === null) return;

      const current = stateRef.current;
      const base = current.savedAt === hiddenAt ? current : { ...current, savedAt: hiddenAt };
      const result = settleAway(base, Date.now(), Math.random);
      stateRef.current = result.state;
      setState(result.state);
      if (result.events.length > 0) processEvents(result.events);
      persistWithState(result.state);
      if (result.report?.showModal) setAwayReport(result.report);
    };

    const handlePageHide = () => {
      // If the tab is already hidden, the visibility handler has recorded the
      // correct away start. Do not overwrite it with a later pagehide time.
      if (document.hidden) return;
      writeGame(stateRef.current, Date.now());
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [persistWithState, processEvents]);

  // ----- Cleanup timers on unmount ----------------------------------------
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
      if (announcementTimerRef.current !== null) window.clearTimeout(announcementTimerRef.current);
    };
  }, []);

  const activeFinish = useMemo(
    () => getActiveFinish(state.lifetimeEarnings, state.billStyle),
    [state.lifetimeEarnings, state.billStyle],
  );

  const value: GameContextValue = {
    state,
    awayReport,
    clearAwayReport,
    clickBill,
    purchase,
    collectGolden,
    confirmIpo,
    resetProgress,
    updateSettings,
    setBulk,
    setBillStyle,
    toggleMute,
    setSimulationPaused,
    motionMinimal,
    activeFinish,
    announce,
    toasts,
    tabDots,
    markTabViewed,
    lastSavedAt,
    saveError,
  };

  return (
    <GameContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used inside a GameProvider.');
  return context;
}
