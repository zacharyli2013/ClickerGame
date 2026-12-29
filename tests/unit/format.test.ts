import { describe, expect, it } from 'vitest';
import {
  formatCountdown,
  formatDuration,
  formatMoney,
  formatMoneyCeil,
  formatMoneyExact,
  formatMultiplier,
  formatPercent,
  formatRate,
  formatWhole,
} from '../../src/game/format';

describe('money formatting', () => {
  it('uses cents below $1,000 and truncates rather than rounding up', () => {
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(0.999)).toBe('$0.99');
    expect(formatMoney(1)).toBe('$1.00');
    expect(formatMoney(1.055)).toBe('$1.05');
    expect(formatMoney(999.999)).toBe('$999.99');
  });

  it('uses whole grouped dollars from $1,000 to $999,999', () => {
    expect(formatMoney(999.9999)).toBe('$999.99');
    expect(formatMoney(1_000)).toBe('$1,000');
    expect(formatMoney(1_284.99)).toBe('$1,284');
    expect(formatMoney(999_999.99)).toBe('$999,999');
  });

  it('uses the shared compact suffix table from $1M', () => {
    expect(formatMoney(1_000_000)).toBe('$1.00M');
    expect(formatMoney(1_234_567)).toBe('$1.23M');
    expect(formatMoney(999_999_999)).toBe('$999.99M');
    expect(formatMoney(1_000_000_000)).toBe('$1.00B');
    expect(formatMoney(1e12)).toBe('$1.00T');
    expect(formatMoney(1e15)).toBe('$1.00Qa');
    expect(formatMoney(1e18)).toBe('$1.00Qi');
    expect(formatMoney(1e21)).toBe('$1.00Sx');
    expect(formatMoney(1e24)).toBe('$1.00Sp');
    expect(formatMoney(1e27)).toBe('$1.00Oc');
    expect(formatMoney(1e30)).toBe('$1.00No');
    expect(formatMoney(1e33)).toBe('$1.00Dc');
  });

  it('switches to floored scientific notation at 1e36', () => {
    expect(formatMoney(1e36)).toBe('$1.00e+36');
    expect(formatMoney(1.239e38)).toBe('$1.23e+38');
    expect(formatMoney(9.999e35)).toBe('$999.90Dc');
  });

  it('rounds costs up at the displayed precision', () => {
    expect(formatMoneyCeil(1.001)).toBe('$1.01');
    expect(formatMoneyCeil(999.99)).toBe('$999.99');
    expect(formatMoneyCeil(1000.01)).toBe('$1,001');
    expect(formatMoneyCeil(1_000_000.1)).toBe('$1.01M');
    expect(formatMoneyCeil(999_999_999)).toBe('$1.00B');
    expect(formatMoneyCeil(1.0001e36)).toBe('$1.01e+36');
  });

  it('keeps an exact, grouped representation for tooltips', () => {
    expect(formatMoneyExact(1234.5)).toBe('$1,234.50');
    expect(formatMoneyExact(1_234_567_890.12)).toBe('$1,234,567,890.12');
    expect(formatMoneyExact(0)).toBe('$0.00');
  });

  it('formats rates with the same table', () => {
    expect(formatRate(4.8)).toBe('$4.80/s');
    expect(formatRate(1_000_000)).toBe('$1.00M/s');
  });
});

describe('other formatters', () => {
  it('formats time as readable units, never raw large seconds', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(45.9)).toBe('45s');
    expect(formatDuration(60)).toBe('1m 0s');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(3600)).toBe('1h 0m');
    expect(formatDuration(8040)).toBe('2h 14m');
    expect(formatDuration(10 * 3600 + 22 * 60 + 9)).toBe('10h 22m');
  });

  it('formats countdowns, multipliers, percentages, and whole numbers', () => {
    expect(formatCountdown(9.44)).toBe('9.4s');
    expect(formatMultiplier(1.35)).toBe('×1.35');
    expect(formatPercent(0.04)).toBe('4%');
    expect(formatPercent(0.0499, 1)).toBe('4.9%');
    expect(formatWhole(12_345.99)).toBe('12,345');
  });
});
