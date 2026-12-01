import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { apiJson } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Flag, Loader2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

const REASONS = [
  { value: "spam", label: "Spam or promotion" },
  { value: "harassment", label: "Harassment or abuse" },
  { value: "misleading", label: "Misleading or false" },
  { value: "off-topic", label: "Off-topic" },
  { value: "other", label: "Something else" },
];

export function ReportDialog({
  targetType,
  targetId,
  label = "Report",
}: {
  targetType: "idea" | "comment" | "user";
  targetId: string;
  label?: string;
}) {
  const { isAuthenticated, getToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [pending, setPending] = useState(false);

  const handleOpen = (next: boolean) => {
    if (next && !isAuthenticated) {
      navigate(
        `/auth?returnTo=${encodeURIComponent(location.pathname + location.search)}`,
      );
      return;
    }
    setOpen(next);
  };

  const submit = async () => {
    setPending(true);
    try {
      await apiJson("/api/reports", {
        method: "POST",
        getToken,
        body: {
          targetType,
          targetId,
          reason,
          details: details.trim() || undefined,
        },
      });
      toast.success("Report submitted to moderation.");
      setOpen(false);
      setDetails("");
      setReason("spam");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not send that report.",
      );
    } finally {
      setPending(false);
    }
  };

  const targetNoun =
    targetType === "idea"
      ? "this idea"
      : targetType === "comment"
        ? "this comment"
        : "this account";

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <Flag className="size-3.5" aria-hidden="true" />
          {label}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-semibold tracking-[-0.02em]">
            Report {targetNoun}
          </DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong. Reports are private and reviewed by a moderator.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-1 grid gap-1.5" role="group" aria-label="Report reason">
          {REASONS.map((option) => {
            const active = reason === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setReason(option.value)}
                className={cn(
                  "flex items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-[13.5px] transition-colors",
                  active
                    ? "border-foreground/30 bg-surface-subtle font-medium text-foreground"
                    : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                )}
              >
                {option.label}
                <span
                  className={cn(
                    "size-2.5 rounded-full border",
                    active ? "border-foreground bg-foreground" : "border-input",
                  )}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="mt-2">
          <label
            htmlFor={`report-details-${targetType}-${targetId}`}
            className="text-[13px] font-medium text-foreground"
          >
            Details <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id={`report-details-${targetType}-${targetId}`}
            value={details}
            maxLength={500}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Anything a moderator should know."
            className="mt-2 min-h-20 resize-none text-[13.5px]"
          />
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button
            variant="ghost"
            className="h-9 text-muted-foreground"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            className="h-9 gap-1.5"
            onClick={submit}
            disabled={pending}
          >
            {pending && <Loader2 className="size-3.5 animate-spin" />}
            Send report
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
