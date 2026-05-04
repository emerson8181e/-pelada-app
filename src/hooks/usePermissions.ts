import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Shape returned to screens and route guards (always real booleans). */
export type UsePermissionsResult = {
  isCEO: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  canCreateAdmin: boolean;
  /** CEO or dono da pelada — alinhado a criar `partidas` no backend. */
  canCreateMatch: boolean;
  loading: boolean;
};

const OP = "usePermissions";

/**
 * Fetches permission flags for the **current Supabase session** and an optional pelada.
 *
 * Flow:
 * 1. `supabase.auth.getUser()` — user id comes from the validated session (not client guesswork).
 * 2. Global CEO: `user_roles.role = 'ceo'` (no pelada required).
 * 3. If `peladaId` is set: owner, admin_time role, or `times.admin_user_id` for that pelada.
 * 4. `canCreateMatch`: CEO global ou dono da pelada (INSERT em `partidas` no RLS).
 *
 * Note: Pelada-scoped queries are skipped when `peladaId` is missing, but CEO is still resolved
 * so screens like `/dashboard` can show global CEO tools without a selected pelada.
 */
export function usePermissions(peladaId: string | undefined): UsePermissionsResult {
  const [isCEO, setIsCEO] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setIsCEO(false);
      setIsOwner(false);
      setIsAdmin(false);

      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (cancelled) return;

      if (authErr) {
        console.error(`[${OP}] getUser failed`, { message: authErr.message });
        setLoading(false);
        return;
      }

      const userId = authData.user?.id;
      if (!userId) {
        setLoading(false);
        return;
      }

      // CEO is global: safe to query with only userId (no peladaId required).
      const { data: ceoRows, error: ceoErr } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .eq("role", "ceo")
        .limit(1);

      if (cancelled) return;

      if (ceoErr) {
        console.error(`[${OP}] isCEO query`, { message: ceoErr.message });
        setLoading(false);
        return;
      }

      const ceo = (ceoRows?.length ?? 0) > 0;
      setIsCEO(ceo);

      // Owner / admin flags need a pelada — do not hit those tables without peladaId.
      if (!peladaId) {
        setLoading(false);
        return;
      }

      const [ownerRes, adminRoleRes, teamAdminRes] = await Promise.all([
        supabase
          .from("peladas")
          .select("id")
          .eq("id", peladaId)
          .eq("ceo_id", userId)
          .limit(1),
        supabase
          .from("user_roles")
          .select("id")
          .eq("user_id", userId)
          .eq("role", "admin_time")
          .eq("pelada_id", peladaId)
          .limit(1),
        supabase
          .from("times")
          .select("id")
          .eq("pelada_id", peladaId)
          .eq("admin_user_id", userId)
          .limit(1),
      ]);

      if (cancelled) return;

      if (ownerRes.error) {
        console.error(`[${OP}] isOwner query`, { message: ownerRes.error.message });
      }
      if (adminRoleRes.error) {
        console.error(`[${OP}] admin_time role query`, { message: adminRoleRes.error.message });
      }
      if (teamAdminRes.error) {
        console.error(`[${OP}] times.admin_user_id query`, { message: teamAdminRes.error.message });
      }

      const ownerOk = !ownerRes.error && (ownerRes.data?.length ?? 0) > 0;
      const adminOk =
        (!adminRoleRes.error && (adminRoleRes.data?.length ?? 0) > 0) ||
        (!teamAdminRes.error && (teamAdminRes.data?.length ?? 0) > 0);

      setIsOwner(ownerOk);
      setIsAdmin(adminOk);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [peladaId]);

  const canCreateAdmin = useMemo(() => Boolean(isCEO || isOwner), [isCEO, isOwner]);
  const canCreateMatch = useMemo(
    () => Boolean(peladaId && (isCEO || isOwner)),
    [peladaId, isCEO, isOwner],
  );

  return { isCEO, isOwner, isAdmin, canCreateAdmin, canCreateMatch, loading };
}
