import garmentBagImg from '../../assets/editorial/garment_bag.jpg';
import garmentKnitImg from '../../assets/editorial/garment_knit.jpg';
import garmentTrenchImg from '../../assets/editorial/garment_trench.jpg';
import garmentTrousersImg from '../../assets/editorial/garment_trouser.jpg';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon.jsx';

const ROTATION_GARMENTS = [
  {
    id: 'wool-trench-01',
    title: 'WOOL TRENCH 01',
    meta: 'OUTERWEAR · UNISEX · WORN 14×',
    image: garmentTrenchImg,
    alt: 'Tailored dark charcoal wool trench coat',
  },
  {
    id: 'pleated-wide-trouser',
    title: 'PLEATED WIDE TROUSER',
    meta: "BOTTOMS · MEN'S · WORN 9×",
    image: garmentTrousersImg,
    alt: 'Wide-leg pleated black tailored trousers',
  },
  {
    id: 'heavyweight-rib-knit',
    title: 'HEAVYWEIGHT RIB KNIT',
    meta: "KNITWEAR · WOMEN'S · WORN 11×",
    image: garmentKnitImg,
    alt: 'Heavyweight dark charcoal ribbed crewneck knit sweater',
  },
  {
    id: 'structured-crossbody',
    title: 'STRUCTURED CROSSBODY',
    meta: 'ACCESSORIES · UNISEX · WORN 18×',
    image: garmentBagImg,
    alt: 'Structured matte black minimalist crossbody bag',
  },
];

export function DailyRotationSection({ pinnedIds, onTogglePin }) {
  return (
    <section id="rotation" className="bg-secondary-bg w-full py-section-lg">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg uppercase text-primary-text">
              THE DAILY ROTATION
            </h2>
            <p className="font-body text-body-md text-secondary-text">
              Four pieces in active rotation this week across men&apos;s, women&apos;s, and unisex silhouettes.
            </p>
          </div>
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-gutter-xs hover:opacity-60 transition-opacity duration-state-change shrink-0 self-start sm:self-auto"
          >
            OPEN WARDROBE
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {ROTATION_GARMENTS.map((garment) => {
            const isPinned = pinnedIds.has(garment.id);
            return (
              <article key={garment.id} className="flex flex-col gap-gutter-sm bg-transparent rounded-none">
                <div className="relative bg-primary-bg aspect-square w-full overflow-hidden group">
                  <img
                    src={garment.image}
                    alt={garment.alt}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover mix-blend-multiply transition-transform duration-surface-enter group-hover:scale-105"
                  />
                  <button
                    type="button"
                    aria-label={`Pin ${garment.title} to rotation`}
                    aria-pressed={isPinned}
                    onClick={() => onTogglePin(garment.id)}
                    className="absolute top-gutter-sm right-gutter-sm w-8 h-8 flex items-center justify-center text-primary-text hover:opacity-60 transition-opacity duration-state-change"
                  >
                    <Icon name="bookmark" filled={isPinned} className="text-body-lg" />
                  </button>
                </div>
                <header className="flex flex-col gap-gutter-xs pt-gutter-xs">
                  <h3 className="font-label text-label-md uppercase text-primary-text">
                    {garment.title}
                  </h3>
                  <p className="font-label text-label-sm uppercase text-secondary-text">
                    {garment.meta}
                  </p>
                </header>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
