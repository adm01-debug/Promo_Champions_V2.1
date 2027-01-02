-- Orcamento perdido so termina com um dos 7 motivos, venha de onde vier (E390).
--
-- A 20270330000000 cobrou a lista so de quem estava logado e so quando o valor mudava. Medido em
-- producao em 01/01/2027: as duas funcoes estavam ativas, mas o caminho da tela nao e o unico que
-- perde orcamento. `sync_quote_to_sale_status` grava `sales.loss_reason = NULL` quando o orcamento ja
-- estava 'rejected' sem motivo, e nao esta sozinho:
--   * `convert_quote_to_order` e a confirmacao do pedido no Gifts (service_role) criam venda;
--   * `orcamento_situacao_do_gifts` reabre recusado/vencido e limpa motivo e venda;
--   * `sync_quote_from_webhook` e o import do Gifts (service_role);
--   * rotina de vencimento e ajuste na mao do administrador.
-- Tudo isso passa em branco porque `auth.uid()` e nulo. Perder negocio sem dizer por que e o que
-- deixou 103 vendas perdidas sem motivo no relatorio.
--
-- O que muda:
--  1. Recusa (MOTIVO_DE_PERDA_INVALIDO) orcamento que vira 'rejected' e venda que vira 'lost'
--     enquanto o motivo estiver nulo, vazio ou fora da lista. A trava do orcamento vale para
--     qualquer sessao (o caminho sem usuario logado era o que deixava passar). A trava da venda
--     vale para quem chega por 	ransition_sale_status, que e a porta de todo movimento de
--     cartao para Perdido (arrastar no board, lote, acoes rapidas e closers), e o motivo pode
--     ir junto na chamada (p_loss_reason): quem move o cartao nao precisa ser administrador.
--  2. 'expired' continua saindo com 'Sem resposta' sozinho (20270339000000).
--  3. Historico nao e tocado: so a linha que esta mudando para perdida e cobrada. Os 103 antigos
--     continuam como estao e o relatorio os mostra em linha propria.
--  4. Venda sem orcamento nenhum (import da planilha, cadastro a mao) e venda que ja nasce
--     perdida passam: nao ha por onde escolher o motivo. O cartao do /pipeline exige o motivo
--     na tela, e a troca de motivo depois continua passando pela lista (gatilho antigo).
--  5. Duas sessoes perdem o mesmo cartao ao mesmo tempo: a primeira grava o motivo e a segunda
--     e recusada se tentar outro -- resta um motivo valido, contado uma vez.
--  6. Os nomes levam o sufixo _e390 para rodar depois dos gatilhos de 20270330000000 (o Postgres
--     dispara em ordem alfabetica) e para nao mexer no que ja existe.
-- A lista espelha supabase/functions/_shared/motivos-de-perda.ts; o teste
-- src/components/pipeline/motivosDePerdaNoBanco.guard.test.ts reprova se divergir.
--
-- Rollback: supabase/volta/20270430000000_motivo_de_perda_em_todo_orcamento_perdido.volta.sql

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE OR REPLACE FUNCTION private.eh_motivo_de_perda(p_motivo text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT COALESCE(p_motivo = ANY (ARRAY[
    'Valor',
    'Prazo',
    'Atendimento',
    'Desistiu da compra',
    'Perdeu para concorrente',
    'Sem resposta',
    'Sem estoque/produto'
  ]::text[]), false)
$$;

-- Avisa quem chama public.transition_sale_status que a perda ja passou pelo motivo; sem isso o
-- gatilho da venda cobraria de novo um motivo que chegou como parametro da RPC.
CREATE OR REPLACE FUNCTION private.e390_perda_com_motivo(p_sale_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT COALESCE(
    current_setting('app.e390_perda_sale', true) = p_sale_id::text,
    false)
$$;

CREATE OR REPLACE FUNCTION private.tg_quotes_motivo_de_perda_da_lista_e390()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_rejeitando boolean := NEW.status = 'rejected'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'rejected');
BEGIN
  -- Passou da validade sem resposta: e perda, e o motivo e este (vale tambem para a
  -- rotina diaria e para o Gifts, que nao tem usuario logado).
  IF NEW.status = 'expired'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'expired')
     AND NULLIF(btrim(NEW.rejection_reason), '') IS NULL THEN
    NEW.rejection_reason := 'Sem resposta';
  END IF;
  -- Recusado sem motivo, ou com texto fora da lista, nao passa -- de nenhum caminho, com ou
  -- sem usuario logado.
  IF v_rejeitando AND NOT private.eh_motivo_de_perda(NEW.rejection_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista para rejeitar o orcamento.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.tg_sales_motivo_de_perda_da_lista_e390()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_perdendo boolean := NEW.status = 'lost'
    AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'lost');
