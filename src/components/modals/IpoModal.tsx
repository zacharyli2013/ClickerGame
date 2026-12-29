import { previewIpo } from '../../game/engine';
import { formatMoney, formatMoneyExact, formatMultiplier, formatWhole } from '../../game/format';
import { useGame } from '../../state/GameContext';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

interface IpoModalProps {
  onClose(): void;
  onConfirm(): void;
}

export function IpoModal({ onClose, onConfirm }: IpoModalProps) {
  const { state } = useGame();
  const preview = previewIpo(state);

  return (
    <Modal
      title="Take Money Clicker public"
      eyebrow="Initial public offering"
      icon="ticket"
      size="lg"
      onClose={onClose}
    >
      <p className="ipo-lede">
        The bell is ready. Going public ends this run and issues permanent Shares. Each Share adds
        +5% to every dollar you earn from then on.
      </p>

      <div className="ipo-preview-ticket">
        <div className="ipo-preview-head">
          <span>Share certificate · preview</span>
          <span className="mono">Serial {state.serial}</span>
        </div>
        <div className="ipo-preview-main">
          <div>
            <span className="eyebrow">Shares issued</span>
            <strong className="ipo-shares-gained" data-testid="ipo-shares-gained">
              +{formatWhole(preview.sharesGained)}
            </strong>
          </div>
          <div className="ipo-preview-multiplier">
            <span>All-cash multiplier</span>
            <div>
              <strong>{formatMultiplier(preview.currentMultiplier)}</strong>
              <Icon name="arrowRight" size={18} />
              <strong className="is-new">{formatMultiplier(preview.newMultiplier)}</strong>
            </div>
          </div>
        </div>
        <dl className="ipo-preview-rows">
          <div>
            <dt>Run earnings at confirmation</dt>
            <dd>{formatMoneyExact(preview.runEarnings)}</dd>
          </div>
          <div>
            <dt>Shares before → after</dt>
            <dd>
              {formatWhole(preview.currentShares)} → {formatWhole(preview.newShares)}
            </dd>
          </div>
          <div>
            <dt>Share formula</dt>
            <dd className="ipo-formula">floor(10 × √(run ÷ $25M))</dd>
          </div>
        </dl>
        <p className="ipo-preview-note">
          Shares are calculated at the moment you confirm. Waiting longer in this run can issue
          more.
        </p>
      </div>

      {preview.eligible ? (
        <>
          <div className="ipo-reset-grid">
            <section className="ipo-list ipo-list--reset" aria-labelledby="ipo-resets-heading">
              <h3 id="ipo-resets-heading">
                <Icon name="reset" size={17} />
                Resets
              </h3>
              <ul>
                <li>Cash and run earnings</li>
                <li>Generators and Operations Team</li>
                <li>Click upgrades, Hot Streak, buffs, and Golden Bills</li>
              </ul>
            </section>
            <section className="ipo-list ipo-list--keeps" aria-labelledby="ipo-keeps-heading">
              <h3 id="ipo-keeps-heading">
                <Icon name="shield" size={17} />
                Stays with you
              </h3>
              <ul>
                <li>Lifetime earnings and shop unlocks</li>
                <li>Every Share, plus all achievements and stats</li>
                <li>Settings, bill finishes, and your serial number</li>
              </ul>
            </section>
          </div>
          <p className="ipo-warning-note">
            Run earnings are {formatMoney(state.runEarnings)} today. Confirm only when you are
            happy with the share count above.
          </p>
        </>
      ) : (
        <div className="ipo-not-ready" role="status">
          <Icon name="clock" size={20} />
          <div>
            <strong>Not ready to go public yet</strong>
            <p>
              Earn {formatMoney(25_000_000)} in a single run first. You have{' '}
              {formatMoney(state.runEarnings)} this run.
            </p>
          </div>
        </div>
      )}

      <div className="modal-actions">
        <button type="button" className="button button--quiet" onClick={onClose} data-testid="ipo-cancel">
          Cancel
        </button>
        <button
          type="button"
          className="button button--ipo button--large"
          onClick={onConfirm}
          disabled={!preview.eligible}
          data-testid="ipo-confirm"
        >
          <Icon name="bell" size={18} />
          Go Public · +{formatWhole(preview.sharesGained)} shares
        </button>
      </div>
    </Modal>
  );
}
