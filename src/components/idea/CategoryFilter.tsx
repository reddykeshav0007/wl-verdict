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
      <div className="flex w-max items-center gap-1">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={active}
              className={cn(
                "whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] transition-colors duration-200",
                active
                  ? "border-foreground/20 bg-foreground text-background"
                  : "border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground",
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
