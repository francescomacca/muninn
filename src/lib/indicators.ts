// Registry of the World Bank indicators Muninn shows, and how each one is formatted.
// Every value shown in the UI is an Observation: the value, its own observation year,
// and a link to the source page. Indicators never share a reference year.

export type IndicatorKey =
  | "gdp"
  | "gdpPerCapita"
  | "gdpPerCapitaPPP"
  | "gdpGrowth"
  | "inflation"
  | "unemployment"
  | "gini"
  | "population"
  | "govDebt"
  | "exportsPctGdp"
  | "importsPctGdp"
  | "surfaceArea"
  | "exportsUsd"
  | "importsUsd"
  | "tradePctGdp";

export type IndicatorFormat = "usdLarge" | "usd" | "percent" | "index" | "count" | "area";

export type IndicatorDef = {
  key: IndicatorKey;
  /** World Bank indicator code, e.g. NY.GDP.MKTP.CD */
  code: string;
  label: string;
  /** Short label for table headers. */
  shortLabel: string;
  unit: string;
  format: IndicatorFormat;
};

export type Observation = {
  value: number | null;
  year: number | null;
  source: "World Bank";
  sourceUrl: string;
  unit: string;
  /** World Bank indicator code. */
  indicator: string;
};

export const SOURCE_NAME = "World Bank" as const;

export const INDICATORS: Record<IndicatorKey, IndicatorDef> = {
  gdp: {
    key: "gdp",
    code: "NY.GDP.MKTP.CD",
    label: "GDP",
    shortLabel: "GDP",
    unit: "current US$",
    format: "usdLarge",
  },
  gdpPerCapita: {
    key: "gdpPerCapita",
    code: "NY.GDP.PCAP.CD",
    label: "GDP per capita",
    shortLabel: "GDP / capita",
    unit: "current US$",
    format: "usd",
  },
  gdpPerCapitaPPP: {
    key: "gdpPerCapitaPPP",
    code: "NY.GDP.PCAP.PP.CD",
    label: "GDP per capita (PPP)",
    shortLabel: "GDP / capita PPP",
    unit: "current international $",
    format: "usd",
  },
  gdpGrowth: {
    key: "gdpGrowth",
    code: "NY.GDP.MKTP.KD.ZG",
    label: "GDP growth",
    shortLabel: "GDP growth",
    unit: "annual %",
    format: "percent",
  },
  inflation: {
    key: "inflation",
    code: "FP.CPI.TOTL.ZG",
    label: "Inflation (consumer prices)",
    shortLabel: "Inflation",
    unit: "annual %",
    format: "percent",
  },
  unemployment: {
    key: "unemployment",
    code: "SL.UEM.TOTL.ZS",
    label: "Unemployment",
    shortLabel: "Unemployment",
    unit: "% of total labor force",
    format: "percent",
  },
  gini: {
    key: "gini",
    code: "SI.POV.GINI",
    label: "Gini index",
    shortLabel: "Gini",
    unit: "index (0–100)",
    format: "index",
  },
  population: {
    key: "population",
    code: "SP.POP.TOTL",
    label: "Population",
    shortLabel: "Population",
    unit: "people",
    format: "count",
  },
  govDebt: {
    key: "govDebt",
    code: "GC.DOD.TOTL.GD.ZS",
    label: "Central government debt",
    shortLabel: "Gov. debt",
    unit: "% of GDP",
    format: "percent",
  },
  exportsPctGdp: {
    key: "exportsPctGdp",
    code: "NE.EXP.GNFS.ZS",
    label: "Exports of goods and services",
    shortLabel: "Exports",
    unit: "% of GDP",
    format: "percent",
  },
  importsPctGdp: {
    key: "importsPctGdp",
    code: "NE.IMP.GNFS.ZS",
    label: "Imports of goods and services",
    shortLabel: "Imports",
    unit: "% of GDP",
    format: "percent",
  },
  surfaceArea: {
    key: "surfaceArea",
    code: "AG.SRF.TOTL.K2",
    label: "Surface area",
    shortLabel: "Area",
    unit: "km²",
    format: "area",
  },
  exportsUsd: {
    key: "exportsUsd",
    code: "NE.EXP.GNFS.CD",
    label: "Exports of goods and services",
    shortLabel: "Exports (US$)",
    unit: "current US$",
    format: "usdLarge",
  },
  importsUsd: {
    key: "importsUsd",
    code: "NE.IMP.GNFS.CD",
    label: "Imports of goods and services",
    shortLabel: "Imports (US$)",
    unit: "current US$",
    format: "usdLarge",
  },
  tradePctGdp: {
    key: "tradePctGdp",
    code: "NE.TRD.GNFS.ZS",
    label: "Trade",
    shortLabel: "Trade",
    unit: "% of GDP",
    format: "percent",
  },
};

