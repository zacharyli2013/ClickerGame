import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Banknote } from '../art/Banknote';
import { GoldenBillArt } from '../art/GoldenBillArt';
import { GuillocheHalo } from '../art/GuillocheHalo';
import { BUFFS, GOLDEN_VISIBLE_SECONDS, STREAK_MAX_LEVEL, STREAK_WINDOW } from '../game/content';
import { clickBase, critChance, effectiveStreakLevel } from '../game/economy';
import { formatCountdown, formatMoneyExact, formatMultiplier } from '../game/format';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { EffectsCanvas, type FxHandle } from '../fx/EffectsCanvas';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';

interface BillStageProps {
  blocked: boolean;
}

interface PointOrigin {
  clientX: number;
  clientY: number;
}

function isEditableElement(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element.isContentEditable) return true;
  return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.tagName === 'SELECT';
}

export function BillStage({ blocked }: BillStageProps) {
  const { state, clickBill, collectGolden, activeFinish, motionMinimal } = useGame();
  const coarsePointer = useMediaQuery('(pointer: coarse)');
  const stageRef = useRef<HTMLElement | null>(null);
  const billRef = useRef<HTMLButtonElement | null>(null);
  const billVisualRef = useRef<HTMLDivElement | null>(null);
  const goldenRef = useRef<HTMLButtonElement | null>(null);
  const fxRef = useRef<FxHandle | null>(null);
  const [pressed, setPressed] = useState(false);

  const streakLevel = state.hotStreak.level;
  const streakUsed = effectiveStreakLevel(state);
  const streakRatio =
    streakLevel > 0 ? Math.min(1, Math.max(0, state.hotStreak.secondsLeft / STREAK_WINDOW)) : 0;
  const streakMultiplier = 1 + streakUsed * 0.05;
  const buff = state.buff.type ? BUFFS[state.buff.type] : null;
  const golden = state.goldenBill;
  const goldenVisible = golden.phase === 'visible';
  const payoutBase = clickBase(state);
  const chance = critChance(state);
  const isFresh = state.clicks === 0;

  const billAriaLabel = `One Click Note. Click the bill to earn at least ${formatMoneyExact(payoutBase)}.${
    chance > 0 ? ` ${Math.round(chance * 100)} percent chance of a critical hit.` : ''
  }`;

  const resetTilt = useCallback(() => {
    const visual = billVisualRef.current;
    if (!visual) return;
    visual.style.setProperty('--tilt-x', '0deg');
    visual.style.setProperty('--tilt-y', '0deg');
    visual.style.setProperty('--sheen-x', '0.5');
    visual.style.setProperty('--sheen-y', '0.5');
  }, []);

  useEffect(() => {
    if (motionMinimal) resetTilt();
  }, [motionMinimal, resetTilt]);

  useEffect(() => {
    const release = () => setPressed(false);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  const activate = useCallback(
    (origin?: PointOrigin) => {
      const info = clickBill();
      if (!info) return;
      const stage = stageRef.current;
      const stageRect = stage?.getBoundingClientRect();
      const billRect = billRef.current?.getBoundingClientRect();
      const x =
        origin && stageRect
          ? origin.clientX - stageRect.left
          : billRect && stageRect
            ? billRect.left - stageRect.left + billRect.width / 2
            : 0;
      const y =
        origin && stageRect
          ? origin.clientY - stageRect.top
          : billRect && stageRect
            ? billRect.top - stageRect.top + billRect.height / 2
            : 0;
      fxRef.current?.emitClick({
        x,
        y,
        amount: info.gain,
        crit: info.crit,
        critMultiplier: info.critMultiplier,
        streakLevel: info.streakUsed,
      });
      if (!motionMinimal && stage && typeof stage.animate === 'function') {
        const amplitude = info.crit ? 3 : 1.6;
        stage.animate(
          [
            { transform: 'translate3d(0, 0, 0)' },
            { transform: `translate3d(${-amplitude}px, ${amplitude * 0.45}px, 0)` },
            { transform: `translate3d(${amplitude * 0.8}px, ${-amplitude * 0.3}px, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: info.crit ? 210 : 150, easing: 'ease-out' },
        );
      }
    },
    [clickBill, motionMinimal],
  );

  const collectGoldenAt = useCallback(
    (origin?: PointOrigin) => {
      const stage = stageRef.current;
      const stageRect = stage?.getBoundingClientRect();
      const goldenRect = goldenRef.current?.getBoundingClientRect();
      let x = 0;
      let y = 0;
      if (stageRect) {
        if (origin) {
          x = origin.clientX - stageRect.left;
          y = origin.clientY - stageRect.top;
        } else if (goldenRect) {
          x = goldenRect.left - stageRect.left + goldenRect.width / 2;
          y = goldenRect.top - stageRect.top + goldenRect.height / 2;
        }
      }
      const buffType = collectGolden();
      if (!buffType) return;
      fxRef.current?.emitGoldenCollect(x, y);
      fxRef.current?.emitBuff(buffType);
    },
    [collectGolden],
  );

  // Global shortcuts: Space only with no interactive control focused, and G
  // for an active Golden Bill. Modals block both.
  useEffect(() => {
    if (blocked) {
      setPressed(false);
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const active = document.activeElement;

      if (event.key.toLowerCase() === 'g') {
        if (isEditableElement(active)) return;
        if (state.goldenBill.phase !== 'visible') return;
        event.preventDefault();
        collectGoldenAt();
        return;
      }

      if (event.code === 'Space' || event.key === ' ') {
        if (active && active.closest('button, a, input, select, textarea, [role="button"], [role="tab"], [role="radio"], [role="slider"], [tabindex]')) {
          return;
        }
        if (isEditableElement(active)) return;
        event.preventDefault();
        setPressed(true);
        activate();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ') setPressed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activate, blocked, collectGoldenAt, state.goldenBill.phase]);

  const handleBillPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!event.isPrimary) return;
    setPressed(true);
    activate({ clientX: event.clientX, clientY: event.clientY });
  };

  const handleBillPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (motionMinimal || event.pointerType === 'touch') return;
    const visual = billVisualRef.current;
    if (!visual) return;
    const rect = visual.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.min(1, Math.max(-1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.min(1, Math.max(-1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    visual.style.setProperty('--tilt-x', `${(-ny * 4).toFixed(2)}deg`);
    visual.style.setProperty('--tilt-y', `${(nx * 4).toFixed(2)}deg`);
    visual.style.setProperty('--sheen-x', (nx * 0.5 + 0.5).toFixed(3));
    visual.style.setProperty('--sheen-y', (ny * 0.5 + 0.5).toFixed(3));
  };

  const handleBillKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (event.repeat) return;
    setPressed(true);
    activate();
  };

  const handleBillKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      setPressed(false);
    }
  };

  const stageStyle = {
    '--streak-ratio': streakRatio,
  } as CSSProperties;

  const billButtonStyle = {
    '--streak-ratio': streakRatio,
  } as CSSProperties;

  const goldenStyle = {
    left: `clamp(42px, ${(golden.x * 100).toFixed(2)}%, calc(100% - 42px))`,
    top: `clamp(29px, ${(golden.y * 100).toFixed(2)}%, calc(100% - 29px))`,
    '--golden-frac': Math.max(0, Math.min(1, golden.secondsLeft / GOLDEN_VISIBLE_SECONDS)),
  } as CSSProperties;

  return (
    <main
      ref={stageRef}
      className={`stage${buff ? ` has-buff has-buff--${buff.id}` : ''}${isFresh ? ' stage--fresh' : ''}`}
      style={stageStyle}
      aria-label="Clicker stage"
    >
      <div className="buff-slot">
        {buff ? (
          <div className={`buff-banner buff-banner--${buff.id}`} data-testid="buff-banner">
            <Icon name={buff.id === 'cashRush' ? 'flame' : 'trendUp'} size={17} />
            <span className="buff-name">{buff.name}</span>
            <span className="buff-description">{buff.short}</span>
            <span className="buff-countdown" data-testid="buff-countdown">
              {formatCountdown(state.buff.secondsLeft)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="bill-zone">
        <div className="bill-aura" aria-hidden="true" />
        <GuillocheHalo />
        <div
          ref={billVisualRef}
          className={`bill-visual${pressed ? ' is-pressed' : ''}${isFresh ? ' is-nudge' : ''}${streakLevel > 0 ? ' has-streak' : ''}`}
          style={billButtonStyle}
        >
          <span className="bill-float" aria-hidden="true">
            <span className="banknote-shell">
              <Banknote finish={activeFinish} serial={state.serial} />
              <span className="bill-sheen" aria-hidden="true" />
              <span className="bill-rim" aria-hidden="true" />
            </span>
          </span>
          <button
            ref={billRef}
            type="button"
            className="bill-button"
            aria-label={billAriaLabel}
            aria-keyshortcuts="Space Enter"
            data-testid="bill-button"
            data-finish={activeFinish}
            onPointerDown={handleBillPointerDown}
            onPointerMove={handleBillPointerMove}
            onPointerLeave={() => {
              setPressed(false);
              resetTilt();
            }}
            onPointerUp={() => setPressed(false)}
            onPointerCancel={() => setPressed(false)}
            onKeyDown={handleBillKeyDown}
            onKeyUp={handleBillKeyUp}
            onBlur={() => setPressed(false)}
            onClick={(event) => event.preventDefault()}
            onContextMenu={(event) => event.preventDefault()}
            draggable={false}
          />
        </div>
      </div>

      {goldenVisible ? (
        <button
          ref={goldenRef}
          type="button"
          className="golden-bill"
          style={goldenStyle}
          aria-label={`Golden Bill. ${formatCountdown(golden.secondsLeft)} left. Collect it for a surprise temporary boost.`}
          aria-keyshortcuts="G"
          data-testid="golden-bill"
          onClick={(event) => {
            event.stopPropagation();
            collectGoldenAt(event.detail === 0 ? undefined : { clientX: event.clientX, clientY: event.clientY });
          }}
        >
          <span className="golden-bill-ring">
            <span className="golden-bill-inner">
              <GoldenBillArt className="golden-bill-art" />
            </span>
          </span>
          <span className="golden-timer">{formatCountdown(golden.secondsLeft)}</span>
        </button>
      ) : null}

      <div className="stage-footer">
        <div
          className={`hot-streak${streakLevel > 0 ? ' is-active' : ''}`}
          title="Click again within 1.3 seconds to climb. Each level adds +5% to click core, up to ×2.00."
          aria-label={`Hot Streak level ${streakLevel} of ${STREAK_MAX_LEVEL}. Next click bonus ${formatMultiplier(streakMultiplier)}.`}
          data-testid="hot-streak"
        >
          <div className="hot-streak-top">
            <Icon name="flame" size={15} />
            <span className="hot-streak-label">Hot Streak</span>
            <span className="hot-streak-mult" data-testid="hot-streak-mult">
              {formatMultiplier(streakMultiplier)}
            </span>
            <span className="hot-streak-level">
              Lv {streakLevel}/{STREAK_MAX_LEVEL}
            </span>
          </div>
          <div className="hot-streak-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${streakRatio})` }} />
          </div>
        </div>
        <p className="input-hint">
          <Icon name="cursorClick" size={15} />
          <span>{coarsePointer ? 'Tap the bill' : 'Click or press Space'}</span>
        </p>
      </div>

      <EffectsCanvas ref={fxRef} minimal={motionMinimal} />
    </main>
  );
}
