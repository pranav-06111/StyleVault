import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_CLOTHING_FORM_VALUES,
  isClothingFormDirty,
} from './clothingFormUtils.js';
import {
  validateClothingForm,
  validateImageDimensions,
  validateImageFile,
} from './clothingValidation.js';

/**
 * Shared state, validation, and object-URL lifecycle hook for Add & Edit Clothing.
 */
export function useClothingEditor({
  mode = 'create',
  initialValues = DEFAULT_CLOTHING_FORM_VALUES,
  existingImageUrl = '',
} = {}) {
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);

  const previewUrlRef = useRef('');
  const selectionSeqRef = useRef(0);

  const revokePreviewUrl = useCallback((url) => {
    if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewUrl(previewUrlRef.current);
      previewUrlRef.current = '';
    };
  }, [revokePreviewUrl]);

  const resetFormState = useCallback(
    (nextInitialValues) => {
      selectionSeqRef.current += 1;
      revokePreviewUrl(previewUrlRef.current);
      previewUrlRef.current = '';
      setPreviewUrl('');
      setSelectedFile(null);
      setValues({ ...nextInitialValues });
      setErrors({});
      setSubmitError('');
      setUploadProgress(null);
    },
    [revokePreviewUrl]
  );

  const handleFieldChange = useCallback((field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitError('');
  }, []);

  const handleSelectFile = useCallback(
    async (file) => {
      const seq = ++selectionSeqRef.current;
      setSubmitError('');

      const basicError = validateImageFile(file);
      if (basicError) {
        setErrors((prev) => ({ ...prev, image: basicError }));
        return;
      }

      const dimensionError = await validateImageDimensions(file);
      if (seq !== selectionSeqRef.current) return;

      if (dimensionError) {
        setErrors((prev) => ({ ...prev, image: dimensionError }));
        return;
      }

      const nextUrl =
        typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : '';

      revokePreviewUrl(previewUrlRef.current);
      previewUrlRef.current = nextUrl;

      setSelectedFile(file);
      setPreviewUrl(nextUrl);
      setErrors((prev) => {
        if (!prev.image) return prev;
        const next = { ...prev };
        delete next.image;
        return next;
      });
    },
    [revokePreviewUrl]
  );

  const handleRemoveFile = useCallback(() => {
    selectionSeqRef.current += 1;
    revokePreviewUrl(previewUrlRef.current);
    previewUrlRef.current = '';
    setSelectedFile(null);
    setPreviewUrl('');
    setErrors((prev) => {
      if (!prev.image) return prev;
      const next = { ...prev };
      delete next.image;
      return next;
    });
  }, [revokePreviewUrl]);

  const validateAll = useCallback(() => {
    const nextErrors = validateClothingForm(values, {
      mode,
      hasImageFile: Boolean(selectedFile),
      hasExistingImage: Boolean(existingImageUrl),
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [values, mode, selectedFile, existingImageUrl]);

  const isDirty = isClothingFormDirty(values, initialValues, Boolean(selectedFile));

  return {
    values,
    errors,
    setErrors,
    submitError,
    setSubmitError,
    selectedFile,
    previewUrl,
    uploadProgress,
    setUploadProgress,
    isDirty,
    resetFormState,
    handleFieldChange,
    handleSelectFile,
    handleRemoveFile,
    validateAll,
  };
}
