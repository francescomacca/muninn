import { ExternalLink, RotateCw } from "lucide-react";
import {
  INDICATORS,
  NA,
  formatExact,
  formatValue,
  type IndicatorKey,
  type Observation,
} from "@/lib/indicators";
import { errorMessage } from "@/lib/queries";

/** Value, observation year and a link to the source. A missing observation shows "n/a". */
export function ObservationStat({
  indicator,
  obs,
  label,
}: {
  indicator: IndicatorKey;
  obs: Observation;
  label?: string;
}) {
  const def = INDICATORS[indicator];
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2">
      <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
        {label ?? def.label}
      </span>
      <span
        className="mt-1 block font-mono text-sm tabular text-foreground"
        title={formatExact(indicator, obs.value)}
      >
        {formatValue(indicator, obs.value)}
      </span>
      {def.format !== "area" && (
        <span className="mt-0.5 block text-[10px] text-muted-foreground">{def.unit}</span>
      )}
      <SourceLine obs={obs} />
    </div>
  );
}

export function SourceLine({ obs }: { obs: Observation }) {
  return (
    <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
      <span className="font-mono tabular">{obs.year ?? NA}</span>
      <span aria-hidden>·</span>
      <a
        href={obs.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-0.5 underline decoration-dotted underline-offset-2 hover:text-foreground"
        title={`${obs.source} · ${obs.indicator}`}
      >
        {obs.source}
        <ExternalLink className="size-2.5" />
      </a>
    </span>
  );
}

/** A failed request: never rendered as missing data. */
export function QueryErrorBox({
  error,
  onRetry,
  what,
}: {
  error: unknown;
  onRetry: () => void;
  what: string;
}) {
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-3 text-sm text-foreground">
      <p className="font-medium">Could not load {what}.</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {errorMessage(error)}. This is a connection problem, not missing data.
      </p>
      <button
        onClick={onRetry}
        className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs hover:bg-surface-elevated"
      >
        <RotateCw className="size-3" />
        Retry
      </button>
    </div>
  );
}
