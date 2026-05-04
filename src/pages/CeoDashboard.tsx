import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Trophy, MapPin, Calendar, Users, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function CeoDashboard() {
  const [peladas, setPeladas] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    nome: "", local: "", dia_semana: "Sábado", horario: "16:00",
    modo: "times_fixos", numero_times: 2,
    periodicidade_cobranca: "mensal" as "mensal" | "semanal",
    valor_cobranca: 0,
  });
  const nav = useNavigate();

  const load = async () => {
    const { data } = await supabase.from("peladas").select("*, times(id)").order("created_at", { ascending: false });
    setPeladas(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data, error } = await supabase.from("peladas").insert({
      nome: form.nome,
      local: form.local,
      dia_semana: form.dia_semana,
      horario: form.horario,
      modo: form.modo as "times_fixos" | "sorteio_misto" | "hibrido",
      numero_times: Number(form.numero_times),
      periodicidade_cobranca: form.periodicidade_cobranca,
      valor_mensal: Number(form.valor_cobranca),
      ceo_id: u.user.id,
    }).select().single();
    if (error) return toast.error(error.message);
    toast.success("Pelada criada!");
    setOpen(false);
    nav(`/ceo/peladas/${data.id}`);
  };

  const remove = async (id: string, nome: string) => {
    const { error } = await supabase.from("peladas").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Pelada "${nome}" excluída`);
    load();
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black">Painel CEO</h1>
            <p className="text-muted-foreground">Gerencie todas as peladas</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary shadow-glow gap-2"><Plus className="w-4 h-4" />Nova Pelada</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Criar nova pelada</DialogTitle></DialogHeader>
              <form onSubmit={create} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome *</Label>
                  <Input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Pelada do Sábado" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Local</Label>
                    <Input value={form.local} onChange={(e) => setForm({ ...form, local: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Dia</Label>
                    <Input value={form.dia_semana} onChange={(e) => setForm({ ...form, dia_semana: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Horário</Label>
                    <Input type="time" value={form.horario} onChange={(e) => setForm({ ...form, horario: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Cobrança</Label>
                    <Select value={form.periodicidade_cobranca} onValueChange={(v: "mensal" | "semanal") => setForm({ ...form, periodicidade_cobranca: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mensal">Mensal</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Valor {form.periodicidade_cobranca === "semanal" ? "semanal" : "mensal"} (R$)</Label>
                  <Input type="number" min="0" step="0.01" value={form.valor_cobranca} onChange={(e) => setForm({ ...form, valor_cobranca: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Modo</Label>
                  <Select value={form.modo} onValueChange={(v) => setForm({ ...form, modo: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="times_fixos">Times fixos com Admins</SelectItem>
                      <SelectItem value="sorteio_misto">Sorteio misto de jogadores</SelectItem>
                      <SelectItem value="hibrido">Híbrido</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Nº de times</Label>
                  <Input type="number" min="2" max="20" value={form.numero_times} onChange={(e) => setForm({ ...form, numero_times: Number(e.target.value) })} />
                </div>
                <Button type="submit" className="w-full bg-gradient-primary shadow-glow">Criar pelada</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {peladas.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Nenhuma pelada criada ainda.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {peladas.map((p) => (
              <Card key={p.id} className="hover:border-primary/50 transition-all hover:shadow-glow h-full relative group">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="absolute top-2 right-2 z-10 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir pelada?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja excluir <strong>{p.nome}</strong>? Todos os times, jogadores, partidas e dados relacionados serão removidos. Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove(p.id, p.nome)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <Link to={`/ceo/peladas/${p.id}`} className="block">
                  <CardHeader>
                    <div className="flex items-start justify-between pr-8">
                      <CardTitle>{p.nome}</CardTitle>
                      <Badge variant="outline">{modoLabel(p.modo)}</Badge>
                    </div>
                    <CardDescription className="space-y-1 mt-2">
                      {p.local && <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3" />{p.local}</div>}
                      {p.dia_semana && <div className="flex items-center gap-1.5"><Calendar className="w-3 h-3" />{p.dia_semana} {p.horario}</div>}
                      <div className="flex items-center gap-1.5"><Users className="w-3 h-3" />{p.times?.length ?? 0} time(s)</div>
                    </CardDescription>
                  </CardHeader>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function modoLabel(m: string) {
  return { times_fixos: "Times fixos", sorteio_misto: "Sorteio", hibrido: "Híbrido" }[m] ?? m;
}
