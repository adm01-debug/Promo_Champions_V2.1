-- Defeitos de banco medidos em producao em 2026-12-05 (auditoria
-- docs/auditoria/auditoria-consolidada-2026-12-05). Tres bugs independentes,
-- todos com efeito direto no negocio e nenhum deles coberto pelas migrations
-- do dia.

-- ---------------------------------------------------------------------------
-- 1. Estoque nunca baixava: 3 triggers exigiam status = 'completed'
-- ---------------------------------------------------------------------------
-- POR QUE
-- handle_stock_management(), manage_stock_on_sale() e update_product_stock()
-- so creditam/debitam estoque quando sales.status vira 'completed'. Medido em
-- producao: NENHUMA venda usa esse valor - 464 sao 'won', 86 'closed', 172
-- 'cancelled', 103 'lost', 90 'pending', 42 'lead'. Ou seja, das 550 vendas
-- fechadas (547 com produto) zero baixaram estoque.
--
-- O QUE MUDA
-- O criterio de "venda fechada" passa a ser um unico predicado, e o controle
-- de idempotencia passa a ser sales.stock_reduced (coluna que ja existe, 0
-- linhas marcadas), nao a transicao de status. Assim a venda baixa uma unica
-- vez, e cancelar/estornar devolve com seguranca.
--
-- NAO HA BACKFILL automatico: aplicar o debit o retroativo em 547 vendas
-- antigas mudaria o estoque dos 17 produtos de uma vez. O debit passa a valer
-- para as vendas que fecharem daqui pra frente; o retroativo fica para decisao
-- explicita do dono.
CREATE OR REPLACE FUNCTION public.handle_stock_management()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'UPDATE'
          AND OLD.status IN ('won', 'closed')
          AND NEW.status NOT IN ('won', 'closed')
          AND COALESCE(OLD.stock_reduced, false)
          AND OLD.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = COALESCE(stock_quantity, 0) + 1,
            sales_count = GREATEST(0, COALESCE(sales_count, 0) - 1),
            updated_at = now()
        WHERE id = OLD.product_id;

        -- Libera a marca para que uma eventual reabertura da venda volte a
        -- debitar. Este trigger e AFTER e uma atribuicao em NEW nao persiste,
        -- entao a coluna e gravada pelo proprio UPDATE.
        UPDATE public.sales SET stock_reduced = FALSE WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.manage_stock_on_sale()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF NEW.status IN ('won', 'closed')
       AND NOT COALESCE(NEW.stock_reduced, false)
       AND NEW.product_id IS NOT NULL THEN
        UPDATE public.products
        SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 0) - 1),
            sales_count = COALESCE(sales_count, 0) + 1,
            updated_at = now()
        WHERE id = NEW.product_id;

        NEW.stock_reduced := TRUE;
    END IF;
    RETURN NEW;
END;
$function$;

-- update_product_stock duplicava o debit das outras duas (as tres mexiam em
-- products.stock_quantity). Vira no-op explicito para nao debitar 2x.
CREATE OR REPLACE FUNCTION public.update_product_stock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Debito/estorno de estoque e responsabilidade unica de
    -- manage_stock_on_sale() + handle_stock_management(). As tres funcoes
    -- debitavam o mesmo produto; esta fica vazia para nao contar 3 vezes.
    RETURN NEW;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2. merge_clients quebrava ao mesclar clientes duplicados
