CREATE OR REPLACE FUNCTION private.avisos_antigos_como_historico()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_refeitos integer;
  v_guardados integer;
BEGIN
  INSERT INTO public.outbox (tipo, versao, origem, ocorrido_em, ids, dados, chave_unica)
  SELECT f.tipo, COALESCE(f.versao, 1), f.origem, f.criado_em, jsonb_build_object('champions_pedido_id', p[1]),
         jsonb_build_object('etapa', p[2], 'atualizado_em', to_char(to_timestamp(p[3]::bigint) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'prazo_situacao', 'normal'),
         f.chave_negocio
    FROM public.evento_publicacao_falha f, regexp_match(f.chave_negocio, '^pedido_status:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}):([a-z_]+):([0-9]+)$') p
   WHERE f.tipo = 'champions.pedido.status' AND f.motivo = 'sem_destino' AND f.republicado_em IS NULL AND f.dados IS NULL AND p IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id::text = p[1] AND o.prazo_prometido IS NOT NULL)
   ORDER BY f.id
  ON CONFLICT (tipo, chave_unica) WHERE chave_unica IS NOT NULL DO NOTHING;
  GET DIAGNOSTICS v_refeitos = ROW_COUNT;

  UPDATE public.evento_publicacao_falha f
     SET motivo = 'historico: ' || f.motivo, evento_id = COALESCE(f.evento_id, (SELECT o.evento_id FROM public.outbox o WHERE o.tipo = f.tipo AND o.chave_unica = f.chave_negocio))
   WHERE f.tipo IN ('champions.pedido.status', 'pedido.formalizado') AND f.motivo IN ('sem_destino', 'sem_empresa_do_singu') AND f.republicado_em IS NULL AND f.dados IS NULL
     AND split_part(f.chave_negocio, ':', 1) IN ('pedido_status', 'pedido') AND private.aviso_fica_guardado(jsonb_build_object('champions_pedido_id', split_part(f.chave_negocio, ':', 2)));
  GET DIAGNOSTICS v_guardados = ROW_COUNT;
  RETURN jsonb_build_object('refeitos', v_refeitos, 'guardados', v_guardados);
END;
$function$
