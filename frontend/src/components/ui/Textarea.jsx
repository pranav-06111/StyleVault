import { useId } from 'react';
import { cn } from '../../utils/cn.js';
import { Label } from './Label.jsx';

export function Textarea({ id, label, error, required = false, rows = 3, className, ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;

  return (
    <div className="w-full">
      {label ? (
        <Label htmlFor={textareaId} required={required}>
          {label}
        </Label>
      ) : null}
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'w-full rounded-none bg-white border border-border-subtle px-gutter-md py-3 font-body text-body-md text-primary-text placeholder:text-secondary-text transition-colors duration-state-change focus:border-primary-text focus:outline-none disabled:opacity-50',
          error && 'border-primary-text',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-gutter-xs font-label text-label-sm text-primary-text uppercase tracking-wider">
          {error}
        </p>
      ) : null}
    </div>
  );
}
