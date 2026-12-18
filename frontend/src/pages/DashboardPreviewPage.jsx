import { useState } from 'react';
import { DashboardContent } from '../features/dashboard/DashboardContent.jsx';
import {
  DASHBOARD_PREVIEW_DATA,
  DASHBOARD_PREVIEW_USER,
} from '../features/dashboard/dashboardPreviewFixture.js';

export function DashboardPreviewPage() {
  const [previewData, setPreviewData] = useState(DASHBOARD_PREVIEW_DATA);

  function handleToggleFavourite(item) {
    setPreviewData((prev) => ({
      ...prev,
      favouriteClothing: prev.favouriteClothing.map((entry) =>
        entry.id === item.id ? { ...entry, isFavourite: !entry.isFavourite } : entry
      ),
    }));
  }

  return (
    <div>
      <div className="bg-secondary-bg border-b border-border-subtle px-gutter-md lg:px-page-margin py-gutter-xs text-center">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text">
          DEVELOPMENT VISUAL PREVIEW · LOCAL STITCH ASSETS ONLY
        </p>
      </div>
      <DashboardContent
        user={DASHBOARD_PREVIEW_USER}
        dashboard={previewData}
        onToggleFavourite={handleToggleFavourite}
      />
    </div>
  );
}
