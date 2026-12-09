import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { X, Search, ArrowUp, ArrowDown, ArrowUpDown, Table2, RotateCw } from "lucide-react";
import { matchesCountry } from "@/lib/countries";
import {
  ECONOMY_INDICATORS,
  INDICATORS,
  NA,
  formatExact,
  formatValue,
  indicatorSourceUrl,
  type IndicatorKey,
} from "@/lib/indicators";
import { economiesQuery, errorMessage, indicatorWorldQuery } from "@/lib/queries";
import { INCOME_CLASSIFICATION } from "@/lib/worldbank";
import { QueryErrorBox } from "./Observation";

type Props = {
  onClose: () => void;
  onSelect: (iso3: string, name: string) => void;
};

const TABLE_INDICATORS: IndicatorKey[] = ["population", ...ECONOMY_INDICATORS];

type SortKey = "name" | "region" | "incomeLevel" | IndicatorKey;

export function CountriesTable({ onClose, onSelect }: Props) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<string>("All");
  const [income, setIncome] = useState<string>("All");
  const [sortKey, setSortKey] = useState<SortKey>("population");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const economies = useQuery(economiesQuery());
  // One request per indicator for all countries, in parallel; shared with the globe.
  const columns = useQueries({
    queries: TABLE_INDICATORS.map((k) => indicatorWorldQuery(k)),
  });
  const colByKey = useMemo(() => {
    const m = new Map<IndicatorKey, (typeof columns)[number]>();
    TABLE_INDICATORS.forEach((k, i) => m.set(k, columns[i]));
    return m;
  }, [columns]);

  const rows = useMemo(
    () => (economies.data ? Array.from(economies.data.values()) : null),
    [economies.data],
  );

  const regions = useMemo(() => {
    if (!rows) return [];
    return Array.from(new Set(rows.map((r) => r.region).filter((x): x is string => !!x))).sort();
  }, [rows]);

  const incomeLevels = useMemo(() => {
    if (!rows) return [];
    return Array.from(
      new Set(rows.map((r) => r.incomeLevel).filter((x): x is string => !!x)),
    ).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    let out = rows;
    if (q.trim()) out = out.filter((r) => matchesCountry(q, r));
    if (region !== "All") out = out.filter((r) => r.region === region);
    if (income !== "All") out = out.filter((r) => r.incomeLevel === income);

    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "name" || sortKey === "region" || sortKey === "incomeLevel") {
      return [...out].sort(
        (a, b) => String(a[sortKey] ?? "").localeCompare(String(b[sortKey] ?? "")) * dir,
      );
    }
    const values = colByKey.get(sortKey)?.data?.values;
    const val = (iso3: string) => values?.get(iso3)?.value ?? null;
    // Countries without an observation always go last, whatever the direction.
    return [...out].sort((a, b) => {
      const va = val(a.iso3);
      const vb = val(b.iso3);
      if (va == null && vb == null) return a.name.localeCompare(b.name);
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va - vb) * dir;
    });
  }, [rows, q, region, income, sortKey, sortDir, colByKey]);

  const failed = TABLE_INDICATORS.filter((k) => colByKey.get(k)?.isError);

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir(k === "name" || k === "region" || k === "incomeLevel" ? "asc" : "desc");
    }
  };

  const headers: { key: SortKey; label: string; unit?: string; align?: "right" }[] = [
    { key: "name", label: "Country" },
    { key: "region", label: "Region (World Bank)" },
    { key: "incomeLevel", label: `Income group (${INCOME_CLASSIFICATION.fiscalYear})` },
    ...TABLE_INDICATORS.map((k) => ({
      key: k,
      label: INDICATORS[k].shortLabel,
      unit: INDICATORS[k].unit,
      align: "right" as const,
    })),
  ];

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
              placeholder="Search country…"
              className="h-9 w-44 rounded-md border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            />
          </div>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            aria-label="Filter by region"
          >
            <option value="All">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
            aria-label="Filter by income group"
          >
            <option value="All">All income groups</option>
            {incomeLevels.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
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

      {failed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-5 py-2 text-xs text-foreground">
          <span>
            Could not load: {failed.map((k) => INDICATORS[k].shortLabel).join(", ")} (
            {errorMessage(colByKey.get(failed[0])?.error)}). Those columns show "error", not missing
            data.
          </span>
          <button
            onClick={() => failed.forEach((k) => colByKey.get(k)?.refetch())}
            className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 hover:bg-surface-elevated"
          >
            <RotateCw className="size-3" />
            Retry
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {economies.isError && (
          <div className="px-5 py-8">
            <QueryErrorBox
              what="the country list"
              error={economies.error}
              onRetry={() => economies.refetch()}
            />
          </div>
        )}
        {economies.isPending && (
          <div className="space-y-2 px-5 py-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-surface" />
            ))}
          </div>
        )}
        {rows && (
          <table className="w-full min-w-[1400px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-card">
              <tr>
                {headers.map((c) => {
                  const active = sortKey === c.key;
                  const Icon = active ? (sortDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
                  return (
                    <th
                      key={c.key}
                      className={`border-b border-border px-3 py-2 align-bottom text-[10px] font-bold uppercase tracking-widest text-muted-foreground ${
                        c.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      <button
                        onClick={() => toggleSort(c.key)}
                        className={`inline-flex items-center gap-1 hover:text-foreground ${
                          active ? "text-primary" : ""
                        } ${c.align === "right" ? "flex-row-reverse" : ""}`}
                      >
                        <Icon className="size-3 shrink-0" />
                        <span>{c.label}</span>
                      </button>
                      {c.unit && (
                        <span className="block font-normal normal-case tracking-normal">
                          {c.unit}
                        </span>
                      )}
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
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{r.name}</div>
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">
                          {r.iso3}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{r.region ?? NA}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">
                    {r.incomeLevel ?? NA}
                  </td>
                  {TABLE_INDICATORS.map((k) => {
                    const col = colByKey.get(k);
                    const obs = col?.data?.values.get(r.iso3);
                    return (
                      <td
                        key={k}
                        className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-foreground"
                      >
                        {!col || col.isPending ? (
                          <span className="text-muted-foreground">…</span>
                        ) : col.isError ? (
                          <span className="text-muted-foreground">error</span>
                        ) : (
                          <>
                            <span title={formatExact(k, obs?.value)}>
                              {formatValue(k, obs?.value)}
                            </span>
                            {obs?.year != null && (
                              <span className="block text-[10px] text-muted-foreground">
                                {obs.year}
                              </span>
                            )}
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={headers.length}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    No countries match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        {rows && (
          <p className="px-5 py-4 text-[10px] text-muted-foreground">
            Source: World Bank country API and World Development Indicators (
            {TABLE_INDICATORS.map((k, i) => (
              <span key={k}>
                {i > 0 && ", "}
                <a
                  href={indicatorSourceUrl(INDICATORS[k].code)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-dotted hover:text-foreground"
                >
                  {INDICATORS[k].code}
                </a>
              </span>
            ))}
            ). Each cell is the latest available observation, with its year below. Income groups
            follow the{" "}
            <a
              href={INCOME_CLASSIFICATION.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-dotted hover:text-foreground"
            >
              World Bank {INCOME_CLASSIFICATION.fiscalYear} classification
            </a>{" "}
            (GNI per capita {INCOME_CLASSIFICATION.gniYear}, Atlas method). Sorting orders values
            numerically and text alphabetically; countries without an observation are listed last.
          </p>
        )}
      </div>
    </div>
  );
}
