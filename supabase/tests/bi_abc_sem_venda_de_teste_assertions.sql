-- Prova que a curva ABC nao soma venda de teste (item F0369).
--
-- Roda depois da migration 20270391000000: cadastra uma venda ganha marcada
-- eh_teste com product_name e client_name unicos, e exige que ela NAO apareca
-- em bi_abc_vendas nem em bi_abc_janelas. Sem o filtro, a venda aparece e o
-- teste falha. Tudo dentro de transacao revertida pela suite.

do $do$
declare
  v_produto text := 'produto de teste abc';
  v_cliente text := 'cliente de teste abc';
  v_achou integer;
begin
  insert into public.sales (amount, status, product_name, client_name, eh_teste, created_at)
  values (1234.56, 'won', v_produto, v_cliente, true, now());

  select count(*) into v_achou from public.bi_abc_vendas where rotulo = v_produto;
  if v_achou > 0 then
    raise exception 'falhou: venda eh_teste apareceu na curva por produto (bi_abc_vendas)';
  end if;

  select count(*) into v_achou from public.bi_abc_vendas where rotulo = 'name:' || v_cliente;
  if v_achou > 0 then
    raise exception 'falhou: venda eh_teste apareceu na curva por cliente (bi_abc_vendas)';
  end if;

  select count(*) into v_achou from public.bi_abc_janelas where rotulo = 'name:' || v_cliente;
  if v_achou > 0 then
    raise exception 'falhou: venda eh_teste apareceu na janela por cliente (bi_abc_janelas)';
  end if;

  update public.sales set eh_teste = false where product_name = v_produto;

  select count(*) into v_achou from public.bi_abc_vendas where rotulo = v_produto;
  if v_achou = 0 then
    raise exception 'falhou: venda real sumiu da curva por produto';
  end if;
end
$do$;

select 'bi_abc_sem_venda_de_teste: OK' as result;
rollback;
