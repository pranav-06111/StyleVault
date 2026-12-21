import heroModelImg from '../../assets/editorial/hero_model.png';
import { Link } from 'react-router-dom';

export function LandingHero() {
  return (
    <section className="relative bg-primary-bg w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin pt-gutter-xl pb-gutter-xl relative min-h-[620px] lg:min-h-[760px] flex flex-col justify-between">
        {/* Top-Left Editorial Copy */}
        <div className="relative z-20 flex flex-col items-start gap-gutter-sm max-w-md pt-gutter-sm">
          <span className="font-mono text-label-md uppercase tracking-widest text-primary-text">
            PERSONAL STYLE / 001
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text text-balance">
            STYLE WITH INTENT.
          </h1>
        </div>

        {/* Layered Oversized Wordmark + Full-Body Fashion Model */}
        <div className="relative w-full flex items-center justify-center my-gutter-sm">
          <div
            aria-hidden="true"
            className="relative z-0 w-full flex items-center justify-center py-section-lg pointer-events-none select-none"
          >
            <span
              style={{ transform: 'scale(0.96)', transformOrigin: 'center' }}
              className="font-display text-display-xl-mobile sm:text-[96px] lg:text-display-xl uppercase text-primary-text leading-none tracking-tighter whitespace-nowrap"
            >
              STYLEVAULT
            </span>
          </div>

          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <img
              src={heroModelImg}
              alt="Full-body monochrome editorial fashion model wearing an oversized charcoal trench coat and wide-leg trousers"
              fetchPriority="high"
              decoding="async"
              className="h-[360px] sm:h-[520px] lg:h-[680px] w-auto object-contain"
            />
          </div>
        </div>

        {/* Bottom CTAs & Edition Marker */}
        <div className="relative z-20 flex flex-wrap items-end justify-between gap-gutter-lg pt-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-xl">
            <Link
              to="/register"
              className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85"
            >
              CREATE YOUR VAULT
            </Link>
            <Link
              to="/studio"
              className="inline-flex items-center justify-center bg-transparent text-primary-text py-gutter-sm border-b border-primary-text rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-65"
            >
              EXPLORE THE STUDIO
            </Link>
          </div>

          <a
            href="#rotation"
            className="font-mono text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs hover:opacity-60 transition-opacity duration-state-change"
          >
            ARCHIVE 01
          </a>
        </div>
      </div>
    </section>
  );
}
