import { ErrorState } from '../components/ui/ErrorState.jsx';
import { DashboardContent } from '../features/dashboard/DashboardContent.jsx';
import { DashboardLoadingState } from '../features/dashboard/DashboardLoadingState.jsx';
import { useDashboard } from '../features/dashboard/useDashboard.js';

export function DashboardPage() {
  const {
    data: dashboard,
    user,
    isLoading,
    isError,
    error,
    refetch,
    toggleFavourite,
    isTogglingFavourite,
  } = useDashboard();

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (isError) {
    return (
      <section className="bg-secondary-bg w-full py-section-lg">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          <ErrorState
            title="UNABLE TO LOAD DASHBOARD"
            message={
              error?.message ||
              'We could not retrieve your wardrobe overview right now. Please try again.'
            }
            onRetry={() => refetch()}
          />
        </div>
      </section>
    );
  }

  return (
    <DashboardContent
      user={user}
      dashboard={dashboard}
      onToggleFavourite={(item) =>
        toggleFavourite({ id: item.id, isFavourite: !item.isFavourite })
      }
      isTogglingFavourite={isTogglingFavourite}
    />
  );
}
