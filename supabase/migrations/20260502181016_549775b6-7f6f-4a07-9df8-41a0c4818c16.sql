ALTER TABLE public.jogadores DROP CONSTRAINT IF EXISTS jogadores_time_id_fkey;
ALTER TABLE public.jogadores ADD CONSTRAINT jogadores_time_id_fkey FOREIGN KEY (time_id) REFERENCES public.times(id) ON DELETE CASCADE;

ALTER TABLE public.jogadores DROP CONSTRAINT IF EXISTS jogadores_pelada_id_fkey;
ALTER TABLE public.jogadores ADD CONSTRAINT jogadores_pelada_id_fkey FOREIGN KEY (pelada_id) REFERENCES public.peladas(id) ON DELETE CASCADE;

ALTER TABLE public.times DROP CONSTRAINT IF EXISTS times_pelada_id_fkey;
ALTER TABLE public.times ADD CONSTRAINT times_pelada_id_fkey FOREIGN KEY (pelada_id) REFERENCES public.peladas(id) ON DELETE CASCADE;
