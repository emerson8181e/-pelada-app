
-- Enums
CREATE TYPE public.app_role AS ENUM ('ceo', 'admin_time', 'jogador');
CREATE TYPE public.pelada_modo AS ENUM ('times_fixos', 'sorteio_misto', 'hibrido');
CREATE TYPE public.evento_tipo AS ENUM ('gol', 'assistencia', 'gol_contra', 'cartao_amarelo', 'cartao_vermelho');
CREATE TYPE public.pagamento_status AS ENUM ('pendente', 'pago', 'atrasado', 'isento');
CREATE TYPE public.convite_status AS ENUM ('pendente', 'aceito', 'expirado', 'cancelado');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  telefone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User roles (separate table - SECURITY)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  pelada_id UUID,
  time_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role, pelada_id, time_id)
);

-- Peladas
CREATE TABLE public.peladas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  local TEXT,
  dia_semana TEXT,
  horario TIME,
  modo pelada_modo NOT NULL DEFAULT 'times_fixos',
  numero_times INT NOT NULL DEFAULT 2,
  jogadores_por_time INT NOT NULL DEFAULT 5,
  valor_mensal NUMERIC(10,2) DEFAULT 0,
  descricao TEXT,
  ativa BOOLEAN NOT NULL DEFAULT true,
  ceo_id UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Times
