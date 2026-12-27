-- types-drift: pre-migration
-- Regras do pedido: tres acertos sobre 20270335000000, 20270336000000 e 20270338000000.
--
-- 1. Orcamento: a moeda e a taxa sao dados da integracao. Quem esta logado trabalha sempre em
--    reais (e o que as telas oferecem, e o que os orcamentos existentes tem). A conferencia do
--    pedido minimo passa a cobrir tambem o orcamento ja convertido.
-- 2. Comissao do DP: o encerramento que traz so a data do fim fica guardado como veio e vale
--    mesmo quando chega antes da abertura. Cada percentual conta ate o ultimo encerramento da
--    regra posterior a ele. A ordem dos avisos e a de dados.definido_em (contrato
--    comissao.percentual.definido v1 do kit): os avisos de uma mesma mudanca saem com o mesmo
--    ocorrido_em. A regra vem de ids.dp_comissao_regra_id.
-- 3. Cobranca de alteracao fora do prazo: o agendamento volta a ficar ativo quando as migrations
--    sao aplicadas de novo depois de uma volta.
--
-- Rollback: DROP TRIGGER trg_quotes_moeda_da_integracao ON public.quotes; recriar
-- private.tg_quotes_pedido_minimo da 20270335000000, e private.dp_tratar_evento e
-- private.fn_commission_rule_for da 20270338000000. As colunas podem continuar aceitando nulo.

BEGIN;

-- ------------------------------------------------------------------ 1. orcamento
-- O nome vem antes de trg_quotes_pedido_minimo: a conferencia ja ve o valor em reais.
CREATE OR REPLACE FUNCTION private.tg_quotes_moeda_da_integracao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND (NEW.currency, NEW.exchange_rate) IS NOT DISTINCT FROM (OLD.currency, OLD.exchange_rate) THEN
    RETURN NEW;
  END IF;
  NEW.currency := COALESCE(NEW.currency, 'BRL');
  NEW.exchange_rate := COALESCE(NEW.exchange_rate, 1);
  IF NEW.currency <> 'BRL' OR NEW.exchange_rate <> 1 THEN
    RAISE EXCEPTION '[MOEDA_DA_INTEGRACAO] O orcamento e feito em reais. Outra moeda so chega pela integracao.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quotes_moeda_da_integracao ON public.quotes;
CREATE TRIGGER trg_quotes_moeda_da_integracao
  BEFORE INSERT OR UPDATE OF currency, exchange_rate ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_moeda_da_integracao();

CREATE OR REPLACE FUNCTION private.tg_quotes_pedido_minimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_param record;
  v_valor numeric := private.valor_em_reais(NEW.total_value, NEW.currency, NEW.exchange_rate);
  v_antes numeric;
BEGIN
  IF auth.uid() IS NULL OR NEW.status NOT IN ('sent', 'approved', 'accepted', 'won', 'converted') THEN
    RETURN NEW;
  END IF;
  -- Toda passagem de situacao e toda mudanca de valor; editar outro campo nao confere.
  IF TG_OP = 'UPDATE' THEN
    v_antes := private.valor_em_reais(OLD.total_value, OLD.currency, OLD.exchange_rate);
    IF NEW.status IS NOT DISTINCT FROM OLD.status AND v_valor = v_antes THEN
      RETURN NEW;
    END IF;
    -- Aprovado que vira pedido: quem confere e o pedido (tg_orders_pedido_minimo), e o que ja
    -- estava confirmado nao muda. Depois de convertido, subir o valor nao pede nada.
    IF NEW.status = 'converted'
       AND OLD.status IN ('approved', 'accepted', 'won', 'converted')
       AND v_valor >= v_antes THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT * INTO v_param FROM public.comercial_parametro_orcamento_vigente();
  IF v_param.pedido_minimo_modo = 'bloquear'
     AND v_valor < v_param.pedido_minimo
     AND NOT private.pedido_minimo_liberado(NEW.id, v_valor) THEN
    RAISE EXCEPTION '[ABAIXO_DO_PEDIDO_MINIMO] O pedido minimo e de R$ %. Abaixo disso, so com excecao aprovada pelo Coordenador Comercial.',
      replace(to_char(v_param.pedido_minimo, 'FM999999999990.00'), '.', ',')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------ 2. comissao do DP
