import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { fetchCountry, type CountryInfo } from "@/lib/countries";
import { fetchEconomy, type EconomyData } from "@/lib/worldbank";

import { getTrade } from "@/data/trade";
import { CountryTabs } from "./CountryTabs";

type Props = {
  iso3: string;
  fallbackName: string;
  onClose: () => void;
  onLoaded: (info: CountryInfo) => void;
  onSelectBorder?: (iso3: string) => void;
};

export function CountryPanel({ iso3, fallbackName, onClose, onLoaded, onSelectBorder }: Props) {
  const [country, setCountry] = useState<CountryInfo | null>(null);
  const [countryError, setCountryError] = useState(false);
  const [economy, setEconomy] = useState<EconomyData | null>(null);
  const [ecoLoading, setEcoLoading] = useState(true);

  const trade = getTrade(iso3);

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
          // economy/trade can load even when restcountries fails.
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
          <CountryTabs
            country={country}
            economy={economy}
            economyLoading={ecoLoading}
            trade={trade}
            onSelectBorder={onSelectBorder}
          />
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
