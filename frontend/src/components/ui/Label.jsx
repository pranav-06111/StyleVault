import { cn } from '../../utils/cn.js';

export function Label({ htmlFor, children, required = false, className, ...props }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'block font-label text-label-sm uppercase tracking-widest text-primary-text mb-gutter-sm',
        className
      )}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-1 text-secondary-text" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}
