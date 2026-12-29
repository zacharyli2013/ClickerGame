# Money Clicker

**Click a buck. Build an empire. Make it rain.**

A complete, offline-first incremental game built with **React 19 + TypeScript + Vite**. The full v1 design in [MONEY_CLICKER_GAME_DESIGN.md](./MONEY_CLICKER_GAME_DESIGN.md) is implemented, using React for the interface as requested.

**Play online:** https://zacharyli2013.github.io/ClickerGame/  
**Source:** https://github.com/zacharyli2013/ClickerGame

![Money Clicker desktop](./artifacts/final-desktop.png)

## What’s in the game

- **One tactile bill.** An original engraved “One Click Note” with Buck the coin mascot, serial number, foil, guilloche ornament, tactile press/spring, pointer tilt, sheen, and keyboard support. Pointer-down registers within a frame.
- **Hot Streak and crits.** A 1.3-second rhythm window builds up to ×2.00, while Lucky Penny and Double Down add critical hits up to ×80 on the click core only.
- **The Exchange.** Twelve auto-income generators, five click upgrades, Operations Team, locked teasers, milestone bars, affordable-state pulses, exact tooltips, and ×1 / ×10 / Max buying with ascending unit prices.
- **Golden Bills.** Timed 10-second appearances, Cash Rush and Bull Run buffs, accessible `G` collection, live countdowns, and persistence of remaining live seconds.
- **IPO prestige.** Reviewable at $25M run earnings, with an exact share preview, reset/persist rules, a skippable ticker-tape celebration, and permanent +5% all-cash Shares.
- **Away income.** 50% of unbuffed automatic income for up to four hours, credited and saved before the return modal appears, so reloading cannot double-pay.
- **Twenty achievements and four bill finishes.** Classic, Emerald Foil, Gold Standard, and Platinum Reserve re-ink the same vector artwork.
- **Complete settings and data controls.** Synthesized sound effects and music sliders, Auto / Full / Minimal motion, bill finish selection, typed `RESET` confirmation, primary + backup save slots, and corrupt-save recovery.
- **Responsive Treasury Arcade layout.** Desktop sidebar, mobile bottom sheet with tappable handle, and a compact two-column short-landscape layout. No body scrolling or horizontal overflow at supported sizes.
- **Accessibility built in.** Semantic controls, focus trapping and restoration, inert modal backgrounds, arrow-key tabs, queued live announcements, reduced-motion support, focus-visible rings, and WCAG AA color choices.

No accounts, ads, purchases, analytics, cookies, or runtime third-party requests are used.

## Run locally

Prerequisites: **Node.js 22.12+** (Vite 8 requires Node 20.19+ or 22.12+) and **pnpm 11**.

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # type-check + production bundle in dist/
pnpm preview    # serve the production build
```

The production bundle is a static `dist/` folder. It can be hosted on any static host. A strict Content Security Policy is injected into the built HTML; the dev server intentionally omits it so Vite HMR works.

### GitHub Pages

Every push to `main` runs the unit tests, builds the game with relative asset paths, and deploys `dist/` through `.github/workflows/deploy-pages.yml`. The live site is https://zacharyli2013.github.io/ClickerGame/.

## Controls

| Input | Action |
| --- | --- |
| Click / tap the bill | Earn cash. Mouse, pen, and touch activate on pointer-down. |
| `Space` | Click the bill when it is focused, or when no other interactive control is focused. |
| `Enter` | Click the focused bill. |
| `G` | Collect a visible Golden Bill when no dialog or text field has focus. |
| `Tab` / `Shift+Tab` | Move through controls; focus stays inside an open dialog. |
| Arrow keys on shop tabs | Move between **Boost Clicks** and **Auto Income**. |
| `Escape` | Close the topmost dialog (or skip the IPO celebration). |
| `×1` / `×10` / `Max` | Change the buying amount. It is remembered in settings. |

The bill is also announced with its current next-click payout. All purchases happen only from their **Buy** buttons, so browsing cards or using **Show** never spends cash.

## Testing and audits

```bash
pnpm test          # 98 Vitest unit tests for engine, content, finishes, formatting, saves
pnpm test:e2e      # 16 Playwright browser scenarios
pnpm audit:a11y    # axe-core audit across 10 desktop/mobile/dialog states
```

`pnpm test:e2e` and `pnpm audit:a11y` use Playwright. With no configuration they try a bundled Chromium first and then system Chrome. Install a browser with `pnpm exec playwright install chromium` if needed, or set `PW_CHANNEL=chrome`. To attach to an already-running DevTools-enabled browser instead (useful in restricted environments), set `CDP_URL`:

```bash
# Example: start Chrome separately with --remote-debugging-port=9333
CDP_URL=http://127.0.0.1:9333 pnpm test:e2e
CDP_URL=http://127.0.0.1:9333 pnpm audit:a11y
```

The E2E suite covers first-click math, Hot Streak timing and cap, keyboard repeat blocking, purchases and receipts, Next Up suggestions, bulk/cap labels, unlock toasts and tab dots, Golden Bill persistence/collection/pause/expiry, IPO preview/celebration/reset/persistence, away credit with no double-pay, save recovery, settings persistence, typed reset, reduced motion, modal focus traps, pointer tilt/press, and mobile layouts at 320px, 390px, and 844×390 landscape.

Accessibility audit result at delivery: **0 axe violations** across fresh desktop, Help, Settings, Stats, IPO review, IPO celebration, Reset, Away return, mobile fresh, and expanded mobile sheet.

Useful recent QA results (also generated under `artifacts/`):

- All unit tests and all 16 E2E scenarios pass against both the dev server and the production preview build/CSP.
- Body width checks pass at 320×568, 390×844, and 844×390 landscape.
- Bundle sizes from the production build: CSS ≈ 15.6 KB gzipped; JS ≈ 112 KB gzipped (React runtime included).

## Architecture

```text
src/
  game/          Pure TypeScript domain: content tables, formulas, engine, formatting, saves
  state/         React GameProvider: live 50 ms simulation, visibility/away handling, toasts, audio hooks
  components/    React UI: Topbar, NextUp, BillStage, Exchange, ShopCard, modals, ErrorBoundary
  art/           Inline SVG banknote/Buck artwork, golden bill, guilloche halo, background pattern
  fx/            DPR-aware pooled effects canvas (flecks, ripples, payouts, confetti, coin rain)
  audio/         Synthesized Web Audio SFX kit and original 16-bar plucked-key/pad loop
  ui/            Effect-copy helpers
  styles/        Tokens, base, shell, shop, modals, responsive rules
  hooks/         Media-query hook
