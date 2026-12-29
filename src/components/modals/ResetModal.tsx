import { useState } from 'react';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

interface ResetModalProps {
  onCancel(): void;
  onConfirm(): void;
}

export function ResetModal({ onCancel, onConfirm }: ResetModalProps) {
  const [typed, setTyped] = useState('');
  const confirmed = typed === 'RESET';

  return (
    <Modal
      title="Reset progress"
      eyebrow="Danger zone"
      icon="alert"
      size="sm"
      onClose={onCancel}
      initialFocusSelector="#reset-confirm-input"
    >
      <form
        className="reset-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (confirmed) onConfirm();
        }}
      >
        <div className="reset-warning">
          <span className="reset-warning-icon" aria-hidden="true">
            <Icon name="alert" size={24} />
          </span>
          <div>
            <strong>This cannot be undone.</strong>
            <p>
              Every dollar, upgrade, Share, achievement, stat, unlocked finish, and your bill
              serial will be erased. A fresh game starts at $0.00 with a new serial number.
            </p>
          </div>
        </div>

        <ul className="reset-list">
          <li>
            <Icon name="check" size={16} />
            <span>Kept: sound, music, motion, mute, and buy-amount settings.</span>
          </li>
          <li>
            <Icon name="reset" size={16} />
            <span>Erased: lifetime earnings, Shares, IPOs, and shop unlocks.</span>
          </li>
          <li>
            <Icon name="reset" size={16} />
            <span>Erased: the backup save slot is overwritten immediately.</span>
          </li>
        </ul>

        <label className="reset-label" htmlFor="reset-confirm-input">
          Type <strong>RESET</strong> to confirm
        </label>
        <input
          id="reset-confirm-input"
          className="text-input"
          type="text"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          placeholder="RESET"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="reset-hint"
          data-testid="reset-input"
        />
        <p id="reset-hint" className="reset-hint">
          The confirmation is case-sensitive. Nothing is erased until you press the button below.
        </p>

        <div className="modal-actions">
          <button type="button" className="button button--quiet" onClick={onCancel} data-testid="reset-cancel">
            Cancel
          </button>
          <button
            type="submit"
            className="button button--danger"
            disabled={!confirmed}
            data-testid="reset-confirm"
          >
            <Icon name="reset" size={17} />
            Reset Progress
          </button>
        </div>
      </form>
    </Modal>
  );
}
