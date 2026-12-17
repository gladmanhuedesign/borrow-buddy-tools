
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { uniqueChannelName } from "@/utils/realtimeChannel";

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data: any;
  read: boolean;
  created_at: string;
  updated_at: string;
}


type NotificationListener = () => void;

const liveSubscriptions = new Map<
  string,
  { listeners: Set<NotificationListener>; stop: () => void }
>();

const subscribeToNotifications = (userId: string, listener: NotificationListener) => {
  let entry = liveSubscriptions.get(userId);
  if (!entry) {
    const listeners = new Set<NotificationListener>();
    const channel = supabase
      .channel(uniqueChannelName(`notifications-changes-${userId}`))
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          // One refetch covers every component: they share the same query
          const [first] = listeners;
          first?.();
        },
      )
      .subscribe();
    entry = { listeners, stop: () => void supabase.removeChannel(channel) };
    liveSubscriptions.set(userId, entry);
  }
  const current = entry;
  current.listeners.add(listener);

  return () => {
    current.listeners.delete(listener);
    if (current.listeners.size === 0 && liveSubscriptions.get(userId) === current) {
      liveSubscriptions.delete(userId);
      current.stop();
    }
  };
};

export const useNotifications = () => {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data: notifications = [], refetch } = useQuery({
    queryKey: ['notifications', currentUser?.id],
    queryFn: async () => {
      if (!currentUser) return [];
      
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) {
        console.error('Error fetching notifications:', error);
        return [];
      }
      
      return data as Notification[];
    },
    enabled: !!currentUser
  });

  // Get unread count
  const unreadCount = notifications.filter(n => !n.read).length;

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    if (!currentUser) return;
    
    const { error } = await supabase
      .from('notifications')
      .update({ read: true, updated_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('user_id', currentUser.id);
    
    if (error) {
      console.error('Error marking notification as read:', error);
      return;
    }
    
    // Refetch to update the UI
    refetch();
  };

  // Mark all as read
  const markAllAsRead = async () => {
    if (!currentUser) return;
    
    const { error } = await supabase
      .from('notifications')
      .update({ read: true, updated_at: new Date().toISOString() })
      .eq('user_id', currentUser.id)
      .eq('read', false);
    
    if (error) {
      console.error('Error marking all notifications as read:', error);
      return;
    }
    
    refetch();
  };

  // One shared live subscription per user, however many components use this hook
  const userId = currentUser?.id;
  useEffect(() => {
    if (!userId) return;
    return subscribeToNotifications(userId, () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', userId] });
    });
  }, [userId, queryClient]);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    refetch
  };
};
