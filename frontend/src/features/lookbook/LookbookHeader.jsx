import { Link } from 'react-router-dom';
import { Skeleton } from '../../components/ui/Skeleton.jsx';

export function LookbookHeader({ total = 0, isLoading = false }) {
  const countLabel = `${total} ${total === 1 ? 'LOOK' : 'LOOKS'} ARCHIVED`;

  return (
    <section className="bg-primary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          {isLoading ? (
            <Skeleton className="h-4 w-36" />
          ) : (
            <span
              id="look-count"
              data-testid="lookbook-item-count"
              className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums"
            >
              {countLabel}
            </span>
          )}
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-primary-text">
            THE LOOKBOOK
          </h1>
          <p className="font-body text-body-lg text-secondary-text">
            Your style, documented.
          </p>
        </div>

        <Link
          to="/studio"
          className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85 shrink-0"
        >
          <span>+ CREATE OUTFIT</span>
        </Link>
      </div>
    </section>
  );
}
