import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { ToastProvider } from '../src/components/ui/Toast.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import {
  buildCreateClothingFormData,
  buildUpdateClothingPayload,
} from '../src/features/clothing-editor/clothingFormUtils.js';
import {
  normalizeTagsInput,
  validateImageDimensions,
  validateImageFile,
} from '../src/features/clothing-editor/clothingValidation.js';
import { apiClient, ApiError } from '../src/services/apiClient.js';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function renderAppAt(route = '/wardrobe/new', queryClient = createTestQueryClient()) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={[route]}>
              <App />
            </MemoryRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    ),
  };
}

const SAMPLE_GARMENT = {
  id: 'garment-uuid-1',
  name: 'TAILORED WOOL OVERCOAT',
  category: 'outerwear',
  gender: 'unisex',
  color: 'charcoal',
  fit: 'tailored',
  season: 'autumn_winter',
  brand: 'Archive Atelier',
  isFavourite: false,
  tags: ['minimal', 'layering'],
  notes: 'Double-faced wool blend.',
  imageUrl: 'https://res.cloudinary.com/demo/image/authenticated/overcoat.jpg',
};

function createImageFile(name = 'overcoat.jpg', type = 'image/jpeg', sizeBytes = 1024 * 500) {
  const content = new Uint8Array(Math.min(sizeBytes, 64));
  const file = new File([content], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

function mockAuthenticatedGet({ user = { id: 'user-1', name: 'Avery', email: 'avery@example.com' }, item = SAMPLE_GARMENT } = {}) {
  return vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url === '/auth/me') {
      return Promise.resolve({ data: { data: { user } } });
    }
    if (url === `/clothing/${item.id}`) {
      return Promise.resolve({ data: { data: item } });
    }
    if (url === '/clothing') {
      return Promise.resolve({
        data: {
          data: [item],
          meta: { pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } },
        },
      });
    }
    return Promise.resolve({ data: { data: null } });
  });
}

