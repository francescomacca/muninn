// Wikidata client: official languages, currencies and neighbouring countries.
// Public SPARQL endpoint, no key, CORS enabled. Every dataset is fetched for all
// countries in one request and cached by TanStack Query (see queries.ts), so the app
// sends at most four SPARQL requests per day per visitor.
//
// Properties (validated against their Wikidata definitions):
//   P298 ISO 3166-1 alpha-3 code: the only key used to find a country's entity.
//   P37  official language: "language designated as official by this item".
//   P38  currency: "currency used by item".
//   P47  shares border with: "either by land or water". The border type comes from
//        the border's own item (qualifier P805), typed "land boundary" (Q15104814)
//        or "maritime boundary" (Q3089219); otherwise it is reported as unspecified.
// Not used: P81 is "connecting line" (railways), not a region. Wikidata's links from
// countries to UN sub-regions are sparse and partly wrong (e.g. Egypt → West Asia), so
// sub-regions come from the UN M49 standard instead (src/data/un-m49.ts).
//
// Rules: only best-rank statements without an end time (pq:P582) are kept; abolished
// currencies (P576/P582 on the currency) and dissolved neighbours (P576) are dropped.
// Nothing is matched by name; an ISO3 code held by two entities is reported as
// ambiguous and shown as n/a.

import { ApiError } from "./worldbank";

const ENDPOINT = "https://query.wikidata.org/sparql";
const REQUEST_TIMEOUT_MS = 45_000;
export const WIKIDATA = "Wikidata" as const;

export const entityUrl = (qid: string) => `https://www.wikidata.org/wiki/${qid}`;
export const propertyUrl = (pid: string) => `https://www.wikidata.org/wiki/Property:${pid}`;

/**
 * Codes that differ between Wikidata (P298) and Muninn, which uses World Bank codes.
 * Kosovo (Q1246) has no ISO 3166-1 code: Wikidata stores the user-assigned "XKS",
 * the World Bank uses "XKX".
 */
const WIKIDATA_TO_MUNINN_ISO3: Record<string, string> = { XKS: "XKX" };
const toMuninnIso3 = (code: string) => WIKIDATA_TO_MUNINN_ISO3[code] ?? code;

const LAND_BOUNDARY = "Q15104814";
const MARITIME_BOUNDARY = "Q3089219";

type Binding = Record<string, { type: string; value: string; "xml:lang"?: string } | undefined>;

