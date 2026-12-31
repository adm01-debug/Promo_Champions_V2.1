-- Prova que as funcoes de BI nao somam venda de teste (item F0369).
--
-- Roda depois da migration 20270402000000: cadastra uma venda ganha marcada
-- eh_teste com client_name exclusivo, e exige que ela NAO seja contada por
-- bi_vendas_ganhas_por_cliente, bi_vendas_por_status, bi_vendas_por_periodo
-- nem bi_top_clientes_do_periodo. Sem o filtro, a venda aparece e o teste
-- falha. Tudo dentro de transacao revertida pela suite.

do $do$
declare
  v_produto text := 'produto de teste bi';
  v_cliente text := 'cliente de teste bi';
  v_desde timestamptz := now() - interval '1 day';
  v_ate timestamptz := now() + interval '1 day';
  v_achou bigint;
  v_soma numeric;
begin
  insert into public.sales (amount, status, product_name, client_name, eh_teste, created_at, closed_at)
  values (4321.09, 'won', v_produto, v_cliente, true, now(), now());

  select count(*) into v_achou
    from public.bi_vendas_ganhas_por_cliente(v_desde, v_ate) g
   where g.cliente = v_cliente;
  if v_achou > 0 then
    raise exception 'falhou: venda eh_teste apareceu em bi_vendas_ganhas_por_cliente';
  end if;

  select count(*) into v_achou
    from public.bi_top_clientes_do_periodo(v_desde, v_ate, 100) t
   where t.rotulo = v_cliente;
  if v_achou > 0 then
    raise exception 'falhou: venda eh_teste apareceu em bi_top_clientes_do_periodo';
  end if;

  -- bi_vendas_por_status: a soma do grupo (vendedor nulo, status won) nao pode
  -- crescer em 4321.09 por causa da venda de teste.
  select coalesce(sum(valor), 0) into v_soma
    from public.bi_vendas_por_status(null, v_desde, v_ate, array['won'])
   where vendedor_id is null;
  if v_soma >= 4321.09 then
    raise exception 'falhou: venda eh_teste apareceu em bi_vendas_por_status';
  end if;

  -- bi_vendas_por_periodo: a venda de teste tem created_at = hoje e valor
  -- 4321.09; sem filtro, a receita do dia cresceria em 4321.09.
  select coalesce(sum(receita), 0) into v_soma
    from public.bi_vendas_por_periodo(v_desde)
   where dia = current_date;
  if v_soma >= 4321.09 then
    raise exception 'falhou: venda eh_teste apareceu em bi_vendas_por_periodo';
  end if;

  -- Agora marca como venda real e exige que apareca nas duas leituras.
  update public.sales set eh_teste = false where product_name = v_produto;

  select count(*) into v_achou
    from public.bi_vendas_ganhas_por_cliente(v_desde, v_ate) g
   where g.cliente = v_cliente;
  if v_achou = 0 then
    raise exception 'falhou: venda real sumiu de bi_vendas_ganhas_por_cliente';
  end if;

  select count(*) into v_achou
    from public.bi_top_clientes_do_periodo(v_desde, v_ate, 100) t
   where t.rotulo = v_cliente;
  if v_achou = 0 then
    raise exception 'falhou: venda real sumiu de bi_top_clientes_do_periodo';
  end if;
end
$do$;

select 'bi_funcoes_sem_venda_de_teste: OK' as result;
rollback;