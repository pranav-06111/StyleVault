import { Link } from 'react-router-dom';

export function LandingFooter() {
  return (
    <footer id="lookbook" className="bg-dark-surface text-white w-full py-section-sm border-t border-border-dark">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col md:flex-row items-center justify-between gap-gutter-lg">
        <span className="font-headline text-headline-md uppercase tracking-widest text-white">
          STYLEVAULT
        </span>
        <div className="flex items-center gap-gutter-xl">
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-white hover:opacity-60 transition-opacity duration-state-change"
          >
            WARDROBE
          </Link>
          <Link
            to="/studio"
            className="font-label text-label-sm uppercase tracking-widest text-white hover:opacity-60 transition-opacity duration-state-change"
          >
            OUTFIT STUDIO
          </Link>
          <Link
            to="/lookbook"
            className="font-label text-label-sm uppercase tracking-widest text-white hover:opacity-60 transition-opacity duration-state-change"
          >
            LOOKBOOK
          </Link>
        </div>
        <span className="font-mono text-mono-sm uppercase tracking-widest text-white opacity-70">
          © 2026 STYLEVAULT
        </span>
      </div>
    </footer>
  );
}
