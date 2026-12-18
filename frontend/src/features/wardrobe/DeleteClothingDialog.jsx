import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

export function DeleteClothingDialog({
  item,
  isDeleting = false,
  errorMessage = '',
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={Boolean(item)} onClose={isDeleting ? () => {} : onClose} title="REMOVE GARMENT">
      {item ? (
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-primary-text">
            Remove <span className="font-semibold uppercase">{item.name}</span> from your wardrobe archive?
          </p>
          <p className="font-body text-body-md text-secondary-text">
            This action permanently deletes the garment record. If this piece is used in any saved
            outfits, removal is blocked until you remove it from those outfits first.
          </p>

          {errorMessage ? (
            <div
              role="alert"
              className="border border-primary-text bg-primary-bg px-gutter-md py-gutter-sm font-body text-body-md text-primary-text"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-gutter-md pt-gutter-sm">
            <Button type="button" variant="secondary" disabled={isDeleting} onClick={onClose}>
              CANCEL
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={isDeleting}
              onClick={() => onConfirm?.(item)}
            >
              CONFIRM REMOVE
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
