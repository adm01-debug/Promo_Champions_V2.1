-- ICP nativo: o proprio ecossistema mantem public.icp_data a partir de public.clients.
-- types-drift: pre-migration
--
-- Por que: ate 23/11/2026 o unico escritor de icp_data era a edge bitrix24-sync
-- (syncCompaniesToCRM), que caiu junto com a saida do Bitrix24. Desde entao a
-- tabela ficou vazia (0 linhas) e as telas /icp, /portfolio e /clientes, o badge
-- ICP do pipeline e o lead scoring ficaram sem dado nenhum.
--
-- O que faz:
--   1. cria a linha de icp_data para todo cliente ativo que ainda nao tem
--      (backfill) e mantem isso pelo trigger trg_clients_icp_sync em clients.
--      ramo_atividade vem de clients.ramo_atividade; capital_social,
--      num_colaboradores e grupo_nicho continuam editaveis em /icp porque o CRM
--      nao possui essas informacoes (nao se inventa dado).
--   2. fn_calculate_icp_score passa a respeitar icp_match_override: NULL =
--      automatico pelo score; TRUE/FALSE = decisao manual da tela /icp. Antes o
--      interruptor "Match ICP" da tela era sobrescrito pelo trigger e nao fazia nada.
--   3. mudar icp_parameters recalcula o score de toda a base
--      (trg_icp_parameters_recalcula).
--   4. RPC fn_icp_sincronizar_faltantes() para admin/gestor recriar linhas
--      ausentes sob demanda (botao "Sincronizar base" da tela /icp).
--
-- Reverter: DROP TRIGGER trg_clients_icp_sync ON public.clients;
--           DROP TRIGGER trg_icp_parameters_recalcula ON public.icp_parameters;
--           DROP FUNCTION public.fn_icp_sync_client();
--           DROP FUNCTION public.fn_icp_recalcular_por_parametros();
--           DROP FUNCTION public.fn_icp_sincronizar_faltantes();
--           ALTER TABLE public.icp_data DROP COLUMN icp_match_override;
--           (e restaurar a versao anterior de public.fn_calculate_icp_score)
ALTER TABLE public.icp_data ADD COLUMN IF NOT EXISTS icp_match_override boolean;

COMMENT ON COLUMN public.icp_data.icp_match_override IS
  'Decisao manual de match ICP feita na tela /icp: NULL = automatico pelo score; TRUE/FALSE = prevalece sobre o score.';

CREATE OR REPLACE FUNCTION public.fn_calculate_icp_score()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_params RECORD;
    v_score INTEGER := 0;
    v_match BOOLEAN := FALSE;
BEGIN
    -- Get the most recent parameters (or default)
    SELECT * INTO v_params FROM public.icp_parameters ORDER BY created_at DESC LIMIT 1;

    IF v_params IS NULL THEN
        -- Nenhum parametro salvo: cai nos pesos padrao. Atribuir um record nulo
        -- NULL ("v_params := (SELECT NULL::public.icp_parameters)") estourava
        -- "record v_params is not assigned yet"; cada campo recebe o valor direto.
        v_params.target_industries := '{}'::text[];
        v_params.preferred_niches := '{}'::text[];
        v_params.min_capital := 0;
        v_params.min_employees := 0;
        v_params.weight_industry := 30;
        v_params.weight_capital := 20;
        v_params.weight_employees := 20;
        v_params.weight_niche := 30;
    END IF;
    -- 1. Industry Fit (Weight 30)
    IF NEW.ramo_atividade IS NOT NULL AND NEW.ramo_atividade = ANY(v_params.target_industries) THEN
        v_score := v_score + v_params.weight_industry;
    END IF;
    -- 2. Capital Fit (Weight 20)
    IF NEW.capital_social >= v_params.min_capital THEN
        v_score := v_score + v_params.weight_capital;
    END IF;
    -- 3. Employees Fit (Weight 20)
    IF NEW.num_colaboradores >= v_params.min_employees THEN
        v_score := v_score + v_params.weight_employees;
    END IF;
    -- 4. Niche Fit (Weight 30)
    IF NEW.grupo_nicho IS NOT NULL AND NEW.grupo_nicho = ANY(v_params.preferred_niches) THEN
        v_score := v_score + v_params.weight_niche;
    END IF;
    -- Set match if score >= 70 (or other threshold)
    IF v_score >= 70 THEN
        v_match := TRUE;
    END IF;
    NEW.icp_score := v_score;
    NEW.is_icp_match := COALESCE(NEW.icp_match_override, v_match);
    NEW.updated_at := now();
    RETURN NEW;
