import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Crown, Shield, User as UserIcon, Trophy, LayoutDashboard } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function Home() {
  const { user, isCeo, isAdminTime, isJogador, roles } = useAuth();

  const noRoles = roles.length === 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-field p-8 shadow-card">
          <h1 className="text-3xl md:text-4xl font-black">Bem-vindo à Pelada</h1>
          <p className="text-muted-foreground mt-2">Gerencie peladas, times, jogadores e rankings em um só lugar.</p>
        </div>

        {noRoles && (
          <Card>
            <CardHeader>
              <CardTitle>Aguardando convite</CardTitle>
              <CardDescription>Você ainda não foi vinculado a nenhuma pelada. Peça ao CEO para convidá-lo.</CardDescription>
            </CardHeader>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <Link to="/dashboard">
            <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
              <CardHeader>
                <LayoutDashboard className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Painel</CardTitle>
                <CardDescription>Visão geral conforme suas permissões</CardDescription>
              </CardHeader>
            </Card>
          </Link>
          {isCeo && (
            <Link to="/ceo">
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader>
                  <Crown className="w-8 h-8 text-accent mb-2" />
                  <CardTitle>Painel CEO</CardTitle>
                  <CardDescription>Crie peladas, times e admins</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          )}
          {isAdminTime && (
            <Link to="/admin">
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader>
                  <Shield className="w-8 h-8 text-primary mb-2" />
                  <CardTitle>Meu Time</CardTitle>
                  <CardDescription>Gerencie jogadores e partidas</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          )}
          {isJogador && (
            <Link to="/jogador">
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader>
                  <UserIcon className="w-8 h-8 text-primary mb-2" />
                  <CardTitle>Jogador</CardTitle>
                  <CardDescription>Confirme presença e veja stats</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          )}
          <OwnedPeladasManage user={user} isCeo={isCeo} />
          <PeladasShortcut />
        </div>
      </div>
    </AppLayout>
  );
}

function OwnedPeladasManage({ user, isCeo }: { user: ReturnType<typeof useAuth>["user"]; isCeo: boolean }) {
  const [owned, setOwned] = useState<any[]>([]);
  useEffect(() => {
    if (!user || isCeo) {
      setOwned([]);
      return;
    }
    supabase
      .from("peladas")
      .select("id, nome")
      .eq("ceo_id", user.id)
      .eq("ativa", true)
      .order("nome")
      .then(({ data, error }) => {
        if (error) {
          console.error("[Home] OwnedPeladasManage", error.message);
          setOwned([]);
          return;
        }
        setOwned(data ?? []);
      });
  }, [user, isCeo]);
  if (!owned.length) return null;
  return (
    <Card className="md:col-span-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="w-5 h-5 text-accent" />
          Suas peladas
        </CardTitle>
        <CardDescription>Gerencie times e administradores das peladas das quais você é responsável</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {owned.map((p) => (
          <Link key={p.id} to={`/ceo/peladas/${p.id}`}>
            <Button variant="secondary" size="sm">
              Gerenciar — {p.nome}
            </Button>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

function PeladasShortcut() {
  const [peladas, setPeladas] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("peladas").select("id, nome").eq("ativa", true).limit(5)
      .then(({ data }) => setPeladas(data ?? []));
  }, []);
  if (!peladas.length) return null;
  return (
    <Card className="md:col-span-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Trophy className="w-5 h-5 text-accent" />Rankings públicos</CardTitle>
        <CardDescription>Veja artilheiros e classificação de cada pelada</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {peladas.map((p) => (
          <Link key={p.id} to={`/pelada/${p.id}/rankings`}>
            <Button variant="outline" size="sm">{p.nome}</Button>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
