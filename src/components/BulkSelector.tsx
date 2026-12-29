import { useGame } from '../state/GameContext';
import type { BulkMode } from '../game/types';

const OPTIONS: Array<{ value: BulkMode; label: string; title: string }> = [
  { value: 1, label: '×1', title: 'Buy one level at a time' },
  { value: 10, label: '×10', title: 'Buy ten levels, or all remaining levels if fewer than ten' },
  { value: 'max', label: 'Max', title: 'Buy the largest amount you can afford' },
];

export function BulkSelector() {
  const { state, setBulk } = useGame();
  return (
    <div className="bulk-selector" role="group" aria-label="Buy amount">
      {OPTIONS.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          className={`bulk-option${state.settings.bulk === option.value ? ' is-active' : ''}`}
          aria-pressed={state.settings.bulk === option.value}
          title={option.title}
          onClick={() => setBulk(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
