import { Link, useNavigate } from "@/lib/router-compat";
import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useProjects } from "@/hooks/useProjects";
import { formatProjectDates, projectProgress, projectStatusLabels, ProjectStatus } from "@/utils/projects";

const Projects = () => {
  const navigate = useNavigate();
  const { data: projects, isLoading, isError } = useProjects();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Describe a project and see which tools you have, and which you can borrow.
          </p>
        </div>
        <Button onClick={() => navigate("/projects/new")} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> New project
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8">
          <div className="animate-pulse">Loading projects...</div>
        </div>
      ) : isError ? (
        <p className="text-destructive">Your projects could not be loaded. Please try again.</p>
      ) : !projects || projects.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-center">No projects yet</CardTitle>
            <CardDescription className="text-center">
              Start with something like "Build a 4x8 raised garden bed".
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-6">
            <Button onClick={() => navigate("/projects/new")}>
              <Plus className="mr-2 h-4 w-4" /> Plan your first project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => {
            const { ready, total } = projectProgress(project.project_tools);
            const percent = total > 0 ? Math.round((ready / total) * 100) : 0;
            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="block rounded-lg bg-surface-1 p-5 transition-colors hover:bg-primary/[0.07]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <ClipboardList className="h-5 w-5 shrink-0 text-primary" />
                    <h2 className="font-semibold truncate">{project.name}</h2>
                  </div>
                  <Badge variant="secondary" className="shrink-0">
                    {projectStatusLabels[project.status as ProjectStatus] || project.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {formatProjectDates(project.start_date, project.end_date)}
                </p>
                <div className="mt-4 space-y-2">
                  <Progress value={percent} className="h-2" />
                  <p className="text-sm">
                    {total > 0 ? `${ready} of ${total} tools ready` : "No required tools yet"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Projects;
