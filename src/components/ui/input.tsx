import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-white placeholder:text-[#525252] selection:bg-white selection:text-black h-10 w-full min-w-0 rounded-[6px] border border-[#222222] bg-black px-3.5 py-2 text-[14px] text-white transition-[border-color,background-color] duration-150 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45",
        "hover:border-[#383838] focus-visible:border-[#737373] focus-visible:ring-0",
        "aria-invalid:border-[#e36d6d]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
