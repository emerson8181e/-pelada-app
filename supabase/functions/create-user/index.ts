import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsHeaders, json } from "../_shared/http-json.ts";
import {
  assertPeladaExists,
  assertTimeInPelada,
  canCreatePeladaAdmin,
  canManagePeladaAsCeoOrOwner,
  isTimeAdmin,
} from "../_shared/permissions.ts";

type Body = {
  username: string;
  password: string;
  nome: string;
  role: "admin_time" | "jogador";
  time_id?: string;
  pelada_id?: string;
  jogador_id?: string;
};

const OP = "create-user";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      console.warn(`[${OP}] missing Authorization`, { operation: OP, code: "NOT_AUTHENTICATED" });
      return json({ error: "Autenticação necessária (token ausente).", code: "NOT_AUTHENTICATED" }, 401);
    }

    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: uerr } = await userClient.auth.getUser();
    if (uerr || !userData.user) {
      console.warn(`[${OP}] session invalid`, {
        operation: OP,
        message: uerr?.message ?? "no user",
        code: "NOT_AUTHENTICATED",
      });
      return json({ error: "Sessão inválida ou expirada.", code: "NOT_AUTHENTICATED" }, 401);
    }

    const admin = createClient(url, service);
    const callerId = userData.user.id;

    let body: Body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Corpo da requisição inválido.", code: "INTERNAL_ERROR" }, 400);
    }

    const { username, password, nome, role, time_id, pelada_id, jogador_id } = body;

    console.info(`[${OP}] request`, {
      operation: OP,
      userId: callerId,
      peladaId: pelada_id,
      timeId: time_id,
      role,
    });

    if (!username || !password || !nome || !role) {
      return json({ error: "Campos obrigatórios faltando.", code: "INTERNAL_ERROR" }, 400);
    }
    if (password.length < 6) {
      return json({ error: "Senha precisa ter ao menos 6 caracteres.", code: "INTERNAL_ERROR" }, 400);
    }

    if (role === "admin_time") {
      if (!pelada_id) {
        console.warn(`[${OP}] admin_time without pelada_id`, { operation: OP, userId: callerId, role });
        return json({ error: "pelada_id é obrigatório para criar admin de time.", code: "INVALID_PELADA" }, 400);
      }
      if (!time_id) {
        console.warn(`[${OP}] admin_time without time_id`, { operation: OP, userId: callerId, peladaId: pelada_id, role });
        return json({ error: "time_id é obrigatório para criar admin de time.", code: "INVALID_TIME" }, 400);
      }

      const peladaOk = await assertPeladaExists(admin, pelada_id);
      if (!peladaOk.ok) {
        console.warn(`[${OP}] admin_time invalid pelada`, {
          operation: OP,
          userId: callerId,
          peladaId: pelada_id,
          timeId: time_id,
          role,
        });
        return json({ error: "Pelada não encontrada.", code: "INVALID_PELADA" }, 400);
      }

      const allowed = await canCreatePeladaAdmin(admin, callerId, pelada_id);
      if (!allowed) {
        console.warn(`[${OP}] admin_time forbidden`, {
          operation: OP,
          userId: callerId,
          peladaId: pelada_id,
          timeId: time_id,
          role: "admin_time",
        });
        return json(
          { error: "Apenas CEO ou dono da pelada pode criar administrador de time.", code: "NOT_AUTHORIZED" },
          403,
        );
      }

      const timeCheck = await assertTimeInPelada(admin, time_id, pelada_id);
      if (!timeCheck.ok) {
        console.warn(`[${OP}] time/pelada mismatch or missing`, {
          operation: OP,
          userId: callerId,
          peladaId: pelada_id,
          timeId: time_id,
          role: "admin_time",
        });
        return json(
          { error: "Time não encontrado ou não pertence a esta pelada.", code: "INVALID_TIME" },
          400,
        );
      }
    } else if (role === "jogador") {
      if (pelada_id) {
        const peladaOk = await assertPeladaExists(admin, pelada_id);
        if (!peladaOk.ok) {
          console.warn(`[${OP}] jogador invalid pelada`, {
            operation: OP,
            userId: callerId,
            peladaId: pelada_id,
            timeId: time_id,
            role: "jogador",
          });
          return json({ error: "Pelada não encontrada.", code: "INVALID_PELADA" }, 400);
        }
      }

      const canElevated = await canManagePeladaAsCeoOrOwner(admin, callerId, pelada_id);

      if (!canElevated) {
        if (!time_id) {
          console.warn(`[${OP}] jogador missing time_id`, { operation: OP, userId: callerId, role });
          return json({ error: "time_id é obrigatório para este perfil.", code: "INVALID_TIME" }, 400);
        }
        const isAdmin = await isTimeAdmin(admin, callerId, time_id);
        if (!isAdmin) {
          console.warn(`[${OP}] jogador create forbidden`, {
            operation: OP,
            userId: callerId,
            peladaId: pelada_id,
            timeId: time_id,
            role: "jogador",
          });
          return json(
            { error: "Apenas CEO, dono da pelada ou admin do time podem criar jogadores.", code: "NOT_AUTHORIZED" },
            403,
          );
        }
      }

      if (time_id && pelada_id) {
        const timeCheck = await assertTimeInPelada(admin, time_id, pelada_id);
        if (!timeCheck.ok) {
          console.warn(`[${OP}] jogador time/pelada invalid`, {
            operation: OP,
            userId: callerId,
            peladaId: pelada_id,
            timeId: time_id,
          });
          return json(
            { error: "Time não encontrado ou não pertence a esta pelada.", code: "INVALID_TIME" },
            400,
          );
        }
      }
    } else {
      return json({ error: "Role inválida.", code: "INTERNAL_ERROR" }, 400);
    }

    const email = username.includes("@")
      ? username.toLowerCase().trim()
      : `${username.toLowerCase().trim()}@pelada.app`;

    const { data: created, error: cerr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome },
    });
    if (cerr || !created.user) {
      console.error(`[${OP}] auth.admin.createUser failed`, {
        operation: OP,
        userId: callerId,
        peladaId: pelada_id,
        timeId: time_id,
        role,
        email,
        message: cerr?.message,
      });
      return json({ error: cerr?.message ?? "Falha ao criar usuário.", code: "INTERNAL_ERROR" }, 400);
    }

    const newUserId = created.user.id;

    const { error: rerr } = await admin.from("user_roles").insert({
      user_id: newUserId,
      role,
      pelada_id: pelada_id ?? null,
      time_id: time_id ?? null,
    });
    if (rerr) {
      console.error(`[${OP}] user_roles insert failed`, {
        operation: OP,
        userId: callerId,
        peladaId: pelada_id,
        timeId: time_id,
        role,
        newUserId,
        message: rerr.message,
      });
      await admin.auth.admin.deleteUser(newUserId);
      return json({ error: rerr.message, code: "INTERNAL_ERROR" }, 500);
    }

    if (role === "admin_time" && time_id) {
      const { error: updErr } = await admin.from("times").update({ admin_user_id: newUserId }).eq("id", time_id);
      if (updErr) {
        console.error(`[${OP}] times admin_user_id update failed`, {
          operation: OP,
          userId: callerId,
          peladaId: pelada_id,
          timeId: time_id,
          role,
          message: updErr.message,
        });
        await admin.from("user_roles").delete().eq("user_id", newUserId);
        await admin.auth.admin.deleteUser(newUserId);
        return json({ error: updErr.message, code: "INTERNAL_ERROR" }, 500);
      }
    }
    if (role === "jogador" && jogador_id) {
      const { error: jErr } = await admin.from("jogadores").update({ user_id: newUserId }).eq("id", jogador_id);
      if (jErr) {
        console.error(`[${OP}] jogadores user_id update failed`, {
          operation: OP,
          jogadorId: jogador_id,
          message: jErr.message,
        });
      }
    }

    console.info(`[${OP}] success`, {
      operation: OP,
      userId: callerId,
      newUserId,
      role,
      peladaId: pelada_id,
      timeId: time_id,
      email,
    });
    return json({ ok: true, user_id: newUserId, email });
  } catch (e) {
    const msg = (e as Error).message;
    console.error(`[${OP}] internal error`, {
      operation: OP,
      message: msg,
      stack: (e as Error).stack,
    });
    return json({ error: msg, code: "INTERNAL_ERROR" }, 500);
  }
});
