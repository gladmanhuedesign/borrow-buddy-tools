import { useState, useEffect, useRef } from "react";
import { Link, useParams, useNavigate } from "@/lib/router-compat";
import { UserAvatar } from "@/components/ui/user-avatar";
import { fly } from "@/components/motion/fly";
import { firstName } from "@/utils/approvedMoment";
import { EASE, PARTS, calm } from "@/utils/motionTimings";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { usePageHeader } from "@/components/layout/page-header-context";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tool } from "@/types";
import { toolConditionLabels, toolStatusLabels } from "@/config/toolCategories";
import { ArrowLeft, AlertCircle, Clock, Loader2, Trash2, ShieldAlert, ListChecks, Hammer, Sparkles, Camera } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RequestToolDialog } from "@/components/tools/RequestToolDialog";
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
import { ToolHistory } from "@/components/tools/ToolHistory";
import { ToolSection } from "@/components/tools/ToolSection";
import { useToolTypes } from "@/hooks/useToolTypes";
import { useToolPhotos } from "@/hooks/useToolPhotos";
import { PowerSourceIcon } from "@/components/tools/PowerSourceIcon";

interface ToolCategory {
  id: string;
  name: string;
}

const ToolDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [tool, setTool] = useState<Tool | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toolTypeSlug, setToolTypeSlug] = useState<string | null>(null);
  const { labelFor } = useToolTypes();
  const [categories, setCategories] = useState<ToolCategory[]>([]);
  const [owner, setOwner] = useState<{ name: string; avatarUrl: string | null } | null>(null);
  const [sentRequestId, setSentRequestId] = useState<string | null>(null);
  const [ownerPulse, setOwnerPulse] = useState(false);
  const requestSpot = useRef<HTMLDivElement>(null);
  const ownerSpot = useRef<HTMLSpanElement>(null);

  // Request sent: a small green bubble carries the tool's photo from the button to its owner.
  const showRequestSent = (requestId: string, photoUrl: string | null | undefined) => {
    const from = requestSpot.current?.getBoundingClientRect();
    const to = ownerSpot.current?.getBoundingClientRect();
    setSentRequestId(requestId);
    if (!from || !to) return;
    const bubble = document.createElement("span");
    Object.assign(bubble.style, {
      borderRadius: "9999px",
      background: "var(--brand)",
      padding: "3px",
      boxShadow: "var(--shadow-elevated)",
      overflow: "hidden",
    });
    if (photoUrl) {
      const image = document.createElement("img");
      image.src = photoUrl;
      image.alt = "";
      Object.assign(image.style, { width: "100%", height: "100%", objectFit: "cover", borderRadius: "9999px", display: "block" });
      bubble.appendChild(image);
    }
    const size = 44;
    const [start, length] = PARTS.requestSent.flight;
    void fly({
      node: bubble,
      from: new DOMRect(from.left + from.width / 2 - size / 2, from.top + from.height / 2 - size / 2, size, size),
      to: new DOMRect(to.left + to.width / 2 - 14, to.top + to.height / 2 - 14, 28, 28),
      ms: length,
      delay: start,
      easing: EASE.inOut,
    });
    setOwnerPulse(true);
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data: categoriesData, error } = await supabase
          .from('tool_categories')
          .select('id, name');

        if (error) {
          console.error("Error fetching categories:", error);
          return;
        }

        setCategories(categoriesData || []);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchToolDetails = async () => {
      if (!id) return;
      
      try {
        console.log("Fetching tool details for ID:", id);
        
        const { data: toolData, error } = await supabase
          .from('tools')
          .select(`
            *,
            profiles:owner_id (
              display_name,
              avatar_url
            )
          `)
          .eq('id', id)
          .single();

        if (error?.code === "PGRST116") {
          // No readable row: the tool doesn't exist or isn't shared with this user
          setTool(null);
          setLoading(false);
          return;
        }

        if (error) {
          console.error("Error fetching tool:", error);
          toast({
            title: "Error",
            description: "Failed to load tool details.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        if (!toolData) {
          setTool(null);
          setLoading(false);
          return;
        }

        // Map the database fields to our Tool interface
        const mappedTool: Tool = {
          id: toolData.id,
          name: toolData.name,
          categoryId: toolData.category_id || "",
          condition: "good", // Default since condition isn't in DB yet
          status: toolData.status,
          ownerId: toolData.owner_id,
          groupId: "sample-group-1", // Placeholder since group association isn't implemented yet
          imageUrl: toolData.image_url,
          brand: toolData.brand,
          powerSource: toolData.power_source,
          shortDescription: toolData.short_description,
          commonUses: toolData.common_uses,
          howToUse: toolData.how_to_use,
          commonProjects: toolData.common_projects,
          safetyTips: toolData.safety_tips,
          createdAt: toolData.created_at,
          updatedAt: toolData.updated_at,
        };
        
        setTool(mappedTool);
        setToolTypeSlug(toolData.tool_type ?? null);
        setOwner(toolData.profiles ? { name: toolData.profiles.display_name, avatarUrl: toolData.profiles.avatar_url } : null);
        
        // Check if current user is the owner
        if (currentUser && toolData.owner_id === currentUser.id) {
          setIsOwner(true);
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Error fetching tool details:", error);
        toast({
          title: "Error",
          description: "Failed to load tool details.",
          variant: "destructive",
        });
        setLoading(false);
      }
    };
    
    fetchToolDetails();
  }, [id, currentUser]);

  const handleToggleAvailability = async () => {
    if (!tool || !currentUser) return;
    
    try {
      const newStatus = tool.status === "available" ? "unavailable" : "available";
      
      const { error } = await supabase
        .from('tools')
        .update({ status: newStatus })
        .eq('id', tool.id);

      if (error) {
        console.error("Error updating tool status:", error);
        throw error;
      }
      
      // Update local state
      setTool({ ...tool, status: newStatus });
      
      toast({
        title: "Tool status updated",
        description: `${tool.name} is now ${newStatus}.`,
      });
    } catch (error) {
      console.error("Failed to update tool status:", error);
      toast({
        title: "Update failed",
        description: "An error occurred while updating the tool status.",
        variant: "destructive",
      });
    }
  };

  const photoSource = { imageUrl: tool?.imageUrl, toolType: toolTypeSlug };
  const { photoFor } = useToolPhotos(tool ? [photoSource] : []);
  const photo = photoFor(photoSource);

  usePageHeader({
    kicker: (tool && [tool.brand, labelFor(toolTypeSlug)].filter(Boolean).join(" · ")) || "Tool",
    title: tool?.name || (loading ? "Tool" : "This tool isn't available"),
  });

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-pulse text-muted-foreground">Loading tool details...</div>
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="mx-auto max-w-xl rounded-card bg-card p-8 text-center shadow-card">
        <p className="text-muted-foreground">
          It may have been removed, or its owner isn't sharing it with any of your groups.
        </p>
        <Button onClick={() => navigate("/tools")} className="mt-4">
          Back to Tools
        </Button>
      </div>
    );
  }

  // Find category by ID
  const category = categories.find(c => c.id === tool.categoryId);


  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/tools')} className="-ml-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          {photo.url && (
            <div className="overflow-hidden rounded-card bg-secondary shadow-elevated">
              <img
                src={photo.url}
                alt={photo.isStandIn ? `A typical ${labelFor(toolTypeSlug).toLowerCase()}` : tool.name}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          )}
          {isOwner && !tool.imageUrl && (
            <Button
              variant="secondary"
              className={photo.url ? "mt-3 w-full sm:w-auto" : "w-full sm:w-auto"}
              onClick={() => navigate(`/tools/${tool.id}/edit`)}
            >
              <Camera className="h-4 w-4" /> Add your own photo
            </Button>
          )}

          <div className="mt-6 space-y-4">
            {tool.shortDescription && (
              <p className="px-1 text-lg font-medium leading-relaxed text-foreground">
                {tool.shortDescription}
              </p>
            )}
            <ToolSection
              title="Common uses"
              text={tool.commonUses}
              icon={<ListChecks className="h-4 w-4 text-brand" />}
            />
            <ToolSection
              title="How to use"
              text={tool.howToUse}
              icon={<Hammer className="h-4 w-4 text-brand" />}
            />
            <ToolSection
              title="Common projects"
              text={tool.commonProjects}
              icon={<Sparkles className="h-4 w-4 text-brand" />}
            />
            <ToolSection
              title="Safety tips"
              text={tool.safetyTips}
              icon={<ShieldAlert className="h-4 w-4" />}
              variant="warning"
            />
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tool Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={
                  tool.status === "available" ? "success" : 
                  tool.status === "unavailable" ? "destructive" : 
                  "warning"
                }>
                  {toolStatusLabels[tool.status as keyof typeof toolStatusLabels] || tool.status}
                </Badge>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category</span>
                <span>{category ? category.name : tool.categoryId}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Condition</span>
                <span>{toolConditionLabels[tool.condition as keyof typeof toolConditionLabels] || tool.condition}</span>
              </div>

              {tool.powerSource && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Power Source</span>
                  <PowerSourceIcon source={tool.powerSource} showLabel />
                </div>
              )}
              
              {!isOwner && owner && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Owner</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      ref={ownerSpot}
                      className={cn("rounded-full", ownerPulse && "calm-pulse")}
                      style={ownerPulse ? calm(...PARTS.requestSent.pulse) : undefined}
                    >
                      <UserAvatar displayName={owner.name} avatarUrl={owner.avatarUrl} size="sm" />
                    </span>
                    <span className="truncate">{owner.name}</span>
                  </span>
                </div>
              )}

              {!isOwner && (
                <div className="mt-6 pt-4 border-t">
                  <div ref={requestSpot}>
                    {sentRequestId ? (
                      <Button asChild variant="secondary" className="calm-fade h-auto min-h-11 w-full whitespace-normal">
                        <Link to={`/requests/${sentRequestId}`}>
                          Request sent · {firstName(owner?.name)} will reply
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        className="w-full"
                        disabled={tool.status !== "available"}
                        onClick={() => setRequestDialogOpen(true)}
                      >
                        {tool.status === "available" ? (
                          "Request to Borrow"
                        ) : (
                          <>
                            <AlertCircle className="mr-2 h-4 w-4" /> Not Available
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  <RequestToolDialog
                    tool={tool}
                    open={requestDialogOpen}
                    onOpenChange={setRequestDialogOpen}
                    onCreated={(requestId) => showRequestSent(requestId, photo.url)}
                  />
                </div>
              )}
              
              {isOwner && (
                <div className="mt-6 space-y-2 pt-4 border-t">
                  <Button 
                    variant="secondary" 
                    className="w-full"
                    onClick={() => navigate(`/tools/${tool.id}/edit`)}
                  >
                    Edit Tool
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="w-full" 
                    onClick={handleToggleAvailability}
                    disabled={tool.status === "borrowed"}
                  >
                    {tool.status === "available" ? "Mark as Unavailable" : "Mark as Available"}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="destructive" 
                        className="w-full"
                        disabled={tool.status === "borrowed"}
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Tool
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{tool.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete the tool and all associated request history.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={async () => {
                            try {
                              setDeleting(true);
                              const { error } = await supabase
                                .from('tools')
                                .delete()
                                .eq('id', tool.id);
                              if (error) throw error;
                              toast({
                                title: "Tool deleted",
                                description: `"${tool.name}" has been removed.`,
                              });
                              navigate("/tools");
                            } catch (error) {
                              console.error("Error deleting tool:", error);
                              toast({
                                title: "Delete failed",
                                description: "Could not delete the tool. It may have active requests.",
                                variant: "destructive",
                              });
                            } finally {
                              setDeleting(false);
                            }
                          }}
                          disabled={deleting}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {deleting ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Tool History Section */}
      <ToolHistory toolId={tool.id} />
    </div>
  );
};

export default ToolDetail;
