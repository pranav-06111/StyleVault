import { useId } from 'react';
import { cn } from '../../utils/cn.js';
import { Label } from './Label.jsx';

export function Input({
  id,
  label,
  error,
  hint,
  required = false,
  variant = 'box',
  className,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="w-full">
      {label ? (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      ) : null}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full rounded-none font-body text-body-md text-primary-text placeholder:text-secondary-text transition-colors duration-state-change focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
          variant === 'inline'
            ? 'bg-transparent border-0 border-b border-border-subtle px-0 py-gutter-sm focus:border-primary-text'
            : 'bg-white border border-border-subtle px-gutter-md py-3 focus:border-primary-text',
          error && 'border-primary-text',
          className
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="mt-gutter-xs font-mono text-mono-sm text-secondary-text">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-gutter-xs font-label text-label-sm text-primary-text uppercase tracking-wider">
          {error}
        </p>
      ) : null}
    </div>
  );
}
