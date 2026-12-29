import { useEffect, useState } from 'react';
import { audio } from '../../audio/AudioEngine';
import { formatDuration, formatMoney, formatMoneyExact, formatRate, formatRateExact } from '../../game/format';
import type { AwayReport } from '../../game/types';
import { useGame } from '../../state/GameContext';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

interface AwayModalProps {
  report: AwayReport;
  onDismiss(): void;
}

export function AwayModal({ report, onDismiss }: AwayModalProps) {
  const { motionMinimal } = useGame();
  const [shown, setShown] = useState(motionMinimal ? report.gain : 0);

  useEffect(() => {
    audio.play('away');
  }, []);

  useEffect(() => {
    if (motionMinimal) {
      setShown(report.gain);
      return undefined;
    }
    let raf = 0;
    const started = performance.now();
    const duration = 950;
    const tick = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - started) / duration));
      const eased = 1 - (1 - progress) ** 3;
      setShown(report.gain * eased);
      if (progress < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [motionMinimal, report.gain]);

  return (
    <Modal
      title="The money kept working"
      eyebrow="Welcome back"
      icon="coinStack"
      size="md"
      onClose={onDismiss}
    >
      <div className="away-hero">
        <div className="away-coin-art" aria-hidden="true">
          <span className="away-coin away-coin--back" />
          <span className="away-coin away-coin--mid" />
          <span className="away-coin away-coin--front">
            <Icon name="coin" size={34} />
          </span>
          <span className="away-spark away-spark--one" />
          <span className="away-spark away-spark--two" />
        </div>
        <span className="eyebrow">Credited while you were away</span>
        <strong className="away-amount" title={formatMoneyExact(report.gain)} data-testid="away-amount">
          +{formatMoney(shown)}
        </strong>
        <p className="away-lede">
          Your automatic income kept earning at half rate, without needing a click.
        </p>
      </div>

      <dl className="away-breakdown">
        <div>
          <dt>Time away</dt>
          <dd>
            {formatDuration(report.awaySeconds)}
            <small>{report.capped ? 'Capped at 4h 0m of credit' : 'Under the 4-hour cap'}</small>
          </dd>
        </div>
        <div>
          <dt>Live income rate</dt>
          <dd title={`${formatRateExact(report.rate)} unbuffed`}>
            {formatRate(report.rate)}
            <small>Buffs do not apply while away</small>
          </dd>
        </div>
        <div>
          <dt>Away rate</dt>
          <dd>
            50%
            <small>For {formatDuration(report.creditedSeconds)} of credited time</small>
          </dd>
        </div>
      </dl>

      <div className="away-credited-note">
        <Icon name="shield" size={18} />
        <p>
          <strong>Already added to your balance and saved.</strong> Closing this window will not
          add it again. Buffs, Hot Streak, and Golden Bill timers were paused while you were away.
        </p>
      </div>

      <div className="modal-actions">
        <button
          type="button"
          className="button button--primary button--large"
          onClick={onDismiss}
          data-testid="away-dismiss"
        >
          Back to business
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
    </Modal>
  );
}
