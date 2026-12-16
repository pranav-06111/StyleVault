import { cn } from '../../utils/cn.js';

export function Icon({ name, filled = false, className, label }) {
  return (
    <span
      className={cn(
        'material-symbols-outlined select-none',
        filled ? 'icon-filled' : 'icon-thin',
        className
      )}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label || undefined}
      role={label ? 'img' : undefined}
    >
      {name}
    </span>
  );
}
