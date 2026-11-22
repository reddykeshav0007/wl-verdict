import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group font-sans"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#4caf78]" />,
        info: <InfoIcon className="size-4 text-[#a1a1a1]" />,
        warning: <TriangleAlertIcon className="size-4 text-[#d4a359]" />,
        error: <OctagonXIcon className="size-4 text-[#e36d6d]" />,
        loading: <Loader2Icon className="size-4 animate-spin text-[#a1a1a1]" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[8px] !border !border-[#222222] !bg-[#0d0d0d] !font-sans !text-white !shadow-none",
          title: "!text-[13px] !font-medium !tracking-[-0.01em] !text-white",
          description: "!text-[12px] !text-[#a1a1a1]",
        },
      }}
      style={
        {
          "--normal-bg": "#0d0d0d",
          "--normal-text": "#ffffff",
          "--normal-border": "#222222",
          "--border-radius": "8px",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
