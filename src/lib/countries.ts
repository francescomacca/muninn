// REST Countries v3.1 — public, no key.
export type CountryInfo = {
  iso2: string;
  iso3: string;
  nameCommon: string;
  nameOfficial: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  area: number;
  languages: string[];
  currencies: string[];
  borders: string[];
  flagEmoji: string;
  flagPng: string;
  latlng: [number, number];
  governmentNote?: string;
};

const CAPITAL_OVERRIDES: Record<string, string> = {
  ISR: "Tel Aviv",
  PSE: "Jerusalem",
};

export async function fetchCountry(iso3: string): Promise<CountryInfo | null> {
  const url = `https://restcountries.com/v3.1/alpha/${iso3}?fields=cca2,cca3,name,translations,capital,region,subregion,population,area,languages,currencies,borders,flag,flags,latlng`;
  let lastErr: unknown = null;
  // Retry on transient network errors (restcountries.com is flaky)
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status >= 500) {
          lastErr = new Error(`HTTP ${res.status}`);
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
          continue;
        }
        return null;
      }
      const d = await res.json();
      if (!d || !d.cca3) return null;
      const nameCommon = d.name?.common ?? d.cca3;
      const nameOfficial = d.name?.official ?? nameCommon;
      const rawCapital = Array.isArray(d.capital) ? (d.capital[0] ?? "—") : "—";
      return {
        iso2: d.cca2,
        iso3: d.cca3,
        nameCommon,
        nameOfficial,
        capital: CAPITAL_OVERRIDES[d.cca3] ?? rawCapital,
        region: d.region ?? "—",
        subregion: d.subregion ?? "—",
        population: d.population ?? 0,
        area: d.area ?? 0,
        languages: d.languages ? Object.values(d.languages) : [],
        currencies: d.currencies
          ? Object.values(d.currencies).map((c) => (c as { name: string }).name)
          : [],
        borders: d.borders ?? [],
        flagEmoji: d.flag ?? "",
        flagPng: d.flags?.png ?? d.flags?.svg ?? "",
        latlng: d.latlng ?? [0, 0],
      };
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
  console.warn(`[fetchCountry] failed for ${iso3}:`, lastErr);
  return null;
}
