import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-[6px] border border-[#222222] bg-black px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#525252] selection:bg-white selection:text-black transition-[border-color,background-color] duration-150 outline-none hover:border-[#383838] focus-visible:border-[#737373] focus-visible:ring-0 aria-invalid:border-[#e36d6d] disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
