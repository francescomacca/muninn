import type { ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { getM49, UN_M49_SOURCE } from "@/data/un-m49";
import type { Economy } from "@/lib/countries";
import { NA } from "@/lib/indicators";
import {
  wikidataBordersQuery,
  wikidataCurrenciesQuery,
  wikidataEntitiesQuery,
  wikidataLanguagesQuery,
} from "@/lib/queries";
import {
  WIKIDATA,
  entityUrl,
  propertyUrl,
  type BorderType,
  type EntityMapping,
  type WdNeighbour,
} from "@/lib/wikidata";
import { QueryErrorBox } from "./Observation";

type Props = {
  iso3: string;
  economies: Map<string, Economy> | undefined;
  onSelectCountry?: (iso3: string, name: string) => void;
};

/** Sub-region (UN M49) and the Wikidata fields of the Geo tab. */
export function GeoMetadata({ iso3, economies, onSelectCountry }: Props) {
  const entities = useQuery(wikidataEntitiesQuery());
  const languages = useQuery(wikidataLanguagesQuery());
  const currencies = useQuery(wikidataCurrenciesQuery());
  const borders = useQuery(wikidataBordersQuery());
  const entity = entities.data?.get(iso3) ?? null;
  const qid = entity?.status === "mapped" ? entity.qid : null;

  return (
    <div className="space-y-5">
      <SubRegion iso3={iso3} />

      {entities.isPending ? (
        <Pulse />
      ) : entities.isError ? (
        <QueryErrorBox
          what="Wikidata metadata"
          error={entities.error}
          // When Wikidata is unreachable every dataset failed: retry all of them.
          onRetry={() =>
            [entities, languages, currencies, borders].forEach((q) => q.isError && q.refetch())
          }
        />
      ) : (
        <>
          <EntityLine iso3={iso3} entity={entity} />

          <WikidataField title="Official languages" pid="P37" qid={qid} query={languages}>
            {(list) => (
              <ChipList>
                {list.map((l) => (
                  <ItemChip
                    key={l.qid}
                    href={l.url}
                    title={`${l.qid} · ISO 639-3: ${l.iso639_3 ?? NA}`}
                  >
                    {l.label}
                    {l.iso639_1 && <Code>{l.iso639_1}</Code>}
                    {l.appliesTo.length > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {l.appliesTo.map((s) => s.label).join(", ")}
                      </span>
                    )}
                  </ItemChip>
                ))}
              </ChipList>
            )}
          </WikidataField>

          <WikidataField title="Currencies" pid="P38" qid={qid} query={currencies}>
            {(list) => (
              <ChipList>
                {list.map((c) => (
                  <ItemChip key={c.qid} href={c.url} title={c.qid}>
                    {c.label}
                    {c.iso4217 && <Code>{c.iso4217}</Code>}
                  </ItemChip>
                ))}
              </ChipList>
            )}
          </WikidataField>

          <WikidataField title="Shares a border with" pid="P47" qid={qid} query={borders}>
            {(list) => (
              <Borders list={list} economies={economies} onSelectCountry={onSelectCountry} />
            )}
          </WikidataField>
        </>
      )}
    </div>
  );
}

function SubRegion({ iso3 }: { iso3: string }) {
  const m49 = getM49(iso3);
  const sub = m49?.subRegion
    ? m49.intermediateRegion
      ? `${m49.subRegion} › ${m49.intermediateRegion}`
      : m49.subRegion
    : NA;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Subregion (UN M49)" value={sub} />
        <Stat label="Region (UN M49)" value={m49?.region ?? NA} />
      </div>
      <Footer>
        {m49 ? `M49 code ${m49.m49} · ` : "Not listed in UN M49 · "}
        <SourceLink href={UN_M49_SOURCE.url}>{UN_M49_SOURCE.name}</SourceLink>, retrieved{" "}
        {UN_M49_SOURCE.retrieved}
      </Footer>
    </div>
  );
}

