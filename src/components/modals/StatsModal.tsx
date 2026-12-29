import { ACHIEVEMENTS } from '../../game/content';
import { allCashMultiplier } from '../../game/economy';
import {
  formatDuration,
  formatMoney,
  formatMoneyExact,
  formatMultiplier,
  formatRate,
  formatRateExact,
  formatWhole,
} from '../../game/format';
import { useGame } from '../../state/GameContext';
import { Icon, type IconName } from '../Icon';
import { Modal } from '../Modal';

interface StatItem {
  label: string;
  value: string;
  exact: string;
  icon: IconName;
}

function formatUnlockDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Unlocked';
  }
}

export function StatsModal({ onClose }: { onClose(): void }) {
  const { state } = useGame();
  const unlockedCount = ACHIEVEMENTS.filter((achievement) => state.achievements[achievement.id] !== undefined).length;
  const multiplier = allCashMultiplier(state.shares);
  const achievementProgress = unlockedCount / ACHIEVEMENTS.length;

  const stats: StatItem[] = [
    {
      label: 'Cash on hand',
      value: formatMoney(state.cash),
      exact: formatMoneyExact(state.cash),
      icon: 'wallet',
    },
    {
      label: 'Lifetime earned',
      value: formatMoney(state.lifetimeEarnings),
      exact: formatMoneyExact(state.lifetimeEarnings),
      icon: 'coin',
    },
    {
      label: 'Earned this run',
      value: formatMoney(state.runEarnings),
      exact: formatMoneyExact(state.runEarnings),
      icon: 'trendUp',
    },
    {
      label: 'Shares owned',
      value: `${formatWhole(state.shares)} · ${formatMultiplier(multiplier)}`,
      exact: `${formatWhole(state.shares)} shares. All cash ×${multiplier.toFixed(4)}.`,
      icon: 'ticket',
    },
    {
      label: 'IPOs completed',
      value: formatWhole(state.ipos),
      exact: formatWhole(state.ipos),
      icon: 'bell',
    },
    {
      label: 'Manual clicks',
      value: formatWhole(state.clicks),
      exact: formatWhole(state.clicks),
      icon: 'cursorClick',
    },
    {
      label: 'Critical hits',
      value: formatWhole(state.stats.crits),
      exact: formatWhole(state.stats.crits),
      icon: 'spark',
    },
    {
      label: 'Best Hot Streak',
      value: `${formatWhole(state.stats.bestStreak)} / 20`,
      exact: `Best Hot Streak level ${state.stats.bestStreak} of 20. Next-click bonus ×${(1 + 0.05 * state.stats.bestStreak).toFixed(2)}.`,
      icon: 'flame',
    },
    {
      label: 'Golden Bills caught',
      value: formatWhole(state.stats.goldenBills),
      exact: formatWhole(state.stats.goldenBills),
      icon: 'goldenBill',
    },
    {
      label: 'Best live income',
      value: formatRate(state.stats.bestRate),
      exact: formatRateExact(state.stats.bestRate),
      icon: 'coinStack',
    },
    {
      label: 'Largest single click',
      value: formatMoney(state.stats.largestClick),
      exact: formatMoneyExact(state.stats.largestClick),
      icon: 'sparkle',
    },
    {
      label: 'Time played',
      value: formatDuration(state.playSeconds),
      exact: `${state.playSeconds.toFixed(1)} seconds of live play`,
      icon: 'clock',
    },
    {
      label: 'Away earnings, all time',
      value: formatMoney(state.stats.awayEarnings),
      exact: formatMoneyExact(state.stats.awayEarnings),
      icon: 'moon',
    },
  ];

  return (
    <Modal
      title="Stats & achievements"
      eyebrow="Your ledger"
      icon="stats"
      size="xl"
      onClose={onClose}
    >
      <div className="ledger-spotlight" aria-label="Lifetime totals">
        <div>
          <span className="eyebrow">Lifetime earnings</span>
          <strong className="ledger-big" title={formatMoneyExact(state.lifetimeEarnings)}>
            {formatMoney(state.lifetimeEarnings)}
          </strong>
        </div>
        <div className="ledger-spotlight-side">
          <div>
            <span>All-cash multiplier</span>
            <strong>{formatMultiplier(multiplier)}</strong>
          </div>
          <div>
            <span>Bill serial</span>
            <strong className="mono">{state.serial}</strong>
          </div>
        </div>
      </div>

      <dl className="stats-grid">
        {stats.map((stat) => (
          <div className="stat-tile" key={stat.label} title={stat.exact}>
            <span className="stat-icon" aria-hidden="true">
              <Icon name={stat.icon} size={18} />
            </span>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className="achievements-section" aria-labelledby="achievements-heading">
        <div className="achievements-head">
          <div>
            <span className="eyebrow">Stamps in the ledger</span>
            <h3 id="achievements-heading">Achievements</h3>
          </div>
          <span className="achievement-count" data-testid="achievement-count">
            {unlockedCount} / {ACHIEVEMENTS.length} collected
          </span>
        </div>
        <div
          className="progress-track achievements-progress"
          role="progressbar"
          aria-label="Achievements collected"
          aria-valuemin={0}
          aria-valuemax={ACHIEVEMENTS.length}
          aria-valuenow={unlockedCount}
          aria-valuetext={`${unlockedCount} of ${ACHIEVEMENTS.length} achievements collected`}
        >
          <span className="progress-fill" style={{ width: `${achievementProgress * 100}%` }} />
        </div>

        <ul className="achievement-grid">
          {ACHIEVEMENTS.map((achievement) => {
            const timestamp = state.achievements[achievement.id];
            const unlocked = timestamp !== undefined;
            return (
              <li
                key={achievement.id}
                className={`achievement-card${unlocked ? ' is-unlocked' : ' is-locked'}`}
                data-testid={`achievement-${achievement.id}`}
                data-unlocked={unlocked ? 'true' : 'false'}
              >
                <span className="achievement-stamp" aria-hidden="true">
                  <Icon
                    name={unlocked ? (achievement.icon as IconName) : 'lock'}
                    size={24}
                  />
                </span>
                <div className="achievement-copy">
                  <strong>{achievement.name}</strong>
                  <p>{achievement.requirement}</p>
                  <span className="achievement-state">
                    {unlocked ? `Unlocked ${formatUnlockDate(timestamp)}` : 'Locked'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="modal-footnote">
          Achievements are keepsakes. They never change the economy, drop rates, or your Shares.
        </p>
      </section>
    </Modal>
  );
}
