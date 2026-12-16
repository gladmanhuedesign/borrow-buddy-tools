import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePageHeader } from "@/components/layout/page-header-context";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tool } from "@/types";
import { toolConditionLabels, toolStatusLabels, toolPowerSourceLabels } from "@/config/toolCategories";
import { ArrowLeft, AlertCircle, Clock, Loader2, Zap, Battery, Fuel, Wrench, Wind, Trash2, ShieldAlert, ListChecks, Hammer, Sparkles } from "lucide-react";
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
              display_name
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


  // Helper function to get power source icon
  const getPowerSourceIcon = (powerSource?: string) => {
    if (!powerSource) return null;
    switch (powerSource) {
      case 'battery': return <Battery className="h-4 w-4" />;
      case 'corded': return <Zap className="h-4 w-4" />;
      case 'gas': return <Fuel className="h-4 w-4" />;
      case 'manual': return <Wrench className="h-4 w-4" />;
      case 'pneumatic': return <Wind className="h-4 w-4" />;
      case 'hybrid': return <><Zap className="h-3 w-3" /><Battery className="h-3 w-3" /></>;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/tools')} className="-ml-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          {tool.imageUrl && (
            <div className="overflow-hidden rounded-card bg-secondary shadow-elevated">
              <img
                src={tool.imageUrl}
                alt={tool.name}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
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
                  <div className="flex items-center gap-2">
                    {getPowerSourceIcon(tool.powerSource)}
                    <span>{toolPowerSourceLabels[tool.powerSource as keyof typeof toolPowerSourceLabels] || tool.powerSource}</span>
                  </div>
                </div>
              )}
              
              {!isOwner && (
                <div className="mt-6 pt-4 border-t">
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
                  <RequestToolDialog
                    tool={tool}
                    open={requestDialogOpen}
                    onOpenChange={setRequestDialogOpen}
                    onCreated={() => navigate("/requests")}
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
