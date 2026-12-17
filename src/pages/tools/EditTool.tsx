import { useState, useEffect } from "react";
import { useParams, useNavigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { usePageHeader } from "@/components/layout/page-header-context";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToolTypeSelect } from "@/components/tools/ToolTypeSelect";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, Loader2, ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ToolCondition, toolConditionLabels, ToolPowerSource, toolPowerSourceLabels } from "@/config/toolCategories";
import { supabase } from "@/integrations/supabase/client";
import { PowerSourceIcon } from "@/components/tools/PowerSourceIcon";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Tool name must be at least 2 characters.",
  }),
  shortDescription: z
    .string()
    .max(200, "Keep the short description under 200 characters")
    .optional(),
  commonUses: z.string().optional(),
  howToUse: z.string().optional(),
  commonProjects: z.string().optional(),
  safetyTips: z.string().optional(),
  categoryId: z.string({
    required_error: "Please select a category.",
  }),
  condition: z.nativeEnum(ToolCondition, {
    required_error: "Please select the condition of your tool.",
  }),
  image: z
    .instanceof(File)
    .refine((file) => file.size <= MAX_FILE_SIZE, `Max file size is 5MB.`)
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Only .jpg, .jpeg, .png and .webp formats are supported."
    )
    .optional(),
  hiddenFromGroups: z.array(z.string()).optional(),
  brand: z.string().trim().max(100, "Brand must be less than 100 characters").optional(),
  toolType: z.string().optional(),
  powerSource: z.nativeEnum(ToolPowerSource).optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ToolCategory {
  id: string;
  name: string;
}

interface Group {
  id: string;
  name: string;
  description: string | null;
}

interface Tool {
  id: string;
  name: string;
  category_id: string | null;
  image_url: string | null;
  owner_id: string;
}

