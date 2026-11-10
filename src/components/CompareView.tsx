import { useEffect, useMemo, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Search, X, Plus, GitCompare } from "lucide-react";
import { fetchCountry, type CountryInfo } from "@/lib/countries";
import { fetchEconomy, type EconomyData } from "@/lib/worldbank";


type Suggestion = { iso3: string; name: string };

type Props = {
  initial: string[];
  onClose: () => void;
};

const MAX = 5;
const MIN = 2;

type Bundle = {
  iso3: string;
  info: CountryInfo | null;
  economy: EconomyData | null;
};

function fmtNum(n: number | null | undefined, opts: Intl.NumberFormatOptions = {}) {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", opts).format(n);
}
function fmtUSD(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${fmtNum(n)}`;
}
function fmtPct(n: number | null | undefined, digits = 1) {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${n.toFixed(digits)}%`;
}

type Row = {
  label: string;
  group: string;
  get: (b: Bundle) => string;
  /** higher is better -> "max", lower is better -> "min", neutral -> undefined */
  better?: "max" | "min";
  raw?: (b: Bundle) => number | null | undefined;
};

const ROWS: Row[] = [
  { group: "Overview", label: "Capital", get: (b) => b.info?.capital ?? "—" },
  { group: "Overview", label: "Region", get: (b) => b.info?.region ?? "—" },
  { group: "Overview", label: "Subregion", get: (b) => b.info?.subregion ?? "—" },
  {
    group: "Overview",
    label: "Population",
    get: (b) => fmtNum(b.info?.population),
    raw: (b) => b.info?.population,
    better: "max",
  },
  {
    group: "Overview",
    label: "Area (km²)",
    get: (b) => fmtNum(b.info?.area),
    raw: (b) => b.info?.area,
    better: "max",
  },
  {
    group: "Overview",
    label: "Languages",
    get: (b) => b.info?.languages?.slice(0, 3).join(", ") || "—",
  },
  {
    group: "Overview",
    label: "Currencies",
    get: (b) => b.info?.currencies?.slice(0, 2).join(", ") || "—",
  },
  {
    group: "Economy",
    label: "GDP",
    get: (b) => fmtUSD(b.economy?.gdp),
    raw: (b) => b.economy?.gdp,
    better: "max",
  },
  {
    group: "Economy",
    label: "GDP per capita",
    get: (b) => fmtUSD(b.economy?.gdpPerCapita),
    raw: (b) => b.economy?.gdpPerCapita,
    better: "max",
  },
  {
    group: "Economy",
    label: "GDP per capita (PPP)",
    get: (b) => fmtUSD(b.economy?.gdpPerCapitaPPP),
    raw: (b) => b.economy?.gdpPerCapitaPPP,
    better: "max",
  },
  {
    group: "Economy",
    label: "GDP growth",
    get: (b) => fmtPct(b.economy?.gdpGrowth),
    raw: (b) => b.economy?.gdpGrowth,
    better: "max",
  },
  {
    group: "Economy",
    label: "Inflation",
    get: (b) => fmtPct(b.economy?.inflation),
    raw: (b) => b.economy?.inflation,
    better: "min",
  },
  {
    group: "Economy",
    label: "Unemployment",
    get: (b) => fmtPct(b.economy?.unemployment),
    raw: (b) => b.economy?.unemployment,
    better: "min",
  },
  {
    group: "Economy",
    label: "Gini index",
    get: (b) => (b.economy?.gini != null ? b.economy!.gini!.toFixed(1) : "—"),
    raw: (b) => b.economy?.gini,
    better: "min",
  },
  {
    group: "Economy",
    label: "Gov debt (% GDP)",
    get: (b) => fmtPct(b.economy?.govDebtPctGdp),
    raw: (b) => b.economy?.govDebtPctGdp,
    better: "min",
  },
  {
    group: "Economy",
    label: "Trade (% GDP)",
    get: (b) => fmtPct(b.economy?.tradePctGdp),
    raw: (b) => b.economy?.tradePctGdp,
    better: "max",
  },
];