BEGIN
  IF NOT v_perdendo THEN
    RETURN NEW;
  END IF;
  -- A RPC transition_sale_status ja cobrou o motivo (inclusive o que veio como parametro).
  IF TG_OP = 'UPDATE' AND private.e390_perda_com_motivo(NEW.id) THEN
    RETURN NEW;
  END IF;
  -- Nada a cobrar de venda sem orcamento: o motivo seria inventado.
  IF NOT EXISTS (
    SELECT 1 FROM public.quotes q WHERE q.sale_id = NEW.id AND q.deleted_at IS NULL
  ) THEN
    RETURN NEW;
  END IF;
  IF NOT private.eh_motivo_de_perda(NEW.loss_reason) THEN
    RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

-- Mesma assinatura da de 20261002020100, com p_loss_reason opcional. Recusa a venda de orcamento
-- que vai para Perdido sem um dos 7 motivos, de qualquer sessao. So acrescenta o motivo quando a
-- venda ainda nao tem um (quem ja tem motivo fica como esta).
DROP FUNCTION IF EXISTS public.transition_sale_status(uuid, text, uuid, integer);
CREATE FUNCTION public.transition_sale_status(
  p_sale_id           uuid,
  p_new_status        text,
  p_pipeline_id       uuid    DEFAULT NULL,
  p_expected_version  integer DEFAULT NULL,
  p_loss_reason       text    DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_current text;
  v_version integer;
  v_owner   uuid;
  v_closer  uuid;
  v_caller  uuid;
  v_orcamento boolean;
BEGIN
  SELECT status, version, salesperson_id, closer_id INTO v_current, v_version, v_owner, v_closer
    FROM public.sales
    WHERE id = p_sale_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada: %', p_sale_id;
  END IF;

  v_caller := public.get_current_salesperson_id();
  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_or_manager(auth.uid())
     AND (v_caller IS NULL
          OR (v_owner IS DISTINCT FROM v_caller
              AND v_closer IS DISTINCT FROM v_caller)) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_expected_version IS NOT NULL
     AND v_version IS DISTINCT FROM p_expected_version THEN
    RAISE EXCEPTION 'optimistic_lock_conflict: versão esperada %, versão atual %',
      p_expected_version, v_version;
  END IF;

  IF v_current IS DISTINCT FROM p_new_status
     AND NOT public.is_valid_status_transition('sales', v_current, p_new_status) THEN
    RAISE EXCEPTION 'Transição de status inválida em sales: % → %',
      v_current, p_new_status
      USING ERRCODE = 'check_violation';
  END IF;

  -- Venda de orcamento indo para Perdido: o motivo e obrigatorio aqui, antes de gravar qualquer
  -- coisa, e segue junto no UPDATE. O que ja estava gravado nao e trocado.
  IF p_new_status = 'lost' AND v_current IS DISTINCT FROM 'lost' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.quotes q WHERE q.sale_id = p_sale_id AND q.deleted_at IS NULL
    ) INTO v_orcamento;
    IF v_orcamento THEN
      IF p_loss_reason IS NOT NULL AND NOT private.eh_motivo_de_perda(p_loss_reason) THEN
        RAISE EXCEPTION '[MOTIVO_DE_PERDA_INVALIDO] Escolha um motivo da lista de perda.'
          USING ERRCODE = 'check_violation';
      END IF;
      PERFORM set_config('app.e390_perda_sale', p_sale_id::text, true);
      UPDATE public.sales
        SET status      = p_new_status,
            pipeline_id = COALESCE(p_pipeline_id, pipeline_id),
            loss_reason = COALESCE(loss_reason, p_loss_reason),
            updated_at  = now()
        WHERE id = p_sale_id;
      RETURN;
    END IF;
  END IF;

  UPDATE public.sales
    SET status      = p_new_status,
        pipeline_id = COALESCE(p_pipeline_id, pipeline_id),
        updated_at  = now()
    WHERE id = p_sale_id;
END;
$$;

COMMENT ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer, text) IS
  'Transição de status via máquina de estados; p_expected_version aplica optimistic locking; p_loss_reason e obrigatorio (um dos 7) para venda de orcamento indo para lost.';

REVOKE ALL ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_sale_status(uuid, text, uuid, integer, text) TO authenticated, service_role;
-- Igual a de 20270355000000.
CREATE OR REPLACE FUNCTION public.sync_quote_to_sale_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pipeline_status TEXT;
  v_current_sale_status TEXT;
