-- types-drift: pre-migration

-- Reverte a funcao auxiliar public.actor_autenticado() criada em
-- 20261209020000 (merge da correcao de comissao forjavel).
--
-- MOTIVO: a funcao nao tem proposito proprio — o corpo dela e uma linha,
-- `SELECT auth.uid()`, e o unico motivo de existir era deixar legivel o
-- `replace()` que ainda sera executado dentro do mesmo bloco DO. Ela vazou
-- para a API do banco: a geracao de types passou a devolver a RPC
-- `actor_autenticado`, o types.ts versionado nao tem essa entrada e o gate
-- `Supabase Types Drift` ficou vermelho em TODA PR que nao atualizava o
-- arquivo gerado. A migration anterior usa CREATE OR REPLACE, entao nao ha
-- como reescreve-la; esta remove a funcao numa versao posterior.
--
-- O QUE MUDA: transition_commission_status continua derivando o autor de
-- auth.uid(); o corpo e reescrito para chamar auth.uid() direto, sem passar
-- pela funcao auxiliar. Depois dela, actor_autenticado ja nao existe em
-- pg_proc e deixa de aparecer nos types gerados.

BEGIN;

CREATE OR REPLACE FUNCTION public.actor_autenticado()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
  SELECT auth.uid();
$function$;

-- Enquanto existir, a funcao continua publica. O uso direto e o de dentro de
-- transition_commission_status, que nao precisa de EXECUTE.
REVOKE ALL ON FUNCTION public.actor_autenticado() FROM PUBLIC, anon, authenticated;

DO $p$
DECLARE
  v_def text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'transition_commission_status';

  IF v_def IS NULL THEN
    RAISE NOTICE 'transition_commission_status ausente - nada a inlinar';
    RETURN;
  END IF;

  IF position('public.actor_autenticado()' in v_def) = 0 THEN
    RAISE NOTICE 'transition_commission_status ja nao usa actor_autenticado - nada a inlinar';
    RETURN;
  END IF;

  -- Inlina a funcao auxiliar (o corpo dela e literalmente auth.uid()).
  v_def := replace(v_def, 'public.actor_autenticado()', 'auth.uid()');
  EXECUTE v_def;

  COMMENT ON FUNCTION public.transition_commission_status(uuid, text, uuid, text) IS
    'approved_by/paid_by vem de auth.uid(), nunca do parametro p_actor';
END
$p$;

DROP FUNCTION IF EXISTS public.actor_autenticado();

COMMIT;
