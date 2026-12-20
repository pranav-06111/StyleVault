import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export const DEFAULT_LOOKBOOK_FILTERS = Object.freeze({
  search: '',
  occasion: '',
  season: '',
  gender: '',
  favourite: false,
  sort: 'newest',
  page: 1,
  limit: 9,
});

const VALID_SORTS = new Set(['newest', 'oldest', 'name_asc', 'most_pieces']);

export function parseLookbookSearchParams(searchParams) {
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const rawSort = searchParams.get('sort') || 'newest';

  return {
    search: (searchParams.get('search') || '').trim(),
    occasion: searchParams.get('occasion') || '',
    season: searchParams.get('season') || '',
    gender: searchParams.get('gender') || '',
    favourite: searchParams.get('favourite') === 'true',
    sort: VALID_SORTS.has(rawSort) ? rawSort : 'newest',
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    limit: 9,
  };
}

export function serializeLookbookFilters(filters) {
  const next = new URLSearchParams();
  if (filters.search) next.set('search', filters.search);
  if (filters.occasion) next.set('occasion', filters.occasion);
  if (filters.season) next.set('season', filters.season);
  if (filters.gender) next.set('gender', filters.gender);
  if (filters.favourite) next.set('favourite', 'true');
  if (filters.sort && filters.sort !== 'newest') next.set('sort', filters.sort);
  if (filters.page && filters.page > 1) next.set('page', String(filters.page));
  return next;
}

export function useLookbookFilters({ debounceMs = 300 } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseLookbookSearchParams(searchParams), [searchParams]);
  const [draftSearch, setDraftSearch] = useState(null);
  const searchInput = draftSearch !== null ? draftSearch : filters.search;

  const commitFilters = useCallback(
    (updater, { resetPage = true } = {}) => {
      const current = parseLookbookSearchParams(searchParams);
      const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      if (resetPage) {
        next.page = 1;
      }
      setSearchParams(serializeLookbookFilters(next));
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    if (draftSearch === null) return undefined;
    const trimmed = draftSearch.trim();
    if (trimmed === filters.search) return undefined;

    const timer = setTimeout(() => {
      commitFilters({ search: trimmed }, { resetPage: true });
      setDraftSearch(null);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [draftSearch, filters.search, debounceMs, commitFilters]);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.occasion ||
      filters.season ||
      filters.gender ||
      filters.favourite ||
      filters.sort !== 'newest'
  );

  const resetFilters = useCallback(() => {
    setDraftSearch(null);
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const setPage = useCallback(
    (page) => {
      commitFilters({ page: Math.max(1, page) }, { resetPage: false });
    },
    [commitFilters]
  );

  return {
    filters,
    searchInput,
    setSearchInput: setDraftSearch,
    updateFilter: commitFilters,
    setPage,
    resetFilters,
    hasActiveFilters,
  };
}
