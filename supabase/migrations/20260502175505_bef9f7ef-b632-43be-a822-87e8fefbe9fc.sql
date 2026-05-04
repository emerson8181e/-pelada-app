ALTER TABLE public.peladas
  ADD COLUMN IF NOT EXISTS periodicidade_cobranca text NOT NULL DEFAULT 'mensal' CHECK (periodicidade_cobranca IN ('mensal', 'semanal'));