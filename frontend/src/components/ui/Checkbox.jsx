import { useId } from 'react';
import { cn } from '../../utils/cn.js';

export function Checkbox({ id, label, className, ...props }) {
  const generatedId = useId();
  const checkboxId = id || generatedId;

  return (
    <label
      htmlFor={checkboxId}
      className={cn(
        'inline-flex items-center gap-gutter-sm cursor-pointer select-none font-label text-label-sm uppercase tracking-widest text-primary-text',
        className
      )}
    >
      <input
        id={checkboxId}
        type="checkbox"
        className="w-4 h-4 rounded-none border border-primary-text bg-white accent-dark-surface cursor-pointer"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
