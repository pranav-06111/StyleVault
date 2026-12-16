import { useEffect } from 'react';
import { cn } from '../../utils/cn.js';
import { IconButton } from './IconButton.jsx';

export function Modal({ open, onClose, title, children, className }) {
  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface/60 p-gutter-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'w-full max-w-2xl bg-secondary-bg border border-primary-text rounded-none p-gutter-lg',
          className
        )}
      >
        <div className="flex items-center justify-between border-b border-border-subtle pb-gutter-md mb-gutter-lg">
          <h2 className="font-headline text-headline-md uppercase tracking-wider text-primary-text">
            {title}
          </h2>
          <IconButton icon="close" label="Close dialog" onClick={onClose} />
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
