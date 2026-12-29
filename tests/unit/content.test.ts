import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  AUTO_UPGRADE_BY_ID,
  BUFFS,
  CLICK_UPGRADES,
  GENERATORS,
  GOLDEN_FIRST_MAX,
  GOLDEN_FIRST_MIN,
  GOLDEN_LATER_MAX,
  GOLDEN_LATER_MIN,
  GOLDEN_MIN_LIFETIME,
  GOLDEN_VISIBLE_SECONDS,
  IPO_THRESHOLD,
  MILESTONES,
  STREAK_MAX_LEVEL,
  STREAK_WINDOW,
} from '../../src/game/content';
import { ACHIEVEMENT_IDS } from '../../src/game/types';

describe('design content tables', () => {
  it('keeps all twelve generators aligned with the design document', () => {
    expect(
      GENERATORS.map((g) => [g.id, g.name, g.baseCost, g.baseRate, g.unlockAt]),
    ).toEqual([
      ['piggy', 'Piggy Bank', 15, 0.2, 0],
      ['lemonade', 'Lemonade Stand', 120, 1.5, 50],
      ['cornerStore', 'Corner Store', 1_100, 11, 600],
      ['vending', 'Vending Machine', 12_000, 100, 6_000],
      ['laundromat', 'Laundromat', 130_000, 900, 70_000],
      ['hedgeFund', 'Hedge Fund', 1_500_000, 8_500, 800_000],
      ['moneyPrinter', 'Money Printer', 20_000_000, 90_000, 10_000_000],
      ['offshore', 'Offshore Account', 300_000_000, 1_100_000, 120_000_000],
      ['centralBank', 'Central Bank', 5_000_000_000, 15_000_000, 1_000_000_000],
      ['theMint', 'The Mint', 100_000_000_000, 240_000_000, 15_000_000_000],
      ['fortune500', 'Fortune 500', 2_500_000_000_000, 4_500_000_000, 250_000_000_000],
      [
        'globalReserve',
        'Global Reserve',
        75_000_000_000_000,
        90_000_000_000,
        10_000_000_000_000,
      ],
    ]);
  });

  it('keeps all click upgrade costs, growth, caps, and unlocks aligned', () => {
    expect(
      CLICK_UPGRADES.map((u) => [
        u.id,
        u.baseCost,
        u.costMultiplier,
        u.maxLevel,
        u.unlockAt,
      ]),
    ).toEqual([
      ['firmHandshake', 25, 2, 20, 0],
      ['luckyPenny', 150, 7, 5, 150],
      ['powerSuit', 2_500, 12, 5, 1_500],
      ['doubleDown', 60_000, 15, 3, 25_000],
      ['delegation', 1_000_000, 15, 5, 250_000],
    ]);
  });

  it('keeps Operations Team and the shared milestones aligned', () => {
    expect(AUTO_UPGRADE_BY_ID.operationsTeam).toMatchObject({
      baseCost: 50_000,
      costMultiplier: 8,
      maxLevel: 8,
      unlockAt: 25_000,
    });
    expect(MILESTONES).toEqual([
      { owned: 10, multiplier: 2 },
      { owned: 25, multiplier: 3 },
      { owned: 50, multiplier: 5 },
      { owned: 100, multiplier: 8 },
    ]);
  });

  it('keeps Hot Streak, Golden Bill, IPO, and buff constants aligned', () => {
    expect(STREAK_WINDOW).toBe(1.3);
    expect(STREAK_MAX_LEVEL).toBe(20);
    expect(GOLDEN_MIN_LIFETIME).toBe(100);
    expect([GOLDEN_FIRST_MIN, GOLDEN_FIRST_MAX]).toEqual([15, 25]);
    expect([GOLDEN_LATER_MIN, GOLDEN_LATER_MAX]).toEqual([45, 90]);
    expect(GOLDEN_VISIBLE_SECONDS).toBe(10);
    expect(IPO_THRESHOLD).toBe(25_000_000);
    expect(BUFFS.cashRush).toMatchObject({ duration: 15, clickMultiplier: 7, autoMultiplier: 1 });
    expect(BUFFS.bullRun).toMatchObject({ duration: 20, clickMultiplier: 1, autoMultiplier: 2.5 });
  });

  it('defines exactly twenty achievements with unique ids', () => {
    expect(ACHIEVEMENTS).toHaveLength(20);
    expect(new Set(ACHIEVEMENTS.map((achievement) => achievement.id))).toEqual(
      new Set(ACHIEVEMENT_IDS),
    );
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.name.length).toBeGreaterThan(0);
      expect(achievement.requirement.length).toBeGreaterThan(0);
    }
  });
});
