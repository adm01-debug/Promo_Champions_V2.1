CREATE OR REPLACE FUNCTION private.devolucao_encerrar_se_pronta(p_caso_id uuid, p_quem uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_de   text;
  v_para text;
BEGIN
  SELECT situacao INTO v_de FROM public.devolucao_caso WHERE id = p_caso_id FOR UPDATE;
  IF v_de IS NULL OR v_de NOT IN ('aberta', 'em_andamento')
     OR EXISTS (SELECT 1 FROM public.devolucao_frente f WHERE f.caso_id = p_caso_id
                  AND f.situacao IN ('pendente', 'em_andamento')) THEN
    RETURN;
  END IF;
  v_para := CASE WHEN EXISTS (SELECT 1 FROM public.devolucao_frente f WHERE f.caso_id = p_caso_id
                                AND f.situacao = 'concluida') THEN 'concluida' ELSE 'cancelada' END;
  UPDATE public.devolucao_caso
     SET situacao = v_para, desfecho = CASE WHEN v_para = 'concluida' THEN 'resolvida' ELSE 'cancelada' END,
         encerrado_em = now(), atualizado_em = now(), versao = versao + 1
   WHERE id = p_caso_id;
  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
  VALUES (p_caso_id, NULL, v_de, v_para, p_quem, 'Todas as providencias encerradas');
END;
$function$
