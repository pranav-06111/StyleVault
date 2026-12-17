import { Icon } from '../../components/ui/Icon.jsx';

const CAPABILITIES = [
  { icon: 'checkroom', label: 'Digital Wardrobe' },
  { icon: 'grid_view', label: 'Outfit Composition' },
  { icon: 'auto_stories', label: 'Personal Lookbook' },
  { icon: 'lock', label: 'Private Collections' },
];

export function CapabilitiesStrip() {
  return (
    <section className="bg-secondary-bg border-y border-border-subtle w-full">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
        {CAPABILITIES.map((cap) => (
          <div
            key={cap.label}
            className="flex items-center justify-center gap-gutter-md py-gutter-lg px-gutter-md"
          >
            <Icon name={cap.icon} className="text-headline-md text-primary-text" />
            <span className="font-label text-label-sm uppercase tracking-widest text-primary-text">
              {cap.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
