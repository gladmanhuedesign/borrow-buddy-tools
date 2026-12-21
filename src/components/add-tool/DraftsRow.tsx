import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { deleteDraft } from "@/hooks/useToolDrafts";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@/lib/router-compat";
import type { ToolDraftRow } from "@/types/toolDraft";

const note = (draft: ToolDraftRow) =>
  draft.status === "checking"
    ? "Still being checked"
    : draft.status === "failed"
      ? "Photo couldn't be read"
      : !draft.name
        ? "Needs a name"
        : "Not saved yet";

/** My Tools: tools that were photographed but not yet reviewed. Only their owner ever sees them. */
export const DraftsRow = () => {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [toDelete, setToDelete] = useState<ToolDraftRow | null>(null);
  const queryKey = ["tool-drafts", currentUser?.id];

  const { data: drafts = [] } = useQuery({
    queryKey,
    enabled: !!currentUser,
    queryFn: async (): Promise<ToolDraftRow[]> => {
      const { data, error } = await supabase.from("tool_drafts").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (drafts.length === 0) return null;

  const confirmDelete = async () => {
    if (!toDelete) return;
    const ok = await deleteDraft(toDelete);
    setToDelete(null);
    if (ok) await queryClient.invalidateQueries({ queryKey });
    else toast({ title: "Couldn't delete the draft", description: "Please try again.", variant: "destructive" });
  };

  return (
    <section aria-labelledby="drafts-heading" className="space-y-3">
      <div>
        <h2 id="drafts-heading" className="text-lg font-extrabold">
          Drafts · {drafts.length}
        </h2>
        <p className="text-sm text-muted-foreground">Only you can see these. Review one to add it to your tools.</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {drafts.map((draft) => (
          <li
            key={draft.id}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-3xl bg-card p-3 shadow-card"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted text-muted-foreground">
              {draft.image_url ? (
                <img src={draft.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <Camera className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold">{draft.name || "Not named yet"}</p>
              <p className="truncate text-sm text-muted-foreground">{note(draft)}</p>
            </div>
            <Button asChild variant="secondary" size="sm" className="h-11">
              <Link to={`/tools/add?draft=${draft.id}`} aria-label={`Review ${draft.name || "draft"}`}>
                Review
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-full"
              aria-label={`Delete draft ${draft.name || ""}`.trim()}
              onClick={() => setToDelete(draft)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              The draft{toDelete?.name ? ` "${toDelete.name}"` : ""} and its photo are removed for good. This can't be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()}>Delete draft</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
