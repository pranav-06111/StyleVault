import { useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Modal,
  Select,
  Skeleton,
  Spinner,
  Textarea,
  useToast,
} from '../components/ui/index.js';

export function ShowcasePage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(true);
  const { showToast } = useToast();

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-lg space-y-section-lg">
      <header className="border-b border-border-subtle pb-gutter-lg">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text mb-gutter-xs">
          PHASE 9.1 · DESIGN SYSTEM FIXTURE
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text">
          STYLEVAULT EDITORIAL TOKENS
        </h1>
      </header>

      {/* Typography & Surfaces */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
        <Card surface="secondary" className="md:col-span-7 p-gutter-lg space-y-gutter-md">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
            TYPOGRAPHY HIERARCHY
          </p>
          <p className="font-headline text-headline-lg uppercase text-primary-text">
            THE DAILY ROTATION
          </p>
          <p className="font-body text-body-lg text-primary-text">
            Contemporary editorial fashion minimalism with flat tonal contrast and zero-radius geometry.
          </p>
          <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
            PERSONAL STYLE / 001 · 12 PIECES ARCHIVED
          </p>
        </Card>

        <Card surface="dark" className="md:col-span-5 p-gutter-lg space-y-gutter-md">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
            DARK SURFACE &amp; ACTIONS
          </p>
          <p className="font-body text-body-md text-white">
            High-contrast #0A0A0A surface with #262626 hairline borders.
          </p>
          <div className="flex flex-wrap gap-gutter-md pt-gutter-sm">
            <Button
              variant="secondary"
              className="border-white text-white hover:bg-white hover:text-primary-text"
              onClick={() => showToast({ message: 'SAVED TO LOOKBOOK' })}
            >
              TRIGGER TOAST
            </Button>
          </div>
        </Card>
      </section>

      {/* Buttons & Form Controls */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <Card surface="secondary" className="p-gutter-lg space-y-gutter-md">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
            BUTTON VARIANTS
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <Button variant="primary">PRIMARY CTA</Button>
            <Button variant="secondary">OUTLINE CTA</Button>
            <Button variant="underline">UNDERLINE CTA</Button>
            <Button variant="primary" loading>
              SAVING
            </Button>
            <IconButton icon="favorite" filled label="Toggle favourite" />
            <IconButton icon="bookmark" label="Save item" />
          </div>
          <div className="pt-gutter-sm">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              OPEN MODAL DIALOG
            </Button>
          </div>
        </Card>

        <Card surface="secondary" className="p-gutter-lg space-y-gutter-md">
          <p className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
            FORM CONTROLS
          </p>
          <Input label="Garment Name" placeholder="Ivory Cotton Tee" required />
          <Select
            label="Category"
            options={[
              { value: 'tops', label: 'Tops' },
              { value: 'outerwear', label: 'Outerwear' },
              { value: 'ethnic_wear', label: 'Ethnic Wear' },
            ]}
          />
          <Textarea label="Styling Notes" placeholder="Layer under tailored wool coat." />
          <Checkbox
            label="Mark as favourite rotation"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
        </Card>
      </section>

      {/* Feedback States */}
      <section className="space-y-gutter-lg">
        <div className="flex items-center gap-gutter-xl">
          <Spinner label="LOADING ARCHIVE..." />
          <Skeleton className="h-10 w-48" />
        </div>
        <ErrorState
          title="NETWORK NOTICE"
          message="Unable to refresh signed garment URLs."
          onRetry={() => showToast({ message: 'RETRY REQUESTED', tone: 'light' })}
        />
        <EmptyState
          eyebrow="WARDROBE · 0 PIECES"
          title="NO GARMENTS ARCHIVED"
          description="Begin your digital wardrobe by uploading your first garment photograph."
          actionLabel="+ ADD CLOTHING"
          onAction={() => showToast({ message: 'NAVIGATE TO ADD CLOTHING' })}
        />
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="GARMENT PREVIEW">
        <p className="font-body text-body-md text-secondary-text mb-gutter-lg">
          Accessible modal dialog with Escape key dismissal and 0px editorial geometry.
        </p>
        <div className="flex justify-end">
          <Button variant="primary" onClick={() => setModalOpen(false)}>
            CLOSE
          </Button>
        </div>
      </Modal>
    </div>
  );
}
