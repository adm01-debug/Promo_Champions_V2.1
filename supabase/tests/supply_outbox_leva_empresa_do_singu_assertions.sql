-- Prova que o pedido.criado do supply_outbox leva os ids do Singu quando o
-- pedido tem o vinculo, e nao quebra quando nao tem. Roda em transacao e
-- desfaz tudo (rollback): nenhuma linha real e tocada.
begin;

do $t$
declare
  v_sem_vinculo uuid := gen_random_uuid();
  v_com_vinculo uuid := gen_random_uuid();
  v_item_a uuid := gen_random_uuid();
  v_item_b uuid := gen_random_uuid();
  v_item_c uuid := gen_random_uuid();
  v_payload jsonb;
begin
  insert into public.orders (id, order_number, status, metadata)
  values (v_sem_vinculo, 'ORD-TESTE-SINGU-A', 'confirmed', '{"client_name":"Sem vinculo"}'::jsonb),
         (v_com_vinculo, 'ORD-TESTE-SINGU-B', 'confirmed', '{"client_name":"Com vinculo"}'::jsonb);

  update public.orders set singu_empresa_id = 'emp-abc-123',
                           singu_contato_id = 'ctt-xyz-789'
   where id = v_com_vinculo;

  insert into public.order_items (id, order_id, product_name, quantity, unit_price)
  values (v_item_a, v_sem_vinculo, 'Produto Teste A', 1, 10),
         (v_item_b, v_com_vinculo, 'Produto Teste B', 1, 10);

  insert into public.supply_outbox (order_id, order_item_id, event, payload)
  values (v_sem_vinculo, v_item_a, 'pedido.criado', jsonb_build_object('os_id', v_item_a)),
         (v_com_vinculo, v_item_b, 'pedido.criado', jsonb_build_object('os_id', v_item_b));

  -- 1) pedido com vinculo: as duas chaves entram no payload
  select payload into v_payload from public.supply_outbox where order_item_id = v_item_b;
  if v_payload ->> 'singu_empresa_id' is distinct from 'emp-abc-123' then
    raise exception 'pedido com vinculo deveria levar singu_empresa_id, veio %', v_payload ->> 'singu_empresa_id';
  end if;
  if v_payload ->> 'singu_contato_id' is distinct from 'ctt-xyz-789' then
    raise exception 'pedido com vinculo deveria levar singu_contato_id, veio %', v_payload ->> 'singu_contato_id';
  end if;
  if v_payload ->> 'os_id' is distinct from v_item_b::text then
    raise exception 'o trigger nao pode apagar as chaves que ja existiam (os_id)';
  end if;

  -- 2) pedido sem vinculo: payload intacto, sem chave vazia
  select payload into v_payload from public.supply_outbox where order_item_id = v_item_a;
  if v_payload ? 'singu_empresa_id' then
    raise exception 'pedido sem vinculo nao deveria ganhar singu_empresa_id (veio %)', v_payload ->> 'singu_empresa_id';
  end if;
  if v_payload ->> 'os_id' is distinct from v_item_a::text then
    raise exception 'pedido sem vinculo perdeu o payload original';
  end if;

  -- 3) chave ja preenchida no payload nao e sobrescrita
  update public.orders set singu_empresa_id = 'outra-empresa' where id = v_sem_vinculo;
  insert into public.supply_outbox (order_id, order_item_id, event, payload)
  values (v_sem_vinculo, v_item_c, 'pedido.criado',
          jsonb_build_object('singu_empresa_id', 'explicito-999', 'os_id', v_item_c));
  select payload into v_payload from public.supply_outbox where order_item_id = v_item_c;
  if v_payload ->> 'singu_empresa_id' is distinct from 'explicito-999' then
    raise exception 'chave explicita no payload nao pode ser sobrescrita, veio %', v_payload ->> 'singu_empresa_id';
  end if;
  if v_payload ->> 'singu_contato_id' is not null then
    raise exception 'pedido sem contato nao deveria ganhar singu_contato_id';
  end if;

  raise notice 'OK: supply_outbox leva o vinculo do Singu quando existe e preserva o resto';
end
$t$;

rollback;
