import garmentDressImg from '../../assets/dashboard/garment_dress.jpg';
import garmentSareeImg from '../../assets/dashboard/garment_saree.jpg';
import garmentShirtImg from '../../assets/dashboard/garment_shirt.jpg';
import garmentBagImg from '../../assets/editorial/garment_bag.jpg';
import garmentKnitImg from '../../assets/editorial/garment_knit.jpg';
import garmentTrenchImg from '../../assets/editorial/garment_trench.jpg';
import garmentTrouserImg from '../../assets/editorial/garment_trouser.jpg';
import garmentJacketImg from '../../assets/wardrobe/garment_jacket.jpg';
import garmentSkirtImg from '../../assets/wardrobe/garment_skirt.jpg';
import garmentSneakersImg from '../../assets/wardrobe/garment_sneakers.jpg';

export const LOOKBOOK_PREVIEW_OUTFITS = [
  {
    id: 'look-01',
    name: 'ARCHITECTURAL MONOCHROME',
    occasion: 'formal',
    season: 'autumn_winter',
    gender: 'unisex',
    createdLabel: 'DEC 14, 2026',
    isFavourite: true,
    notes:
      'Full-length double-faced wool trench layered over crisp poplin and wide pleated tailoring. Anchored with structured leather for gallery openings and evening briefings.',
    items: [
      { clothingItemId: 'p1', name: 'WOOL TRENCH 01', category: 'outerwear', color: 'charcoal', imageUrl: garmentTrenchImg, posX: 6, posY: 8, widthPct: 40, zIndex: 2 },
      { clothingItemId: 'p2', name: 'POPLIN ARCHITECTURAL SHIRT', category: 'tops', color: 'white', imageUrl: garmentShirtImg, posX: 52, posY: 6, widthPct: 34, zIndex: 1 },
      { clothingItemId: 'p3', name: 'PLEATED WIDE TROUSER', category: 'bottoms', color: 'black', imageUrl: garmentTrouserImg, posX: 30, posY: 38, widthPct: 36, zIndex: 3 },
      { clothingItemId: 'p4', name: 'STRUCTURED LEATHER TOTE', category: 'accessories', color: 'black', imageUrl: garmentBagImg, posX: 64, posY: 46, widthPct: 28, zIndex: 4 },
    ],
  },
  {
    id: 'look-02',
    name: 'GALLERY EVENING',
    occasion: 'occasionwear',
    season: 'all_season',
    gender: 'womens',
    createdLabel: 'DEC 12, 2026',
    isFavourite: true,
    notes:
      'Fluid bias-cut midi silhouette balanced by sharp outerwear shoulders. Keep accessories minimal and strictly matte black.',
    items: [
      { clothingItemId: 'p5', name: 'SCULPTED BIAS MIDI DRESS', category: 'dresses', color: 'black', imageUrl: garmentDressImg, posX: 8, posY: 10, widthPct: 44, zIndex: 2 },
      { clothingItemId: 'p6', name: 'WOOL TRENCH 01', category: 'outerwear', color: 'charcoal', imageUrl: garmentTrenchImg, posX: 52, posY: 8, widthPct: 36, zIndex: 1 },
      { clothingItemId: 'p7', name: 'STRUCTURED LEATHER TOTE', category: 'accessories', color: 'black', imageUrl: garmentBagImg, posX: 56, posY: 48, widthPct: 30, zIndex: 3 },
    ],
  },
  {
    id: 'look-03',
    name: 'DOWNTOWN UTILITY',
    occasion: 'streetwear',
    season: 'autumn_winter',
    gender: 'unisex',
    createdLabel: 'DEC 09, 2026',
    isFavourite: false,
    notes:
      'Cropped technical shell over heavyweight merino knitwear. Wide-leg drape breaks cleanly over low-profile monochrome court sneakers.',
    items: [
      { clothingItemId: 'p8', name: 'CROPPED TECHNICAL JACKET', category: 'outerwear', color: 'black', imageUrl: garmentJacketImg, posX: 8, posY: 8, widthPct: 40, zIndex: 2 },
      { clothingItemId: 'p9', name: 'RIBBED MERINO KNIT', category: 'tops', color: 'stone', imageUrl: garmentKnitImg, posX: 52, posY: 10, widthPct: 34, zIndex: 1 },
      { clothingItemId: 'p10', name: 'PLEATED WIDE TROUSER', category: 'bottoms', color: 'black', imageUrl: garmentTrouserImg, posX: 28, posY: 40, widthPct: 36, zIndex: 3 },
      { clothingItemId: 'p11', name: 'MINIMALIST LEATHER SNEAKERS', category: 'footwear', color: 'white', imageUrl: garmentSneakersImg, posX: 60, posY: 56, widthPct: 30, zIndex: 4 },
    ],
  },
  {
    id: 'look-04',
    name: 'DRAPED HERITAGE',
    occasion: 'ethnic_wear',
    season: 'all_season',
    gender: 'womens',
    createdLabel: 'DEC 06, 2026',
    isFavourite: true,
    notes:
      'Handloom monochrome weave styled with a crisp concealed-placket poplin shirt in place of a traditional blouse for architectural contrast.',
    items: [
      { clothingItemId: 'p12', name: 'HANDLOOM MONOCHROME SAREE', category: 'ethnic_wear', color: 'ivory', imageUrl: garmentSareeImg, posX: 10, posY: 8, widthPct: 44, zIndex: 2 },
      { clothingItemId: 'p13', name: 'POPLIN ARCHITECTURAL SHIRT', category: 'tops', color: 'white', imageUrl: garmentShirtImg, posX: 54, posY: 12, widthPct: 34, zIndex: 1 },
      { clothingItemId: 'p14', name: 'STRUCTURED LEATHER TOTE', category: 'accessories', color: 'black', imageUrl: garmentBagImg, posX: 56, posY: 50, widthPct: 28, zIndex: 3 },
    ],
  },
  {
    id: 'look-05',
    name: 'SUNDAY UNIFORM',
    occasion: 'casual',
    season: 'spring_summer',
    gender: 'mens',
    createdLabel: 'DEC 03, 2026',
    isFavourite: false,
    notes:
      'Relaxed everyday rotation pairing breathable cotton poplin with soft-drape tailoring and tonal leather sneakers.',
    items: [
      { clothingItemId: 'p15', name: 'POPLIN ARCHITECTURAL SHIRT', category: 'tops', color: 'white', imageUrl: garmentShirtImg, posX: 10, posY: 8, widthPct: 42, zIndex: 2 },
      { clothingItemId: 'p16', name: 'PLEATED WIDE TROUSER', category: 'bottoms', color: 'black', imageUrl: garmentTrouserImg, posX: 48, posY: 20, widthPct: 38, zIndex: 1 },
      { clothingItemId: 'p17', name: 'MINIMALIST LEATHER SNEAKERS', category: 'footwear', color: 'white', imageUrl: garmentSneakersImg, posX: 18, posY: 56, widthPct: 32, zIndex: 3 },
    ],
  },
  {
    id: 'look-06',
    name: 'TAILORED PROPORTION',
    occasion: 'casual',
    season: 'all_season',
    gender: 'womens',
    createdLabel: 'NOV 28, 2026',
    isFavourite: false,
    notes:
      'Asymmetric wool-blend pleating contrasted with cropped outerwear and fine-gauge knitwear for studio days.',
    items: [
      { clothingItemId: 'p18', name: 'ASYMMETRIC PLEATED SKIRT', category: 'bottoms', color: 'black', imageUrl: garmentSkirtImg, posX: 10, posY: 16, widthPct: 38, zIndex: 2 },
      { clothingItemId: 'p19', name: 'RIBBED MERINO KNIT', category: 'tops', color: 'stone', imageUrl: garmentKnitImg, posX: 50, posY: 8, widthPct: 36, zIndex: 1 },
      { clothingItemId: 'p20', name: 'CROPPED TECHNICAL JACKET', category: 'outerwear', color: 'black', imageUrl: garmentJacketImg, posX: 34, posY: 36, widthPct: 34, zIndex: 3 },
      { clothingItemId: 'p21', name: 'MINIMALIST LEATHER SNEAKERS', category: 'footwear', color: 'white', imageUrl: garmentSneakersImg, posX: 60, posY: 58, widthPct: 28, zIndex: 4 },
    ],
  },
];
