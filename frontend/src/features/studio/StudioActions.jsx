import { Button } from '../../components/ui/Button.jsx';

export function StudioActions({
  mode = 'create',
  hasItems = false,
  isSubmitting = false,
  submitError = '',
  onSave,
  onClearCanvas,
}) {
  const saveLabel =
    mode === 'edit'
      ? isSubmitting
        ? 'SAVING CHANGES...'
        : 'SAVE CHANGES'
      : isSubmitting
        ? 'SAVING TO LOOKBOOK...'
        : 'SAVE TO LOOKBOOK';

  return (
    <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-border-subtle">
      {submitError ? (
        <div
          role="alert"
          data-testid="studio-submit-error"
          className="bg-primary-bg border border-primary-text px-gutter-md py-gutter-sm font-mono text-mono-sm uppercase text-primary-text"
        >
          {submitError}
        </div>
      ) : null}

      <Button
        id="save-look-btn"
        type="button"
        variant="primary"
        size="lg"
        loading={isSubmitting}
        disabled={isSubmitting}
        onClick={onSave}
        className="w-full"
      >
        {saveLabel}
      </Button>

      <Button
        id="clear-canvas-btn"
        type="button"
        variant="secondary"
        size="md"
        disabled={!hasItems || isSubmitting}
        onClick={onClearCanvas}
        className="w-full"
      >
        CLEAR CANVAS
      </Button>
    </div>
  );
}
