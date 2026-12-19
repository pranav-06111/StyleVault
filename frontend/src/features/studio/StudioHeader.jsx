import { Icon } from '../../components/ui/Icon.jsx';

export function StudioHeader({
  mode = 'create',
  hasItems = false,
  isSubmitting = false,
  onRearrange,
  onReset,
}) {
  return (
    <section className="bg-secondary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-label-sm uppercase tracking-widest text-secondary-text">
            COMPOSITION WORKSPACE · 01
          </span>
          <h1 className="font-display text-headline-lg uppercase text-primary-text">
            {mode === 'edit' ? 'EDIT OUTFIT' : 'OUTFIT STUDIO'}
          </h1>
        </div>

        <div className="flex items-center gap-gutter-md">
          <button
            id="top-rearrange-btn"
            type="button"
            disabled={!hasItems || isSubmitting}
            onClick={onRearrange}
            className="inline-flex items-center gap-gutter-xs border border-border-subtle bg-secondary-bg text-primary-text px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase tracking-widest hover:border-primary-text transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Icon name="auto_awesome_mosaic" size="sm" />
            <span>REARRANGE</span>
          </button>
          <button
            id="top-reset-btn"
            type="button"
            disabled={isSubmitting}
            onClick={onReset}
            className="inline-flex items-center gap-gutter-xs border border-border-subtle bg-secondary-bg text-primary-text px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase tracking-widest hover:border-primary-text transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Icon name="restart_alt" size="sm" />
            <span>RESET</span>
          </button>
        </div>
      </div>
    </section>
  );
}
