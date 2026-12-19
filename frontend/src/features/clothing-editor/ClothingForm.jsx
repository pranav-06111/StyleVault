import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { cn } from '../../utils/cn.js';
import { ClothingDetailsFields } from './ClothingDetailsFields.jsx';
import { ClothingFormActions } from './ClothingFormActions.jsx';
import { ClothingImageUpload } from './ClothingImageUpload.jsx';
import { ClothingTagsInput } from './ClothingTagsInput.jsx';

export function ClothingForm({
  mode = 'create',
  values,
  errors = {},
  submitError = '',
  isSubmitting = false,
  isDirty = false,
  uploadProgress = null,
  selectedFile = null,
  previewUrl = '',
  existingImageUrl = '',
  existingFileName = '',
  previewOnly = false,
  onFieldChange,
  onSelectFile,
  onRemoveFile,
  onSubmit,
  onCancel,
}) {
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  const pageTitle = mode === 'edit' ? 'EDIT CLOTHING' : 'ADD CLOTHING';
  const pageSubtitle =
    mode === 'edit'
      ? 'Refine garment details or replace photography.'
      : 'Every piece has a place.';

  function handleCancelClick() {
    if (isSubmitting) return;
    if (isDirty && !previewOnly) {
      setShowUnsavedModal(true);
      return;
    }
    onCancel?.();
  }

  return (
    <div className="flex flex-col flex-1">
      {/* Page Header */}
      <section className="bg-primary-bg w-full border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <div>
            <Link
              to="/wardrobe"
              className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change"
            >
              <Icon name="arrow_back" size="sm" />
              <span>BACK TO MY WARDROBE</span>
            </Link>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-primary-text">
              {pageTitle}
            </h1>
            <p className="font-body text-body-lg text-secondary-text">{pageSubtitle}</p>
          </div>
        </div>
      </section>

      {/* Spacious Two-Column Layout */}
      <div className="flex-1 bg-secondary-bg w-full py-section-sm">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-section-sm items-start">
          {/* LEFT SECTION: Garment Photography (6 cols) */}
          <ClothingImageUpload
            mode={mode}
            selectedFile={selectedFile}
            previewUrl={previewUrl}
            existingImageUrl={existingImageUrl}
            existingFileName={existingFileName}
            error={errors.image}
            isSubmitting={isSubmitting}
            uploadProgress={uploadProgress}
            onSelectFile={onSelectFile}
            onRemoveFile={onRemoveFile}
          />

          {/* RIGHT SECTION: Clothing Details Form (6 cols) */}
          <section aria-label="Clothing details" className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-border-subtle pb-gutter-sm">
              <h2 className="font-label text-label-md uppercase tracking-widest text-primary-text">
                CLOTHING DETAILS
              </h2>

              <button
                id="fav-toggle-btn"
                type="button"
                aria-pressed={Boolean(values.isFavourite)}
                disabled={isSubmitting}
                onClick={() => onFieldChange('isFavourite', !values.isFavourite)}
                className={cn(
                  'inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest transition-colors duration-state-change disabled:opacity-50',
                  values.isFavourite
                    ? 'text-primary-text'
                    : 'text-secondary-text hover:text-primary-text'
                )}
              >
                <Icon
                  name="favorite"
                  size="md"
                  filled={Boolean(values.isFavourite)}
                />
                <span id="fav-toggle-label">
                  {values.isFavourite ? 'FAVOURITED' : 'MARK FAVOURITE'}
                </span>
              </button>
            </div>

            <form
              id="add-clothing-form"
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-gutter-lg"
            >
              <ClothingDetailsFields
                values={values}
                errors={errors}
                disabled={isSubmitting}
                onFieldChange={onFieldChange}
              />

              <ClothingTagsInput
                value={values.tagsInput}
                error={errors.tags}
                disabled={isSubmitting}
                onChange={(nextValue) => onFieldChange('tagsInput', nextValue)}
              />

              <ClothingFormActions
                mode={mode}
                isSubmitting={isSubmitting}
                submitError={submitError}
                onCancel={handleCancelClick}
              />
            </form>
          </section>
        </div>
      </div>

      <Modal
        open={showUnsavedModal}
        title="DISCARD UNSAVED CHANGES?"
        onClose={() => setShowUnsavedModal(false)}
      >
        <div className="flex flex-col gap-gutter-lg">
          <p className="font-body text-body-md text-secondary-text">
            You have unsaved garment changes. Leaving this page will discard your edits.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowUnsavedModal(false)}
            >
              KEEP EDITING
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setShowUnsavedModal(false);
                onCancel?.();
              }}
            >
              DISCARD &amp; LEAVE
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
