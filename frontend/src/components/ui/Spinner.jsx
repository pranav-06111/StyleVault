import { cn } from '../../utils/cn.js';

export function Spinner({ label = 'Loading...', className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-gutter-sm text-primary-text', className)}
    >
      <span
        className="inline-block w-4 h-4 border border-primary-text border-t-transparent animate-spin"
        aria-hidden="true"
      />
      <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
        {label}
      </span>
    </div>
  );
}