function EntityLine({ iso3, entity }: { iso3: string; entity: EntityMapping | null }) {
  if (!entity) {
    return (
      <Footer>
        Wikidata: no entity carries ISO 3166-1 alpha-3 code {iso3}, so languages, currencies and
        borders are n/a.
      </Footer>
    );
  }
  if (entity.status === "ambiguous") {
    return (
      <Footer>
        Wikidata: code {iso3} is held by several entities (
        {entity.candidates.map((c, i) => (
          <span key={c.qid}>
            {i > 0 && ", "}
            <SourceLink href={c.url}>
              {c.label} ({c.qid})
            </SourceLink>
          </span>
        ))}
        ). Muninn does not pick one, so the fields below are n/a.
      </Footer>
    );
  }
  return (
    <Footer>
      Wikidata entity:{" "}
      <SourceLink href={entity.url}>
        {entity.label} ({entity.qid})
      </SourceLink>
    </Footer>
  );
}

function WikidataField<T>({
  title,
  pid,
  qid,
  query,
  children,
}: {
  title: string;
  pid: string;
  qid: string | null;
  query: UseQueryResult<Map<string, T[]>>;
  children: (list: T[]) => ReactNode;
}) {
  let body: ReactNode;
  if (!qid) body = <Value>{NA}</Value>;
  else if (query.isPending) body = <Pulse />;
  else if (query.isError)
    body = (
      <QueryErrorBox
        what={title.toLowerCase()}
        error={query.error}
        onRetry={() => query.refetch()}
      />
    );
  else {
    const list = query.data.get(qid) ?? [];
    body = list.length ? children(list) : <Value>{NA}</Value>;
  }
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </h3>
      {body}
      <Footer>
        <SourceLink href={qid ? `${entityUrl(qid)}#${pid}` : propertyUrl(pid)}>
          {WIKIDATA}
        </SourceLink>{" "}
        · property <SourceLink href={propertyUrl(pid)}>{pid}</SourceLink>
        {pid === "P47" && " (land or water)"}
      </Footer>
    </section>
  );
}

const BORDER_GROUPS: { type: BorderType; label: string }[] = [
  { type: "land", label: "Land border" },
  { type: "maritime", label: "Maritime boundary only" },
  { type: "unspecified", label: "Border type not recorded" },
];

function Borders({
  list,
  economies,
  onSelectCountry,
}: {
  list: WdNeighbour[];
  economies: Map<string, Economy> | undefined;
  onSelectCountry?: (iso3: string, name: string) => void;
}) {
  return (
    <div className="space-y-2">
      {BORDER_GROUPS.map(({ type, label }) => {
        const items = list.filter((n) => n.borderType === type);
        if (!items.length) return null;
        return (
          <div key={type}>
            <span className="mb-1 block text-[10px] text-muted-foreground">{label}</span>
            <ChipList>
              {items.map((n) => {
                const known = economies?.get(n.iso3);
                return known && onSelectCountry ? (
                  <button
                    key={n.qid}
                    onClick={() => onSelectCountry(n.iso3, known.name)}
                    title={`Open ${known.name} · ${n.qid}`}
                    className="cursor-pointer rounded-sm bg-surface px-2 py-1 text-[11px] font-medium text-foreground ring-1 ring-border transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    {known.name}
                  </button>
                ) : (
                  <ItemChip key={n.qid} href={n.url} title={`${n.qid} · ${n.iso3}`}>
                    {n.label}
                  </ItemChip>
                );
              })}
            </ChipList>
          </div>
        );
      })}
    </div>
  );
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

function ChipList({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-1.5">{children}</div>;
}

function ItemChip({ href, title, children }: { href: string; title: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={title}
      className="rounded-sm bg-surface px-2 py-1 text-[11px] font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-elevated"
    >
      {children}
    </a>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <span className="ml-1 font-mono text-[10px] text-muted-foreground">{children}</span>;
}

function Value({ children }: { children: ReactNode }) {
  return <span className="text-sm font-medium text-foreground">{children}</span>;
}

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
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

function Footer({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[10px] text-muted-foreground">{children}</p>;
}

function Pulse() {
  return <div className="h-10 animate-pulse rounded-md bg-surface" />;
}
