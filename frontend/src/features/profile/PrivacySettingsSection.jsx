import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { formatMemberSince } from './profileValidation.js';

export function PrivacySettingsSection({
  user,
  stats = null,
  isStatsLoading = false,
  memberSinceOverride = null,
  isLoggingOut = false,
  onLogout,
}) {
  const memberSince = memberSinceOverride || formatMemberSince(user?.createdAt);
  const pieces = stats?.totalClothingItems ?? 0;
  const looks = stats?.totalOutfits ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
      <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
        <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
          PRIVACY
        </span>
        <h2 className="font-headline text-headline-md uppercase text-primary-text">
          PRIVATE ACCOUNT
        </h2>
        <p className="font-body text-body-md text-secondary-text text-pretty">
          STYLEVAULT is a private personal wardrobe. Your garments, outfit compositions, and
          lookbook notes are never public or shared.
        </p>
      </div>

      <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
        <dl className="bg-primary-bg border border-border-subtle divide-y divide-border-subtle">
          <div className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <dt className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              ARCHIVE VISIBILITY
            </dt>
            <dd className="font-label text-label-sm uppercase tracking-widest text-primary-text">
              PRIVATE BY DEFAULT
            </dd>
          </div>
          <div className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <dt className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              MEMBER SINCE
            </dt>
            <dd
              data-testid="profile-member-since"
              className="font-mono text-mono-sm uppercase tracking-widest text-primary-text"
            >
              {memberSince}
            </dd>
          </div>
          <div className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <dt className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              SAVED ARCHIVE
            </dt>
            <dd
              data-testid="profile-saved-archive"
              className="font-mono text-mono-sm uppercase tracking-widest text-primary-text tabular-nums"
            >
              {isStatsLoading ? (
                <Skeleton className="h-4 w-32" />
              ) : (
                `${pieces} ${pieces === 1 ? 'PIECE' : 'PIECES'} · ${looks} ${
                  looks === 1 ? 'LOOK' : 'LOOKS'
                }`
              )}
            </dd>
          </div>
          <div className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <dt className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              DATA EXPORT &amp; ACCOUNT DELETION
            </dt>
            <dd className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
              UNAVAILABLE IN V1
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm">
          <span className="font-body text-body-md text-secondary-text">
            End your current session on this device.
          </span>
          <Button
            type="button"
            variant="primary"
            size="md"
            loading={isLoggingOut}
            disabled={isLoggingOut}
            onClick={onLogout}
            className="inline-flex items-center gap-gutter-xs"
          >
            <Icon name="logout" size="sm" />
            <span>{isLoggingOut ? 'LOGGING OUT...' : 'LOG OUT'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
