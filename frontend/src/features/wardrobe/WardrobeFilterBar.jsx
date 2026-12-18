import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';

const CATEGORY_TABS = [
  { value: '', label: 'All Pieces' },
  { value: 'tops', label: 'Tops' },
  { value: 'bottoms', label: 'Bottoms' },
  { value: 'outerwear', label: 'Outerwear' },
  { value: 'dresses', label: 'Dresses' },
  { value: 'ethnic_wear', label: 'Ethnic Wear' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'accessories', label: 'Accessories' },
];

const COLOUR_OPTIONS = [
  { value: '', label: 'COLOUR: ALL' },
  { value: 'black', label: 'COLOUR: BLACK' },
  { value: 'charcoal', label: 'COLOUR: CHARCOAL' },
  { value: 'white', label: 'COLOUR: WHITE' },
  { value: 'ivory', label: 'COLOUR: IVORY' },
  { value: 'grey', label: 'COLOUR: GREY' },
  { value: 'beige', label: 'COLOUR: BEIGE' },
  { value: 'navy', label: 'COLOUR: NAVY' },
  { value: 'brown', label: 'COLOUR: BROWN' },
];

const FIT_OPTIONS = [
  { value: '', label: 'FIT: ALL' },
  { value: 'slim', label: 'FIT: SLIM' },
  { value: 'regular', label: 'FIT: REGULAR' },
  { value: 'tailored', label: 'FIT: TAILORED' },
  { value: 'relaxed', label: 'FIT: RELAXED' },
  { value: 'oversized', label: 'FIT: OVERSIZED' },
  { value: 'draped', label: 'FIT: DRAPED' },
  { value: 'cropped', label: 'FIT: CROPPED' },
];

const SEASON_OPTIONS = [
  { value: '', label: 'SEASON: ALL' },
  { value: 'all_season', label: 'SEASON: ALL-SEASON' },
  { value: 'autumn_winter', label: 'SEASON: AUTUMN / WINTER' },
  { value: 'spring_summer', label: 'SEASON: SPRING / SUMMER' },
];

export function WardrobeFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  hasActiveFilters,
}) {
  return (
    <section
      aria-label="Wardrobe filters"
      className="bg-secondary-bg w-full border-b border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg pt-gutter-lg pb-gutter-lg">
        {/* Horizontal Category Tabs */}
        <div
          role="tablist"
          aria-label="Wardrobe categories"
          className="flex flex-wrap items-center gap-gutter-lg lg:gap-gutter-xl border-b border-border-subtle"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = filters.category === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onFilterChange({ category: tab.value })}
                className={cn(
                  'pb-gutter-md font-label text-label-sm uppercase tracking-widest border-b-2 -mb-px transition-colors duration-state-change',
                  isSelected
                    ? 'text-primary-text border-primary-text'
                    : 'text-secondary-text hover:text-primary-text border-transparent'
                )}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Minimal Search, Filter & Sort Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-gutter-lg">
          {/* Search Input */}
          <div className="md:col-span-4 relative flex items-center border-b border-border-subtle focus-within:border-primary-text transition-colors duration-state-change">
            <Icon name="search" size="md" className="text-secondary-text mr-gutter-sm" />
            <input
              id="wardrobe-search-input"
              type="search"
              aria-label="Search garments"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="SEARCH PIECES..."
              className="w-full bg-transparent border-0 py-gutter-sm px-0 font-label text-label-sm uppercase tracking-widest text-primary-text placeholder:text-secondary-text focus:ring-0 focus:outline-none"
            />
          </div>

          {/* Filters & Sort */}
          <div className="md:col-span-8 flex flex-wrap items-center justify-start md:justify-end gap-gutter-md lg:gap-gutter-lg">
            <button
              type="button"
              aria-pressed={filters.favourite}
              onClick={() => onFilterChange({ favourite: !filters.favourite })}
              className={cn(
                'inline-flex items-center gap-gutter-xs border-b py-gutter-sm font-label text-label-sm uppercase tracking-widest transition-colors duration-state-change',
                filters.favourite
                  ? 'border-primary-text text-primary-text'
                  : 'border-border-subtle text-secondary-text hover:text-primary-text'
              )}
            >
              <Icon name="favorite" filled={filters.favourite} size="sm" />
              <span>SAVED</span>
            </button>

            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="colour-filter" className="sr-only">
                Filter by colour
              </label>
              <select
                id="colour-filter"
                value={filters.color}
                onChange={(e) => onFilterChange({ color: e.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-md pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:ring-0 cursor-pointer"
              >
                {COLOUR_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="fit-filter" className="sr-only">
                Filter by fit
              </label>
              <select
                id="fit-filter"
                value={filters.fit}
                onChange={(e) => onFilterChange({ fit: e.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-md pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:ring-0 cursor-pointer"
              >
                {FIT_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="season-filter" className="sr-only">
                Filter by season
              </label>
              <select
                id="season-filter"
                value={filters.season}
                onChange={(e) => onFilterChange({ season: e.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-md pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:ring-0 cursor-pointer"
              >
                {SEASON_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="sort-select" className="sr-only">
                Sort garments
              </label>
              <select
                id="sort-select"
                value={filters.sort}
                onChange={(e) => onFilterChange({ sort: e.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-md pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:ring-0 cursor-pointer"
              >
                <option value="newest">SORT: RECENT</option>
                <option value="oldest">SORT: OLDEST</option>
                <option value="name_asc">SORT: A — Z</option>
                <option value="most_worn" disabled>
                  SORT: MOST WORN (V2)
                </option>
              </select>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text border-b border-transparent hover:border-primary-text py-gutter-sm transition-colors duration-state-change"
              >
                CLEAR
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
