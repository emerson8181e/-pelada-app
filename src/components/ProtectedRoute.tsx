import { Navigate } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

/**
 * First gate: requires a Supabase session. Optional `role` narrows to app_roles from `useAuth`.
 */
export const ProtectedRoute = ({
  children,
  role,
}: {
  children: ReactNode;
  role?: "ceo" | "admin_time" | "jogador";
}) => {
  const { user, loading, roles } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Verificando login...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && !roles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
