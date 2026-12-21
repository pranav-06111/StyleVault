import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function ProfileLoadingState() {
  return (
    <div className="flex flex-col flex-1" data-testid="profile-loading-state">
      <section className="bg-primary-bg w-full border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-sm">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-5 w-96" />
        </div>
      </section>
      <section className="bg-secondary-bg w-full py-section-sm flex-1">
        <div className="max-w-5xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-section-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-border-subtle">
            <div className="lg:col-span-4 flex items-center gap-gutter-md">
              <Skeleton className="w-16 h-16" />
              <div className="flex flex-col gap-gutter-xs flex-1">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <div className="lg:col-span-8 flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
              <Skeleton className="h-12 w-40 ml-auto" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
