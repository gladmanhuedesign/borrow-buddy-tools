
import { Navigate, Outlet, useLocation } from "@/lib/router-compat";
import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

const RequireAuth = () => {
  const { isAuthenticated, loading } = useAuth();
  const { pathname } = useLocation();
  // Where to return to after signing in. Kept stable so the redirect runs once.
  const loginState = useMemo(() => ({ from: { pathname } }), [pathname]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={loginState} replace />;
  }

  return <Outlet />;
};

export default RequireAuth;
