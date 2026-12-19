import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function StudioLoadingState() {
  return (
    <div className="flex flex-col flex-1" data-testid="studio-loading-state">
      <section className="bg-secondary-bg w-full border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-sm">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-10 w-64" />
        </div>
      </section>
      <div className="max-w-7xl mx-auto w-full px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 border-x border-border-subtle min-h-[720px]">
        <div className="lg:col-span-3 p-gutter-lg flex flex-col gap-gutter-md border-b lg:border-b-0 lg:border-r border-border-subtle">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-2 gap-gutter-md">
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="aspect-[3/4] w-full" />
          </div>
        </div>
        <div className="lg:col-span-6 p-gutter-lg bg-primary-bg">
          <Skeleton className="aspect-[3/4] w-full" />
        </div>
        <div className="lg:col-span-3 p-gutter-lg flex flex-col gap-gutter-md border-t lg:border-t-0 lg:border-l border-border-subtle">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full mt-auto" />
        </div>
      </div>
    </div>
  );
}
