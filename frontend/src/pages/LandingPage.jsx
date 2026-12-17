import { useState } from 'react';
import { AnnouncementBar } from '../components/layout/AnnouncementBar.jsx';
import { CapabilitiesStrip } from '../features/landing/CapabilitiesStrip.jsx';
import { DailyRotationSection } from '../features/landing/DailyRotationSection.jsx';
import { EditorialCampaignSection } from '../features/landing/EditorialCampaignSection.jsx';
import { FeatureShowcaseStrip } from '../features/landing/FeatureShowcaseStrip.jsx';
import { LandingFooter } from '../features/landing/LandingFooter.jsx';
import { LandingHeader } from '../features/landing/LandingHeader.jsx';
import { LandingHero } from '../features/landing/LandingHero.jsx';

export function LandingPage() {
  const [pinnedIds, setPinnedIds] = useState(() => new Set());

  function handleTogglePin(id) {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="min-h-[1024px] flex flex-col bg-primary-bg text-primary-text">
      <AnnouncementBar text="YOUR WARDROBE. YOUR RULES." />
      <LandingHeader savedCount={pinnedIds.size} />
      <main className="flex-1">
        <LandingHero />
        <FeatureShowcaseStrip />
        <EditorialCampaignSection />
        <CapabilitiesStrip />
        <DailyRotationSection pinnedIds={pinnedIds} onTogglePin={handleTogglePin} />
      </main>
      <LandingFooter />
    </div>
  );
}
