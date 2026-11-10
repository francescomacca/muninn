// Choropleth metrics — fetches World Bank "most recent non-empty value" per country
// in a single request, then bins values into 5 quantile classes for coloring.

export type ColorMode =
  | "regions"
  | "gdpPerCapita"
  | "gdpGrowth"
  | "inflation"
  | "unemployment"
  | "gini"
  | "tradePctGdp";

export type MetricDef = {
  id: Exclude<ColorMode, "regions">;
  label: string;
  indicator: string;
  unit: string;
  format: (v: number) => string;
  palette: string[]; // 5 colors, light → dark (or low → high intensity)
};

// Sequential palettes tuned for a near-black background.
// Cool (good = high): muted teal → bright cyan
const PALETTE_COOL = ["#0e3a44", "#155b66", "#1c8090", "#22a7bd", "#5dd5e8"];
// Warm (bad = high): pale amber → deep red
const PALETTE_WARM = ["#3b2a18", "#6b3a14", "#a4501a", "#d76b2a", "#ef4444"];

export const NO_DATA_COLOR = "#2a2f36";

const fmtCompact = (v: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v);
const fmtPct = (v: number) => `${v.toFixed(1)}%`;
const fmtMoney = (v: number) => `$${fmtCompact(v)}`;

export const METRICS: MetricDef[] = [
  {
    id: "gdpPerCapita",
    label: "GDP per capita",
    indicator: "NY.GDP.PCAP.CD",
    unit: "USD",
    format: fmtMoney,
    palette: PALETTE_COOL,
  },
  {
    id: "gdpGrowth",
    label: "GDP growth",
    indicator: "NY.GDP.MKTP.KD.ZG",
    unit: "%",
    format: fmtPct,
    palette: PALETTE_COOL,
  },
  {
    id: "inflation",
    label: "Inflation",
    indicator: "FP.CPI.TOTL.ZG",
    unit: "%",
    format: fmtPct,
    palette: PALETTE_WARM,
  },
  {
    id: "unemployment",
    label: "Unemployment",
    indicator: "SL.UEM.TOTL.ZS",
    unit: "%",
    format: fmtPct,
    palette: PALETTE_WARM,
  },
  {
    id: "gini",
    label: "Gini index",
    indicator: "SI.POV.GINI",
    unit: "",
    format: (v) => v.toFixed(1),
    palette: PALETTE_WARM,
  },
  {
    id: "tradePctGdp",
    label: "Trade openness",
    indicator: "NE.TRD.GNFS.ZS",
    unit: "% GDP",
    format: fmtPct,
    palette: PALETTE_COOL,
  },
];

export function getMetric(mode: ColorMode): MetricDef | null {
  if (mode === "regions") return null;
  return METRICS.find((m) => m.id === mode) ?? null;
}

export type MetricResult = {
  values: Map<string, { value: number; year: number }>;
  latestYear: number | null;
};

const cache = new Map<string, Promise<MetricResult>>();

export function fetchMetricWorld(indicator: string): Promise<MetricResult> {
  const cached = cache.get(indicator);
  if (cached) return cached;
  const p = (async (): Promise<MetricResult> => {
    const url = `https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&per_page=20000&date=2005:2024&mrnev=1`;
    const res = await fetch(url);
    if (!res.ok) return { values: new Map(), latestYear: null };
    const json = await res.json();
    const rows = Array.isArray(json) && json[1] ? json[1] : [];
    const values = new Map<string, { value: number; year: number }>();
    let latestYear: number | null = null;
    for (const r of rows) {
      const iso3 = r?.countryiso3code;
      if (!iso3 || typeof iso3 !== "string" || iso3.length !== 3) continue;
      if (r?.value == null) continue;
      const year = parseInt(r.date, 10);
      values.set(iso3, { value: Number(r.value), year });
      if (!latestYear || year > latestYear) latestYear = year;
    }
    return { values, latestYear };
  })();
  cache.set(indicator, p);
  // If it rejects, drop from cache so a future switch can retry.
  p.catch(() => cache.delete(indicator));
  return p;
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
