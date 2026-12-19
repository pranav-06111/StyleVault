import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { OutfitCanvas } from './OutfitCanvas.jsx';
import { OutfitMetadataFields } from './OutfitMetadataFields.jsx';
import { StudioActions } from './StudioActions.jsx';
import { StudioHeader } from './StudioHeader.jsx';
import { StudioWardrobePanel } from './StudioWardrobePanel.jsx';

export function OutfitStudioWorkspace({
  mode = 'create',
  editor,
  wardrobe = {
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
    searchInput: '',
    category: '',
    favouriteOnly: false,
    isLoading: false,
    isError: false,
    error: null,
    onSearchChange: () => {},
    onCategoryChange: () => {},
    onFavouriteChange: () => {},
    onPageChange: () => {},
    onRetry: () => {},
  },
  isSubmitting = false,
  onSave,
}) {
  const [confirmAction, setConfirmAction] = useState(null); // 'clear' | 'reset' | null

  const selectedIds = useMemo(
    () => new Set(editor.canvasItems.map((i) => i.clothingItemId)),
    [editor.canvasItems]
  );

  function handleResetRequest() {
    if (editor.isDirty) {
      setConfirmAction('reset');
      return;
    }
    editor.resetToInitial();
  }

  function handleClearRequest() {
    if (editor.canvasItems.length === 0) return;
    setConfirmAction('clear');
  }

  return (
    <div className="flex flex-col flex-1">
      <StudioHeader
        mode={mode}
        hasItems={editor.canvasItems.length > 0}
        isSubmitting={isSubmitting}
        onRearrange={editor.rearrange}
        onReset={handleResetRequest}
      />

      <div className="flex-1 bg-secondary-bg w-full">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 border-x border-border-subtle divide-y lg:divide-y-0 lg:divide-x divide-border-subtle min-h-[720px]">
          <StudioWardrobePanel
            items={wardrobe.items}
            pagination={wardrobe.pagination}
            searchInput={wardrobe.searchInput}
            category={wardrobe.category}
            favouriteOnly={wardrobe.favouriteOnly}
            selectedIds={selectedIds}
            isLoading={wardrobe.isLoading}
            isError={wardrobe.isError}
            error={wardrobe.error}
            isSubmitting={isSubmitting}
            onSearchChange={wardrobe.onSearchChange}
            onCategoryChange={wardrobe.onCategoryChange}
            onFavouriteChange={wardrobe.onFavouriteChange}
            onPageChange={wardrobe.onPageChange}
            onRetry={wardrobe.onRetry}
            onToggleGarment={editor.toggleGarment}
          />

          <OutfitCanvas
            items={editor.canvasItems}
            selectedId={editor.selectedId}
            disabled={isSubmitting}
            onSelect={editor.setSelectedId}
            onDeselect={() => editor.setSelectedId(null)}
            onUpdateGeometry={editor.updateItemGeometry}
            onMoveLayer={editor.moveLayer}
            onRemove={editor.removeGarment}
          />

          <aside
            aria-label="Outfit details"
            className="lg:col-span-3 bg-secondary-bg p-gutter-lg flex flex-col justify-between gap-gutter-lg"
          >
            <OutfitMetadataFields
              metadata={editor.metadata}
              canvasItems={editor.canvasItems}
              selectedId={editor.selectedId}
              errors={editor.errors}
              disabled={isSubmitting}
              onFieldChange={editor.updateMetadataField}
              onSelectPiece={editor.setSelectedId}
              onRemovePiece={editor.removeGarment}
            />

            <StudioActions
              mode={mode}
              hasItems={editor.canvasItems.length > 0}
              isSubmitting={isSubmitting}
              submitError={editor.submitError}
              onSave={onSave}
              onClearCanvas={handleClearRequest}
            />
          </aside>
        </div>
      </div>

      <Modal
        open={Boolean(confirmAction)}
        title={confirmAction === 'clear' ? 'CLEAR CANVAS?' : 'RESET WORKSPACE?'}
        onClose={() => setConfirmAction(null)}
      >
        <div className="flex flex-col gap-gutter-lg">
          <p className="font-body text-body-md text-secondary-text">
            {confirmAction === 'clear'
              ? 'Remove all garments currently placed on the styling canvas?'
              : 'Discard your unsaved canvas and metadata edits and restore the initial state?'}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmAction(null)}
            >
              CANCEL
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                if (confirmAction === 'clear') {
                  editor.clearCanvas();
                } else {
                  editor.resetToInitial();
                }
                setConfirmAction(null);
              }}
            >
              {confirmAction === 'clear' ? 'CLEAR CANVAS' : 'RESET'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
