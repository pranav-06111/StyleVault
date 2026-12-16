import { cn } from '../../utils/cn.js';
import { Icon } from './Icon.jsx';

export function IconButton({
  icon,
  label,
  filled = false,
  type = 'button',
  disabled = false,
  className,
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center w-9 h-9 rounded-none bg-transparent text-primary-text hover:opacity-60 transition-opacity duration-state-change ease-state-change disabled:opacity-40 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    >
      <Icon name={icon} filled={filled} className="text-[20px]" />
    </button>
  );
}