BEGIN
  IF NEW.sale_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT status INTO v_current_sale_status
  FROM public.sales
  WHERE id = NEW.sale_id;
  -- Estados terminais de ganho/perda nao sao rebaixados por cotacao.
  IF v_current_sale_status IN ('won', 'completed', 'closed', 'cancelled') THEN
    RETURN NEW;
  END IF;
  v_pipeline_status := CASE
    -- Reaberto no Gifts: o cartao fica na etapa em que estava, sem passar por Ativacao.
    WHEN NEW.status = 'draft' AND TG_OP = 'UPDATE' AND NEW.reaberto_em IS DISTINCT FROM OLD.reaberto_em THEN v_current_sale_status
    WHEN NEW.status = 'draft'    THEN 'lead'
    WHEN NEW.status = 'sent'     THEN 'proposal'
    WHEN NEW.status = 'approved' THEN 'closed'
    WHEN NEW.status = 'rejected' THEN 'cancelled'
    WHEN NEW.status = 'expired'  THEN 'cancelled'
    ELSE v_current_sale_status  -- status de cotacao desconhecido: nao mexe na venda
  END;
  -- So grava quando o orcamento se perde: 'rejected' traz o motivo escolhido e
  -- 'expired' vem com 'Sem resposta' (20270339000000). Um loss_reason ja gravado pelo MotivoDePerdaDialog nao
  -- e sobrescrito (quem chegou primeiro manda).
  IF v_pipeline_status IS DISTINCT FROM v_current_sale_status
     AND NOT public.is_valid_status_transition('sales', v_current_sale_status, v_pipeline_status) THEN
    RAISE WARNING 'sync_quote_to_sale_status: transicao recusada pela maquina de estados (% -> %), sale %',
      v_current_sale_status, v_pipeline_status, NEW.sale_id;
    UPDATE public.sales
    SET
      amount     = NEW.total_value,
      loss_reason = CASE
        WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
          THEN NEW.rejection_reason
        ELSE loss_reason
      END,
      updated_at = now()
    WHERE id = NEW.sale_id;
    RETURN NEW;
  END IF;
  UPDATE public.sales
  SET
    status     = v_pipeline_status,
    amount     = NEW.total_value,
    loss_reason = CASE
      WHEN NEW.status IN ('rejected', 'expired') AND loss_reason IS NULL
        THEN NEW.rejection_reason
      ELSE loss_reason
    END,
    updated_at = now()
  WHERE id = NEW.sale_id;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION private.eh_motivo_de_perda(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.e390_perda_com_motivo(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_sales_motivo_de_perda_da_lista_e390() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_quotes_motivo_de_perda_da_lista_e390() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_sales_motivo_de_perda_da_lista_e390
  BEFORE INSERT ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.tg_sales_motivo_de_perda_da_lista_e390();
CREATE TRIGGER trg_sales_motivo_de_perda_da_lista_e390_status
  BEFORE UPDATE OF status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION private.tg_sales_motivo_de_perda_da_lista_e390();

CREATE TRIGGER trg_quotes_motivo_de_perda_da_lista_e390
  BEFORE INSERT OR UPDATE OF status, rejection_reason ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION private.tg_quotes_motivo_de_perda_da_lista_e390();

-- Lote: mesmo caminho canonico, venda a venda. p_loss_reason opcional (um dos 7) e repassado a
-- transition_sale_status; vendas barradas continuam voltando em p_skipped.
DROP FUNCTION IF EXISTS public.bulk_transition_sale_status(uuid[], text);
CREATE OR REPLACE FUNCTION public.bulk_transition_sale_status(
  p_sale_ids    uuid[],
  p_new_status  text,
  p_loss_reason text DEFAULT NULL
)
RETURNS TABLE (p_updated integer, p_skipped jsonb)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_id uuid;
  v_skipped jsonb := '[]'::jsonb;
  v_updated integer := 0;
BEGIN
  IF p_sale_ids IS NULL OR cardinality(p_sale_ids) = 0 THEN
    RETURN QUERY SELECT 0, '[]'::jsonb;
    RETURN;
  END IF;
  IF p_new_status IS NULL OR btrim(p_new_status) = '' THEN
    RAISE EXCEPTION 'p_new_status obrigatorio' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  FOREACH v_id IN ARRAY p_sale_ids LOOP
    BEGIN
      PERFORM public.transition_sale_status(v_id, p_new_status, NULL, NULL, p_loss_reason);
      v_updated := v_updated + 1;
    EXCEPTION WHEN OTHERS THEN
      v_skipped := v_skipped || jsonb_build_object('sale_id', v_id, 'motivo', SQLERRM);
    END;
  END LOOP;
  RETURN QUERY SELECT v_updated, v_skipped;
END;
$$;
COMMENT ON FUNCTION public.bulk_transition_sale_status(uuid[], text, text) IS
  'Move varias vendas de etapa pelo caminho canonico (transition_sale_status), repassando p_loss_reason quando informado. Retorna quantas foram atualizadas e a lista das que ficaram de fora com o motivo.';
GRANT EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text, text) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.bulk_transition_sale_status(uuid[], text, text) FROM PUBLIC, anon;
COMMIT;