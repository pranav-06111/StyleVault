import { Link } from 'react-router-dom';
import { formatCategoryBreakdown, getDisplayName, getTimeGreeting } from './dashboardFormatters.js';

export function DashboardWelcomeHeader({ user, stats }) {
  const totalClothing = stats?.totalClothingItems ?? 0;
  const totalOutfits = stats?.totalOutfits ?? 0;
  const totalFavourites = stats?.totalFavourites ?? 0;
  const categoryBreakdown = formatCategoryBreakdown(stats?.byCategory);
  const displayName = getDisplayName(user);
  const greeting = getTimeGreeting();

  return (
    <section className="bg-primary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <span
            data-testid="dashboard-stats-line"
            className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums"
          >
            {totalClothing} PIECES ARCHIVED · {totalOutfits} LOOKS SAVED · {totalFavourites} FAVOURITES
          </span>
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-primary-text">
            YOUR STYLE. YOUR SPACE.
          </h1>
          <p className="font-body text-body-lg text-secondary-text max-w-prose">
            {greeting}, {displayName}. Your personal archive and daily rotation are ready.
          </p>
          {categoryBreakdown.length > 0 ? (
            <p
              data-testid="dashboard-category-breakdown"
              className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums pt-gutter-xs"
            >
              {categoryBreakdown.join(' · ')}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
          <Link
            to="/wardrobe/new"
            className="inline-flex items-center justify-center bg-transparent text-primary-text border border-primary-text px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-colors duration-state-change hover:bg-dark-surface hover:text-white"
          >
            + ADD CLOTHING
          </Link>
          <Link
            to="/studio"
            className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85"
          >
            CREATE OUTFIT
          </Link>
        </div>
      </div>
    </section>
  );
}
