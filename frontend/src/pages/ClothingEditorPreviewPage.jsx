import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import garmentTrenchImg from '../assets/editorial/garment_trench.jpg';
import { useToast } from '../components/ui/Toast.jsx';
import { ClothingForm } from '../features/clothing-editor/ClothingForm.jsx';
import { useClothingEditor } from '../features/clothing-editor/useClothingEditor.js';

const STITCH_PREVIEW_VALUES = {
  name: 'TAILORED WOOL OVERCOAT',
  category: 'outerwear',
  gender: 'unisex',
  color: 'charcoal',
  fit: 'tailored',
  season: 'autumn_winter',
  brand: '',
  notes:
    'Double-faced wool blend. Pairs cleanly over heavyweight knitwear or crisp poplin shirting.',
  tagsInput: 'MINIMAL, LAYERING, DAILY ROTATION',
  isFavourite: false,
};

export function ClothingEditorPreviewPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [hasRemovedPreviewImg, setHasRemovedPreviewImg] = useState(false);

  const editor = useClothingEditor({
    mode: 'create',
    initialValues: STITCH_PREVIEW_VALUES,
    existingImageUrl: garmentTrenchImg,
  });

  const activePreviewUrl = editor.previewUrl || (hasRemovedPreviewImg ? '' : garmentTrenchImg);

  return (
    <ClothingForm
      mode="create"
      values={editor.values}
      errors={editor.errors}
      isDirty={false}
      previewOnly
      selectedFile={editor.selectedFile}
      previewUrl={activePreviewUrl}
      existingFileName="GARMENT_TRENCH.JPG · 2.4 MB"
      onFieldChange={editor.handleFieldChange}
      onSelectFile={(file) => {
        setHasRemovedPreviewImg(false);
        editor.handleSelectFile(file);
      }}
      onRemoveFile={() => {
        editor.handleRemoveFile();
        setHasRemovedPreviewImg(true);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        showToast({
          message: 'Preview mode only — no garment was saved to the database.',
        });
      }}
      onCancel={() => navigate('/wardrobe')}
    />
  );
}