ALTER TABLE private.comissao_percentual_dp ALTER COLUMN percentual DROP NOT NULL;
ALTER TABLE private.comissao_percentual_dp ALTER COLUMN vigencia_inicio DROP NOT NULL;
ALTER TABLE private.comissao_percentual_dp DROP CONSTRAINT IF EXISTS comissao_percentual_dp_completo_check;
ALTER TABLE private.comissao_percentual_dp ADD CONSTRAINT comissao_percentual_dp_completo_check
  CHECK ((percentual IS NULL) = (vigencia_inicio IS NULL)
         AND (percentual IS NOT NULL OR vigencia_fim IS NOT NULL));
COMMENT ON COLUMN private.comissao_percentual_dp.percentual IS
  'Nulo (com vigencia_inicio nula) = aviso so de encerramento: vale para o que a regra ja tinha.';
COMMENT ON COLUMN private.comissao_percentual_dp.ocorrido_em IS
  'Ordem dos avisos: dados.definido_em do DP; sem ele, o ocorrido_em do envelope.';

CREATE OR REPLACE FUNCTION private.dp_tratar_evento(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e      public.evento_inbox%ROWTYPE;
  v_dp   text;
  v_regra text;
  v_completo boolean;
  v_abertura boolean;
  v_mail text;
  v_ids  uuid[];
  v_n    integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  -- A assinatura ja prova quem mandou; percentual e vinculo so valem vindos do DP.
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  IF v_dp IS NULL THEN
    RAISE EXCEPTION 'evento_sem_colaborador: ids.dp_colaborador_id ausente';
  END IF;

  IF e.tipo = 'comissao.percentual.definido' THEN
    v_regra := COALESCE(NULLIF(btrim(e.dados->>'regra_id'), ''), NULLIF(btrim(e.ids->>'dp_comissao_regra_id'), ''),
                        NULLIF(btrim(e.dados->>'origem'), ''), 'sem_regra');
    v_completo := e.dados->>'percentual' IS NOT NULL AND e.dados->>'vigencia_inicio' IS NOT NULL;
    IF NOT v_completo AND e.dados->>'vigencia_fim' IS NULL THEN
      RAISE EXCEPTION 'percentual_incompleto: faltam percentual e vigencia_inicio, ou a data do fim';
    END IF;
    v_abertura := EXISTS (SELECT 1 FROM private.comissao_percentual_dp c
                           WHERE c.dp_colaborador_id = v_dp AND c.regra = v_regra AND c.percentual IS NOT NULL);
    -- Sem identificar a regra nao ha abertura futura a esperar: fica registrado como erro.
    IF NOT v_completo AND NOT v_abertura AND v_regra = 'sem_regra' THEN
      RAISE EXCEPTION 'encerramento_sem_regra: o aviso nao diz qual regra termina';
    END IF;
    INSERT INTO private.comissao_percentual_dp
      (evento_id, dp_colaborador_id, regra, percentual, vigencia_inicio, vigencia_fim, origem, ocorrido_em)
    VALUES (e.evento_id, v_dp, v_regra,
            CASE WHEN v_completo THEN (e.dados->>'percentual')::numeric END,
            CASE WHEN v_completo THEN (e.dados->>'vigencia_inicio')::date END,
            (e.dados->>'vigencia_fim')::date, e.dados->>'origem',
            COALESCE((e.dados->>'definido_em')::timestamptz, e.ocorrido_em, now()))
    ON CONFLICT (evento_id) DO NOTHING;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
      'percentual', CASE WHEN v_n = 1 THEN 'gravado' ELSE 'ja_existia' END,
      'aguarda_abertura', NOT v_completo AND NOT v_abertura,
      'vendedor_ligado', EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.dp_colaborador_id = v_dp));
  END IF;

  -- colaborador.criado / colaborador.atualizado: liga pelo e-mail corporativo.
  v_mail := lower(NULLIF(btrim(COALESCE(e.dados->>'email_corporativo', '')), ''));
  SELECT array_agg(DISTINCT s.id) INTO v_ids
    FROM public.salespeople s
    LEFT JOIN auth.users u ON u.id = s.auth_user_id
   WHERE v_mail IS NOT NULL AND (lower(s.email) = v_mail OR lower(u.email) = v_mail);
  IF v_ids IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'nao_e_vendedor');
  END IF;
  IF cardinality(v_ids) > 1 THEN
    RAISE EXCEPTION 'vendedor_ambiguo: % cadastros com o mesmo e-mail', cardinality(v_ids);
  END IF;
  INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
  VALUES (v_ids[1], v_dp, e.evento_id, COALESCE(e.ocorrido_em, now()))
  ON CONFLICT (salesperson_id) DO UPDATE
    SET dp_colaborador_id = EXCLUDED.dp_colaborador_id, evento_id = EXCLUDED.evento_id,
        ocorrido_em = EXCLUDED.ocorrido_em, vinculado_em = now()
    WHERE EXCLUDED.ocorrido_em > private.vendedor_dp.ocorrido_em;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'vendedor_id', v_ids[1]);
