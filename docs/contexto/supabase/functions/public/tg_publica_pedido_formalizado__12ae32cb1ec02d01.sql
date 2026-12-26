CREATE OR REPLACE FUNCTION public.tg_publica_pedido_formalizado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_formalizado constant text[] := ARRAY['confirmed', 'preparing', 'shipped', 'delivered'];
  v_orc    jsonb;
  v_fonte  text;
  v_meio   text;
  v_motivo text;
  v_dados  jsonb;
  v_chave  text := 'pedido:' || NEW.id::text || ':formalizado';
BEGIN
  -- só a ENTRADA no estado formalizado publica; andar de confirmed para shipped não repete
  IF NEW.status IS NULL OR NOT (NEW.status = ANY (c_formalizado)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = ANY (c_formalizado) THEN
    RETURN NEW;
  END IF;

  IF NEW.quote_id IS NOT NULL THEN
    SELECT to_jsonb(q) INTO v_orc FROM public.quotes q WHERE q.id = NEW.quote_id;
    SELECT e.source INTO v_fonte
      FROM public.quote_client_approval_evidence e
     WHERE e.id = nullif(v_orc->>'approval_evidence_id', '')::uuid;
  END IF;
  -- regra do dono (14/12/2026, DD-20): venda fechada é sempre por e-mail
  v_meio := CASE v_fonte WHEN 'manual_upload' THEN 'email_anexado' WHEN 'fuxico' THEN 'email_resposta' END;

  v_motivo := CASE
    WHEN NEW.singu_empresa_id IS NULL THEN 'sem_empresa_do_singu'
    WHEN NEW.singu_contato_id IS NULL THEN 'sem_contato_do_singu'
    WHEN v_meio IS NULL THEN 'sem_prova_do_aceite'
  END;
  IF v_motivo IS NOT NULL THEN
    INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo)
    VALUES ('pedido.formalizado', v_chave, 'promo_champions', v_motivo);
    RETURN NEW;
  END IF;

  v_dados := jsonb_build_object(
    'numero', NEW.order_number,
    'formalizado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'meio', v_meio,
    'valor_total', NEW.total
  );
  -- o contrato fecha `ids`; o orçamento de origem (id no Promo Gifts) viaja em `dados`
  IF nullif(v_orc->>'external_quote_id', '') IS NOT NULL THEN
    v_dados := v_dados || jsonb_build_object('gifts_orcamento_id', v_orc->>'external_quote_id');
  END IF;

  PERFORM private.champions_fato_publicar(
    'pedido.formalizado',
    'promo_champions',
    v_dados,
    jsonb_build_object(
      'champions_pedido_id', NEW.id::text,
      'singu_empresa_id', NEW.singu_empresa_id,
      'singu_contato_id', NEW.singu_contato_id),
    v_chave,
    1
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- o barramento nunca derruba a venda (mesma decisão de tg_sales_outbox_from_order)
  RAISE WARNING 'barramento: pedido.formalizado falhou para o pedido %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$function$
