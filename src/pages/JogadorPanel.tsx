import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Calendar, Star } from "lucide-react";

export default function JogadorPanel() {
  const { user } = useAuth();
  const [jogadores, setJogadores] = useState<any[]>([]);
  const [stats, setStats] = useState<Record<string, { gols: number; assist: number; jogos: number }>>({});

  useEffect(() => {
    if (!user) return;
    supabase.from("jogadores").select("*, peladas(id, nome), times(nome, cor)").eq("user_id", user.id)
      .then(async ({ data }) => {
        setJogadores(data ?? []);
        const s: Record<string, any> = {};
        for (const j of data ?? []) {
          const { data: r } = await supabase.from("vw_ranking_artilheiros").select("gols, assistencias, jogos").eq("jogador_id", j.id).maybeSingle();
          s[j.id] = { gols: r?.gols ?? 0, assist: r?.assistencias ?? 0, jogos: r?.jogos ?? 0 };
        }
        setStats(s);
      });
  }, [user]);

  if (!jogadores.length) {
    return <AppLayout><Card><CardHeader><CardTitle>Sem cadastro</CardTitle><CardDescription>Aguarde um Admin de time vincular você como jogador.</CardDescription></CardHeader></Card></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-black">Painel do Jogador</h1>
          <p className="text-muted-foreground">Suas peladas, estatísticas e rankings</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {jogadores.map((j) => {
            const st = stats[j.id] ?? { gols: 0, assist: 0, jogos: 0 };
            return (
              <Card key={j.id} className="overflow-hidden">
                <CardHeader className="bg-gradient-field">
                  <div className="flex items-center gap-3">
                    {j.times?.cor && <div className="w-12 h-12 rounded-full" style={{ backgroundColor: j.times.cor }} />}
                    <div className="flex-1">
                      <CardTitle>{j.nome}</CardTitle>
                      <CardDescription className="text-foreground/80">
                        {j.times?.nome ?? "Sem time"} • {j.peladas?.nome}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < j.nivel ? "fill-accent text-accent" : "text-muted"}`} />
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <Stat label="Gols" value={st.gols} />
                    <Stat label="Assist." value={st.assist} />
                    <Stat label="Jogos" value={st.jogos} />
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/pelada/${j.peladas.id}/rankings`} className="flex-1">
                      <Button variant="outline" className="w-full gap-2"><Trophy className="w-4 h-4" />Rankings</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center p-3 rounded-lg bg-secondary/50">
      <div className="text-2xl font-black tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
