// TanStack Query options for every dataset. Components use these instead of calling
// the API clients directly, so requests are cached, de-duplicated and shared:
// the globe and the table read the same per-indicator datasets, and the profile,
// top bar and compare view read the same per-country dataset.

import { queryOptions } from "@tanstack/react-query";
import type { IndicatorKey } from "./indicators";
import { ApiError, fetchCountryIndicators, fetchEconomies, fetchIndicatorWorld } from "./worldbank";
import {
  fetchWikidataBorders,
  fetchWikidataCurrencies,
  fetchWikidataEntities,
  fetchWikidataLanguages,
} from "./wikidata";

const HOUR = 60 * 60 * 1000;

/** Country identity/geography changes rarely. */
export const GEO_STALE_TIME = 24 * HOUR;
/** World Bank indicators are refreshed a few times a year; 12h keeps sessions cheap. */
export const ECONOMY_STALE_TIME = 12 * HOUR;

/** Retry only temporary failures (network, timeout, 5xx, 429), at most twice. */
export function retryTemporary(failureCount: number, error: unknown): boolean {
  return error instanceof ApiError && error.temporary && failureCount < 2;
}

export const economiesQuery = () =>
  queryOptions({
    queryKey: ["worldbank", "economies"],
    queryFn: fetchEconomies,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_STALE_TIME,
  });

export const countryIndicatorsQuery = (iso3: string) =>
  queryOptions({
    queryKey: ["worldbank", "country-indicators", iso3.toUpperCase()],
    queryFn: () => fetchCountryIndicators(iso3),
    staleTime: ECONOMY_STALE_TIME,
    gcTime: ECONOMY_STALE_TIME,
  });

export const indicatorWorldQuery = (key: IndicatorKey) =>
  queryOptions({
    queryKey: ["worldbank", "indicator-world", key],
    queryFn: () => fetchIndicatorWorld(key),
    staleTime: ECONOMY_STALE_TIME,
    gcTime: ECONOMY_STALE_TIME,
  });

// Wikidata metadata: one SPARQL request per dataset for all countries, cached like the
// rest of the geographical data (24h), so switching countries never refetches.
export const wikidataEntitiesQuery = () =>
  queryOptions({
    queryKey: ["wikidata", "entities"],
    queryFn: fetchWikidataEntities,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_STALE_TIME,
  });

export const wikidataLanguagesQuery = () =>
  queryOptions({
    queryKey: ["wikidata", "languages"],
    queryFn: fetchWikidataLanguages,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_STALE_TIME,
  });

export const wikidataCurrenciesQuery = () =>
  queryOptions({
    queryKey: ["wikidata", "currencies"],
    queryFn: fetchWikidataCurrencies,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_STALE_TIME,
  });

export const wikidataBordersQuery = () =>
  queryOptions({
    queryKey: ["wikidata", "borders"],
    queryFn: fetchWikidataBorders,
    staleTime: GEO_STALE_TIME,
    gcTime: GEO_STALE_TIME,
  });

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return `${error.api} request failed (${error.message})`;
  return "Request failed";
}
