import { useEffect, useMemo, useState } from 'react';
import { useClothingList } from '../wardrobe/useClothing.js';

export function useStudioWardrobe() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [favouriteOnly, setFavouriteOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category: category || undefined,
      favourite: favouriteOnly ? true : undefined,
      sort: 'newest',
      page,
      limit: 8,
    }),
    [debouncedSearch, category, favouriteOnly, page]
  );

  const query = useClothingList(filters);

  return {
    items: query.data?.items ?? [],
    pagination: query.data?.pagination ?? { page, limit: 8, total: 0, totalPages: 1 },
    searchInput,
    category,
    favouriteOnly,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    onSearchChange: setSearchInput,
    onCategoryChange: (nextCat) => {
      setCategory(nextCat);
      setPage(1);
    },
    onFavouriteChange: (nextFav) => {
      setFavouriteOnly(nextFav);
      setPage(1);
    },
    onPageChange: setPage,
    onRetry: () => query.refetch(),
  };
}
