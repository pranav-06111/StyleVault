import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function WardrobeLoadingState() {
  return (
    <div
      data-testid="wardrobe-loading"
      aria-busy="true"
      aria-label="Loading wardrobe garments"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-gutter-lg gap-y-section-sm"
    >
      {Array.from({ length: 8 }).map((_, idx) => (
        <div key={idx} className="flex flex-col gap-gutter-sm">
          <Skeleton className="aspect-[3/4] w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
