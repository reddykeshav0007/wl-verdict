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
      className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-1"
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
                "whitespace-nowrap rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground",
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
