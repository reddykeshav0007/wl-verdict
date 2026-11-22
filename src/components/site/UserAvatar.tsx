import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "size-6 text-[9px]",
  sm: "size-8 text-[11px]",
  md: "size-10 text-xs",
  lg: "size-16 text-lg",
} as const;

export function UserAvatar({
  name,
  image,
  size = "sm",
  className,
}: {
  name: string;
  image?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt=""
        loading="lazy"
        className={cn(
          "shrink-0 rounded-full border border-[#222222] bg-[#080808] object-cover",
          SIZES[size],
          className,
        )}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full border border-[#222222] bg-[#111111] font-medium tracking-wide text-[#a1a1a1]",
        SIZES[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
