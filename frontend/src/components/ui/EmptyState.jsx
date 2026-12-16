import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

export function EmptyState({
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  className,
}) {
  return (
    <div
      className={cn(
        'border border-border-subtle bg-secondary-bg px-gutter-xl py-section-lg text-center rounded-none',
        className
      )}
    >
      {eyebrow ? (
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text mb-gutter-sm">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-headline text-headline-md uppercase tracking-wider text-primary-text mb-gutter-sm">
        {title}
      </h2>
      {description ? (
        <p className="font-body text-body-md text-secondary-text max-w-md mx-auto mb-gutter-lg">
          {description}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
