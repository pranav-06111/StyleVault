import featureLookbookImg from '../../assets/editorial/showcase_lookbook.jpg';
import featureStudioImg from '../../assets/editorial/showcase_studio.jpg';
import featureWardrobeImg from '../../assets/editorial/showcase_wardrobe.jpg';
import { Link } from 'react-router-dom';

const FEATURE_BLOCKS = [
  {
    to: '/wardrobe',
    title: 'YOUR WARDROBE',
    cta: 'EXPLORE',
    image: featureWardrobeImg,
    alt: 'Monochrome portrait of model in structured dark outerwear',
  },
  {
    to: '/studio',
    title: 'OUTFIT STUDIO',
    cta: 'CREATE',
    image: featureStudioImg,
    alt: 'Monochrome editorial photograph of model in heavyweight ribbed knitwear',
  },
  {
    to: '/lookbook',
    title: 'PERSONAL LOOKBOOK',
    cta: 'VIEW',
    image: featureLookbookImg,
    alt: 'Monochrome editorial shot of wide-leg tailored trousers in motion',
  },
];

export function FeatureShowcaseStrip() {
  return (
    <section id="wardrobe" className="bg-dark-surface text-white w-full py-section-sm">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
        {FEATURE_BLOCKS.map((block) => (
          <Link
            key={block.title}
            to={block.to}
            className="grid grid-cols-2 items-center gap-gutter-lg bg-dark-surface text-white rounded-none group"
          >
            <div className="aspect-square w-full bg-border-dark overflow-hidden">
              <img
                src={block.image}
                alt={block.alt}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-105"
              />
            </div>
            <div className="flex flex-col items-start gap-gutter-sm">
              <h2 className="font-title text-title-md uppercase text-white">{block.title}</h2>
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase text-white border-b border-white pb-gutter-xs group-hover:opacity-70 transition-opacity duration-state-change">
                {block.cta}{' '}
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
