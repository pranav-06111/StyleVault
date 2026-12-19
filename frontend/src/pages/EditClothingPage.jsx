import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { ClothingForm } from '../features/clothing-editor/ClothingForm.jsx';
import {
  buildUpdateClothingPayload,
  clothingItemToFormValues,
  DEFAULT_CLOTHING_FORM_VALUES,
} from '../features/clothing-editor/clothingFormUtils.js';
import { mapClothingApiError } from '../features/clothing-editor/clothingValidation.js';
import { useClothingEditor } from '../features/clothing-editor/useClothingEditor.js';
import { useClothingDetail, useUpdateClothing } from '../features/wardrobe/useClothing.js';

function EditClothingLoadingSkeleton() {
  return (
    <div className="flex flex-col flex-1" data-testid="edit-clothing-loading">
      <section className="bg-primary-bg w-full border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-5 w-80" />
        </div>
      </section>
      <div className="flex-1 bg-secondary-bg w-full py-section-sm">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-section-sm">
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="aspect-[3/4] w-full" />
          </div>
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-12 w-full" />
            <div className="grid grid-cols-2 gap-gutter-md">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditClothingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const updateMutation = useUpdateClothing();
  const { data: item, isLoading, isError, error, refetch } = useClothingDetail(id);

  const hydratedIdRef = useRef(null);
  const submittingRef = useRef(false);

  const initialValues = useMemo(
    () => (item ? clothingItemToFormValues(item) : DEFAULT_CLOTHING_FORM_VALUES),
    [item]
  );

  const editor = useClothingEditor({
    mode: 'edit',
    initialValues,
    existingImageUrl: item?.imageUrl || '',
  });

  const { resetFormState } = editor;

  useEffect(() => {
    if (item && hydratedIdRef.current !== item.id) {
      hydratedIdRef.current = item.id;
      resetFormState(clothingItemToFormValues(item));
    }
  }, [item, resetFormState]);

  if (isLoading && !item) {
    return <EditClothingLoadingSkeleton />;
  }

  if (isError || !item) {
    const isNotFound = error?.statusCode === 404 || !item;
    return (
      <div className="bg-secondary-bg flex-1 py-section-lg">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          <ErrorState
            title={isNotFound ? 'GARMENT NOT FOUND' : 'UNABLE TO LOAD GARMENT'}
            message={
              isNotFound
                ? 'This garment does not exist or you do not have permission to edit it.'
                : error?.message || 'Unable to load garment details right now.'
            }
            onRetry={isNotFound ? undefined : () => refetch()}
            action={
              <Link
                to="/wardrobe"
                className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest hover:opacity-85 transition-opacity duration-state-change"
              >
                RETURN TO MY WARDROBE
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current || updateMutation.isPending) return;

    if (!editor.validateAll()) {
      return;
    }

    const built = buildUpdateClothingPayload(
      editor.values,
      initialValues,
      editor.selectedFile
    );

    if (built.isEmpty) {
      showToast({ message: 'No changes to save.' });
      navigate('/wardrobe');
      return;
    }

    submittingRef.current = true;
    editor.setSubmitError('');
    editor.setUploadProgress(null);

    try {
      const updated = await updateMutation.mutateAsync({
        id: item.id,
        payload: built.data,
        onUploadProgress: built.isMultipart
          ? (progressEvent) => {
              if (progressEvent?.total) {
                const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100);
                editor.setUploadProgress(pct);
              }
            }
          : undefined,
      });

      showToast({
        message: `Updated "${updated?.name || editor.values.name.trim()}".`,
      });
      navigate('/wardrobe');
    } catch (err) {
      const mapped = mapClothingApiError(err);
      editor.setSubmitError(mapped.message);
      if (Object.keys(mapped.fieldErrors).length > 0) {
        editor.setErrors((prev) => ({ ...prev, ...mapped.fieldErrors }));
      }
    } finally {
      submittingRef.current = false;
      editor.setUploadProgress(null);
    }
  }

  return (
    <ClothingForm
      mode="edit"
      values={editor.values}
      errors={editor.errors}
      submitError={editor.submitError}
      isSubmitting={updateMutation.isPending}
      isDirty={editor.isDirty}
      uploadProgress={editor.uploadProgress}
      selectedFile={editor.selectedFile}
      previewUrl={editor.previewUrl}
      existingImageUrl={item.imageUrl || ''}
      existingFileName={item.name || 'ARCHIVE PHOTOGRAPH'}
      onFieldChange={editor.handleFieldChange}
      onSelectFile={editor.handleSelectFile}
      onRemoveFile={editor.handleRemoveFile}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/wardrobe')}
    />
  );
}
