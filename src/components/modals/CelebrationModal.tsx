import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { EffectsCanvas, type FxHandle } from '../../fx/EffectsCanvas';
import { formatMultiplier, formatWhole } from '../../game/format';
import { useGame } from '../../state/GameContext';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

export interface CelebrationData {
  sharesGained: number;
  newShares: number;
  newMultiplier: number;
  ipos: number;
}

interface CelebrationModalProps extends CelebrationData {
  onDone(): void;
}

const TICKER_COLORS = ['#F4CC6A', '#FFF9EC', '#DE5D3F', '#17A673', '#D6A23C', '#9ADFC1'];

const TICKER_PIECES = Array.from({ length: 34 }, (_, index) => {
  const style = {
    left: `${(index * 37 + 11) % 100}%`,
    animationDelay: `${(index % 7) * 0.1}s`,
    animationDuration: `${1.65 + ((index * 7) % 9) * 0.075}s`,
    '--ticker-x': `${(index % 2 === 0 ? 1 : -1) * (18 + ((index * 13) % 42))}px`,
    '--ticker-r': `${(index * 47) % 360}deg`,
    width: `${index % 5 === 0 ? 8 : 5 + (index % 4) * 2}px`,
    height: `${index % 5 === 0 ? 24 : 9 + (index % 3) * 2}px`,
    backgroundColor: TICKER_COLORS[index % TICKER_COLORS.length],
  } as CSSProperties;
  return { id: index, style };
});

export function CelebrationModal({
  sharesGained,
  newShares,
  newMultiplier,
  ipos,
  onDone,
}: CelebrationModalProps) {
  const { motionMinimal, announce } = useGame();
  const fxRef = useRef<FxHandle | null>(null);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    announce(
      `${sharesGained} Shares issued. Your all-cash multiplier is now ${formatMultiplier(newMultiplier)}.`,
    );
    // The announcement is for this IPO result only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const duration = motionMinimal ? 650 : 2300;
    const timer = window.setTimeout(finish, duration);
    return () => window.clearTimeout(timer);
  }, [finish, motionMinimal]);

  useEffect(() => {
    if (motionMinimal) return undefined;
    const first = window.requestAnimationFrame(() => fxRef.current?.emitConfetti());
    const second = window.setTimeout(() => fxRef.current?.emitConfetti(), 430);
    return () => {
      window.cancelAnimationFrame(first);
      window.clearTimeout(second);
    };
  }, [motionMinimal]);

  const ariaLabel = `Initial public offering complete. ${sharesGained} Shares issued. All-cash multiplier ${formatMultiplier(newMultiplier)}.`;

  return (
    <Modal
      bare
      size="md"
      className="celebration-dialog"
      ariaLabel={ariaLabel}
      onSkip={finish}
    >
      <div className="celebration-content" onClick={finish} data-testid="celebration">
        <div className="celebration-radiance" aria-hidden="true" />
        <span className="celebration-kicker">
          <Icon name="bell" size={16} />
          The bell has rung
        </span>
        <h2 className="celebration-title">You&apos;re public.</h2>
        <p className="celebration-subtitle">
          Money Clicker is trading under a brand-new ticker: <strong>BUCK</strong>.
        </p>

        <div className="share-certificate">
          <div className="certificate-inner">
            <span className="certificate-eyebrow">Share certificate · Money Clicker</span>
            <div className="certificate-main">
              <span className="certificate-number" data-testid="celebration-shares">
                +{formatWhole(sharesGained)}
              </span>
              <span className="certificate-label">Shares issued</span>
            </div>
            <div className="certificate-meta">
              <div>
                <span>All-cash multiplier</span>
                <strong data-testid="celebration-multiplier">{formatMultiplier(newMultiplier)}</strong>
              </div>
              <div>
                <span>Total shares</span>
                <strong>{formatWhole(newShares)}</strong>
              </div>
              <div>
                <span>IPO</span>
                <strong>#{formatWhole(ipos)}</strong>
              </div>
            </div>
            <p className="certificate-note">
              Every dollar from here on pays {formatMultiplier(newMultiplier)} — clicks,
              Delegation, automatic income, and even time away.
            </p>
            <div className="share-stamp" aria-hidden="true">
              <span>Approved</span>
              <small>Bank of Money Clicker</small>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="button celebration-continue"
          onClick={(event) => {
            event.stopPropagation();
            finish();
          }}
          data-testid="celebration-continue"
        >
          Continue building
          <Icon name="arrowRight" size={18} />
        </button>
        <p className="celebration-skip-hint">Click anywhere or press Esc to skip</p>
      </div>

      {!motionMinimal ? (
        <div className="ticker-tape" aria-hidden="true">
          {TICKER_PIECES.map((piece) => (
            <span key={piece.id} className="ticker-piece" style={piece.style} />
          ))}
        </div>
      ) : null}
      <EffectsCanvas ref={fxRef} minimal={motionMinimal} celebration className="celebration-fx" />
    </Modal>
  );
}
