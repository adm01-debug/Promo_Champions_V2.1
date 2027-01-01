CREATE OR REPLACE FUNCTION public.sinal_confirmar_por_evento(p_pedido_id uuid, p_valor numeric, p_confirmado_em timestamp with time zone, p_origem text, p_evento_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
declare
  v_o       public.orders%rowtype;
  v_quando  timestamptz;
  v_antes   timestamptz;
begin
  if p_pedido_id is null then
    raise exception '[SINAL_SEM_PEDIDO] O evento de sinal chegou sem o identificador do pedido.'
      using errcode = '22023';
  end if;

  select * into v_o from public.orders where id = p_pedido_id for update;

  if not found then
    raise exception '[SINAL_PEDIDO_INEXISTENTE] O pedido % do evento de sinal nao existe.', p_pedido_id
      using errcode = 'P0002';
  end if;

  v_quando := coalesce(p_confirmado_em, now());
  v_antes  := v_o.sinal_pago_em;

  -- Ja confirmado: nao reescreve a data, so responde que ja estava.
  if v_antes is not null then
    return jsonb_build_object(
      'pedido', p_pedido_id,
      'sinal_pago_em', v_antes,
      'valor', v_o.sinal_valor,
      'repetido', true);
  end if;

  update public.orders
     set sinal_pago_em = v_quando,
         sinal_valor   = coalesce(p_valor, sinal_valor)
   where id = p_pedido_id;

  -- Trilha: a linha do tempo do pedido (pedido_fato), no mesmo formato dos
  -- outros fatos do Financeiro. A chave e o evento: repetir o mesmo evento nao
  -- cria fato novo (pedido_fato_uma_vez).
  insert into public.pedido_fato (evento_id, order_id, tipo, etapa, titulo, detalhe, referencia, ocorrido_em)
  values (coalesce(p_evento_id, gen_random_uuid()), p_pedido_id, 'sinal.pago', null,
          'Sinal confirmado pelo Financeiro',
          left(format('Confirmado em %s, origem %s%s.',
                      to_char(v_quando at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
                      coalesce(nullif(btrim(p_origem), ''), 'desconhecida'),
                      case when p_valor is not null
                           then format(', valor %s', to_char(p_valor, 'FM9999999990.00'))
                           else '' end), 300),
          'sinal:' || p_pedido_id::text, v_quando);

  return jsonb_build_object(
    'pedido', p_pedido_id,
    'sinal_pago_em', v_quando,
    'valor', coalesce(p_valor, v_o.sinal_valor),
    'repetido', false);
end
$function$
