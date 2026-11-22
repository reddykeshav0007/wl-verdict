import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-[13px] font-medium tracking-[-0.01em] transition-[background-color,border-color,color,opacity,transform] duration-150 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black aria-invalid:ring-lose/30",
  {
    variants: {
      variant: {
        default:
          "border border-white bg-white text-black hover:bg-[#e5e5e5] hover:border-[#e5e5e5] active:scale-[0.99]",
        destructive:
          "border border-[#e36d6d]/50 bg-[#261515] text-[#e36d6d] hover:bg-[#e36d6d] hover:text-black active:scale-[0.99]",
        outline:
          "border border-[#222222] bg-black text-white hover:border-[#383838] hover:bg-[#111111] active:scale-[0.99]",
        secondary:
          "border border-[#222222] bg-[#111111] text-white hover:bg-[#181818] hover:border-[#383838] active:scale-[0.99]",
        ghost:
          "border border-transparent text-[#a1a1a1] hover:bg-[#111111] hover:text-white",
        link: "text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3.5",
        sm: "h-8 gap-1.5 px-3 text-[12px] has-[>svg]:px-2.5",
        lg: "h-11 px-5 text-[14px] has-[>svg]:px-4.5",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