function CountrySearch({
  exclude,
  onPick,
  onClose,
}: {
  exclude: string[];
  onPick: (s: Suggestion) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://restcountries.com/v3.1/name/${encodeURIComponent(q.trim())}?fields=cca3,name`,
          { signal: ctrl.signal },
        );
        if (!res.ok) {
          setItems([]);
          return;
        }
        const data = await res.json();
        const list: Suggestion[] = (Array.isArray(data) ? data : [])
          .map((d) => ({ iso3: d.cca3, name: d.name?.common ?? d.cca3 }))
          .filter((s) => !exclude.includes(s.iso3))
          .slice(0, 8);
        setItems(list);
      } catch {
        /* ignore */
      }
    }, 220);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q, exclude]);

  return (
    <div className="relative" ref={wrapRef}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Add a country…"
        className="h-9 w-60 rounded-md border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
      />
      {items.length > 0 && (
        <div className="absolute left-0 top-11 z-50 w-72 overflow-hidden rounded-md border border-border bg-surface shadow-2xl">
          <ul className="max-h-72 overflow-y-auto py-1">
            {items.map((s) => (
              <li key={s.iso3}>
                <button
                  onClick={() => {
                    onPick(s);
                    setQ("");
                    setItems([]);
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
  );
}

export function CompareView({ initial, onClose }: Props) {
  const [list, setList] = useState<string[]>(() =>
    initial.length >= MIN ? initial.slice(0, MAX) : initial.slice(0, MAX),
  );
  const [adding, setAdding] = useState(false);

  const queries = useQueries({
    queries: list.map((iso3) => ({
      queryKey: ["compare", iso3],
      queryFn: async (): Promise<Bundle> => {
        const [info, economy] = await Promise.all([fetchCountry(iso3), fetchEconomy(iso3)]);
        return { iso3, info, economy };
      },
      staleTime: 1000 * 60 * 30,
    })),
  });

  const bundles: (Bundle | null)[] = queries.map((q) => q.data ?? null);

  const grouped = useMemo(() => {
    const out = new Map<string, Row[]>();
    for (const r of ROWS) {
      const arr = out.get(r.group) ?? [];
      arr.push(r);
      out.set(r.group, arr);
    }
    return Array.from(out.entries());
  }, []);

  const winners = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const r of ROWS) {
      if (!r.better || !r.raw) continue;
      const vals = bundles.map((b) => (b ? r.raw!(b) : null));
      const numeric = vals
        .map((v, i) => ({ v, i }))
        .filter((x) => x.v != null && Number.isFinite(x.v as number)) as { v: number; i: number }[];
      if (numeric.length < 2) continue;
      const target =
        r.better === "max"
          ? Math.max(...numeric.map((x) => x.v))
          : Math.min(...numeric.map((x) => x.v));
      const winnerIdxs = new Set<number>(
        numeric.filter((x) => x.v === target).map((x) => x.i),
      );
      map.set(r.label, winnerIdxs);
    }
    return map;
  }, [bundles]);

  const canAdd = list.length < MAX;
  const canRemove = list.length > MIN;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-card/95 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-2 min-w-0">
          <GitCompare className="size-4 text-primary" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Compare
          </span>
          <h2 className="ml-2 truncate text-sm font-semibold text-foreground">
            {list.length} {list.length === 1 ? "country" : "countries"} side by side
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {canAdd &&
            (adding ? (
              <CountrySearch
                exclude={list}
                onPick={(s) => {
                  setList((cur) => (cur.includes(s.iso3) ? cur : [...cur, s.iso3]));
                  setAdding(false);
                }}
                onClose={() => setAdding(false)}
              />
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-elevated"
              >
                <Plus className="size-3.5" />
                Add country
              </button>
            ))}
          <button
            onClick={onClose}
            className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
            aria-label="Close compare"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <div
          className="grid min-w-fit"
          style={{
            gridTemplateColumns: `minmax(180px,200px) repeat(${list.length}, minmax(180px,1fr))`,
          }}
        >
          {/* Header row: country chips */}
          <div className="sticky left-0 top-0 z-20 border-b border-r border-border bg-card px-4 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Indicator
          </div>
          {list.map((iso3, i) => {
            const b = bundles[i];
            const loading = queries[i]?.isLoading;
            return (
              <div
                key={iso3}
                className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-r border-border bg-card px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl leading-none" aria-hidden>
                      {b?.info?.flagEmoji ?? "🏳️"}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {b?.info?.nameCommon ?? iso3}
                      </div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {iso3}
                        {loading ? " · loading…" : ""}
                      </div>
                    </div>
                  </div>
                </div>
                {canRemove && (
                  <button
                    onClick={() => setList((cur) => cur.filter((x) => x !== iso3))}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
                    aria-label={`Remove ${b?.info?.nameCommon ?? iso3}`}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {/* Group rows */}
          {grouped.map(([group, rows]) => (
            <ContentsGroup
              key={group}
              group={group}
              rows={rows}
              bundles={bundles}
              winners={winners}
              cols={list.length}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ContentsGroup({
  group,
  rows,
  bundles,
  winners,
  cols,
}: {
  group: string;
  rows: Row[];
  bundles: (Bundle | null)[];
  winners: Map<string, Set<number>>;
  cols: number;
}) {
  return (
    <>
      <div
        className="sticky left-0 col-span-full border-b border-border bg-surface/60 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-primary"
        style={{ gridColumn: `1 / span ${cols + 1}` }}
      >
        {group}
      </div>
      {rows.map((row) => (
        <RowLine key={row.label} row={row} bundles={bundles} winners={winners} />
      ))}
    </>
  );
}

function RowLine({
  row,
  bundles,
  winners,
}: {
  row: Row;
  bundles: (Bundle | null)[];
  winners: Map<string, Set<number>>;
}) {
  const winSet = winners.get(row.label);
  return (
    <>
      <div className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-2.5 text-xs font-medium text-muted-foreground">
        {row.label}
      </div>
      {bundles.map((b, i) => {
        const isWin = winSet?.has(i);
        const value = b ? row.get(b) : "…";
        return (
          <div
            key={i}
            className={`border-b border-r border-border px-4 py-2.5 text-sm tabular-nums ${
              isWin ? "bg-primary/10 font-semibold text-primary" : "text-foreground"
            }`}
          >
            {value}
          </div>
        );
      })}
    </>
  );
}
