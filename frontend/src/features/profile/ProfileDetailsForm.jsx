import { useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { getInitials } from './profileValidation.js';

export function ProfileDetailsForm({
  user,
  name,
  email,
  currentPassword,
  errors = {},
  isSaving = false,
  onNameChange,
  onEmailChange,
  onCurrentPasswordChange,
  onSubmit,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const normalizedEmail = (email || '').trim().toLowerCase();
  const normalizedCurrentEmail = (user?.email || '').trim().toLowerCase();
  const isEmailChanging = Boolean(
    normalizedCurrentEmail && normalizedEmail !== normalizedCurrentEmail
  );

  const displayName = (name || user?.name || '').trim() || 'STYLEVAULT MEMBER';
  const displayEmail = (email || user?.email || '').trim();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-border-subtle">
      <div className="lg:col-span-4 flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          {/* Sharp Rectangular Initials Avatar */}
          <div
            id="avatar-initials"
            data-testid="profile-avatar-initials"
            className="w-16 h-16 bg-dark-surface text-white flex items-center justify-center font-headline text-headline-md uppercase tracking-widest shrink-0"
          >
            {getInitials(displayName)}
          </div>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span
              id="display-name-preview"
              data-testid="profile-display-name"
              className="font-title text-title-md uppercase text-primary-text truncate"
            >
              {displayName.toUpperCase()}
            </span>
            <span
              id="display-email-preview"
              data-testid="profile-display-email"
              className="font-body text-body-md text-secondary-text truncate"
            >
              {displayEmail}
            </span>
          </div>
        </div>
        <p className="font-body text-body-md text-secondary-text text-pretty">
          Your name and email identify your personal archive. Changes take effect immediately
          across your vault.
        </p>
      </div>

      <form
        id="profile-form"
        noValidate
        onSubmit={onSubmit}
        className="lg:col-span-8 flex flex-col gap-gutter-lg"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
          <Input
            id="profile-name"
            label="FULL NAME"
            required
            maxLength={100}
            disabled={isSaving}
            value={name}
            error={errors.name}
            onChange={(event) => onNameChange(event.target.value)}
          />

          <Input
            id="profile-email"
            type="email"
            label="EMAIL ADDRESS"
            required
            maxLength={255}
            disabled={isSaving}
            value={email}
            error={errors.email}
            onChange={(event) => onEmailChange(event.target.value)}
          />
        </div>

        {isEmailChanging ? (
          <div className="flex flex-col gap-gutter-xs bg-primary-bg border border-border-subtle p-gutter-md">
            <label
              htmlFor="profile-current-password"
              className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            >
              CURRENT PASSWORD (REQUIRED TO CHANGE EMAIL) *
            </label>
            <div className="relative flex items-center">
              <input
                id="profile-current-password"
                type={showPassword ? 'text' : 'password'}
                disabled={isSaving}
                value={currentPassword}
                placeholder="Enter current password to confirm email change"
                onChange={(event) => onCurrentPasswordChange(event.target.value)}
                className="w-full bg-white border border-border-subtle px-gutter-md py-3 pr-12 font-body text-body-md text-primary-text placeholder:text-secondary-text rounded-none focus:border-primary-text focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-0 top-0 bottom-0 px-gutter-md flex items-center justify-center text-secondary-text hover:text-primary-text"
              >
                <Icon name={showPassword ? 'visibility_off' : 'visibility'} size="md" />
              </button>
            </div>
            {errors.currentPassword ? (
              <p
                role="alert"
                className="font-label text-label-sm text-primary-text uppercase tracking-wider"
              >
                {errors.currentPassword}
              </p>
            ) : (
              <p className="font-mono text-mono-sm text-secondary-text">
                Changing your email revokes other active sessions for security.
              </p>
            )}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-gutter-md">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSaving}
            disabled={isSaving}
          >
            {isSaving ? 'SAVING...' : 'SAVE CHANGES'}
          </Button>
        </div>
      </form>
    </div>
  );
}
