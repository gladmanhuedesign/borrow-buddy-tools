
import { useAddTools } from "@/components/add-tool/AddToolsSheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";

export const QuickActions = () => {
  const { open: openAddTools } = useAddTools();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-bold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <Button 
          variant="action"
          onClick={openAddTools}
          className="w-full h-auto rounded-[20px] py-5 md:py-6 text-left flex items-center justify-start space-x-4"
        >
          <PlusCircle className="h-6 w-6" /> 
          <div>
            <div className="font-semibold text-base">Add a Tool</div>
            <div className="text-sm font-normal text-action-foreground">Share your tools with your groups</div>
          </div>
        </Button>
      </CardContent>
    </Card>
  );
};
