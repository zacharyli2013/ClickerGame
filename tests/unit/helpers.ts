import { createInitialState } from '../../src/game/engine';
import type { GameState } from '../../src/game/types';

export const NOW = 1_800_000_000_000;

export function makeState(mutator?: (state: GameState) => void, now: number = NOW): GameState {
  const state = createInitialState(now, () => 0.5);
  mutator?.(state);
  return state;
}

export function sequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[Math.min(index, values.length - 1)] ?? 0.5;
    index += 1;
    return value;
  };
}
