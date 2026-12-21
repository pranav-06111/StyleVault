import { useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';
import { getPasswordRequirements } from '../auth/authValidation.js';

function PasswordField({
  id,
  label,
  value,
  placeholder,
  error,
  disabled,
  showPassword,
  toggleLabel,
  onToggleVisibility,
  onChange,
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label
        htmlFor={id}
        className="font-label text-label-sm uppercase tracking-widest text-primary-text"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'w-full bg-white border border-border-subtle px-gutter-md py-gutter-md pr-12 font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:outline-none disabled:opacity-50',
            error && 'border-primary-text'
          )}
        />
        <button
          type="button"
          aria-label={toggleLabel}
          onClick={onToggleVisibility}
          className="pw-toggle absolute right-0 top-0 bottom-0 px-gutter-md flex items-center justify-center text-secondary-text hover:text-primary-text"
        >
          <Icon name={showPassword ? 'visibility_off' : 'visibility'} size="md" />
        </button>
      </div>
      {error ? (
        <p
          role="alert"
          className="font-label text-label-sm text-primary-text uppercase tracking-wider"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordChangeForm({
  currentPassword,
  newPassword,
  confirmPassword,
  errors = {},
  isSaving = false,
  onFieldChange,
  onSubmit,
}) {
  const [visibility, setVisibility] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const reqs = getPasswordRequirements(newPassword || '');
  const hasStrength =
    reqs.isPassphrase || (reqs.hasMinLength && reqs.hasUppercase && reqs.hasNumber);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-border-subtle">
      <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
        <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
          SECURITY
        </span>
        <h2 className="font-headline text-headline-md uppercase text-primary-text">
          PASSWORD MANAGEMENT
        </h2>
        <p className="font-body text-body-md text-secondary-text text-pretty">
          Use at least 8 characters with one uppercase letter and one number, or a 12+ character
          passphrase (max 72 bytes).
        </p>
      </div>

      <form
        id="password-form"
        noValidate
        onSubmit={onSubmit}
        className="lg:col-span-8 flex flex-col gap-gutter-lg"
      >
        <PasswordField
          id="current-password"
          label="CURRENT PASSWORD"
          value={currentPassword}
          placeholder="Enter current password"
          error={errors.currentPassword}
          disabled={isSaving}
          showPassword={visibility.current}
          toggleLabel={visibility.current ? 'Hide current password' : 'Show current password'}
          onToggleVisibility={() =>
            setVisibility((prev) => ({ ...prev, current: !prev.current }))
          }
          onChange={(val) => onFieldChange('currentPassword', val)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
          <PasswordField
            id="new-password"
            label="NEW PASSWORD"
            value={newPassword}
            placeholder="Create new password"
            error={errors.newPassword}
            disabled={isSaving}
            showPassword={visibility.next}
            toggleLabel={visibility.next ? 'Hide new password' : 'Show new password'}
            onToggleVisibility={() =>
              setVisibility((prev) => ({ ...prev, next: !prev.next }))
            }
            onChange={(val) => onFieldChange('newPassword', val)}
          />

          <PasswordField
            id="confirm-new-password"
            label="CONFIRM NEW PASSWORD"
            value={confirmPassword}
            placeholder="Re-enter new password"
            error={errors.confirmPassword}
            disabled={isSaving}
            showPassword={visibility.confirm}
            toggleLabel={visibility.confirm ? 'Hide confirm password' : 'Show confirm password'}
            onToggleVisibility={() =>
              setVisibility((prev) => ({ ...prev, confirm: !prev.confirm }))
            }
            onChange={(val) => onFieldChange('confirmPassword', val)}
          />
        </div>

        {newPassword ? (
          <div
            aria-label="Password requirements"
            className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs font-mono text-mono-sm uppercase"
          >
            <span className={reqs.hasMinLength ? 'text-primary-text' : 'text-secondary-text'}>
              {reqs.hasMinLength ? '✓' : '·'} 8+ CHARS
            </span>
            <span className={hasStrength ? 'text-primary-text' : 'text-secondary-text'}>
              {hasStrength ? '✓' : '·'} UPPERCASE + NUMBER OR 12+ PASSPHRASE
            </span>
            <span className={reqs.withinByteLimit ? 'text-primary-text' : 'text-secondary-text'}>
              {reqs.withinByteLimit ? '✓' : '·'} ≤ 72 BYTES
            </span>
          </div>
        ) : null}

        <div className="flex items-center justify-end">
          <Button
            type="submit"
            variant="secondary"
            size="lg"
            loading={isSaving}
            disabled={isSaving}
          >
            {isSaving ? 'UPDATING...' : 'UPDATE PASSWORD'}
          </Button>
        </div>
      </form>
    </div>
  );
}