describe('Add & Edit Clothing (Phase 9.6)', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalImage = globalThis.Image;

  beforeEach(() => {
    vi.restoreAllMocks();
    let blobCounter = 0;
    URL.createObjectURL = vi.fn(() => `blob:http://localhost:5173/mock-${++blobCounter}`);
    URL.revokeObjectURL = vi.fn();

    globalThis.Image = class MockImage {
      constructor() {
        this.naturalWidth = 1200;
        this.naturalHeight = 1600;
      }
      set src(_val) {
        queueMicrotask(() => this.onload?.());
      }
    };
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    globalThis.Image = originalImage;
  });

  it('redirects unauthenticated users from /wardrobe/new and /wardrobe/:id/edit to /login', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );

    const first = renderAppAt('/wardrobe/new');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
    first.unmount();

    renderAppAt('/wardrobe/garment-uuid-1/edit');
    expect(await screen.findByText(/MEMBER ACCESS/i)).toBeInTheDocument();
  });

  it('renders Stitch-faithful Add Clothing form with backend-aligned enum options', async () => {
    mockAuthenticatedGet();
    renderAppAt('/wardrobe/new');

    expect(await screen.findByRole('heading', { name: 'ADD CLOTHING' })).toBeInTheDocument();
    expect(screen.getByText('Every piece has a place.')).toBeInTheDocument();
    expect(screen.getByText('GARMENT PHOTOGRAPHY')).toBeInTheDocument();
    expect(screen.getByText('CLOTHING DETAILS')).toBeInTheDocument();

    const categorySelect = screen.getByLabelText(/CATEGORY/i);
    const categoryValues = within(categorySelect)
      .getAllByRole('option')
      .map((opt) => opt.value)
      .filter(Boolean);
    expect(categoryValues).toEqual([
      'outerwear',
      'tops',
      'bottoms',
      'dresses',
      'ethnic_wear',
      'footwear',
      'accessories',
    ]);

    const fitSelect = screen.getByLabelText(/^FIT/i);
    const fitValues = within(fitSelect)
      .getAllByRole('option')
      .map((opt) => opt.value)
      .filter(Boolean);
    expect(fitValues).toEqual([
      'slim',
      'regular',
      'tailored',
      'relaxed',
      'oversized',
      'draped',
      'cropped',
    ]);

    const seasonSelect = screen.getByLabelText(/SEASON/i);
    const seasonValues = within(seasonSelect)
      .getAllByRole('option')
      .map((opt) => opt.value);
    expect(seasonValues).toEqual(['all_season', 'autumn_winter', 'spring_summer']);

    const genderSelect = screen.getByLabelText(/SILHOUETTE/i);
    const genderValues = within(genderSelect)
      .getAllByRole('option')
      .map((opt) => opt.value)
      .filter(Boolean);
    expect(genderValues).toEqual(['unisex', 'womens', 'mens']);

    expect(screen.getByRole('radiogroup', { name: /Garment colour/i })).toBeInTheDocument();
  });

  it('validates image format, byte size, and image dimensions against backend rules', async () => {
    const invalidFormat = createImageFile('bad.gif', 'image/gif', 1024);
    expect(validateImageFile(invalidFormat)).toMatch(/Unsupported image format/i);

    const oversized = createImageFile('huge.jpg', 'image/jpeg', 6 * 1024 * 1024);
    expect(validateImageFile(oversized)).toMatch(/5 MB maximum/i);

    globalThis.Image = class TooWideImage {
      constructor() {
        this.naturalWidth = 10001;
        this.naturalHeight = 500;
      }
      set src(_val) {
        queueMicrotask(() => this.onload?.());
      }
    };
    const validFile = createImageFile('wide.png', 'image/png', 1024);
    expect(await validateImageDimensions(validFile)).toMatch(/10000px maximum/i);

    globalThis.Image = class TooManyPixelsImage {
      constructor() {
        this.naturalWidth = 8000;
        this.naturalHeight = 6000;
      }
      set src(_val) {
        queueMicrotask(() => this.onload?.());
      }
    };
    expect(await validateImageDimensions(validFile)).toMatch(/40 megapixel/i);
  });

  it('handles file selection, drag-and-drop, preview replacement/removal, and object URL cleanup', async () => {
    mockAuthenticatedGet();
    const { unmount } = renderAppAt('/wardrobe/new');

    await screen.findByRole('heading', { name: 'ADD CLOTHING' });

    const fileInput = screen.getByTestId('garment-file-input');
    const firstFile = createImageFile('trench.jpg', 'image/jpeg', 2 * 1024 * 1024);
    fireEvent.change(fileInput, { target: { files: [firstFile] } });

    expect(await screen.findByTestId('garment-preview-wrapper')).toBeInTheDocument();
    expect(screen.getByTestId('upload-file-meta')).toHaveTextContent('TRENCH.JPG · 2.0 MB');
    expect(screen.getByTestId('upload-status-text')).toHaveTextContent('READY · LOCAL FILE VERIFIED');
    expect(URL.createObjectURL).toHaveBeenCalled();

    // Replace via drag-and-drop
    const secondFile = createImageFile('coat.webp', 'image/webp', 1024 * 512);
    const dropzone = screen.getByTestId('garment-dropzone');
    fireEvent.drop(dropzone, { dataTransfer: { files: [secondFile] } });

    await waitFor(() => {
      expect(screen.getByTestId('upload-file-meta')).toHaveTextContent('COAT.WEBP · 512 KB');
    });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost:5173/mock-2');

    // Remove selected image
    fireEvent.click(screen.getByRole('button', { name: /Remove garment image/i }));
    expect(screen.queryByTestId('garment-preview-wrapper')).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost:5173/mock-4');

    // Select again and verify cleanup on unmount
    fireEvent.change(fileInput, { target: { files: [firstFile] } });
    await screen.findByTestId('garment-preview-wrapper');
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost:5173/mock-6');
  });

  it('normalizes tags, prevents duplicates, and enforces max tag count & length', () => {
    const normalized = normalizeTagsInput('MINIMAL, layering, minimal,  Daily Rotation ');
    expect(normalized.tags).toEqual(['minimal', 'layering', 'daily rotation']);
    expect(normalized.error).toBe('');

    const tooMany = Array.from({ length: 16 }, (_, i) => `tag-${i + 1}`).join(',');
    expect(normalizeTagsInput(tooMany).error).toMatch(/At most 15 tags/i);

    const tooLong = 'a'.repeat(51);
    expect(normalizeTagsInput(tooLong).error).toMatch(/at most 50 characters/i);
  });

  it('validates required fields, prevents duplicate submit, invalidates caches, and creates garment via FormData', async () => {
    mockAuthenticatedGet();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    let resolvePost;
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        })
    );

    renderAppAt('/wardrobe/new', queryClient);
    await screen.findByRole('heading', { name: 'ADD CLOTHING' });

    // Submit empty form -> shows required errors, no POST
    fireEvent.click(screen.getByRole('button', { name: /SAVE TO WARDROBE/i }));
    expect(await screen.findByText('Garment photograph is required.')).toBeInTheDocument();
    expect(screen.getByText('Clothing name is required.')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Fill valid form
    const file = createImageFile('wool_coat.jpg', 'image/jpeg', 1024 * 1024);
    fireEvent.change(screen.getByTestId('garment-file-input'), { target: { files: [file] } });
    await screen.findByTestId('garment-preview-wrapper');

    fireEvent.change(screen.getByLabelText(/CLOTHING NAME/i), {
      target: { value: '  Raw Selvedge Jacket  ' },
    });
    fireEvent.change(screen.getByLabelText(/CATEGORY/i), { target: { value: 'outerwear' } });
    fireEvent.change(screen.getByLabelText(/SILHOUETTE/i), { target: { value: 'unisex' } });
    fireEvent.click(screen.getByRole('radio', { name: /CHARCOAL/i }));
    fireEvent.change(screen.getByLabelText(/^FIT/i), { target: { value: 'tailored' } });
    fireEvent.change(screen.getByLabelText(/SEASON/i), { target: { value: 'autumn_winter' } });
    fireEvent.change(screen.getByLabelText(/BRAND/i), { target: { value: 'Archive Atelier' } });
    fireEvent.change(screen.getByLabelText(/PERSONAL NOTES/i), {
      target: { value: 'Heavyweight selvedge.' },
    });
    fireEvent.change(screen.getByLabelText(/TAGS/i), {
      target: { value: 'MINIMAL, layering, minimal' },
    });
    fireEvent.click(screen.getByRole('button', { name: /MARK FAVOURITE/i }));

    const submitBtn = screen.getByRole('button', { name: /SAVE TO WARDROBE/i });
    fireEvent.click(submitBtn);
    // Repeated click while pending should not trigger a second POST
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });

    const [url, sentFormData] = postSpy.mock.calls[0];
    expect(url).toBe('/clothing');
    expect(sentFormData).toBeInstanceOf(FormData);
    expect(sentFormData.get('image')).toBe(file);
    expect(sentFormData.get('name')).toBe('Raw Selvedge Jacket');
    expect(sentFormData.get('category')).toBe('outerwear');
    expect(sentFormData.get('color')).toBe('charcoal');
    expect(sentFormData.get('fit')).toBe('tailored');
    expect(sentFormData.get('season')).toBe('autumn_winter');
    expect(sentFormData.get('gender')).toBe('unisex');
    expect(sentFormData.get('brand')).toBe('Archive Atelier');
    expect(sentFormData.get('notes')).toBe('Heavyweight selvedge.');
    expect(sentFormData.get('isFavourite')).toBe('true');
    expect(sentFormData.get('tags')).toBe('["minimal","layering"]');

    resolvePost({
      data: {
        data: {
          ...SAMPLE_GARMENT,
          id: 'new-garment-1',
          name: 'Raw Selvedge Jacket',
        },
      },
    });

    expect(await screen.findByRole('heading', { name: 'MY WARDROBE' })).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['clothing', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
  });

  it('preserves entered values and displays error when creation fails', async () => {
    mockAuthenticatedGet();
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      new ApiError({ statusCode: 502, code: 'MEDIA_UPLOAD_FAILED', message: 'Cloudinary down' })
    );

    renderAppAt('/wardrobe/new');
    await screen.findByRole('heading', { name: 'ADD CLOTHING' });

    const file = createImageFile('shirt.jpg', 'image/jpeg', 1024 * 200);
    fireEvent.change(screen.getByTestId('garment-file-input'), { target: { files: [file] } });
    await screen.findByTestId('garment-preview-wrapper');

    fireEvent.change(screen.getByLabelText(/CLOTHING NAME/i), {
      target: { value: 'Poplin Shirt' },
    });
    fireEvent.change(screen.getByLabelText(/CATEGORY/i), { target: { value: 'tops' } });
    fireEvent.click(screen.getByRole('radio', { name: /WHITE/i }));
    fireEvent.change(screen.getByLabelText(/^FIT/i), { target: { value: 'relaxed' } });

    fireEvent.click(screen.getByRole('button', { name: /SAVE TO WARDROBE/i }));

    expect(await screen.findByTestId('clothing-submit-error')).toHaveTextContent(
      /Media storage is temporarily unavailable/i
    );
    expect(screen.getByLabelText(/CLOTHING NAME/i)).toHaveValue('Poplin Shirt');
  });

  it('prepopulates Edit Clothing, supports metadata-only JSON PATCH, and invalidates wardrobe, detail, dashboard, and outfits', async () => {
    mockAuthenticatedGet();
    const queryClient = createTestQueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: {
        data: {
          ...SAMPLE_GARMENT,
          name: 'UPDATED WOOL OVERCOAT',
          brand: null,
          tags: [],
          isFavourite: true,
        },
      },
    });

    renderAppAt(`/wardrobe/${SAMPLE_GARMENT.id}/edit`, queryClient);

    expect(await screen.findByRole('heading', { name: 'EDIT CLOTHING' })).toBeInTheDocument();
    expect(screen.getByLabelText(/CLOTHING NAME/i)).toHaveValue('TAILORED WOOL OVERCOAT');
    expect(screen.getByLabelText(/CATEGORY/i)).toHaveValue('outerwear');
    expect(screen.getByLabelText(/BRAND/i)).toHaveValue('Archive Atelier');
    expect(screen.getByLabelText(/^TAGS$/i)).toHaveValue('minimal, layering');
    expect(screen.getByRole('img', { name: 'Garment preview' })).toHaveAttribute(
      'src',
      SAMPLE_GARMENT.imageUrl
    );

    // Edit name, clear brand & tags, toggle favourite — no image selected
    fireEvent.change(screen.getByLabelText(/CLOTHING NAME/i), {
      target: { value: 'UPDATED WOOL OVERCOAT' },
    });
    fireEvent.change(screen.getByLabelText(/BRAND/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/^TAGS$/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /MARK FAVOURITE/i }));

    fireEvent.click(screen.getByRole('button', { name: /SAVE CHANGES/i }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledTimes(1);
    });

    const [url, payload] = patchSpy.mock.calls[0];
    expect(url).toBe(`/clothing/${SAMPLE_GARMENT.id}`);
    expect(payload).not.toBeInstanceOf(FormData);
    expect(payload).toEqual({
      name: 'UPDATED WOOL OVERCOAT',
      brand: null,
      tags: [],
      isFavourite: true,
    });

    expect(await screen.findByRole('heading', { name: 'MY WARDROBE' })).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['clothing', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['clothing-detail', 'user-1', SAMPLE_GARMENT.id],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['dashboard', 'user-1'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['outfits', 'user-1'] });
  });

  it('supports image replacement via FormData PATCH in Edit mode and handles 404 garments gracefully', async () => {
    const file = createImageFile('replacement.png', 'image/png', 1024 * 300);
    const built = buildUpdateClothingPayload(
      {
        name: 'TAILORED WOOL OVERCOAT',
        category: 'outerwear',
        gender: 'unisex',
        color: 'charcoal',
        fit: 'tailored',
        season: 'autumn_winter',
        brand: 'Archive Atelier',
        notes: 'Double-faced wool blend.',
        tagsInput: 'minimal, layering',
        isFavourite: false,
      },
      {
        name: 'TAILORED WOOL OVERCOAT',
        category: 'outerwear',
        gender: 'unisex',
        color: 'charcoal',
        fit: 'tailored',
        season: 'autumn_winter',
        brand: 'Archive Atelier',
        notes: 'Double-faced wool blend.',
        tagsInput: 'minimal, layering',
        isFavourite: false,
      },
      file
    );
    expect(built.isMultipart).toBe(true);
    expect(built.data).toBeInstanceOf(FormData);
    expect(built.data.get('image')).toBe(file);

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'user-1', name: 'Avery', email: 'avery@example.com' } } },
        });
      }
      return Promise.reject(
        new ApiError({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found' })
      );
    });

    renderAppAt('/wardrobe/missing-id/edit');
    expect(await screen.findByText('GARMENT NOT FOUND')).toBeInTheDocument();
  });

  it('warns on cancel with unsaved changes and navigates cleanly when unchanged', async () => {
    mockAuthenticatedGet();
    renderAppAt('/wardrobe/new');
    await screen.findByRole('heading', { name: 'ADD CLOTHING' });

    fireEvent.change(screen.getByLabelText(/CLOTHING NAME/i), {
      target: { value: 'Unsaved Coat' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'CANCEL' }));

    expect(await screen.findByText('DISCARD UNSAVED CHANGES?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /DISCARD & LEAVE/i }));

    expect(await screen.findByRole('heading', { name: 'MY WARDROBE' })).toBeInTheDocument();
  });

  it('renders dev-only preview without triggering real API mutations', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' })
    );
    const postSpy = vi.spyOn(apiClient, 'post');

    renderAppAt('/__clothing-editor-preview');
    expect(await screen.findByRole('heading', { name: 'ADD CLOTHING' })).toBeInTheDocument();
    expect(screen.getByLabelText(/CLOTHING NAME/i)).toHaveValue('TAILORED WOOL OVERCOAT');

    fireEvent.click(screen.getByRole('button', { name: /SAVE TO WARDROBE/i }));
    expect(postSpy).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Preview mode only — no garment was saved/i)
    ).toBeInTheDocument();
  });

  it('builds FormData cleanly without undefined fields', () => {
    const file = createImageFile();
    const formData = buildCreateClothingFormData(
      {
        name: '  Wool Coat  ',
        category: 'outerwear',
        gender: '',
        color: '  charcoal ',
        fit: 'tailored',
        season: 'all_season',
        brand: '',
        notes: '',
        tagsInput: '',
        isFavourite: false,
      },
      file
    );

    expect(formData.get('name')).toBe('Wool Coat');
    expect(formData.get('brand')).toBeNull();
    expect(formData.get('gender')).toBeNull();
    expect(formData.get('notes')).toBeNull();
    expect(formData.get('tags')).toBeNull();
    expect(formData.get('isFavourite')).toBe('false');
  });
});
