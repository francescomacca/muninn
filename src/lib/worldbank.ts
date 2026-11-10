// World Bank API — public, no key. Indicators in latest available year.
export type EconomyData = {
  gdp: number | null; // current US$
  gdpPerCapita: number | null;
  gdpPerCapitaPPP: number | null; // PPP, current international $
  gdpGrowth: number | null; // annual %
  inflation: number | null; // annual %
  unemployment: number | null; // %
  gini: number | null; // 0–100
  govDebtPctGdp: number | null; // central gov debt % of GDP
  exports: number | null; // current US$
  imports: number | null; // current US$
  tradePctGdp: number | null; // (exp+imp) % GDP
  year: number | null;
};

const INDICATORS = {
  gdp: "NY.GDP.MKTP.CD",
  gdpPerCapita: "NY.GDP.PCAP.CD",
  gdpPerCapitaPPP: "NY.GDP.PCAP.PP.CD",
  gdpGrowth: "NY.GDP.MKTP.KD.ZG",
  inflation: "FP.CPI.TOTL.ZG",
  unemployment: "SL.UEM.TOTL.ZS",
  gini: "SI.POV.GINI",
  govDebtPctGdp: "GC.DOD.TOTL.GD.ZS",
  exports: "NE.EXP.GNFS.CD",
  imports: "NE.IMP.GNFS.CD",
  tradePctGdp: "NE.TRD.GNFS.ZS",
} as const;

async function latest(
  iso3: string,
  indicator: string,
  fromYear = 2010,
): Promise<{ value: number | null; year: number | null }> {
  const url = `https://api.worldbank.org/v2/country/${iso3}/indicator/${indicator}?format=json&per_page=20&date=${fromYear}:2024`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { value: null, year: null };
    const json = await res.json();
    const rows = Array.isArray(json) && json[1] ? json[1] : [];
    for (const r of rows) {
      if (r?.value != null) return { value: r.value, year: parseInt(r.date, 10) };
    }
  } catch {
    /* swallow */
  }
  return { value: null, year: null };
}

export async function fetchEconomy(iso3: string): Promise<EconomyData> {
  const entries = await Promise.all(
    Object.entries(INDICATORS).map(async ([key, ind]) => {
      // Gini is sparse — search back further
      const fromYear = key === "gini" ? 2005 : 2014;
      return [key, await latest(iso3, ind, fromYear)] as const;
    }),
  );
  const obj: Record<string, { value: number | null; year: number | null }> = {};
  for (const [k, v] of entries) obj[k] = v;
  let year: number | null = null;
  for (const [k, v] of Object.entries(obj)) {
    if (k === "gini") continue; // exclude sparse indicator from "latest year" badge
    if (v.year && (!year || v.year > year)) year = v.year;
  }
  return {
    gdp: obj.gdp.value,
    gdpPerCapita: obj.gdpPerCapita.value,
    gdpPerCapitaPPP: obj.gdpPerCapitaPPP.value,
    gdpGrowth: obj.gdpGrowth.value,
    inflation: obj.inflation.value,
    unemployment: obj.unemployment.value,
    gini: obj.gini.value,
    govDebtPctGdp: obj.govDebtPctGdp.value,
    exports: obj.exports.value,
    imports: obj.imports.value,
    tradePctGdp: obj.tradePctGdp.value,
    year,
  };
}
