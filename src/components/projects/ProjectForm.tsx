import { useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToolTypes } from "@/hooks/useToolTypes";
import { ToolTypeSelect } from "@/components/tools/ToolTypeSelect";
import type { ProjectRow, ProjectToolRow } from "@/hooks/useProjects";
import { PlannedTool, ProjectStatus, projectStatusLabels } from "@/utils/projects";

interface ChecklistItem {
  /** Present for rows already saved. */
  id?: string;
  tool_type: string;
  display_name: string;
  required: boolean;
  reason: string;
}

interface ProjectFormProps {
  /** When given, the form edits this project; otherwise it creates one. */
  project?: ProjectRow;
  tools?: ProjectToolRow[];
}

const dateInputClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export const ProjectForm = ({ project, tools }: ProjectFormProps) => {
  const isEdit = !!project;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();
  const { labelFor } = useToolTypes();

  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [startDate, setStartDate] = useState(project?.start_date ?? "");
  const [endDate, setEndDate] = useState(project?.end_date ?? "");
  const [status, setStatus] = useState<ProjectStatus>((project?.status as ProjectStatus) ?? "planning");
  const [items, setItems] = useState<ChecklistItem[]>(
    (tools ?? []).map((t) => ({
      id: t.id,
      tool_type: t.tool_type,
      display_name: t.display_name,
      required: t.required,
      reason: t.reason ?? "",
    }))
  );
  const [planning, setPlanning] = useState(false);
  const [hasPlanned, setHasPlanned] = useState(isEdit);
  const [addType, setAddType] = useState<string | undefined>();

  const nameError = name.trim().length === 0 ? "Give your project a name." : "";
  const dateError = startDate && endDate && endDate < startDate ? "The end date must be on or after the start date." : "";

  const planTools = async () => {
    if (nameError) {
      toast({ title: "Name needed", description: nameError, variant: "destructive" });
      return;
    }
    setPlanning(true);
    try {
      const { data, error } = await supabase.functions.invoke("plan-project", {
        body: { name: name.trim(), description: description.trim() },
      });
      if (error || !data?.success) {
        let message = data?.error as string | undefined;
        if (!message && error && "context" in error) {
          try {
            message = (await (error as { context: Response }).context.json())?.error;
          } catch {
            // keep the generic message
          }
        }
        throw new Error(message || "The tool list could not be created. Please try again.");
      }
      const planned = (data.tools ?? []) as PlannedTool[];
      // Keep what is already on the list; add only new tool types
      setItems((current) => {
        const have = new Set(current.map((i) => i.tool_type));
        return [
          ...current,
          ...planned
            .filter((t) => !have.has(t.tool_type))
            .map((t) => ({
              tool_type: t.tool_type,
              display_name: t.display_name,
              required: t.required,
              reason: t.reason,
            })),
        ];
      });
      setHasPlanned(true);
      if (planned.length === 0) {
        toast({ title: "No tools suggested", description: "Try adding more detail, or add tools yourself below." });
      }
    } catch (e) {
      toast({
        title: "Planning failed",
        description: e instanceof Error ? e.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPlanning(false);
    }
  };

  const addTool = (slug?: string) => {
    if (!slug || items.some((i) => i.tool_type === slug)) return;
    setItems((current) => [
      ...current,
      { tool_type: slug, display_name: labelFor(slug) || slug.replace(/_/g, " "), required: true, reason: "" },
    ]);
    setAddType(undefined);
    setHasPlanned(true);
  };

  const save = useMutation({
    mutationFn: async (): Promise<string> => {
      if (!currentUser) throw new Error("Please sign in again.");
      const fields = {
        name: name.trim(),
        description: description.trim() || null,
        start_date: startDate || null,
        end_date: endDate || null,
      };

      let projectId = project?.id;
      if (isEdit) {
        const { error } = await supabase.from("projects").update({ ...fields, status }).eq("id", projectId!);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("projects")
          .insert({ ...fields, owner_id: currentUser.id })
          .select("id")
          .single();
        if (error) throw error;
        projectId = data.id;
      }

      // Checklist: remove, update, add
      const keptIds = new Set(items.filter((i) => i.id).map((i) => i.id!));
      const removed = (tools ?? []).filter((t) => !keptIds.has(t.id)).map((t) => t.id);
      if (removed.length > 0) {
        const { error } = await supabase.from("project_tools").delete().in("id", removed);
        if (error) throw error;
      }
      for (const [index, item] of items.entries()) {
        if (!item.id) continue;
        const { error } = await supabase
          .from("project_tools")
          .update({ required: item.required, sort_order: index })
          .eq("id", item.id);
        if (error) throw error;
      }
      const added = items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => !item.id)
        .map(({ item, index }) => ({
          project_id: projectId!,
          tool_type: item.tool_type,
          display_name: item.display_name,
          required: item.required,
          reason: item.reason || null,
          sort_order: index,
        }));
      if (added.length > 0) {
        const { error } = await supabase.from("project_tools").insert(added);
        if (error) throw error;
      }
      return projectId!;
    },
    onSuccess: async (projectId) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      await queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      toast({ title: isEdit ? "Project updated" : "Project saved" });
      navigate(`/projects/${projectId}`);
    },
    onError: (e) => {
      console.error("Saving project failed:", e);
      toast({
        title: "Could not save",
        description: "Something went wrong while saving your project.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameError || dateError) {
      toast({ title: "Check the form", description: nameError || dateError, variant: "destructive" });
      return;
    }
    save.mutate();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="project-name">Project name</Label>
        <Input
          id="project-name"
          value={name}
          maxLength={120}
          placeholder="Build a 4x8 raised garden bed"
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="project-description">Description</Label>
        <Textarea
          id="project-description"
          value={description}
          maxLength={2000}
          className="min-h-[100px]"
          placeholder="What are you building or fixing? Materials, size and location help."
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="project-start">Start date (optional)</Label>
          <input
            id="project-start"
            type="date"
            className={dateInputClass}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="project-end">End date (optional)</Label>
          <input
            id="project-end"
            type="date"
            min={startDate || undefined}
            className={dateInputClass}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        {dateError && <p className="text-sm text-destructive sm:col-span-2">{dateError}</p>}
      </div>

      {isEdit && (
        <div className="space-y-2">
          <Label htmlFor="project-status">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
            <SelectTrigger id="project-status" className="w-full sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(projectStatusLabels) as ProjectStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {projectStatusLabels[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-4 rounded-lg bg-surface-1 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Tools</h2>
            <p className="text-sm text-muted-foreground">
              Let the planner suggest tools, then adjust the list.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={planTools} disabled={planning}>
            {planning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Planning...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" /> {items.length > 0 ? "Suggest more tools" : "Plan tools"}
              </>
            )}
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {hasPlanned ? "No tools on the list yet." : 'Press "Plan tools" to get a suggested list.'}
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Project tools">
            {items.map((item) => (
              <li
                key={item.tool_type}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg bg-surface-2 p-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.display_name}</p>
                  {item.reason && <p className="text-sm text-muted-foreground">{item.reason}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`required-${item.tool_type}`}
                      checked={item.required}
                      onCheckedChange={(checked) =>
                        setItems((current) =>
                          current.map((i) => (i.tool_type === item.tool_type ? { ...i, required: checked } : i))
                        )
                      }
                    />
                    <Label htmlFor={`required-${item.tool_type}`} className="text-sm">
                      Required
                    </Label>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${item.display_name}`}
                    onClick={() => setItems((current) => current.filter((i) => i.tool_type !== item.tool_type))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-2">
          <Label htmlFor="add-tool-type">Add a tool</Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <ToolTypeSelect
                id="add-tool-type"
                value={addType}
                onChange={setAddType}
                excluded={items.map((i) => i.tool_type)}
                clearable={false}
                placeholder="Search tool types"
              />
            </div>
            <Button type="button" variant="outline" disabled={!addType} onClick={() => addTool(addType)}>
              <Plus className="mr-2 h-4 w-4" /> Add
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate(isEdit ? `/projects/${project!.id}` : "/projects")}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
            </>
          ) : isEdit ? (
            "Save changes"
          ) : (
            "Save project"
          )}
        </Button>
      </div>
    </form>
  );
};
