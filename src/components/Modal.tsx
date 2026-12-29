import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from './Icon';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  title?: string;
  eyebrow?: string;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClose?: () => void;
  onSkip?: () => void;
  children: ReactNode;
  className?: string;
  bare?: boolean;
  ariaLabel?: string;
  initialFocusSelector?: string;
}

export function Modal({
  title,
  eyebrow,
  icon,
  size = 'md',
  onClose,
  onSkip,
  children,
  className,
  bare = false,
  ariaLabel,
  initialFocusSelector,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const closeRef = useRef<() => void>(() => undefined);
  const titleId = useId();

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const frame = window.requestAnimationFrame(() => {
      if (!dialog) return;
      if (initialFocusSelector) {
        const custom = dialog.querySelector<HTMLElement>(initialFocusSelector);
        if (custom) {
          custom.focus();
          return;
        }
      }
      if (bare) {
        dialog.focus();
        return;
      }
      const heading = headingRef.current;
      if (heading) heading.focus();
      else dialog.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
    // Focus handling is intentionally mount/unmount only for each modal instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skipOrClose = () => {
    if (onSkip) onSkip();
    else onClose?.();
  };
  closeRef.current = skipOrClose;

  // Escape is handled at the window level so it still closes the dialog while
  // focus is moving between replaced dialogs or has not landed on the heading
  // yet. Only one dialog can be mounted at a time.
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      closeRef.current();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const handleOverlayMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) skipOrClose();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (element) => element.getAttribute('aria-hidden') !== 'true' && !element.hasAttribute('hidden'),
    );
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === headingRef.current || active === dialog || !dialog.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className={`modal-overlay${bare ? ' modal-overlay--bare' : ''}`}
      onMouseDown={handleOverlayMouseDown}
      data-testid="modal-overlay"
    >
      <div
        ref={dialogRef}
        className={`modal-card modal-card--${size}${bare ? ' modal-card--bare' : ''}${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={bare ? undefined : titleId}
        aria-label={bare ? ariaLabel : undefined}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        data-testid="modal"
      >
        {!bare ? (
          <header className="modal-header">
            <div className="modal-heading-wrap">
              {icon ? (
                <span className="modal-icon" aria-hidden="true">
                  <Icon name={icon} size={22} />
                </span>
              ) : null}
              <div>
                {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
                <h2 className="modal-title" id={titleId} ref={headingRef} tabIndex={-1}>
                  {title}
                </h2>
              </div>
            </div>
            {onClose ? (
              <button
                type="button"
                className="icon-button modal-close"
                aria-label="Close dialog"
                title="Close"
                onClick={onClose}
                data-testid="modal-close"
              >
                <Icon name="close" size={20} />
              </button>
            ) : null}
          </header>
        ) : null}
        <div className="modal-body" tabIndex={0}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
