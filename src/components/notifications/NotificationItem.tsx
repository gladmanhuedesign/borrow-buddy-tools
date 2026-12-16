
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useNotifications, Notification } from "@/hooks/useNotifications";
import { 
  Users, 
  Hammer, 
  Check, 
  X, 
  Clock 
} from "lucide-react";

interface NotificationItemProps {
  notification: Notification;
  onClose?: () => void;
}

export const NotificationItem = ({ notification, onClose }: NotificationItemProps) => {
  const { markAsRead } = useNotifications();
  const navigate = useNavigate();

  const getIcon = () => {
    switch (notification.type) {
      case 'tool_request':
        return <Hammer className="h-4 w-4 text-brand" />;
      case 'request_approved':
        return <Check className="h-4 w-4 text-brand" />;
      case 'request_denied':
        return <X className="h-4 w-4 text-danger" />;
      case 'group_invite':
        return <Users className="h-4 w-4 text-foreground" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const handleClick = async () => {
    // Mark as read if not already read
    if (!notification.read) {
      await markAsRead(notification.id);
    }

    // Close dropdown
    if (onClose) {
      onClose();
    }

    // Navigate based on notification type
    switch (notification.type) {
      case 'tool_request':
      case 'request_approved':
      case 'request_denied':
      case 'message':
      case 'new_message':
        if (notification.data?.request_id) {
          navigate(`/requests/${notification.data.request_id}`);
        } else {
          navigate('/requests');
        }
        break;
      case 'group_invite':
        navigate('/groups/invitations');
        break;
      case 'tool_returned':
      case 'return_pending':
        if (notification.data?.request_id) {
          navigate(`/requests/${notification.data.request_id}`);
        } else {
          navigate('/requests');
        }
        break;
      default:
        // If there's a request_id in data, navigate to it
        if (notification.data?.request_id) {
          navigate(`/requests/${notification.data.request_id}`);
        }
        break;
    }
  };

  const timeAgo = formatDistanceToNow(new Date(notification.created_at), { 
    addSuffix: true 
  });

  return (
    <div
      onClick={handleClick}
      className={cn(
        "p-4 cursor-pointer hover:bg-muted transition-colors",
        !notification.read && "bg-brand-soft"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className={cn(
              "text-sm truncate",
              !notification.read && "font-semibold"
            )}>
              {notification.title}
            </h4>
            {!notification.read && (
              <div className="w-2 h-2 bg-brand rounded-full flex-shrink-0" />
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
            {notification.message}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {timeAgo}
          </p>
        </div>
      </div>
    </div>
  );
};
