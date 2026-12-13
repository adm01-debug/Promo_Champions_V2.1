-- Etapa 157 (achado A-117): a policy de leitura de `portfolio_settings` usava
-- lista de nomes proibidos (`setting_key NOT ILIKE '%token%' ...`). Lista de
-- proibidos falha aberta: uma chave chamada `credencial`, `senha` ou `bearer`
-- passaria a ser legivel por qualquer usuario autenticado. Esta migration
-- inverte para lista de permitidos explicita, que falha fechada.
--
-- Medido no banco oficial em 26/12/2026: `SELECT * FROM portfolio_settings`
-- devolve 0 linhas, entao a classificacao das chaves existentes nao tem caso a
-- tratar. As quatro chaves de configuracao que o app le como usuario comum
-- (`src/hooks/usePortfolioSettings.ts:13-18`) ficam marcadas como publicas;
-- os tokens do Bitrix24 (`bitrix24_access_token`, `bitrix24_refresh_token`,
-- `bitrix24_token_expires`) continuam privados — as edge functions os leem com
-- service_role, que nao passa por RLS.
--
-- Reverter: DROP COLUMN is_public + recriar a policy anterior.

ALTER TABLE public.portfolio_settings
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.portfolio_settings.is_public IS
  'Lista de permitidos da RLS de leitura: apenas chaves marcadas aqui sao legiveis por usuario autenticado comum. Default false (falha fechada).';

UPDATE public.portfolio_settings
   SET is_public = true
 WHERE setting_key IN (
   'inactivity_threshold_days',
   'rotation_strategy',
   'auto_reassign_inactive',
   'min_days_before_reassign'
 );

DROP POLICY IF EXISTS "Authenticated users can read non-sensitive portfolio settings" ON public.portfolio_settings;
DROP POLICY IF EXISTS "Authenticated users can read public portfolio settings" ON public.portfolio_settings;

CREATE POLICY "Authenticated users can read public portfolio settings"
  ON public.portfolio_settings
  FOR SELECT
  TO authenticated
  USING (is_public = true);
