import { useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import type { Economy } from "@/lib/countries";
import { INCOME_CLASSIFICATION, countryMetaUrl, type CountryIndicators } from "@/lib/worldbank";
import { ECONOMY_INDICATORS, NA, formatValue, type IndicatorKey } from "@/lib/indicators";

import { COVERED_ORGANIZATIONS, MEMBERSHIPS_CHECKED, getMemberships } from "@/lib/alliances";
import { type CountryTrade, type TradeShare } from "@/data/trade";
import { ObservationStat, QueryErrorBox, SourceLine } from "./Observation";
import { GeoMetadata } from "./GeoMetadata";

type Tab = "geo" | "eco" | "trade";

type Props = {
  iso3: string;
  meta: Economy | null;
  economies: UseQueryResult<Map<string, Economy>>;
  indicators: UseQueryResult<CountryIndicators>;
  trade: CountryTrade | null;
  onSelectCountry?: (iso3: string, name: string) => void;
};

// Economy tab order: the nine core indicators, with PPP shown next to nominal per capita.
const ECONOMY_TAB: IndicatorKey[] = ECONOMY_INDICATORS.flatMap((k) =>
  k === "gdpPerCapita" ? [k, "gdpPerCapitaPPP" as const] : [k],
);

export function CountryTabs({ iso3, meta, economies, indicators, trade, onSelectCountry }: Props) {
  const [tab, setTab] = useState<Tab>("geo");
  const memberships = getMemberships(iso3);
  const data = indicators.data;
  const notCovered = data && !data.covered;

  return (
    <div>
      <nav className="sticky top-0 z-10 flex border-b border-border bg-card">
        <TabBtn active={tab === "geo"} onClick={() => setTab("geo")} label="Geo" />
        <TabBtn active={tab === "eco"} onClick={() => setTab("eco")} label="Economy" />
        <TabBtn active={tab === "trade"} onClick={() => setTab("trade")} label="Trade" />
      </nav>

      <div className="px-5 py-5">
        {notCovered && (
          <p className="mb-4 rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted-foreground">
            The World Bank publishes no data for this territory, so every value is n/a.
          </p>
        )}

        {tab === "geo" && (
          <div className="space-y-5">
            {economies.isPending ? (
              <Skeleton rows={2} />
            ) : economies.isError ? (
              <QueryErrorBox
                what="country details"
                error={economies.error}
                onRetry={() => economies.refetch()}
              />
            ) : (
              <div>
                <Grid2>
                  <Stat label="Capital" value={meta?.capital ?? NA} />
                  <Stat label="Region (World Bank)" value={meta?.region ?? NA} />
                  <Stat
                    label={`Income group (${INCOME_CLASSIFICATION.fiscalYear})`}
                    value={meta?.incomeLevel ?? NA}
                  />
                </Grid2>
                <SourceFooter>
                  Name, capital and region:{" "}
                  <SourceLink href={countryMetaUrl(meta?.iso2)}>World Bank country API</SourceLink>.
                  Income group:{" "}
                  <SourceLink href={INCOME_CLASSIFICATION.url}>
                    World Bank {INCOME_CLASSIFICATION.fiscalYear} classification
                  </SourceLink>{" "}
                  (GNI per capita {INCOME_CLASSIFICATION.gniYear}, Atlas method).
                </SourceFooter>
              </div>
            )}

            {indicators.isPending ? (
              <Skeleton rows={2} />
            ) : indicators.isError ? (
              <QueryErrorBox
                what="population and area"
                error={indicators.error}
                onRetry={() => indicators.refetch()}
              />
            ) : (
              <Grid2>
                <ObservationStat indicator="population" obs={indicators.data.values.population} />
                <ObservationStat indicator="surfaceArea" obs={indicators.data.values.surfaceArea} />
              </Grid2>
            )}

            <GeoMetadata iso3={iso3} economies={economies.data} onSelectCountry={onSelectCountry} />

            <Section title="International organizations">
              {memberships.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {memberships.map((m) => (
                    <a
                      key={m.label}
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-sm bg-surface px-2 py-1 text-[11px] font-medium text-foreground ring-1 ring-border hover:bg-surface-elevated"
                    >
                      {m.label}
                      <ExternalLink className="size-2.5 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Not a member of the organizations covered here ({COVERED_ORGANIZATIONS.join(", ")}
                  ).
                </p>
              )}
              <SourceFooter>
                Membership as listed on each organization&apos;s official website (links above),
                checked {MEMBERSHIPS_CHECKED}. Covers {COVERED_ORGANIZATIONS.join(", ")} only.
              </SourceFooter>
            </Section>
          </div>
        )}

        {tab === "eco" && (
          <div className="space-y-5">
            {indicators.isPending && <Skeleton rows={6} />}
            {indicators.isError && (
              <QueryErrorBox
                what="economic indicators"
                error={indicators.error}
                onRetry={() => indicators.refetch()}
              />
            )}
            {data && (
              <>
                <Grid2>
                  {ECONOMY_TAB.map((k) => (
                    <ObservationStat key={k} indicator={k} obs={data.values[k]} />
                  ))}
                </Grid2>
                <SourceFooter>
                  Source: World Bank, World Development Indicators. Each value is the latest
                  available observation; years differ between indicators.
                </SourceFooter>
              </>
            )}
          </div>
        )}

        {tab === "trade" && (
          <div className="space-y-5">
            {indicators.isPending && <Skeleton rows={4} />}
            {indicators.isError && (
              <QueryErrorBox
                what="trade indicators"
                error={indicators.error}
                onRetry={() => indicators.refetch()}
              />
            )}
            {data && <TradeBalance data={data} />}
            {trade ? (
              <>
                <Section title="Top exports (top 5)">
                  <ShareList items={trade.topExports} />
                </Section>
                <Section title="Top imports (top 5)">
                  <ShareList items={trade.topImports} />
                </Section>
                <Section title="Export partners">
                  <ShareList items={trade.exportPartners} />
                </Section>
                <Section title="Import partners">
                  <ShareList items={trade.importPartners} />
                </Section>
                <SourceFooter>Products and partners: OEC / UN Comtrade (~2022-2023)</SourceFooter>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Detailed goods and partner data not available for this country.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 px-2 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${
        active
          ? "border-b-2 border-primary text-primary"
          : "border-b-2 border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function Grid2({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2">
      <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <span className="mt-1 block text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function TradeBalance({ data }: { data: CountryIndicators }) {
  const exp = data.values.exportsUsd;
  const imp = data.values.importsUsd;
  // A balance is only meaningful when both flows refer to the same year.
  const sameYear = exp.value != null && imp.value != null && exp.year === imp.year;
  const balance = sameYear ? exp.value! - imp.value! : null;
  const status =
    balance == null
      ? exp.value != null && imp.value != null
        ? "Exports and imports refer to different years"
        : "Trade balance unavailable"
      : balance > 0
        ? `Exports exceed imports (${exp.year})`
        : balance < 0
          ? `Imports exceed exports (${exp.year})`
          : `Exports equal imports (${exp.year})`;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border-l-2 border-primary bg-surface px-4 py-3">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Trade balance (goods and services)
        </span>
        <p className="mt-1 text-sm font-medium text-foreground">{status}</p>
        {balance != null && (
          <p className="mt-0.5 font-mono text-sm tabular text-foreground">
            {formatValue("exportsUsd", balance)}
          </p>
        )}
        {balance != null && <SourceLine obs={exp} />}
      </div>
      <Grid2>
        <ObservationStat indicator="exportsUsd" obs={exp} label="Total exports" />
        <ObservationStat indicator="importsUsd" obs={imp} label="Total imports" />
        <ObservationStat indicator="tradePctGdp" obs={data.values.tradePctGdp} />
      </Grid2>
    </div>
  );
}

function ShareList({ items }: { items: TradeShare[] }) {
  const max = Math.max(...items.map((i) => i.share), 1);
  return (
    <ul className="space-y-2">
      {items.map((it) => {
        const pct = (it.share / max) * 100;
        return (
          <li key={it.name}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate text-foreground">{it.name}</span>
              <span className="font-mono tabular text-muted-foreground">
                {it.share.toFixed(1)}%
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-0.5 underline decoration-dotted underline-offset-2 hover:text-foreground"
    >
      {children}
      <ExternalLink className="size-2.5" />
    </a>
  );
}

function SourceFooter({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-[10px] text-muted-foreground">{children}</p>;
}

function Skeleton({ rows }: { rows: number }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-md bg-surface" />
      ))}
    </div>
  );
}
