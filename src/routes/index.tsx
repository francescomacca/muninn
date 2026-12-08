import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Rail } from "@/components/Rail";
import { TopBar } from "@/components/TopBar";
import { WorldGlobe } from "@/components/WorldGlobe";
import { CountryPanel } from "@/components/CountryPanel";
import { CompareView } from "@/components/CompareView";
import { CountriesTable } from "@/components/CountriesTable";
import type { ColorMode } from "@/lib/choropleth";
import { economiesQuery } from "@/lib/queries";

const DEFAULT_COMPARE = ["USA", "CHN"];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Muninn — Global Intelligence Dashboard" },
      {
        name: "description",
        content:
          "Explore every country in the world: geography and macroeconomic indicators from the World Bank.",
      },
      { property: "og:title", content: "Muninn" },
      {
        property: "og:description",
        content: "Geography and macroeconomic indicators for every country in the world.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [selected, setSelected] = useState<{ iso3: string; name: string } | null>(null);

  const [flyTo, setFlyTo] = useState<{ lng: number; lat: number; zoom?: number } | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [colorMode, setColorMode] = useState<ColorMode>("regions");

  const handleSelect = (iso3: string, name: string) => {
    setSelected({ iso3, name });
  };

  const handleClose = () => {
    setSelected(null);
  };

  const handleSearchPick = (s: {
    iso3: string;
    name: string;
    lat: number | null;
    lng: number | null;
  }) => {
    setSelected({ iso3: s.iso3, name: s.name });
    // The World Bank publishes capital-city coordinates; fly there when available.
    if (s.lat != null && s.lng != null) setFlyTo({ lng: s.lng, lat: s.lat, zoom: 4 });
  };

  // Neighbouring countries (Geo tab): select and fly to the capital published by the World Bank.
  const economies = useQuery(economiesQuery());
  const handleNeighbourPick = (iso3: string, name: string) => {
    setSelected({ iso3, name });
    const ll = economies.data?.get(iso3)?.capitalLatLng;
    if (ll) setFlyTo({ lat: ll[0], lng: ll[1], zoom: 4 });
  };

  const handleTablePick = (iso3: string, name: string) => {
    setSelected({ iso3, name });
    setTableOpen(false);
  };

  const compareInitial = selected?.iso3
    ? [selected.iso3, ...DEFAULT_COMPARE.filter((c) => c !== selected.iso3)].slice(0, 3)
    : DEFAULT_COMPARE;

  const activeView: "map" | "table" | "compare" | null = tableOpen
    ? "table"
    : compareOpen
      ? "compare"
      : "map";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Rail
        onOpenTable={() => {
          setTableOpen((v) => !v);
          setCompareOpen(false);
        }}
        onOpenCompare={() => {
          setCompareOpen((v) => !v);
          setTableOpen(false);
        }}
        activeView={activeView}
      />

      <main className="relative flex flex-1 flex-col overflow-hidden">
        <TopBar
          selected={selected}
          onPick={handleSearchPick}
          onOpenCompare={() => {
            setCompareOpen(true);
            setTableOpen(false);
          }}
          colorMode={colorMode}
          onColorModeChange={setColorMode}
        />
        <div className="relative flex-1 bg-background">
          <WorldGlobe
            selectedIso3={selected?.iso3 ?? null}
            onSelect={handleSelect}
            flyTo={flyTo}
            colorMode={colorMode}
          />
          {selected && !tableOpen && !compareOpen && (
            <CountryPanel
              key={selected.iso3}
              iso3={selected.iso3}
              fallbackName={selected.name}
              onClose={handleClose}
              onSelectCountry={handleNeighbourPick}
            />
          )}
          {!selected && !compareOpen && !tableOpen && (
            <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-md border border-border bg-background/80 px-4 py-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground backdrop-blur">
              Click a country to open its dossier
            </div>
          )}
          {compareOpen && (
            <CompareView initial={compareInitial} onClose={() => setCompareOpen(false)} />
          )}
          {tableOpen && (
            <CountriesTable onClose={() => setTableOpen(false)} onSelect={handleTablePick} />
          )}
        </div>
      </main>
    </div>
  );
}
