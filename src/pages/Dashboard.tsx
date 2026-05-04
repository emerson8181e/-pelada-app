import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Crown, History, LayoutDashboard, Shield, User, Users } from "lucide-react";
import { PlayerRanking } from "@/components/PlayerRanking";
import { Notifications } from "@/components/Notifications";

type PeladaOption = { id: string; nome: string };

type TeamStat = { id: string; nome: string; jogadores: number };

const CHART_COLORS = ["#22c55e", "#3b82f6", "#a855f7", "#f97316", "#ec4899", "#14b8a6", "#eab308"];

function dashboardTitle(loading: boolean, isCEO: boolean, isOwner: boolean, isAdmin: boolean): string {
  if (loading) return "Dashboard";
  if (isCEO) return "Dashboard do CEO";
  if (isOwner) return "Sua Pelada";
  if (isAdmin) return "Painel do Admin";
  return "Dashboard";
}

/**
 * Role-aware dashboard: `?pelada=<uuid>` drives pelada-scoped permissions and stats.
 * CEO tools work without `pelada`. Unauthorized actions are hidden (not disabled).
 */
export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const peladaFromQuery = searchParams.get("pelada") ?? undefined;

  const [inferredPeladaId, setInferredPeladaId] = useState<string | undefined>(undefined);
  const peladaId = peladaFromQuery ?? inferredPeladaId;

  const { isCEO, isOwner, isAdmin, canCreateAdmin, loading: permissionsLoading } = usePermissions(peladaId);
  const [peladas, setPeladas] = useState<PeladaOption[]>([]);

  const [statsLoading, setStatsLoading] = useState(false);
  const [teamStats, setTeamStats] = useState<TeamStat[]>([]);

  useEffect(() => {
    if (!user?.id || peladaFromQuery) {
      setInferredPeladaId(undefined);
      return;
    }
    void (async () => {
      const { data: roleRow, error: roleErr } = await supabase
        .from("user_roles")
        .select("pelada_id")
        .eq("user_id", user.id)
        .eq("role", "admin_time")
        .not("pelada_id", "is", null)
        .limit(1);
      if (roleErr) {
        console.error("[Dashboard] infer pelada (role)", roleErr.message);
        toast.error("Não foi possível identificar sua pelada (permissões).");
      }
      const fromRole = roleRow?.[0]?.pelada_id;
      if (fromRole) {
        setInferredPeladaId(fromRole);
        return;
      }
      const { data: timeRow, error: timeErr } = await supabase
        .from("times")
        .select("pelada_id")
        .eq("admin_user_id", user.id)
        .limit(1);
      if (timeErr) {
        console.error("[Dashboard] infer pelada (time)", timeErr.message);
        toast.error("Erro ao carregar dados do time.");
        setInferredPeladaId(undefined);
        return;
      }
      setInferredPeladaId(timeRow?.[0]?.pelada_id ?? undefined);
    })();
  }, [user?.id, peladaFromQuery]);

  useEffect(() => {
    if (!user?.id) return;
    void (async () => {
      const { data, error } = await supabase
        .from("peladas")
        .select("id, nome")
        .eq("ceo_id", user.id)
        .eq("ativa", true)
        .order("nome");
      if (error) {
        console.error("[Dashboard] owned peladas", error.message);
        toast.error("Erro ao listar suas peladas.");
        setPeladas([]);
        return;
      }
      setPeladas(data ?? []);
    })();
  }, [user?.id]);

  useEffect(() => {
    if (!peladaId) {
      setTeamStats([]);
      setStatsLoading(false);
      return;
    }

    let cancelled = false;
    setStatsLoading(true);

    void (async () => {
      const { data: timesRows, error: tErr } = await supabase
        .from("times")
        .select("id, nome")
        .eq("pelada_id", peladaId)
        .order("nome");

      if (cancelled) return;

      if (tErr) {
        console.error("[Dashboard] stats times", tErr.message);
        toast.error("Erro ao carregar times.");
        setTeamStats([]);
        setStatsLoading(false);
        return;
      }

      const rows = timesRows ?? [];
      const ids = rows.map((t) => t.id);

      if (ids.length === 0) {
        setTeamStats([]);
        setStatsLoading(false);
        return;
      }

      const { data: jogRows, error: jErr } = await supabase.from("jogadores").select("time_id").in("time_id", ids);

      if (cancelled) return;

      if (jErr) {
        console.error("[Dashboard] stats jogadores", jErr.message);
        toast.error("Erro ao carregar jogadores.");
        setTeamStats([]);
        setStatsLoading(false);
        return;
      }

      const countByTime = new Map<string, number>();
      for (const id of ids) countByTime.set(id, 0);
      for (const row of jogRows ?? []) {
        if (row.time_id) {
          countByTime.set(row.time_id, (countByTime.get(row.time_id) ?? 0) + 1);
        }
      }

      setTeamStats(
        rows.map((t) => ({
          id: t.id,
          nome: t.nome,
          jogadores: countByTime.get(t.id) ?? 0,
        })),
      );
      setStatsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [peladaId]);

  const totalTimes = teamStats.length;
  const totalJogadores = useMemo(() => teamStats.reduce((acc, t) => acc + t.jogadores, 0), [teamStats]);

  const barData = useMemo(
    () => teamStats.map((t) => ({ name: t.nome.length > 16 ? `${t.nome.slice(0, 16)}…` : t.nome, fullName: t.nome, jogadores: t.jogadores })),
    [teamStats],
  );

  const pieData = useMemo(
    () => teamStats.filter((t) => t.jogadores > 0).map((t) => ({ name: t.nome, value: t.jogadores })),
    [teamStats],
  );

  const title = dashboardTitle(permissionsLoading, isCEO, isOwner, isAdmin);
  const normalUser = !permissionsLoading && !isCEO && !isOwner && !isAdmin;
  const showAdminSection = !permissionsLoading && isAdmin && !isOwner;
  const showCharts = Boolean(peladaId && teamStats.length > 0);
  /** Seções de ranking / histórico / notificações: usuário já escolheu ou inferiu uma pelada. */
  const showPeladaEngagement = Boolean(peladaId && !permissionsLoading);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-8 px-1 pb-10">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 shadow-sm">
              <LayoutDashboard className="w-8 h-8 text-primary shrink-0" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
              <p className="text-muted-foreground text-sm mt-1 max-w-xl">
                Visão geral da sua pelada, números e atalhos conforme seu papel.
              </p>
            </div>
          </div>
        </header>

        {!peladaFromQuery && peladas.length > 0 && !permissionsLoading && (
          <Card className="border-border/80 shadow-md rounded-xl">
            <CardHeader>
              <CardTitle className="text-base">Escolha uma pelada</CardTitle>
              <CardDescription>Selecione uma pelada para ver estatísticas e permissões de dono ou admin.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {peladas.map((p) => (
                <Button key={p.id} variant="secondary" size="sm" asChild className="rounded-lg shadow-sm">
                  <Link to={`/dashboard?pelada=${encodeURIComponent(p.id)}`}>{p.nome}</Link>
                </Button>
              ))}
            </CardContent>
          </Card>
        )}

        {permissionsLoading && (
          <div className="rounded-xl border bg-card/50 shadow-sm py-16 text-center text-muted-foreground">
            🔄 Carregando seu dashboard...
          </div>
        )}

        {!permissionsLoading && peladaId && (
          <section className="grid gap-4 sm:grid-cols-2">
            <Card className="rounded-xl border-border/80 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total de Times</CardTitle>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <p className="text-muted-foreground">Carregando dados...</p>
                ) : (
                  <p className="text-3xl font-semibold tabular-nums">{totalTimes}</p>
                )}
              </CardContent>
            </Card>
            <Card className="rounded-xl border-border/80 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total de Jogadores</CardTitle>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <p className="text-muted-foreground">Carregando dados...</p>
                ) : (
                  <p className="text-3xl font-semibold tabular-nums">{totalJogadores}</p>
                )}
              </CardContent>
            </Card>
          </section>
        )}

        {!permissionsLoading && (
          <section className="grid gap-4 md:grid-cols-2">
            {isCEO && (
              <Card className="rounded-xl border-border/80 shadow-md md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Crown className="w-5 h-5 text-amber-500" />
                    Controle Global
                  </CardTitle>
                  <CardDescription>Ações exclusivas do CEO</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-lg shadow-sm">
                    <Link to="/ceo">Criar Pelada</Link>
                  </Button>
                  <Button asChild variant="secondary" className="rounded-lg shadow-sm">
                    <Link to="/ceo">Gerenciar Usuários</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {isOwner && peladaId && (
              <Card className="rounded-xl border-border/80 shadow-md md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Building2 className="w-5 h-5 text-primary" />
                    Gerenciar Pelada
                  </CardTitle>
                  <CardDescription>Times e administradores desta pelada</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-lg shadow-sm">
                    <Link to={`/ceo/peladas/${peladaId}`}>Criar Time</Link>
                  </Button>
                  {canCreateAdmin && (
                    <Button asChild variant="secondary" className="rounded-lg shadow-sm">
                      <Link to={`/ceo/peladas/${peladaId}`}>Criar Admin</Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {showAdminSection && (
              <Card className="rounded-xl border-border/80 shadow-md md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="w-5 h-5 text-primary" />
                    Administração de Time
                  </CardTitle>
                  <CardDescription>Gerencie o elenco do seu time</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button asChild className="rounded-lg shadow-sm">
                    <Link to="/admin">Gerenciar Jogadores</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {normalUser && (
              <Card className="rounded-xl border-border/80 shadow-md md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <User className="w-5 h-5 text-muted-foreground" />
                    Usuário comum
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-muted-foreground">Você é um jogador comum</p>
                  {user?.email && (
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Users className="w-4 h-4 shrink-0" />
                      {user.email}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </section>
        )}

        {showPeladaEngagement && peladaId && (
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <PlayerRanking peladaId={peladaId} />
              <Card className="rounded-xl border-border/80 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="w-5 h-5 text-primary" />
                    Histórico de Partidas
                  </CardTitle>
                  <CardDescription>Veja todas as partidas registradas nesta pelada.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="secondary" className="rounded-lg shadow-sm">
                    <Link to={`/match-history?pelada=${encodeURIComponent(peladaId)}`}>Abrir histórico</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-1">
              <Notifications peladaId={peladaId} showToast />
            </div>
          </section>
        )}

        {!permissionsLoading && showCharts && !statsLoading && (
          <section className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-xl border-border/80 shadow-md">
              <CardHeader>
                <CardTitle className="text-base">Jogadores por time</CardTitle>
                <CardDescription>Distribuição do elenco em cada time</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] w-full min-h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={32} />
                    <Tooltip
                      formatter={(value: number) => [value, "Jogadores"]}
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload as { fullName?: string } | undefined;
                        return row?.fullName ?? "";
                      }}
                    />
                    <Bar dataKey="jogadores" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Jogadores" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {pieData.length > 0 && (
              <Card className="rounded-xl border-border/80 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base">Distribuição de jogadores</CardTitle>
                  <CardDescription>Proporção por time</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] w-full min-h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={`cell-${i}`} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`${value} jogador(es)`, ""]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </section>
        )}
      </div>
    </AppLayout>
  );
}
