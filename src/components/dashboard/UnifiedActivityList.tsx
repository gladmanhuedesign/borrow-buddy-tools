import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useToolPhotos } from "@/hooks/useToolPhotos";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { ArrowDownLeft, ArrowUpRight, Clock, MessageCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PhotoTile } from "@/components/tools/PhotoTile";
import { activityHeadline, sortByUrgency } from "@/utils/activityOrder";

type ActivityType = "borrowing" | "lending" | "pending_to_me" | "pending_from_me";

type ActivityItem = {
  id: string;
  type: ActivityType;
  tool_id: string;
  tool_name: string;
  tool_image: string | null;
  tool_type: string | null;
  status: string;
  start_date?: string;
  end_date?: string;
  other_party_name: string;
  other_party_avatar?: string | null;
  message?: string;
  unread_messages: number;
  total_messages: number;
  isOverdue?: boolean;
};

const getActivityBadge = (type: ActivityType) => {
  switch (type) {
    case "borrowing":
      return { label: "Borrowing", variant: "outline" as const, icon: ArrowDownLeft };
    case "lending":
      return { label: "Lending", variant: "outline" as const, icon: ArrowUpRight };
    case "pending_to_me":
      return { label: "Pending Request", variant: "outline" as const, icon: Clock };
    case "pending_from_me":
      return { label: "Your Request", variant: "outline" as const, icon: Clock };
  }
};

const getStatusVariant = (status: string, isOverdue: boolean): "default" | "secondary" | "destructive" | "outline" | "warning" | "success" => {
  if (isOverdue) return "destructive";
  switch (status) {
    case "pending": return "warning";
    case "approved": return "success";
    case "picked_up": return "outline";
    case "return_pending": return "warning";
    default: return "outline";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "pending": return "Pending";
    case "approved": return "Approved";
    case "picked_up": return "In Use";
    case "return_pending": return "Return Pending";
    case "overdue": return "Overdue";
    default: return status;
  }
};