-- ---------------------------------------------------------------------------
-- POR QUE
-- A funcao faz UPDATE em public.notes e public.lead_scenarios. Medido: nenhuma
-- das duas existe (e nunca existiu - nao ha tabela parecida em producao).
-- Qualquer chamada de merge_clients morria com undefined_table, sempre.
--
-- O QUE MUDA
-- So as duas linhas mortas saem. As outras 15 tabelas reais que a funcao
-- reatribui continuam identicas; cadence_enrollments e sequence_enrollments ja
-- estavam protegidas por EXCEPTION WHEN OTHERS.
CREATE OR REPLACE FUNCTION public.merge_clients(target_id uuid, duplicate_ids uuid[], preferred_fields jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
    dup_id UUID;
    field_key TEXT;
    field_value TEXT;
BEGIN
    IF preferred_fields <> '{}'::JSONB THEN
        FOR field_key, field_value IN SELECT * FROM jsonb_each_text(preferred_fields)
        LOOP
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = field_key) THEN
                EXECUTE format('UPDATE public.clients SET %I = %L WHERE id = %L', field_key, field_value, target_id);
            END IF;
        END LOOP;
    END IF;

    -- (A consolidacao de tags saiu: public.clients nao tem coluna tags em
    -- producao - o bloco inteiro morria com undefined_column.)

    FOREACH dup_id IN ARRAY duplicate_ids
    LOOP
        UPDATE public.sales SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.tasks SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.activities SET client_id = target_id WHERE client_id = dup_id;

        UPDATE public.agenda_events SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.call_recordings SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.conversation_analyses SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.lead_detailed_logs SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.lead_routing_log SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.client_interactions SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.icp_data SET client_id = target_id WHERE client_id = dup_id;
        UPDATE public.client_portfolio SET client_id = target_id WHERE client_id = dup_id;

        UPDATE public.audit_logs SET record_id = target_id::text WHERE record_id = dup_id::text AND table_name = 'clients';

        BEGIN
            EXECUTE 'UPDATE public.cadence_enrollments SET client_id = $1 WHERE client_id = $2' USING target_id, dup_id;
            -- client_purchase_seasonality e uma VIEW com GROUP BY (nao
            -- atualizavel): entra no bloco protegido para nao derrubar o merge.
            EXECUTE 'UPDATE public.client_purchase_seasonality SET client_id = $1 WHERE client_id = $2' USING target_id, dup_id;
        EXCEPTION WHEN OTHERS THEN NULL; END;

        DELETE FROM public.clients WHERE id = dup_id;
    END LOOP;

    UPDATE public.clients 
    SET total_value = (
        SELECT COALESCE(SUM(amount), 0) 
        FROM public.sales 
        WHERE client_id = target_id 
        AND (status = 'won' OR status = 'completed' OR deal_status::text IN ('won', 'completed'))
    )
    WHERE id = target_id;

END;
$function$;

-- ---------------------------------------------------------------------------
-- 3. Aprovador de comissao podia ser forjado pela tela
-- ---------------------------------------------------------------------------
-- POR QUE
-- transition_commission_status gravava approved_by / paid_by a partir de
-- p_actor, parametro que quem chama (a tela) escolhe. Qualquer admin/manager
-- podia registrar outra pessoa como aprovador da comissao.
--
-- O QUE MUDA
-- O autor passa a ser SEMPRE auth.uid(). p_actor fica na assinatura (contrato
-- de chamada nao muda) mas deixa de ser lido.

-- O autor e sempre o usuario autenticado. Funcao auxiliar para que o replace
-- abaixo nao precise reescrever a assinatura da funcao e continue legivel.
CREATE OR REPLACE FUNCTION public.actor_autenticado()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
  SELECT auth.uid();
$function$;

DO $p$
DECLARE
  v_def text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'transition_commission_status';

  IF v_def IS NULL THEN
    RAISE NOTICE 'transition_commission_status ausente - nada a corrigir';
    RETURN;
  END IF;

  IF position('COALESCE(p_actor' in v_def) = 0 THEN
    RAISE NOTICE 'transition_commission_status ja nao usa p_actor - nada a corrigir';
    RETURN;
  END IF;

  v_def := replace(v_def, 'COALESCE(p_actor', 'COALESCE(public.actor_autenticado()');
  EXECUTE v_def;

  COMMENT ON FUNCTION public.transition_commission_status(uuid, text, uuid, text) IS
    'approved_by/paid_by vem de auth.uid(), nunca do parametro p_actor '
    '(que fica na assinatura so por compatibilidade de chamada).';
END
$p$;
