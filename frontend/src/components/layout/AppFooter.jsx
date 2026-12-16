import { Link } from 'react-router-dom';

export function AppFooter() {
  return (
    <footer className="bg-dark-surface text-white w-full border-t border-border-dark mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
        <div>
          <p className="font-headline text-headline-md uppercase tracking-widest text-white">
            STYLEVAULT
          </p>
          <p className="font-mono text-mono-sm text-secondary-text uppercase tracking-widest mt-gutter-xs">
            PERSONAL STYLE / 001
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-gutter-lg">
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-white transition-colors duration-state-change"
          >
            WARDROBE
          </Link>
          <Link
            to="/studio"
            className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-white transition-colors duration-state-change"
          >
            OUTFIT STUDIO
          </Link>
          <Link
            to="/lookbook"
            className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-white transition-colors duration-state-change"
          >
            LOOKBOOK
          </Link>
        </nav>

        <p className="font-mono text-mono-sm text-secondary-text uppercase tracking-widest">
          © 2026 STYLEVAULT
        </p>
      </div>
    </footer>
  );
}
