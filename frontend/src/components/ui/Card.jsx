import { cn } from '../../utils/cn.js';

const SURFACE_CLASSES = {
  primary: 'bg-primary-bg',
  secondary: 'bg-secondary-bg',
  inset: 'bg-surface-card',
  white: 'bg-white',
  dark: 'bg-dark-surface text-white',
};

export function Card({
  children,
  surface = 'primary',
  bordered = true,
  className,
  ...props
}) {
  return (
    <div
      className={cn(
        'rounded-none',
        SURFACE_CLASSES[surface] || SURFACE_CLASSES.primary,
        bordered && (surface === 'dark' ? 'border border-border-dark' : 'border border-border-subtle'),
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
