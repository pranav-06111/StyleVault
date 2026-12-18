import { Link } from 'react-router-dom';
import { OutfitCollagePreview } from '../../components/outfit/OutfitCollagePreview.jsx';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';

export function FeaturedOutfitSection({ outfit }) {
  if (!outfit) {
    return (
      <section className="bg-secondary-bg w-full py-section-sm border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
          <div className="bg-primary-bg border border-border-subtle p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
                FEATURED ROTATION
              </span>
              <h2 className="font-headline text-headline-lg uppercase text-primary-text">
                NO SAVED OUTFITS YET
              </h2>
              <p className="font-body text-body-md text-secondary-text max-w-prose">
                Combine garments from your wardrobe in Outfit Studio to feature your signature look here.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
              <Link
                to="/wardrobe/new"
                className="inline-flex items-center justify-center border border-primary-text text-primary-text px-gutter-lg py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:bg-dark-surface hover:text-white transition-colors duration-state-change"
              >
                ADD CLOTHING
              </Link>
              <Link
                to="/studio"
                className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-lg py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
              >
                OPEN OUTFIT STUDIO
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const items = Array.isArray(outfit.items) ? outfit.items : [];
  const itemCount = outfit.itemCount ?? items.length;
  const metaParts = [formatEnumLabel(outfit.occasion), formatEnumLabel(outfit.season)].filter(Boolean);
  const genderPart = formatEnumLabel(outfit.gender) || 'ALL';

  return (
    <section
      aria-label="Featured rotation"
      className="bg-secondary-bg w-full py-section-sm border-b border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        <div className="lg:col-span-7 bg-primary-bg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
              FEATURED ROTATION · LOOK 01
            </span>
            <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              {genderPart} · {itemCount} {itemCount === 1 ? 'PIECE' : 'PIECES'}
            </span>
          </div>

          <OutfitCollagePreview
            items={items}
            aspectClass="aspect-[4/3] min-h-[340px] sm:min-h-[420px]"
            bgClass="bg-surface-card"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-lg py-gutter-sm">
          <div className="flex flex-col gap-gutter-md">
            <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
              {metaParts.join(' · ') || 'PERSONAL ROTATION'}
            </span>
            <h2 className="font-headline text-headline-lg uppercase text-primary-text">
              {outfit.name}
            </h2>

            {items.length > 0 ? (
              <ul className="border-y border-border-subtle divide-y divide-border-subtle mt-gutter-xs">
                {items.map((item, idx) => (
                  <li
                    key={`${item.clothingItemId || item.name}-${idx}`}
                    className="py-gutter-sm flex items-center justify-between gap-gutter-md"
                  >
                    <span className="font-label text-label-sm uppercase tracking-widest text-primary-text truncate">
                      {item.name}
                    </span>
                    <span className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text shrink-0">
                      {formatEnumLabel(item.category)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              to={`/studio?outfitId=${outfit.id}`}
              className="flex-1 inline-flex items-center justify-center bg-dark-surface text-white px-gutter-lg py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
            >
              OPEN IN STUDIO
            </Link>
            <Link
              to="/lookbook"
              className="inline-flex items-center justify-center border border-primary-text text-primary-text px-gutter-lg py-gutter-md rounded-none font-label text-label-sm uppercase tracking-widest hover:bg-dark-surface hover:text-white transition-colors duration-state-change"
            >
              VIEW LOOKBOOK
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
