CREATE OR REPLACE FUNCTION private.tg_devolucao_recebida_do_estoque()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_ref    text;
  v_toda   boolean;
  v_para   text;
  v_caso   public.devolucao_caso%ROWTYPE;
  v_frente public.devolucao_frente%ROWTYPE;
BEGIN
  SELECT e.ids->>'champions_devolucao_id', COALESCE((e.dados->>'completa')::boolean, false)
    INTO v_ref, v_toda FROM public.evento_inbox e WHERE e.evento_id = NEW.evento_id;
  -- identificador desconhecido ou de outro pedido: o aviso fica so na linha do tempo do pedido
  SELECT * INTO v_caso FROM public.devolucao_caso WHERE id::text = lower(v_ref) AND order_id = NEW.order_id FOR UPDATE;
  IF v_caso.id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_frente FROM public.devolucao_frente WHERE caso_id = v_caso.id AND frente = 'logistica' FOR UPDATE;
  v_para := CASE WHEN v_toda THEN 'concluida' ELSE 'em_andamento' END;
  IF v_caso.situacao IN ('concluida', 'cancelada') OR v_frente.situacao IN ('concluida', 'cancelada') THEN
    INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, observacao)
    VALUES (v_caso.id, 'logistica', v_frente.situacao, v_frente.situacao, 'Estoque avisou recebimento depois do encerramento');
    RETURN NEW;
  END IF;
  UPDATE public.devolucao_frente
     SET situacao = v_para, atualizado_por = NULL, atualizado_em = now(), versao = versao + 1
   WHERE id = v_frente.id;
  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, observacao)
  VALUES (v_caso.id, 'logistica', v_frente.situacao, v_para,
          CASE WHEN v_toda THEN 'Estoque recebeu toda a mercadoria' ELSE 'Estoque recebeu parte da mercadoria' END);
  UPDATE public.devolucao_caso SET situacao = 'em_andamento', atualizado_em = now(), versao = versao + 1
   WHERE id = v_caso.id;
  PERFORM private.devolucao_encerrar_se_pronta(v_caso.id, NULL);
  RETURN NEW;
END;
$function$