END;
$$;

CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL::text,
  p_amount numeric DEFAULT 0,
  p_month date DEFAULT NULL::date
)
RETURNS TABLE(rule_id uuid, percentage numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  -- p_month e a data da venda (nula na tela: hoje). DEFINER: as tabelas do DP nao tem
  -- acesso para usuario logado, e a mesma conta roda na tela do vendedor.
  WITH avisos AS (
    SELECT c.*, COALESCE(p_month, (now() AT TIME ZONE 'America/Sao_Paulo')::date) AS dia
      FROM private.vendedor_dp v
      JOIN private.comissao_percentual_dp c ON c.dp_colaborador_id = v.dp_colaborador_id
     WHERE v.salesperson_id = p_salesperson_id
  ), valor AS (
    -- De cada regra, o ultimo percentual que ja comecou na data da venda.
    SELECT DISTINCT ON (a.regra) a.*
      FROM avisos a
     WHERE a.vigencia_inicio <= a.dia
     ORDER BY a.regra, a.ocorrido_em DESC, a.recebido_em DESC
  )
  SELECT NULL::uuid, COALESCE(
    (SELECT u.percentual
       FROM valor u
       LEFT JOIN LATERAL (
         -- Encerramento avulso posterior a ele; o mais novo manda.
         SELECT f.vigencia_fim FROM avisos f
          WHERE f.regra = u.regra AND f.percentual IS NULL AND f.ocorrido_em >= u.ocorrido_em
          ORDER BY f.ocorrido_em DESC, f.recebido_em DESC
          LIMIT 1) f ON true
      WHERE COALESCE(f.vigencia_fim, u.vigencia_fim, u.dia) >= u.dia
      ORDER BY u.ocorrido_em DESC, u.recebido_em DESC
      LIMIT 1),
    -- Sem a chave (ou com valor que nao e percentual), 4%.
    (SELECT (c.value #>> '{}')::numeric FROM public.app_config c
      WHERE c.key = 'comissao.percentual_padrao'
        AND (c.value #>> '{}') ~ '^[0-9]{1,2}([.][0-9]{1,2})?$'),
    4.00);
$function$;

-- ------------------------------------------------------------------ 3. cobranca do prazo
DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    PERFORM cron.alter_job(j.jobid, active := true)
       FROM cron.job j
      WHERE j.jobname = 'alteracao-pedido-cobrar-30min' AND NOT j.active;
  END IF;
END
$cron$;

REVOKE ALL ON FUNCTION private.tg_quotes_moeda_da_integracao() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_pedido_minimo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.dp_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
