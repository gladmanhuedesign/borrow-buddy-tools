import { Link, useParams } from "@/lib/router-compat";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { useProject } from "@/hooks/useProjects";
import NotFound from "@/pages/NotFound";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ProjectEdit = () => {
  const { id } = useParams<{ id: string }>();
  const validId = id && UUID.test(id) ? id : undefined;
  const { data, isLoading, isError } = useProject(validId);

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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        to={`/projects/${data.project.id}`}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-1 h-4 w-4" /> Back to project
      </Link>
      <h1 className="text-2xl font-bold">Edit project</h1>
      <ProjectForm project={data.project} tools={data.tools} />
    </div>
  );
};

export default ProjectEdit;
