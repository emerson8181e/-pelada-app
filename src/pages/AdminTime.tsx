import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Star, Trophy, UserPlus, KeyRound, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { getInvokeErrorDetails, getInvokeErrorMessage } from "@/lib/edge-function-error";
import { invokeEdgeFunction } from "@/lib/invoke-edge-function";
import { usePermissions } from "@/hooks/usePermissions";

export default function AdminTime() {
  const { user } = useAuth();
  const [times, setTimes] = useState<any[]>([]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [jogadores, setJogadores] = useState<any[]>([]);
  const [partidas, setPartidas] = useState<any[]>([]);
  const [openJog, setOpenJog] = useState(false);
  const [openPart, setOpenPart] = useState(false);
  const [jogForm, setJogForm] = useState({ nome: "", apelido: "", nivel: 3, posicao: "" });
  const [partForm, setPartForm] = useState({ time_b_id: "", gols_a: 0, gols_b: 0 });
  const [outrosTimes, setOutrosTimes] = useState<any[]>([]);
  const [loginFor, setLoginFor] = useState<any | null>(null);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [creatingLogin, setCreatingLogin] = useState(false);

  const peladaIdForPerms = times.find((x) => x.id === selectedTime)?.pelada_id;
  const { canCreateMatch } = usePermissions(peladaIdForPerms);

  const reloadJogadores = () => {
    if (!selectedTime) return;
    supabase.from("jogadores").select("*").eq("time_id", selectedTime).order("nome")
      .then(({ data }) => setJogadores(data ?? []));
  };

  const createLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginFor) return;
    const t = times.find((x) => x.id === selectedTime);
    if (!t) return;
    setCreatingLogin(true);
    const { data, error } = await invokeEdgeFunction("create-user", {
      body: {
        nome: loginFor.nome,
        username: loginForm.username,
        password: loginForm.password,
        role: "jogador",
        time_id: selectedTime,
        pelada_id: t.pelada_id,
        jogador_id: loginFor.id,
      },
    });
    setCreatingLogin(false);
    if (error || (data as { error?: string })?.error) {
      const details = await getInvokeErrorDetails(data, error);
      console.error("[AdminTime] create-user", details);
      return toast.error(await getInvokeErrorMessage(data, error));
    }
    toast.success("Login criado!", { description: `${(data as any).email}` });
    setLoginFor(null);
    setLoginForm({ username: "", password: "" });
    reloadJogadores();
  };

  useEffect(() => {
    if (!user) return;
    supabase.from("times").select("*, peladas(nome, id)").eq("admin_user_id", user.id)
      .then(({ data }) => {
        setTimes(data ?? []);
        if (data?.length && !selectedTime) setSelectedTime(data[0].id);
      });
  }, [user]);

  useEffect(() => {
    if (!selectedTime) return;
    const t = times.find((x) => x.id === selectedTime);
    if (!t) return;
    supabase.from("jogadores").select("*").eq("time_id", selectedTime).order("nome")
      .then(({ data }) => setJogadores(data ?? []));
    supabase.from("times").select("id, nome").eq("pelada_id", t.pelada_id).neq("id", selectedTime)
      .then(({ data }) => setOutrosTimes(data ?? []));
    supabase.from("partidas").select("*, time_a:time_a_id(nome), time_b:time_b_id(nome)")
      .or(`time_a_id.eq.${selectedTime},time_b_id.eq.${selectedTime}`)
      .order("data", { ascending: false }).limit(10)
      .then(({ data }) => setPartidas(data ?? []));
  }, [selectedTime, times]);

  const addJogador = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = times.find((x) => x.id === selectedTime);
    if (!t) return;
    const { error } = await supabase.from("jogadores").insert({
      ...jogForm, nivel: Number(jogForm.nivel), pelada_id: t.pelada_id, time_id: selectedTime,
    });
    if (error) return toast.error(error.message);
    toast.success("Jogador adicionado");
    setOpenJog(false);
    setJogForm({ nome: "", apelido: "", nivel: 3, posicao: "" });
    supabase.from("jogadores").select("*").eq("time_id", selectedTime).order("nome")
      .then(({ data }) => setJogadores(data ?? []));
  };

  const launchPartida = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateMatch) {
      toast.error("Apenas o dono da pelada ou o CEO podem registrar novas partidas.");
      return;
    }
    const t = times.find((x) => x.id === selectedTime);
    if (!t || !partForm.time_b_id) return;
    const { error } = await supabase.from("partidas").insert({
      pelada_id: t.pelada_id, time_a_id: selectedTime!, time_b_id: partForm.time_b_id,
      gols_a: Number(partForm.gols_a), gols_b: Number(partForm.gols_b),
      finalizada: true, created_by: user!.id,
    });
    if (error) return toast.error(error.message);
    toast.success("Partida registrada!");
    setOpenPart(false);
    setPartForm({ time_b_id: "", gols_a: 0, gols_b: 0 });
    supabase.from("partidas").select("*, time_a:time_a_id(nome), time_b:time_b_id(nome)")
      .or(`time_a_id.eq.${selectedTime},time_b_id.eq.${selectedTime}`)
      .order("data", { ascending: false }).limit(10)
      .then(({ data }) => setPartidas(data ?? []));
  };

  if (!times.length) {
    return <AppLayout><Card><CardHeader><CardTitle>Sem time atribuído</CardTitle><CardDescription>Aguarde o CEO designar você como admin de um time.</CardDescription></CardHeader></Card></AppLayout>;
  }

  const t = times.find((x) => x.id === selectedTime);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-black">Painel do Admin</h1>
            <p className="text-muted-foreground">Gerencie seu time</p>
          </div>
          {times.length > 1 && (
            <Select value={selectedTime ?? ""} onValueChange={setSelectedTime}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                {times.map((tt) => <SelectItem key={tt.id} value={tt.id}>{tt.nome} — {tt.peladas?.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>

        {t && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full" style={{ backgroundColor: t.cor }} />
                <div className="flex-1">
                  <CardTitle>{t.nome}</CardTitle>
                  <CardDescription>{t.peladas?.nome}</CardDescription>
                </div>
                <Link to={`/pelada/${t.pelada_id}/rankings`}>
                  <Button variant="outline" size="sm" className="gap-2"><Trophy className="w-4 h-4" />Rankings</Button>
                </Link>
              </div>
            </CardHeader>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Elenco ({jogadores.length})</CardTitle>
              <Dialog open={openJog} onOpenChange={setOpenJog}>
                <DialogTrigger asChild><Button size="sm" className="gap-2"><UserPlus className="w-4 h-4" />Adicionar</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Novo jogador</DialogTitle></DialogHeader>
                  <form onSubmit={addJogador} className="space-y-3">
                    <div className="space-y-2"><Label>Nome *</Label><Input required value={jogForm.nome} onChange={(e) => setJogForm({ ...jogForm, nome: e.target.value })} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Apelido</Label><Input value={jogForm.apelido} onChange={(e) => setJogForm({ ...jogForm, apelido: e.target.value })} /></div>
                      <div className="space-y-2"><Label>Posição</Label><Input value={jogForm.posicao} onChange={(e) => setJogForm({ ...jogForm, posicao: e.target.value })} placeholder="ATA, MEI..." /></div>
                    </div>
                    <div className="space-y-2"><Label>Nível (1-5)</Label><Input type="number" min="1" max="5" value={jogForm.nivel} onChange={(e) => setJogForm({ ...jogForm, nivel: Number(e.target.value) })} /></div>
                    <Button type="submit" className="w-full bg-gradient-primary">Adicionar</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-2">
              {jogadores.map((j) => (
                <div key={j.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{j.nome} {j.apelido && <span className="text-muted-foreground">"{j.apelido}"</span>}</div>
                    <div className="text-xs text-muted-foreground">{j.posicao}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < j.nivel ? "fill-accent text-accent" : "text-muted"}`} />
                      ))}
                    </div>
                    {j.user_id ? (
                      <Badge variant="secondary" className="gap-1"><CheckCircle2 className="w-3 h-3" />Login</Badge>
                    ) : (
                      <Button size="sm" variant="outline" className="gap-1 h-7" onClick={() => { setLoginFor(j); setLoginForm({ username: "", password: "" }); }}>
                        <KeyRound className="w-3 h-3" />Login
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {jogadores.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum jogador ainda.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <CardTitle>Últimas partidas</CardTitle>
              {canCreateMatch ? (
                <Dialog open={openPart} onOpenChange={setOpenPart}>
                  <DialogTrigger asChild><Button size="sm" className="gap-2"><Plus className="w-4 h-4" />Lançar</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Registrar partida</DialogTitle></DialogHeader>
                    <p className="text-xs text-muted-foreground">Você é dono ou CEO — pode criar partidas.</p>
                    <form onSubmit={launchPartida} className="space-y-3">
                      <div className="space-y-2">
                        <Label>Adversário</Label>
                        <Select value={partForm.time_b_id} onValueChange={(v) => setPartForm({ ...partForm, time_b_id: v })}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent>
                            {outrosTimes.map((o) => <SelectItem key={o.id} value={o.id}>{o.nome}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label>{t?.nome}</Label><Input type="number" min="0" value={partForm.gols_a} onChange={(e) => setPartForm({ ...partForm, gols_a: Number(e.target.value) })} /></div>
                        <div className="space-y-2"><Label>Adversário</Label><Input type="number" min="0" value={partForm.gols_b} onChange={(e) => setPartForm({ ...partForm, gols_b: Number(e.target.value) })} /></div>
                      </div>
                      <Button type="submit" className="w-full bg-gradient-primary">Registrar</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              ) : (
                <p className="text-xs text-muted-foreground max-w-[220px] text-right">
                  Só o dono da pelada ou o CEO registram partidas novas. Peça ao dono ou use o painel da pelada.
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {partidas.map((p) => (
                <Link key={p.id} to={`/partida/${p.id}`}>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                    <div className="font-medium text-sm">{p.time_a?.nome}</div>
                    <div className="font-black text-lg tabular-nums">{p.gols_a} <span className="text-muted-foreground">x</span> {p.gols_b}</div>
                    <div className="font-medium text-sm">{p.time_b?.nome}</div>
                  </div>
                </Link>
              ))}
              {partidas.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhuma partida ainda.</p>}
            </CardContent>
          </Card>
        </div>

        <Dialog open={!!loginFor} onOpenChange={(o) => !o && setLoginFor(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Criar login para {loginFor?.nome}</DialogTitle></DialogHeader>
            <form onSubmit={createLogin} className="space-y-4">
              <div className="space-y-2">
                <Label>Usuário</Label>
                <Input required value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} placeholder="ex: pedro10" />
              </div>
              <div className="space-y-2">
                <Label>Senha</Label>
                <Input type="text" required minLength={6} value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
              </div>
              <Button type="submit" disabled={creatingLogin} className="w-full bg-gradient-primary gap-2">
                <KeyRound className="w-4 h-4" />{creatingLogin ? "Criando…" : "Criar login"}
              </Button>
              <p className="text-xs text-muted-foreground">Compartilhe usuário e senha com o jogador.</p>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
