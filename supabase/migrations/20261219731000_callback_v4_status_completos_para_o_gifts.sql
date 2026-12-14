-- Retorno de status do orçamento para o Promo Gifts: fila passa a cobrir
-- "pedido criado" e leva os dados que o contrato do Gifts pede.
--
-- CONTEXTO (regra de negócio)
-- A aprovação do orçamento acontece só no Champions (RN-24). O Gifts guarda
-- uma cópia para o vendedor e precisa refletir aprovado / recusado /
-- expirado / pedido criado. O caminho é: trigger trg_enqueue_v4_callback
-- (AFTER UPDATE OF status ON quotes) -> esta função grava uma linha em
-- v4_callback_dead_letters -> cron notify-v4-quote-status-every-5min -> edge
-- notify-v4-quote-status -> POST em receive-crm-callback do Gifts.
--
-- PROBLEMA (lido no banco oficial em 13/12/2026, só leitura)
--   1. A versão vigente (20260706160230, md5 de pg_get_functiondef
--      c7f182b7f93853793a1ed51bb5496c0f) só enfileira approved, rejected,
--      expired e sent. 'converted' (fn_convert_quote_to_sale = pedido criado)
--      nunca entra na fila, nem 'accepted'/'won' (aprovado por outro caminho).
--   2. O payload não leva rejection_reason nem o pedido (orders.id /
--      orders.order_number), que o Gifts aplica em fn_apply_crm_callback.
--   3. O formato do payload ({new_status, total, updated_at, ...}) não é o
--      contrato do Gifts (CallbackSchema exige event_type e occurred_at).
--      Isso é resolvido na edge (supabase/functions/notify-v4-quote-status/
--      contrato-gifts.ts), que monta o corpo a partir deste payload; aqui o
--      payload só ganha os campos que faltavam. Prova do 400 em produção:
--      v4_callback_dead_letters id 92462e86-ef41-46f3-9472-f0290d4ce320,
--      last_error "[400] invalid_payload ... event_type Required,
--      occurred_at Required" (06/07/2026).
--
-- O QUE MUDA
--   * Status enfileirados: + accepted, won, converted.
--   * Payload: + occurred_at (= NEW.updated_at, fixo na linha da fila, então
--     o reenvio usa a mesma chave de idempotência do Gifts), + rejection_reason,
--     + order_id / order_number (só em 'converted', pedido mais antigo do
--     orçamento, mesmo critério de fn_convert_quote_to_sale). Campos antigos
--     ficam (o painel /admin/v4-callbacks e linhas já gravadas continuam
--     legíveis).
--   * Trigger, tabela, grants e SECURITY DEFINER não mudam (o vendedor que
--     muda o status não tem INSERT em v4_callback_dead_letters; a função só é
--     chamada pelo trigger; search_path fixo em public).
--
-- SEGURANÇA DA MIGRATION
--   Só CREATE OR REPLACE FUNCTION, sem DDL de tabela e sem tocar em dados.
--   Nenhuma linha é enfileirada por esta migration. Hoje só 1 orçamento tem
--   external_quote_id (teste e2e de 06/07/2026), então nada é disparado
--   retroativamente.
--
-- ROLLBACK: reaplicar o CREATE OR REPLACE FUNCTION public.enqueue_v4_callback
-- de supabase/migrations/20260706160230_61fb1e1d-c3ac-4f87-b91e-576d3d914869.sql.

CREATE OR REPLACE FUNCTION public.enqueue_v4_callback()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_order_id     uuid;
  v_order_number text;
BEGIN
  IF NEW.external_quote_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  IF NEW.status NOT IN ('approved', 'accepted', 'won', 'rejected', 'expired', 'sent', 'converted') THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'converted' THEN
    SELECT o.id, o.order_number
      INTO v_order_id, v_order_number
      FROM public.orders o
     WHERE o.quote_id = NEW.id
     ORDER BY o.created_at ASC
     LIMIT 1;
  END IF;

  INSERT INTO public.v4_callback_dead_letters (
    external_quote_id, quote_id, event_type, payload, next_retry_at
  )
  VALUES (
    NEW.external_quote_id,
    NEW.id,
    'quote_status_changed',
    jsonb_strip_nulls(jsonb_build_object(
      'external_quote_id', NEW.external_quote_id,
      'quote_id', NEW.id,
      'new_status', NEW.status,
      'quote_number', NEW.quote_number,
      'total', NEW.total_value,
      'updated_at', NEW.updated_at,
      'occurred_at', COALESCE(NEW.updated_at, now()),
      'rejection_reason', CASE WHEN NEW.status = 'rejected' THEN NEW.rejection_reason END,
      'order_id', v_order_id,
      'order_number', v_order_number
    )),
    now()
  );

  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.enqueue_v4_callback() IS
  'Enfileira em v4_callback_dead_letters a mudança de status de orçamento vindo do Gifts (external_quote_id) para o retorno ao Gifts. Corpo do contrato montado na edge notify-v4-quote-status (contrato-gifts.ts).';
