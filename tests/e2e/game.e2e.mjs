import { chromium, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:5173/';
const CDP_URL = process.env.CDP_URL ?? '';
const SAVE_KEY = 'money-clicker-save-v1';
const BACKUP_KEY = 'money-clicker-save-backup-v1';
const ARTIFACT_DIR = 'artifacts';
const HOUR_MS = 3_600_000;

mkdirSync(ARTIFACT_DIR, { recursive: true });

const GENERATOR_IDS = [
  'piggy',
  'lemonade',
  'cornerStore',
  'vending',
  'laundromat',
  'hedgeFund',
  'moneyPrinter',
  'offshore',
  'centralBank',
  'theMint',
  'fortune500',
  'globalReserve',
];
const CLICK_IDS = ['firmHandshake', 'luckyPenny', 'powerSuit', 'doubleDown', 'delegation'];

function makeSave(overrides = {}) {
  const now = Date.now();
  const base = {
    version: 1,
    savedAt: now,
    cash: 0,
    runEarnings: 0,
    lifetimeEarnings: 0,
    shares: 0,
    ipos: 0,
    clicks: 0,
    playSeconds: 0,
    levels: {
      generators: Object.fromEntries(GENERATOR_IDS.map((id) => [id, 0])),
      click: Object.fromEntries(CLICK_IDS.map((id) => [id, 0])),
      auto: { operationsTeam: 0 },
    },
    hotStreak: { level: 0, secondsLeft: 0 },
    buff: { type: null, secondsLeft: 0 },
    goldenBill: { phase: 'hidden', spawnIn: 50, x: 0.5, y: 0.14, secondsLeft: 0 },
    achievements: {},
    stats: {
      crits: 0,
      bestStreak: 0,
      goldenBills: 0,
      bestRate: 0,
      largestClick: 0,
      awayEarnings: 0,
    },
    billStyle: 'auto',
    serial: 'MC-123456',
    settings: { muted: true, sfx: 0.7, music: 0.2, motion: 'full', bulk: 1 },
  };
  return {
    ...base,
    ...overrides,
    levels: {
      generators: { ...base.levels.generators, ...(overrides.levels?.generators ?? {}) },
      click: { ...base.levels.click, ...(overrides.levels?.click ?? {}) },
      auto: { ...base.levels.auto, ...(overrides.levels?.auto ?? {}) },
    },
    hotStreak: { ...base.hotStreak, ...(overrides.hotStreak ?? {}) },
    buff: { ...base.buff, ...(overrides.buff ?? {}) },
    goldenBill: { ...base.goldenBill, ...(overrides.goldenBill ?? {}) },
    stats: { ...base.stats, ...(overrides.stats ?? {}) },
    settings: { ...base.settings, ...(overrides.settings ?? {}) },
    achievements: { ...(overrides.achievements ?? {}) },
  };
}

let browser;
let launchedHere = false;
if (CDP_URL) {
  browser = await chromium.connectOverCDP(CDP_URL);
} else {
  if (process.env.PW_CHANNEL) {
    browser = await chromium.launch({ channel: process.env.PW_CHANNEL, headless: true });
  } else {
    try {
      browser = await chromium.launch({ headless: true });
    } catch (bundledBrowserError) {
      try {
        browser = await chromium.launch({ channel: 'chrome', headless: true });
      } catch {
        throw bundledBrowserError;
      }
    }
  }
  launchedHere = true;
}

let passed = 0;
const failures = [];
const usedContexts = new Set();

async function openPage(save = null, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  usedContexts.add(context);
  // Seed exactly once per tab, before any app script runs. The sessionStorage
  // guard keeps reloads from overwriting progress made during the test.
  await context.addInitScript(
    ({ saveData, saveKey }) => {
      try {
        if (sessionStorage.getItem('__mc_e2e_seeded') === '1') return;
        localStorage.clear();
        if (saveData) localStorage.setItem(saveKey, JSON.stringify(saveData));
        sessionStorage.setItem('__mc_e2e_seeded', '1');
      } catch {
        // about:blank and other opaque origins have no storage access.
      }
    },
    { saveData: save, saveKey: SAVE_KEY },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    const websocketBase = BASE_URL.replace(/^http/, 'ws');
    if (
      !url.startsWith(BASE_URL) &&
      !url.startsWith(websocketBase) &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      errors.push(`third-party request: ${url}`);
    }
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-testid="bill-button"]')).toBeVisible();
  return { context, page, errors };
}

async function openRawPage(rawPrimary, rawBackup, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  usedContexts.add(context);
  await context.addInitScript(
    ({ primary, backup, saveKey, backupKey }) => {
      try {
        if (sessionStorage.getItem('__mc_e2e_seeded') === '1') return;
        localStorage.clear();
        if (primary !== null) localStorage.setItem(saveKey, primary);
        if (backup !== null) localStorage.setItem(backupKey, backup);
        sessionStorage.setItem('__mc_e2e_seeded', '1');
      } catch {
        // about:blank and other opaque origins have no storage access.
      }
    },
    { primary: rawPrimary, backup: rawBackup, saveKey: SAVE_KEY, backupKey: BACKUP_KEY },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    const websocketBase = BASE_URL.replace(/^http/, 'ws');
    if (
      !url.startsWith(BASE_URL) &&
      !url.startsWith(websocketBase) &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      errors.push(`third-party request: ${url}`);
    }
  });
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await expect(page.locator('[data-testid="bill-button"]')).toBeVisible();
  return { context, page, errors };
}

