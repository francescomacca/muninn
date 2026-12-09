// World Bank API v2 client. Public, no key, CORS enabled.
//
// Response shape (verified against the live API):
//   [ { page, pages, per_page, total, lastupdated, ... },
//     [ { indicator: { id, value }, country: { id: <ISO2>, value: <name> },
//         countryiso3code: <ISO3>, date: "2025", value: number | null, ... } ] ]
// Errors come back with HTTP 200 as [ { message: [ { id, key, value } ] } ].
//
// `source=2` (World Development Indicators) is required: without it the API ignores
// `mrnev=1` on multi-country requests and returns several years per country.
// `mrnev=1` returns, for each country and indicator, the most recent non-empty value,
// so each indicator keeps its own observation year. Indicators with no observation
// at all are simply absent from the response.

import {
  INDICATORS,
  PROFILE_INDICATORS,
  SOURCE_NAME,
  emptyObservation,
  indicatorSourceUrl,
  type IndicatorKey,
  type Observation,
} from "./indicators";

const WB_BASE = "https://api.worldbank.org/v2";
const REQUEST_TIMEOUT_MS = 45_000;

/** A failed request. `temporary` errors (network, timeout, 5xx, 429) are worth retrying. */
export class ApiError extends Error {
  readonly temporary: boolean;
  readonly status: number | null;
  readonly api: string;
  constructor(api: string, message: string, opts: { temporary: boolean; status?: number | null }) {
    super(message);
    this.name = "ApiError";
    this.api = api;
    this.temporary = opts.temporary;
    this.status = opts.status ?? null;
  }
}

/** World Bank error id 120 ("Invalid value"): the country code is not a World Bank economy. */
class NotCoveredError extends Error {}

type WbMeta = { page: number; pages: number; per_page: number | string; total: number };

type WbRow = {
  indicator?: { id?: string; value?: string };
  country?: { id?: string; value?: string };
  countryiso3code?: string;
  date?: string;
  value?: number | string | null;
};

async function wbGet<T>(path: string, params: Record<string, string>): Promise<T[]> {
  const all: T[] = [];
  let page = 1;
  let pages = 1;
  do {
    const qs = new URLSearchParams({ format: "json", ...params, page: String(page) });
    const url = `${WB_BASE}/${path}?${qs.toString()}`;
    let res: Response;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      const timedOut = err instanceof DOMException && err.name === "TimeoutError";
      throw new ApiError(SOURCE_NAME, timedOut ? "Request timed out" : "Network error", {
        temporary: true,
      });
    }
    if (!res.ok) {
      throw new ApiError(SOURCE_NAME, `HTTP ${res.status}`, {
        temporary: res.status >= 500 || res.status === 429 || res.status === 408,
        status: res.status,
      });
    }
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      // The API sometimes answers with an HTML/XML error page under load.
      throw new ApiError(SOURCE_NAME, "Malformed response", {
        temporary: true,
        status: res.status,
      });
    }
    if (!Array.isArray(json) || json.length === 0) {
      throw new ApiError(SOURCE_NAME, "Unexpected response shape", { temporary: false });
    }
    const head = json[0] as Partial<WbMeta> & { message?: { id?: string; value?: string }[] };
    if (head?.message) {
      if (head.message.some((m) => m.id === "120")) throw new NotCoveredError();
      throw new ApiError(SOURCE_NAME, head.message[0]?.value ?? "API error", { temporary: false });
    }
    const rows = Array.isArray(json[1]) ? (json[1] as T[]) : [];
    all.push(...rows);
    pages = Number(head?.pages ?? 1) || 1;
    page++;
  } while (page <= pages);
  return all;
}

function toObservation(key: IndicatorKey, row: WbRow): Observation {
  const raw = row.value;
  const num = raw == null || raw === "" ? null : Number(raw);
  const year = row.date ? parseInt(row.date, 10) : NaN;
  const value = num != null && Number.isFinite(num) ? num : null;
  return {
    ...emptyObservation(key, row.country?.id),
    value,
    year: value != null && Number.isFinite(year) ? year : null,
  };
}

const KEY_BY_CODE = new Map<string, IndicatorKey>(
  Object.values(INDICATORS).map((d) => [d.code, d.key]),
);

const ISO3_RE = /^[A-Z]{3}$/;

export type CountryIndicators = {
  iso3: string;
  /** false when the World Bank publishes no data at all for this code (e.g. Taiwan). */
  covered: boolean;
  values: Record<IndicatorKey, Observation>;
};

/**
 * Latest non-empty observation of every profile indicator for one country,
 * in a single request.
 */
