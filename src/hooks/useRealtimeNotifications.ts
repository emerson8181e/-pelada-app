import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type RealtimeNotificationItem = {
  id: string;
  message: string;
  at: string;
  kind: "partida" | "admin_role" | "time" | "jogador";
};

type Options = {
  /** Exibe toast (Sonner) além da lista em tela. */
  showToast?: boolean;
  maxItems?: number;
};

function rowPeladaId(record: Record<string, unknown> | undefined): string | undefined {
  const v = record?.pelada_id;
  return typeof v === "string" ? v : undefined;
}

function buildMessage(
  table: string,
  payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
): string | null {
  const n = (payload.new ?? {}) as Record<string, unknown>;

  if (table === "partidas" && payload.eventType === "INSERT") {
    return "Nova partida registrada.";
  }

  if (table === "user_roles" && payload.eventType === "INSERT") {
    if (n.role === "admin_time") return "Novo administrador atribuído à pelada.";
    return null;
  }

  if (table === "times" && payload.eventType === "INSERT") {
    const nome = typeof n.nome === "string" ? n.nome : "Novo time";
    return `Time criado: ${nome}.`;
  }

  if (table === "jogadores" && payload.eventType === "INSERT") {
    const nome = typeof n.nome === "string" ? n.nome : "Jogador";
    if (n.time_id) return `${nome} entrou em um time.`;
    return `${nome} cadastrado na pelada.`;
  }

  return null;
}

/**
 * Escuta mudanças em `partidas`, `user_roles`, `times` e `jogadores` via Supabase Realtime,
 * filtrando pelo `pelada_id` atual. Útil para avisos em tempo real no painel.
 */
export function useRealtimeNotifications(peladaId: string | undefined, options?: Options) {
  const showToast = options?.showToast ?? false;
  const maxItems = options?.maxItems ?? 40;
  const [items, setItems] = useState<RealtimeNotificationItem[]>([]);

  const clear = useCallback(() => setItems([]), []);

  const push = useCallback(
    (item: RealtimeNotificationItem) => {
      setItems((prev) => {
        const next = [item, ...prev];
        return next.slice(0, maxItems);
      });
      if (showToast) {
        toast.message(item.message, { description: new Date(item.at).toLocaleString() });
      }
    },
    [maxItems, showToast],
  );

  useEffect(() => {
    if (!peladaId) {
      setItems([]);
      return;
    }

    const filter = `pelada_id=eq.${peladaId}`;

    const onEvent = (table: string) => (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
      try {
        if (payload.eventType !== "INSERT") return;
        const rec = (payload.new ?? {}) as Record<string, unknown>;
        if (rowPeladaId(rec) !== peladaId) return;

        const message = buildMessage(table, payload);
        if (!message) return;

        const id =
          typeof rec.id === "string"
            ? `${table}-${rec.id}-${Date.now()}`
            : `${table}-${Date.now()}`;

        push({
          id,
          kind:
            table === "partidas"
              ? "partida"
              : table === "user_roles"
                ? "admin_role"
                : table === "times"
                  ? "time"
                  : "jogador",
          message,
          at: new Date().toISOString(),
        });
      } catch (e) {
        console.error("[useRealtimeNotifications] handler", { table, message: (e as Error).message });
      }
    };

    const channel = supabase
      .channel(`notifications:${peladaId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "partidas", filter }, onEvent("partidas"))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "user_roles", filter }, onEvent("user_roles"))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "times", filter }, onEvent("times"))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "jogadores", filter }, onEvent("jogadores"));

    void channel.subscribe((status, err) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("[useRealtimeNotifications] subscribe", { status, message: err?.message });
      }
    });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [peladaId, push]);

  return { items, clear };
}