tests/
  unit/          Vitest suites
  e2e/           Browser scenario runner
scripts/         Accessibility audit helper
```

### Engine

`src/game/engine.ts` is pure and deterministic given injected `rng` and timestamps. It owns:

- `registerClick` — uses the live Hot Streak level for payout, then advances the streak for the next click. This is what makes a fresh first click exactly +$1.00.
- `purchaseItem` — atomic, bulk-aware buying with milestone events.
- `stepSimulation` — 50 ms live tick; income, Hot Streak/buff/Golden Bill timers, unlocks and achievements.
- `collectGolden`, `goPublic`, `previewIpo`, `settleAway`, `getNextUp`.
- `applyProgressEvents` — unlock, finish and achievement announcements.

All economy formulas live in `src/game/economy.ts`; every balance number lives in `src/game/content.ts`.

### Time, saving and tabs

- Live simulation advances in fixed 50 ms steps inside `requestAnimationFrame`, capped so long stalls never cause catch-up spirals.
- Any dialog pauses live simulation. Hot Streak, buff, and Golden Bill timers store remaining **live seconds**, never expiry timestamps.
- Hiding the tab saves with `savedAt`, stops live simulation and pauses music; returning settles away income once and saves before any report modal can appear.
- Autosave runs every five seconds and after meaningful actions. `money-clicker-save-v1` is primary; `money-clicker-save-backup-v1` holds the previous known-good serialized save. Invalid primary saves fall back to the backup with a recovery notice.
- Reset writes fresh state (with previous settings) to both slots so old progress cannot be recovered.
- Only `savedAt` uses wall-clock time. Clock rollback yields zero away income.

### Rendering and audio

- The banknote, Buck, foil, guilloche, halo, icons, and background are all inline SVG; there are no image or audio file requests.
- The illustration layer is a sibling of the transparent bill button overlay, keeping the accessible name clean while preserving pointer/keyboard behavior.
- Fraunces and DM Sans are bundled locally via `@fontsource-variable` packages.
- The effects canvas is DPR-aware, pooled, and capped at 60 stage particles (140 during the IPO celebration). It is purely decorative, `aria-hidden`, and click-through.
- Audio is synthesized with Web Audio after the first user gesture: a small compressor/limiter chain, SFX kit, and an original 72 BPM loop. Every cue has a visual counterpart, and muting/Silence leaves the game fully playable.

## Balance and content

The implementation follows the design’s default decisions:

- **Hot Streak:** +5% per level, max ×2.00 at level 20, 1.3-second window, no cash penalty.
- **Crits:** 4% per Lucky Penny level; core-only multiplier ×10 → ×80 with Double Down.
- **Delegation:** +5% of live $/sec per level per click, max +25%; never multiplied by crits.
- **IPO:** `floor(10 × sqrt(runEarnings / 25M))` shares; +5% all cash per share.
- **Away income:** `unbuffedAuto × 50% × min(awaySeconds, 14,400)`.
- **Generators / upgrades:** all twelve generators, five click upgrades, Operations Team, unlock thresholds, caps, flavor text, and costs match the design tables; content tests lock these values.

## Notes on the design document

- Section 9 originally recommended vanilla DOM/CSS. Per the request, this implementation uses **React + TypeScript + Vite** while keeping the engine pure and separately testable; the design intent, formulas, data tables, and acceptance behavior are unchanged.
- All six Section 11 recommendations (stack except React override, Treasury Arcade tone, v1 scope, IPO tuning, audio defaults, names/copy) were taken as approved defaults.
- Items explicitly listed as post-launch in the design were not added.
