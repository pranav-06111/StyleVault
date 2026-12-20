import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';

const LOOKBOOK_TABS = [
  { key: 'all', label: 'All Looks', occasion: '', favourite: false },
  { key: 'casual', label: 'Casual', occasion: 'casual', favourite: false },
  { key: 'formal', label: 'Formal', occasion: 'formal', favourite: false },
  { key: 'streetwear', label: 'Streetwear', occasion: 'streetwear', favourite: false },
  { key: 'occasionwear', label: 'Occasionwear', occasion: 'occasionwear', favourite: false },
  { key: 'ethnic_wear', label: 'Ethnic Wear', occasion: 'ethnic_wear', favourite: false },
  { key: 'favourites', label: 'Favourites', occasion: '', favourite: true },
];

export function LookbookFilterBar({
  filters,
  searchInput,
  onSearchChange,
  onFilterChange,
  onResetFilters,
  hasActiveFilters = false,
}) {
  function getIsTabActive(tab) {
    if (tab.key === 'favourites') return Boolean(filters.favourite);
    if (tab.key === 'all') return !filters.occasion && !filters.favourite;
    return !filters.favourite && filters.occasion === tab.occasion;
  }

  return (
    <section className="bg-secondary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg pt-gutter-lg pb-gutter-lg">
        {/* Horizontal Category Tabs */}
        <div
          role="tablist"
          aria-label="Lookbook occasions"
          className="flex flex-wrap items-center gap-x-gutter-xl gap-y-gutter-sm border-b border-border-subtle"
        >
          {LOOKBOOK_TABS.map((tab) => {
            const active = getIsTabActive(tab);
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  onFilterChange({
                    occasion: tab.occasion,
                    favourite: tab.favourite,
                  })
                }
                className={cn(
                  'pb-gutter-md font-label text-label-sm uppercase tracking-widest border-b-2 -mb-px transition-colors duration-state-change',
                  active
                    ? 'text-primary-text border-primary-text'
                    : 'text-secondary-text hover:text-primary-text border-transparent'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Minimal Search, Season Filter & Sort Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-gutter-lg">
          {/* Search Input */}
          <div className="md:col-span-5 relative flex items-center border-b border-border-subtle focus-within:border-primary-text transition-colors duration-state-change">
            <Icon name="search" size="md" className="text-secondary-text mr-gutter-sm" />
            <input
              id="look-search"
              type="search"
              aria-label="Search looks"
              placeholder="SEARCH LOOKS..."
              value={searchInput}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full bg-transparent border-0 py-gutter-sm px-0 font-label text-label-sm uppercase tracking-widest text-primary-text placeholder:text-secondary-text focus:outline-none focus:ring-0"
            />
          </div>

          {/* Season, Sort & Reset */}
          <div className="md:col-span-7 flex flex-wrap items-center justify-start md:justify-end gap-gutter-lg">
            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="season-filter" className="sr-only">
                Filter by season
              </label>
              <select
                id="season-filter"
                value={filters.season}
                onChange={(event) => onFilterChange({ season: event.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-lg pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:outline-none focus:ring-0 cursor-pointer"
              >
                <option value="">SEASON: ALL</option>
                <option value="all_season">SEASON: ALL-SEASON</option>
                <option value="autumn_winter">SEASON: AUTUMN / WINTER</option>
                <option value="spring_summer">SEASON: SPRING / SUMMER</option>
              </select>
            </div>

            <div className="flex items-center gap-gutter-xs border-b border-border-subtle">
              <label htmlFor="sort-filter" className="sr-only">
                Sort looks
              </label>
              <select
                id="sort-filter"
                value={filters.sort}
                onChange={(event) => onFilterChange({ sort: event.target.value })}
                className="bg-transparent border-0 py-gutter-sm pr-gutter-lg pl-0 font-label text-label-sm uppercase tracking-widest text-primary-text focus:outline-none focus:ring-0 cursor-pointer"
              >
                <option value="newest">SORT: RECENTLY CREATED</option>
                <option value="oldest">SORT: OLDEST</option>
                <option value="name_asc">SORT: A — Z</option>
                <option value="most_pieces">SORT: MOST PIECES</option>
              </select>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text border-b border-primary-text pb-gutter-xs transition-colors duration-state-change"
              >
                RESET
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