export async function fetchCountryIndicators(iso3: string): Promise<CountryIndicators> {
  const code = iso3.toUpperCase();
  const values = {} as Record<IndicatorKey, Observation>;
  for (const k of PROFILE_INDICATORS) values[k] = emptyObservation(k);
  if (!ISO3_RE.test(code)) return { iso3: code, covered: false, values };

  const codes = PROFILE_INDICATORS.map((k) => INDICATORS[k].code).join(";");
  let rows: WbRow[];
  try {
    rows = await wbGet<WbRow>(`country/${code}/indicator/${codes}`, {
      source: "2",
      mrnev: "1",
      per_page: "100",
    });
  } catch (err) {
    if (err instanceof NotCoveredError) return { iso3: code, covered: false, values };
    throw err;
  }
  for (const row of rows) {
    const key = row.indicator?.id ? KEY_BY_CODE.get(row.indicator.id) : undefined;
    if (!key) continue;
    if (row.countryiso3code && row.countryiso3code !== code) continue;
    values[key] = toObservation(key, row);
  }
  // Some codes (e.g. TWN) return an empty result instead of an error.
  return { iso3: code, covered: rows.length > 0, values };
}

export type IndicatorWorld = {
  key: IndicatorKey;
  /** Keyed by ISO3. Only countries with an observation are present. */
  values: Map<string, Observation>;
  /** Range of observation years across countries (they differ per country). */
  minYear: number | null;
  maxYear: number | null;
};

/** Latest non-empty observation of one indicator for every economy, in a single request. */
export async function fetchIndicatorWorld(key: IndicatorKey): Promise<IndicatorWorld> {
  const rows = await wbGet<WbRow>(`country/all/indicator/${INDICATORS[key].code}`, {
    source: "2",
    mrnev: "1",
    per_page: "1000",
  });
  const values = new Map<string, Observation>();
  let minYear: number | null = null;
  let maxYear: number | null = null;
  for (const row of rows) {
    const iso3 = row.countryiso3code;
    if (!iso3 || !ISO3_RE.test(iso3)) continue;
    const obs = toObservation(key, row);
    if (obs.value == null || obs.year == null) continue;
    values.set(iso3, obs);
    if (minYear == null || obs.year < minYear) minYear = obs.year;
    if (maxYear == null || obs.year > maxYear) maxYear = obs.year;
  }
  return { key, values, minYear, maxYear };
}

export type Economy = {
  iso3: string;
  iso2: string;
  name: string;
  capital: string | null;
  /** World Bank region, e.g. "Europe & Central Asia". */
  region: string | null;
  /** World Bank income group, e.g. "High income" (see INCOME_CLASSIFICATION). */
  incomeLevel: string | null;
  /** Coordinates of the capital city, as published by the World Bank. */
  capitalLatLng: [number, number] | null;
};

type WbCountryRow = {
  id?: string;
  iso2Code?: string;
  name?: string;
  region?: { value?: string };
  incomeLevel?: { value?: string };
  capitalCity?: string;
  latitude?: string;
  longitude?: string;
};

/** All World Bank economies (aggregates such as "World" or "Euro area" are excluded). */
export async function fetchEconomies(): Promise<Map<string, Economy>> {
  const rows = await wbGet<WbCountryRow>("country", { per_page: "400" });
  const out = new Map<string, Economy>();
  for (const r of rows) {
    const region = r.region?.value?.trim() ?? "";
    if (!r.id || !ISO3_RE.test(r.id) || region === "Aggregates") continue;
    const lat = r.latitude ? parseFloat(r.latitude) : NaN;
    const lng = r.longitude ? parseFloat(r.longitude) : NaN;
    out.set(r.id, {
      iso3: r.id,
      iso2: r.iso2Code ?? "",
      name: r.name?.trim() || r.id,
      capital: r.capitalCity?.trim() || null,
      region: region || null,
      incomeLevel: r.incomeLevel?.value?.trim() || null,
      capitalLatLng: Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null,
    });
  }
  return out;
}

/**
 * The country API returns the current income classification without its fiscal year.
 * The fiscal year below was read from the World Bank page linked here on 2026-12-09:
 * "For the current 2027 fiscal year ... GNI per capita, calculated using the World Bank
 * Atlas method ... in 2025". The World Bank revises the classification every 1 July:
 * update this constant when it does.
 */
export const INCOME_CLASSIFICATION = {
  fiscalYear: "FY2027",
  gniYear: 2025,
  url: "https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups",
} as const;

/** Link to the World Bank country metadata used for name, capital and region. */
export function countryMetaUrl(iso2?: string | null): string {
  return iso2
    ? `https://data.worldbank.org/country/${iso2.toLowerCase()}`
    : "https://datahelpdesk.worldbank.org/knowledgebase/articles/898590-country-api-queries";
}

export { indicatorSourceUrl };
