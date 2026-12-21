import { Icon } from '../../components/ui/Icon.jsx';
import { PasswordChangeForm } from './PasswordChangeForm.jsx';
import { PrivacySettingsSection } from './PrivacySettingsSection.jsx';
import { ProfileDetailsForm } from './ProfileDetailsForm.jsx';
import { ProfileHeader } from './ProfileHeader.jsx';

export function ProfileContent({
  user,
  stats = null,
  isStatsLoading = false,
  memberSinceOverride = null,
  statusBanner = null, // { message, isError }
  onDismissStatus,
  profileForm,
  passwordForm,
  isLoggingOut = false,
  onLogout,
}) {
  return (
    <div className="flex flex-col flex-1">
      <ProfileHeader isLoggingOut={isLoggingOut} onLogout={onLogout} />

      <section className="bg-secondary-bg w-full py-section-sm flex-1">
        <div className="max-w-5xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-section-sm">
          {statusBanner?.message ? (
            <div
              id="settings-status-banner"
              role="status"
              aria-live="polite"
              data-testid="settings-status-banner"
              className="border border-primary-text bg-primary-bg px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <Icon
                  name={statusBanner.isError ? 'error' : 'check_circle'}
                  size="md"
                  className="text-primary-text shrink-0"
                />
                <p className="font-body text-body-md text-primary-text">
                  {statusBanner.message}
                </p>
              </div>
              <button
                id="dismiss-status-btn"
                type="button"
                aria-label="Dismiss notification"
                onClick={onDismissStatus}
                className="text-primary-text hover:opacity-60"
              >
                <Icon name="close" size="md" />
              </button>
            </div>
          ) : null}

          <ProfileDetailsForm
            user={user}
            name={profileForm.name}
            email={profileForm.email}
            currentPassword={profileForm.currentPassword}
            errors={profileForm.errors}
            isSaving={profileForm.isSaving}
            onNameChange={profileForm.onNameChange}
            onEmailChange={profileForm.onEmailChange}
            onCurrentPasswordChange={profileForm.onCurrentPasswordChange}
            onSubmit={profileForm.onSubmit}
          />

          <PasswordChangeForm
            currentPassword={passwordForm.currentPassword}
            newPassword={passwordForm.newPassword}
            confirmPassword={passwordForm.confirmPassword}
            errors={passwordForm.errors}
            isSaving={passwordForm.isSaving}
            onFieldChange={passwordForm.onFieldChange}
            onSubmit={passwordForm.onSubmit}
          />

          <PrivacySettingsSection
            user={user}
            stats={stats}
            isStatsLoading={isStatsLoading}
            memberSinceOverride={memberSinceOverride}
            isLoggingOut={isLoggingOut}
            onLogout={onLogout}
          />
        </div>
      </section>
    </div>
  );
}
