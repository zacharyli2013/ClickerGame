# Money Clicker — Game Design Document

**Version:** 1.0 · Draft for review  
**Status:** Design only — no implementation has started  
**Platform:** Responsive browser game, desktop-first with a full mobile layout  
**Genre:** Incremental / clicker / idle  
**Session length:** 30 seconds to 10 minutes, with progress carried across visits

> **Pitch:** Click a buck. Build an empire. Make it rain. Money Clicker is a tactile, premium-feeling clicker where every tap on a beautifully engraved banknote gives instant feedback, every purchase visibly changes the number, and there is always a clear next goal.

**How to review:** Section 11 lists the decisions worth a yes/no. Everything else is written as a concrete recommendation so implementation can start quickly once you sign off.

---

## Contents

1. [Executive summary](#1-executive-summary)
2. [Vision and design pillars](#2-vision-and-design-pillars)
3. [Core loop and pacing](#3-core-loop-and-pacing)
4. [Screen design and art direction](#4-screen-design-and-art-direction)
5. [Core mechanics](#5-core-mechanics)
6. [Economy and balance](#6-economy-and-balance)
7. [Feedback, motion, and sound](#7-feedback-motion-and-sound)
8. [Accessibility and UX standards](#8-accessibility-and-ux-standards)
9. [Technical plan](#9-technical-plan)
10. [Scope, milestones, and acceptance criteria](#10-scope-milestones-and-acceptance-criteria)
11. [Decisions for review](#11-decisions-for-review)
- [Appendix A: Save data shape (v1)](#appendix-a-save-data-shape-v1)

---

## 1. Executive summary

**Money Clicker** is a single-page browser game built around one satisfying action: clicking a large, original dollar-bill illustration. The number at the top is the player's **cash on hand** — there is no separate score or XP system. Cash is both the score and the currency.

- A fresh game starts at **$0.00**. The first click pays **exactly $1.00**.
- Base click power is $1.00. A fresh game's first click is exactly +$1.00, and a click after a pause always pays the base value. Rapid clicking adds a visible Hot Streak bonus. Upgrades increase the base payout, multiply it, add critical hits, or make each click also collect a share of the player's automatic income.
- The player spends cash in **The Exchange**, a shop beside the bill with two tabs: **Boost Clicks** and **Auto Income**. Auto Income generators earn every second and keep working at a reduced rate while the player is away.
- The experience is layered: a **Hot Streak** rewards quick rhythm without punishing slow clicks, critical clicks deliver a jolt, **Golden Bills** occasionally appear as limited-time bonuses, and at **$25M earned in a run** the player can **Go Public (IPO)** to reset the run for permanent Shares and a permanent cash multiplier.
- **No ads, no purchases, no accounts, no analytics, no network dependency.** Everything runs locally in the browser and saves automatically.

**What "finished" means:** fast and satisfying on the first click, legible after hours of progress, comfortable on a phone, respectful of reduced-motion and keyboard users, and full of small, deliberate reactions that make the game feel like a premium toy rather than a spreadsheet.

---

## 2. Vision and design pillars

### The feeling we are making

A warm, tactile, slightly mischievous **Treasury Arcade**: the crispness of a freshly printed banknote, the weight of a brass seal, and the arcade joy of watching numbers explode. Playful, not childish. Premium, not sterile. Money-themed, but never casino-themed.

### Design pillars

1. **One click, instant delight.** Input registers on pointer-down. The bill reacts, a sound plays, a number pops, and the score bumps — all within one frame.
2. **Legible growth.** The player can always explain why the number went up. Base click, Hot Streak, critical hit, and Delegation are shown as separate ideas in the UI and in the help panel.
3. **Always a next step.** The Next Up strip, milestone bars, locked-card previews, and IPO progress ensure the player never wonders what to do next.
4. **Idle play is generous, active play is more fun.** Time away earns money at a reduced rate for up to four hours; it never destroys progress. Active clicking adds bonuses and Golden Bills.
5. **Polish is part of the design.** Every state has feedback: hover, press, affordable, unaffordable, locked, milestone reached, buff active, saved, and offline return.

### Non-goals and anti-pillars

- **No dark patterns.** No fake timers, no loot boxes, no punishing streak loss, no "watch an ad to continue," no spend prompts, no notifications.
- **No casino aesthetic.** No neon jackpots, slot reels, or flashing strobes. Golden Bills are bonuses, not gambling.
- **No spreadsheet-first UI.** Exact formulas exist underneath, but the default screen shows the essentials; detail lives in tooltips, card subtitles, and the help panel.
- **No real currency artwork.** The bill is an original illustration with fictional text and a fictional mascot. It must not imitate a real banknote or real person.

---

## 3. Core loop and pacing

### The loop

```text
   click the bill ──► cash on hand ──► buy upgrades in The Exchange
        ▲                                   │
        │                                   ├─► higher click payout
        │                                   ├─► automatic $/sec
        │                                   └─► milestones, unlocks, new goals
        │
   Golden Bills + Hot Streak + crits ──► bigger, shinier clicks
        │
        └── IPO at $25M run earnings ──► Shares (+5% all cash each) ──► next run
```

### First-session arc

| Moment | Target | What the player feels |
|---|---|---|
| First click | immediately | "Oh, that felt good." The bill presses, chirps, and throws off `+$1.00`. |
| First generator (Piggy Bank) | 15–30 seconds | "It's making money while I'm not clicking." |
| First click upgrade (Firm Handshake) | 30–90 seconds | "My clicks are worth more now." |
| First Golden Bill | 1–2 minutes after the first generator | "A surprise — and it's worth chasing." |
| First crit | after buying Lucky Penny | "CHA-CHING!" |
| First IPO | roughly 30–45 minutes of active play; longer for idle play | "I finished a run. I want a bigger one." |
| Five IPOs | roughly 2–3 hours across sessions | "There's a long-term rhythm here." |
| All 12 generators visible | at $10T lifetime earnings | "There is always another tier." |

Pacing targets assume roughly four clicks per second, regular Golden Bill collection, sensible purchasing, and no offline income. Treat all numbers as a tuned first pass, verified by a simulation script and then by real playtesting. All values live in one content data module so tuning does not touch game logic.

### The idle contract

- Automatic income runs while the tab is visible and no modal is open.
- When the tab is hidden or closed, the game is **away**. On return, the player receives **50% of their unbuffed automatic income for up to 4 hours**. Buffs and timers pause while away.
- There is no decay, no missed daily reward, and no punishment for leaving. Golden Bills pause rather than disappearing.

---

## 4. Screen design and art direction

### 4.1 Desktop layout

The header is always at the top. The bill owns the center. The Exchange is a fixed-width right sidebar. The Next Up strip spans the stage column.

```text
┌─ HEADER ──────────────────────────────────────────────────────────────────┐
│ (Buck) MONEY CLICKER        CASH ON HAND       [sound] [stats] [settings] │
│                             $84.00                                        │
│                             +$4.80/s  ·  +$5.40/click                     │
├──────────────────────────────────────────────┬────────────────────────────┤
│ NEXT UP  Save for a Lemonade Stand  [?]      │ THE EXCHANGE [×1][×10][Max]│
│ $84.00 / $120.00  ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░  │ [Boost Clicks][Auto Income]│
│                                              │ ┌────────────────────────┐ │
│         (guilloche halo behind the bill)     │ │ [icon] Piggy Bank      │ │
│        ╭──────────────────────────────╮      │ │ 12 owned · $4.80/s     │ │
│        │       ORIGINAL DOLLAR BILL   │      │ │ Next: ×3 output at 25  │ │
│        │  tilts toward cursor; foil   │      │ │ $59.00           [Buy] │ │
│        │  sheen follows the pointer   │      │ └────────────────────────┘ │
│        ╰──────────────────────────────╯      │ ... more cards, scroll ... │
│                                              │ ── pinned IPO footer ────  │
│  [ HOT STREAK ×1.35  ▓▓▓▓░░ ]  Click or Space│                            │
└──────────────────────────────────────────────┴────────────────────────────┘
```

The wireframe shows one consistent mid-early state: 12 Piggy Banks (10+ milestone applied), Firm Handshake at Lv 3 with Hot Streak level 7 running (×1.35), and cash saved toward a first Lemonade Stand.

**Layout rules**

- **Header:** brand at left; score block centered in the desktop header; three icon buttons at right (sound, stats and achievements, settings). The score is the largest number on the page.
- **Next Up strip:** directly under the header, above the stage. Shows the current suggestion, its progress, and a small "Show" action that opens the right shop tab and highlights the card. A `?` button opens How to Play.
- **Stage:** the center bill button, its guilloche halo, the Hot Streak meter, and a quiet input hint. During a buff, a slim banner appears above the bill. Golden Bills spawn inside this region without covering the main bill.
- **The Exchange:** title, bulk selector, tab bar, scrollable list, pinned IPO footer once the IPO is discovered. The list scrolls independently of the page.
- **Modals:** a centered card with a dimmed, slightly blurred backdrop. Background simulation pauses while any modal is open.

### 4.2 Mobile and compact layouts

- **Breakpoint at 900px:** below 900px the shop becomes a **bottom sheet** over the lower part of the viewport, with a tappable handle/chevron. Collapsed height is about 42dvh; expanded is about 80dvh. It never requires a drag gesture.
- **Mobile header:** two rows. Row one: Buck mark, wordmark, and the three icon buttons. Row two: score label, large score, and the income/click subline. The score remains at the top.
- **Stage:** fills the area above the collapsed sheet; the bill scales to available width with a minimum height so it stays tappable. The Next Up strip stays above it.
- **Short landscape phones** (height under 560px): use a compact two-column layout with the bill on the left and a compact shop on the right. The Next Up strip collapses to one line.
- Use `100dvh` and safe-area insets; no horizontal page scroll; no layout shift when numbers grow. The whole page should fit without body scrolling at all supported sizes.

### 4.3 Art direction: "Treasury Arcade"

- **Canvas:** warm paper cream, subtle guilloche line pattern at very low opacity, soft radial glow behind the bill.
- **Header:** deep forest green with a thin brass hairline along its bottom edge.
- **Cards:** warm white paper, hairline ink-tinted borders, soft layered shadows, generous radius. Ticket/perforation details are reserved for receipts and the IPO card.
- **Accents:** cash green for money and primary actions, brass and gold for achievement and IPO moments, coral for Hot Streak and critical highlights, blue only for focus and links.
- **Starting color tokens** (contrast-checked during implementation against WCAG 2.2 AA):

| Token | Hex | Use |
|---|---|---|
| Ink | `#14261F` | Primary text on light surfaces |
| Forest | `#0D3B2E` | Header, dark surfaces |
| Cash | `#0F7A53` | Primary buttons, positive labels, bill ink |
| Cash bright | `#17A673` | Glows, fills, decorative highlights |
| Paper | `#FFF9EC` | Cards, bill paper |
| Canvas | `#F2EAD5` | Page background |
| Brass | `#D6A23C` | Borders, badges, IPO accents |
| Gold | `#F4CC6A` | Critical and Gold Standard highlights |
| Coral | `#DE5D3F` | Hot Streak, buffs, critical callouts |
| Muted | `#5F6F66` | Supporting copy |
| Focus blue | `#245FD6` | Keyboard focus rings and links |

- **Typography:** self-hosted WOFF2 files, Latin subset, `font-display: swap`, no runtime font CDN.
  - **Fraunces** (display): logo, modal titles, celebratory moments.
  - **DM Sans** (UI): labels, cards, buttons, and all mutable numbers with tabular numerals so the score does not jitter.
  - **System monospace**: banknote serial and receipt-style accents only.
- **Iconography:** custom inline SVG icons with consistent 1.75px strokes; each generator has its own recognizable motif. Core controls never rely on emoji.

### 4.4 The bill: the hero object

A landscape banknote, authored as an inline SVG (760 × 320 viewBox) and scaled responsively. It is a **fictional "ONE CLICK NOTE"**, not a real currency design.

- **Artwork details:** engraved border and repeating guilloche rosettes; large corner numerals; a central engraved portrait of **Buck**, a cheerful coin mascot in a bow tie; a security thread and a holographic foil strip on the right third; a faint `$` watermark; microtext reading "THIS NOTE IS LEGAL TENDER FOR ALL CLICKS, PUBLIC AND PRIVATE"; serial number generated once per save (for example `MC-482913`); signature line "Buck T. Founder"; "THE BANK OF MONEY CLICKER"; and the motto **"IN CLICKS WE TRUST."** The note's value changes with upgrades, so the bill says "ONE CLICK" rather than "$1."
- **Interaction:** pointer movement tilts the note up to about 4 degrees toward the cursor and slides the foil sheen; press compresses it to 96.5% and shifts it down slightly; release springs it back. Touch devices get the press and spring without tilt. Buck blinks every 9–14 seconds (skipped in Minimal motion). Idle motion is a slow one-pixel breathing float and an occasional sheen sweep.
- **Bill finishes:** the same artwork is re-inked as the player's lifetime earnings grow. Unlocks are saved and announced with a small shine and toast. Settings offers `Auto` (default) or any unlocked finish.

| Finish | Unlocks at lifetime earnings | Look |
|---|---|---|
| Classic | start | Emerald ink on warm cream, subtle foil |
| Emerald Foil | $1M | Deeper emerald guilloche and a bright green foil thread |
| Gold Standard | $25M | Brass-gold seal and thread, warmer paper |
| Platinum Reserve | $1B | Blue-gray ink, iridescent platinum strip, cool paper |

All finishes keep the same contrast, hit area, and readable "ONE CLICK" text. Finishes have no gameplay effect.

### 4.5 The Exchange: shop cards

Each card contains, from top to bottom:

- Icon, name, and an owned badge (`12 owned` for generators, `Lv 3 / 20` for upgrades).
- A one-line current effect and a next-level delta, for example `+$3.00 per click → +$4.00`.
- One short flavor line in muted type, truncated to two lines if needed.
- Generator-only: current output, share of total income, and a slim milestone bar with `Next: ×3 output at 25 owned`.
- The next cost (or total cost for the selected bulk amount) and a **Buy** button. The card itself is not a purchase target; only the button is, to avoid accidental spending.

**States:** affordable cards get a filled Cash-green Buy button and a subtle pulse when they first become affordable; unaffordable cards keep the cost visible with a quiet outlined button; capped cards show `Maxed` with no button; locked teaser cards show the name, unlock requirement, and lifetime progress. Affordability is never communicated by color alone — the button text and filled/outlined style change too.

**Locked teasers:** each tab shows all unlocked items plus, at most, the next still-locked item at the bottom. On the first run, Auto Income is the default tab.

**Bulk selector:** a segmented control for `×1`, `×10`, and `Max`, persisted in settings. Bulk purchases never receive a discount and cost exactly the sum of the individual next-level prices. `×10` buys exactly ten levels, or all remaining levels when fewer than ten remain, and is disabled if any of them would be unaffordable. `Max` buys the largest affordable number up to the cap; if zero, it shows the next single cost and is disabled. The Buy button label always states the actual quantity that will be purchased (for example, `Buy ×7`, `Buy ×12`, or `Buy Max ×12`). Generators cap at 100 owned; click upgrades cap at their listed maximum.

---

## 5. Core mechanics

### 5.1 Clicking, Hot Streak, and critical clicks

- The bill is a real button-like control covering the entire note. Mouse, pen, and touch activate on primary **pointer-down** for responsiveness; synthetic click events are suppressed to avoid double counting. Keyboard activates once on Space or Enter key-down and ignores key repeat, so holding a key cannot auto-farm.
- **Base click:** `$1.00` for a new game. First click of a new game gives exactly `+$1.00`: Hot Streak has no bonus on that click, and critical hits are not possible until Lucky Penny is purchased.
- **Hot Streak:** if the player clicks again within **1.3 seconds** of the previous click, the streak level rises by one, up to **20**. Each level adds **+5%** to the click's core payout. At level 20 the core is doubled (`×2.00`). If the window lapses, the streak resets to zero; the next click starts again at no bonus. The bonus only ever increases the payout and never reduces the guaranteed base click. There is no cash penalty and no lost upgrade. A ring or slim bar beside the bill drains with the window; the sound's pitch climbs with the streak.
- **Critical clicks:** unlocked by Lucky Penny. Each level adds a 4-percentage-point chance (0% at Lv 0, up to 20% at Lv 5). A crit multiplies the **click core** by `10 × 2^DoubleDown` — ×10 at Double Down Lv 0, up to ×80 at Lv 3. Critical hits never multiply the Delegation share, so auto income stays relevant. Crits are labeled `CRIT ×N` beside the floating payout.
- **Delegation:** once unlocked, each click also collects a share of the player's live automatic income rate. At Lv 5 a click adds 25% of current `$/sec`. This part gets click buffs but cannot crit. The result is that active clicking stays meaningful late in the game without overwhelming idle income.
- **What increments stats:** successful manual activations count as clicks. Auto income, offline income, and Golden Bill pickups do not. Critical hits are counted separately.
- Floating payouts spawn at the click position and rise away from the pointer. When clicks arrive faster than effects can be read, numbers are consolidated visually rather than overlapping into an unreadable pile.

### 5.2 Auto income and upgrades

- **Generators** are bought with cash and produce a fixed base `$/sec` per owned unit, subject to milestone multipliers and global multipliers. They tick continuously while the live simulation is running.
- **Milestone multipliers** apply to each generator's entire output, including units already owned, and trigger automatically at 10, 25, 50, and 100 owned: `×2`, `×3`, `×5`, and `×8`.
- **Operations Team** is a global automatic-income upgrade: each level adds +25% to all automatic income, additively, up to `×3.00` at Lv 8. It does not affect click payouts directly, but it raises the live `$/sec`, which raises Delegation payouts.
- **Unlock visibility:** generators and upgrades become visible when their lifetime-earnings threshold is met. Unlocks persist across IPOs because they depend on lifetime earnings. Double Down additionally requires Lucky Penny to be at least Lv 1 in the current run.
- Every purchase is atomic: if the player cannot afford the total, nothing is deducted. Cash never goes negative.
- When a generator reaches a milestone, the card flashes once, its output number pulses, a toast names the new multiplier, and a chime plays. No extra confirmation is needed.

### 5.3 Golden Bills

A Golden Bill is a small, gleaming bonus bill that appears on the stage for a limited time. It is the game's "surprise and delight" moment and is never required to progress.

| Rule | Behavior |
|---|---|
| Eligibility | Lifetime earnings of at least $100 and a live auto income above $0. |
| First spawn | 15–25 seconds of live play after eligibility. |
| Later spawns | 45–90 seconds after the previous bill expires or is collected, and only when no buff is active and no Golden Bill is already on stage. |
| Visible time | 10 seconds. A ring visibly drains. If missed, it fades away; there is no penalty. |
| Placement | Random point inside the stage that does not overlap the main bill or clip against edges. Normalized coordinates are saved. |
| Interaction | Focusable button with an aria-label; clicking it collects it. `G` collects an active bill when no modal or text field has focus. |
| Persistence | An active buff or visible Golden Bill is saved with its remaining live seconds and resumes after reload. Timers pause during modals and away time. |

**Buffs** — one at a time, never stacked:

| Buff | Effect | Duration | Presentation |
|---|---|---|---|
| **Cash Rush** | Click core and Delegation share ×7. Critical hits still roll normally and use the buffed click core. | 15 seconds | Coral-gold edge glow, banner with countdown, short coin-rain overlay |
| **Bull Run** | Live automatic income ×2.5 (Delegation uses the buffed rate). Offline income never uses a buff. | 20 seconds | Warm gold vignette, banner with countdown, floating ticker arrow |

A buff's remaining time and the next Golden Bill timer use **live seconds** — they tick only while the tab is visible and no modal is open. When a buff ends, a small pill fades and a soft chime plays. The next Golden Bill timer starts only after the buff ends.

### 5.4 Going public (IPO)

The IPO is Money Clicker's simple prestige loop. It gives the player a reason to restart and a permanent sense of growing ownership.

- **Eligibility:** at least **$25,000,000 earned in the current run**. Run earnings reset on IPO; lifetime earnings do not.
- **Shares gained:** `floor(10 × sqrt(runEarnings / 25,000,000))`. At exactly $25M the player gains 10 shares; at $100M, 20 shares; at $225M, 30 shares.
- **Permanent effect:** every share adds **+5% to all cash earned** (clicks, Delegation, automatic income, and offline income). Shares are never spent. The multiplier is `1 + 0.05 × totalShares`.
- **Timing:** shares are calculated from run earnings at the moment of confirmation, so waiting longer in a run can yield more shares. The confirm modal shows the exact preview before committing.

**What resets and what persists**

| Resets on IPO | Persists through IPO |
|---|---|
| Cash, run earnings, generator counts, click upgrade levels, Operations Team level | Lifetime earnings, total shares, IPO count |
| Hot Streak, active buff, pending Golden Bill, next Golden Bill timer | Unlocked shop items and lifetime-earnings unlocks |
| Next Up target | Achievements, stats, settings, bill finish unlocks, serial number |

**Flow:** the pinned IPO footer appears once lifetime earnings reach $1M with a progress bar toward the $25M run requirement. Once the threshold is met, the footer and Next Up strip both offer **Review IPO**. The modal explains the reset plainly, previews shares and the new multiplier, and has `Cancel` and `Go Public` buttons. Confirming starts a 2.2-second, click-to-skip celebration: a brass bell, a burst of ticker tape, and a "10 SHARES ISSUED · +50% ALL CASH" stamp landing in the modal area. Then the run restarts at $0.00 with the new multiplier already applied. The IPO celebration pauses the simulation.

### 5.5 Time away and saving

- The game saves automatically: every 5 seconds while active, when the tab becomes hidden, after purchases and IPOs, and when important state changes. Saving is silent except for a tiny "Saved" indicator in Settings.
- When the page is hidden or closed, the save records `savedAt` and stops the live simulation. On return or reload, away seconds are `clamp(now − savedAt, 0, 14,400)`; clock rollback is treated as zero, never as negative income.
- **Away earnings** = `unbuffed auto $/sec × 0.5 × away seconds`. They are added to cash, run earnings, and lifetime earnings, so they can finish a goal or unlock an item. They do not count as clicks.
- If the player was away for 2 minutes or more and earned something, a "The money kept working" modal shows the time away, the capped duration, the rate, and the amount. The amount is credited immediately and saved before the modal appears; the button only dismisses it, so reloading can never double-pay.
- Shorter absences are credited silently. Away gains never consume a buff or advance a buff timer.
- Example checks: $100/sec for 2 hours away earns 100 × 7,200 × 0.5 = **$360,000**. Ten hours away is capped at 4 hours: 100 × 14,400 × 0.5 = **$720,000**.

### 5.6 Next Up and onboarding

There is no blocking tutorial. The Next Up strip and the bill itself teach the loop. Its suggestion engine checks, in order:

1. **Before the first click:** "Click the bill to earn your first dollar." No progress bar; the bill has a gentle nudge cue.
2. **IPO ready:** "You're ready to go public." The action button becomes **Review IPO**.
3. **First copy of a generator:** if any unlocked generator has zero owned in this run, target the cheapest one. If cash is enough, show `Buy a {name}` with a full bar and a **Show** button; otherwise show `Save for a {name}` with `cash / cost` progress.
4. **Next purchase:** otherwise, among all unlocked, non-maxed generators, click upgrades, and Operations Team, pick the lowest next cost. If cash is enough, show `Buy {name}` with a full bar and a **Show** button that opens the correct shop tab and briefly highlights the card. If not, show `Save for {name}` with `cash / cost` progress.
5. **Nothing left to buy and IPO not ready:** show progress toward the $25M run requirement.

The strip never purchases anything itself. When a new generator or upgrade unlocks, a short toast names it and the relevant shop tab gets a small dot until it has been viewed. After the first click, no pointer cue is shown again. The `?` button opens the How to Play modal at any time.

### 5.7 Achievements

Twenty achievements provide long-term collectible goals. They are cosmetic: they do not grant cash, multipliers, or shares, so they cannot disturb the balance. Unlocks persist across IPOs and are shown as stamp-style badges in the Stats & Achievements modal. A small stamp-slam toast appears on unlock and never blocks gameplay.

| # | Achievement | Condition |
|---|---|---|
| 1 | First Buck | Make your first click |
| 2 | Pocket Change | Earn $100 lifetime |
| 3 | Comma Club | Earn $1,000 lifetime |
| 4 | Sweet Million | Earn $1M lifetime |
| 5 | Billion Dollar Baby | Earn $1B lifetime |
| 6 | Trillionaire | Earn $1T lifetime |
| 7 | Thumb of Steel | Make 1,000 manual clicks |
| 8 | Heating Up | Reach Hot Streak level 10 (×1.50) |
| 9 | Fully Cooked | Reach Hot Streak level 20 (×2.00) |
| 10 | First Investment | Buy any upgrade |
| 11 | Piggy Banker | Own 10 Piggy Banks |
| 12 | Centurion | Own 100 of any single generator |
| 13 | Well Diversified | Own at least one of every generator |
| 14 | Cha-Ching! | Land 10 critical clicks |
| 15 | Golden Ticket | Collect your first Golden Bill |
| 16 | Golden Goose | Collect 25 Golden Bills |
| 17 | Going Public | Complete your first IPO |
| 18 | Serial Founder | Complete 5 IPOs |
| 19 | Money Printer Goes Brrr | Reach $1,000,000/sec |
| 20 | Idle Hands | Receive away earnings for the first time |

---

## 6. Economy and balance

### 6.1 Master formulas

Let:

- `G` = owned count of a generator, `0–100`
- `M(G)` = milestone multiplier: `×1` at 0–9, `×2` at 10–24, `×3` at 25–49, `×5` at 50–99, `×8` at 100
- `S` = total shares, `P = 1 + 0.05 × S` (permanent all-cash multiplier)
- `O` = Operations Team level, `0–8`, `A = 1 + 0.25 × O`
- `B_auto` = `2.5` while Bull Run is active, otherwise `1`
- `B_click` = `7` while Cash Rush is active, otherwise `1`
- `streak` = Hot Streak level, `0–20`
- Levels of the click upgrades: `Grip`, `Lucky`, `Suit`, `Double`, `Delegation`

```text
Generator next cost  = ceil(baseCost × 1.12^G)       // each unit; bulk = sum of units
baseAuto             = Σ (baseRate_g × G_g × M(G_g))
R (live $/sec)       = P × A × B_auto × baseAuto

clickCore            = (1 + Grip) × 2^Suit × (1 + 0.05 × streak) × P × B_click
delegationShare      = R × 0.05 × Delegation × B_click
clickBase            = clickCore + delegationShare

non-crit click gain  = clickBase
crit click gain      = clickBase + clickCore × (critMult − 1)
crit chance          = 0.04 × Lucky                               // 0% to 20%
critMult             = 10 × 2^Double                              // ×10 to ×80

away earnings        = (P × A × baseAuto) × 0.5 × min(awaySeconds, 14400)
IPO shares gained    = floor(10 × sqrt(runEarnings / 25,000,000))
```

Order matters: automatic multipliers apply to the whole live auto rate; critical hits apply only to `clickCore`; Delegation uses the live rate including buffs and Operations but never crits; hot streak applies only to the manual click core. All affordability checks and deductions use full-precision values; only display strings are rounded.

### 6.2 Click upgrades (Boost Clicks tab)

`L` in the cost column is the current level before purchase. Costs are rounded up to whole dollars.

| Upgrade | Unlocks | Effect per level | Cost for next level | Max | Flavor |
|---|---|---|---|---|---|
| **Firm Handshake** | Start | Base click +$1.00 | `$25 × 2.00^L` | 20 | "A firm handshake opens doors. And wallets." |
| **Lucky Penny** | $150 lifetime | +4 percentage points crit chance (0% → 20%) | `$150 × 7.00^L` | 5 | "It only lands heads. Suspicious." |
| **Power Suit** | $1,500 lifetime | Click core ×2 (compounding) | `$2,500 × 12.00^L` | 5 | "Shoulders first, profits second." |
| **Double Down** | $25,000 lifetime and Lucky Penny Lv 1 | Critical payout ×2 (×10 → ×80) | `$60,000 × 15.00^L` | 3 | "The fine print is just a suggestion." |
| **Delegation** | $250,000 lifetime | Each click adds +5% of live $/sec (max +25%) | `$1,000,000 × 15.00^L` | 5 | "Your empire clicks back." |

### 6.3 Auto Income generators

Every generator costs `ceil(base cost × 1.12^owned)` for its next unit and caps at 100 owned. Milestone thresholds and multipliers are identical across all generators: 10 → ×2, 25 → ×3, 50 → ×5, 100 → ×8.

| Tier | Generator | Base cost | Base output per unit | Unlocks at lifetime earnings | Flavor line |
|---|---|---|---|---|---|
| 1 | **Piggy Bank** | $15 | $0.20/sec | Start | "It squeaks when you feed it." |
| 2 | **Lemonade Stand** | $120 | $1.50/sec | $50 | "Location, location, hydration." |
| 3 | **Corner Store** | $1,100 | $11/sec | $600 | "Open 24/7. The register never sleeps." |
| 4 | **Vending Machine** | $12,000 | $100/sec | $6,000 | "One more bag of chips. One more." |
| 5 | **Laundromat** | $130,000 | $900/sec | $70,000 | "The coins come out cleaner than they went in." |
| 6 | **Hedge Fund** | $1,500,000 | $8,500/sec | $800,000 | "It's not a gamble if you wear a nice tie." |
| 7 | **Money Printer** | $20,000,000 | $90,000/sec | $10,000,000 | "Whirrrrrrrr. Cha-ching." |
| 8 | **Offshore Account** | $300,000,000 | $1,100,000/sec | $120,000,000 | "A lovely little island with excellent paperwork." |
| 9 | **Central Bank** | $5,000,000,000 | $15,000,000/sec | $1,000,000,000 | "Now that's what we call monetary policy." |
| 10 | **The Mint** | $100,000,000,000 | $240,000,000/sec | $15,000,000,000 | "Freshly pressed. Still warm." |
| 11 | **Fortune 500** | $2,500,000,000,000 | $4,500,000,000/sec | $250,000,000,000 | "A corner office in every portfolio." |
| 12 | **Global Reserve** | $75,000,000,000,000 | $90,000,000,000/sec | $10,000,000,000,000 | "The buck stops everywhere." |

The rising payback time per tier is intentional: cheaper tiers are quick wins, while higher tiers are worth unlocking through their milestone multipliers and global upgrades.

### 6.4 Auto Income global upgrade

| Upgrade | Unlocks | Effect per level | Cost for next level | Max | Flavor |
|---|---|---|---|---|---|
| **Operations Team** | $25,000 lifetime | +25% all automatic income, additive (×1.25 → ×3.00 total) | `$50,000 × 8.00^L` | 8 | "They brought a slide deck. It's working." |

### 6.5 Balance rules and tuning notes

- The numbers above are the first-pass baseline. A small simulation harness will validate pacing before release; tuning happens only in the content data module.
- First-run target: first IPO around 30–45 minutes of active play. Reaching the same threshold after an IPO is faster because lifetime-earnings unlocks persist and Shares raise every future payout.
- Balance guardrails: base clicking is never useless (Delegation keeps it relevant), auto income is always the main idle engine, critical hits cannot multiply Delegation, and no buff can stack with another buff.
- Every automatic multiplier is surfaced in the UI through the total `$/sec` and click-value readouts; no hidden economic modifiers.
- Number formatting:
  - All money values: two decimals below $1,000; whole dollars with thousands separators from $1,000 to $999,999; compact values from $1M using `M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc`; scientific notation above `1e36`.
  - Cash, payouts, and rates are floored/truncated at the displayed precision, so the HUD never shows money the player has not earned. Costs are rounded **up** so a displayed cost is never lower than the real one.
  - Exact values appear in tooltips, accessible labels, and confirm dialogs. Rates of 1,000 and above use the same compact format as cash.

---

## 7. Feedback, motion, and sound

### 7.1 Event feedback matrix

| Event | Visuals and motion | Sound |
|---|---|---|
| Normal click | Bill press and spring; seal glint; ripple ring; 6–10 paper/coin flecks; floating `+$X`; score bump; brief subtle shake in Full motion only | Short paper thump plus a coin pluck whose pitch rises with Hot Streak |
| Crit | Gold radial burst behind the payout, larger number, `CRIT ×N` tag, extra flecks; no strobing | Bright two-note coin arpeggio on top of the normal click |
| Hot Streak step | Ring fills further; bill rim warms from green toward coral-gold | Click pitch climbs across a fixed musical scale |
| Hot Streak loss | Ring empties; a small downward tick; no negative cash cue | Soft down-pluck |
| Purchase | Buy button presses; cash ticks down; card updates; receipt-style toast slides in; score updates | Soft card thunk plus a two-note "cha-ching" |
| Generator milestone | Card shimmer; output number pops; toast names the new multiplier; bill bounces once | Three-note chime |
| New item unlocked | Locked teaser transforms into an available card; tab gets a dot; toast names it | Short rising seal-stamp sound |
| Golden Bill appears | Shimmering gold bill slides/twinkles into view with a visible 10-second ring | Sparkle cue; screen-reader live announcement |
| Golden Bill collected | Coin burst on the stage; buff banner unfolds; ambient effect while active | Register bell plus a short fanfare |
| Buff ending | Banner and stage border fade; no flash | Soft two-note resolve |
| IPO | Confirm modal closes; ticker-tape celebration; share certificate stamp lands; brass bell; skippable | Full fanfare, bell, and coin shower |
| Away return | Modal with a small coin illustration and count-up of earnings; already-credited note | Register bell; optional |
| Achievement | Stamp-slam toast at the edge of the stage | Single crisp stamp hit |

### 7.2 Implementation of the juice

- **Effects layer:** one DPR-aware `<canvas>` overlays the stage for coin flecks, confetti, ripples, coin rain, and ticker tape; it is `aria-hidden` and ignores pointer events. Floating payouts may be drawn on the same layer. CSS handles the bill press, tilt, sheen, border glow, and score bump. No animation of layout-affecting properties.
- **Restraint:** particles are pooled and capped (roughly 60 active stage particles and 120 during IPO); duplicate click sounds are rate-limited to about 12 per second. Full motion uses small shakes (≤3px) and never strobes. Long celebrations are skippable.
- **Timing:** common durations are 120ms for press feedback, 180–280ms for value changes and toasts, and 420ms for springier elements. The bill spring is slightly overshooting; the rest of the UI is crisp and calm.
- **Purchase receipts:** a small receipt toast (`PAID $120.00 — Lemonade Stand ×1`) appears at the lower edge of the shop, with at most two visible. It is decorative and also mirrored in the screen-reader live region.

### 7.3 Sound and music

- **Engine:** Web Audio API with a small synthesized sound kit; all assets are bundled or generated locally. No network audio. A master compressor and limiter prevent clipping. Audio starts only after the first user gesture.
- **Defaults (recommended):** SFX on at 70%, music on at 20%, with a prominent quick-mute button in the header. Settings offers separate `Music` and `Sound effects` sliders and remembers values. If the reviewer prefers a quieter default, music can ship off without changing anything else.
- **Sound kit:** paper thump, coin pluck, crit arpeggio, purchase thunk, cha-ching, milestone chime, unlock stamp, Golden Bill sparkle, register bell, buff-resolve, IPO fanfare, achievement stamp, soft UI ticks for tab switches and modal opens. Voices are short and mixed quietly; rapid clicks are coalesced.
- **Music:** one original, gentle loop (roughly 72 BPM, plucked keys and soft pad, 8–16 bars), low in the mix. It pauses when the tab is hidden and respects the Music slider independent of SFX. No third-party streams.
- **Silence is always valid:** every sound cue has a visual counterpart, and the game is fully playable muted.

### 7.4 Small details that add up

- Buck blinks now and then, and the bill's sheen follows the pointer like real foil.
- The bill serial is generated once and remains the player's serial across saves.
- Mutable numbers use tabular figures, change only when the displayed value changes, and animate prices upward/downward after a purchase.
- The Next Up bar shows exact progress toward the suggested purchase; "Show" opens and highlights the card instead of buying it.
- Shop buttons show `Buy` on affordable cards, a quiet disabled state otherwise, and `Maxed` at cap. Tooltips and accessible labels carry exact costs and full effect text.
- Time is formatted as `2h 14m`, never raw seconds. Large numbers always use the same suffix table.
- On touch devices the hint reads "Tap the bill," not "Press Space." The game never asks for notification permissions or full-screen mode.
- The "Saved" indicator pulses softly in Settings after an autosave; unsaved progress is never left to chance on tab hide.

---

## 8. Accessibility and UX standards

The target is **WCAG 2.2 AA** for all interface behavior, with full keyboard operability and a comfortable reduced-motion mode.

### Keyboard and focus

- All controls are real semantic buttons, links, tab elements, sliders, or inputs. The bill is a button with an accessible name that includes the current next-click payout; the Golden Bill is a separate focusable button when present.
- Tab and Shift+Tab move through a visible focus ring (3px Focus blue, 2px offset). Enter/Space activate the focused control. Space activates the bill only when no other interactive control is focused, so Space on a Buy button buys rather than clicks the bill. `G` collects an active Golden Bill unless a modal or text field has focus. Escape closes the topmost modal.
- Holding Space or Enter does not repeat-activate the bill. Modals trap focus, set focus to their heading or first control, and restore focus to the trigger on close.

### Screen readers and announcements

- Landmarks: header, main stage, complementary shop, dialogs. The tab bar uses tablist/tab/tabpanel semantics with arrow-key support.
- A single polite live region announces purchases, unlocks, buffs starting/ending, Golden Bill appearance, achievements, IPO completion, and away summary. Announcements are queued and coalesced so rapid actions never flood the reader. It does **not** announce every click, score tick, or particle.
- The effects canvas and decorative illustrations are `aria-hidden`. Toasts have text equivalents, and status is never conveyed by color, sound, or motion alone.
- Exact costs and totals are available in accessible labels and tooltips. Sliders have visible labels and current values.

### Motion and photosensitivity

- Settings offers `Motion: Auto · Full · Minimal`. Auto follows `prefers-reduced-motion`; Full always animates; Minimal removes cursor tilt, idle float, blinking, shake, coin rain, and large celebrations, keeping short fades or instant state changes for core feedback.
- No content flashes more than three times per second. There are no full-screen white flashes and no strobing. Screen shake is opt-out via Minimal and capped at 3px in Full.
- Timed Golden Bills are optional bonuses with a visible and audible countdown; nothing critical depends on catching one. Buffs and intervals pause while modals are open.

### Color, touch, and layout

- Body text and control labels meet at least 4.5:1 contrast; large text and UI boundaries meet 3:1. Focus indication meets 3:1 against its background and is always visible.
- Affordability, lock state, crits, buffs, and achievements are distinguished by text and shape as well as color. Achievement badges are not distinguished by color alone.
- Touch targets are at least 44 × 44 CSS pixels where practical; the bill and Golden Bill are much larger. Use `touch-action: manipulation` on the stage and buttons to avoid double-tap zoom delays, while keeping browser pinch-zoom available for the page.
- Layout reflows without loss of function at 320px width and at 200% browser zoom. The desktop layout switches to the mobile sheet before content collides. No text is clipped; the bill keeps its aspect ratio.
- Mobile viewports use dynamic viewport height and safe-area padding; the bottom sheet is tappable, not drag-dependent.

### Content and ethics

- No ads, real-money purchases, loot boxes, paid boosts, or analytics. No fake social proof or artificial scarcity.
- Copy is short, wry, and clean. No references to real people, banks, brands, or currency designs. The banknote is explicitly fictional.
- One language at launch: en-US. Number formatting is isolated behind one formatter so localization is possible later.

---

## 9. Technical plan

### Recommended stack

**Vite + TypeScript (strict) + vanilla DOM/CSS**, with the Web Audio API for sound, one `<canvas>` for effects, inline SVG for the bill and icons, and `localStorage` for saves. Tests use Vitest and Playwright. Package manager: pnpm (npm works too). No UI framework and no runtime dependencies are required for the game itself.

Why this stack: the UI has only a handful of views and a small state tree, so a framework would add size and indirection. Keeping the engine as pure TypeScript makes the economy formulas, purchase rules, and away math directly unit-testable, while the DOM/CSS/canvas split gives precise control over game feel and accessibility.

### Proposed file structure

```text
src/
  content/      upgrades, generators, achievements, copy, tuning constants
  engine/       state types, formulas, actions, tick, selectors, Next Up logic
  save/         versioned load/save, validation, backup, migrations
  ui/           DOM views, shop cards, HUD, modals, focus management
  fx/           DPR-aware canvas effects, particle pool, motion tokens
  audio/        synthesized SFX kit and music scheduler
  styles/       design tokens, layout, components, responsive rules
tests/
  unit/         formulas, costs, milestones, IPO, away math, formatting
  e2e/          browser flows, persistence, mobile layout, keyboard use
```

### Game loop and time

- While the game is active, a `requestAnimationFrame` loop accumulates time and advances the engine in fixed **50ms** steps; the renderer updates DOM text only when a formatted value changes. Long frame stalls are capped per frame so the game never enters a catch-up spiral.
- **All modals pause live simulation** (auto income, buff timers, Golden Bill timers, Hot Streak decay). This avoids pause exploits and makes buff timing predictable. Closing the modal resumes exactly where it stopped.
- When the tab becomes hidden or closed, the game stops ticking and records `savedAt`. On return, it settles away earnings once, updates the save, and resumes with buffs and Golden Bill state restored from saved live seconds.
- No timers are based on wall-clock expiry except `savedAt` for away time. Saving active systems stores remaining live seconds, never a future timestamp.

### Save system

- One primary key plus one backup key in `localStorage`; saves are versioned with a `version` field and validated on load. Unknown or missing fields are filled with safe defaults; invalid numbers and impossible levels are clamped. A corrupt primary falls back to backup, and a toast tells the player progress was recovered.
- Autosave every 5 seconds and after meaningful actions. Save failures (for example, storage disabled) are caught and surfaced once in Settings without interrupting play.
- `Reset Progress` requires typing `RESET` in a modal, wipes game progress and achievements, preserves settings (including audio and motion preferences), and reinitializes the bill serial.
- See [Appendix A](#appendix-a-save-data-shape-v1) for the v1 shape.

### Performance, browser support, and privacy

- Budgets: 60fps on a mid-range recent laptop and a modern phone with a buff and rapid clicking; JS under about 100KB gzipped, CSS under about 20KB gzipped; first interaction in under one second on a normal connection. Cap active particles; reuse canvas sprites; do no layout reads inside the render loop.
- Supported: latest two major versions of Chrome, Edge, Firefox, and Safari (macOS and iOS 16.4+), plus current Android Chrome. Progressive enhancement for Web Audio; no experimental API is required for play.
- Privacy and security: no backend, accounts, analytics, cookies, ads, or third-party runtime requests. All assets and fonts are self-hosted. The production page is a static bundle that can be served from any static host. A restrictive Content Security Policy and safe text-only DOM APIs are used; there is no user-generated HTML.
- The build output is a static `dist/` folder; the project includes scripts for local development, tests, and a production preview.

### Test plan

- **Unit:** click, streak, crit, and Delegation formulas at boundaries; generator costs and bulk sums; caps; milestones; unlock conditions; IPO share math, reset, and persistence; away math including the 4-hour cap and clock rollback; number formatting boundaries; save round-trip and corrupt-save recovery; Next Up priority order.
- **Integration/E2E:** first click pays $1.00; buy Piggy Bank and watch `$/sec` appear; hot streak and crit feedback; Golden Bill spawn/collect/buff expiry; offline modal and no double credit after reload; IPO confirm and reset; save survives reload; reset requires typed confirmation.
- **Devices and accessibility:** desktop and mobile viewports (320px, 360px, 390px, 768px, 1024px, 1440px); keyboard-only loop; focus trap and restoration; reduced-motion mode; audio muted; 200% zoom; Lighthouse accessibility check of at least 95 with no critical axe issues.
- **Robustness:** rapid clicking, rapid purchases, tab hide/show cycles, refresh during a buff or visible Golden Bill, multiple IPOs, and a long idle session without memory or particle growth.

---

## 10. Scope, milestones, and acceptance criteria

### In scope for v1

- Single-page browser game with responsive desktop and mobile layouts.
- Header score, center bill, right-side or bottom-sheet Exchange with Boost Clicks and Auto Income tabs.
- 12 generators, 5 click upgrades, Operations Team, Hot Streak, critical hits, Delegation.
- 12 generator unlock thresholds, four milestone multipliers, bulk buying (×1/×10/Max), and Next Up suggestions.
- Golden Bills with Cash Rush and Bull Run, pause/persistence behavior, and accessible collection.
- IPO prestige loop with share preview, confirmation, celebration, and reset/persist rules.
- Away earnings, autosave, versioned saves, backup recovery, and typed reset confirmation.
- 20 achievements, Stats & Achievements modal, Settings modal, How to Play modal.
- Four bill finishes, custom SVG art, synthesized SFX and original ambient music, reduced-motion and audio controls.
- Automated unit tests, browser smoke tests, accessibility and performance passes, production build.

### Explicitly post-launch (not v1)

- Accounts, cloud saves, leaderboards, sharing cards, or any backend.
- Real-money purchases, ads, battle passes, or loot boxes.
- Additional generators or currencies, challenge modes, seasonal events, daily rewards.
- PWA install/offline caching, localization, save export/import, custom themes beyond the four bill finishes.
- Haptics and extra hotkeys beyond Space/Enter and `G`.

### Build milestones

| Milestone | Deliverable | Review gate |
|---|---|---|
| **0 · Design sign-off** | This document updated with the reviewer's decisions | You approve Section 11 |
| **1 · Engine** | Pure engine + content data + unit tests for economy, purchases, IPO, away math, save logic | Test results and formula spot-checks |
| **2 · Playable shell** | Header, bill button, Next Up, shop tabs/cards, bulk buying, responsive layout, working save | First playable build in browser |
| **3 · Game feel** | Final SVG bill and Buck art, four finishes, canvas effects, synthesized sound and music, microinteractions | Visual/audio review |
| **4 · Complete loop** | Golden Bills, IPO flow, offline modal, achievements, stats, settings, reset, help | Full loop playable start to first IPO and beyond |
| **5 · Hardening** | Accessibility pass, mobile pass, performance pass, E2E tests, production build and run instructions | Final acceptance checklist |

### Definition of done — acceptance checklist

- [ ] From a fresh save, the first click changes cash from $0.00 to exactly $1.00, click count to 1, and shows `+$1.00` feedback. No crit is possible yet.
- [ ] With no upgrades, repeated non-streak clicks pay $1.00; a second click within 1.3 seconds pays the documented 5% Hot Streak bonus; streak caps at level 20; a break resets it with no cash loss.
- [ ] Lucky Penny, Double Down, Power Suit, Firm Handshake, Delegation, Operations Team, milestone multipliers, and all unlock conditions match the tables in Section 6 at boundary cases.
- [ ] Generator cost is the sum of individually rounded unit costs; bulk purchases match repeated singles; caps hold; unaffordable purchases do nothing; cash never goes negative.
- [ ] A Golden Bill cannot spawn before eligibility or while a buff is active; it disappears after 10 seconds if ignored; its buff lasts the stated live duration; timers pause in modals and while away and restore correctly after reload.
- [ ] IPO is impossible below $25M run earnings; share preview matches the formula; confirming resets the run items and preserves lifetime unlocks, shares, achievements, stats, settings, finish unlocks, and serial; the multiplier applies to clicks, Delegation, auto income, and away income exactly once.
- [ ] At $100/sec, 2 hours away credits $360,000; 10 hours away credits $720,000 (4-hour cap); clock rollback credits nothing; a reload never double-credits; amounts count toward run and lifetime earnings.
- [ ] Save and reload restore cash, levels, shares, achievements, settings, streak, buff, and active Golden Bill; corrupt primary save falls back to backup.
- [ ] Next Up follows the priority order, updates after purchases, and its Show action opens and highlights the target without buying it.
- [ ] Every shop card states its effect, next cost, and level/owned status in text; all controls and modals are fully keyboard-operable; focus is trapped and restored; Escape closes modals.
- [ ] In Minimal motion (or system reduced motion), tilt, idle float, blinking, shake, confetti, and coin rain are removed while the game remains fully playable and understandable.
- [ ] The game meets contrast and layout checks at 320px width and 200% zoom, has no horizontal scroll, and respects touch target sizes on mobile.
- [ ] No critical console errors; no failed network requests; no runtime third-party requests; all core flows pass automated tests and a manual browser pass.
- [ ] The production build runs from a clean checkout using the provided local instructions, and the finished build is delivered in the workspace.

---

## 11. Decisions for review

These are the choices where your preference matters most. My recommendation is the default; a simple "approved" or a list of changes is enough for me to finalize the document and start building.

| # | Decision | Recommendation | Notes |
|---|---|---|---|
| 1 | **Platform and stack** | Browser game built with Vite + TypeScript, vanilla DOM/CSS, self-hosted assets, static deploy | Directly playable and shareable by URL, lightweight, easy to test. A single-file HTML/JS build is the fallback if you prefer zero build tooling. |
| 2 | **Art direction and tone** | "Treasury Arcade": warm paper, emerald ink, brass and gold accents; original fictional bill starring Buck; wry, brief copy | Distinctive and premium without looking like a casino. No real currency imagery. |
| 3 | **v1 feature scope** | Everything in Section 10: 12 generators, 5 click upgrades, Operations Team, Hot Streak and crits, Golden Bills, IPO, 20 achievements, away income, 4 bill finishes | A complete-feeling game with no backend. If scope needs trimming, achievements or bill finishes are the easiest items to defer. |
| 4 | **IPO tuning** | Threshold $25M run earnings; shares = `floor(10 × sqrt(run / $25M))`; each share +5% to all cash permanently; shares are never spent; run resets, lifetime unlocks and achievements persist | Gives an active first IPO in roughly 30–45 minutes in simulation. Easy to retune in the content file if you want a shorter or longer first prestige. |
| 5 | **Audio defaults** | SFX on at 70%, original low-volume music on at 20% after the first gesture; prominent quick mute plus separate sliders | Lively first impression without being loud. Can ship with music off if you prefer. |
| 6 | **Names and copy** | Buck the coin mascot; "ONE CLICK NOTE," "IN CLICKS WE TRUST"; shop called The Exchange; "Go Public" for prestige | Keeps the money theme playful and consistent. All copy lives in one content module and is easy to rename. |

Once you confirm these, I will update the document to the approved version and begin with Milestone 1 (engine, formulas, and tests), then move straight into the playable shell.

---

## Appendix A: Save data shape (v1)

Illustrative shape — key names may be finalized in code, but the information and invariants are the contract. All timers are stored as remaining **live seconds**, never future timestamps.

```json
{
  "version": 1,
  "savedAt": 1798348800000,
  "cash": 1284.56,
  "runEarnings": 240550.25,
  "lifetimeEarnings": 1240550.25,
  "shares": 10,
  "ipos": 1,
  "clicks": 812,
  "playSeconds": 2480,
  "levels": {
    "generators": {
      "piggy": 12,
      "lemonade": 8,
      "cornerStore": 3,
      "vending": 1,
      "laundromat": 0,
      "hedgeFund": 0,
      "moneyPrinter": 0,
      "offshore": 0,
      "centralBank": 0,
      "theMint": 0,
      "fortune500": 0,
      "globalReserve": 0
    },
    "click": {
      "firmHandshake": 4,
      "luckyPenny": 1,
      "powerSuit": 1,
      "doubleDown": 0,
      "delegation": 0
    },
    "auto": {
      "operationsTeam": 0
    }
  },
  "hotStreak": { "level": 4, "secondsLeft": 0.8 },
  "buff": { "type": "cashRush", "secondsLeft": 9.4 },
  "goldenBill": {
    "phase": "hidden",
    "spawnIn": 31.2,
    "x": 0.72,
    "y": 0.3,
    "secondsLeft": 0
  },
  "achievements": {
    "firstBuck": 1798341100000,
    "sweetMillion": 1798348000000
  },
  "stats": {
    "crits": 12,
    "bestStreak": 20,
    "goldenBills": 3,
    "bestRate": 264.0,
    "largestClick": 860.0
  },
  "billStyle": "auto",
  "serial": "MC-482913",
  "settings": {
    "muted": false,
    "sfx": 0.7,
    "music": 0.2,
    "motion": "auto",
    "bulk": 1
  }
}
```

**Invariants**

- `cash >= 0`; generator counts are integers `0–100`; upgrade levels are clamped to their caps; `shares` and `ipos` are non-negative integers.
- `stats` fields such as `bestRate` and `bestStreak` only move upward.
- `achievements` is a map of achievement id to unlock timestamp in epoch milliseconds.
- `savedAt` is the only wall-clock field used for away time. Changing the system clock backward yields zero away earnings.
- The backup slot holds the last known-good save and is written in the same way; a failed primary load tries the backup before starting fresh.
