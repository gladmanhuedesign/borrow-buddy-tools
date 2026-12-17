import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const requestFormSchema = z.object({
  notes: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

const dateInputClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

interface RequestToolDialogProps {
  tool: { id: string; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dates to prefill (yyyy-mm-dd). Past dates are moved up to today. */
  defaultStartDate?: string | null;
  defaultEndDate?: string | null;
  /** Called with the new request's id after it has been created. */
  onCreated?: (requestId: string) => void | Promise<void>;
}

/**
 * The "Request to Borrow" dialog. Creates a normal tool request; used by the
 * tool page and by project checklists.
 */
export const RequestToolDialog = ({
  tool,
  open,
  onOpenChange,
  defaultStartDate,
  defaultEndDate,
  onCreated,
}: RequestToolDialogProps) => {
  const { currentUser } = useAuth();
  const [requesting, setRequesting] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: { notes: "", startDate: "", endDate: "" },
  });

  // Prefill each time the dialog opens
  useEffect(() => {
    if (!open) return;
    const start = defaultStartDate ? (defaultStartDate < today ? today : defaultStartDate) : "";
    const end = defaultEndDate ? (defaultEndDate < (start || today) ? start || today : defaultEndDate) : "";
    form.reset({ notes: "", startDate: start, endDate: end });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tool?.id, defaultStartDate, defaultEndDate]);

  const handleRequest = async (data: RequestFormValues) => {
    if (!tool || !currentUser) return;

    try {
      setRequesting(true);

      const { data: created, error } = await supabase
        .from("tool_requests")
        .insert({
          tool_id: tool.id,
          requester_id: currentUser.id,
          start_date: data.startDate,
          end_date: data.endDate,
          message: data.notes || null,
          status: "pending",
        })
        .select("id")
        .single();

      if (error) {
        console.error("Error creating request:", error);
        throw error;
      }

      toast({
        title: "Request sent",
        description: `Your request for "${tool.name}" has been sent to the owner.`,
      });

      onOpenChange(false);
      form.reset();
      await onCreated?.(created.id);
    } catch (error) {
      console.error("Request creation failed:", error);
      toast({
        title: "Request failed",
        description: "An error occurred while sending your request.",
        variant: "destructive",
      });
    } finally {
      setRequesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request to Borrow</DialogTitle>
          <DialogDescription>
            Send a request to borrow "{tool?.name}". The owner will be notified and can approve or deny your request.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleRequest)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <label htmlFor="request-start-date" className="text-sm font-medium">Start Date</label>
                    <FormControl>
                      <input id="request-start-date" type="date" min={today} className={dateInputClass} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <label htmlFor="request-end-date" className="text-sm font-medium">End Date</label>
                    <FormControl>
                      <input
                        id="request-end-date"
                        type="date"
                        min={form.watch("startDate") || today}
                        className={dateInputClass}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      placeholder="Add a message to the owner (optional)"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={requesting}>
                {requesting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
                  </>
                ) : (
                  "Send Request"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
