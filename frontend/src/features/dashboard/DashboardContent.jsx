import { DashboardWelcomeHeader } from './DashboardWelcomeHeader.jsx';
import { FavouriteClothingSection } from './FavouriteClothingSection.jsx';
import { FeaturedOutfitSection } from './FeaturedOutfitSection.jsx';
import { RecentClothingSection } from './RecentClothingSection.jsx';
import { RecentOutfitsSection } from './RecentOutfitsSection.jsx';

export function DashboardContent({
  user,
  dashboard,
  onToggleFavourite,
  isTogglingFavourite = false,
}) {
  const stats = dashboard?.stats ?? {
    totalClothingItems: 0,
    totalOutfits: 0,
    totalFavourites: 0,
    byCategory: {},
  };
  const recentClothing = dashboard?.recentClothing ?? [];
  const favouriteClothing = dashboard?.favouriteClothing ?? [];
  const recentOutfits = dashboard?.recentOutfits ?? [];
  const featuredOutfit = recentOutfits[0] ?? null;

  return (
    <div className="flex flex-col">
      <DashboardWelcomeHeader user={user} stats={stats} />
      <FeaturedOutfitSection outfit={featuredOutfit} />
      <RecentClothingSection items={recentClothing} totalCount={stats.totalClothingItems} />
      <FavouriteClothingSection
        items={favouriteClothing}
        onToggleFavourite={onToggleFavourite}
        isTogglingFavourite={isTogglingFavourite}
      />
      <RecentOutfitsSection outfits={recentOutfits} totalOutfits={stats.totalOutfits} />
    </div>
  );
}
