import { useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { useOutfitDetail, useUpdateOutfit } from '../features/outfits/useOutfits.js';
import { mapOutfitApiError } from '../features/studio/outfitValidation.js';
import { OutfitStudioWorkspace } from '../features/studio/OutfitStudioWorkspace.jsx';
import { StudioLoadingState } from '../features/studio/StudioLoadingState.jsx';
import {
  buildUpdateOutfitPayload,
  outfitToEditorState,
  useOutfitEditor,
} from '../features/studio/useOutfitEditor.js';
import { useStudioWardrobe } from '../features/studio/useStudioWardrobe.js';

export function EditOutfitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const updateMutation = useUpdateOutfit();
  const { data: outfit, isLoading, isError, error, refetch } = useOutfitDetail(id);
  const wardrobe = useStudioWardrobe();

  const hydratedIdRef = useRef(null);
  const submittingRef = useRef(false);

  const editor = useOutfitEditor();
  const { hydrate } = editor;

  useEffect(() => {
    if (outfit && hydratedIdRef.current !== outfit.id) {
      hydratedIdRef.current = outfit.id;
      const next = outfitToEditorState(outfit);
      hydrate(next.metadata, next.items);
    }
  }, [outfit, hydrate]);

  useEffect(() => {
    if (!editor.isDirty) return undefined;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [editor.isDirty]);

  if (isLoading && !outfit) {
    return <StudioLoadingState />;
  }

  if (isError || !outfit) {
    const isNotFound = error?.statusCode === 404 || !outfit;
    return (
      <div className="bg-secondary-bg flex-1 py-section-lg">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          <ErrorState
            title={isNotFound ? 'OUTFIT NOT FOUND' : 'UNABLE TO LOAD OUTFIT'}
            message={
              isNotFound
                ? 'This outfit does not exist or you do not have permission to edit it.'
                : error?.message || 'Unable to load outfit details right now.'
            }
            onRetry={isNotFound ? undefined : () => refetch()}
            action={
              <Link
                to="/studio"
                className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest hover:opacity-85 transition-opacity duration-state-change"
              >
                NEW OUTFIT IN STUDIO
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  async function handleSave() {
    if (submittingRef.current || updateMutation.isPending) return;
    if (!editor.validateAll()) return;

    const payload = buildUpdateOutfitPayload(
      editor.metadata,
      editor.canvasItems,
      editor.snapshot
    );

    if (!payload) {
      showToast({ message: 'No changes to save.' });
      return;
    }

    submittingRef.current = true;
    editor.setSubmitError('');

    try {
      const updated = await updateMutation.mutateAsync({
        id: outfit.id,
        payload,
      });

      const nextState = outfitToEditorState(updated || outfit);
      editor.markSaved(
        updated ? nextState.metadata : editor.metadata,
        updated ? nextState.items : editor.canvasItems
      );
      showToast({
        message: `Updated "${updated?.name || editor.metadata.name.trim()}".`,
      });
      navigate('/lookbook');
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
      mode="edit"
      editor={editor}
      wardrobe={wardrobe}
      isSubmitting={updateMutation.isPending}
      onSave={handleSave}
    />
  );
}
