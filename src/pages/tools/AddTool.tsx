import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AddToolsChoices, useAddTools } from "@/components/add-tool/AddToolsSheet";
import { CheckingQueue } from "@/components/add-tool/CheckingQueue";
import { DoneScreen } from "@/components/add-tool/DoneScreen";
import { ReviewCard } from "@/components/add-tool/ReviewCard";
import { ShotTray } from "@/components/add-tool/ShotTray";
import type { GroupOption } from "@/components/add-tool/VisibilityPicker";
import { usePageHeader } from "@/components/layout/page-header-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { addManual, dismiss, loadBatch, loadDraft, useDraftItems } from "@/hooks/useToolDrafts";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { isChecking } from "@/types/toolDraft";
import type { CategoryOption } from "@/utils/draftRules";

type View = "tray" | "queue" | "review" | "done";

/**
 * The add-tool flow. The address says where the person is, so a refresh comes back to the
 * same batch: ?batch=…&view=tray|queue|review, ?draft=… for one stored draft, ?manual=1 for a blank card.
 */
const AddTool = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { open, takePhoto } = useAddTools();
  const [params, setParams] = useSearchParams();
  const batchId = params.get("batch");
  const draftId = params.get("draft");
  const manual = params.get("manual");
  const view = params.get("view");
  const all = useDraftItems();
  const [loaded, setLoaded] = useState(false);
  const [currentKey, setCurrentKey] = useState<string | null>(null);

  usePageHeader({ kicker: "My Tools", title: "Add tools" });

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    const finish = () => !cancelled && setLoaded(true);
    if (draftId) void loadDraft(draftId).then(finish, finish);
    else if (batchId) void loadBatch(batchId).then(finish, finish);
    else finish();
    return () => {
      cancelled = true;
    };
  }, [batchId, draftId]);

  // "Add without a photo": a blank card in a batch of its own.
  useEffect(() => {
    if (!manual || batchId || draftId) return;
    const id = crypto.randomUUID();
    addManual(id);
    setParams({ batch: id, view: "review" }, { replace: true });
  }, [manual, batchId, draftId, setParams]);

  const { data: categories = [] } = useQuery({
    queryKey: ["tool-categories"],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<CategoryOption[]> => {
      const { data, error } = await supabase.from("tool_categories").select("id, name").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["my-groups", currentUser?.id],
    enabled: !!currentUser,
    queryFn: async (): Promise<GroupOption[]> => {
      const { data, error } = await supabase
        .from("group_members")
        .select("groups ( id, name )")
        .eq("user_id", currentUser?.id ?? "");
      if (error) throw error;
      return (data ?? [])
        .map((row) => row.groups)
        .filter((group): group is GroupOption => !!group)
        .sort((a, b) => a.name.localeCompare(b.name));
    },
  });

  const items = draftId
    ? all.filter((item) => item.draft?.id === draftId)
    : batchId
      ? all.filter((item) => item.batchId === batchId)
      : [];
  const real = items.filter((item) => item.stage !== "error");
  const openItems = real.filter((item) => item.outcome === "open");

  const goTo = (next: View) => {
    if (batchId) setParams({ batch: batchId, view: next }, { replace: true });
  };

  if (items.length === 0) {
    if (!loaded || (manual && !batchId)) {
      return (
        <div className="mx-auto max-w-xl space-y-3" aria-busy="true">
          <span className="sr-only">Loading…</span>
          <Skeleton className="h-56 w-full rounded-[28px]" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl space-y-4">
        {(batchId || draftId) && (
          <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-card">
            {draftId
              ? "That draft is no longer there. It may already have been saved or deleted."
              : "There is nothing left to review here. Tools you skipped are kept as drafts in My Tools."}
          </p>
        )}
        <p className="text-muted-foreground">One at a time or a whole shelf. You check every tool before it's saved.</p>
        <AddToolsChoices />
      </div>
    );
  }

  const shown: View =
    real.length > 0 && openItems.length === 0
      ? "done"
      : view === "tray" && !draftId
        ? "tray"
        : real.length === 0
          ? "queue"
          : view === "queue" && !draftId
            ? "queue"
            : view === "review" || real.length === 1
              ? "review"
              : "queue";

  if (shown === "done") return <DoneScreen items={real} onAddMore={open} />;

  if (shown === "tray") {
    return (
      <ShotTray
        items={real}
        onTakeAnother={() => takePhoto(batchId ?? undefined)}
        onDone={() => goTo(real.length > 1 ? "queue" : "review")}
      />
    );
  }

  if (shown === "queue") {
    return (
      <CheckingQueue
        items={items}
        onStart={() => goTo("review")}
        onTakeAnother={() => takePhoto(batchId ?? undefined)}
        onDismiss={dismiss}
      />
    );
  }

  // Review: stay on the chosen card; otherwise the first one that is ready, else the first still being checked.
  const current =
    openItems.find((item) => item.key === currentKey) ??
    openItems.find((item) => !isChecking(item)) ??
    openItems[0];
  if (!current) return null;

  return (
    <ReviewCard
      key={current.key}
      item={current}
      position={real.length - openItems.length + 1}
      total={real.length}
      isLast={openItems.length === 1}
      categories={categories}
      groups={groups}
      onBack={() => (real.length > 1 && batchId ? goTo("queue") : navigate("/tools"))}
      onDone={() => setCurrentKey(null)}
    />
  );
};

export default AddTool;
