// Choropleth helpers for the globe. Values come from fetchIndicatorWorld (one World Bank
// request per indicator, latest non-empty value per country, each with its own year)
// and are binned into 5 quantile classes.
//
// One neutral single-hue sequential palette for every indicator: the color encodes
// "lower → higher", never "better → worse". Countries without an observation get a
// neutral gray and are never treated as zero.

import { MAP_INDICATORS, type IndicatorKey } from "./indicators";

export type ColorMode = "regions" | IndicatorKey;

export const MAP_MODES: IndicatorKey[] = MAP_INDICATORS;

export const PALETTE = ["#1d3a52", "#2b5878", "#3f789c", "#5f9abd", "#93c0db"];

export const NO_DATA_COLOR = "#45484e";

export function getMapIndicator(mode: ColorMode): IndicatorKey | null {
  if (mode === "regions") return null;
  return MAP_MODES.includes(mode) ? mode : null;
}

// Quantile binning — returns 4 break points so values are partitioned into 5 classes.
export function quantileBins(values: number[], classes = 5): number[] {
  if (values.length === 0) return [];
  const sorted = [...values].sort((a, b) => a - b);
  const bins: number[] = [];
  for (let i = 1; i < classes; i++) {
    const q = i / classes;
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const frac = pos - lo;
    bins.push(sorted[lo] * (1 - frac) + sorted[hi] * frac);
  }
  return bins;
}

export function colorForValue(value: number, bins: number[], palette: string[]): string {
  let idx = 0;
  for (const b of bins) {
    if (value <= b) break;
    idx++;
  }
  return palette[Math.min(idx, palette.length - 1)];
}

// ISO3 codes for non-state areas we never color by metrics.
export const NON_STATE_ISO3 = new Set<string>([
  "ATA", // Antarctica
  "ATF", // French Southern Territories
  "BVT", // Bouvet
  "HMD", // Heard & McDonald
  "SGS", // South Georgia
  "IOT", // British Indian Ocean Territory
  "UMI", // US minor outlying
  "CCK", // Cocos
  "CXR", // Christmas Island
  "NFK", // Norfolk
  "PCN", // Pitcairn
  "TKL", // Tokelau
]);

// The bundled Natural Earth shapes carry ISO3 "-99" for a few sovereign states.
// Map them by name so clicks and the choropleth resolve to the right country.
export const GEO_NAME_TO_ISO3: Record<string, string> = {
  France: "FRA",
  Norway: "NOR",
  Kosovo: "XKX", // World Bank code (no official ISO 3166-1 code)
};