const EditTool = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<ToolCategory[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  // True once the owner removes the photo; applied when the form is saved.
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [tool, setTool] = useState<Tool | null>(null);
  const [loadingTool, setLoadingTool] = useState(true);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      shortDescription: "",
      commonUses: "",
      howToUse: "",
      commonProjects: "",
      safetyTips: "",
      hiddenFromGroups: [],
      brand: "",
      toolType: undefined,
      powerSource: undefined,
    },
  });
  const [isSectionsOpen, setIsSectionsOpen] = useState(false);

  // Watch for image file changes to generate preview
  const imageFile = form.watch("image");
  
  useEffect(() => {
    if (imageFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(imageFile);
    }
  }, [imageFile]);

  useEffect(() => {
    const fetchUserGroups = async () => {
      if (!currentUser) return;
      
      try {
        const { data: groupMembers, error } = await supabase
          .from('group_members')
          .select(`
            groups (
              id,
              name,
              description
            )
          `)
          .eq('user_id', currentUser.id);

        if (error) {
          console.error("Error fetching user groups:", error);
          toast({
            title: "Error",
            description: "Failed to load your groups.",
            variant: "destructive",
          });
          return;
        }

        const userGroups = groupMembers
          ?.map(member => member.groups)
          .filter(group => group !== null) as Group[];
        
        setGroups(userGroups || []);
      } catch (error) {
        console.error("Error fetching groups:", error);
      } finally {
        setLoadingGroups(false);
      }
    };
    
    fetchUserGroups();
  }, [currentUser]);

  useEffect(() => {
    const fetchTool = async () => {
      if (!id || !currentUser) return;
      
      try {
        const { data: toolData, error } = await supabase
          .from('tools')
          .select('*')
          .eq('id', id)
          .eq('owner_id', currentUser.id)
          .single();

        if (error) {
          console.error("Error fetching tool:", error);
          toast({
            title: "Error",
            description: "Failed to load tool details or you don't have permission to edit this tool.",
            variant: "destructive",
          });
          navigate("/tools");
          return;
        }

        setTool(toolData);

        // Set form values
        form.setValue("name", toolData.name);
        form.setValue("categoryId", toolData.category_id || "");
        form.setValue("condition", "good" as ToolCondition);
        form.setValue("brand", toolData.brand || "");
        form.setValue("toolType", toolData.tool_type || undefined);
        if (toolData.power_source) {
          form.setValue("powerSource", toolData.power_source as ToolPowerSource);
        }

        // Structured sections
        form.setValue("shortDescription", toolData.short_description || "");
        form.setValue("commonUses", toolData.common_uses || "");
        form.setValue("howToUse", toolData.how_to_use || "");
        form.setValue("commonProjects", toolData.common_projects || "");
        form.setValue("safetyTips", toolData.safety_tips || "");
        if (
          toolData.how_to_use ||
          toolData.common_projects ||
          toolData.safety_tips
        ) {
          setIsSectionsOpen(true);
        }

        if (toolData.image_url) {
          setPreviewUrl(toolData.image_url);
        }

        // Fetch current visibility settings
        const { data: visibilityData, error: visibilityError } = await supabase
          .from('tool_group_visibility')
          .select('group_id')
          .eq('tool_id', id)
          .eq('is_hidden', true);

        if (visibilityError) {
          console.error("Error fetching visibility settings:", visibilityError);
        } else {
          const hiddenGroupIds = visibilityData?.map(v => v.group_id) || [];
          form.setValue("hiddenFromGroups", hiddenGroupIds);
        }
      } catch (error) {
        console.error("Error fetching tool:", error);
        toast({
          title: "Error",
          description: "Failed to load tool details.",
          variant: "destructive",
        });
        navigate("/tools");
      } finally {
        setLoadingTool(false);
      }
    };
    
    fetchTool();
  }, [id, currentUser, form, navigate]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data: categoriesData, error } = await supabase
          .from('tool_categories')
          .select('id, name')
          .order('name');

        if (error) {
          console.error("Error fetching categories:", error);
          toast({
            title: "Error",
            description: "Failed to load tool categories.",
            variant: "destructive",
          });
          return;
        }

        setCategories(categoriesData || []);
      } catch (error) {
        console.error("Error fetching categories:", error);
        toast({
          title: "Error",
          description: "Failed to load tool categories.",
          variant: "destructive",
        });
      } finally {
        setLoadingCategories(false);
      }
    };
    
    fetchCategories();
  }, []);

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `tool-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('tool-images')
        .upload(filePath, file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        return null;
      }

      const { data } = supabase.storage
        .from('tool-images')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error("Error uploading image:", error);
      return null;
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (!currentUser || !tool) return;
    
    try {
      setIsLoading(true);
      
      let imageUrl: string | null = photoRemoved ? null : tool.image_url;
      
      // Upload new image if provided
      if (data.image) {
        const newImageUrl = await uploadImage(data.image);
        if (newImageUrl) {
          imageUrl = newImageUrl;
        } else {
          toast({
            title: "Image upload failed",
            description: "Failed to upload the new image. Tool will be updated without changing the image.",
            variant: "destructive",
          });
        }
      }

      // Update tool in database
      const { error } = await supabase
        .from('tools')
        .update({
          name: data.name,
          short_description: data.shortDescription || null,
          common_uses: data.commonUses || null,
          how_to_use: data.howToUse || null,
          common_projects: data.commonProjects || null,
          safety_tips: data.safetyTips || null,
          category_id: data.categoryId,
          image_url: imageUrl,
          brand: data.brand || null,
          tool_type: data.toolType || null,
          power_source: data.powerSource || null,
        })
        .eq('id', tool.id);

      if (error) {
        console.error("Error updating tool:", error);
        throw error;
      }

      // Handle group visibility updates
      if (groups.length > 0) {
        // First, remove all existing visibility settings for this tool
        await supabase
          .from('tool_group_visibility')
          .delete()
          .eq('tool_id', tool.id);

        // Then, insert new visibility settings for hidden groups
        if (data.hiddenFromGroups && data.hiddenFromGroups.length > 0) {
          const visibilityInserts = data.hiddenFromGroups.map(groupId => ({
            tool_id: tool.id,
            group_id: groupId,
            is_hidden: true
          }));

          const { error: visibilityError } = await supabase
            .from('tool_group_visibility')
            .insert(visibilityInserts);

          if (visibilityError) {
            console.error("Error updating group visibility:", visibilityError);
            toast({
              title: "Tool updated with warning",
              description: "Tool was updated but group visibility settings may not have been saved correctly.",
              variant: "destructive",
            });
          }
        }
      }
      
      toast({
        title: "Tool updated successfully",
        description: `"${data.name}" has been updated.`,
      });
      
      // Navigate back to tool detail (replace history to prevent back button loop)
      navigate(`/tools/${tool.id}`, { replace: true });
    } catch (error) {
      console.error("Tool update failed:", error);
      toast({
        title: "Failed to update tool",
        description: "An error occurred while updating your tool.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle image file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue("image", file);
      setPhotoRemoved(false);
    }
  };

  // Remove the current or newly chosen photo; saved with "Update Tool".
  const handleRemovePhoto = () => {
    form.setValue("image", undefined);
    form.clearErrors("image");
    setPreviewUrl(null);
    setPhotoRemoved(true);
    setFileInputKey((k) => k + 1);
  };

  usePageHeader({ kicker: tool?.name || "My Tools", title: "Edit Tool" });

  if (loadingTool) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-pulse">Loading tool details...</div>
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="mx-auto max-w-xl rounded-card bg-card p-8 text-center shadow-card">
        <h2 className="text-xl font-bold">Tool not found</h2>
        <p className="mt-2 text-muted-foreground">
          The tool you're trying to edit doesn't exist or you don't have permission to edit it.
        </p>
        <Button onClick={() => navigate("/tools")} className="mt-4">
          Back to Tools
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(`/tools/${tool.id}`)} className="-ml-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card className="space-y-6 p-5 sm:p-7">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tool Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter tool name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="brand"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Brand (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., DeWalt, Milwaukee, Bosch" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="toolType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tool type (Optional)</FormLabel>
                <FormControl>
                  <ToolTypeSelect value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormDescription>
                  The standard type lets Projects match this tool exactly.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="shortDescription"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Short description</FormLabel>
                <FormControl>
                  <Input
                    placeholder="One-line summary, shown in cards and search"
                    maxLength={200}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="commonUses"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Common uses</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={"One per line, e.g.\n- Drilling holes in wood\n- Driving screws"}
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Collapsible open={isSectionsOpen} onOpenChange={setIsSectionsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" type="button" className="-ml-2 flex h-auto min-h-11 max-w-full items-center justify-start gap-2 whitespace-normal px-2 py-2 text-left">
                {isSectionsOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                More details (how to use, projects, safety, tips)
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 mt-4">
              <FormField
                control={form.control}
                name="howToUse"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How to use</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={"Step-by-step usage. One step per line:\n- Step 1\n- Step 2"}
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="commonProjects"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Common projects</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={"Examples of projects this tool is great for:\n- Building a deck\n- Hanging shelves"}
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="safetyTips"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Safety tips</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={"PPE & important warnings, one per line:\n- Wear safety glasses\n- Disconnect before changing bits"}
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CollapsibleContent>
          </Collapsible>

          <div className="grid gap-6 md:grid-cols-3">
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={loadingCategories}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={
                          loadingCategories 
                            ? "Loading categories..." 
                            : "Select a category"
                        } />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Condition</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(toolConditionLabels).map(([value, label]) => (
                        <SelectItem
                          key={value}
                          value={value}
                        >
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="powerSource"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Power Source (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select power" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(toolPowerSourceLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          <PowerSourceIcon source={value} showLabel />
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Advanced Group Visibility Settings */}
          {groups.length > 0 && (
            <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" type="button" className="-ml-2 flex h-auto min-h-11 max-w-full items-center justify-start gap-2 whitespace-normal px-2 py-2 text-left">
                  {isAdvancedOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                  Advanced: Group Visibility Settings
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4 space-y-4 rounded-2xl bg-secondary p-4">
                <div className="text-sm text-muted-foreground mb-3">
                  By default, your tool will be visible to all groups you're a member of. 
                  Check the boxes below to hide this tool from specific groups.
                </div>
                <FormField
                  control={form.control}
                  name="hiddenFromGroups"
                  render={() => (
                    <FormItem>
                      <FormLabel>Hide this tool from:</FormLabel>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {loadingGroups ? (
                          <div className="col-span-full text-center text-muted-foreground">
                            Loading groups...
                          </div>
                        ) : (
                          groups.map((group) => (
                            <FormField
                              key={group.id}
                              control={form.control}
                              name="hiddenFromGroups"
                              render={({ field }) => {
                                return (
                                  <FormItem
                                    key={group.id}
                                    className="flex flex-row items-start space-x-3 space-y-0"
                                  >
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(group.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value || [], group.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== group.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                      <FormLabel className="text-sm font-normal">
                                        {group.name}
                                      </FormLabel>
                                      {group.description && (
                                        <p className="text-xs text-muted-foreground">
                                          {group.description}
                                        </p>
                                      )}
                                    </div>
                                  </FormItem>
                                )
                              }}
                            />
                          ))
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CollapsibleContent>
            </Collapsible>
          )}
          
          <FormItem>
            <FormLabel>Tool Image</FormLabel>
            <div className="grid w-full gap-2">
              <div className="rounded-2xl bg-secondary p-4">
                {previewUrl ? (
                  <div className="relative aspect-video overflow-hidden rounded-xl">
                    <img
                      src={previewUrl}
                      alt="Tool preview"
                      className="h-full w-full object-cover"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRemovePhoto}
                      className="absolute right-3 top-3 h-11 shadow-card"
                    >
                      <Trash2 className="h-4 w-4" /> Remove photo
                    </Button>
                  </div>
                ) : (
                  <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/40 bg-card text-center">
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <p className="mt-2 text-sm font-medium">
                      Drag and drop or click to upload
                    </p>
                    <p className="text-xs text-muted-foreground">
                      JPG, PNG or WEBP (max 5MB)
                    </p>
                  </div>
                )}
                <Input
                  key={fileInputKey}
                  id="image-upload"
                  type="file"
                  className="mt-3 bg-card"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  onChange={handleFileChange}
                />
              </div>
              {photoRemoved && !previewUrl && (
                <p className="text-sm text-muted-foreground">
                  The photo will be removed when you update the tool.
                </p>
              )}
              {form.formState.errors.image && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.image.message}
                </p>
              )}
            </div>
          </FormItem>
          
          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/tools/${tool.id}`, { replace: true })}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || loadingCategories || categories.length === 0}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating Tool...
                </>
              ) : (
                "Update Tool"
              )}
            </Button>
          </div>
          </Card>
        </form>
      </Form>
    </div>
  );
};

export default EditTool;
