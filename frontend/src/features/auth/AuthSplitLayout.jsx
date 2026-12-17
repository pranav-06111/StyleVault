import { Link } from 'react-router-dom';

export function AuthSplitLayout({
  imageSrc,
  imageAlt,
  markerText,
  captionText,
  children,
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-secondary-bg text-primary-text font-body antialiased selection:bg-dark-surface selection:text-white">
      {/* Left 50%: Full-Height Monochromatic Fashion Campaign Photography */}
      <aside className="lg:col-span-6 relative min-h-[380px] lg:min-h-screen bg-primary-bg overflow-hidden flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border-subtle">
        <img
          src={imageSrc}
          alt={imageAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Top Editorial Marker */}
        <div className="relative z-10 p-gutter-lg lg:p-gutter-xl flex items-center justify-between">
          <span className="bg-secondary-bg px-gutter-md py-gutter-xs font-mono text-mono-sm uppercase tracking-widest text-primary-text">
            {markerText}
          </span>
        </div>

        {/* Bottom Solid Editorial Caption Strip (No Gradients) */}
        <div className="relative z-10 bg-dark-surface text-white px-gutter-lg lg:px-gutter-xl py-gutter-lg border-t border-border-dark flex flex-wrap items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-md uppercase tracking-widest text-white">
              STYLEVAULT
            </span>
            <p className="font-body text-body-md text-white opacity-80">
              {captionText}
            </p>
          </div>
          <span className="font-mono text-mono-sm uppercase tracking-widest text-white opacity-70 shrink-0">
            YOUR WARDROBE. YOUR RULES.
          </span>
        </div>
      </aside>

      {/* Right 50%: Minimal Authentication Form */}
      <main className="lg:col-span-6 bg-secondary-bg lg:min-h-screen flex flex-col justify-between p-gutter-lg sm:p-gutter-xl lg:p-page-margin">
        {/* Top Bar: Back to Homepage & Wordmark */}
        <header className="flex items-center justify-between w-full">
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined icon-thin text-body-lg" aria-hidden="true">
              arrow_back
            </span>
            <span>BACK TO HOMEPAGE</span>
          </Link>
          <Link
            to="/"
            className="font-headline text-headline-md uppercase tracking-widest text-primary-text"
          >
            STYLEVAULT
          </Link>
        </header>

        {children}

        {/* Subtle Editorial Footer */}
        <footer className="flex items-center justify-between w-full pt-gutter-lg border-t border-border-subtle">
          <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
            © 2026 STYLEVAULT
          </span>
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change"
          >
            PREVIEW WARDROBE
          </Link>
        </footer>
      </main>
    </div>
  );
}
