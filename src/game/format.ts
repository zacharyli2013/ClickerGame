const COMPACT_SUFFIXES = ['M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'] as const;
const SCIENTIFIC_AT = 1e36;

function normalize(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

function signFor(value: number): string {
  return value < 0 ? '-' : '';
}

function compactTier(abs: number): number {
  // 6 -> 2 (M), 9 -> 3 (B), ... but keep values below 1,000,000 out of compact mode.
  const exponent = Math.floor(Math.log10(abs) + 1e-12);
  return Math.max(2, Math.floor(exponent / 3));
}

function truncateToHundredths(scaled: number): number {
  return Math.floor(scaled * 100 + 1e-9);
}

function ceilToHundredths(scaled: number): number {
  return Math.ceil(scaled * 100 - 1e-9);
}

function formatScientific(abs: number, ceiling: boolean): string {
  let exponent = Math.floor(Math.log10(abs) + 1e-12);
  let scaled = abs / 10 ** exponent;
  let hundredths = ceiling ? ceilToHundredths(scaled) : truncateToHundredths(scaled);
  if (hundredths >= 100000) {
    exponent += 1;
    scaled = abs / 10 ** exponent;
    hundredths = ceiling ? ceilToHundredths(scaled) : truncateToHundredths(scaled);
  }
  return `${(hundredths / 100).toFixed(2)}e+${exponent}`;
}

function formatCompact(abs: number, ceiling: boolean): string {
  let tier = compactTier(abs);
  let scaled = abs / 1000 ** tier;
  let hundredths = ceiling ? ceilToHundredths(scaled) : truncateToHundredths(scaled);

  // A ceiling can nudge $999.999M to $1,000.00M. Roll into the next suffix.
  while (hundredths >= 100000 && tier < COMPACT_SUFFIXES.length + 1) {
    tier += 1;
    if (tier > COMPACT_SUFFIXES.length + 1) break;
    scaled = abs / 1000 ** tier;
    hundredths = ceiling ? ceilToHundredths(scaled) : truncateToHundredths(scaled);
  }

  const suffix = COMPACT_SUFFIXES[tier - 2];
  if (!suffix) return formatScientific(abs, ceiling);
  return `${(hundredths / 100).toFixed(2)}${suffix}`;
}

/**
 * Money for balances, payouts, and rates. Values are truncated at the displayed
 * precision so the HUD never shows money the player has not earned.
 */
export function formatMoney(value: number): string {
  const sign = signFor(value);
  const abs = normalize(Math.abs(value));
  if (abs < 1000) {
    const hundredths = truncateToHundredths(abs);
    return `${sign}$${(hundredths / 100).toFixed(2)}`;
  }
  if (abs < 1_000_000) {
    return `${sign}$${Math.floor(abs + 1e-9).toLocaleString('en-US')}`;
  }
  if (abs >= SCIENTIFIC_AT) {
    return `${sign}$${formatScientific(abs, false)}`;
  }
  return `${sign}$${formatCompact(abs, false)}`;
}

/**
 * Money for costs. Values are rounded up at the displayed precision so a shown
 * price is never lower than the real deduction.
 */
export function formatMoneyCeil(value: number): string {
  const sign = signFor(value);
  const abs = normalize(Math.abs(value));
  if (abs < 1000) {
    const hundredths = ceilToHundredths(abs);
    return `${sign}$${(hundredths / 100).toFixed(2)}`;
  }
  if (abs < 1_000_000) {
    return `${sign}$${Math.ceil(abs - 1e-9).toLocaleString('en-US')}`;
  }
  if (abs >= SCIENTIFIC_AT) {
    return `${sign}$${formatScientific(abs, true)}`;
  }
  return `${sign}$${formatCompact(abs, true)}`;
}

/**
 * Exact, grouped value for tooltips, accessible labels, and confirmations.
 * Keeps up to two decimals and never abbreviates with a suffix.
 */
export function formatMoneyExact(value: number): string {
  if (!Number.isFinite(value)) return '$0.00';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const body = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}$${body}`;
}

export function formatRate(value: number): string {
  return `${formatMoney(value)}/s`;
}

export function formatRateExact(value: number): string {
  return `${formatMoneyExact(value)}/s`;
}

export function formatMultiplier(multiplier: number, digits = 2): string {
  return `×${multiplier.toFixed(digits)}`;
}

export function formatPercent(fraction: number, digits = 0): string {
  if (!Number.isFinite(fraction) || fraction <= 0) return '0%';
  const factor = 10 ** digits;
  const value = Math.floor(fraction * 100 * factor + 1e-9) / factor;
  return `${value.toFixed(digits)}%`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  return `${safe.toFixed(1)}s`;
}

export function formatWhole(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.floor(Math.max(0, value)).toLocaleString('en-US');
}

export function formatSerial(serial: string): string {
  return serial.toUpperCase();
}
