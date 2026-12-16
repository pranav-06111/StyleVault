import { cn } from '../../utils/cn.js';

const VARIANT_CLASSES = {
  primary:
    'bg-dark-surface text-white border border-dark-surface px-gutter-xl py-gutter-md font-label text-label-md uppercase tracking-widest hover:opacity-85',
  secondary:
    'bg-transparent text-primary-text border border-primary-text px-gutter-xl py-gutter-md font-label text-label-md uppercase tracking-widest hover:bg-dark-surface hover:text-white',
  underline:
    'bg-transparent text-primary-text border-0 border-b border-primary-text pb-gutter-xs px-0 font-label text-label-sm uppercase tracking-widest hover:opacity-65',
  ghost:
    'bg-transparent text-primary-text border border-transparent px-gutter-md py-gutter-sm font-label text-label-sm uppercase tracking-widest hover:opacity-60',
};

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-gutter-sm rounded-none transition-all duration-state-change ease-state-change disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="inline-block w-3 h-3 border border-current border-t-transparent animate-spin" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
