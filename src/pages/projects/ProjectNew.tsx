import { Link } from "@/lib/router-compat";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/projects/ProjectForm";

const ProjectNew = () => (
  <div className="max-w-2xl mx-auto space-y-6">
    <Link to="/projects" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="mr-1 h-4 w-4" /> Projects
    </Link>
    <h1 className="text-2xl font-bold">New project</h1>
    <ProjectForm />
  </div>
);

export default ProjectNew;
