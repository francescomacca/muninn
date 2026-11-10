import { Globe2, Table2, GitCompare, Newspaper } from "lucide-react";

type Props = {
  onOpenTable: () => void;
  onOpenCompare: () => void;
  activeView: "map" | "table" | "compare" | null;
};

export function Rail({ onOpenTable, onOpenCompare, activeView }: Props) {
  const items: Array<{
    Icon: typeof Globe2;
    label: string;
    onClick?: () => void;
    active: boolean;
  }> = [
    {
      Icon: Table2,
      label: "Cheatsheet",
      onClick: onOpenTable,
      active: activeView === "table",
    },
    {
      Icon: GitCompare,
      label: "Compare",
      onClick: onOpenCompare,
      active: activeView === "compare",
    },
    { Icon: Newspaper, label: "News", active: false },
  ];

  return (
    <nav className="flex w-14 flex-col items-center gap-3 border-r border-border bg-background py-4 shrink-0">
      <div className="grid size-9 place-items-center rounded-md bg-primary/10 ring-1 ring-primary/30">
        <Globe2 className="size-4 text-primary" />
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {items.map(({ Icon, label, onClick, active }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onClick={onClick}
            className={`grid size-9 place-items-center rounded-md transition-colors ${
              active
                ? "bg-primary/15 text-primary ring-1 ring-primary/40"
                : "text-muted-foreground hover:bg-surface hover:text-foreground"
            }`}
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
    </nav>
  );
}
