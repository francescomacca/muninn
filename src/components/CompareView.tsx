import { useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { Search, X, Plus, GitCompare, RotateCw } from "lucide-react";
import { matchesCountry, type Economy } from "@/lib/countries";
import {
  ECONOMY_INDICATORS,
  GEO_INDICATORS,
  INDICATORS,
  NA,
  formatExact,
  formatValue,
  type IndicatorKey,
} from "@/lib/indicators";
import { countryIndicatorsQuery, economiesQuery, errorMessage } from "@/lib/queries";
import { INCOME_CLASSIFICATION, type CountryIndicators } from "@/lib/worldbank";
import { SourceLine } from "./Observation";

type Suggestion = { iso3: string; name: string };

type Props = {
  initial: string[];
  onClose: () => void;
};

const MAX = 5;
const MIN = 2;

// Rows are listed in a fixed order. Values are shown side by side without any
// ranking, highlighting or "better/worse" coloring.
type MetaRow = { kind: "meta"; label: string; get: (m: Economy | undefined) => string };
type ObsRow = { kind: "obs"; key: IndicatorKey };
type Row = MetaRow | ObsRow;

const GROUPS: { group: string; rows: Row[] }[] = [
  {
    group: "Overview",
    rows: [
      { kind: "meta", label: "Capital", get: (m) => m?.capital ?? NA },
      { kind: "meta", label: "Region (World Bank)", get: (m) => m?.region ?? NA },
      {
        kind: "meta",
        label: `Income group (World Bank, ${INCOME_CLASSIFICATION.fiscalYear})`,
        get: (m) => m?.incomeLevel ?? NA,
      },
      ...GEO_INDICATORS.map((key): Row => ({ kind: "obs", key })),
    ],
  },
  {
    group: "Economy",
    rows: ECONOMY_INDICATORS.map((key): Row => ({ kind: "obs", key })),
  },
];

function CountrySearch({
  options,
  exclude,
  onPick,
  onClose,
}: {
  options: Economy[];
  exclude: string[];
  onPick: (s: Suggestion) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const items = useMemo(() => {
    if (q.trim().length < 2) return [];
    return options
      .filter((c) => !exclude.includes(c.iso3) && matchesCountry(q, c))
      .slice(0, 8)
      .map((c) => ({ iso3: c.iso3, name: c.name }));
  }, [q, options, exclude]);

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
  const [list, setList] = useState<string[]>(() => Array.from(new Set(initial)).slice(0, MAX));
  const [adding, setAdding] = useState(false);

  const economies = useQuery(economiesQuery());
  // One request per country (fetched in parallel), cached and shared with the profile.
  const queries = useQueries({ queries: list.map((iso3) => countryIndicatorsQuery(iso3)) });

  const options = useMemo(
    () =>
      economies.data
        ? Array.from(economies.data.values()).sort((a, b) => a.name.localeCompare(b.name))
        : [],
    [economies.data],
  );

  const canAdd = list.length < MAX && options.length > 0;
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
          <span className="ml-2 hidden text-[10px] text-muted-foreground md:inline">
            {MIN}–{MAX} countries · latest observation per indicator
          </span>
        </div>
        <div className="flex items-center gap-2">
          {economies.isError && (
            <span className="text-xs text-muted-foreground">Country list unavailable</span>
          )}
          {canAdd &&
            (adding ? (
              <CountrySearch
                options={options}
                exclude={list}
                onPick={(s) => {
                  setList((cur) => (cur.includes(s.iso3) ? cur : [...cur, s.iso3].slice(0, MAX)));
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
            gridTemplateColumns: `minmax(200px,240px) repeat(${list.length}, minmax(190px,1fr))`,
          }}
        >
          {/* Header row: country chips */}
          <div className="sticky left-0 top-0 z-20 border-b border-r border-border bg-card px-4 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Indicator
          </div>
          {list.map((iso3, i) => {
            const meta = economies.data?.get(iso3);
            const q = queries[i];
            return (
              <div
                key={iso3}
                className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-r border-border bg-card px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {meta?.name ?? iso3}
                    </div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {iso3}
                      {q?.isPending ? " · loading…" : ""}
                      {q?.data && !q.data.covered ? " · no World Bank data" : ""}
                    </div>
                    {q?.isError && (
                      <button
                        onClick={() => q.refetch()}
                        className="mt-1 inline-flex items-center gap-1 text-[10px] text-foreground underline decoration-dotted"
                        title={errorMessage(q.error)}
                      >
                        <RotateCw className="size-2.5" />
                        Request failed · retry
                      </button>
                    )}
                  </div>
                </div>
                {canRemove && (
                  <button
                    onClick={() => setList((cur) => cur.filter((x) => x !== iso3))}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
                    aria-label={`Remove ${meta?.name ?? iso3}`}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {GROUPS.map(({ group, rows }) => (
            <ContentsGroup
              key={group}
              group={group}
              rows={rows}
              list={list}
              economies={economies}
              queries={queries}
            />
          ))}
        </div>
        <p className="px-5 py-4 text-[10px] text-muted-foreground">
          Source: World Bank (country API and World Development Indicators). Each cell shows the
          latest available observation and its year; years can differ between countries and
          indicators. Income groups follow the{" "}
          <a
            href={INCOME_CLASSIFICATION.url}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-dotted hover:text-foreground"
          >
            World Bank {INCOME_CLASSIFICATION.fiscalYear} classification
          </a>{" "}
          (GNI per capita {INCOME_CLASSIFICATION.gniYear}, Atlas method). Values are listed side by
          side and are not ranked.
        </p>
      </div>
    </div>
  );
}

function ContentsGroup({
  group,
  rows,
  list,
  economies,
  queries,
}: {
  group: string;
  rows: Row[];
  list: string[];
  economies: UseQueryResult<Map<string, Economy>>;
  queries: UseQueryResult<CountryIndicators>[];
}) {
  return (
    <>
      <div
        className="sticky left-0 col-span-full border-b border-border bg-surface/60 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-primary"
        style={{ gridColumn: `1 / span ${list.length + 1}` }}
      >
        {group}
      </div>
      {rows.map((row) => (
        <RowLine
          key={row.kind === "meta" ? row.label : row.key}
          row={row}
          list={list}
          economies={economies}
          queries={queries}
        />
      ))}
    </>
  );
}

function RowLine({
  row,
  list,
  economies,
  queries,
}: {
  row: Row;
  list: string[];
  economies: UseQueryResult<Map<string, Economy>>;
  queries: UseQueryResult<CountryIndicators>[];
}) {
  const label = row.kind === "meta" ? row.label : INDICATORS[row.key].label;
  const unit = row.kind === "obs" ? INDICATORS[row.key].unit : null;
  return (
    <>
      <div className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-2.5 text-xs font-medium text-muted-foreground">
        {label}
        {unit && <span className="block text-[10px] font-normal">{unit}</span>}
      </div>
      {list.map((iso3, i) => {
        const q = queries[i];
        let content: React.ReactNode;
        if (row.kind === "meta") {
          content = economies.isPending ? (
            "…"
          ) : economies.isError ? (
            <span className="text-muted-foreground">error</span>
          ) : (
            row.get(economies.data.get(iso3))
          );
        } else if (!q || q.isPending) {
          content = "…";
        } else if (q.isError) {
          content = <span className="text-muted-foreground">error</span>;
        } else {
          const obs = q.data.values[row.key];
          content = (
            <>
              <span title={formatExact(row.key, obs.value)}>{formatValue(row.key, obs.value)}</span>
              <SourceLine obs={obs} />
            </>
          );
        }
        return (
          <div
            key={iso3}
            className="border-b border-r border-border px-4 py-2.5 text-sm tabular-nums text-foreground"
          >
            {content}
          </div>
        );
      })}
    </>
  );
}
