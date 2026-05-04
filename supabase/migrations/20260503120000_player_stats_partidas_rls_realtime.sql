-- Player aggregate stats per pelada (linked auth users only). Rating formula matches app:
-- rating = (wins * 3 + goals + assists) - losses
-- Stats are rebuilt from partidas + partida_eventos + jogadores when matches or events change.

CREATE TABLE public.player_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pelada_id UUID NOT NULL REFERENCES public.peladas(id) ON DELETE CASCADE,
  games_played INT NOT NULL DEFAULT 0,
  wins INT NOT NULL DEFAULT 0,
  losses INT NOT NULL DEFAULT 0,
  goals INT NOT NULL DEFAULT 0,
  assists INT NOT NULL DEFAULT 0,
  rating DOUBLE PRECISION NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, pelada_id)
);

CREATE INDEX player_stats_pelada_rating_idx ON public.player_stats (pelada_id, rating DESC);

COMMENT ON TABLE public.player_stats IS 'Per-user stats within a pelada; maintained by refresh_player_stats_pelada() triggers.';

-- Recompute all rows for one pelada (idempotent; avoids duplicate/stale aggregates).
CREATE OR REPLACE FUNCTION public.refresh_player_stats_pelada(p_pelada_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_pelada_id IS NULL THEN
    RETURN;
  END IF;

  DELETE FROM public.player_stats WHERE pelada_id = p_pelada_id;

  INSERT INTO public.player_stats (
    user_id,
    pelada_id,
    games_played,
    wins,
    losses,
    goals,
    assists,
    rating,
    updated_at
  )
  SELECT
    j.user_id,
    p_pelada_id,
    COALESCE(gp.games, 0)::int,
    COALESCE(gp.wins, 0)::int,
    COALESCE(gp.losses, 0)::int,
    COALESCE(ge.goals, 0)::int,
    COALESCE(ge.assists, 0)::int,
    (
      (COALESCE(gp.wins, 0) * 3 + COALESCE(ge.goals, 0) + COALESCE(ge.assists, 0))::double precision
      - COALESCE(gp.losses, 0)::double precision
    ),
    now()
  FROM public.jogadores j
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*)::int AS games,
      SUM(
        CASE
          WHEN pt.finalizada AND j.time_id = pt.time_a_id AND pt.gols_a > pt.gols_b THEN 1
          WHEN pt.finalizada AND j.time_id = pt.time_b_id AND pt.gols_b > pt.gols_a THEN 1
          ELSE 0
        END
      )::int AS wins,
      SUM(
        CASE
          WHEN pt.finalizada AND j.time_id = pt.time_a_id AND pt.gols_a < pt.gols_b THEN 1
          WHEN pt.finalizada AND j.time_id = pt.time_b_id AND pt.gols_b < pt.gols_a THEN 1
          ELSE 0
        END
      )::int AS losses
    FROM public.partidas pt
    WHERE pt.pelada_id = p_pelada_id
      AND pt.finalizada
      AND j.time_id IS NOT NULL
      AND (pt.time_a_id = j.time_id OR pt.time_b_id = j.time_id)
  ) gp ON true
  LEFT JOIN LATERAL (
    SELECT
      COALESCE(SUM(CASE WHEN pe.tipo = 'gol' THEN 1 ELSE 0 END), 0)::int AS goals,
      COALESCE(SUM(CASE WHEN pe.tipo = 'assistencia' THEN 1 ELSE 0 END), 0)::int AS assists
    FROM public.partida_eventos pe
    INNER JOIN public.partidas pt ON pt.id = pe.partida_id AND pt.pelada_id = p_pelada_id
    WHERE pe.jogador_id = j.id
  ) ge ON true
  WHERE j.pelada_id = p_pelada_id
    AND j.user_id IS NOT NULL
    AND (
      COALESCE(gp.games, 0) > 0
      OR COALESCE(ge.goals, 0) > 0
      OR COALESCE(ge.assists, 0) > 0
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_partidas_refresh_player_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_pelada uuid;
  v_new_pelada uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.finalizada THEN
      PERFORM public.refresh_player_stats_pelada(NEW.pelada_id);
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    v_new_pelada := NEW.pelada_id;
    v_old_pelada := OLD.pelada_id;
    IF NEW.finalizada OR OLD.finalizada
       OR NEW.gols_a IS DISTINCT FROM OLD.gols_a
       OR NEW.gols_b IS DISTINCT FROM OLD.gols_b
       OR NEW.time_a_id IS DISTINCT FROM OLD.time_a_id
       OR NEW.time_b_id IS DISTINCT FROM OLD.time_b_id
       OR NEW.finalizada IS DISTINCT FROM OLD.finalizada THEN
      PERFORM public.refresh_player_stats_pelada(v_new_pelada);
      IF v_old_pelada IS NOT NULL AND v_old_pelada IS DISTINCT FROM v_new_pelada THEN
        PERFORM public.refresh_player_stats_pelada(v_old_pelada);
      END IF;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.pelada_id IS NOT NULL THEN
      PERFORM public.refresh_player_stats_pelada(OLD.pelada_id);
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER partidas_refresh_player_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.partidas
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_partidas_refresh_player_stats();

CREATE OR REPLACE FUNCTION public.trg_partida_eventos_refresh_player_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pid uuid;
BEGIN
  SELECT pelada_id INTO v_pid FROM public.partidas WHERE id = COALESCE(NEW.partida_id, OLD.partida_id);
  IF v_pid IS NOT NULL THEN
    PERFORM public.refresh_player_stats_pelada(v_pid);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER partida_eventos_refresh_player_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.partida_eventos
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_partida_eventos_refresh_player_stats();

-- RLS: members read; CEO, pelada owner, or pelada-level team admins may correct rows.
ALTER TABLE public.player_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "player_stats_select_members"
  ON public.player_stats FOR SELECT TO authenticated
  USING (public.is_member_of_pelada(auth.uid(), pelada_id));

CREATE POLICY "player_stats_manage_privileged"
  ON public.player_stats FOR ALL TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
    OR public.is_admin_of_pelada(auth.uid(), pelada_id)
  )
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
    OR public.is_admin_of_pelada(auth.uid(), pelada_id)
  );