async function sparql(query: string): Promise<Binding[]> {
  const url = `${ENDPOINT}?${new URLSearchParams({ query, format: "json" }).toString()}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/sparql-results+json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new ApiError(WIKIDATA, timedOut ? "Request timed out" : "Network error", {
      temporary: true,
    });
  }
  if (!res.ok) {
    throw new ApiError(WIKIDATA, `HTTP ${res.status}`, {
      temporary: res.status >= 500 || res.status === 429 || res.status === 408,
      status: res.status,
    });
  }
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new ApiError(WIKIDATA, "Malformed response", { temporary: true, status: res.status });
  }
  const bindings = (json as { results?: { bindings?: unknown } })?.results?.bindings;
  if (!Array.isArray(bindings)) {
    throw new ApiError(WIKIDATA, "Unexpected response shape", { temporary: false });
  }
  return bindings as Binding[];
}

const val = (b: Binding, k: string) => b[k]?.value ?? null;
const qidOf = (uri: string | null) => (uri ? (uri.match(/\/(Q\d+)$/)?.[1] ?? null) : null);

export type WdItem = { qid: string; label: string; url: string };

function item(b: Binding, key: string, labelKey = `${key}Label`): WdItem | null {
  const qid = qidOf(val(b, key));
  if (!qid) return null;
  // The label service falls back to the QID when there is no English label.
  return { qid, label: val(b, labelKey) || qid, url: entityUrl(qid) };
}

const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label);

// ---------------------------------------------------------------------------
// ISO3 → entity

export type EntityMapping =
  | ({ status: "mapped" } & WdItem)
  | { status: "ambiguous"; candidates: WdItem[] };

export async function fetchWikidataEntities(): Promise<Map<string, EntityMapping>> {
  const rows = await sparql(`
    SELECT ?c ?cLabel ?iso WHERE {
      ?c wdt:P298 ?iso .
      FILTER NOT EXISTS { ?c wdt:P576 [] }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }`);
  const groups = new Map<string, Map<string, WdItem>>();
  for (const r of rows) {
    const code = val(r, "iso");
    const it = item(r, "c");
    if (!code || !/^[A-Z]{3}$/.test(code) || !it) continue;
    const iso3 = toMuninnIso3(code);
    const g = groups.get(iso3) ?? new Map<string, WdItem>();
    g.set(it.qid, it);
    groups.set(iso3, g);
  }
  const out = new Map<string, EntityMapping>();
  for (const [iso3, g] of groups) {
    const items = [...g.values()];
    out.set(
      iso3,
      items.length === 1
        ? { status: "mapped", ...items[0] }
        : { status: "ambiguous", candidates: items.sort(byLabel) },
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// P37 official languages

export type WdLanguage = WdItem & {
  iso639_1: string | null;
  iso639_3: string | null;
  /** Jurisdictions the statement is limited to (qualifiers P518 / P1001), if any. */
  appliesTo: WdItem[];
};

/** Keyed by country QID. Countries with no statement are absent. */
export async function fetchWikidataLanguages(): Promise<Map<string, WdLanguage[]>> {
  const rows = await sparql(`
    SELECT ?c ?lang ?langLabel ?iso1 ?iso3 ?scope ?scopeLabel WHERE {
      ?c wdt:P298 [] ; p:P37 ?st .
      ?st ps:P37 ?lang ; a wikibase:BestRank .
      FILTER NOT EXISTS { ?st pq:P582 [] }
      OPTIONAL { ?lang wdt:P218 ?iso1 }
      OPTIONAL { ?lang wdt:P220 ?iso3 }
      OPTIONAL { ?st pq:P518|pq:P1001 ?scope }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }`);
  const out = new Map<string, Map<string, WdLanguage>>();
  for (const r of rows) {
    const country = qidOf(val(r, "c"));
    const lang = item(r, "lang");
    if (!country || !lang) continue;
    const m = out.get(country) ?? new Map<string, WdLanguage>();
    const cur = m.get(lang.qid) ?? {
      ...lang,
      iso639_1: val(r, "iso1"),
      iso639_3: val(r, "iso3"),
      appliesTo: [],
    };
    const scope = item(r, "scope");
    if (scope && !cur.appliesTo.some((s) => s.qid === scope.qid)) cur.appliesTo.push(scope);
    m.set(lang.qid, cur);
    out.set(country, m);
  }
  return new Map([...out].map(([k, m]) => [k, [...m.values()].sort(byLabel)]));
}

// ---------------------------------------------------------------------------
// P38 currencies

export type WdCurrency = WdItem & { iso4217: string | null };

/** Keyed by country QID. Countries with no statement are absent. */
export async function fetchWikidataCurrencies(): Promise<Map<string, WdCurrency[]>> {
  const rows = await sparql(`
    SELECT ?c ?cur ?curLabel ?code WHERE {
      ?c wdt:P298 [] ; p:P38 ?st .
      ?st ps:P38 ?cur ; a wikibase:BestRank .
      FILTER NOT EXISTS { ?st pq:P582 [] }
      FILTER NOT EXISTS { ?cur wdt:P582 [] }
      FILTER NOT EXISTS { ?cur wdt:P576 [] }
      OPTIONAL { ?cur wdt:P498 ?code }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }`);
  const out = new Map<string, Map<string, WdCurrency>>();
  for (const r of rows) {
    const country = qidOf(val(r, "c"));
    const cur = item(r, "cur");
    if (!country || !cur) continue;
    const m = out.get(country) ?? new Map<string, WdCurrency>();
    if (!m.has(cur.qid)) m.set(cur.qid, { ...cur, iso4217: val(r, "code") });
    out.set(country, m);
  }
  return new Map([...out].map(([k, m]) => [k, [...m.values()].sort(byLabel)]));
}

// ---------------------------------------------------------------------------
// P47 shares border with (countries only)

export type BorderType = "land" | "maritime" | "unspecified";
export type WdNeighbour = WdItem & { iso3: string; borderType: BorderType };

/** Keyed by country QID. Countries with no statement are absent. */
export async function fetchWikidataBorders(): Promise<Map<string, WdNeighbour[]>> {
  const rows = await sparql(`
    SELECT ?c ?n ?nLabel ?niso
           (GROUP_CONCAT(DISTINCT STR(?t); separator=" ") AS ?types) WHERE {
      ?c wdt:P298 [] ; p:P47 ?st .
      ?st ps:P47 ?n ; a wikibase:BestRank .
      FILTER NOT EXISTS { ?st pq:P582 [] }
      ?n wdt:P298 ?niso .
      FILTER NOT EXISTS { ?n wdt:P576 [] }
      OPTIONAL { ?st pq:P805 ?b . ?b wdt:P31 ?t . }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    } GROUP BY ?c ?n ?nLabel ?niso`);
  const out = new Map<string, Map<string, WdNeighbour>>();
  for (const r of rows) {
    const country = qidOf(val(r, "c"));
    const n = item(r, "n");
    const code = val(r, "niso");
    if (!country || !n || !code || !/^[A-Z]{3}$/.test(code)) continue;
    const types = new Set((val(r, "types") ?? "").split(" ").map(qidOf));
    const borderType: BorderType = types.has(LAND_BOUNDARY)
      ? "land"
      : types.has(MARITIME_BOUNDARY)
        ? "maritime"
        : "unspecified";
    const m = out.get(country) ?? new Map<string, WdNeighbour>();
    const prev = m.get(n.qid);
    // The same neighbour can appear in several statements: land wins over maritime.
    if (!prev || (prev.borderType !== "land" && borderType !== "unspecified")) {
      m.set(n.qid, { ...n, iso3: toMuninnIso3(code), borderType });
    }
    out.set(country, m);
  }
  return new Map([...out].map(([k, m]) => [k, [...m.values()].sort(byLabel)]));
}