END;
$function$;

-- Mantem icp_data acompanhando clients sem Bitrix24.
CREATE OR REPLACE FUNCTION public.fn_icp_sync_client()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.icp_data (client_id, ramo_atividade)
    VALUES (NEW.id, NEW.ramo_atividade)
    ON CONFLICT (client_id) DO NOTHING;
    RETURN NEW;
  END IF;

  -- UPDATE de ramo_atividade/deleted_at: garante a linha (cliente restaurado ou
  -- criado antes deste trigger) sem sobrescrever edicao manual do ramo.
  INSERT INTO public.icp_data (client_id, ramo_atividade)
  VALUES (NEW.id, NEW.ramo_atividade)
  ON CONFLICT (client_id) DO NOTHING;

  IF NEW.ramo_atividade IS DISTINCT FROM OLD.ramo_atividade THEN
    UPDATE public.icp_data
       SET ramo_atividade = NEW.ramo_atividade
     WHERE client_id = NEW.id
       AND (ramo_atividade IS NULL
            OR ramo_atividade IS NOT DISTINCT FROM OLD.ramo_atividade);
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_clients_icp_sync ON public.clients;
CREATE TRIGGER trg_clients_icp_sync
  AFTER INSERT OR UPDATE OF ramo_atividade, deleted_at ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.fn_icp_sync_client();

-- Alterou parametro de ICP? Recalcula o score da base inteira (o trigger
-- trig_update_icp_score roda no UPDATE de cada linha).
CREATE OR REPLACE FUNCTION public.fn_icp_recalcular_por_parametros()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.icp_data SET updated_at = now();
  RETURN NULL;
END;
$function$;

DROP TRIGGER IF EXISTS trg_icp_parameters_recalcula ON public.icp_parameters;
CREATE TRIGGER trg_icp_parameters_recalcula
  AFTER INSERT OR UPDATE ON public.icp_parameters
  FOR EACH ROW EXECUTE FUNCTION public.fn_icp_recalcular_por_parametros();

-- Admin/gestor recria sob demanda as linhas ausentes (botao "Sincronizar base").
CREATE OR REPLACE FUNCTION public.fn_icp_sincronizar_faltantes()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'FORBIDDEN: sincronizar ICP exige papel admin ou gestor'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.icp_data (client_id, ramo_atividade)
  SELECT c.id, c.ramo_atividade
    FROM public.clients c
   WHERE c.deleted_at IS NULL
  ON CONFLICT (client_id) DO NOTHING;
  GET DIAGNOSTICS v_total = ROW_COUNT;
  RETURN v_total;
END;
$function$;

-- fn_calculate_icp_score tambem era chamavel por qualquer visitante (o
-- EXECUTE de PUBLIC nunca foi revogado); e funcao de gatilho, ninguem precisa.
REVOKE ALL ON FUNCTION public.fn_calculate_icp_score() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_calculate_icp_score() TO service_role;

REVOKE ALL ON FUNCTION public.fn_icp_sync_client() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_icp_sync_client() TO service_role;
REVOKE ALL ON FUNCTION public.fn_icp_recalcular_por_parametros() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_icp_recalcular_por_parametros() TO service_role;
REVOKE ALL ON FUNCTION public.fn_icp_sincronizar_faltantes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_icp_sincronizar_faltantes() TO authenticated, service_role;

COMMENT ON FUNCTION public.fn_icp_sincronizar_faltantes() IS
  'Cria linhas de icp_data ausentes para clientes ativos. Exige papel admin ou gestor quando chamada por usuario autenticado.';

-- Backfill: todo cliente ativo passa a ter linha de ICP (score calculado pelo trigger).
INSERT INTO public.icp_data (client_id, ramo_atividade)
SELECT c.id, c.ramo_atividade
  FROM public.clients c
 WHERE c.deleted_at IS NULL
ON CONFLICT (client_id) DO NOTHING;
