import { CATEGORIES, type Category } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function CategoryFilter({
  value,
  onChange,
}: {
  value: Category | null;
  onChange: (category: Category | null) => void;
}) {
  const options: { label: string; value: Category | null }[] = [
    { label: "All", value: null },
    ...CATEGORIES.map((category) => ({ label: category, value: category })),
  ];

  return (
    <div
      className="relative -mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-label="Filter by category"
    >
      <div className="flex w-max items-center gap-1.5">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={active}
              className={cn(
                "whitespace-nowrap border px-2.5 py-[5px] text-[10.5px] font-medium uppercase tracking-[0.1em] transition-colors duration-200",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border/80 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