/** Indicators fetched for every country profile (one World Bank request per country). */
export const PROFILE_INDICATORS: IndicatorKey[] = Object.keys(INDICATORS) as IndicatorKey[];

/** Shown in the Geo tab. */
export const GEO_INDICATORS: IndicatorKey[] = ["population", "surfaceArea"];

/** Shown in the Economy tab, in compare and as table columns. */
export const ECONOMY_INDICATORS: IndicatorKey[] = [
  "gdp",
  "gdpPerCapita",
  "gdpGrowth",
  "inflation",
  "unemployment",
  "gini",
  "govDebt",
  "exportsPctGdp",
  "importsPctGdp",
];

/** Indicators that can color the globe. */
export const MAP_INDICATORS: IndicatorKey[] = ["population", ...ECONOMY_INDICATORS];

/** Human-readable page for an indicator, filtered to one country when its ISO2 code is known. */
export function indicatorSourceUrl(code: string, iso2?: string | null): string {
  const base = `https://data.worldbank.org/indicator/${code}`;
  return iso2 ? `${base}?locations=${iso2}` : base;
}

export function emptyObservation(key: IndicatorKey, iso2?: string | null): Observation {
  const def = INDICATORS[key];
  return {
    value: null,
    year: null,
    source: SOURCE_NAME,
    sourceUrl: indicatorSourceUrl(def.code, iso2),
    unit: def.unit,
    indicator: def.code,
  };
}

// ---------------------------------------------------------------------------
// Formatting. Missing values are always "n/a"; nothing is ever filled in.

export const NA = "n/a";

const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function usdLarge(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1e12) return `$${(v / 1e12).toFixed(3)} trillion`;
  if (abs >= 1e9) return `$${(v / 1e9).toFixed(2)} billion`;
  if (abs >= 1e6) return `$${(v / 1e6).toFixed(2)} million`;
  return `$${intFmt.format(v)}`;
}

/** Compact form for tight spaces (globe legend). */
export function formatCompact(key: IndicatorKey, v: number): string {
  const def = INDICATORS[key];
  const compact = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);
  switch (def.format) {
    case "usdLarge":
    case "usd":
      return `$${compact}`;
    case "percent":
      return `${v.toFixed(1)}%`;
    case "index":
      return v.toFixed(1);
    default:
      return compact;
  }
}

export function formatValue(key: IndicatorKey, v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return NA;
  switch (INDICATORS[key].format) {
    case "usdLarge":
      return usdLarge(v);
    case "usd":
      return `$${intFmt.format(v)}`;
    case "percent":
      return `${v.toFixed(2)}%`;
    case "index":
      return v.toFixed(1);
    case "count":
      return intFmt.format(v);
    case "area":
      return `${intFmt.format(v)} km²`;
  }
}

/** Exact value, used as a tooltip so rounding never hides information. */
export function formatExact(key: IndicatorKey, v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return NA;
  const def = INDICATORS[key];
  const n = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(v);
  return `${n} (${def.unit})`;
}
