import { useState } from "react";
import { Link, useNavigate, useParams } from "@/lib/router-compat";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, CheckCircle2, Loader2, Pencil, Trash2, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { RequestToolDialog } from "@/components/tools/RequestToolDialog";
import { ProjectToolMatch, ProjectToolRow, useProject } from "@/hooks/useProjects";
import {
  formatProjectDates,
  projectProgress,
  ProjectStatus,
  projectStatusLabels,
  projectToolStatusLabels,
  ProjectToolStatus,
} from "@/utils/projects";
import NotFound from "@/pages/NotFound";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RequestTarget {
  row: ProjectToolRow;
  tool: { id: string; name: string };
}

const ProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const validId = id && UUID.test(id) ? id : undefined;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useProject(validId);
  const [requestTarget, setRequestTarget] = useState<RequestTarget | null>(null);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["project", validId] });
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const updateStatus = useMutation({
    mutationFn: async (status: ProjectStatus) => {
      const { error } = await supabase.from("projects").update({ status }).eq("id", validId!);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () =>
      toast({ title: "Could not update", description: "The project status was not changed.", variant: "destructive" }),
  });

  const deleteProject = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").delete().eq("id", validId!);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast({ title: "Project deleted" });
      navigate("/projects");
    },
    onError: () =>
      toast({ title: "Could not delete", description: "The project was not deleted.", variant: "destructive" }),
  });

  // After a request is created from a row, link it; the database sets the row to "requested".
  const linkRequest = async (requestId: string) => {
    if (!requestTarget) return;
    const { error } = await supabase
      .from("project_tools")
      .update({ request_id: requestId })
      .eq("id", requestTarget.row.id);
    if (error) {
      console.error("Linking request failed:", error);
      toast({
        title: "Request sent, but not linked",
        description: "Your request was sent. It could not be attached to this project.",
        variant: "destructive",
      });
    }
    setRequestTarget(null);
    await refresh();
  };

  if (!validId) return <NotFound />;
  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-pulse">Loading project...</div>
      </div>
    );
  }
  if (isError) return <p className="text-destructive">This project could not be loaded. Please try again.</p>;
  if (!data) return <NotFound />;

  const { project, tools, matches } = data;
  const { ready, total } = projectProgress(tools);
  const percent = total > 0 ? Math.round((ready / total) * 100) : 0;
  const matchesFor = (rowId: string) => matches.filter((m) => m.project_tool_id === rowId);
  const hasDates = !!(project.start_date || project.end_date);

  const renderRow = (row: ProjectToolRow) => {
    const rowMatches = matchesFor(row.id);
    const status = row.status as ProjectToolStatus;
    const groupOptions = rowMatches.filter((m) => m.match_kind === "group");

    return (
      <li key={row.id} className="rounded-lg bg-surface-1 p-4 space-y-3" data-testid={`project-tool-${row.tool_type}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{row.display_name}</p>
            {row.reason && <p className="text-sm text-muted-foreground">{row.reason}</p>}
          </div>
          {status !== "needed" && (
            <Badge variant={status === "owned" || status === "returned" ? "secondary" : "default"} className="shrink-0">
              {projectToolStatusLabels[status] || status}
            </Badge>
          )}
        </div>

        {status === "owned" && (
          <p className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            {row.matched_tool_id ? (
              <Link to={`/tools/${row.matched_tool_id}`} className="underline underline-offset-4">
                View your tool
              </Link>
            ) : (
              "It's in your tools."
            )}
          </p>
        )}

        {(status === "requested" || status === "borrowed" || status === "returned") && row.request_id && (
          <Link to={`/requests/${row.request_id}`} className="text-sm underline underline-offset-4">
            View request
          </Link>
        )}

        {status === "needed" &&
          (groupOptions.length > 0 ? (
            <ul className="space-y-2">
              {groupOptions.map((m: ProjectToolMatch) => (
                <li
                  key={m.tool_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-surface-2 p-3"
                >
                  <div className="min-w-0 text-sm">
                    <Link to={`/tools/${m.tool_id}`} className="font-medium underline-offset-4 hover:underline">
                      {m.tool_name}
                    </Link>
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <UsersRound className="h-3.5 w-3.5" />
                      {m.owner_name} · {m.group_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={m.is_available ? "outline" : "destructive"}>
                      {m.is_available
                        ? hasDates
                          ? "Available on your dates"
                          : "Available"
                        : hasDates
                          ? "Booked on your dates"
                          : "Currently borrowed"}
                    </Badge>
                    <Button
                      size="sm"
                      disabled={!m.is_available}
                      onClick={() => setRequestTarget({ row, tool: { id: m.tool_id, name: m.tool_name } })}
                    >
                      Request
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No one in your groups has one.</p>
          ))}
      </li>
    );
  };

  const required = tools.filter((t) => t.required);
  const optional = tools.filter((t) => !t.required);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/projects" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" /> Projects
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          {project.description && <p className="text-muted-foreground whitespace-pre-line">{project.description}</p>}
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            {formatProjectDates(project.start_date, project.end_date)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Select
            value={project.status}
            onValueChange={(v) => updateStatus.mutate(v as ProjectStatus)}
            disabled={updateStatus.isPending}
          >
            <SelectTrigger className="w-36" aria-label="Project status">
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
          <Button variant="outline" size="icon" aria-label="Edit project" asChild>
            <Link to={`/projects/${project.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Delete project">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete "{project.name}"?</AlertDialogTitle>
                <AlertDialogDescription>
                  The project and its tool checklist will be removed. Requests you already sent stay as they are.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteProject.mutate()} disabled={deleteProject.isPending}>
                  {deleteProject.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="space-y-2 rounded-lg bg-surface-1 p-4">
        <Progress value={percent} className="h-2" />
        <p className="text-sm">{total > 0 ? `${ready} of ${total} tools ready` : "No required tools yet"}</p>
      </div>

      {tools.length === 0 ? (
        <div className="rounded-lg bg-surface-1 p-6 text-center space-y-3">
          <p className="text-muted-foreground">This project has no tools yet.</p>
          <Button asChild>
            <Link to={`/projects/${project.id}/edit`}>Add tools</Link>
          </Button>
        </div>
      ) : (
        <>
          {required.length > 0 && (
            <section className="space-y-3" aria-labelledby="required-tools">
              <h2 id="required-tools" className="text-lg font-semibold">
                Required
              </h2>
              <ul className="space-y-3">{required.map(renderRow)}</ul>
            </section>
          )}
          {optional.length > 0 && (
            <section className="space-y-3" aria-labelledby="optional-tools">
              <h2 id="optional-tools" className="text-lg font-semibold">
                Nice to have
              </h2>
              <ul className="space-y-3">{optional.map(renderRow)}</ul>
            </section>
          )}
        </>
      )}

      <RequestToolDialog
        tool={requestTarget?.tool ?? null}
        open={!!requestTarget}
        onOpenChange={(open) => {
          if (!open) setRequestTarget(null);
        }}
        defaultStartDate={project.start_date ?? project.end_date}
        defaultEndDate={project.end_date ?? project.start_date}
        onCreated={linkRequest}
      />
    </div>
  );
};

export default ProjectDetail;
