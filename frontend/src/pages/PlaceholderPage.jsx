import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';

export function PlaceholderPage({ eyebrow = 'ARCHIVE · PHASE PENDING', title, description }) {
  return (
    <section className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-lg">
      <Card surface="secondary" className="p-gutter-xl">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text mb-gutter-sm">
          {eyebrow}
        </p>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase tracking-tight text-primary-text mb-gutter-md">
          {title}
        </h1>
        <p className="font-body text-body-lg text-secondary-text max-w-xl mb-gutter-lg">
          {description}
        </p>
        <Link
          to="/"
          className="inline-block font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-1 hover:opacity-65 transition-opacity duration-state-change"
        >
          RETURN TO LANDING
        </Link>
      </Card>
    </section>
  );
}
