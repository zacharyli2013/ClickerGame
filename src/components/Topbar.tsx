import { useEffect, useRef } from 'react';
import { audio } from '../audio/AudioEngine';
import { clickBase, liveAutoRate } from '../game/economy';
import { formatMoney, formatMoneyExact, formatRate, formatRateExact } from '../game/format';
import { useGame } from '../state/GameContext';
import { BuckMark, Icon } from './Icon';

interface TopbarProps {
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export function Topbar({ onOpenStats, onOpenSettings }: TopbarProps) {
  const { state, toggleMute, motionMinimal } = useGame();
  const headerRef = useRef<HTMLElement | null>(null);
  const cashRef = useRef<HTMLSpanElement | null>(null);
  const previousClicksRef = useRef(state.clicks);

  const liveRate = liveAutoRate(state);
  const expectedClick = clickBase(state);
  const muted = state.settings.muted;

  useEffect(() => {
    if (previousClicksRef.current === state.clicks) return;
    previousClicksRef.current = state.clicks;
    if (motionMinimal) return;
    const node = cashRef.current;
    if (!node || typeof node.animate !== 'function') return;
    node.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.045)', offset: 0.32 },
        { transform: 'scale(1)' },
      ],
      { duration: 190, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }, [state.clicks, motionMinimal]);

  // Publish the real header height so overlay positioning (toasts) never has
  // to guess at the two-row mobile header's height or safe-area padding.
  useEffect(() => {
    const node = headerRef.current;
    if (!node) return undefined;
    const update = () => {
      document.documentElement.style.setProperty(
        '--topbar-actual-height',
        `${Math.round(node.getBoundingClientRect().height)}px`,
      );
    };
    update();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(node);
    } else {
      window.addEventListener('resize', update);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const openStats = () => {
    audio.play('ui');
    onOpenStats();
  };
  const openSettings = () => {
    audio.play('ui');
    onOpenSettings();
  };

  return (
    <header className="topbar" ref={headerRef}>
      <div className="brand" aria-label="Money Clicker. In clicks we trust.">
        <BuckMark size={42} className="brand-mark" />
        <div className="brand-copy">
          <h1 className="brand-name">Money Clicker</h1>
          <span className="brand-tag">Treasury Arcade</span>
        </div>
      </div>

      <div className="score-block" aria-label={`Cash on hand ${formatMoneyExact(state.cash)}`}>
        <span className="score-label">Cash on hand</span>
        <div className="score-line">
          <span
            ref={cashRef}
            className="cash-value"
            title={formatMoneyExact(state.cash)}
            data-testid="cash-value"
          >
            {formatMoney(state.cash)}
          </span>
          <div className="score-subline">
            <span className="score-rate" title={`${formatRateExact(liveRate)} live automatic income`}>
              +{formatRate(liveRate)}
            </span>
            <span className="score-dot" aria-hidden="true">
              ·
            </span>
            <span
              className="score-click"
              title={`${formatMoneyExact(expectedClick)} expected per click before a critical hit`}
            >
              +{formatMoney(expectedClick)}/click
            </span>
          </div>
        </div>
      </div>

      <div className="header-actions" role="group" aria-label="Game controls">
        <button
          type="button"
          className={`icon-button header-icon${muted ? ' is-muted' : ''}`}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          aria-pressed={muted}
          title={muted ? 'Unmute sound' : 'Mute sound'}
          onClick={toggleMute}
          data-testid="mute-button"
        >
          <Icon name={muted ? 'mute' : 'volume'} size={21} />
        </button>
        <button
          type="button"
          className="icon-button header-icon"
          aria-label="Stats and achievements"
          aria-haspopup="dialog"
          title="Stats and achievements"
          onClick={openStats}
          data-testid="stats-button"
        >
          <Icon name="stats" size={21} />
        </button>
        <button
          type="button"
          className="icon-button header-icon"
          aria-label="Settings"
          aria-haspopup="dialog"
          title="Settings"
          onClick={openSettings}
          data-testid="settings-button"
        >
          <Icon name="settings" size={21} />
        </button>
      </div>
    </header>
  );
}
