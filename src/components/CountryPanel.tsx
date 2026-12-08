import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { flagEmoji } from "@/lib/countries";
import { countryIndicatorsQuery, economiesQuery } from "@/lib/queries";

import { getTrade } from "@/data/trade";
import { CountryTabs } from "./CountryTabs";

type Props = {
  iso3: string;
  fallbackName: string;
  onClose: () => void;
  onSelectCountry?: (iso3: string, name: string) => void;
};

export function CountryPanel({ iso3, fallbackName, onClose, onSelectCountry }: Props) {
  // Both queries are cached and shared with the top bar, compare view and table,
  // so re-opening a country or switching back and forth does not refetch.
  const economies = useQuery(economiesQuery());
  const indicators = useQuery(countryIndicatorsQuery(iso3));
  const meta = economies.data?.get(iso3) ?? null;
  const trade = getTrade(iso3);

  return (
    <aside className="absolute right-0 top-0 z-20 flex h-full w-full flex-col border-l border-border bg-card shadow-2xl md:w-[440px]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-widest text-primary">
            Country Dossier
          </span>
          <h2 className="mt-0.5 flex items-center gap-2 truncate text-xl font-semibold tracking-tight text-foreground">
            {meta && (
              <span className="text-2xl leading-none" aria-hidden>
                {flagEmoji(meta.iso2)}
              </span>
            )}
            <span className="truncate">{meta?.name ?? fallbackName}</span>
            <span className="font-mono text-[10px] font-normal uppercase tracking-wider text-muted-foreground">
              {iso3}
            </span>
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
        <CountryTabs
          iso3={iso3}
          meta={meta}
          economies={economies}
          indicators={indicators}
          trade={trade}
          onSelectCountry={onSelectCountry}
        />
      </div>
    </aside>
  );
}
