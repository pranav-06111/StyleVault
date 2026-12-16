import { cn } from '../../utils/cn.js';
import { Button } from './Button.jsx';

export function ErrorState({
  title = 'UNABLE TO LOAD DATA',
  message = 'Something went wrong while communicating with StyleVault.',
  onRetry,
  retryLabel = 'TRY AGAIN',
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        'border border-primary-text bg-primary-bg px-gutter-lg py-gutter-lg rounded-none flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md',
        className
      )}
    >
      <div>
        <p className="font-label text-label-md uppercase tracking-widest text-primary-text">
          {title}
        </p>
        <p className="font-body text-body-md text-secondary-text mt-gutter-xs">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry} className="shrink-0">
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
