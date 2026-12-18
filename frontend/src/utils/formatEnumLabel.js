export function formatEnumLabel(value) {
  if (!value) return '';
  const map = {
    all_season: 'ALL-SEASON',
    autumn_winter: 'AUTUMN / WINTER',
    spring_summer: 'SPRING / SUMMER',
    womens: "WOMEN'S",
    mens: "MEN'S",
    unisex: 'UNISEX',
    ethnic_wear: 'ETHNIC WEAR',
    occasionwear: 'OCCASIONWEAR',
  };
  if (map[value]) return map[value];
  return String(value).replace(/_/g, ' ').toUpperCase();
}
