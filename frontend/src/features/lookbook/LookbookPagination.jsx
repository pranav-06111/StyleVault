export function LookbookPagination({ pagination, onPageChange }) {
  const { page = 1, totalPages = 1 } = pagination || {};
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Lookbook pagination"
      className="flex items-center justify-between border-t border-border-subtle pt-gutter-lg mt-section-sm"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="border border-primary-text px-gutter-lg py-gutter-sm font-label text-label-sm uppercase tracking-widest text-primary-text hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-40 disabled:pointer-events-none"
      >
        PREVIOUS
      </button>

      <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text tabular-nums">
        PAGE {page} OF {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="border border-primary-text px-gutter-lg py-gutter-sm font-label text-label-sm uppercase tracking-widest text-primary-text hover:bg-dark-surface hover:text-white transition-colors duration-state-change disabled:opacity-40 disabled:pointer-events-none"
      >
        NEXT
      </button>
    </nav>
  );
}
