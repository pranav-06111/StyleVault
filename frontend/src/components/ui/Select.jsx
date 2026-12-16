import { useId } from 'react';
import { cn } from '../../utils/cn.js';
import { Label } from './Label.jsx';

export function Select({
  id,
  label,
  options = [],
  error,
  required = false,
  className,
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="w-full">
      {label ? (
        <Label htmlFor={selectId} required={required}>
          {label}
        </Label>
      ) : null}
      <select
        id={selectId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'w-full rounded-none bg-white border border-border-subtle px-gutter-md py-3 font-body text-body-md text-primary-text transition-colors duration-state-change focus:border-primary-text focus:outline-none disabled:opacity-50',
          error && 'border-primary-text',
          className
        )}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="mt-gutter-xs font-label text-label-sm text-primary-text uppercase tracking-wider">
          {error}
        </p>
      ) : null}
    </div>
  );
}
