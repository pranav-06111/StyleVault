import campaignModelImg from '../../assets/editorial/campaign_model.jpg';
import { useNavigate } from 'react-router-dom';

export function EditorialCampaignSection() {
  const navigate = useNavigate();

  return (
    <section id="outfit-studio" className="bg-primary-bg w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <div className="lg:col-span-5 py-section-lg flex flex-col items-start gap-gutter-lg z-10">
          <h2 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text text-balance">
            MAKE MORE OF WHAT YOU OWN.
          </h2>
          <p className="font-body text-body-lg leading-relaxed text-primary-text text-pretty max-w-lg">
            Organize your wardrobe. Discover new combinations. Define your personal style.
          </p>
          <button
            type="button"
            onClick={() => navigate('/studio')}
            className="inline-flex items-center justify-center bg-dark-surface text-white px-gutter-xl py-gutter-md rounded-none uppercase font-label text-label-md tracking-widest transition-opacity duration-state-change ease-state-change hover:opacity-85 mt-gutter-sm"
          >
            BUILD AN OUTFIT
          </button>
        </div>

        <div className="lg:col-span-7 flex justify-end items-end self-stretch mix-blend-multiply">
          <img
            src={campaignModelImg}
            alt="Monochrome editorial portrait of model in tailored overcoat and knitwear"
            loading="lazy"
            decoding="async"
            className="w-full h-full max-h-[480px] object-cover object-right brightness-110 contrast-115"
          />
        </div>
      </div>
    </section>
  );
}
