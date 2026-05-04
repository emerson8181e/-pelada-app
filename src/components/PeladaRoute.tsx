import { ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { usePermissions } from "@/hooks/usePermissions";

/**
 * Pelada management shell: only **global CEO** or **pelada owner** (`peladas.ceo_id`) may proceed.
 * Must sit inside `ProtectedRoute` so the session already exists.
 */
export function PeladaRoute({ children }: { children: ReactNode }) {
  const { id: peladaId } = useParams();
  const { isCEO, isOwner, loading } = usePermissions(peladaId);

  if (!peladaId) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Verificando permissões...
      </div>
    );
  }

  const allowed = Boolean(isCEO || isOwner);
  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
