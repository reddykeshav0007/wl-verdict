import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, notifyLedgerChanged } from "@/lib/api";
import { CATEGORIES, type Category } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { Loader2, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export type EditableIdea = {
  _id: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  websiteUrl?: string;
};

export function EditIdeaDialog({ idea }: { idea: EditableIdea }) {
  const { getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(idea.title);
  const [shortDescription, setShortDescription] = useState(
    idea.shortDescription,
  );
  const [description, setDescription] = useState(idea.description);
  const [category, setCategory] = useState<Category>(
    idea.category as Category,
  );
  const [websiteUrl, setWebsiteUrl] = useState(idea.websiteUrl ?? "");
  const [pending, setPending] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setTitle(idea.title);
      setShortDescription(idea.shortDescription);
      setDescription(idea.description);
      setCategory(idea.category as Category);
      setWebsiteUrl(idea.websiteUrl ?? "");
    }
    setOpen(next);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await apiJson(`/api/ideas/${idea._id}`, {
        method: "PATCH",
        getToken,
        body: {
          title,
          shortDescription,
          description,
          category,
          websiteUrl,
        },
      });
      notifyLedgerChanged();
      toast.success("Idea updated.");
      setOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update this idea.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="size-3" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Edit entry
          </p>
          <DialogTitle className="text-[22px] font-semibold tracking-[-0.02em]">
            Edit your idea
          </DialogTitle>
          <DialogDescription>
            Votes and comments stay attached. The link to this idea does not
            change.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="mt-2 space-y-5">
          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor={`edit-title-${idea._id}`}
                className="text-[13px] font-medium text-white"
              >
                Idea name
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[#737373]">
                {title.length}/100
              </span>
            </div>
            <Input
              id={`edit-title-${idea._id}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              className="mt-2"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor={`edit-pitch-${idea._id}`}
                className="text-[13px] font-medium text-white"
              >
                Short pitch
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[#737373]">
                {shortDescription.length}/200
              </span>
            </div>
            <Textarea
              id={`edit-pitch-${idea._id}`}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              maxLength={200}
              rows={2}
              className="mt-2 min-h-16 resize-none"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor={`edit-description-${idea._id}`}
                className="text-[13px] font-medium text-white"
              >
                Full description
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[#737373]">
                {description.length}/2500
              </span>
            </div>
            <Textarea
              id={`edit-description-${idea._id}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2500}
              rows={8}
              className="mt-2 min-h-40 resize-y leading-relaxed"
            />
          </div>

          <div>
            <span className="text-[13px] font-medium text-white">Category</span>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Category">
              {CATEGORIES.map((option) => {
                const active = category === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(option)}
                    className={cn(
                      "rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                      active
                        ? "border-white bg-white text-black"
                        : "border-[#222222] bg-black text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor={`edit-url-${idea._id}`}
              className="text-[13px] font-medium text-white"
            >
              Website{" "}
              <span className="font-normal text-[#737373]">(optional)</span>
            </label>
            <Input
              id={`edit-url-${idea._id}`}
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
              placeholder="https://"
              className="mt-2"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#181818] pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-3.5 animate-spin" />}
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
