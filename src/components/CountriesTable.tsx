import { useEffect, useMemo, useState } from "react";
import { X, Search, ArrowUp, ArrowDown, ArrowUpDown, Table2 } from "lucide-react";
import { getWorldTier, TIER_LABEL, type WorldTier } from "@/data/world-tier";

type Row = {
  iso3: string;
  iso2: string;
  name: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  area: number;
  languages: number;
  flag: string;
  tier: WorldTier;
};

type SortKey = "name" | "region" | "subregion" | "population" | "area" | "languages" | "tier";

type Props = {
  onClose: () => void;
  onSelect: (iso3: string, name: string) => void;
};

function fmtNum(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US").format(n);
}

const TIER_STYLE: Record<WorldTier, string> = {
  1: "bg-primary/15 text-primary ring-1 ring-primary/30",
  2: "bg-accent/15 text-accent ring-1 ring-accent/30",
  3: "bg-surface-elevated text-foreground ring-1 ring-border",
  4: "bg-destructive/15 text-destructive ring-1 ring-destructive/30",
};

const COLS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "name", label: "Country" },
  { key: "region", label: "Region" },
  { key: "subregion", label: "Subregion" },
  { key: "population", label: "Population", align: "right" },
  { key: "area", label: "Area (km²)", align: "right" },
  { key: "languages", label: "Langs", align: "right" },
  { key: "tier", label: "World", align: "right" },
];

export function CountriesTable({ onClose, onSelect }: Props) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<string>("All");
  const [tierFilter, setTierFilter] = useState<string>("All");
  const [sortKey, setSortKey] = useState<SortKey>("population");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    let cancelled = false;
    fetch(
      "https://restcountries.com/v3.1/all?fields=cca2,cca3,name,capital,region,subregion,population,area,languages,flag",
    )
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: unknown[]) => {
        if (cancelled) return;
        const out: Row[] = (data as Array<Record<string, unknown>>)
          .map((d) => {
            const iso3 = String(d.cca3 ?? "");
            const name = ((d.name as { common?: string })?.common as string) ?? iso3;
            const capArr = d.capital as string[] | undefined;
            const langs = d.languages as Record<string, string> | undefined;
            return {
              iso3,
              iso2: String(d.cca2 ?? ""),
              name,
              capital: Array.isArray(capArr) ? (capArr[0] ?? "—") : "—",
              region: String(d.region ?? "—"),
              subregion: String(d.subregion ?? "—"),
              population: Number(d.population ?? 0),
              area: Number(d.area ?? 0),
              languages: langs ? Object.keys(langs).length : 0,
              flag: String(d.flag ?? ""),
              tier: getWorldTier(iso3),
            };
          })
          .filter((r) => r.iso3);
        setRows(out);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const regions = useMemo(() => {
    if (!rows) return [];
    return Array.from(new Set(rows.map((r) => r.region).filter((x) => x && x !== "—"))).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const ql = q.trim().toLowerCase();
    let out = rows;
    if (ql) {
      out = out.filter(
        (r) =>
          r.name.toLowerCase().includes(ql) ||
          r.iso3.toLowerCase().includes(ql) ||
          r.capital.toLowerCase().includes(ql),
      );
    }
    if (region !== "All") out = out.filter((r) => r.region === region);
    if (tierFilter !== "All") out = out.filter((r) => String(r.tier) === tierFilter);

    const dir = sortDir === "asc" ? 1 : -1;
    const sorted = [...out].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
    return sorted;
  }, [rows, q, region, tierFilter, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir(k === "name" || k === "region" || k === "subregion" ? "asc" : "desc");
    }
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card/95 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-2 min-w-0">
          <Table2 className="size-4 text-primary" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Cheatsheet
          </span>
          <h2 className="ml-2 truncate text-sm font-semibold text-foreground">
            {rows ? `${filtered.length} / ${rows.length} countries` : "Loading countries…"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search…"
              className="h-9 w-44 rounded-md border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            />
          </div>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
          >
            <option value="All">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
          >
            <option value="All">All worlds</option>
            <option value="1">First World</option>
            <option value="2">Second World</option>
            <option value="3">Third World</option>
            <option value="4">Fourth World</option>
          </select>
          <button
            onClick={onClose}
            className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
            aria-label="Close cheatsheet"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        {error && (
          <div className="px-5 py-8 text-sm text-muted-foreground">
            Unable to load country list.
          </div>
        )}
        {!error && !rows && (
          <div className="space-y-2 px-5 py-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-surface" />
            ))}
          </div>
        )}
        {rows && (
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-card">
              <tr>
                {COLS.map((c) => {
                  const active = sortKey === c.key;
                  const Icon = active ? (sortDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
                  return (
                    <th
                      key={c.key}
                      className={`border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground ${
                        c.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      <button
                        onClick={() => toggleSort(c.key)}
                        className={`inline-flex items-center gap-1 hover:text-foreground ${
                          active ? "text-primary" : ""
                        } ${c.align === "right" ? "flex-row-reverse" : ""}`}
                      >
                        <Icon className="size-3" />
                        <span>{c.label}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.iso3}
                  onClick={() => onSelect(r.iso3, r.name)}
                  className="cursor-pointer border-b border-border/60 hover:bg-surface"
                >
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base leading-none" aria-hidden>
                        {r.flag || "🏳️"}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{r.name}</div>
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">
                          {r.iso3}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{r.region}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.subregion}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-foreground">
                    {fmtNum(r.population)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-foreground">
                    {fmtNum(r.area)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                    {r.languages || "—"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span
                      title={TIER_LABEL[r.tier]}
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${TIER_STYLE[r.tier]}`}
                    >
                      {r.tier === 1 ? "1st" : r.tier === 2 ? "2nd" : r.tier === 3 ? "3rd" : "4th"}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={COLS.length}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    No countries match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