CREATE TABLE public.times (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  cor TEXT DEFAULT '#22c55e',
  escudo_url TEXT,
  admin_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Jogadores
CREATE TABLE public.jogadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  time_id UUID REFERENCES public.times(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  apelido TEXT,
  nivel INT NOT NULL DEFAULT 3 CHECK (nivel BETWEEN 1 AND 5),
  posicao TEXT,
  foto_url TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rodadas
CREATE TABLE public.rodadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  numero INT,
  observacoes TEXT,
  encerrada BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Presenças
CREATE TABLE public.presencas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rodada_id UUID NOT NULL REFERENCES public.rodadas(id) ON DELETE CASCADE,
  jogador_id UUID NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  confirmado BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (rodada_id, jogador_id)
);

-- Partidas
CREATE TABLE public.partidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  rodada_id UUID REFERENCES public.rodadas(id) ON DELETE SET NULL,
  time_a_id UUID NOT NULL REFERENCES public.times(id),
  time_b_id UUID NOT NULL REFERENCES public.times(id),
  gols_a INT NOT NULL DEFAULT 0,
  gols_b INT NOT NULL DEFAULT 0,
  finalizada BOOLEAN NOT NULL DEFAULT false,
  data TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partida eventos
CREATE TABLE public.partida_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partida_id UUID NOT NULL REFERENCES public.partidas(id) ON DELETE CASCADE,
  jogador_id UUID NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  time_id UUID NOT NULL REFERENCES public.times(id),
  tipo evento_tipo NOT NULL,
  minuto INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pagamentos
CREATE TABLE public.pagamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  jogador_id UUID NOT NULL REFERENCES public.jogadores(id) ON DELETE CASCADE,
  referencia TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL,
  status pagamento_status NOT NULL DEFAULT 'pendente',
  pago_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Convites
CREATE TABLE public.convites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  pelada_id UUID REFERENCES public.peladas(id) ON DELETE CASCADE,
  time_id UUID REFERENCES public.times(id) ON DELETE CASCADE,
  jogador_id UUID REFERENCES public.jogadores(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  status convite_status NOT NULL DEFAULT 'pendente',
  expira_em TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  convidado_por UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ Security Definer Functions ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_ceo(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'ceo');
$$;

CREATE OR REPLACE FUNCTION public.is_admin_of_time(_user_id UUID, _time_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.times WHERE id = _time_id AND admin_user_id = _user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_admin_of_pelada(_user_id UUID, _pelada_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.times WHERE pelada_id = _pelada_id AND admin_user_id = _user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_member_of_pelada(_user_id UUID, _pelada_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    public.is_ceo(_user_id)
    OR EXISTS (SELECT 1 FROM public.peladas WHERE id = _pelada_id AND ceo_id = _user_id)
    OR EXISTS (SELECT 1 FROM public.times WHERE pelada_id = _pelada_id AND admin_user_id = _user_id)
    OR EXISTS (SELECT 1 FROM public.jogadores WHERE pelada_id = _pelada_id AND user_id = _user_id);
$$;

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER peladas_updated BEFORE UPDATE ON public.peladas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============ Rankings Views ============
CREATE OR REPLACE VIEW public.vw_ranking_artilheiros AS
SELECT
  j.pelada_id,
  j.id AS jogador_id,
  j.nome,
  j.foto_url,
  j.time_id,
  t.nome AS time_nome,
  t.cor AS time_cor,
  COALESCE(SUM(CASE WHEN pe.tipo = 'gol' THEN 1 ELSE 0 END), 0)::INT AS gols,
  COALESCE(SUM(CASE WHEN pe.tipo = 'assistencia' THEN 1 ELSE 0 END), 0)::INT AS assistencias,
  COUNT(DISTINCT pe.partida_id)::INT AS jogos
FROM public.jogadores j
LEFT JOIN public.times t ON t.id = j.time_id
LEFT JOIN public.partida_eventos pe ON pe.jogador_id = j.id
GROUP BY j.id, t.id;

CREATE OR REPLACE VIEW public.vw_ranking_times AS
WITH stats AS (
  SELECT
    t.id AS time_id,
    t.pelada_id,
    t.nome,
    t.cor,
    t.escudo_url,
    COALESCE(SUM(CASE WHEN p.finalizada AND ((p.time_a_id = t.id AND p.gols_a > p.gols_b) OR (p.time_b_id = t.id AND p.gols_b > p.gols_a)) THEN 1 ELSE 0 END), 0)::INT AS vitorias,
    COALESCE(SUM(CASE WHEN p.finalizada AND p.gols_a = p.gols_b AND (p.time_a_id = t.id OR p.time_b_id = t.id) THEN 1 ELSE 0 END), 0)::INT AS empates,
    COALESCE(SUM(CASE WHEN p.finalizada AND ((p.time_a_id = t.id AND p.gols_a < p.gols_b) OR (p.time_b_id = t.id AND p.gols_b < p.gols_a)) THEN 1 ELSE 0 END), 0)::INT AS derrotas,
    COALESCE(SUM(CASE WHEN p.finalizada AND p.time_a_id = t.id THEN p.gols_a WHEN p.finalizada AND p.time_b_id = t.id THEN p.gols_b ELSE 0 END), 0)::INT AS gols_pro,
    COALESCE(SUM(CASE WHEN p.finalizada AND p.time_a_id = t.id THEN p.gols_b WHEN p.finalizada AND p.time_b_id = t.id THEN p.gols_a ELSE 0 END), 0)::INT AS gols_contra,
    COUNT(DISTINCT CASE WHEN p.finalizada AND (p.time_a_id = t.id OR p.time_b_id = t.id) THEN p.id END)::INT AS jogos
  FROM public.times t
  LEFT JOIN public.partidas p ON (p.time_a_id = t.id OR p.time_b_id = t.id)
  GROUP BY t.id
)
SELECT
  *,
  (vitorias * 3 + empates) AS pontos,
  (gols_pro - gols_contra) AS saldo
FROM stats;

-- ============ Enable RLS ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peladas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.times ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jogadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rodadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presencas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partida_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.convites ENABLE ROW LEVEL SECURITY;

-- ============ RLS Policies ============

-- Profiles
CREATE POLICY "profiles_select_own_or_ceo" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_ceo(auth.uid()));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid());
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- User roles (only CEO manages; user reads own)
CREATE POLICY "roles_select_own_or_ceo" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_ceo(auth.uid()));
CREATE POLICY "roles_ceo_all" ON public.user_roles FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));

