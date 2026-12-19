import { useRef, useState } from 'react';
import { Icon } from '../../components/ui/Icon.jsx';
import { cn } from '../../utils/cn.js';
import { formatFileSizeLabel } from './clothingFormUtils.js';
import { MAX_IMAGE_SIZE_MB } from './clothingValidation.js';

export function ClothingImageUpload({
  mode = 'create',
  selectedFile = null,
  previewUrl = '',
  existingImageUrl = '',
  existingFileName = '',
  error = '',
  isSubmitting = false,
  uploadProgress = null,
  onSelectFile,
  onRemoveFile,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);
  const [lastImgSrc, setLastImgSrc] = useState('');

  const activePreviewUrl = previewUrl || existingImageUrl || '';
  if (activePreviewUrl !== lastImgSrc) {
    setLastImgSrc(activePreviewUrl);
    if (imgLoadFailed) {
      setImgLoadFailed(false);
    }
  }

  const hasLocalFile = Boolean(selectedFile);
  const hasPreview = Boolean(activePreviewUrl);
  const isShowingExistingOnly = mode === 'edit' && !hasLocalFile && Boolean(existingImageUrl);

  let fileMetaText = 'NO FILE SELECTED';
  if (selectedFile) {
    const sizeLabel = formatFileSizeLabel(selectedFile.size);
    const nameLabel = (selectedFile.name || 'GARMENT_PHOTO').toUpperCase();
    fileMetaText = sizeLabel ? `${nameLabel} · ${sizeLabel}` : nameLabel;
  } else if (isShowingExistingOnly) {
    fileMetaText = existingFileName ? existingFileName.toUpperCase() : 'ARCHIVE PHOTOGRAPH';
  }

  let statusText = 'AWAITING GARMENT PHOTO';
  if (error) {
    statusText = 'VALIDATION ERROR';
  } else if (isSubmitting) {
    statusText = hasLocalFile ? 'UPLOADING TO ARCHIVE...' : 'SAVING CHANGES...';
  } else if (hasLocalFile) {
    statusText = 'READY · LOCAL FILE VERIFIED';
  } else if (isShowingExistingOnly) {
    statusText = 'ARCHIVE PHOTOGRAPH LOADED';
  }

  let progressWidth = '0%';
  if (!error) {
    if (isSubmitting && typeof uploadProgress === 'number') {
      progressWidth = `${Math.max(5, Math.min(100, uploadProgress))}%`;
    } else if (isSubmitting) {
      progressWidth = '50%';
    } else if (hasPreview) {
      progressWidth = '100%';
    }
  }

  function triggerBrowse() {
    if (isSubmitting) return;
    inputRef.current?.click();
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (file) {
      onSelectFile?.(file);
    }
    event.target.value = '';
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      onSelectFile?.(file);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerBrowse();
    }
  }

  return (
    <section aria-label="Garment photography" className="lg:col-span-6 flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-md border-b border-border-subtle pb-gutter-sm">
        <h2 className="font-label text-label-md uppercase tracking-widest text-primary-text">
          GARMENT PHOTOGRAPHY
        </h2>
        <span
          id="file-meta"
          data-testid="upload-file-meta"
          className="font-mono text-mono-sm uppercase text-secondary-text truncate max-w-[60%]"
        >
          {fileMetaText}
        </span>
      </div>

      <input
        ref={inputRef}
        id="file-input"
        data-testid="garment-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={isSubmitting}
        onChange={handleFileChange}
      />

      {hasPreview ? (
        <div
          id="preview-wrapper"
          data-testid="garment-preview-wrapper"
          className="relative bg-primary-bg aspect-[3/4] w-full overflow-hidden border border-border-subtle"
        >
          {imgLoadFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-gutter-xl text-center gap-gutter-sm">
              <Icon name="broken_image" size="lg" className="text-secondary-text" />
              <p className="font-label text-label-sm uppercase tracking-widest text-primary-text">
                IMAGE PREVIEW UNAVAILABLE
              </p>
              <p className="font-body text-body-md text-secondary-text">
                You can still replace the photograph below or keep the existing archive image.
              </p>
            </div>
          ) : (
            <img
              id="garment-preview"
              src={activePreviewUrl}
              alt="Garment preview"
              className="w-full h-full object-cover"
              onError={() => setImgLoadFailed(true)}
            />
          )}

          <div className="absolute top-gutter-md right-gutter-md flex items-center gap-gutter-xs">
            <button
              id="replace-img-btn"
              type="button"
              disabled={isSubmitting}
              onClick={triggerBrowse}
              className="bg-secondary-bg border border-primary-text text-primary-text px-gutter-md py-gutter-xs font-label text-label-sm uppercase tracking-widest hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-50"
            >
              REPLACE
            </button>
            {hasLocalFile ? (
              <button
                id="remove-img-btn"
                type="button"
                disabled={isSubmitting}
                aria-label={mode === 'edit' ? 'Revert to archive photograph' : 'Remove garment image'}
                onClick={onRemoveFile}
                className="bg-dark-surface text-white px-gutter-md py-gutter-xs font-label text-label-sm uppercase tracking-widest hover:opacity-80 transition-opacity duration-state-change disabled:opacity-50"
              >
                {mode === 'edit' ? 'REVERT' : 'REMOVE'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div
        id="dropzone"
        data-testid="garment-dropzone"
        tabIndex={0}
        role="button"
        aria-label="Upload garment photograph"
        aria-disabled={isSubmitting || undefined}
        onClick={triggerBrowse}
        onKeyDown={handleKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isSubmitting) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'bg-primary-bg border border-dashed border-primary-text p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm cursor-pointer transition-colors duration-state-change focus:outline-none focus:ring-1 focus:ring-primary-text',
          isDragging ? 'bg-surface-card' : 'hover:bg-surface-card',
          isSubmitting && 'opacity-60 cursor-not-allowed'
        )}
      >
        <Icon name="cloud_upload" size="xl" className="text-primary-text" />
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-md uppercase tracking-widest text-primary-text">
            {mode === 'edit' ? 'DRAG & DROP REPLACEMENT PHOTO' : 'DRAG & DROP GARMENT PHOTO'}
          </p>
          <p className="font-body text-body-md text-secondary-text">
            High-contrast studio or flat-lay photography recommended
          </p>
        </div>
        <button
          id="browse-files-btn"
          type="button"
          disabled={isSubmitting}
          onClick={(event) => {
            event.stopPropagation();
            triggerBrowse();
          }}
          className="mt-gutter-xs border border-primary-text bg-secondary-bg text-primary-text px-gutter-lg py-gutter-sm font-label text-label-sm uppercase tracking-widest hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-50"
        >
          BROWSE FILES
        </button>
        <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text pt-gutter-xs">
          JPG, PNG, WEBP · MAX {MAX_IMAGE_SIZE_MB} MB
        </span>
      </div>

      <div id="upload-feedback" className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-md">
          <span
            id="upload-status-text"
            data-testid="upload-status-text"
            className="font-mono text-mono-sm uppercase tracking-widest text-primary-text"
          >
            {statusText}
          </span>
          {isSubmitting && typeof uploadProgress === 'number' ? (
            <span className="font-mono text-mono-sm uppercase text-secondary-text tabular-nums">
              {uploadProgress}%
            </span>
          ) : null}
        </div>
        <div className="w-full h-1 bg-border-subtle overflow-hidden">
          <div
            id="upload-progress-bar"
            className={cn(
              'h-full bg-dark-surface transition-all duration-surface-enter',
              isSubmitting && typeof uploadProgress !== 'number' && 'animate-pulse'
            )}
            style={{ width: progressWidth }}
          />
        </div>
        {error ? (
          <p
            id="upload-error"
            role="alert"
            className="font-mono text-mono-sm uppercase text-primary-text border-l-2 border-primary-text pl-gutter-sm py-gutter-xs"
          >
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