export const UnifiedActivityList = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [processingId, setProcessingId] = useState<string | null>(null);

  const { data: activities = [], isLoading, refetch } = useQuery({
    queryKey: ['unified-activities', currentUser?.id],
    queryFn: async () => {
      if (!currentUser) return [];

      const allActivities: ActivityItem[] = [];

      // Fetch borrowing items
      const { data: borrowing } = await supabase
        .from('tool_requests')
        .select(`
          id,
          status,
          start_date,
          end_date,
          tools (
            id,
            name,
            image_url,
            tool_type,
            profiles (display_name, avatar_url)
          )
        `)
        .eq('requester_id', currentUser.id)
        .in('status', ['approved', 'picked_up', 'return_pending', 'overdue']);

      if (borrowing) {
        for (const item of borrowing) {
          const { count: unreadCount } = await supabase
            .from('request_messages')
            .select('*', { count: 'exact', head: true })
            .eq('request_id', item.id)
            .eq('is_read', false)
            .neq('sender_id', currentUser.id);
          
          const { count: totalCount } = await supabase
            .from('request_messages')
            .select('*', { count: 'exact', head: true })
            .eq('request_id', item.id);

          const isOverdue = new Date(item.end_date) < new Date() && item.status !== 'returned';

          allActivities.push({
            id: item.id,
            type: 'borrowing',
            tool_id: (item.tools as any).id,
            tool_name: (item.tools as any).name,
            tool_image: (item.tools as any).image_url,
            tool_type: (item.tools as any).tool_type ?? null,
            status: item.status,
            start_date: item.start_date,
            end_date: item.end_date,
            other_party_name: (item.tools as any).profiles?.display_name || 'Unknown',
            other_party_avatar: (item.tools as any).profiles?.avatar_url,
            unread_messages: unreadCount || 0,
            total_messages: totalCount || 0,
            isOverdue
          });
        }
      }

      // Fetch lending items
      const { data: tools } = await supabase
        .from('tools')
        .select('id')
        .eq('owner_id', currentUser.id);

      if (tools && tools.length > 0) {
        const toolIds = tools.map(t => t.id);
        
        const { data: lending } = await supabase
          .from('tool_requests')
          .select(`
            id,
            status,
            start_date,
            end_date,
            tools!inner (
              id,
              name,
              image_url,
              tool_type
            ),
            profiles!tool_requests_requester_id_fkey (
              display_name,
              avatar_url
            )
          `)
          .in('tool_id', toolIds)
          .in('status', ['approved', 'picked_up', 'return_pending', 'overdue']);

        if (lending) {
          for (const item of lending) {
            const { count: unreadCount } = await supabase
              .from('request_messages')
              .select('*', { count: 'exact', head: true })
              .eq('request_id', item.id)
              .eq('is_read', false)
              .neq('sender_id', currentUser.id);
            
            const { count: totalCount } = await supabase
              .from('request_messages')
              .select('*', { count: 'exact', head: true })
              .eq('request_id', item.id);

            const isOverdue = new Date(item.end_date) < new Date() && item.status !== 'returned';

            allActivities.push({
              id: item.id,
              type: 'lending',
              tool_id: (item.tools as any).id,
              tool_name: (item.tools as any).name,
              tool_image: (item.tools as any).image_url,
              tool_type: (item.tools as any).tool_type ?? null,
              status: item.status,
              start_date: item.start_date,
              end_date: item.end_date,
              other_party_name: (item.profiles as any)?.display_name || 'Unknown',
              other_party_avatar: (item.profiles as any)?.avatar_url,
              unread_messages: unreadCount || 0,
              total_messages: totalCount || 0,
              isOverdue
            });
          }
        }

        // Fetch pending requests to me
        const { data: pendingToMe } = await supabase
          .from('tool_requests')
          .select(`
            id,
            status,
            message,
            tools (
              id,
              name,
              image_url,
              tool_type
            ),
            profiles (
              display_name,
              avatar_url
            )
          `)
          .in('tool_id', toolIds)
          .eq('status', 'pending');

        if (pendingToMe) {
          for (const item of pendingToMe) {
            allActivities.push({
              id: item.id,
              type: 'pending_to_me',
              tool_id: (item.tools as any).id,
              tool_name: (item.tools as any).name,
              tool_image: (item.tools as any).image_url,
              tool_type: (item.tools as any).tool_type ?? null,
              status: item.status,
              other_party_name: (item.profiles as any)?.display_name || 'Unknown',
              other_party_avatar: (item.profiles as any)?.avatar_url,
              message: item.message || '',
              unread_messages: 0,
              total_messages: 0
            });
          }
        }
      }

      // Fetch pending requests from me
      const { data: pendingFromMe } = await supabase
        .from('tool_requests')
        .select(`
          id,
          status,
          message,
          tools (
            id,
            name,
            image_url,
            tool_type,
            profiles (
              display_name,
              avatar_url
            )
          )
        `)
        .eq('requester_id', currentUser.id)
        .eq('status', 'pending');

      if (pendingFromMe) {
        for (const item of pendingFromMe) {
          allActivities.push({
            id: item.id,
            type: 'pending_from_me',
            tool_id: (item.tools as any).id,
            tool_name: (item.tools as any).name,
            tool_image: (item.tools as any).image_url,
            tool_type: (item.tools as any).tool_type ?? null,
            status: item.status,
            other_party_name: (item.tools as any).profiles?.display_name || 'Unknown',
            other_party_avatar: (item.tools as any).profiles?.avatar_url,
            message: item.message || '',
            unread_messages: 0,
            total_messages: 0
          });
        }
      }

      return allActivities;
    },
    enabled: !!currentUser
  });

  // Tools without a photo of their own show their tool type's stand-in.
  const { photoFor } = useToolPhotos(
    activities.map((a) => ({ imageUrl: a.tool_image, toolType: a.tool_type })),
  );

  const handleAction = async (requestId: string, action: 'approve' | 'deny' | 'cancel' | 'confirm_pickup' | 'initiate_return' | 'confirm_return') => {
    setProcessingId(requestId);
    
    try {
      let updateData: any = {};
      let successMessage = '';

      switch (action) {
        case 'approve':
          updateData = { status: 'approved' };
          successMessage = 'Request approved';
          break;
        case 'deny':
          updateData = { status: 'denied' };
          successMessage = 'Request denied';
          break;
        case 'cancel':
          updateData = { status: 'canceled' };
          successMessage = 'Request canceled';
          break;
        case 'confirm_pickup':
          updateData = { status: 'picked_up', picked_up_at: new Date().toISOString() };
          successMessage = 'Pickup confirmed';
          break;
        case 'initiate_return':
          updateData = { status: 'return_pending' };
          successMessage = 'Return initiated';
          break;
        case 'confirm_return':
          updateData = { status: 'returned', returned_at: new Date().toISOString() };
          successMessage = 'Return confirmed';
          break;
      }

      const { error } = await supabase
        .from('tool_requests')
        .update(updateData)
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: "Success",
        description: successMessage,
      });

      refetch();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const shell = (content: React.ReactNode) => (
    <section aria-labelledby="who-has-what" className="space-y-4">
      <h2 id="who-has-what" className="text-[22px] font-extrabold leading-tight">Who has what</h2>
      {content}
    </section>
  );

  if (isLoading) {
    return shell(
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:auto-rows-[200px]" aria-busy="true">
        {["min-h-[280px] md:col-span-2 md:row-span-2", "min-h-[300px] md:min-h-0", "min-h-[300px] md:min-h-0"].map((size, i) => (
          <div key={i} className={cn("flex animate-pulse flex-col justify-end rounded-3xl bg-secondary p-3", size)}>
            <div className="space-y-2 rounded-[18px] bg-card p-3.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return shell(
      <p className="py-10 text-center text-muted-foreground">No active borrowing, lending, or pending requests</p>
    );
  }

  const renderActions = (activity: ActivityItem) => {
    const busy = processingId === activity.id;
    if (activity.type === 'pending_to_me') {
      return (
        <>
          <Button size="sm" onClick={() => handleAction(activity.id, 'approve')} disabled={busy}>
            Approve
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleAction(activity.id, 'deny')} disabled={busy}>
            Deny
          </Button>
        </>
      );
    }
    if (activity.type === 'pending_from_me') {
      return (
        <Button size="sm" variant="secondary" onClick={() => handleAction(activity.id, 'cancel')} disabled={busy}>
          Cancel Request
        </Button>
      );
    }
    if (activity.type === 'borrowing' && activity.status === 'approved') {
      return (
        <Button size="sm" onClick={() => handleAction(activity.id, 'confirm_pickup')} disabled={busy}>
          Confirm Pickup
        </Button>
      );
    }
    if (activity.type === 'borrowing' && (activity.status === 'picked_up' || activity.status === 'overdue')) {
      return (
        <Button size="sm" onClick={() => handleAction(activity.id, 'initiate_return')} disabled={busy}>
          Initiate Return
        </Button>
      );
    }
    if (activity.type === 'lending' && activity.status === 'return_pending') {
      return (
        <Button size="sm" onClick={() => handleAction(activity.id, 'confirm_return')} disabled={busy}>
          Confirm Return
        </Button>
      );
    }
    return null;
  };

  const personLine = (activity: ActivityItem) =>
    activity.type === 'borrowing' ? `from ${activity.other_party_name}` :
    activity.type === 'lending' ? `to ${activity.other_party_name}` :
    `by ${activity.other_party_name}`;

  const dueLine = (activity: ActivityItem) =>
    activity.end_date && (
      <div
        className={cn(
          "flex items-center text-sm",
          activity.isOverdue ? "font-semibold text-danger" : "text-muted-foreground",
        )}
      >
        <Clock className="h-3.5 w-3.5 mr-1.5" />
        Due: {format(new Date(activity.end_date), "MMM d, yyyy")}
      </div>
    );

  const fullDetails = (activity: ActivityItem, className?: string) => (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <UserAvatar
          displayName={activity.other_party_name}
          avatarUrl={activity.other_party_avatar}
          size="sm"
        />
        <span className="truncate">{personLine(activity)}</span>
      </div>
      {dueLine(activity)}
    </div>
  );

  const renderTile = (activity: ActivityItem, size: "normal" | "large" | "small", className?: string) => {
    const badgeInfo = getActivityBadge(activity.type);
    const BadgeIcon = badgeInfo.icon;

    return (
      <PhotoTile
        key={activity.id}
        size={size}
        className={className}
        to={`/requests/${activity.id}`}
        title={size === "large" ? activityHeadline(activity) : activity.tool_name}
        imageUrl={photoFor({ imageUrl: activity.tool_image, toolType: activity.tool_type }).url}
        leading={
          size === "large" ? (
            <UserAvatar
              displayName={activity.other_party_name}
              avatarUrl={activity.other_party_avatar}
              size="md"
              className="self-start"
            />
          ) : undefined
        }
        topLeft={
          <Badge variant="outline" className="flex items-center gap-1.5">
            <BadgeIcon className="h-3 w-3" />
            {badgeInfo.label}
          </Badge>
        }
        topRight={
          <>
            {/* Show overdue OR status, not both */}
            {activity.isOverdue ? (
              <Badge variant="destructive">Overdue</Badge>
            ) : (
              <Badge variant={getStatusVariant(activity.status, false)}>
                {getStatusLabel(activity.status)}
              </Badge>
            )}
            {activity.unread_messages > 0 && (
              <Badge variant="default">
                <MessageCircle className="h-3 w-3 mr-1" />
                {activity.unread_messages}
              </Badge>
            )}
          </>
        }
        actions={renderActions(activity)}
      >
        {size === "large" && dueLine(activity)}
        {size === "normal" && fullDetails(activity)}
        {size === "small" && (
          <>
            {/* Phones show the tile at normal size with the full details */}
            {fullDetails(activity, "md:hidden")}
            <p
              className={cn(
                "hidden truncate text-sm md:block",
                activity.isOverdue ? "font-semibold text-danger" : "text-muted-foreground",
              )}
            >
              {activity.end_date
                ? `Due ${format(new Date(activity.end_date), "MMM d")} · ${personLine(activity)}`
                : personLine(activity)}
            </p>
          </>
        )}
      </PhotoTile>
    );
  };

  const [featured, ...others] = sortByUrgency(activities);
  if (!featured) return null;
  const side = others.slice(0, 2);
  const rest = others.slice(2);

  return shell(
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:auto-rows-[minmax(200px,auto)]">
        {renderTile(
          featured,
          "large",
          cn("md:row-span-2", side.length === 0 ? "md:col-span-3" : "md:col-span-2"),
        )}
        {side.map((activity) =>
          renderTile(activity, "small", side.length === 1 ? "md:row-span-2" : undefined),
        )}
      </div>
      {rest.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {rest.map((activity) => renderTile(activity, "normal"))}
        </div>
      )}
    </div>
  );
};