async function closePage(context) {
  usedContexts.delete(context);
  await context.close();
}

async function readSave(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, SAVE_KEY);
}

async function billPoint(page) {
  const box = await page.locator('[data-testid="bill-button"]').boundingBox();
  if (!box) throw new Error('Bill is not visible.');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function clickBill(page, times = 1, delayMs = 0) {
  const point = await billPoint(page);
  for (let index = 0; index < times; index += 1) {
    await page.mouse.click(point.x, point.y);
    if (delayMs > 0) await page.waitForTimeout(delayMs);
  }
}

async function screenshot(page, name) {
  await page.screenshot({ path: `${ARTIFACT_DIR}/${name}.png` });
}

function expectNoErrors(errors) {
  expect(errors, `Browser errors:\n${errors.join('\n')}`).toEqual([]);
}

async function test(name, fn) {
  const started = Date.now();
  try {
    await fn();
    passed += 1;
    console.log(`PASS ${name} (${Date.now() - started}ms)`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`FAIL ${name}\n  ${String(error?.message ?? error).split('\n').join('\n  ')}`);
  }
  for (const context of [...usedContexts]) {
    try {
      await context.close();
    } catch {
      // Best-effort cleanup after a failed assertion.
    }
    usedContexts.delete(context);
  }
}

// ---------------------------------------------------------------------------

await test('first click pays exactly $1.00; Hot Streak builds, caps, and decays', async () => {
  const { context, page, errors } = await openPage();
  try {
    const cash = page.locator('[data-testid="cash-value"]');
    const mult = page.locator('[data-testid="hot-streak-mult"]');
    const nextHeadline = page.locator('[data-testid="next-up-headline"]');
    const nextValues = page.locator('[data-testid="next-up-values"]');
    await expect(cash).toHaveText('$0.00');
    await expect(mult).toHaveText('×1.00');
    await expect(nextHeadline).toHaveText('Click the bill to earn your first dollar.');

    await clickBill(page);
    await expect(cash).toHaveText('$1.00');
    await expect(mult).toHaveText('×1.05');
    await expect(page.locator('.hot-streak-level')).toHaveText('Lv 1/20');
    await expect(nextHeadline).toHaveText('Save for a Piggy Bank');
    await expect(nextValues).toHaveText('$1.00 / $15.00');

    await clickBill(page);
    await expect(cash).toHaveText('$2.05');
    await expect(mult).toHaveText('×1.10');

    await page.waitForTimeout(1500);
    await expect(cash).toHaveText('$2.05');
    await expect(mult).toHaveText('×1.00');
    await expect(page.locator('.hot-streak-level')).toHaveText('Lv 0/20');

    await clickBill(page);
    await expect(cash).toHaveText('$3.05');
    await expect(mult).toHaveText('×1.05');

    await clickBill(page, 25);
    await expect(mult).toHaveText('×2.00');
    await expect(page.locator('.hot-streak-level')).toHaveText('Lv 20/20');
    await screenshot(page, 'e2e-streak-cap');

    await page.waitForTimeout(1500);
    await expect(mult).toHaveText('×1.00');
    await expect(page.locator('.hot-streak-level')).toHaveText('Lv 0/20');
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('buying a Piggy Bank and Firm Handshake gives receipts and survives a reload', async () => {
  const { context, page, errors } = await openPage();
  try {
    const cash = page.locator('[data-testid="cash-value"]');
    await clickBill(page, 25);
    const buyPiggy = page.locator('[data-testid="buy-piggy"]');
    await expect(buyPiggy).toBeEnabled();
    await buyPiggy.click();
    await expect(page.locator('[data-testid="card-piggy"] .owned-badge')).toHaveText('1 owned');
    await expect(page.locator('.score-rate')).toHaveText('+$0.20/s');
    const piggyReceipt = page.locator('.receipt-toast').last();
    await expect(piggyReceipt).toContainText('Paid $15.00');
    await expect(piggyReceipt).toContainText('Piggy Bank ×1');

    await clickBill(page, 5);
    await page.locator('[data-testid="tab-boost"]').click();
    const buyHandshake = page.locator('[data-testid="buy-firmHandshake"]');
    await expect(buyHandshake).toBeEnabled();
    await buyHandshake.click();
    await expect(page.locator('[data-testid="card-firmHandshake"] .owned-badge')).toHaveText('Lv 1 / 20');
    await expect(page.locator('.receipt-toast').last()).toContainText('Paid $25.00');
    await expect(page.locator('[data-testid="card-firmHandshake"]')).toContainText('+$2.00 per click');

    const saved = await readSave(page);
    expect(saved.levels.generators.piggy).toBe(1);
    expect(saved.levels.click.firmHandshake).toBe(1);
    expect(saved.cash).toBeGreaterThan(0);
    expect(typeof saved.achievements.firstInvestment).toBe('number');
    expect(await page.evaluate((key) => localStorage.getItem(key), BACKUP_KEY)).not.toBeNull();

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="bill-button"]')).toBeVisible();
    await expect(page.locator('[data-testid="cash-value"]')).not.toHaveText('$0.00');
    await expect(page.locator('.score-rate')).toHaveText('+$0.20/s');
    await expect(page.locator('[data-testid="card-piggy"] .owned-badge')).toHaveText('1 owned');
    await page.locator('[data-testid="tab-boost"]').click();
    await expect(page.locator('[data-testid="card-firmHandshake"] .owned-badge')).toHaveText('Lv 1 / 20');
    await screenshot(page, 'e2e-midgame-desktop');
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('Next Up Show opens the right tab and highlights the target without buying', async () => {
  const { context, page, errors } = await openPage(
    makeSave({ clicks: 1, cash: 20, runEarnings: 20, lifetimeEarnings: 20 }),
  );
  try {
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Buy a Piggy Bank');
    await expect(page.locator('[data-testid="next-up-action"]')).toContainText('Show');
    await page.locator('[data-testid="tab-boost"]').click();
    await page.locator('[data-testid="next-up-action"]').click();
    await expect(page.locator('[data-testid="tab-auto"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-testid="card-piggy"]')).toHaveClass(/is-highlighted/);
    await expect(page.locator('[data-testid="card-piggy"] .owned-badge')).toHaveText('0 owned');
    expect((await readSave(page)).cash).toBeCloseTo(20, 1);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('bulk ×10 and Max buy the quoted quantity, respect caps, and show Maxed', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      clicks: 5,
      cash: 1_000_000_000_000,
      runEarnings: 1_000_000_000,
      lifetimeEarnings: 1_000_000_000_000,
      levels: { generators: { piggy: 8 } },
    }),
  );
  try {
    const piggy = page.locator('[data-testid="card-piggy"]');
    await expect(piggy.locator('.owned-badge')).toHaveText('8 owned');
    await page.locator('.bulk-option', { hasText: '×10' }).click();
    const buyPiggy = page.locator('[data-testid="buy-piggy"]');
    await expect(buyPiggy).toHaveAttribute('data-buy-label', 'Buy ×10');
    await buyPiggy.click();
    await expect(piggy.locator('.owned-badge')).toHaveText('18 owned');
    await page.locator('.bulk-option', { hasText: 'Max' }).click();
    await expect(buyPiggy).toHaveAttribute('data-buy-label', 'Buy Max ×82');
    await buyPiggy.click();
    await expect(piggy.locator('.owned-badge')).toHaveText('100 owned');
    await expect(page.locator('[data-testid="buy-piggy"]')).toHaveCount(0);
    await expect(piggy).toContainText('Maxed');
    const saved = await readSave(page);
    expect(saved.levels.generators.piggy).toBe(100);
    expect(saved.cash).toBeGreaterThan(0);
    expect(saved.cash).toBeLessThan(1_000_000_000_000);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('Golden Bill persists, collects with G, pauses its buff in a modal, and survives reload', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      clicks: 5,
      cash: 500,
      runEarnings: 500,
      lifetimeEarnings: 500,
      levels: { generators: { piggy: 1 } },
      goldenBill: { phase: 'visible', spawnIn: 0, secondsLeft: 8, x: 0.5, y: 0.12 },
    }),
  );
  try {
    const golden = page.locator('[data-testid="golden-bill"]');
    await expect(golden).toBeVisible();
    const beforeReload = await readSave(page);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(golden).toBeVisible();
    await expect(golden).toHaveAttribute('aria-label', /left\. Collect/);
    const afterReload = await readSave(page);
    expect(afterReload.goldenBill.phase).toBe('visible');
    expect(afterReload.goldenBill.secondsLeft).toBeGreaterThan(5);
    expect(afterReload.goldenBill.secondsLeft).toBeLessThanOrEqual(beforeReload.goldenBill.secondsLeft + 0.2);

    // G is ignored while a dialog is open.
    await page.locator('[data-testid="settings-button"]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('g');
    await page.waitForTimeout(350);
    await expect(page.locator('[data-testid="buff-banner"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.keyboard.press('g');
    const banner = page.locator('[data-testid="buff-banner"]');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(/Cash Rush|Bull Run/);
    await expect(golden).toHaveCount(0);
    const saved = await readSave(page);
    expect(saved.stats.goldenBills).toBe(1);
    expect(['cashRush', 'bullRun']).toContain(saved.buff.type);
    expect(saved.goldenBill.phase).toBe('hidden');

    // Buff countdown runs while live, pauses inside a modal, and resumes.
    const countdown = page.locator('[data-testid="buff-countdown"]');
    const first = Number.parseFloat(await countdown.innerText());
    await page.waitForTimeout(600);
    const second = Number.parseFloat(await countdown.innerText());
    expect(second).toBeLessThan(first - 0.25);
    await page.locator('[data-testid="stats-button"]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const pausedAt = Number.parseFloat(await countdown.innerText());
    await page.waitForTimeout(900);
    const stillPaused = Number.parseFloat(await countdown.innerText());
    expect(Math.abs(stillPaused - pausedAt)).toBeLessThan(0.05);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.waitForTimeout(250);
    const resumed = Number.parseFloat(await countdown.innerText());
    expect(resumed).toBeLessThan(pausedAt);

    // Reloading during the buff restores it from remaining live seconds.
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="buff-banner"]')).toBeVisible();
    const afterBuffReload = await readSave(page);
    expect(['cashRush', 'bullRun']).toContain(afterBuffReload.buff.type);
    expect(afterBuffReload.buff.secondsLeft).toBeGreaterThan(0);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('a timed buff ends, clears its banner, and saves the cleared state', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      clicks: 3,
      cash: 100,
      runEarnings: 100,
      lifetimeEarnings: 500,
      levels: { generators: { piggy: 1 } },
      buff: { type: 'cashRush', secondsLeft: 2.2 },
    }),
  );
  try {
    await expect(page.locator('[data-testid="buff-banner"]')).toBeVisible();
    await expect(page.locator('[data-testid="buff-banner"]')).toContainText('Cash Rush');
    await expect(page.locator('[data-testid="buff-banner"]')).toHaveCount(0, { timeout: 4500 });
    await expect(page.locator('.toast').last()).toContainText('Cash Rush ended');
    await expect
      .poll(async () => (await readSave(page)).buff.type)
      .toBeNull();
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('IPO previews shares, resets the run, celebrates, applies the multiplier once, and persists', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      cash: 5000,
      runEarnings: 100_000_000,
      lifetimeEarnings: 100_000_000,
      shares: 10,
      ipos: 1,
      clicks: 10,
      levels: { generators: { piggy: 5 }, click: { firmHandshake: 2 } },
      serial: 'MC-987654',
    }),
  );
  try {
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText("You're ready to go public.");
    await expect(page.locator('[data-testid="next-up-action"]')).toContainText('Review IPO');
    await page.locator('[data-testid="next-up-action"]').click();
    await expect(page.getByRole('heading', { name: 'Take Money Clicker public' })).toBeVisible();
    await expect(page.locator('[data-testid="ipo-shares-gained"]')).toHaveText('+20');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('×1.50');
    await expect(dialog).toContainText('×2.50');
    await expect(dialog).toContainText(/Run earnings at confirmation\$100,000,0\d\d\.\d\d/);
    await expect(dialog).toContainText('floor(10 × √(run ÷ $25M))');
    await screenshot(page, 'e2e-ipo-review');

    await page.locator('[data-testid="ipo-confirm"]').click();
    const celebration = page.locator('[data-testid="celebration"]');
    await expect(celebration).toBeVisible();
    await expect(page.locator('[data-testid="celebration-shares"]')).toHaveText('+20');
    await expect(page.locator('[data-testid="celebration-multiplier"]')).toHaveText('×2.50');
    await screenshot(page, 'e2e-ipo-celebration');

    const during = await readSave(page);
    expect(during.shares).toBe(30);
    expect(during.ipos).toBe(2);
    expect(during.cash).toBe(0);
    expect(during.runEarnings).toBe(0);
    // A second of live income from the seeded Piggy Banks lands before confirm,
    // so lifetime earnings grow slightly while the shares preview stays +20.
    expect(during.lifetimeEarnings).toBeGreaterThanOrEqual(100_000_000);
    expect(during.lifetimeEarnings).toBeLessThan(100_000_010);
    expect(during.clicks).toBe(10);
    expect(during.levels.generators.piggy).toBe(0);
    expect(during.levels.click.firmHandshake).toBe(0);
    expect(typeof during.achievements.goingPublic).toBe('number');
    expect(during.serial).toBe('MC-987654');

    await page.locator('[data-testid="celebration-continue"]').click();
    await expect(page.locator('[data-testid="celebration"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$0.00');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Save for a Piggy Bank');
    await expect(page.locator('[data-testid="ipo-footer"]')).toContainText('30 shares');
    await expect(page.locator('[data-testid="ipo-footer"]')).toContainText('×2.50');

    // New Shares multiplier is applied exactly once to the next click.
    await clickBill(page);
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$2.50');
    await expect(page.locator('[data-testid="hot-streak-mult"]')).toHaveText('×1.05');

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="ipo-footer"]')).toContainText('30 shares');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Save for a Piggy Bank');
    const persisted = await readSave(page);
    expect(persisted.shares).toBe(30);
    expect(persisted.ipos).toBe(2);
    expect(persisted.lifetimeEarnings).toBeGreaterThanOrEqual(100_000_000);
    expect(persisted.lifetimeEarnings).toBeLessThan(100_000_010);
    expect(persisted.cash).toBeGreaterThanOrEqual(2.5);
    expect(persisted.cash).toBeLessThan(4);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('away earnings credit once, show the return modal, and never double-pay after reload', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      savedAt: Date.now() - 2 * HOUR_MS - 50,
      cash: 0,
      runEarnings: 0,
      lifetimeEarnings: 10_000,
      levels: { generators: { piggy: 50 } },
      shares: 20,
      settings: { motion: 'full', muted: true },
    }),
  );
  try {
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The money kept working' })).toBeVisible();
    // Seeded just over two hours ago, so the floored display lands at $360,0xx.
    // The exact $360,000 boundary is pinned by the unit tests.
    await expect(page.locator('[data-testid="away-amount"]')).toHaveText(
      /^\+\$360,0\d\d$/,
      { timeout: 3000 },
    );
    await expect(dialog).toContainText('2h 0m');
    await expect(dialog).toContainText('50%');
    await expect(dialog).toContainText('Already added to your balance and saved');
    await screenshot(page, 'e2e-away-return');

    const credited = await readSave(page);
    expect(credited.cash).toBeGreaterThanOrEqual(360_000);
    expect(credited.cash).toBeLessThan(361_000);
    expect(credited.stats.awayEarnings).toBeCloseTo(credited.cash, 0);
    expect(typeof credited.achievements.idleHands).toBe('number');
    expect(Date.now() - credited.savedAt).toBeLessThan(10_000);

    await page.locator('[data-testid="away-dismiss"]').click();
    await expect(dialog).toHaveCount(0);
    const afterDismiss = await readSave(page);
    expect(afterDismiss.cash).toBeLessThan(361_500);

    await page.waitForTimeout(700);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="bill-button"]')).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.locator('[data-testid="away-amount"]')).toHaveCount(0);
    const afterReload = await readSave(page);
    expect(afterReload.cash).toBeGreaterThanOrEqual(360_000);
    expect(afterReload.cash).toBeLessThan(361_500);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('Settings persists audio/motion/finish choices; typed RESET wipes progress and keeps settings', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      cash: 500,
      runEarnings: 500,
      lifetimeEarnings: 5_000_000,
      clicks: 12,
      ipos: 1,
      shares: 5,
      achievements: { firstBuck: 123, pocketChange: 456 },
      levels: { generators: { piggy: 3 }, click: { firmHandshake: 2 } },
      serial: 'MC-111111',
      settings: { muted: false, sfx: 0.7, music: 0.2, motion: 'auto', bulk: 10 },
    }),
  );
  try {
    await page.locator('[data-testid="settings-button"]').click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    const muteSwitch = page.locator('[data-testid="settings-mute"]');
    await expect(muteSwitch).toHaveAttribute('aria-checked', 'false');
    await muteSwitch.click();
    await expect(muteSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-testid="mute-button"]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#sfx-volume').evaluate((element) => {
      const input = element;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, '35');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(page.locator('output[for="sfx-volume"]')).toHaveText('35%');

    await page.getByText('Minimal', { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'minimal');
    await expect(page.getByText('Minimal motion is active')).toBeVisible();

    await page.locator('.finish-card strong').filter({ hasText: /^Emerald Foil$/ }).click();
    await expect(page.locator('.finish-current strong')).toHaveText('Emerald Foil');
    await expect(page.locator('[data-testid="bill-button"]')).toHaveAttribute('data-finish', 'emerald');
    await screenshot(page, 'e2e-settings');

    await page.locator('[data-testid="open-reset"]').click();
    await expect(page.getByRole('heading', { name: 'Reset progress' })).toBeVisible();
    const input = page.locator('[data-testid="reset-input"]');
    const confirm = page.locator('[data-testid="reset-confirm"]');
    await expect(input).toBeFocused();
    await expect(confirm).toBeDisabled();
    await input.fill('reset');
    await expect(confirm).toBeDisabled();
    await input.fill('RESET');
    await expect(confirm).toBeEnabled();
    await screenshot(page, 'e2e-reset');
    await confirm.click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$0.00');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Click the bill to earn your first dollar.');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'minimal');
    const reset = await readSave(page);
    expect(reset.cash).toBe(0);
    expect(reset.clicks).toBe(0);
    expect(reset.lifetimeEarnings).toBe(0);
    expect(reset.shares).toBe(0);
    expect(reset.ipos).toBe(0);
    expect(reset.achievements).toEqual({});
    expect(reset.billStyle).toBe('auto');
    expect(reset.serial).not.toBe('MC-111111');
    expect(reset.serial).toMatch(/^MC-\d{6}$/);
    expect(reset.settings.muted).toBe(true);
    expect(reset.settings.motion).toBe('minimal');
    expect(reset.settings.bulk).toBe(10);
    expect(reset.settings.sfx).toBeCloseTo(0.35, 2);
    expect(reset.levels.generators.piggy).toBe(0);
    expect(reset.levels.click.firmHandshake).toBe(0);

    await clickBill(page);
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$1.00');
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('system reduced motion with Motion: Auto uses minimal mode', async () => {
  const { context, page, errors } = await openPage(
    makeSave({ clicks: 1, settings: { motion: 'auto', muted: true } }),
    { reducedMotion: 'reduce' },
  );
  try {
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'minimal');
    expect(await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    const billFloat = await page.locator('.bill-float').evaluate((element) => getComputedStyle(element).animationDuration);
    expect(['0.001ms', '1e-06s', '0.000001s']).toContain(billFloat);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('keyboard: Space clicks bill from the page, repeats do not, Enter works, focus is trapped and restored', async () => {
  const fresh = await openPage();
  try {
    const { page, errors } = fresh;
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$1.00');
    await expect(page.locator('[data-testid="hot-streak-mult"]')).toHaveText('×1.05');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Save for a Piggy Bank');

    await page.waitForTimeout(1400);
    await page.evaluate(() => {
      for (let index = 0; index < 6; index += 1) {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: ' ', code: 'Space', repeat: true, bubbles: true, cancelable: true }),
        );
      }
    });
    await page.waitForTimeout(150);
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$1.00');
    await expect(page.locator('[data-testid="hot-streak-mult"]')).toHaveText('×1.00');

    // Help dialog opens from the Next Up strip and closes with Escape.
    await page.locator('.next-up-help').click();
    await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Click a buck');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Stats modal focus trap, Escape, and focus restoration.
    await page.locator('[data-testid="stats-button"]').click();
    await expect(page.getByRole('heading', { name: 'Stats & achievements' })).toBeVisible();
    await expect(page.locator('[data-testid="achievement-count"]')).toContainText('1 / 20');
    await expect(page.locator('[data-testid="achievement-firstBuck"]')).toHaveAttribute('data-unlocked', 'true');
    await expect(page.locator('[data-testid="achievement-trillionaire"]')).toHaveAttribute('data-unlocked', 'false');
    for (let index = 0; index < 18; index += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
      expect(inside).toBe(true);
    }
    await screenshot(page, 'e2e-stats');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? ''))
      .toBe('stats-button');
    expectNoErrors(errors);
  } finally {
    await closePage(fresh.context);
  }

  const seeded = await openPage(makeSave({ clicks: 1, cash: 20, runEarnings: 20, lifetimeEarnings: 20 }));
  try {
    const { page, errors } = seeded;
    const buyPiggy = page.locator('[data-testid="buy-piggy"]');
    await buyPiggy.focus();
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))).toBe('buy-piggy');
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="card-piggy"] .owned-badge')).toHaveText('1 owned');
    await expect(page.locator('[data-testid="hot-streak-mult"]')).toHaveText('×1.00');

    await page.locator('[data-testid="bill-button"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid="hot-streak-mult"]')).toHaveText('×1.05');
    expectNoErrors(errors);
  } finally {
    await closePage(seeded.context);
  }
});

