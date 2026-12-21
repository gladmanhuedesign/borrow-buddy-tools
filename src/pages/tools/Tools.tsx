
import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { useToolPhotos } from "@/hooks/useToolPhotos";
import { Button } from "@/components/ui/button";
import { Camera, Plus } from "lucide-react";
import { PhotoTile } from "@/components/tools/PhotoTile";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toolStatusLabels } from "@/config/toolCategories";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/use-toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useProfile } from "@/hooks/useProfile";
import { PowerSourceIcon } from "@/components/tools/PowerSourceIcon";
import { useAddTools } from "@/components/add-tool/AddToolsSheet";
import { DraftsRow } from "@/components/add-tool/DraftsRow";

interface Tool {
  id: string;
  name: string;
  category_id: string | null;
  status: string;
  image_url: string | null;
  created_at: string;
  brand: string | null;
  power_source: string | null;
  tool_type: string | null;
}

const Tools = () => {
  const { open: openAddTools } = useAddTools();
  const { currentUser } = useAuth();
  const { profile } = useProfile();
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const { photoFor } = useToolPhotos(
    tools.map((t) => ({ imageUrl: t.image_url, toolType: t.tool_type })),
  );

  useEffect(() => {
    const fetchUserTools = async () => {
      if (!currentUser) return;
      
      try {
        console.log("Fetching tools for user:", currentUser.id);
        
        const { data: toolsData, error } = await supabase
          .from('tools')
          .select('*')
          .eq('owner_id', currentUser.id)
          .order('created_at', { ascending: false });

        if (error) {
          console.error("Error fetching tools:", error);
          toast({
            title: "Error",
            description: "Failed to load your tools.",
            variant: "destructive",
          });
          return;
        }

        console.log("Fetched tools:", toolsData);
        setTools(toolsData || []);
      } catch (error) {
        console.error("Error fetching tools:", error);
        toast({
          title: "Error",
          description: "Failed to load your tools.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserTools();
  }, [currentUser]);


  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={openAddTools} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Tool
        </Button>
      </div>

      <DraftsRow />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          <span className="sr-only">Loading tools...</span>
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex h-[300px] animate-pulse flex-col justify-end rounded-3xl bg-secondary p-3">
              <div className="h-20 rounded-[18px] bg-card" />
            </div>
          ))}
        </div>
      ) : tools.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-center">No Tools Listed</CardTitle>
            <CardDescription className="text-center">
              You haven't added any tools to share yet
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-6">
            <Button onClick={openAddTools}>
              <Plus className="mr-2 h-4 w-4" /> Add Your First Tool
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool) => (
            <PhotoTile
              key={tool.id}
              to={`/tools/${tool.id}`}
              title={tool.name}
              imageUrl={photoFor({ imageUrl: tool.image_url, toolType: tool.tool_type }).url}
              actions={
                !tool.image_url ? (
                  <Button asChild variant="secondary" size="sm" className="h-11">
                    <Link to={`/tools/${tool.id}/edit`}>
                      <Camera className="h-4 w-4" /> Add your own photo
                    </Link>
                  </Button>
                ) : undefined
              }
              leading={
                <span title="Owned by you" className="shrink-0">
                  <UserAvatar
                    displayName={currentUser?.displayName || "You"}
                    avatarUrl={profile?.avatar_url}
                    size="md"
                  />
                  <span className="sr-only">Owned by you</span>
                </span>
              }
              topRight={
                <Badge variant={
                  tool.status === 'available' ? 'success' :
                  tool.status === 'borrowed' ? 'warning' :
                  'destructive'
                } className="capitalize">
                  {toolStatusLabels[tool.status as keyof typeof toolStatusLabels] || tool.status}
                </Badge>
              }
            >
              {(tool.brand || tool.power_source) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {tool.brand && <span className="font-medium">{tool.brand}</span>}
                  {tool.power_source && (
                    <PowerSourceIcon source={tool.power_source} />
                  )}
                </div>
              )}
            </PhotoTile>
          ))}
        </div>
      )}
    </div>
  );
};

export default Tools;
