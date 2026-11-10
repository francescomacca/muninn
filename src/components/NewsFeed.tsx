import { Newspaper, AlertCircle } from "lucide-react";
import type { NewsResponse } from "@/lib/news.functions";

type Props = {
  data: NewsResponse | undefined;
  loading: boolean;
};

export function NewsFeed({ data, loading }: Props) {
  return (
    <section className="border-t border-border bg-background/40 px-5 py-5">
      <div className="mb-4 flex items-center gap-2">
        <Newspaper className="size-3.5 text-primary" />
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          Recent News
        </h3>
      </div>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-md bg-surface" />
          ))}
        </div>
      )}

      {!loading && data?.error && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
          <AlertCircle className="mt-0.5 size-3.5 text-destructive" />
          <span>{data.error}</span>
        </div>
      )}

      {!loading && data && !data.error && data.items.length === 0 && (
        <p className="text-xs text-muted-foreground">No news available.</p>
      )}

      {!loading && data && data.items.length > 0 && (
        <ul className="divide-y divide-border">
          {data.items.map((n, i) => (
            <li key={i} className="group cursor-pointer space-y-1 py-3">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase">
                <span className="text-primary">{n.date}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">{n.source}</span>
                <span className="ml-auto rounded-sm bg-surface px-1.5 py-0.5 text-[9px] tracking-wider text-accent">
                  {n.category}
                </span>
              </div>
              <h4 className="text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                {n.title}
              </h4>
              <p className="text-xs leading-relaxed text-muted-foreground">{n.snippet}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
