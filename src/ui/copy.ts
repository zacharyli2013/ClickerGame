import type { AutoUpgradeId, ClickUpgradeId } from '../game/types';
import { formatMoneyExact, formatPercent } from '../game/format';

export interface EffectCopy {
  current: string;
  next: string | null;
}

function plainTimes(value: number): string {
  return `×${Number.isInteger(value) ? value.toLocaleString('en-US') : value.toFixed(2)}`;
}

/** Effect copy for an upgrade, showing the current level and one level ahead. */
export function clickUpgradeEffectCopy(
  id: ClickUpgradeId,
  level: number,
  maxLevel: number,
): EffectCopy {
  const hasNext = level < maxLevel;
  switch (id) {
    case 'firmHandshake':
      return {
        current: `+${formatMoneyExact(1 + level)} per click`,
        next: hasNext ? `+${formatMoneyExact(1 + level + 1)} per click` : null,
      };
    case 'luckyPenny':
      return {
        current: `Crit chance ${formatPercent(0.04 * level)}`,
        next: hasNext ? `Crit chance ${formatPercent(0.04 * (level + 1))}` : null,
      };
    case 'powerSuit':
      return {
        current: `Click core ${plainTimes(2 ** level)}`,
        next: hasNext ? `Click core ${plainTimes(2 ** (level + 1))}` : null,
      };
    case 'doubleDown':
      return {
        current: `Crit payout ${plainTimes(10 * 2 ** level)}`,
        next: hasNext ? `Crit payout ${plainTimes(10 * 2 ** (level + 1))}` : null,
      };
    case 'delegation':
      return {
        current: `Clicks add ${formatPercent(level * 0.05)} of $/sec`,
        next: hasNext ? `Clicks add ${formatPercent((level + 1) * 0.05)} of $/sec` : null,
      };
  }
}

export function autoUpgradeEffectCopy(id: AutoUpgradeId, level: number, maxLevel: number): EffectCopy {
  void id;
  const hasNext = level < maxLevel;
  return {
    current: `All auto income ${plainTimes(1 + 0.25 * level)}`,
    next: hasNext ? `All auto income ${plainTimes(1 + 0.25 * (level + 1))}` : null,
  };
}
