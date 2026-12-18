import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export const DEFAULT_WARDROBE_FILTERS = Object.freeze({
  search: '',
  category: '',
  color: '',
  fit: '',
  season: '',
  gender: '',
  favourite: false,
  tag: '',
  sort: 'newest',
  page: 1,
  limit: 12,
});

const VALID_SORTS = new Set(['newest', 'oldest', 'name_asc']);

export function parseWardrobeSearchParams(searchParams) {
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const rawSort = searchParams.get('sort') || 'newest';

  return {
    search: (searchParams.get('search') || '').trim(),
    category: searchParams.get('category') || '',
    color: (searchParams.get('color') || '').trim().toLowerCase(),
    fit: searchParams.get('fit') || '',
    season: searchParams.get('season') || '',
    gender: searchParams.get('gender') || '',
    favourite: searchParams.get('favourite') === 'true',
    tag: (searchParams.get('tag') || '').trim().toLowerCase(),
    sort: VALID_SORTS.has(rawSort) ? rawSort : 'newest',
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    limit: 12,
  };
}

export function serializeWardrobeFilters(filters) {
  const next = new URLSearchParams();
  if (filters.search) next.set('search', filters.search);
  if (filters.category) next.set('category', filters.category);
  if (filters.color) next.set('color', filters.color);
  if (filters.fit) next.set('fit', filters.fit);
  if (filters.season) next.set('season', filters.season);
  if (filters.gender) next.set('gender', filters.gender);
  if (filters.favourite) next.set('favourite', 'true');
  if (filters.tag) next.set('tag', filters.tag);
  if (filters.sort && filters.sort !== 'newest') next.set('sort', filters.sort);
  if (filters.page && filters.page > 1) next.set('page', String(filters.page));
  return next;
}

export function useWardrobeFilters({ debounceMs = 300 } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseWardrobeSearchParams(searchParams), [searchParams]);
  const [draftSearch, setDraftSearch] = useState(null);
  const searchInput = draftSearch !== null ? draftSearch : filters.search;

  const commitFilters = useCallback(
    (updater, { resetPage = true } = {}) => {
      const current = parseWardrobeSearchParams(searchParams);
      const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      if (resetPage) {
        next.page = 1;
      }
      setSearchParams(serializeWardrobeFilters(next));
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
      filters.category ||
      filters.color ||
      filters.fit ||
      filters.season ||
      filters.gender ||
      filters.favourite ||
      filters.tag ||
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
