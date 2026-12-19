import { useMemo, useState } from 'react';
import { useToast } from '../components/ui/Toast.jsx';
import { OutfitStudioWorkspace } from '../features/studio/OutfitStudioWorkspace.jsx';
import {
  STUDIO_PREVIEW_OUTFIT,
  STUDIO_PREVIEW_WARDROBE,
} from '../features/studio/studioPreviewFixture.js';
import { useOutfitEditor } from '../features/studio/useOutfitEditor.js';

export function StudioPreviewPage() {
  const { showToast } = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('');
  const [favouriteOnly, setFavouriteOnly] = useState(false);

  const editor = useOutfitEditor({
    initialMetadata: STUDIO_PREVIEW_OUTFIT.metadata,
    initialItems: STUDIO_PREVIEW_OUTFIT.items,
  });

  const filteredItems = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return STUDIO_PREVIEW_WARDROBE.filter((item) => {
      if (category && item.category !== category) return false;
      if (q && !`${item.name} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [searchInput, category]);

  return (
    <OutfitStudioWorkspace
      mode="create"
      editor={editor}
      wardrobe={{
        items: filteredItems,
        pagination: { page: 1, totalPages: 1, total: filteredItems.length },
        searchInput,
        category,
        favouriteOnly,
        isLoading: false,
        isError: false,
        error: null,
        onSearchChange: setSearchInput,
        onCategoryChange: setCategory,
        onFavouriteChange: setFavouriteOnly,
        onPageChange: () => {},
        onRetry: () => {},
      }}
      onSave={() => {
        if (!editor.validateAll()) return;
        showToast({
          message: 'Preview mode only — no outfit was saved to the database.',
        });
      }}
    />
  );
}
