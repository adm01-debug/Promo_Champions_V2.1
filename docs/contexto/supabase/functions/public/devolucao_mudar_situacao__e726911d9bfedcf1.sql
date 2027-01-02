CREATE OR REPLACE FUNCTION public.devolucao_mudar_situacao(p_caso_id uuid, p_frente text, p_para text, p_versao integer, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid   uuid := auth.uid();
  v_vend  uuid := public.get_current_salesperson_id();
  v_caso  public.devolucao_caso%ROWTYPE;
  v_frente public.devolucao_frente%ROWTYPE;
  v_de    text;
  v_obs   text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
  v_novas text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_frente IS NULL OR p_frente NOT IN ('logistica', 'nota', 'reposicao') THEN
    RAISE EXCEPTION '[FRENTE_INVALIDA] Frente desconhecida.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_caso FROM public.devolucao_caso WHERE id = p_caso_id FOR UPDATE;
  IF v_caso.id IS NULL
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_vend IS NOT NULL AND v_caso.salesperson_id = v_vend)) THEN
    RAISE EXCEPTION '[CASO_NAO_ENCONTRADO] Caso nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_frente FROM public.devolucao_frente WHERE caso_id = p_caso_id AND frente = p_frente FOR UPDATE;
  IF v_frente.id IS NULL THEN
    RAISE EXCEPTION '[FRENTE_NAO_ENCONTRADA] Esta frente nao existe neste caso.' USING ERRCODE = 'P0002';
  END IF;
  IF p_versao IS NULL OR p_versao <> v_frente.versao THEN
    RAISE EXCEPTION '[DESATUALIZADO] Esta frente mudou desde que voce a carregou. Recarregue a pagina antes de tentar de novo.'
      USING ERRCODE = 'serialization_failure';
  END IF;
  IF v_caso.situacao IN ('concluida', 'cancelada') THEN
    RAISE EXCEPTION '[CASO_ENCERRADO] Este caso ja foi encerrado.' USING ERRCODE = 'check_violation';
  END IF;
  v_novas := private.devolucao_situacoes_validas(p_frente, v_frente.situacao);
  IF NOT COALESCE(p_para = ANY (v_novas), false) THEN
    RAISE EXCEPTION '[PASSAGEM_INVALIDA] Da situacao % nao se pode ir para %.', v_frente.situacao, COALESCE(p_para, 'nulo')
      USING ERRCODE = 'check_violation';
  END IF;
  v_de := v_frente.situacao;
  UPDATE public.devolucao_frente
     SET situacao = p_para, observacao = COALESCE(v_obs, observacao), atualizado_por = v_uid, atualizado_em = now(), versao = versao + 1
   WHERE id = v_frente.id
   RETURNING * INTO v_frente;
  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
  VALUES (p_caso_id, p_frente, v_de, p_para, v_uid, v_obs);
  UPDATE public.devolucao_caso
     SET situacao = CASE WHEN p_para = 'em_andamento' THEN 'em_andamento' ELSE situacao END,
         atualizado_em = now(), versao = versao + 1
   WHERE id = p_caso_id;
  PERFORM private.devolucao_encerrar_se_pronta(p_caso_id, v_uid);
  RETURN jsonb_build_object('caso_id', p_caso_id, 'frente', p_frente, 'situacao', p_para,
    'situacao_caso', (SELECT situacao FROM public.devolucao_caso WHERE id = p_caso_id),
    'desfecho', (SELECT desfecho FROM public.devolucao_caso WHERE id = p_caso_id),
    'versao', v_frente.versao);
END;
$function$
