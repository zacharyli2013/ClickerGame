import { Icon, type IconName } from '../Icon';
import { Modal } from '../Modal';

interface HelpStep {
  icon: IconName;
  title: string;
  body: string;
}

const STEPS: HelpStep[] = [
  {
    icon: 'cursorClick',
    title: 'Click a buck',
    body: 'The bill pays at least $1.00 on a fresh game. Click again within 1.3 seconds to build a Hot Streak: each level adds +5% to your click core, up to ×2.00 at level 20. If the window lapses, the streak resets to zero. Nothing is taken away.',
  },
  {
    icon: 'coinStack',
    title: 'Build automatic income',
    body: 'Buy generators in The Exchange. They earn every second while you play, and 50% of their unbuffed rate for up to four hours while you are away. Every generator multiplies its whole output at 10, 25, 50, and 100 owned: ×2, ×3, ×5, then ×8.',
  },
  {
    icon: 'sparkle',
    title: 'Upgrade your clicks',
    body: 'Firm Handshake raises base pay. Lucky Penny unlocks critical hits. Power Suit compounds the click core. Double Down makes crits bigger. Delegation adds a share of your live $/sec to each click — but crits never multiply that share.',
  },
  {
    icon: 'goldenBill',
    title: 'Catch Golden Bills',
    body: 'Once you have earned $100 lifetime and own an income source, a Golden Bill appears every so often for 10 seconds. It grants one timed buff: Cash Rush (×7 clicks for 15 seconds) or Bull Run (×2.5 automatic income for 20 seconds). Buffs and Golden Bill timers pause while a dialog is open or you are away.',
  },
  {
    icon: 'ticket',
    title: 'Go public',
    body: 'At $25M earned in a single run, you can go public. The run resets for permanent Shares: each Share adds +5% to every dollar you earn, forever. Lifetime unlocks, achievements, stats, finishes, settings, and your serial persist.',
  },
];

export function HelpModal({ onClose }: { onClose(): void }) {
  return (
    <Modal title="How to play" eyebrow="Field guide" icon="help" size="lg" onClose={onClose}>
      <p className="help-lede">
        Click a buck. Build an empire. Make it rain. Everything here is optional except the first
        satisfying click.
      </p>

      <ol className="help-steps">
        {STEPS.map((step, index) => (
          <li className="help-step" key={step.title}>
            <span className="help-step-number" aria-hidden="true">
              {index + 1}
            </span>
            <span className="help-step-icon" aria-hidden="true">
              <Icon name={step.icon} size={22} />
            </span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="help-controls" aria-labelledby="help-controls-heading">
        <h3 id="help-controls-heading">Controls &amp; shortcuts</h3>
        <dl className="shortcut-grid">
          <div>
            <dt>
              <kbd>Space</kbd> / <kbd>Enter</kbd>
            </dt>
            <dd>Click the bill when it is focused, or press Space with nothing else focused.</dd>
          </div>
          <div>
            <dt>
              <kbd>G</kbd>
            </dt>
            <dd>Collect an active Golden Bill when no dialog or text field has focus.</dd>
          </div>
          <div>
            <dt>
              <kbd>Esc</kbd>
            </dt>
            <dd>Close the topmost dialog. Focus returns to where you were.</dd>
          </div>
          <div>
            <dt>
              <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>
            </dt>
            <dd>Move through every control with a visible focus ring. Dialog focus stays inside.</dd>
          </div>
        </dl>
      </section>

      <div className="help-notes">
        <p>
          <Icon name="info" size={17} />
          <span>
            Exact costs and totals appear in tooltips and accessible labels. The HUD truncates
            balances and rounds costs up, so a shown price is never lower than the real one.
          </span>
        </p>
        <p>
          <Icon name="shield" size={17} />
          <span>
            No accounts, ads, analytics, purchases, or network requests. Your save lives in this
            browser, with a silent backup slot for recovery.
          </span>
        </p>
      </div>
    </Modal>
  );
}
