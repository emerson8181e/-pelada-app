import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Trophy, Medal, Award, ArrowLeft } from "lucide-react";

export default function Rankings() {
  const { id } = useParams();
  const [pelada, setPelada] = useState<any>(null);
  const [artilheiros, setArtilheiros] = useState<any[]>([]);
  const [classificacao, setClassificacao] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    supabase.from("peladas").select("nome, local").eq("id", id).single().then(({ data }) => setPelada(data));
    supabase.from("vw_ranking_artilheiros").select("*").eq("pelada_id", id)
      .order("gols", { ascending: false }).order("assistencias", { ascending: false }).order("jogos")
      .then(({ data }) => setArtilheiros((data ?? []).filter((a: any) => a.gols > 0 || a.assistencias > 0)));
    supabase.from("vw_ranking_times").select("*").eq("pelada_id", id)
      .order("pontos", { ascending: false }).order("saldo", { ascending: false }).order("gols_pro", { ascending: false })
      .then(({ data }) => setClassificacao(data ?? []));
  }, [id]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Link to="/"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div>
            <p className="text-sm text-muted-foreground">{pelada?.local}</p>
            <h1 className="text-3xl font-black flex items-center gap-2">
              <Trophy className="w-7 h-7 text-accent" />Rankings — {pelada?.nome}
            </h1>
          </div>
        </div>

        <Tabs defaultValue="artilheiros">
          <TabsList className="grid grid-cols-2 w-full max-w-md">
            <TabsTrigger value="artilheiros">⚽ Artilheiros</TabsTrigger>
            <TabsTrigger value="times">🏆 Times</TabsTrigger>
          </TabsList>

          <TabsContent value="artilheiros" className="space-y-4 mt-4">
            {artilheiros.length >= 3 && (
              <div className="grid grid-cols-3 gap-3 mb-6">
                <Podio jogador={artilheiros[1]} pos={2} />
                <Podio jogador={artilheiros[0]} pos={1} />
                <Podio jogador={artilheiros[2]} pos={3} />
              </div>
            )}
            <Card>
              <CardHeader><CardTitle>Classificação de gols</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {artilheiros.map((a, i) => (
                  <div key={a.jogador_id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${i < 3 ? "bg-gradient-gold text-accent-foreground" : "bg-secondary"}`}>
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-bold">{a.nome}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        {a.time_cor && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: a.time_cor }} />}
                        {a.time_nome ?? "Sem time"} • {a.jogos} jogo(s)
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-black tabular-nums">{a.gols}</div>
                      <div className="text-xs text-muted-foreground">{a.assistencias} assist.</div>
                    </div>
                  </div>
                ))}
                {artilheiros.length === 0 && <p className="text-center text-muted-foreground py-8">Nenhum gol marcado ainda.</p>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="times" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Tabela do campeonato</CardTitle>
                <CardDescription>V=Vitória (3pts), E=Empate (1pt), D=Derrota</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground text-xs uppercase">
                      <th className="text-left py-2 px-2">#</th>
                      <th className="text-left py-2 px-2">Time</th>
                      <th className="py-2 px-2">P</th>
                      <th className="py-2 px-2">J</th>
                      <th className="py-2 px-2 hidden sm:table-cell">V</th>
                      <th className="py-2 px-2 hidden sm:table-cell">E</th>
                      <th className="py-2 px-2 hidden sm:table-cell">D</th>
                      <th className="py-2 px-2">SG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classificacao.map((t, i) => (
                      <tr key={t.time_id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="py-3 px-2">
                          {i === 0 ? <Trophy className="w-4 h-4 text-accent" /> : <span className="text-muted-foreground">{i + 1}</span>}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.cor }} />
                            <span className="font-semibold">{t.nome}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center font-black tabular-nums">{t.pontos}</td>
                        <td className="py-3 px-2 text-center tabular-nums">{t.jogos}</td>
                        <td className="py-3 px-2 text-center tabular-nums hidden sm:table-cell">{t.vitorias}</td>
                        <td className="py-3 px-2 text-center tabular-nums hidden sm:table-cell">{t.empates}</td>
                        <td className="py-3 px-2 text-center tabular-nums hidden sm:table-cell">{t.derrotas}</td>
                        <td className="py-3 px-2 text-center tabular-nums">{t.saldo > 0 ? `+${t.saldo}` : t.saldo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {classificacao.length === 0 && <p className="text-center text-muted-foreground py-8">Nenhum time cadastrado.</p>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

function Podio({ jogador, pos }: { jogador: any; pos: 1 | 2 | 3 }) {
  if (!jogador) return <div />;
  const colors = { 1: "text-gold", 2: "text-silver", 3: "text-bronze" };
  const heights = { 1: "h-32", 2: "h-24", 3: "h-20" };
  const Icon = pos === 1 ? Trophy : pos === 2 ? Medal : Award;
  return (
    <div className="flex flex-col items-center justify-end">
      <Icon className={`w-8 h-8 mb-2 ${colors[pos]}`} />
      <div className="text-center mb-2">
        <div className="font-bold text-sm truncate max-w-[120px]">{jogador.nome}</div>
        <div className="text-xs text-muted-foreground">{jogador.gols} gols</div>
      </div>
      <div className={`w-full ${heights[pos]} rounded-t-lg bg-gradient-to-t ${pos === 1 ? "from-accent/30 to-accent/10" : "from-secondary to-secondary/50"} flex items-start justify-center pt-2`}>
        <span className="text-2xl font-black">{pos}</span>
      </div>
    </div>
  );
}

