import { useEffect, useRef } from 'react';
import '@/components/Modal.css';

/**
 * Open modals in mount order, innermost last. Escape closes only the topmost
 * one, so an editor stacked above the card sheet (or above another modal)
 * never closes both. Each mount registers its own token and its cleanup
 * removes it, so React StrictMode's mount → unmount → mount leaves exactly one
 * entry.
 */
const openModals: object[] = [];

interface ModalProps {
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  onEscPress?: () => void;
  /**
   * When set, children are wrapped in a body div carrying this class. Canonical
   * value is "modal-body" (padding, column layout, scrolling — Modal.css),
   * optionally extended with a per-modal modifier: "modal-body foo-editor-body".
   * Omit only for deliberately full-bleed layouts (e.g. the entity picker's
   * search bar + result list).
   */
  bodyClassName?: string;
  /**
   * `sheet` anchors the dialog to the bottom edge at full width — the card
   * sheet of the compact roster (`shared-compact-roster`). Default: centred.
   */
  variant?: 'center' | 'sheet';
}

export function Modal({
  onClose,
  title,
  children,
  footer,
  className,
  onEscPress,
  bodyClassName,
  variant = 'center',
}: ModalProps) {
  // Handlers live in refs so the stack registration below runs once per mount:
  // re-registering on every new `onClose` identity would move a lower modal to
  // the top of the stack whenever its parent re-rendered.
  const onCloseRef = useRef(onClose);
  const onEscPressRef = useRef(onEscPress);
  useEffect(() => {
    onCloseRef.current = onClose;
    onEscPressRef.current = onEscPress;
  });

  useEffect(() => {
    const self = {};
    openModals.push(self);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || openModals[openModals.length - 1] !== self) return;
      if (onEscPressRef.current) onEscPressRef.current();
      else onCloseRef.current();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      openModals.splice(openModals.indexOf(self), 1);
    };
  }, []);

  const sheet = variant === 'sheet' ? ' is-sheet' : '';
  return (
    <div className={`modal-overlay${sheet}`} onMouseDown={onClose}>
      <div
        className={`modal-content${sheet}${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        {bodyClassName ? <div className={bodyClassName}>{children}</div> : children}
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