await test('corrupt primary save falls back to the backup and reports recovery', async () => {
  const backupState = makeSave({
    clicks: 7,
    cash: 123.45,
    runEarnings: 123.45,
    lifetimeEarnings: 123.45,
    serial: 'MC-222222',
  });
  const { context, page, errors } = await openRawPage(
    '{ this is not valid json',
    JSON.stringify(backupState),
  );
  try {
    await expect(page.locator('.toast').filter({ hasText: 'Progress recovered' })).toBeVisible();
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$123.45');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Buy a Piggy Bank');
    const recovered = await readSave(page);
    expect(recovered.serial).toBe('MC-222222');
    expect(recovered.clicks).toBe(7);
    expect(recovered.cash).toBeCloseTo(123.45, 1);
    expect(recovered.version).toBe(1);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('crossing a lifetime threshold reveals an item, announces it, and leaves a tab dot until viewed', async () => {
  const { context, page, errors } = await openPage(
    makeSave({
      clicks: 1,
      cash: 0,
      runEarnings: 49.5,
      lifetimeEarnings: 49.5,
      levels: { generators: { piggy: 1 } },
    }),
  );
  try {
    await page.locator('[data-testid="tab-boost"]').click();
    await expect(page.locator('[data-testid="card-lemonade"]')).toHaveCount(0);
    await clickBill(page);
    await expect(page.locator('.toast').filter({ hasText: 'Lemonade Stand unlocked' })).toBeVisible();
    const autoTab = page.locator('[data-testid="tab-auto"]');
    await expect(autoTab.locator('.tab-dot')).toBeVisible();
    await expect(autoTab).toContainText('New items available');
    await autoTab.click();
    await expect(autoTab.locator('.tab-dot')).toHaveCount(0);
    await expect(page.locator('[data-testid="card-lemonade"]')).toBeVisible();
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('mobile bottom sheet, tap-to-click, Show highlight, and responsive layouts work', async () => {
  const mobile = await openPage(null, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    const { page, errors } = mobile;
    await expect(page.locator('.input-hint')).toContainText('Tap the bill');
    const layout = await page.evaluate(() => {
      const bill = document.querySelector('[data-testid="bill-button"]').getBoundingClientRect();
      const sheet = document.querySelector('#the-exchange').getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        billBottom: bill.bottom,
        sheetTop: sheet.top,
        sheetHeight: sheet.height,
        vh: window.innerHeight,
      };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.billBottom).toBeLessThanOrEqual(layout.sheetTop);
    expect(layout.sheetHeight).toBeGreaterThan(layout.vh * 0.34);

    await page.locator('[data-testid="bill-button"]').tap();
    await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$1.00');
    await expect(page.locator('[data-testid="next-up-headline"]')).toHaveText('Save for a Piggy Bank');
    await page.locator('[data-testid="next-up-action"]').tap();
    await expect(page.locator('[data-testid="sheet-handle"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-testid="card-piggy"]')).toHaveClass(/is-highlighted/);
    const expanded = await page.locator('#the-exchange').boundingBox();
    expect(expanded.height).toBeGreaterThan(layout.sheetHeight + 80);
    await screenshot(page, 'e2e-mobile-expanded');
    await page.locator('[data-testid="sheet-handle"]').tap();
    await expect(page.locator('[data-testid="sheet-handle"]')).toHaveAttribute('aria-expanded', 'false');
    expectNoErrors(errors);
  } finally {
    await closePage(mobile.context);
  }

  for (const viewport of [
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'mobile-320', width: 320, height: 568 },
    { name: 'landscape-844', width: 844, height: 390 },
  ]) {
    const { context, page, errors } = await openPage(null, {
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    try {
      const metrics = await page.evaluate(() => {
        const bill = document.querySelector('[data-testid="bill-button"]').getBoundingClientRect();
        const shop = document.querySelector('#the-exchange').getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          bodyOverflowY: document.documentElement.scrollHeight - window.innerHeight,
          billWidth: bill.width,
          billInViewport: bill.left >= 0 && bill.right <= window.innerWidth && bill.top >= 0 && bill.bottom <= window.innerHeight,
          shopInViewport: shop.left >= 0 && shop.right <= window.innerWidth && shop.top >= 0 && shop.bottom <= window.innerHeight,
        };
      });
      expect(metrics.overflow, `${viewport.name} horizontal overlap`).toBeLessThanOrEqual(0);
      expect(metrics.bodyOverflowY, `${viewport.name} vertical body overflow`).toBeLessThanOrEqual(1);
      expect(metrics.billWidth, `${viewport.name} bill too small`).toBeGreaterThanOrEqual(180);
      expect(metrics.billInViewport, `${viewport.name} bill in viewport`).toBe(true);
      expect(metrics.shopInViewport, `${viewport.name} shop in viewport`).toBe(true);
      await page.locator('[data-testid="bill-button"]').tap();
      await expect(page.locator('[data-testid="cash-value"]')).toHaveText('$1.00');
      await screenshot(page, `e2e-${viewport.name}`);
      expectNoErrors(errors);
    } finally {
      await closePage(context);
    }
  }
});

await test('mobile dialogs fit the viewport, scroll internally, and close with Escape', async () => {
  const { context, page, errors } = await openPage(null, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    const assertDialogFits = async (label) => {
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box, `${label} has a bounding box`).not.toBeNull();
      expect(box.x, `${label} left edge`).toBeGreaterThanOrEqual(0);
      expect(box.y, `${label} top edge`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${label} right edge`).toBeLessThanOrEqual(390.5);
      expect(box.y + box.height, `${label} bottom edge`).toBeLessThanOrEqual(844.5);
    };

    await page.locator('[data-testid="settings-button"]').tap();
    await assertDialogFits('mobile settings');
    const settingsBody = page.locator('.modal-body');
    expect(await settingsBody.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    await page.locator('[data-testid="open-reset"]').scrollIntoViewIfNeeded();
    await page.locator('[data-testid="open-reset"]').tap();
    await expect(page.getByRole('heading', { name: 'Reset progress' })).toBeVisible();
    await assertDialogFits('mobile reset');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.locator('[data-testid="stats-button"]').tap();
    await assertDialogFits('mobile stats');
    await page.locator('[data-testid="achievement-idleHands"]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-testid="achievement-idleHands"]')).toBeVisible();
    await screenshot(page, 'e2e-mobile-stats');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.locator('.next-up-help').tap();
    await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
    await assertDialogFits('mobile help');
    await page.locator('[data-testid="modal-close"]').tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

await test('full motion tilts the bill toward the pointer, presses on pointer-down, and springs back', async () => {
  const { context, page, errors } = await openPage(
    makeSave({ clicks: 1, settings: { motion: 'full', muted: true } }),
  );
  try {
    const visual = page.locator('.bill-visual');
    const box = await visual.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width * 0.78, box.y + box.height * 0.2);
    await page.waitForTimeout(80);
    const tilted = await visual.evaluate((element) => ({
      tiltX: element.style.getPropertyValue('--tilt-x'),
      tiltY: element.style.getPropertyValue('--tilt-y'),
      sheen: Number.parseFloat(element.style.getPropertyValue('--sheen-x')),
    }));
    expect(tilted.tiltX).not.toBe('0deg');
    expect(tilted.tiltY).not.toBe('0deg');
    expect(tilted.sheen).toBeGreaterThan(0.5);

    await page.mouse.down();
    await expect(visual).toHaveClass(/is-pressed/);
    await page.mouse.up();
    await expect(visual).not.toHaveClass(/is-pressed/);

    await page.mouse.move(box.x - 60, box.y + box.height / 2);
    await page.waitForTimeout(80);
    const reset = await visual.evaluate((element) => ({
      tiltX: element.style.getPropertyValue('--tilt-x'),
      tiltY: element.style.getPropertyValue('--tilt-y'),
    }));
    expect(reset).toEqual({ tiltX: '0deg', tiltY: '0deg' });
    expectNoErrors(errors);
  } finally {
    await closePage(context);
  }
});

// ---------------------------------------------------------------------------

for (const context of [...usedContexts]) {
  try {
    await context.close();
  } catch {
    // ignore
  }
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length > 0) {
  console.error(failures.map(({ name }) => ` - ${name}`).join('\n'));
}
if (launchedHere) await browser.close();
process.exit(failures.length > 0 ? 1 : 0);
