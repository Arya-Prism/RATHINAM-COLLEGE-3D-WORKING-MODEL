import type { BuildingCategory, CampusBuilding, CampusZone } from '../types/campus';

export interface SearchResult {
  building: CampusBuilding;
  score: number;
  matchedField: string;
}

export function filterAndSearchBuildings(
  buildings: CampusBuilding[],
  query: string,
  category: BuildingCategory = 'all',
  zone: CampusZone | null = null,
): SearchResult[] {
  const normalized = query.trim().toLowerCase();

  let candidates =
    category === 'all' ? buildings : buildings.filter((b) => b.category === category);

  if (zone) {
    candidates = candidates.filter((b) => b.zone === zone);
  }

  if (!normalized) {
    return candidates.map((building) => ({
      building,
      score: 1,
      matchedField: building.categoryLabel,
    }));
  }

  const results: SearchResult[] = [];

  for (const building of candidates) {
    let score = 0;
    let matchedField = '';

    const name = building.name.toLowerCase();
    const shortName = building.shortName.toLowerCase();
    const cat = building.categoryLabel.toLowerCase();
    const desc = building.description.toLowerCase();
    const z = building.zone.toLowerCase();

    if (shortName.startsWith(normalized) || name.startsWith(normalized)) {
      score = 100;
      matchedField = building.name;
    } else if (name.includes(normalized) || shortName.includes(normalized)) {
      score = 80;
      matchedField = building.name;
    } else if (building.departments?.some((d) => d.toLowerCase().includes(normalized))) {
      const dept = building.departments.find((d) => d.toLowerCase().includes(normalized))!;
      score = 65;
      matchedField = dept;
    } else if (building.facilities.some((f) => f.toLowerCase().includes(normalized))) {
      const fac = building.facilities.find((f) => f.toLowerCase().includes(normalized))!;
      score = 55;
      matchedField = fac;
    } else if (cat.includes(normalized) || z === normalized) {
      score = 45;
      matchedField = building.categoryLabel;
    } else if (desc.includes(normalized)) {
      score = 30;
      matchedField = 'Description';
    }

    if (score > 0) {
      results.push({ building, score, matchedField });
    }
  }

  results.sort((a, b) => b.score - a.score || a.building.name.localeCompare(b.building.name));
  return results;
}
