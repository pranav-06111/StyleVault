import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast.jsx';
import { ClothingForm } from '../features/clothing-editor/ClothingForm.jsx';
import {
  buildCreateClothingFormData,
  DEFAULT_CLOTHING_FORM_VALUES,
} from '../features/clothing-editor/clothingFormUtils.js';
import { mapClothingApiError } from '../features/clothing-editor/clothingValidation.js';
import { useClothingEditor } from '../features/clothing-editor/useClothingEditor.js';
import { useCreateClothing } from '../features/wardrobe/useClothing.js';

export function AddClothingPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMutation = useCreateClothing();
  const submittingRef = useRef(false);

  const editor = useClothingEditor({
    mode: 'create',
    initialValues: DEFAULT_CLOTHING_FORM_VALUES,
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current || createMutation.isPending) return;

    if (!editor.validateAll()) {
      return;
    }

    submittingRef.current = true;
    editor.setSubmitError('');
    editor.setUploadProgress(null);

    try {
      const formData = buildCreateClothingFormData(editor.values, editor.selectedFile);
      const created = await createMutation.mutateAsync({
        formData,
        onUploadProgress: (progressEvent) => {
          if (progressEvent?.total) {
            const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100);
            editor.setUploadProgress(pct);
          }
        },
      });

      showToast({
        message: `Added "${created?.name || editor.values.name.trim()}" to your wardrobe.`,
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
      mode="create"
      values={editor.values}
      errors={editor.errors}
      submitError={editor.submitError}
      isSubmitting={createMutation.isPending}
      isDirty={editor.isDirty}
      uploadProgress={editor.uploadProgress}
      selectedFile={editor.selectedFile}
      previewUrl={editor.previewUrl}
      onFieldChange={editor.handleFieldChange}
      onSelectFile={editor.handleSelectFile}
      onRemoveFile={editor.handleRemoveFile}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/wardrobe')}
    />
  );
}
