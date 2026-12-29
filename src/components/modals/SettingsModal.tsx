import type { CSSProperties } from 'react';
import { FINISH_PALETTES } from '../../art/Banknote';
import { FINISHES, FINISH_BY_ID } from '../../game/content';
import { formatMoney, formatMultiplier } from '../../game/format';
import type { FinishPreference, MotionSetting } from '../../game/types';
import { useGame } from '../../state/GameContext';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

const MOTION_OPTIONS: Array<{ value: MotionSetting; label: string; detail: string }> = [
  {
    value: 'auto',
    label: 'Auto',
    detail: "Follow your device's reduced-motion setting.",
  },
  {
    value: 'full',
    label: 'Full',
    detail: 'Tilt, float, particles, and celebratory motion.',
  },
  {
    value: 'minimal',
    label: 'Minimal',
    detail: 'No tilt, float, blink, shake, confetti, or coin rain.',
  },
];

function savedTimeLabel(timestamp: number | null): string {
  if (!timestamp) return 'Not saved yet';
  try {
    return `Saved at ${new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    })}`;
  } catch {
    return 'Saved';
  }
}

interface SettingsModalProps {
  onClose(): void;
  onReset(): void;
}

export function SettingsModal({ onClose, onReset }: SettingsModalProps) {
  const {
    state,
    updateSettings,
    setBillStyle,
    motionMinimal,
    activeFinish,
    lastSavedAt,
    saveError,
  } = useGame();
  const settings = state.settings;
  const sfxPercent = Math.round(settings.sfx * 100);
  const musicPercent = Math.round(settings.music * 100);

  const finishOptions: Array<{
    id: FinishPreference;
    name: string;
    flavor: string;
    unlocked: boolean;
    unlockAt: number;
  }> = [
    {
      id: 'auto',
      name: 'Auto',
      flavor: `Uses your best unlocked finish. Now showing ${FINISH_BY_ID[activeFinish].name}.`,
      unlocked: true,
      unlockAt: 0,
    },
    ...FINISHES.map((finish) => ({
      id: finish.id as FinishPreference,
      name: finish.name,
      flavor: finish.flavor,
      unlocked: state.lifetimeEarnings >= finish.unlockAt,
      unlockAt: finish.unlockAt,
    })),
  ];

  const swatchesFor = (id: FinishPreference) => {
    const finishId = id === 'auto' ? activeFinish : id;
    const palette = FINISH_PALETTES[finishId];
    return [palette.paperTop, palette.ink, palette.foilB, palette.gold];
  };

  const sliderStyle = (percent: number) =>
    ({ '--range-value': `${percent}%` }) as CSSProperties;

  return (
    <Modal
      title="Settings"
      eyebrow="Make it yours"
      icon="settings"
      size="lg"
      onClose={onClose}
    >
      <div className="settings-sections">
        <section className="settings-section" aria-labelledby="settings-sound-heading">
          <div className="settings-section-head">
            <div>
              <h3 id="settings-sound-heading">Sound &amp; music</h3>
              <p>Every cue is synthesized locally. Silence is always a valid way to play.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.muted}
              className={`toggle-switch${settings.muted ? ' is-on' : ''}`}
              onClick={() => updateSettings({ muted: !settings.muted })}
              title={settings.muted ? 'Unmute all sound' : 'Mute all sound'}
              data-testid="settings-mute"
            >
              <span className="toggle-knob" aria-hidden="true" />
              <span>{settings.muted ? 'Muted' : 'Sound on'}</span>
            </button>
          </div>

          <div className="slider-row">
            <label htmlFor="sfx-volume">Sound effects</label>
            <input
              id="sfx-volume"
              type="range"
              min={0}
              max={100}
              step={1}
              value={sfxPercent}
              style={sliderStyle(sfxPercent)}
              aria-valuetext={`${sfxPercent} percent`}
              onChange={(event) => updateSettings({ sfx: Number(event.target.value) / 100 })}
            />
            <output htmlFor="sfx-volume">{sfxPercent}%</output>
          </div>
          <div className="slider-row">
            <label htmlFor="music-volume">Music</label>
            <input
              id="music-volume"
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicPercent}
              style={sliderStyle(musicPercent)}
              aria-valuetext={`${musicPercent} percent`}
              onChange={(event) => updateSettings({ music: Number(event.target.value) / 100 })}
            />
            <output htmlFor="music-volume">{musicPercent}%</output>
          </div>
        </section>

        <section className="settings-section" aria-labelledby="settings-motion-heading">
          <div className="settings-section-head">
            <div>
              <h3 id="settings-motion-heading">Motion</h3>
              <p>
                {motionMinimal
                  ? 'Minimal motion is active: core feedback stays, spectacle is removed.'
                  : 'Full motion is active: the bill tilts, floats, and celebrates with you.'}
              </p>
            </div>
          </div>
          <fieldset className="choice-fieldset">
            <legend className="sr-only">Motion level</legend>
            <div className="choice-row choice-row--three">
              {MOTION_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`choice-card${settings.motion === option.value ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="motion-setting"
                    value={option.value}
                    checked={settings.motion === option.value}
                    onChange={() => updateSettings({ motion: option.value })}
                    className="choice-input"
                  />
                  <span className="choice-mark" aria-hidden="true" />
                  <span className="choice-text">
                    <strong>{option.label}</strong>
                    <small>{option.detail}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="settings-section" aria-labelledby="settings-finish-heading">
          <div className="settings-section-head">
            <div>
              <h3 id="settings-finish-heading">Bill finish</h3>
              <p>Finishes are cosmetic. Your serial number and artwork stay yours.</p>
            </div>
            <span className="finish-current">
              Now showing <strong>{FINISH_BY_ID[activeFinish].name}</strong>
            </span>
          </div>
          <fieldset className="choice-fieldset">
            <legend className="sr-only">Bill finish</legend>
            <div className="choice-row choice-row--finish">
              {finishOptions.map((option) => {
                const selected = state.billStyle === option.id;
                return (
                  <label
                    key={option.id}
                    className={`choice-card finish-card${selected ? ' is-selected' : ''}${option.unlocked ? '' : ' is-disabled'}`}
                  >
                    <input
                      type="radio"
                      name="finish-setting"
                      value={option.id}
                      checked={selected}
                      disabled={!option.unlocked}
                      onChange={() => setBillStyle(option.id)}
                      className="choice-input"
                    />
                    <span className="finish-swatches" aria-hidden="true">
                      {swatchesFor(option.id).map((color, index) => (
                        <i key={`${option.id}-${index}`} style={{ background: color }} />
                      ))}
                    </span>
                    <span className="choice-text">
                      <strong>
                        {option.name}
                        {!option.unlocked ? <Icon name="lock" size={13} /> : null}
                      </strong>
                      <small>
                        {option.unlocked
                          ? option.flavor
                          : `Unlocks at ${formatMoney(option.unlockAt)} lifetime earned.`}
                      </small>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>

        <section className="settings-section settings-section--save" aria-labelledby="settings-save-heading">
          <div className="settings-section-head">
            <div>
              <h3 id="settings-save-heading">Saving</h3>
              <p>
                Progress saves every five seconds, when you leave, and after every purchase or IPO.
                Saves never leave this device.
              </p>
            </div>
          </div>
          {saveError ? (
            <div className="save-warning" role="status">
              <Icon name="alert" size={18} />
              <div>
                <strong>Saving is unavailable</strong>
                <p>{saveError} Progress may not survive a reload.</p>
              </div>
            </div>
          ) : (
            <div className="save-status" data-testid="save-status">
              <span className="save-state-dot" aria-hidden="true" />
              <span key={lastSavedAt ?? 'pending'} className="saved-indicator">
                {savedTimeLabel(lastSavedAt)}
              </span>
              <span className="save-meta">
                Backups kept automatically · Serial {state.serial}
              </span>
            </div>
          )}
        </section>

        <section className="settings-section settings-section--danger" aria-labelledby="settings-reset-heading">
          <div className="settings-section-head">
            <div>
              <h3 id="settings-reset-heading">Start over</h3>
              <p>Reset your progress while keeping your audio, motion, and buy-amount settings.</p>
            </div>
            <button
              type="button"
              className="button button--danger-soft"
              onClick={onReset}
              data-testid="open-reset"
            >
              <Icon name="reset" size={17} />
              Reset Progress
            </button>
          </div>
        </section>
      </div>
      <p className="modal-footnote settings-footnote">
        Money Clicker is played entirely in your browser. No accounts, ads, analytics, or purchases.
        Current all-cash multiplier: {formatMultiplier(1 + 0.05 * state.shares)}.
      </p>
    </Modal>
  );
}
