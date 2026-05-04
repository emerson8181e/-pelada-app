import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar } from "lucide-react";

type PartidaRow = {
  id: string;
  data: string;
  gols_a: number;
  gols_b: number;
  time_a: { nome: string } | null;
  time_b: { nome: string } | null;
};

/**
 * Histórico de partidas (`partidas`) filtrado por `?pelada=<uuid>`.
 * Mesma entidade usada no restante do app; RLS garante só membros veem os dados.
 */
export default function MatchHistory() {
  const [searchParams] = useSearchParams();
  const peladaId = searchParams.get("pelada") ?? undefined;

  const [rows, setRows] = useState<PartidaRow[]>([]);
  const [peladaNome, setPeladaNome] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!peladaId) {
      setRows([]);
      setPeladaNome(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    void (async () => {
      const { data: peladaRow, error: pErr } = await supabase
        .from("peladas")
        .select("nome")
        .eq("id", peladaId)
        .maybeSingle();

      if (cancelled) return;

      if (pErr) {
        console.error("[MatchHistory] pelada", { peladaId, message: pErr.message });
        setPeladaNome(null);
      } else {
        setPeladaNome(peladaRow?.nome ?? null);
      }

      const { data, error } = await supabase
        .from("partidas")
        .select("id, data, gols_a, gols_b, time_a:time_a_id(nome), time_b:time_b_id(nome)")
        .eq("pelada_id", peladaId)
        .order("data", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("[MatchHistory] partidas", { peladaId, message: error.message });
        setRows([]);
        setLoading(false);
        return;
      }

      setRows((data as PartidaRow[]) ?? []);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [peladaId]);

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6 px-1 pb-10">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link to={peladaId ? `/dashboard?pelada=${encodeURIComponent(peladaId)}` : "/dashboard"}>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Histórico de Partidas</h1>
            {peladaNome && <p className="text-sm text-muted-foreground">{peladaNome}</p>}
          </div>
        </div>

        {!peladaId && (
          <Card>
            <CardHeader>
              <CardTitle>Selecione uma pelada</CardTitle>
              <CardDescription>
                Abra esta página a partir do dashboard com <code className="text-xs">?pelada=...</code> ou use o atalho no painel.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {peladaId && loading && (
          <p className="text-muted-foreground text-sm">Carregando partidas…</p>
        )}

        {peladaId && !loading && (
          <Card className="rounded-xl border-border/80 shadow-md">
            <CardHeader>
              <CardTitle className="text-base">Partidas</CardTitle>
              <CardDescription>Clique para ver detalhes e editar placar (se permitido).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {rows.map((p) => (
                <Link key={p.id} to={`/partida/${p.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-border/60 bg-secondary/30 hover:bg-secondary/50 transition-colors">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                      <Calendar className="w-4 h-4 shrink-0" />
                      <span>{new Date(p.data).toLocaleString()}</span>
                    </div>
                    <div className="flex flex-1 items-center justify-center gap-3 min-w-[200px]">
                      <span className="font-medium text-sm text-right flex-1 truncate">{p.time_a?.nome ?? "Time A"}</span>
                      <span className="font-black tabular-nums text-lg">
                        {p.gols_a} <span className="text-muted-foreground font-normal">x</span> {p.gols_b}
                      </span>
                      <span className="font-medium text-sm text-left flex-1 truncate">{p.time_b?.nome ?? "Time B"}</span>
                    </div>
                  </div>
                </Link>
              ))}
              {rows.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">Nenhuma partida registrada.</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
