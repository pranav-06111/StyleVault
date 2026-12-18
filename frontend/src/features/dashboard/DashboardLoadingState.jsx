import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function DashboardLoadingState() {
  return (
    <div data-testid="dashboard-loading" aria-busy="true" aria-label="Loading personal dashboard">
      {/* Welcome header skeleton */}
      <section className="bg-primary-bg w-full border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm w-full max-w-xl">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-11 w-96 max-w-full" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <div className="flex gap-gutter-md shrink-0">
            <Skeleton className="h-12 w-40" />
            <Skeleton className="h-12 w-40" />
          </div>
        </div>
      </section>

      {/* Featured rotation skeleton */}
      <section className="bg-secondary-bg w-full py-section-sm border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
          <div className="lg:col-span-7 bg-primary-bg p-gutter-lg">
            <Skeleton className="h-[380px] w-full" />
          </div>
          <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-lg py-gutter-sm">
            <div className="flex flex-col gap-gutter-md">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-9 w-72 max-w-full" />
              <Skeleton className="h-36 w-full" />
            </div>
            <div className="flex gap-gutter-md">
              <Skeleton className="h-11 flex-1" />
              <Skeleton className="h-11 w-36" />
            </div>
          </div>
        </div>
      </section>

      {/* Recently added 4-column skeleton */}
      <section className="bg-secondary-bg w-full py-section-sm">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex flex-col gap-gutter-sm">
                <Skeleton className="aspect-[3/4] w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
