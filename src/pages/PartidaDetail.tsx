import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export default function PartidaDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [partida, setPartida] = useState<any>(null);
  const [eventos, setEventos] = useState<any[]>([]);
  const [jogadoresA, setJogadoresA] = useState<any[]>([]);
  const [jogadoresB, setJogadoresB] = useState<any[]>([]);
  const [evForm, setEvForm] = useState({ jogador_id: "", time_id: "", tipo: "gol" });
  const [score, setScore] = useState({ a: 0, b: 0 });

  const load = async () => {
    const { data: p } = await supabase.from("partidas").select("*, time_a:time_a_id(id, nome, cor), time_b:time_b_id(id, nome, cor), peladas(nome, id)").eq("id", id).single();
    setPartida(p);
    if (p) {
      setScore({ a: p.gols_a, b: p.gols_b });
      const { data: ja } = await supabase.from("jogadores").select("id, nome").eq("time_id", p.time_a_id);
      const { data: jb } = await supabase.from("jogadores").select("id, nome").eq("time_id", p.time_b_id);
      setJogadoresA(ja ?? []);
      setJogadoresB(jb ?? []);
      const { data: ev } = await supabase.from("partida_eventos").select("*, jogador:jogador_id(nome), times(nome)").eq("partida_id", id).order("created_at");
      setEventos(ev ?? []);
    }
  };
  useEffect(() => { if (id) load(); }, [id]);

  const addEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evForm.jogador_id || !evForm.time_id) return;
    const { error } = await supabase.from("partida_eventos").insert({
      partida_id: id!, jogador_id: evForm.jogador_id, time_id: evForm.time_id, tipo: evForm.tipo as any,
    });
    if (error) return toast.error(error.message);
    if (evForm.tipo === "gol") {
      const newScore = { ...score };
      if (evForm.time_id === partida.time_a_id) newScore.a += 1; else newScore.b += 1;
      setScore(newScore);
      await supabase.from("partidas").update({ gols_a: newScore.a, gols_b: newScore.b }).eq("id", id!);
    }
    setEvForm({ jogador_id: "", time_id: "", tipo: "gol" });
    load();
  };

  const delEvento = async (ev: any) => {
    await supabase.from("partida_eventos").delete().eq("id", ev.id);
    if (ev.tipo === "gol") {
      const newScore = { ...score };
      if (ev.time_id === partida.time_a_id) newScore.a = Math.max(0, newScore.a - 1);
      else newScore.b = Math.max(0, newScore.b - 1);
      setScore(newScore);
      await supabase.from("partidas").update({ gols_a: newScore.a, gols_b: newScore.b }).eq("id", id!);
    }
    load();
  };

  if (!partida) return <AppLayout><div className="text-muted-foreground">Carregando…</div></AppLayout>;

  const jogadoresAtuais = evForm.time_id === partida.time_a_id ? jogadoresA : evForm.time_id === partida.time_b_id ? jogadoresB : [];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Link to="/admin"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{partida.peladas?.nome}</p>
            <h1 className="text-2xl font-black">Partida</h1>
          </div>
        </div>

        <Card className="bg-gradient-field">
          <CardContent className="p-8">
            <div className="grid grid-cols-3 items-center gap-4 text-center">
              <div>
                <div className="w-16 h-16 mx-auto rounded-full mb-2" style={{ backgroundColor: partida.time_a.cor }} />
                <div className="font-bold">{partida.time_a.nome}</div>
              </div>
              <div className="text-5xl md:text-6xl font-black tabular-nums">
                {score.a} <span className="text-muted-foreground text-3xl">x</span> {score.b}
              </div>
              <div>
                <div className="w-16 h-16 mx-auto rounded-full mb-2" style={{ backgroundColor: partida.time_b.cor }} />
                <div className="font-bold">{partida.time_b.nome}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Lançar evento (gol/assistência)</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addEvento} className="grid gap-3 md:grid-cols-4">
              <div className="space-y-2">
                <Label>Time</Label>
                <Select value={evForm.time_id} onValueChange={(v) => setEvForm({ ...evForm, time_id: v, jogador_id: "" })}>
                  <SelectTrigger><SelectValue placeholder="Time" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={partida.time_a_id}>{partida.time_a.nome}</SelectItem>
                    <SelectItem value={partida.time_b_id}>{partida.time_b.nome}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Jogador</Label>
                <Select value={evForm.jogador_id} onValueChange={(v) => setEvForm({ ...evForm, jogador_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Jogador" /></SelectTrigger>
                  <SelectContent>
                    {jogadoresAtuais.map((j) => <SelectItem key={j.id} value={j.id}>{j.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={evForm.tipo} onValueChange={(v) => setEvForm({ ...evForm, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gol">Gol</SelectItem>
                    <SelectItem value="assistencia">Assistência</SelectItem>
                    <SelectItem value="cartao_amarelo">Cartão amarelo</SelectItem>
                    <SelectItem value="cartao_vermelho">Cartão vermelho</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full gap-2 bg-gradient-primary"><Plus className="w-4 h-4" />Lançar</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Eventos ({eventos.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {eventos.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{ev.tipo === "gol" ? "⚽" : ev.tipo === "assistencia" ? "🎯" : ev.tipo === "cartao_amarelo" ? "🟨" : "🟥"}</span>
                  <div>
                    <div className="font-medium">{ev.jogador?.nome}</div>
                    <div className="text-xs text-muted-foreground">{ev.times?.nome}</div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => delEvento(ev)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            ))}
            {eventos.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum evento ainda.</p>}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
