import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trophy, UserPlus, ArrowLeft, KeyRound, Trash2, Volleyball } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { getInvokeErrorDetails, getInvokeErrorMessage } from "@/lib/edge-function-error";
import { invokeEdgeFunction } from "@/lib/invoke-edge-function";
import { usePermissions } from "@/hooks/usePermissions";
import { useAuth } from "@/hooks/useAuth";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function PeladaDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const userId = user?.id;
  const { canCreateAdmin, canCreateMatch, loading: permissionLoading } = usePermissions(id);
  const [pelada, setPelada] = useState<any>(null);
  const [times, setTimes] = useState<any[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [openTime, setOpenTime] = useState(false);
  const [openAdmin, setOpenAdmin] = useState<string | null>(null);
  const [timeForm, setTimeForm] = useState({ nome: "", cor: "#22c55e" });
  const [adminForm, setAdminForm] = useState({ nome: "", username: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [openPartida, setOpenPartida] = useState(false);
  const [partidaForm, setPartidaForm] = useState({
    time_a_id: "",
    time_b_id: "",
    gols_a: 0,
    gols_b: 0,
  });

  const managementResolved = !permissionLoading;
  const showManagementActions = managementResolved && canCreateAdmin;

  const load = useCallback(async () => {
    if (!id) {
      setPageLoading(false);
      return;
    }
    setPageLoading(true);
    const { data: prow, error: pErr } = await supabase.from("peladas").select("*").eq("id", id).limit(1);
    if (pErr) {
      console.error("[PeladaDetail] pelada", pErr.message);
      toast.error("Erro ao carregar pelada.");
      setPelada(null);
      setTimes([]);
      setPageLoading(false);
      return;
    }
    setPelada(prow?.length ? prow[0] : null);
    const { data: t, error: tErr } = await supabase
      .from("times")
      .select("*, profiles:admin_user_id(nome, email)")
      .eq("pelada_id", id);
    if (tErr) {
      console.error("[PeladaDetail] times", tErr.message);
      toast.error("Erro ao carregar times.");
      setTimes([]);
      setPageLoading(false);
      return;
    }
    setTimes(t ?? []);
    setPageLoading(false);
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  const createTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !id) return;
    const { error } = await supabase.from("times").insert({ ...timeForm, pelada_id: id });
    if (error) return toast.error(error.message);
    toast.success("Time criado!");
    setOpenTime(false);
    setTimeForm({ nome: "", cor: "#22c55e" });
    load();
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openAdmin) return;
    if (!userId || !id) {
      toast.error("Sessão ou pelada inválida. Entre novamente.");
      return;
    }
    setSubmitting(true);
    const { data, error } = await invokeEdgeFunction("create-user", {
      body: {
        nome: adminForm.nome,
        username: adminForm.username,
        password: adminForm.password,
        role: "admin_time",
        time_id: openAdmin,
        pelada_id: id,
      },
    });
    setSubmitting(false);
    if (error || (data as { error?: string })?.error) {
      const details = await getInvokeErrorDetails(data, error);
      console.error("[PeladaDetail] create-user", details);
      return toast.error(await getInvokeErrorMessage(data, error));
    }
    toast.success("Admin criado!", { description: `Login: ${(data as any).email}` });
    setAdminForm({ nome: "", username: "", password: "" });
    setOpenAdmin(null);
    load();
  };

  const registrarPartida = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !id) {
      toast.error("Sessão inválida.");
      return;
    }
    if (!partidaForm.time_a_id || !partidaForm.time_b_id) {
      toast.error("Selecione os dois times.");
      return;
    }
    if (partidaForm.time_a_id === partidaForm.time_b_id) {
      toast.error("Os times precisam ser diferentes.");
      return;
    }
    const { error } = await supabase.from("partidas").insert({
      pelada_id: id,
      time_a_id: partidaForm.time_a_id,
      time_b_id: partidaForm.time_b_id,
      gols_a: Number(partidaForm.gols_a),
      gols_b: Number(partidaForm.gols_b),
      finalizada: true,
      created_by: userId,
    });
    if (error) {
      console.error("[PeladaDetail] registrar partida", error.message);
      return toast.error(error.message);
    }
    toast.success("Partida registrada!");
    setOpenPartida(false);
    setPartidaForm({ time_a_id: "", time_b_id: "", gols_a: 0, gols_b: 0 });
  };

  const removeTime = async (timeId: string) => {
    if (!userId || !id) return;
    const { error } = await supabase.from("times").delete().eq("id", timeId);
    if (error) return toast.error(error.message);
    toast.success("Time excluído");
    load();
  };

  if (pageLoading) {
    return (
      <AppLayout>
        <div className="text-muted-foreground">Carregando…</div>
      </AppLayout>
    );
  }
  if (!pelada) {
    return (
      <AppLayout>
        <div className="text-muted-foreground">Pelada não encontrada.</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Link to="/ceo"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div className="flex-1">
            <h1 className="text-3xl font-black">{pelada.nome}</h1>
            <p className="text-muted-foreground">{pelada.local} • {pelada.dia_semana} {pelada.horario}</p>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            <Link to={`/pelada/${id}/rankings`}>
              <Button variant="outline" className="gap-2"><Trophy className="w-4 h-4" />Rankings</Button>
            </Link>
            {managementResolved && canCreateMatch && times.length >= 2 && (
              <Dialog open={openPartida} onOpenChange={setOpenPartida}>
                <DialogTrigger asChild>
                  <Button variant="default" className="gap-2">
                    <Volleyball className="w-4 h-4" />Registrar partida
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Nova partida</DialogTitle></DialogHeader>
                  <p className="text-xs text-muted-foreground">
                    Apenas CEO ou dono da pelada podem criar partidas (regra do sistema).
                  </p>
                  <form onSubmit={registrarPartida} className="space-y-4 mt-2">
                    <div className="space-y-2">
                      <Label>Time A</Label>
                      <Select
                        value={partidaForm.time_a_id}
                        onValueChange={(v) => setPartidaForm((f) => ({ ...f, time_a_id: v }))}
                      >
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {times.map((tm) => (
                            <SelectItem key={tm.id} value={tm.id}>{tm.nome}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Time B</Label>
                      <Select
                        value={partidaForm.time_b_id}
                        onValueChange={(v) => setPartidaForm((f) => ({ ...f, time_b_id: v }))}
                      >
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {times.map((tm) => (
                            <SelectItem key={tm.id} value={tm.id}>{tm.nome}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>Gols time A</Label>
                        <Input
                          type="number"
                          min={0}
                          value={partidaForm.gols_a}
                          onChange={(e) => setPartidaForm((f) => ({ ...f, gols_a: Number(e.target.value) }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Gols time B</Label>
                        <Input
                          type="number"
                          min={0}
                          value={partidaForm.gols_b}
                          onChange={(e) => setPartidaForm((f) => ({ ...f, gols_b: Number(e.target.value) }))}
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full bg-gradient-primary">Salvar partida</Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">Times</h2>
            {!managementResolved && (
              <span className="text-xs text-muted-foreground">Verificando permissões…</span>
            )}
          </div>
          {showManagementActions && (
          <Dialog open={openTime} onOpenChange={setOpenTime}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="w-4 h-4" />Criar time</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo time</DialogTitle></DialogHeader>
              <form onSubmit={createTime} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome *</Label>
                  <Input required value={timeForm.nome} onChange={(e) => setTimeForm({ ...timeForm, nome: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Cor</Label>
                  <Input type="color" value={timeForm.cor} onChange={(e) => setTimeForm({ ...timeForm, cor: e.target.value })} />
                </div>
                <Button type="submit" className="w-full bg-gradient-primary">Criar</Button>
              </form>
            </DialogContent>
          </Dialog>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {times.map((t) => (
            <Card key={t.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full" style={{ backgroundColor: t.cor }} />
                  <div className="flex-1">
                    <CardTitle className="text-lg">{t.nome}</CardTitle>
                    {t.profiles ? (
                      <Badge variant="secondary" className="mt-1">Admin: {t.profiles.nome}</Badge>
                    ) : (
                      <Badge variant="outline" className="mt-1">Sem admin</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex gap-2 flex-wrap">
                {showManagementActions && (
                <Dialog open={openAdmin === t.id} onOpenChange={(o) => setOpenAdmin(o ? t.id : null)}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="gap-2">
                      <UserPlus className="w-3 h-3" />{t.admin_user_id ? "Trocar admin" : "Criar admin"}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Criar Admin para {t.nome}</DialogTitle></DialogHeader>
                    <form onSubmit={createAdmin} className="space-y-4">
                      <div className="space-y-2">
                        <Label>Nome</Label>
                        <Input required value={adminForm.nome} onChange={(e) => setAdminForm({ ...adminForm, nome: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Usuário (login)</Label>
                        <Input required value={adminForm.username} onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })} placeholder="ex: joao" />
                      </div>
                      <div className="space-y-2">
                        <Label>Senha</Label>
                        <Input type="text" required minLength={6} value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} />
                      </div>
                      <Button type="submit" disabled={submitting} className="w-full bg-gradient-primary gap-2">
                        <KeyRound className="w-4 h-4" />{submitting ? "Criando…" : "Criar admin"}
                      </Button>
                      <p className="text-xs text-muted-foreground">Compartilhe usuário e senha com o admin do time.</p>
                    </form>
                  </DialogContent>
                </Dialog>
                )}
                {showManagementActions && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="destructive" className="gap-2">
                      <Trash2 className="w-3 h-3" />Excluir time
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir {t.nome}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Isso vai remover o time, seus jogadores e todas as partidas envolvendo este time. Não pode ser desfeito.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => removeTime(t.id)}>Excluir</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                )}
              </CardContent>
            </Card>
          ))}
          {times.length === 0 && (
            <Card className="md:col-span-2 text-center py-8">
              <CardContent className="text-muted-foreground">Crie o primeiro time desta pelada.</CardContent>
            </Card>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
