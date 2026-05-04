import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";

type Props = {
  peladaId: string | undefined;
  showToast?: boolean;
};

/**
 * Lista simples dos últimos eventos em tempo real da pelada (partidas, papéis, times, jogadores).
 */
export function Notifications({ peladaId, showToast = false }: Props) {
  const { items, clear } = useRealtimeNotifications(peladaId, { showToast, maxItems: 30 });

  if (!peladaId) return null;

  return (
    <Card className="rounded-xl border-border/80 shadow-md">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notificações
          </CardTitle>
          <CardDescription>Eventos recentes nesta pelada (tempo real).</CardDescription>
        </div>
        {items.length > 0 && (
          <Button type="button" variant="ghost" size="sm" className="shrink-0 text-xs" onClick={clear}>
            Limpar
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {items.map((it) => (
            <li
              key={it.id}
              className="text-sm rounded-lg border border-border/60 bg-card/80 px-3 py-2 flex flex-col gap-0.5"
            >
              <span>{it.message}</span>
              <span className="text-[10px] text-muted-foreground">
                {new Date(it.at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">Nenhum evento novo por aqui ainda.</p>
        )}
      </CardContent>
    </Card>
  );
}
