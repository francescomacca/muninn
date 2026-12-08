// Country identity and geography.
//
// REST Countries retired its keyless v1–v4 endpoints: every call to v3.1 now returns
// { success: false, errors: [{ code: "countries.version_deprecated" }] }, and v5 needs a
// personal API key with a 1,000 requests/month free quota. Muninn therefore takes country
// identity (name, ISO2/ISO3, capital, region) from the World Bank country API and
// population/surface area from World Bank indicators, each with its own year.
// Official languages, currencies and neighbours come from Wikidata (wikidata.ts),
// sub-regions from the UN M49 standard (src/data/un-m49.ts).

export { fetchEconomies, type Economy } from "./worldbank";

/** Flag emoji built from the ISO 3166-1 alpha-2 code (Unicode regional indicators). */
export function flagEmoji(iso2: string | null | undefined): string {
  if (!iso2 || !/^[A-Za-z]{2}$/.test(iso2)) return "";
  const base = 0x1f1e6;
  const up = iso2.toUpperCase();
  return String.fromCodePoint(base + up.charCodeAt(0) - 65, base + up.charCodeAt(1) - 65);
}

/** Case- and accent-insensitive match on name or ISO3. */
export function matchesCountry(
  query: string,
  c: { name: string; iso3: string; capital?: string | null },
): boolean {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return true;
  return (
    norm(c.name).includes(q) ||
    c.iso3.toLowerCase() === q ||
    (c.capital ? norm(c.capital).includes(q) : false)
  );
}
