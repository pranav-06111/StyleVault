import { Button } from '../../components/ui/Button.jsx';

export function ClothingFormActions({
  mode = 'create',
  isSubmitting = false,
  submitError = '',
  onCancel,
}) {
  const submitLabel =
    mode === 'edit'
      ? isSubmitting
        ? 'SAVING CHANGES...'
        : 'SAVE CHANGES'
      : isSubmitting
        ? 'SAVING TO WARDROBE...'
        : 'SAVE TO WARDROBE';

  return (
    <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-border-subtle">
      {submitError ? (
        <div
          role="alert"
          data-testid="clothing-submit-error"
          className="bg-primary-bg border border-primary-text px-gutter-md py-gutter-sm font-mono text-mono-sm uppercase text-primary-text"
        >
          {submitError}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-gutter-md">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="flex-1"
        >
          {submitLabel}
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          CANCEL
        </Button>
      </div>
    </div>
  );
}
