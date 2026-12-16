import { cn } from '../../utils/cn.js';

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn('bg-surface-card animate-pulse rounded-none', className)}
    />
  );
}
