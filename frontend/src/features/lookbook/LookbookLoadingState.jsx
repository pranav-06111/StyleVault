import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function LookbookLoadingState() {
  return (
    <div
      data-testid="lookbook-loading-state"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-gutter-lg gap-y-section-sm"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="flex flex-col gap-gutter-md">
          <Skeleton className="aspect-[3/4] w-full" />
          <div className="flex flex-col gap-gutter-xs">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
