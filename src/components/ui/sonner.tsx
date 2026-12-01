import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group font-sans"
      icons={{
        success: <CircleCheckIcon className="size-4 text-win" />,
        info: <InfoIcon className="size-4 text-foreground" />,
        warning: <TriangleAlertIcon className="size-4 text-ochre" />,
        error: <OctagonXIcon className="size-4 text-lose" />,
        loading: <Loader2Icon className="size-4 animate-spin text-muted-foreground" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-lg !border !border-border !bg-background !font-sans !text-foreground !shadow-[0_12px_32px_-8px_rgba(0,0,0,0.08)]",
          title: "!text-[13px] !font-medium !tracking-[-0.005em]",
          description: "!text-[12px] !text-muted-foreground",
        },
      }}
      style={
        {
          "--normal-bg": "#ffffff",
          "--normal-text": "#111111",
          "--normal-border": "#e5e5e7",
          "--border-radius": "8px",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