-- Match creation: only global CEO or pelada owner (peladas.ceo_id). Team admins may still update scores.
DROP POLICY IF EXISTS "partidas_admin_team_manage" ON public.partidas;

CREATE POLICY "partidas_insert_ceo_or_owner"
  ON public.partidas FOR INSERT TO authenticated
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
  );

CREATE POLICY "partidas_update_managers"
  ON public.partidas FOR UPDATE TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
    OR public.is_admin_of_time(auth.uid(), time_a_id)
    OR public.is_admin_of_time(auth.uid(), time_b_id)
  )
  WITH CHECK (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
    OR public.is_admin_of_time(auth.uid(), time_a_id)
    OR public.is_admin_of_time(auth.uid(), time_b_id)
  );

CREATE POLICY "partidas_delete_managers"
  ON public.partidas FOR DELETE TO authenticated
  USING (
    public.is_ceo(auth.uid())
    OR EXISTS (SELECT 1 FROM public.peladas p WHERE p.id = pelada_id AND p.ceo_id = auth.uid())
    OR public.is_admin_of_time(auth.uid(), time_a_id)
    OR public.is_admin_of_time(auth.uid(), time_b_id)
  );

-- Realtime (Supabase): broadcast row changes to subscribed clients.
ALTER PUBLICATION supabase_realtime ADD TABLE public.partidas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_roles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.times;
ALTER PUBLICATION supabase_realtime ADD TABLE public.jogadores;

-- Backfill stats for existing finalized matches (one-time).
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT DISTINCT pelada_id FROM public.partidas WHERE finalizada
  LOOP
    PERFORM public.refresh_player_stats_pelada(r.pelada_id);
  END LOOP;
END $$;
