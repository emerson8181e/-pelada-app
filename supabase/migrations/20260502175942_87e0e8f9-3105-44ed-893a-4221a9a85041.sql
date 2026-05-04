ALTER TABLE public.partidas DROP CONSTRAINT partidas_time_a_id_fkey;
ALTER TABLE public.partidas ADD CONSTRAINT partidas_time_a_id_fkey FOREIGN KEY (time_a_id) REFERENCES public.times(id) ON DELETE CASCADE;

ALTER TABLE public.partidas DROP CONSTRAINT partidas_time_b_id_fkey;
ALTER TABLE public.partidas ADD CONSTRAINT partidas_time_b_id_fkey FOREIGN KEY (time_b_id) REFERENCES public.times(id) ON DELETE CASCADE;

ALTER TABLE public.partida_eventos DROP CONSTRAINT partida_eventos_time_id_fkey;
ALTER TABLE public.partida_eventos ADD CONSTRAINT partida_eventos_time_id_fkey FOREIGN KEY (time_id) REFERENCES public.times(id) ON DELETE CASCADE;

ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_pelada_id_fkey FOREIGN KEY (pelada_id) REFERENCES public.peladas(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_time_id_fkey FOREIGN KEY (time_id) REFERENCES public.times(id) ON DELETE CASCADE;