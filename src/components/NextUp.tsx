import { formatMoney, formatMoneyCeil } from '../game/format';
import { getNextUp as getSuggestion } from '../game/engine';
import type { NextUpSuggestion } from '../game/types';
import { useGame } from '../state/GameContext';
import { CLICK_UPGRADE_ICONS, GENERATOR_ICONS, Icon, type IconName } from './Icon';

interface NextUpProps {
  onShow(suggestion: NextUpSuggestion): void;
  onOpenHelp(): void;
}

function suggestionIcon(suggestion: NextUpSuggestion): IconName {
  if (suggestion.kind === 'firstClick') return 'cursorClick';
  if (suggestion.kind === 'ipoReady' || suggestion.kind === 'ipoProgress') return 'ticket';
  if (suggestion.targetId && suggestion.targetId in GENERATOR_ICONS) {
    return GENERATOR_ICONS[suggestion.targetId as keyof typeof GENERATOR_ICONS];
  }
  if (suggestion.targetId && suggestion.targetId in CLICK_UPGRADE_ICONS) {
    return CLICK_UPGRADE_ICONS[suggestion.targetId as keyof typeof CLICK_UPGRADE_ICONS];
  }
  if (suggestion.targetId === 'operationsTeam') return 'team';
  return 'sparkle';
}

function progressCopy(suggestion: NextUpSuggestion): string {
  const current = suggestion.current ?? 0;
  const target = suggestion.target ?? 0;
  if (suggestion.kind === 'ipoProgress') {
    return `${formatMoney(current)} / ${formatMoney(target)} this run`;
  }
  if (suggestion.kind === 'ipoReady') {
    return `${formatMoney(current)} earned this run`;
  }
  if (suggestion.kind === 'buy') {
    return `${formatMoneyCeil(target)} ready`;
  }
  return `${formatMoney(current)} / ${formatMoneyCeil(target)}`;
}

export function NextUp({ onShow, onOpenHelp }: NextUpProps) {
  const { state } = useGame();
  const suggestion = getSuggestion(state);
  const showProgress = suggestion.progress !== null && suggestion.kind !== 'firstClick';
  const copy = progressCopy(suggestion);
  const percent = Math.round((suggestion.progress ?? 0) * 100);
  const actionLabel = suggestion.action === 'ipo' ? 'Review IPO' : 'Show';

  return (
    <section className={`next-up next-up--${suggestion.kind}`} aria-label="Next up">
      <div className="next-up-icon" aria-hidden="true">
        <Icon name={suggestionIcon(suggestion)} size={21} />
      </div>
      <div className="next-up-main">
        <div className="next-up-heading">
          <span className="eyebrow">Next up</span>
          <p className="next-up-headline" data-testid="next-up-headline">
            {suggestion.headline}
          </p>
        </div>
        {showProgress ? (
          <div className="next-up-progress-row">
            <div
              className="progress-track next-up-track"
              role="progressbar"
              aria-label="Progress toward the next goal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={copy}
            >
              <span className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
            <span className="next-up-values" data-testid="next-up-values">
              {copy}
            </span>
          </div>
        ) : null}
      </div>
      <div className="next-up-actions">
        {suggestion.action ? (
          <button
            type="button"
            className={`button next-up-action${suggestion.action === 'ipo' ? ' button--ipo' : ' button--soft'}`}
            onClick={() => onShow(suggestion)}
            data-testid="next-up-action"
          >
            <Icon name={suggestion.action === 'ipo' ? 'ticket' : 'arrowRight'} size={17} />
            <span>{actionLabel}</span>
          </button>
        ) : null}
        <button
          type="button"
          className="icon-button next-up-help"
          aria-label="How to play"
          title="How to play"
          onClick={onOpenHelp}
        >
          <Icon name="help" size={19} />
        </button>
      </div>
    </section>
  );
}
