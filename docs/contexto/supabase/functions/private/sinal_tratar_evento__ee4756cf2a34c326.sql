CREATE OR REPLACE FUNCTION private.sinal_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
declare
  e         public.evento_inbox%rowtype;
  v_pedido  text;
  v_valor   numeric;
  v_quando  timestamptz;
  v_ret     jsonb;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  if coalesce(e.origem, '') !~* private.pedido_retorno_origem('titulo.pago') then
    raise exception 'origem_nao_e_dono: % nao publica %', coalesce(e.origem, 'vazio'), e.tipo;
  end if;

  v_pedido := coalesce(
    nullif(btrim(coalesce(e.ids->>'pedido', '')), ''),
    nullif(btrim(coalesce(e.ids->>'champions_pedido_id', '')), ''));

  if v_pedido is null or v_pedido !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception '[SINAL_SEM_PEDIDO] O evento % chegou sem o identificador do pedido.', e.tipo
      using errcode = '22023';
  end if;

  v_valor  := nullif(btrim(coalesce(e.dados->>'valor', '')), '')::numeric;
  v_quando := coalesce(nullif(btrim(coalesce(e.dados->>'confirmado_em', '')), '')::timestamptz,
                       nullif(btrim(coalesce(e.dados->>'pago_em', '')), '')::timestamptz,
                       e.ocorrido_em);

  v_ret := public.sinal_confirmar_por_evento(v_pedido::uuid, v_valor, v_quando, e.origem, p_evento_id);

  return v_ret || jsonb_build_object('tratador', 'champions', 'tipo', e.tipo);
end
$function$
