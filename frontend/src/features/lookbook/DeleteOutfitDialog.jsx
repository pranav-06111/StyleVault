import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

export function DeleteOutfitDialog({
  outfit = null,
  isDeleting = false,
  errorMessage = '',
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={Boolean(outfit)}
      onClose={isDeleting ? undefined : onClose}
      title="DELETE OUTFIT"
    >
      {outfit ? (
        <div className="flex flex-col gap-gutter-lg">
          <p className="font-body text-body-md text-primary-text">
            Remove <span className="font-semibold uppercase">{outfit.name}</span> from your
            Personal Lookbook?
          </p>
          <p className="font-body text-body-md text-secondary-text">
            Deleting this outfit removes only its saved composition. Your individual wardrobe
            garments and photographs will remain untouched.
          </p>

          {errorMessage ? (
            <p
              role="alert"
              className="border border-primary-text bg-primary-bg px-gutter-md py-gutter-sm font-label text-label-sm uppercase tracking-wider text-primary-text"
            >
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-border-subtle">
            <Button
              type="button"
              variant="secondary"
              disabled={isDeleting}
              onClick={onClose}
            >
              CANCEL
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={isDeleting}
              disabled={isDeleting}
              onClick={() => onConfirm?.(outfit)}
            >
              {isDeleting ? 'DELETING...' : 'CONFIRM DELETE'}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
