-- Ligas passam a poder ser cadastradas na tela pelo admin/gestor.
--
-- CAUSA (lida no codigo, nao suposta)
-- A tela "Sistema de Ligas" (src/components/competitive/LeagueSystem.tsx) diz ao
-- vendedor que "a inscricao fica disponivel quando um administrador cadastrar as
-- ligas", mas nao existia tela nem permissao para cadastrar: public.leagues so
-- tem a policy de leitura ("Anyone can read leagues",
-- 20260330181929_7bd6f520-5bb7-4669-b3bd-5fa7d2af218b.sql:60). Auditoria de
-- 05/12 mediu leagues=0 em producao, entao "Entrar na Liga" nao funciona para
-- ninguem.
--
-- CONSERTO
-- (1) Policies de INSERT, UPDATE e DELETE para admin/gestor, o mesmo criterio
--     que league_members ja usa para UPDATE ("Admins can update league_members",
--     is_admin_or_manager). Os grants de authenticated na tabela ja existem
--     (schema.sql:32979); quem decide e a RLS.
-- (2) DELETE so de liga VAZIA. league_members.league_id e ON DELETE CASCADE
--     (20260330181929:34): apagar uma liga com gente dentro apagaria, em
--     silencio, a inscricao de todos os vendedores dela. A guarda fica no banco,
--     nao so na tela. league_members e legivel por todo authenticated
--     (schema.sql:28968-28969), entao a subconsulta enxerga todas as linhas.
-- (3) UNIQUE(tier) e CHECK(tier entre 1 e 5). A rotina semanal de promocao
--     (20260512143013_d0ee44c6-25d4-42a1-8f86-4492bda7491c.sql:65-84) acha a
--     proxima liga por `SELECT id INTO ... WHERE tier = tier + 1` e fixa
--     `tier < 5`; com tier repetido ela escolheria uma liga ao acaso, e o front
--     (useLeagues.ts) trata qualquer tier fora de 1..5 como Bronze. Hoje nada
--     impede nenhum dos dois, porque so admin escrevia (por SQL).
--
-- O QUE NAO MUDA: nenhuma coluna, nenhum grant, nenhum dado. As colunas min_xp e
-- xp_bonus_percent continuam existindo mas nao sao lidas por nenhum codigo do
-- backend (so a seed as preenche), por isso a tela nao as expoe.
--
-- SALVAGUARDA: se a tabela ja tiver tier repetido ou fora de 1..5, a migration
-- ABORTA ANTES de criar qualquer policy ou constraint e diz o que corrigir.
-- Nada e apagado ou alterado.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.leagues GROUP BY tier HAVING count(*) > 1) THEN
    RAISE EXCEPTION
      'public.leagues tem tier repetido: corrija os dados antes de aplicar UNIQUE(tier). Nada foi alterado.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.leagues WHERE tier NOT BETWEEN 1 AND 5) THEN
    RAISE EXCEPTION
      'public.leagues tem tier fora de 1..5: corrija os dados antes de aplicar o CHECK. Nada foi alterado.';
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.leagues'::regclass AND conname = 'leagues_tier_key'
  ) THEN
    ALTER TABLE public.leagues ADD CONSTRAINT leagues_tier_key UNIQUE (tier);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.leagues'::regclass AND conname = 'leagues_tier_range'
  ) THEN
    ALTER TABLE public.leagues ADD CONSTRAINT leagues_tier_range CHECK (tier BETWEEN 1 AND 5);
  END IF;
END
$$;

DROP POLICY IF EXISTS "Admin ou gestor cadastra liga" ON public.leagues;
CREATE POLICY "Admin ou gestor cadastra liga" ON public.leagues
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "Admin ou gestor edita liga" ON public.leagues;
CREATE POLICY "Admin ou gestor edita liga" ON public.leagues
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "Admin ou gestor apaga liga vazia" ON public.leagues;
CREATE POLICY "Admin ou gestor apaga liga vazia" ON public.leagues
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (
    public.is_admin_or_manager(auth.uid())
    AND NOT EXISTS (
      SELECT 1 FROM public.league_members m WHERE m.league_id = leagues.id
    )
  );
