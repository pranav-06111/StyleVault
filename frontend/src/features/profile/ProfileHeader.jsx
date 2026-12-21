import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

export function ProfileHeader({ isLoggingOut = false, onLogout }) {
  return (
    <section className="bg-primary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
            ACCOUNT &amp; VAULT PREFERENCES
          </span>
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-primary-text">
            PROFILE &amp; SETTINGS
          </h1>
          <p className="font-body text-body-lg text-secondary-text">
            Manage your personal archive identity, password, and privacy.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          loading={isLoggingOut}
          disabled={isLoggingOut}
          onClick={onLogout}
          className="inline-flex items-center gap-gutter-xs shrink-0"
        >
          <Icon name="logout" size="md" />
          <span>{isLoggingOut ? 'LOGGING OUT...' : 'LOG OUT'}</span>
        </Button>
      </div>
    </section>
  );
}
