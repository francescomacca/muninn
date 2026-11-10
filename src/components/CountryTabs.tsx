import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { CountryInfo } from "@/lib/countries";
import type { EconomyData } from "@/lib/worldbank";

import { getAlliances } from "@/lib/alliances";
import { type CountryTrade, type TradeShare } from "@/data/trade";
import { getWorldTier, TIER_LABEL } from "@/data/world-tier";

type Tab = "geo" | "eco" | "trade";

type Props = {
  country: CountryInfo;
  economy: EconomyData | null;
  economyLoading: boolean;
  
  trade: CountryTrade | null;
  estimatedFields: Set<string>;
  estimatesLoading: boolean;
  estimatesError?: string;
  onRetryEstimates?: () => void;
  onSelectBorder?: (iso3: string) => void;
};

const fmtNumber = (n: number | null | undefined, opts?: Intl.NumberFormatOptions) =>
  n == null ? "n/a" : new Intl.NumberFormat("en-US", opts).format(n);

const fmtUSD = (n: number | null) => {
  if (n == null) return "n/a";
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)} T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)} B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(0)} M`;
  return `$${fmtNumber(n)}`;
};

const fmtPct = (n: number | null) =>
  n == null ? "n/a" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;

const fmtPctRaw = (n: number | null, digits = 1) =>
  n == null ? "n/a" : `${n.toFixed(digits)}%`;

export function CountryTabs({
  country,
  economy,
  economyLoading,
  
  trade,
  estimatedFields,
  estimatesLoading,
  estimatesError,
  onRetryEstimates,
  onSelectBorder,
}: Props) {
  const [tab, setTab] = useState<Tab>("geo");
  const alliances = getAlliances(country.iso3);
  const isEst = (k: string) => estimatedFields.has(k);

  return (
    <div>
      <nav className="sticky top-0 z-10 flex border-b border-border bg-card">
        <TabBtn active={tab === "geo"} onClick={() => setTab("geo")} label="Geo" />
        <TabBtn active={tab === "eco"} onClick={() => setTab("eco")} label="Economy" />
        <TabBtn active={tab === "trade"} onClick={() => setTab("trade")} label="Trade" />
        
      </nav>

      <div className="px-5 py-5">
        {tab === "geo" && (
          <div className="space-y-5">
            <Grid2>
              <Stat label="Region" value={country.region} />
              <Stat label="Subregion" value={country.subregion} />
              <Stat label="Capital" value={country.capital} />
              <Stat label="Area" value={`${fmtNumber(country.area)} km²`} />
            </Grid2>
            <Section title="Official languages">
              <ChipList items={country.languages.length ? country.languages : ["n/a"]} />
            </Section>
            <Section title="International alliances">
              <ChipList
                items={alliances.length ? alliances : ["No major alliance recorded"]}
                accent={alliances.length > 0}
              />
            </Section>
            <Section title="Land borders">
              {country.borders.length ? (
                <ChipList
                  items={country.borders}
                  onItemClick={(iso3) => onSelectBorder?.(iso3)}
                />
              ) : (
                <ChipList items={["Island state / no borders"]} />
              )}
            </Section>
          </div>
        )}

        {tab === "eco" && (
          <div className="space-y-5">
            {economyLoading && <Skeleton />}
            {!economyLoading && economy && (
              <>
                <Grid2>
                  <Stat label="GDP" value={fmtUSD(economy.gdp)} mono estimated={isEst("gdp")} />
                  <Stat label="GDP per capita" value={fmtUSD(economy.gdpPerCapita)} mono estimated={isEst("gdpPerCapita")} />
                  <Stat
                    label="GDP per capita (PPP)"
                    value={fmtUSD(economy.gdpPerCapitaPPP)}
                    mono
                    estimated={isEst("gdpPerCapitaPPP")}
                  />
                  <Stat
                    label="GDP growth"
                    value={fmtPct(economy.gdpGrowth)}
                    mono
                    tone={economy.gdpGrowth == null ? "neutral" : economy.gdpGrowth >= 0 ? "positive" : "negative"}
                    estimated={isEst("gdpGrowth")}
                  />
                  <Stat
                    label="Inflation"
                    value={fmtPct(economy.inflation)}
                    mono
                    tone={economy.inflation == null ? "neutral" : economy.inflation > 5 ? "negative" : "neutral"}
                    estimated={isEst("inflation")}
                  />
                  <Stat
                    label="Unemployment"
                    value={economy.unemployment == null ? "n/a" : `${economy.unemployment.toFixed(1)}%`}
                    mono
                    estimated={isEst("unemployment")}
                  />
                  <Stat
                    label="Gini index"
                    value={economy.gini == null ? "n/a" : economy.gini.toFixed(1)}
                    mono
                    tone={economy.gini == null ? "neutral" : economy.gini > 40 ? "negative" : "positive"}
                    estimated={isEst("gini")}
                  />
                  <Stat
                    label="Public debt (% GDP)"
                    value={fmtPctRaw(economy.govDebtPctGdp)}
                    mono
                    tone={
                      economy.govDebtPctGdp == null
                        ? "neutral"
                        : economy.govDebtPctGdp > 90
                          ? "negative"
                          : economy.govDebtPctGdp < 60
                            ? "positive"
                            : "neutral"
                    }
                    estimated={isEst("govDebtPctGdp")}
                  />
                  <Stat label="Currency" value={country.currencies[0] ?? "n/a"} />
                  <Stat label="World classification" value={`${getWorldTier(country.iso3)}° — ${TIER_LABEL[getWorldTier(country.iso3)]}`} />
                </Grid2>
                <SourceFooter
                  text={`Source: World Bank · latest available year ${economy.year ?? "—"}`}
                  hasEstimates={[
                    "gdp",
                    "gdpPerCapita",
                    "gdpGrowth",
                    "inflation",
                    "unemployment",
                    "gini",
                    "govDebtPctGdp",
                    "gdpPerCapitaPPP",
                  ].some(isEst)}
                  loadingEstimates={estimatesLoading}
                  error={estimatesError}
                  onRetry={onRetryEstimates}
                />
              </>
            )}
            {!economyLoading && !economy && (
              <p className="text-sm text-muted-foreground">Economic data not available.</p>
            )}
          </div>
        )}

        {tab === "trade" && (
          <div className="space-y-5">
            {economyLoading && <Skeleton />}
            {!economyLoading && economy && (
              <>
                <TradeBalance
                  exports={economy.exports}
                  imports={economy.imports}
                  tradePctGdp={economy.tradePctGdp}
                  estExp={isEst("exports")}
                  estImp={isEst("imports")}
                  estPct={isEst("tradePctGdp")}
                />
                {trade ? (
                  <>
                    <Section title="Top exports (top 5)">
                      <ShareList items={trade.topExports} accent="positive" estimated={isEst("topExports")} />
                    </Section>
                    <Section title="Top imports (top 5)">
                      <ShareList items={trade.topImports} accent="negative" estimated={isEst("topImports")} />
                    </Section>
                    <Section title="Export partners">
                      <ShareList items={trade.exportPartners} accent="primary" estimated={isEst("exportPartners")} />
                    </Section>
                    <Section title="Import partners">
                      <ShareList items={trade.importPartners} accent="primary" estimated={isEst("importPartners")} />
                    </Section>
                    <SourceFooter
                      text="Sources: World Bank · OEC / UN Comtrade (~2022-2023)"
                      hasEstimates={[
                        "exports",
                        "imports",
                        "tradePctGdp",
                        "topExports",
                        "topImports",
                        "exportPartners",
                        "importPartners",
                      ].some(isEst)}
                      loadingEstimates={estimatesLoading}
                      error={estimatesError}
                      onRetry={onRetryEstimates}
                    />
                  </>
                ) : estimatesLoading ? (
                  <p className="text-xs text-muted-foreground">Generating estimates…</p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Detailed goods and partner data not available for this country.
                    {estimatesError && (
                      <ErrorBlock error={estimatesError} onRetry={onRetryEstimates} />
                    )}
                  </p>
                )}
              </>
            )}
            {!economyLoading && !economy && (
              <p className="text-sm text-muted-foreground">Trade data not available.</p>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

function TabBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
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

function AiPill() {
  return (
    <span
      title="Estimated value, not official data"
      className="inline-flex items-center gap-0.5 rounded-sm bg-accent/15 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-accent ring-1 ring-accent/30"
    >
      <Sparkles className="size-2.5" />
      Est
    </span>
  );
}

function Stat({
  label,
  value,
  mono,
  tone = "neutral",
  estimated,
}: {
  label: string;
  value: string;
  mono?: boolean;
  tone?: "neutral" | "positive" | "negative";
  estimated?: boolean;
}) {
  const toneClass =
    tone === "positive" ? "text-positive" : tone === "negative" ? "text-negative" : "text-foreground";
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2">
      <div className="flex items-center justify-between gap-1">
        <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
        {estimated && <AiPill />}
      </div>
      <span className={`mt-1 block text-sm ${mono ? "font-mono tabular" : "font-medium"} ${toneClass}`}>
        {value}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function ChipList({
  items,
  accent,
  onItemClick,
}: {
  items: string[];
  accent?: boolean;
  onItemClick?: (item: string) => void;
}) {
  const clickable = !!onItemClick;
  const Tag = clickable ? "button" : "span";
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <Tag
          key={it}
          onClick={clickable ? () => onItemClick!(it) : undefined}
          className={`rounded-sm px-2 py-1 text-[11px] font-medium ${
            accent
              ? "bg-accent/10 text-accent ring-1 ring-accent/30"
              : clickable
                ? "bg-surface text-foreground ring-1 ring-border hover:bg-primary/10 hover:text-primary cursor-pointer transition-colors"
                : "bg-surface text-foreground ring-1 ring-border"
          }`}
        >
          {it}
        </Tag>
      ))}
    </div>
  );
}


function TradeBalance({
  exports: exp,
  imports: imp,
  tradePctGdp,
  estExp,
  estImp,
  estPct,
}: {
  exports: number | null;
  imports: number | null;
  tradePctGdp: number | null;
  estExp?: boolean;
  estImp?: boolean;
  estPct?: boolean;
}) {
  const balance = exp != null && imp != null ? exp - imp : null;
  const status =
    balance == null
      ? "Trade balance unavailable"
      : balance > 0
        ? "Net exporter"
        : balance < 0
          ? "Net importer"
          : "Balanced trade";

  return (
    <div className="space-y-3">
      <div className="rounded-lg border-l-2 border-primary bg-surface px-4 py-3">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Trade balance</span>
        <p className="mt-1 text-sm font-medium text-foreground">{status}</p>
      </div>
      <Grid2>
        <Stat label="Total exports" value={fmtUSD(exp)} mono tone="positive" estimated={estExp} />
        <Stat label="Total imports" value={fmtUSD(imp)} mono tone="negative" estimated={estImp} />
        <Stat
          label="Trade balance"
          value={fmtUSD(balance)}
          mono
          tone={balance == null ? "neutral" : balance >= 0 ? "positive" : "negative"}
          estimated={estExp || estImp}
        />
        <Stat label="Openness (% GDP)" value={fmtPctRaw(tradePctGdp, 0)} mono estimated={estPct} />
      </Grid2>
    </div>
  );
}

function ShareList({
  items,
  accent = "primary",
  estimated,
}: {
  items: TradeShare[];
  accent?: "primary" | "positive" | "negative";
  estimated?: boolean;
}) {
  const barColor =
    accent === "positive" ? "bg-positive" : accent === "negative" ? "bg-negative" : "bg-primary";
  const max = Math.max(...items.map((i) => i.share), 1);
  return (
    <div className="space-y-2">
      {estimated && (
        <div className="flex items-center gap-1.5">
          <AiPill />
          <span className="text-[10px] text-muted-foreground">Estimated values</span>
        </div>
      )}
      <ul className="space-y-2">
        {items.map((it) => {
          const pct = (it.share / max) * 100;
          return (
            <li key={it.name}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate text-foreground">{it.name}</span>
                <span className="font-mono tabular text-muted-foreground">{it.share.toFixed(1)}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-surface-elevated">
                <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SourceFooter({
  text,
  hasEstimates,
  loadingEstimates,
  error,
  onRetry,
}: {
  text: string;
  hasEstimates: boolean;
  loadingEstimates: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{text}</p>
      {loadingEstimates && (
        <p className="text-[10px] text-muted-foreground">Filling gaps with estimates…</p>
      )}
      {hasEstimates && (
        <p className="text-[10px] text-muted-foreground">
          Values marked <span className="font-bold text-accent">AI</span> are estimates — treat as indicative.
        </p>
      )}
      {error && !loadingEstimates && <ErrorBlock error={error} onRetry={onRetry} />}
    </div>
  );
}

function ErrorBlock({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div className="mt-2 flex items-start justify-between gap-2 rounded-md border border-negative/30 bg-negative/10 px-2.5 py-1.5">
      <span className="text-[10px] text-negative">AI fill failed: {error}</span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-negative underline-offset-2 hover:underline"
        >
          Retry
        </button>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-md bg-surface" />
      ))}
    </div>
  );
}
