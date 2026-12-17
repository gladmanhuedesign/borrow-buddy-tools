
import { uniqueChannelName } from "@/utils/realtimeChannel";
import { Link, useLocation } from "@/lib/router-compat";
import { Home, Hammer, UsersRound, InboxIcon, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useNotifications } from "@/hooks/useNotifications";

const MobileNavigation = () => {
  const location = useLocation();
  const { currentUser } = useAuth();
  const [invitationCount, setInvitationCount] = useState(0);
  const { unreadCount } = useNotifications();
  
  useEffect(() => {
    if (!currentUser?.email) return;

    const fetchInvitationCount = async () => {
      const { count, error } = await supabase
        .from('group_invites')
        .select('*', { count: 'exact', head: true })
        .eq('email', currentUser.email);
      
      if (error) {
        console.error('Error fetching invitation count:', error);
        return;
      }
      
      setInvitationCount(count || 0);
    };

    fetchInvitationCount();
    
    const channel = supabase
      .channel(uniqueChannelName('invitation-changes'))
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'group_invites' }, 
        () => {
          fetchInvitationCount();
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.email]);
  
  const navItems = [
    {
      label: "Home",
      icon: <Home className="h-5 w-5" />,
      href: "/dashboard",
      notification: unreadCount > 0 ? (
        <Badge variant="destructive" className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 flex items-center justify-center text-[10px] bg-danger text-white">
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      ) : null
    },
    {
      label: "Tools",
      icon: <Hammer className="h-5 w-5" />,
      href: "/tools"
    },
    {
      label: "Groups",
      icon: <UsersRound className="h-5 w-5" />,
      href: "/groups",
      notification: invitationCount > 0 ? (
        <Badge variant="destructive" className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 flex items-center justify-center text-[10px] bg-danger text-white">
          {invitationCount}
        </Badge>
      ) : null
    },
    {
      label: "Projects",
      icon: <ClipboardList className="h-5 w-5" />,
      href: "/projects"
    },
    {
      label: "Requests",
      icon: <InboxIcon className="h-5 w-5" />,
      href: "/requests"
    }
  ];
  
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 z-40 w-full border-t border-header-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-5 gap-1 px-2 py-1.5">
        {navItems.map((item) => {
          const active = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center rounded-2xl py-1.5 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                active ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="relative">
                {item.icon}
                {item.notification}
              </span>
              <span className="mt-0.5 text-xs">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNavigation;
