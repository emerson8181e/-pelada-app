/**
 * Server-side permission helpers (service-role Supabase client).
 * Mirrors src/lib/permissions.ts so Edge Functions and the app enforce the same rules.
 *
 * Rules (high level):
 * - CEO: row in user_roles with role = "ceo" (global / platform).
 * - Pelada owner: peladas.ceo_id === user (per-pelada).
 * - Creating admin_time: only CEO or pelada owner; time must belong to pelada.
 * - Pelada admin (UI / jogador flows): admin_time scoped to pelada OR times.admin_user_id.
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const OP = "permissions";

/** Global CEO via user_roles (use .limit(1); never maybeSingle — duplicates possible). */
export async function isCEO(admin: SupabaseClient, userId: string): Promise<boolean> {
  try {
    const { data, error } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "ceo")
      .limit(1);

    if (error) {
      console.error(`[${OP}] isCEO query failed`, { operation: "isCEO", userId, message: error.message });
      return false;
    }
    return (data?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isCEO unexpected`, { operation: "isCEO", userId, message: (e as Error).message });
    return false;
  }
}

/** Pelada owner: pelada row exists with this ceo_id. */
export async function isPeladaOwner(admin: SupabaseClient, userId: string, peladaId: string): Promise<boolean> {
  try {
    const { data, error } = await admin
      .from("peladas")
      .select("id")
      .eq("id", peladaId)
      .eq("ceo_id", userId)
      .limit(1);

    if (error) {
      console.error(`[${OP}] isPeladaOwner query failed`, {
        operation: "isPeladaOwner",
        userId,
        peladaId,
        message: error.message,
      });
      return false;
    }
    return (data?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isPeladaOwner unexpected`, {
      operation: "isPeladaOwner",
      userId,
      peladaId,
      message: (e as Error).message,
    });
    return false;
  }
}

/**
 * User is a "pelada admin": has admin_time in user_roles for this pelada,
 * or is designated admin of at least one time in this pelada.
 */
export async function isPeladaAdmin(admin: SupabaseClient, userId: string, peladaId: string): Promise<boolean> {
  try {
    const { data: roleRows, error: roleErr } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "admin_time")
      .eq("pelada_id", peladaId)
      .limit(1);

    if (roleErr) {
      console.error(`[${OP}] isPeladaAdmin user_roles failed`, {
        operation: "isPeladaAdmin",
        userId,
        peladaId,
        role: "admin_time",
        message: roleErr.message,
      });
      return false;
    }
    if ((roleRows?.length ?? 0) > 0) return true;

    const { data: timeRows, error: timeErr } = await admin
      .from("times")
      .select("id")
      .eq("pelada_id", peladaId)
      .eq("admin_user_id", userId)
      .limit(1);

    if (timeErr) {
      console.error(`[${OP}] isPeladaAdmin times failed`, {
        operation: "isPeladaAdmin",
        userId,
        peladaId,
        message: timeErr.message,
      });
      return false;
    }
    return (timeRows?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isPeladaAdmin unexpected`, {
      operation: "isPeladaAdmin",
      userId,
      peladaId,
      message: (e as Error).message,
    });
    return false;
  }
}

/** Who may create a new admin_time account for this pelada: global CEO or pelada owner. */
export async function canCreatePeladaAdmin(
  admin: SupabaseClient,
  userId: string,
  peladaId: string,
): Promise<boolean> {
  const ceo = await isCEO(admin, userId);
  if (ceo) return true;
  const owner = await isPeladaOwner(admin, userId, peladaId);
  if (owner) return true;
  console.warn(`[${OP}] canCreatePeladaAdmin denied`, {
    operation: "canCreatePeladaAdmin",
    userId,
    peladaId,
  });
  return false;
}

/** CEO global ou dono da pelada — mesma regra que RLS de INSERT em `partidas`. */
export async function canCreateMatch(
  admin: SupabaseClient,
  userId: string,
  peladaId: string,
): Promise<boolean> {
  if (await isCEO(admin, userId)) return true;
  if (await isPeladaOwner(admin, userId, peladaId)) return true;
  return false;
}

/**
 * CEO or pelada owner for a given pelada (when peladaId is set); if peladaId is missing, only global CEO.
 * Used for jogador creation and other pelada-scoped actions.
 */
export async function canManagePeladaAsCeoOrOwner(
  admin: SupabaseClient,
  userId: string,
  peladaId: string | null | undefined,
): Promise<boolean> {
  const ceo = await isCEO(admin, userId);
  if (ceo) return true;
  if (peladaId) return isPeladaOwner(admin, userId, peladaId);
  return false;
}

/** Caller is the assigned admin of this time (times.admin_user_id). */
export async function isTimeAdmin(admin: SupabaseClient, userId: string, timeId: string): Promise<boolean> {
  try {
    const { data, error } = await admin
      .from("times")
      .select("id")
      .eq("id", timeId)
      .eq("admin_user_id", userId)
      .limit(1);

    if (error) {
      console.error(`[${OP}] isTimeAdmin query failed`, {
        operation: "isTimeAdmin",
        userId,
        timeId,
        message: error.message,
      });
      return false;
    }
    return (data?.length ?? 0) > 0;
  } catch (e) {
    console.error(`[${OP}] isTimeAdmin unexpected`, {
      operation: "isTimeAdmin",
      userId,
      timeId,
      message: (e as Error).message,
    });
    return false;
  }
}

/** Pelada row exists (by id). */
export async function assertPeladaExists(
  admin: SupabaseClient,
  peladaId: string,
): Promise<{ ok: true } | { ok: false }> {
  const { data, error } = await admin.from("peladas").select("id").eq("id", peladaId).limit(1);

  if (error) {
    console.error(`[${OP}] assertPeladaExists query failed`, {
      operation: "assertPeladaExists",
      peladaId,
      message: error.message,
    });
    return { ok: false };
  }
  if ((data?.length ?? 0) === 0) return { ok: false };
  return { ok: true };
}

/** Load time row and ensure it belongs to peladaId. */
export async function assertTimeInPelada(
  admin: SupabaseClient,
  timeId: string,
  peladaId: string,
): Promise<{ ok: true; pelada_id: string } | { ok: false }> {
  const { data, error } = await admin.from("times").select("id, pelada_id").eq("id", timeId).limit(2);

  if (error) {
    console.error(`[${OP}] assertTimeInPelada query failed`, {
      operation: "assertTimeInPelada",
      timeId,
      peladaId,
      message: error.message,
    });
    return { ok: false };
  }
  if (!data?.length) return { ok: false };
  if (data.length > 1) {
    console.warn(`[${OP}] assertTimeInPelada multiple rows for id`, { operation: "assertTimeInPelada", timeId });
  }
  const row = data[0];
  if (row.pelada_id !== peladaId) return { ok: false };
  return { ok: true, pelada_id: row.pelada_id };
}