-- Peladas
CREATE POLICY "peladas_select_members" ON public.peladas FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), id));
CREATE POLICY "peladas_ceo_all" ON public.peladas FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));

-- Times
CREATE POLICY "times_select_members" ON public.times FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), pelada_id));
CREATE POLICY "times_ceo_all" ON public.times FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));

-- Jogadores
CREATE POLICY "jogadores_select_members" ON public.jogadores FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), pelada_id));
CREATE POLICY "jogadores_ceo_all" ON public.jogadores FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));
CREATE POLICY "jogadores_admin_time_manage" ON public.jogadores FOR ALL TO authenticated
  USING (time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), time_id))
  WITH CHECK (time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), time_id));

-- Rodadas
CREATE POLICY "rodadas_select_members" ON public.rodadas FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), pelada_id));
CREATE POLICY "rodadas_ceo_admin_manage" ON public.rodadas FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid()) OR public.is_admin_of_pelada(auth.uid(), pelada_id))
  WITH CHECK (public.is_ceo(auth.uid()) OR public.is_admin_of_pelada(auth.uid(), pelada_id));

-- Presencas
CREATE POLICY "presencas_select_members" ON public.presencas FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.rodadas r WHERE r.id = rodada_id AND public.is_member_of_pelada(auth.uid(), r.pelada_id)));
CREATE POLICY "presencas_player_self" ON public.presencas FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.user_id = auth.uid()));
CREATE POLICY "presencas_admin_manage" ON public.presencas FOR ALL TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), j.time_id))
  )
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), j.time_id))
  );

-- Partidas
CREATE POLICY "partidas_select_members" ON public.partidas FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), pelada_id));
CREATE POLICY "partidas_ceo_all" ON public.partidas FOR ALL TO authenticated
  USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));
CREATE POLICY "partidas_admin_team_manage" ON public.partidas FOR ALL TO authenticated
  USING (public.is_admin_of_time(auth.uid(), time_a_id) OR public.is_admin_of_time(auth.uid(), time_b_id))
  WITH CHECK (public.is_admin_of_time(auth.uid(), time_a_id) OR public.is_admin_of_time(auth.uid(), time_b_id));

-- Partida eventos
CREATE POLICY "eventos_select_members" ON public.partida_eventos FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.partidas p WHERE p.id = partida_id AND public.is_member_of_pelada(auth.uid(), p.pelada_id)));
CREATE POLICY "eventos_admin_manage" ON public.partida_eventos FOR ALL TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.partidas p WHERE p.id = partida_id AND (public.is_admin_of_time(auth.uid(), p.time_a_id) OR public.is_admin_of_time(auth.uid(), p.time_b_id)))
  )
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.partidas p WHERE p.id = partida_id AND (public.is_admin_of_time(auth.uid(), p.time_a_id) OR public.is_admin_of_time(auth.uid(), p.time_b_id)))
  );

-- Pagamentos
CREATE POLICY "pagamentos_select_self_or_admin" ON public.pagamentos FOR SELECT TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), j.time_id))
  );
CREATE POLICY "pagamentos_admin_manage" ON public.pagamentos FOR ALL TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), j.time_id))
  )
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.jogadores j WHERE j.id = jogador_id AND j.time_id IS NOT NULL AND public.is_admin_of_time(auth.uid(), j.time_id))
  );

-- Convites
CREATE POLICY "convites_select_ceo_or_invitee" ON public.convites FOR SELECT TO authenticated
  USING (public.is_ceo(auth.uid()) OR convidado_por = auth.uid());
CREATE POLICY "convites_ceo_admin_create" ON public.convites FOR INSERT TO authenticated
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR (pelada_id IS NOT NULL AND public.is_admin_of_pelada(auth.uid(), pelada_id))
  );
CREATE POLICY "convites_ceo_update" ON public.convites FOR UPDATE TO authenticated
  USING (public.is_ceo(auth.uid()) OR convidado_por = auth.uid());
