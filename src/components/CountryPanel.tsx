import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { fetchCountry, type CountryInfo } from "@/lib/countries";
import { fetchEconomy, type EconomyData } from "@/lib/worldbank";

import { getTrade, type CountryTrade } from "@/data/trade";
import { fetchNews } from "@/lib/news.functions";
import { fetchCountryEstimates } from "@/lib/estimates.functions";
import { CountryTabs } from "./CountryTabs";
import { NewsFeed } from "./NewsFeed";

type Props = {
  iso3: string;
  fallbackName: string;
  onClose: () => void;
  onLoaded: (info: CountryInfo) => void;
  onSelectBorder?: (iso3: string) => void;
};

const ECONOMY_FIELDS = [
  "gdp",
  "gdpPerCapita",
  "gdpGrowth",
  "inflation",
  "unemployment",
  "gini",
  "govDebtPctGdp",
  "gdpPerCapitaPPP",
  "exports",
  "imports",
  "tradePctGdp",
] as const;
const TRADE_DETAIL_FIELDS = ["topExports", "topImports", "exportPartners", "importPartners"] as const;

export function CountryPanel({ iso3, fallbackName, onClose, onLoaded, onSelectBorder }: Props) {
  const [country, setCountry] = useState<CountryInfo | null>(null);
  const [countryError, setCountryError] = useState(false);
  const [economy, setEconomy] = useState<EconomyData | null>(null);
  const [ecoLoading, setEcoLoading] = useState(true);
  
  const baseTrade = getTrade(iso3);
  const newsFn = useServerFn(fetchNews);
  const estimatesFn = useServerFn(fetchCountryEstimates);

  useEffect(() => {
    let cancelled = false;
    setCountry(null);
    setCountryError(false);
    setEconomy(null);
    setEcoLoading(true);
    fetchCountry(iso3)
      .then((c) => {
        if (cancelled) return;
        if (!c) {
          // Fallback: still render the dossier with minimal info so
          // economy/trade/news can load even when restcountries fails.
          const fallback: CountryInfo = {
            iso2: "",
            iso3,
            nameCommon: fallbackName,
            nameOfficial: fallbackName,
            capital: "—",
            region: "—",
            subregion: "—",
            population: 0,
            area: 0,
            languages: [],
            currencies: [],
            borders: [],
            flagEmoji: "",
            flagPng: "",
            latlng: [0, 0],
          };
          setCountry(fallback);
          setCountryError(true);
          onLoaded(fallback);
          return;
        }
        setCountry(c);
        onLoaded(c);
      })
      .catch(() => {
        if (cancelled) return;
        setCountryError(true);
      });

    fetchEconomy(iso3)
      .then((e) => !cancelled && setEconomy(e))
      .finally(() => !cancelled && setEcoLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso3]);

  // Compute missing fields once base data is loaded
  const missing = useMemo(() => {
    if (ecoLoading || !country) return [] as string[];
    const out: string[] = [];
    if (economy) {
      for (const k of ECONOMY_FIELDS) {
        if (economy[k] == null) out.push(k);
      }
    } else {
      out.push(...ECONOMY_FIELDS);
    }
    if (baseTrade) {
      if (!baseTrade.topExports?.length) out.push("topExports");
      if (!baseTrade.topImports?.length) out.push("topImports");
      if (!baseTrade.exportPartners?.length) out.push("exportPartners");
      if (!baseTrade.importPartners?.length) out.push("importPartners");
    } else {
      out.push(...TRADE_DETAIL_FIELDS);
    }
    
    return out;
  }, [ecoLoading, economy, country, baseTrade]);

  const estimatesQuery = useQuery({
    queryKey: ["estimates", iso3, missing.join(",")],
    queryFn: () =>
      estimatesFn({
        data: { country: country?.nameCommon ?? fallbackName, iso3, missing },
      }),
    enabled: !!country && missing.length > 0,
    staleTime: 1000 * 60 * 60,
    retry: 1,
  });

  const est = estimatesQuery.data?.estimates;

  // Merge: real data wins, AI fills only when null/missing
  const mergedEconomy: EconomyData | null = useMemo(() => {
    if (!economy) return null;
    if (!est) return economy;
    return {
      ...economy,
      gdp: economy.gdp ?? est.gdp ?? null,
      gdpPerCapita: economy.gdpPerCapita ?? est.gdpPerCapita ?? null,
      gdpGrowth: economy.gdpGrowth ?? est.gdpGrowth ?? null,
      inflation: economy.inflation ?? est.inflation ?? null,
      unemployment: economy.unemployment ?? est.unemployment ?? null,
      gini: economy.gini ?? est.gini ?? null,
      govDebtPctGdp: economy.govDebtPctGdp ?? est.govDebtPctGdp ?? null,
      gdpPerCapitaPPP: economy.gdpPerCapitaPPP ?? est.gdpPerCapitaPPP ?? null,
      exports: economy.exports ?? est.exports ?? null,
      imports: economy.imports ?? est.imports ?? null,
      tradePctGdp: economy.tradePctGdp ?? est.tradePctGdp ?? null,
    };
  }, [economy, est]);

  const mergedTrade: CountryTrade | null = useMemo(() => {
    const fromBase = baseTrade ?? { topExports: [], topImports: [], exportPartners: [], importPartners: [] };
    const merged = {
      topExports: fromBase.topExports?.length ? fromBase.topExports : (est?.topExports ?? []),
      topImports: fromBase.topImports?.length ? fromBase.topImports : (est?.topImports ?? []),
      exportPartners: fromBase.exportPartners?.length ? fromBase.exportPartners : (est?.exportPartners ?? []),
      importPartners: fromBase.importPartners?.length ? fromBase.importPartners : (est?.importPartners ?? []),
    };
    const hasAny =
      merged.topExports.length ||
      merged.topImports.length ||
      merged.exportPartners.length ||
      merged.importPartners.length;
    return hasAny ? merged : null;
  }, [baseTrade, est]);


  // Track which fields came from AI
  const estimatedFields = useMemo(() => {
    const s = new Set<string>();
    if (!est) return s;
    if (economy) {
      for (const k of ECONOMY_FIELDS) {
        if (economy[k] == null && est[k] != null) s.add(k);
      }
    }
    if (mergedTrade) {
      const baseEmpty = (k: keyof CountryTrade) => !baseTrade?.[k]?.length;
      for (const k of TRADE_DETAIL_FIELDS) {
        if (baseEmpty(k) && (est[k]?.length ?? 0) > 0) s.add(k);
      }
    }
    return s;
  }, [est, economy, baseTrade, mergedTrade]);

  const newsQuery = useQuery({
    queryKey: ["news", iso3, country?.nameCommon],
    queryFn: () =>
      newsFn({ data: { country: country?.nameCommon ?? fallbackName, topic: "geopolitics" } }),
    enabled: !!country || countryError,
    staleTime: 1000 * 60 * 10,
    retry: 1,
  });

  return (
    <aside className="absolute right-0 top-0 z-20 flex h-full w-full flex-col border-l border-border bg-card shadow-2xl md:w-[440px]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-widest text-primary">
            Country Dossier
          </span>
          <h2 className="mt-0.5 truncate text-xl font-semibold tracking-tight text-foreground">
            {country?.nameCommon ?? fallbackName}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {country ? (
          <>
            <CountryTabs
              country={country}
              economy={mergedEconomy}
              economyLoading={ecoLoading}
              trade={mergedTrade}
              estimatedFields={estimatedFields}
              estimatesLoading={estimatesQuery.isFetching}
              estimatesError={
                estimatesQuery.data?.error ??
                (estimatesQuery.isError ? "Service unreachable." : undefined)
              }
              onRetryEstimates={() => estimatesQuery.refetch()}
              onSelectBorder={onSelectBorder}
            />
            <NewsFeed data={newsQuery.data} loading={newsQuery.isLoading} />
          </>
        ) : countryError ? (
          <div className="px-5 py-8 text-sm text-muted-foreground">
            Unable to load data for this country.
          </div>
        ) : (
          <div className="space-y-3 px-5 py-5">
            <div className="h-12 animate-pulse rounded-md bg-surface" />
            <div className="h-32 animate-pulse rounded-md bg-surface" />
            <div className="h-24 animate-pulse rounded-md bg-surface" />
          </div>
        )}
      </div>
    </aside>
  );
}
