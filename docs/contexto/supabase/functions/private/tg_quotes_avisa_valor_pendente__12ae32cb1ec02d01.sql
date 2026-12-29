CREATE OR REPLACE FUNCTION private.tg_quotes_avisa_valor_pendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_nome  text := COALESCE(NEW.quote_number, NEW.title);
  v_vend  uuid := (SELECT s.auth_user_id FROM public.salespeople s WHERE s.id = NEW.created_by AND s.is_active);
  v_itens text;
BEGIN
  IF NEW.aprovacao_em_espera IS NOT DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.aprovacao_em_espera END) THEN
    -- Feito aqui e nada mais falta (a gestao marcou a cortesia): a aprovacao se completa. No do Gifts, quem completa e a porta dele.
    IF NEW.aprovacao_em_espera IS NOT NULL AND NEW.external_quote_id IS NULL AND NEW.status = 'sent' AND private.orcamento_itens_a_confirmar(NEW) = '[]'::jsonb THEN
      UPDATE public.quotes SET status = NEW.aprovacao_em_espera->>'status', approved_at = now(), approved_by = NULLIF(NEW.aprovacao_em_espera->>'por', '')::uuid WHERE id = NEW.id;
    END IF;
    RETURN NULL;
  END IF;
  IF NEW.aprovacao_em_espera IS NULL THEN
    IF NEW.status = 'sent' AND v_vend IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      VALUES (v_vend, 'orcamento_valor_mudou', 'sales', 'high', 'O orcamento mudou: o cliente precisa aprovar de novo',
              NEW.client_name || ', orcamento ' || v_nome || '. A aprovacao anterior era de outro valor ou de outros itens.', '/orcamentos', jsonb_build_object('quote_id', NEW.id));
    END IF;
    RETURN NULL;
  END IF;

  SELECT string_agg(DISTINCT i->>'item', ', ') INTO v_itens FROM jsonb_array_elements(NEW.aprovacao_em_espera->'itens') i;
  WITH compras AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'compras' AND a.ativo
  ), falta AS (
    SELECT bool_or(i->>'motivo' = 'custo_subiu') AS vendedor, bool_or(i->>'motivo' <> 'custo_subiu') AS compras FROM jsonb_array_elements(NEW.aprovacao_em_espera->'itens') i
  )
  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT u.user_id, 'orcamento_aguarda_valor', 'approval', 'high', u.titulo, NEW.client_name || ', orcamento ' || v_nome || ': ' || left(v_itens, 300), '/orcamentos',
         jsonb_build_object('quote_id', NEW.id)
    FROM (SELECT v_vend AS user_id, CASE WHEN f.vendedor THEN 'O cliente aprovou, mas o custo subiu: reveja o preco' ELSE 'O cliente aprovou: o pedido espera Compras confirmar o valor' END AS titulo FROM falta f
          UNION ALL SELECT c.user_id, 'Confirme o valor: o cliente ja aprovou' FROM compras c, falta f WHERE f.compras AND c.user_id IS DISTINCT FROM v_vend
          UNION ALL SELECT r.user_id, 'O cliente aprovou, e falta quem confirme o valor' FROM public.user_roles r, falta f
                     WHERE r.role::text = 'admin' AND f.compras AND NOT EXISTS (SELECT 1 FROM compras) AND r.user_id IS DISTINCT FROM v_vend) u
   WHERE u.user_id IS NOT NULL AND NOT NEW.eh_teste;
  RETURN NULL;
END;
$function$
