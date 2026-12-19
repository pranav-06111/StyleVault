import { useEffect, useRef } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../components/ui/Toast.jsx';
import { useCreateOutfit } from '../features/outfits/useOutfits.js';
import { mapOutfitApiError } from '../features/studio/outfitValidation.js';
import { OutfitStudioWorkspace } from '../features/studio/OutfitStudioWorkspace.jsx';
import {
  buildCreateOutfitPayload,
  DEFAULT_OUTFIT_METADATA,
  useOutfitEditor,
} from '../features/studio/useOutfitEditor.js';
import { useStudioWardrobe } from '../features/studio/useStudioWardrobe.js';

export function OutfitStudioPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryOutfitId = searchParams.get('outfitId');
  const { showToast } = useToast();
  const createMutation = useCreateOutfit();
  const wardrobe = useStudioWardrobe();
  const submittingRef = useRef(false);

  const editor = useOutfitEditor({
    initialMetadata: DEFAULT_OUTFIT_METADATA,
    initialItems: [],
  });

  useEffect(() => {
    if (!editor.isDirty) return undefined;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [editor.isDirty]);

  if (queryOutfitId) {
    return <Navigate to={`/studio/${queryOutfitId}/edit`} replace />;
  }

  async function handleSave() {
    if (submittingRef.current || createMutation.isPending) return;
    if (!editor.validateAll()) return;

    submittingRef.current = true;
    editor.setSubmitError('');

    try {
      const payload = buildCreateOutfitPayload(editor.metadata, editor.canvasItems);
      const created = await createMutation.mutateAsync(payload);

      editor.markSaved(editor.metadata, editor.canvasItems);
      showToast({
        message: `Saved "${created?.name || editor.metadata.name.trim()}" to your lookbook.`,
      });

      if (created?.id) {
        navigate(`/studio/${created.id}/edit`, { replace: true });
      }
    } catch (err) {
      const mapped = mapOutfitApiError(err);
      editor.setSubmitError(mapped.message);
      if (Object.keys(mapped.fieldErrors).length > 0) {
        editor.setErrors((prev) => ({ ...prev, ...mapped.fieldErrors }));
      }
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <OutfitStudioWorkspace
      mode="create"
      editor={editor}
      wardrobe={wardrobe}
      isSubmitting={createMutation.isPending}
      onSave={handleSave}
    />
  );
}
