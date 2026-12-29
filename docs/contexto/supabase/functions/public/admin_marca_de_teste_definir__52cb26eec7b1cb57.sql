CREATE OR REPLACE FUNCTION public.admin_marca_de_teste_definir(p_client_id uuid, p_de_teste boolean, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid      uuid := auth.uid();
  v_motivo   text := regexp_replace(COALESCE(p_motivo, ''), '^[\s\u00a0\u200b\ufeff]+|[\s\u00a0\u200b\ufeff]+$', '', 'g');
  v_atual    boolean;
  v_tirada   timestamptz;
  v_quotes   uuid[];
  v_orders   uuid[];
  v_sales    uuid[];
  v_antes    uuid[];
  v_prontas  uuid[];
  v_efeito   jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_role(v_uid, 'admin'::public.app_role) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador muda a marca de teste.' USING ERRCODE = '42501';
  END IF;
  IF p_de_teste IS NULL THEN
    RAISE EXCEPTION '[MARCA_INVALIDA] Diga se o cliente é de teste ou de verdade.' USING ERRCODE = '22023';
  END IF;
  IF length(v_motivo) NOT BETWEEN 10 AND 500 THEN
    RAISE EXCEPTION '[MOTIVO_INVALIDO] Escreva o motivo, de 10 a 500 letras.' USING ERRCODE = '22023';
  END IF;

  -- Trava o cliente: dois cliques seguidos viram uma mudanca so.
  SELECT c.eh_teste INTO v_atual FROM public.clients c WHERE c.id = p_client_id AND c.deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[CLIENTE_NAO_ENCONTRADO] Cliente não encontrado.' USING ERRCODE = 'PT404';
  END IF;
  IF v_atual = p_de_teste THEN
    RAISE EXCEPTION '%', CASE WHEN p_de_teste THEN '[SEM_MUDANCA] Este cliente já está marcado como teste.'
                              ELSE '[SEM_MUDANCA] Este cliente já está sem a marca de teste.' END USING ERRCODE = '22023';
  END IF;

  -- O que e dele: pelo cadastro ou, sem cliente no registro, pelo orcamento.
  SELECT COALESCE(array_agg(q.id), '{}') INTO v_quotes
    FROM public.quotes q WHERE q.client_id = p_client_id AND q.eh_teste <> p_de_teste;
  SELECT COALESCE(array_agg(o.id), '{}') INTO v_orders
    FROM public.orders o
   WHERE o.eh_teste <> p_de_teste
     AND (o.client_id = p_client_id
          OR (o.client_id IS NULL AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = o.quote_id AND q.client_id = p_client_id)));
  SELECT COALESCE(array_agg(s.id), '{}') INTO v_sales
    FROM public.sales s
   WHERE s.eh_teste <> p_de_teste
     AND (s.client_id = p_client_id
          OR (s.client_id IS NULL AND EXISTS (SELECT 1 FROM public.quotes q WHERE q.sale_id = s.id AND q.client_id = p_client_id)));

  IF p_de_teste THEN
    SELECT max(h.feito_em) INTO v_tirada
      FROM private.marca_de_teste_historico h WHERE h.client_id = p_client_id AND NOT h.de_teste;
    IF v_tirada IS NULL THEN
      RAISE EXCEPTION '[NAO_FOI_TIRADA] Só volta a ser de teste o cliente que teve a marca tirada aqui.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.commissions c
                WHERE c.sale_id = ANY (v_sales) AND NOT c.eh_teste
                  AND (c.approved_at > v_tirada OR c.paid_at > v_tirada OR c.firme_em > v_tirada
                       OR (c.status IN ('approved', 'paid') AND c.updated_at > v_tirada))) THEN
      RAISE EXCEPTION '[COMISSAO_FECHADA] Já há comissão deste cliente aprovada ou paga. Resolva a comissão antes de devolver a marca.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.credit_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.sales_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.supply_outbox x WHERE x.order_id = ANY (v_orders) AND x.created_at > v_tirada)
       OR EXISTS (SELECT 1 FROM public.outbox x WHERE x.ids->>'champions_pedido_id' = ANY (v_orders::text[]) AND x.ocorrido_em > v_tirada) THEN
      RAISE EXCEPTION '[PEDIDO_ENVIADO] Outro setor já foi avisado de um pedido deste cliente. A marca não pode mais voltar.' USING ERRCODE = '22023';
    END IF;
  END IF;

  SELECT COALESCE(array_agg(c.id), '{}'), COALESCE(array_agg(c.id) FILTER (WHERE c.eh_teste = p_de_teste), '{}')
    INTO v_antes, v_prontas
    FROM public.commissions c WHERE c.sale_id = ANY (v_sales);

  -- A ordem importa: o pedido olha o orcamento, e a comissao acompanha a venda.
  INSERT INTO private.marca_de_teste_correcao DEFAULT VALUES;
  UPDATE public.clients SET eh_teste = p_de_teste WHERE id = p_client_id;
  UPDATE public.quotes SET eh_teste = p_de_teste WHERE id = ANY (v_quotes);
  UPDATE public.orders SET eh_teste = p_de_teste WHERE id = ANY (v_orders);
  UPDATE public.sales  SET eh_teste = p_de_teste WHERE id = ANY (v_sales);
  DELETE FROM private.marca_de_teste_correcao WHERE transacao = pg_current_xact_id();

  SELECT jsonb_build_object(
    'orcamentos', (SELECT count(*) FROM public.quotes q WHERE q.id = ANY (v_quotes) AND q.eh_teste = p_de_teste),
    'pedidos', (SELECT count(*) FROM public.orders o WHERE o.id = ANY (v_orders) AND o.eh_teste = p_de_teste),
    'vendas', (SELECT count(*) FROM public.sales s WHERE s.id = ANY (v_sales) AND s.eh_teste = p_de_teste),
    'comissoes', count(*) FILTER (WHERE c.id = ANY (v_antes)),
    'comissoes_novas', count(*) FILTER (WHERE c.id <> ALL (v_antes)),
    'valor_comissoes', COALESCE(sum(c.commission_amount), 0),  -- so as pendentes: sao as que mudam de fila
    'continuam_de_teste', CASE WHEN p_de_teste THEN 0 ELSE
        (SELECT count(*) FROM public.quotes q WHERE q.id = ANY (v_quotes) AND q.eh_teste)
      + (SELECT count(*) FROM public.orders o WHERE o.id = ANY (v_orders) AND o.eh_teste)
      + (SELECT count(*) FROM public.sales s WHERE s.id = ANY (v_sales) AND s.eh_teste) END,
    'pedidos_sem_envio', CASE WHEN p_de_teste THEN 0 ELSE private.pedidos_sem_envio(v_orders) END)
    INTO v_efeito
    FROM public.commissions c
   WHERE c.sale_id = ANY (v_sales) AND c.eh_teste = p_de_teste AND c.status = 'pending' AND c.id <> ALL (v_prontas);

  INSERT INTO private.marca_de_teste_historico (client_id, de_teste, motivo, feito_por, efeito)
  VALUES (p_client_id, p_de_teste, v_motivo, v_uid, v_efeito);
  RETURN v_efeito;
END;
$function$
