import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:5173/';
const CDP_URL = process.env.CDP_URL ?? '';
const SAVE_KEY = 'money-clicker-save-v1';

let browser;
let launchedHere = false;
if (CDP_URL) {
  browser = await chromium.connectOverCDP(CDP_URL);
} else if (process.env.PW_CHANNEL) {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL, headless: true });
  launchedHere = true;
} else {
  try {
    browser = await chromium.launch({ headless: true });
    launchedHere = true;
  } catch (bundledBrowserError) {
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true });
      launchedHere = true;
    } catch {
      throw bundledBrowserError;
    }
  }
}
let issueCount = 0;

function makeSave(overrides = {}) {
  const base = {
    version: 1,
    savedAt: Date.now(),
    cash: 0,
    runEarnings: 0,
    lifetimeEarnings: 0,
    shares: 0,
    ipos: 0,
    clicks: 0,
    playSeconds: 0,
    levels: {
      generators: {
        piggy: 0,
        lemonade: 0,
        cornerStore: 0,
        vending: 0,
        laundromat: 0,
        hedgeFund: 0,
        moneyPrinter: 0,
        offshore: 0,
        centralBank: 0,
        theMint: 0,
        fortune500: 0,
        globalReserve: 0,
      },
      click: { firmHandshake: 0, luckyPenny: 0, powerSuit: 0, doubleDown: 0, delegation: 0 },
      auto: { operationsTeam: 0 },
    },
    hotStreak: { level: 0, secondsLeft: 0 },
    buff: { type: null, secondsLeft: 0 },
    goldenBill: { phase: 'hidden', spawnIn: 50, x: 0.5, y: 0.14, secondsLeft: 0 },
    achievements: {},
    stats: { crits: 0, bestStreak: 0, goldenBills: 0, bestRate: 0, largestClick: 0, awayEarnings: 0 },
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
    settings: { ...base.settings, ...(overrides.settings ?? {}) },
    hotStreak: { ...base.hotStreak, ...(overrides.hotStreak ?? {}) },
    buff: { ...base.buff, ...(overrides.buff ?? {}) },
    goldenBill: { ...base.goldenBill, ...(overrides.goldenBill ?? {}) },
    stats: { ...base.stats, ...(overrides.stats ?? {}) },
    achievements: { ...(overrides.achievements ?? {}) },
  };
}

async function openPage(save, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  await page.goto(new URL('favicon.svg', BASE_URL).href, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ saveData, key }) => {
      localStorage.clear();
      if (saveData) localStorage.setItem(key, JSON.stringify(saveData));
    },
    { saveData: save, key: SAVE_KEY },
  );
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.locator('[data-testid="bill-button"]').waitFor();
  return { context, page };
}

async function audit(label, context, page, after) {
  if (after) await after();
  await page.waitForTimeout(380);
  // Runtime evaluation bypasses page CSP, so the same audit works on the
  // production build as well as the dev server.
  await page.evaluate(axeSource);
  const results = await page.evaluate(async () => {
    return window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    });
  });
  console.log(`\n=== ${label}: ${results.violations.length} violation type(s) ===`);
  for (const violation of results.violations) {
    issueCount += 1;
    console.log(`[${violation.impact}] ${violation.id}: ${violation.help} — ${violation.nodes.length} node(s)`);
    for (const node of violation.nodes.slice(0, 4)) {
      console.log(`    ${node.target.join(' ')}`);
      console.log(`      ${(node.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')}`);
    }
  }
  await context.close();
}

// Fresh game
{
  const { context, page } = await openPage(null);
  await audit('fresh desktop', context, page);
}

// Help dialog
{
  const { context, page } = await openPage(makeSave({ clicks: 3, cash: 4, lifetimeEarnings: 4 }));
  await audit('help dialog', context, page, async () => {
    await page.locator('.next-up-help').click();
  });
}

// Settings dialog (with unlocked finishes and more shop items)
{
  const { context, page } = await openPage(
    makeSave({
      clicks: 40,
      cash: 5000,
      runEarnings: 5000,
      lifetimeEarnings: 5_000_000,
      levels: { generators: { piggy: 12, lemonade: 5, cornerStore: 2 }, click: { firmHandshake: 3, luckyPenny: 2 } },
      achievements: { firstBuck: Date.now() - 5000, pocketChange: Date.now() - 4000 },
      stats: { crits: 4, bestStreak: 12, goldenBills: 2, bestRate: 50, largestClick: 40 },
    }),
  );
  await audit('settings dialog', context, page, async () => {
    await page.locator('[data-testid="settings-button"]').click();
  });
}

// Stats & achievements dialog
{
  const { context, page } = await openPage(
    makeSave({
      clicks: 40,
      cash: 5000,
      runEarnings: 5000,
      lifetimeEarnings: 5_000_000,
      levels: { generators: { piggy: 12, lemonade: 5 }, click: { firmHandshake: 3 } },
      achievements: { firstBuck: Date.now() - 5000, pocketChange: Date.now() - 4000 },
    }),
  );
  await audit('stats dialog', context, page, async () => {
    await page.locator('[data-testid="stats-button"]').click();
  });
}

// IPO review dialog
{
  const { context, page } = await openPage(
    makeSave({
      clicks: 10,
      cash: 500,
      runEarnings: 25_000_000,
      lifetimeEarnings: 25_000_000,
      levels: { generators: { piggy: 5 } },
    }),
  );
  await audit('ipo review dialog', context, page, async () => {
    await page.locator('[data-testid="next-up-action"]').click();
  });
}

// IPO celebration
{
  const { context, page } = await openPage(
    makeSave({
      clicks: 10,
      cash: 500,
      runEarnings: 100_000_000,
      lifetimeEarnings: 100_000_000,
      shares: 10,
      ipos: 1,
    }),
  );
  await audit('ipo celebration', context, page, async () => {
    await page.locator('[data-testid="next-up-action"]').click();
    await page.locator('[data-testid="ipo-confirm"]').click();
    await page.waitForTimeout(750);
  });
}

// Reset dialog
{
  const { context, page } = await openPage(makeSave({ clicks: 2 }));
  await audit('reset dialog', context, page, async () => {
    await page.locator('[data-testid="settings-button"]').click();
    await page.locator('[data-testid="open-reset"]').click();
  });
}

// Away return dialog
{
  const { context, page } = await openPage(
    makeSave({
      savedAt: Date.now() - 2 * 3_600_000,
      lifetimeEarnings: 10_000,
      shares: 20,
      levels: { generators: { piggy: 50 } },
    }),
  );
  await audit('away return dialog', context, page, async () => {
    await page.waitForTimeout(1100);
  });
}

// Mobile fresh game
{
  const { context, page } = await openPage(null, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await audit('mobile fresh', context, page);
}

// Mobile expanded sheet
{
  const { context, page } = await openPage(null, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await audit('mobile expanded sheet', context, page, async () => {
    await page.locator('[data-testid="bill-button"]').tap();
    await page.locator('[data-testid="next-up-action"]').tap();
  });
}

console.log(`\nTotal violation types: ${issueCount}`);
if (launchedHere) await browser.close();
process.exit(issueCount > 0 ? 1 : 0);
