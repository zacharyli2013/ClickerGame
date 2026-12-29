import { useGame, type ToastKind } from '../state/GameContext';
import { Icon, type IconName } from './Icon';

const TOAST_ICONS: Record<Exclude<ToastKind, 'receipt'>, IconName> = {
  achievement: 'trophy',
  unlock: 'sparkle',
  golden: 'goldenBill',
  generic: 'info',
  finish: 'gem',
  milestone: 'trendUp',
};

export function ToastViewport() {
  const { toasts } = useGame();
  const visible = toasts.filter((toast) => toast.kind !== 'receipt').slice(-3);

  return (
    <div className="toast-viewport" aria-hidden="true">
      {visible.map((toast) => {
        const kind = toast.kind as Exclude<ToastKind, 'receipt'>;
        return (
          <div key={toast.id} className={`toast toast--${toast.kind}`}>
            <span className="toast-icon">
              <Icon name={TOAST_ICONS[kind]} size={19} />
            </span>
            <div className="toast-copy">
              <span className="toast-title">{toast.title}</span>
              {toast.detail ? <span className="toast-detail">{toast.detail}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
