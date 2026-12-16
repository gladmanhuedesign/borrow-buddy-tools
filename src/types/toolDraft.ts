export interface ToolAISuggestion {
  tool_name: string;
  category: string;
  condition: string;
  confidence: number;
  brand?: string;
  power_source?: string;
  tool_type?: string;
  short_description?: string;
  common_uses?: string[];
  how_to_use?: string[];
  common_projects?: string[];
  safety_tips?: string[];
}

export interface ToolDraft {
  id: string;
  file: File;
  imagePreview: string;
  aiSuggestion: ToolAISuggestion | null;
  formData: {
    name: string;
    categoryId: string;
    condition: string;
    hiddenFromGroups?: string[];
    brand?: string;
    powerSource?: string;
    toolType?: string;
    shortDescription?: string;
    commonUses?: string;
    howToUse?: string;
    commonProjects?: string;
    safetyTips?: string;
  };
  status: 'pending' | 'analyzing' | 'analyzed' | 'edited' | 'error';
  error?: string;
}
