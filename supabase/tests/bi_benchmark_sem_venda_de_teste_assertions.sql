-- Prova que get_historical_benchmark nao soma venda de teste.
-- Roda depois da migration 20270394000000.
--   metade 1: venda eh_teste nao entra no benchmark
--   metade 2 (contraprova): desmarcando eh_teste, a venda entra
-- Sem a contraprova o teste passaria mesmo com a funcao quebrada por outro motivo.

do $do$
declare
  v_produto text := 'benchmark teste abc';
  v_cliente text := 'cliente benchmark teste';
  v_ini timestamptz := now() - interval '10 days';
  v_fim timestamptz := now();
  v_j jsonb;
begin
  delete from public.sales where product_name = v_produto or client_name = v_cliente;

  insert into public.sales (amount, status, deal_status, product_name, client_name, eh_teste, created_at)
  values (9876.54, 'won', 'completed', v_produto, v_cliente, true, now());

  v_j := public.get_historical_benchmark(null, v_ini, v_fim);
  if (v_j->'current'->>'deals')::int <> 0 then
    raise exception 'falhou: venda eh_teste entrou no benchmark (current deals=%)', v_j->'current'->>'deals';
  end if;

  update public.sales set eh_teste = false where product_name = v_produto;

  v_j := public.get_historical_benchmark(null, v_ini, v_fim);
  if (v_j->'current'->>'deals')::int <> 1 then
    raise exception 'falhou: venda real nao entrou no benchmark (deals=%)', v_j->'current'->>'deals';
  end if;
end
$do$;

select 'bi_benchmark_sem_venda_de_teste: OK' as result;
rollback;
