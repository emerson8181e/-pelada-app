/**
 * Client-side permission helpers (anon key + user session / RLS).
 * Same rules as supabase/functions/_shared/permissions.ts for consistent UX checks.
 *
 * Example (hide CEO-only actions):
 * ```ts
 * const user = (await supabase.auth.getUser()).data.user;
 * if (!user) return;
 * if (await canCreatePeladaAdmin(user.id, peladaId)) {
 *   // show "Criar admin de time"
 * }
 * ```
 *
 * Example (route guard for pelada admin area):
 * ```ts
 * if (!(await isPeladaAdmin(user.id, peladaId))) redirect("/");
 * ```
 */
import { supabase } from "@/integrations/supabase/client";

const OP = "permissions";

/** Global CEO: user_roles.role = "ceo" for this user. */
export async function isCEO(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "ceo")
      .limit(1);

    if (error) {
      console.error(`[${OP}] isCEO`, { operation: "isCEO", userId, message: error.message });
      return false;
    }
    return (data?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isCEO`, { operation: "isCEO", userId, message: (e as Error).message });
    return false;
  }
}

/** Pelada owner: peladas.ceo_id matches user. */
export async function isPeladaOwner(userId: string, peladaId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("peladas")
      .select("id")
      .eq("id", peladaId)
      .eq("ceo_id", userId)
      .limit(1);

    if (error) {
      console.error(`[${OP}] isPeladaOwner`, { operation: "isPeladaOwner", userId, peladaId, message: error.message });
      return false;
    }
    return (data?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isPeladaOwner`, {
      operation: "isPeladaOwner",
      userId,
      peladaId,
      message: (e as Error).message,
    });
    return false;
  }
}

/**
 * Pelada admin: admin_time row for this pelada, or admin_user_id on a time in this pelada.
 * (Aligns with who can manage jogadores via Edge Function rules.)
 */
export async function isPeladaAdmin(userId: string, peladaId: string): Promise<boolean> {
  try {
    const { data: roleRows, error: roleErr } = await supabase
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "admin_time")
      .eq("pelada_id", peladaId)
      .limit(1);

    if (roleErr) {
      console.error(`[${OP}] isPeladaAdmin roles`, {
        operation: "isPeladaAdmin",
        userId,
        peladaId,
        role: "admin_time",
        message: roleErr.message,
      });
      return false;
    }
    if ((roleRows?.length ?? 0) > 0) return true;

    const { data: timeRows, error: timeErr } = await supabase
      .from("times")
      .select("id")
      .eq("pelada_id", peladaId)
      .eq("admin_user_id", userId)
      .limit(1);

    if (timeErr) {
      console.error(`[${OP}] isPeladaAdmin times`, {
        operation: "isPeladaAdmin",
        userId,
        peladaId,
        message: timeErr.message,
      });
      return false;
    }
    return (timeRows?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isPeladaAdmin`, {
      operation: "isPeladaAdmin",
      userId,
      peladaId,
      message: (e as Error).message,
    });
    return false;
  }
}

/** CEO (global) or owner of this pelada may create admin_time accounts. */
export async function canCreatePeladaAdmin(userId: string, peladaId: string): Promise<boolean> {
  if (await isCEO(userId)) return true;
  if (await isPeladaOwner(userId, peladaId)) return true;
  console.warn(`[${OP}] canCreatePeladaAdmin denied`, { operation: "canCreatePeladaAdmin", userId, peladaId });
  return false;
}

/** CEO global ou dono da pelada podem registrar novas partidas (RLS em `partidas`). */
export async function canCreateMatch(userId: string, peladaId: string): Promise<boolean> {
  if (await isCEO(userId)) return true;
  if (await isPeladaOwner(userId, peladaId)) return true;
  return false;
}
