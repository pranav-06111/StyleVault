import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-lg">
      <div className="border border-border-subtle bg-secondary-bg p-gutter-xl text-center">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text mb-gutter-sm">
          404 · PAGE NOT FOUND
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text mb-gutter-md">
          ARCHIVE ENTRY MISSING
        </h1>
        <p className="font-body text-body-md text-secondary-text max-w-md mx-auto mb-gutter-lg">
          The page you requested does not exist in this StyleVault archive.
        </p>
        <Link
          to="/"
          className="inline-block bg-dark-surface text-white px-gutter-xl py-gutter-md font-label text-label-md uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
        >
          BACK TO HOMEPAGE
        </Link>
      </div>
    </section>
  );
}
