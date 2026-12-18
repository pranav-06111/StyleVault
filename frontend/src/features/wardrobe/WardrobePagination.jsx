export function WardrobePagination({ pagination, onPageChange }) {
  const page = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;

  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Wardrobe pagination"
      className="mt-section-sm pt-gutter-lg border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-gutter-md"
    >
      <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums">
        PAGE {page} OF {totalPages} · {total} {total === 1 ? 'PIECE' : 'PIECES'}
      </span>

      <div className="flex items-center gap-gutter-md">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-gutter-lg py-gutter-sm border border-primary-text text-primary-text font-label text-label-sm uppercase tracking-widest rounded-none hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-35 disabled:pointer-events-none"
        >
          PREVIOUS
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-gutter-lg py-gutter-sm border border-primary-text text-primary-text font-label text-label-sm uppercase tracking-widest rounded-none hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-35 disabled:pointer-events-none"
        >
          NEXT
        </button>
      </div>
    </nav>
  );
}
