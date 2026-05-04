import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Medal, Award } from "lucide-react";
import { cn } from "@/lib/utils";

type Row = {
  id: string;
  user_id: string;
  games_played: number;
  goals: number;
  wins: number;
  rating: number;
  profiles: { nome: string } | null;
};

type Props = {
  /** Só busca no Supabase quando definido (evita query sem contexto). */
  peladaId: string | undefined;
};

/**
 * Ranking de jogadores com conta vinculada (`player_stats`), ordenado por rating.
 * Dados são atualizados no banco quando partidas finalizadas ou eventos mudam.
 */
export function PlayerRanking({ peladaId }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!peladaId) {
      setRows([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    void (async () => {
      const { data, error } = await supabase
        .from("player_stats")
        .select("id, user_id, games_played, goals, wins, rating, profiles:user_id(nome)")
        .eq("pelada_id", peladaId)
        .order("rating", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("[PlayerRanking] load", { peladaId, message: error.message });
        setRows([]);
        setLoading(false);
        return;
      }

      setRows((data as Row[]) ?? []);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [peladaId]);

  if (!peladaId) return null;

  if (loading) {
    return (
      <Card className="rounded-xl border-border/80 shadow-md">
        <CardHeader>
          <CardTitle className="text-base">Ranking de Jogadores</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Carregando ranking…</CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl border-border/80 shadow-md">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          Ranking de Jogadores
        </CardTitle>
        <CardDescription>Por rating: vitórias, gols e assistências (atualizado automaticamente).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length >= 3 && (
          <div className="grid grid-cols-3 gap-2 mb-4 text-center">
            <PodiumSlot row={rows[1]} rank={2} />
            <PodiumSlot row={rows[0]} rank={1} />
            <PodiumSlot row={rows[2]} rank={3} />
          </div>
        )}

        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 text-muted-foreground text-xs uppercase border-b">
                <th className="text-left py-2 px-3 w-10">#</th>
                <th className="text-left py-2 px-3">Jogador</th>
                <th className="text-center py-2 px-2 tabular-nums">J</th>
                <th className="text-center py-2 px-2 tabular-nums">G</th>
                <th className="text-center py-2 px-2 tabular-nums">V</th>
                <th className="text-right py-2 px-3 tabular-nums">Rating</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const top = i < 3;
                return (
                  <tr
                    key={r.id}
                    className={cn(
                      "border-b border-border/50",
                      top && "bg-amber-500/5 font-medium",
                      i === 0 && "bg-amber-500/10",
                    )}
                  >
                    <td className="py-2.5 px-3 text-muted-foreground">{i + 1}</td>
                    <td className="py-2.5 px-3">{r.profiles?.nome ?? "Jogador"}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">{r.games_played}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">{r.goals}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">{r.wins}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{r.rating.toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">
            Ainda não há estatísticas para jogadores com login nesta pelada.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function PodiumSlot({ row, rank }: { row: Row | undefined; rank: 1 | 2 | 3 }) {
  if (!row) return <div />;
  const Icon = rank === 1 ? Trophy : rank === 2 ? Medal : Award;
  const color = rank === 1 ? "text-amber-500" : rank === 2 ? "text-slate-400" : "text-amber-800/70";
  const h = rank === 1 ? "min-h-[88px]" : rank === 2 ? "min-h-[72px]" : "min-h-[60px]";
  return (
    <div className="flex flex-col items-center gap-1">
      <Icon className={cn("w-6 h-6", color)} />
      <div className="font-semibold text-xs truncate max-w-full px-1">{row.profiles?.nome ?? "—"}</div>
      <div className="text-[10px] text-muted-foreground tabular-nums">★ {row.rating.toFixed(1)}</div>
      <div className={cn("w-full rounded-t-md bg-secondary/80 flex items-start justify-center pt-1 text-lg font-black", h)}>
        {rank}
      </div>
    </div>
  );
}
