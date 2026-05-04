
-- Permite usuário convidado vincular-se ao time como admin
CREATE POLICY "times_invitee_become_admin" ON public.times FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.convites c
    WHERE c.time_id = times.id
      AND c.role = 'admin_time'
      AND c.status = 'pendente'
      AND c.expira_em > now()
  )
)
WITH CHECK (admin_user_id = auth.uid());

-- Permite jogador convidado vincular seu user_id ao cadastro
CREATE POLICY "jogadores_invitee_link_user" ON public.jogadores FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.convites c
    WHERE c.jogador_id = jogadores.id
      AND c.role = 'jogador'
      AND c.status = 'pendente'
      AND c.expira_em > now()
  )
)
WITH CHECK (user_id = auth.uid());

-- Permite o convidado marcar o convite como aceito (lendo o token público)
CREATE POLICY "convites_select_public_by_token" ON public.convites FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "convites_invitee_accept" ON public.convites FOR UPDATE TO authenticated
USING (status = 'pendente' AND expira_em > now())
WITH CHECK (status IN ('aceito', 'pendente'));

-- Permite usuário convidado criar seu próprio user_role baseado em convite válido
DROP POLICY IF EXISTS "roles_ceo_all" ON public.user_roles;
CREATE POLICY "roles_ceo_manage" ON public.user_roles FOR ALL TO authenticated
USING (public.is_ceo(auth.uid())) WITH CHECK (public.is_ceo(auth.uid()));

CREATE POLICY "roles_first_ceo_bootstrap" ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND role = 'ceo'
  AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'ceo')
);

CREATE POLICY "roles_invitee_self" ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.convites c
    WHERE c.role = user_roles.role
      AND COALESCE(c.pelada_id::text,'') = COALESCE(user_roles.pelada_id::text,'')
      AND COALESCE(c.time_id::text,'') = COALESCE(user_roles.time_id::text,'')
      AND c.status = 'pendente'
      AND c.expira_em > now()
  )
);
