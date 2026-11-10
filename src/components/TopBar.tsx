import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, GitCompare } from "lucide-react";
import type { CountryInfo } from "@/lib/countries";
import { METRICS, type ColorMode } from "@/lib/choropleth";

type Suggestion = { iso3: string; name: string; lat: number; lng: number };

type Props = {
  selected: CountryInfo | null;

  onPick: (s: Suggestion) => void;
  onOpenCompare: () => void;
  colorMode: ColorMode;
  onColorModeChange: (m: ColorMode) => void;
};

export function TopBar({ selected, onPick, onOpenCompare, colorMode, onColorModeChange }: Props) {
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://restcountries.com/v3.1/name/${encodeURIComponent(q.trim())}?fields=cca3,name,translations,latlng`,
          { signal: ctrl.signal },
        );
        if (!res.ok) {
          setSuggestions([]);
          return;
        }
        const data = await res.json();
        const items: Suggestion[] = (Array.isArray(data) ? data : [])
          .slice(0, 8)
          .map((d) => ({
            iso3: d.cca3,
            name: d.name?.common ?? d.cca3,
            lat: d.latlng?.[0] ?? 0,
            lng: d.latlng?.[1] ?? 0,
          }));
        setSuggestions(items);
      } catch {
        /* ignore */
      }
    }, 220);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q]);

  const kpis = useMemo(() => {
    if (!selected) return null;
    const popM = (selected.population / 1_000_000).toFixed(1);
    return { pop: `${popM}M` };
  }, [selected]);

  return (
    <header className="flex h-14 w-full items-center justify-between gap-4 border-b border-border bg-background/70 px-4 backdrop-blur-md md:px-6 shrink-0">
      <div className="flex min-w-0 items-center gap-4 md:gap-6">
        {selected ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl leading-none" aria-hidden>{selected.flagEmoji}</span>
              <h1 className="truncate text-sm font-semibold text-foreground">{selected.nameCommon}</h1>
              <span className="hidden md:inline text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {selected.iso3}
              </span>
            </div>
            <div className="hidden md:flex items-center gap-5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground tabular">
              <div className="flex gap-1.5">
                <span>Population:</span>
                <span className="text-foreground">{kpis?.pop}</span>
              </div>
              <div className="flex gap-1.5">
                <span>Capital:</span>
                <span className="text-foreground normal-case">{selected.capital}</span>
              </div>
            </div>
          </>
        ) : (
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-foreground">
              AtlasFocus
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Click a country to analyze it
            </p>
          </div>
        )}
      </div>

      <div className="relative flex items-center gap-2" ref={wrapRef}>
        <button
          onClick={onOpenCompare}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-elevated"
          title="Compare countries"
        >
          <GitCompare className="size-3.5" />
          <span className="hidden sm:inline">Compare</span>
        </button>
        <select
          value={colorMode}
          onChange={(e) => onColorModeChange(e.target.value as ColorMode)}
          className="h-9 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground hover:bg-surface-elevated focus:outline-none focus:ring-1 focus:ring-primary/50"
          title="Color by"
          aria-label="Color by"
        >
          <option value="regions">Regions</option>
          {METRICS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search country..."
            className="h-9 w-44 rounded-md border border-border bg-surface pl-8 pr-7 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 md:w-64"
          />
          {q && (
            <button
              onClick={() => {
                setQ("");
                setSuggestions([]);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {open && suggestions.length > 0 && (
          <div className="absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-md border border-border bg-surface shadow-2xl">
            <ul className="max-h-80 overflow-y-auto py-1">
              {suggestions.map((s) => (
                <li key={s.iso3}>
                  <button
                    onClick={() => {
                      onPick(s);
                      setQ(s.name);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-foreground hover:bg-surface-elevated"
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="ml-2 text-[10px] font-mono uppercase text-muted-foreground">
                      {s.iso3}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}
