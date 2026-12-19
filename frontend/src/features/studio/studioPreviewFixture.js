import garmentDressImg from '../../assets/dashboard/garment_dress.jpg';
import garmentShirtImg from '../../assets/dashboard/garment_shirt.jpg';
import garmentBagImg from '../../assets/editorial/garment_bag.jpg';
import garmentKnitImg from '../../assets/editorial/garment_knit.jpg';
import garmentTrenchImg from '../../assets/editorial/garment_trench.jpg';
import garmentTrouserImg from '../../assets/editorial/garment_trouser.jpg';
import garmentJacketImg from '../../assets/wardrobe/garment_jacket.jpg';
import garmentSkirtImg from '../../assets/wardrobe/garment_skirt.jpg';
import garmentSneakersImg from '../../assets/wardrobe/garment_sneakers.jpg';

export const STUDIO_PREVIEW_WARDROBE = [
  { id: 'sv-trench', name: 'WOOL TRENCH 01', category: 'outerwear', gender: 'unisex', imageUrl: garmentTrenchImg },
  { id: 'sv-shirt', name: 'POPLIN ARCHITECTURAL SHIRT', category: 'tops', gender: 'unisex', imageUrl: garmentShirtImg },
  { id: 'sv-trouser', name: 'PLEATED WIDE TROUSER', category: 'bottoms', gender: 'mens', imageUrl: garmentTrouserImg },
  { id: 'sv-knit', name: 'HEAVYWEIGHT RIB KNIT', category: 'tops', gender: 'womens', imageUrl: garmentKnitImg },
  { id: 'sv-jacket', name: 'CROPPED UTILITY JACKET', category: 'outerwear', gender: 'mens', imageUrl: garmentJacketImg },
  { id: 'sv-dress', name: 'BIAS-CUT COLUMN DRESS', category: 'dresses', gender: 'womens', imageUrl: garmentDressImg },
  { id: 'sv-skirt', name: 'PLEATED MIDI SKIRT', category: 'bottoms', gender: 'womens', imageUrl: garmentSkirtImg },
  { id: 'sv-sneakers', name: 'LOW-TOP LEATHER SNEAKER', category: 'footwear', gender: 'unisex', imageUrl: garmentSneakersImg },
  { id: 'sv-bag', name: 'STRUCTURED CROSSBODY', category: 'accessories', gender: 'unisex', imageUrl: garmentBagImg },
];

export const STUDIO_PREVIEW_OUTFIT = {
  metadata: {
    name: 'CITY UNIFORM 04',
    occasion: 'everyday',
    season: 'all_season',
    gender: 'unisex',
    notes: 'Layered monochrome proportions anchored by tailored wool and crisp poplin.',
    isFavourite: false,
  },
  items: [
    {
      clothingItemId: 'sv-trench',
      name: 'WOOL TRENCH 01',
      category: 'outerwear',
      imageUrl: garmentTrenchImg,
      posX: 6,
      posY: 8,
      widthPct: 38,
      zIndex: 2,
    },
    {
      clothingItemId: 'sv-shirt',
      name: 'POPLIN ARCHITECTURAL SHIRT',
      category: 'tops',
      imageUrl: garmentShirtImg,
      posX: 52,
      posY: 6,
      widthPct: 32,
      zIndex: 1,
    },
    {
      clothingItemId: 'sv-trouser',
      name: 'PLEATED WIDE TROUSER',
      category: 'bottoms',
      imageUrl: garmentTrouserImg,
      posX: 34,
      posY: 36,
      widthPct: 35,
      zIndex: 3,
    },
    {
      clothingItemId: 'sv-bag',
      name: 'STRUCTURED CROSSBODY',
      category: 'accessories',
      imageUrl: garmentBagImg,
      posX: 66,
      posY: 42,
      widthPct: 26,
      zIndex: 4,
    },
    {
      clothingItemId: 'sv-sneakers',
      name: 'LOW-TOP LEATHER SNEAKER',
      category: 'footwear',
      imageUrl: garmentSneakersImg,
      posX: 10,
      posY: 66,
      widthPct: 28,
      zIndex: 5,
    },
  ],
};
