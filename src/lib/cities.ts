// Bundled offline city dataset (§6): ~24k cities with pop ≥ 15k, from GeoNames
// via the all-the-cities package (CC BY 4.0 data). Format per row:
// [name, countryName, lat, lng, population] — sorted by population desc.
export type CityRow = [string, string, number, number, number];

// eslint-disable-next-line @typescript-eslint/no-require-imports
const CITIES = require('../../assets/cities.json') as CityRow[];

export function searchCities(query: string, limit = 20): CityRow[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts: CityRow[] = [];
  const contains: CityRow[] = [];
  for (const row of CITIES) {
    const name = row[0].toLowerCase();
    if (name.startsWith(q)) starts.push(row);
    else if (name.includes(q)) contains.push(row);
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}

// Spec §6 rule 3: snap coordinates to a ~5 km grid before storing.
// 0.05° ≈ 5.5 km of latitude; close enough at the equator and coarser at the poles.
export const snapCoord = (v: number) => Math.round(v / 0.05) * 0.05;

// Spec §5.2 rurality, inferred from settlement size.
export function locTypeForPopulation(pop: number): 'metro' | 'regional' | 'rural' {
  if (pop >= 150000) return 'metro';
  if (pop >= 30000) return 'regional';
  return 'rural';
}
