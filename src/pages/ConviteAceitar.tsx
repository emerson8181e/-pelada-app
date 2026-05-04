import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Trophy } from "lucide-react";

export default function ConviteAceitar() {
  const { token } = useParams();
  const { user, refreshRoles } = useAuth();
  const nav = useNavigate();
  const [convite, setConvite] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    supabase.from("convites").select("*, peladas(nome), times(nome)").eq("token", token).maybeSingle()
      .then(({ data }) => { setConvite(data); setLoading(false); });
  }, [token]);

  const aceitar = async () => {
    if (!user || !convite) return;
    if (convite.status !== "pendente") return toast.error("Convite já utilizado ou expirado");
    if (new Date(convite.expira_em) < new Date()) return toast.error("Convite expirado");

    // Atribuir papel
    const { error: e1 } = await supabase.from("user_roles").insert({
      user_id: user.id, role: convite.role, pelada_id: convite.pelada_id, time_id: convite.time_id,
    });
    if (e1 && !e1.message.includes("duplicate")) return toast.error(e1.message);

    // Vincular admin ao time
    if (convite.role === "admin_time" && convite.time_id) {
      await supabase.from("times").update({ admin_user_id: user.id }).eq("id", convite.time_id);
    }
    // Vincular user a um jogador
    if (convite.role === "jogador" && convite.jogador_id) {
      await supabase.from("jogadores").update({ user_id: user.id }).eq("id", convite.jogador_id);
    }

    await supabase.from("convites").update({ status: "aceito" }).eq("id", convite.id);
    toast.success("Convite aceito!");
    await refreshRoles();
    nav("/");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando…</div>;
  if (!convite) return <div className="min-h-screen flex items-center justify-center"><Card className="max-w-md"><CardHeader><CardTitle>Convite inválido</CardTitle></CardHeader></Card></div>;

  return (
    <div className="min-h-screen bg-gradient-field flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <Trophy className="w-10 h-10 text-accent mb-2" />
          <CardTitle>Convite para {convite.peladas?.nome}</CardTitle>
          <CardDescription>
            Você foi convidado como <strong>{convite.role === "admin_time" ? "Admin" : "Jogador"}</strong>
            {convite.times?.nome && <> do time <strong>{convite.times.nome}</strong></>}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!user ? (
            <>
              <p className="text-sm text-muted-foreground">Faça login com o email <strong>{convite.email}</strong> para aceitar.</p>
              <Button className="w-full" onClick={() => nav("/login")}>Entrar / criar conta</Button>
            </>
          ) : (
            <Button className="w-full bg-gradient-primary shadow-glow" onClick={aceitar}>Aceitar convite</Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
