-- Prova que a curva ABC (bi_abc_vendas e bi_abc_janelas) nao soma venda de teste.
--
-- Roda em transacao que termina em rollback. Autocontido: cria uma venda
-- propria marcada eh_teste e exige ausencia nas duas views; depois desmarca
-- a mesma venda e exige presenca. Sem a segunda metade o teste passaria
-- mesmo que a view estivesse vazia por qualquer outro motivo.

delete from public.sales
 where client_name = 'cliente de teste abc'
    or product_name = 'produto de teste abc';

insert into public.sales (product_name, client_name, amount, status, eh_teste, created_at)
values ('produto de teste abc', 'cliente de teste abc', 9.99, 'won', true, now());

do $do$
begin
  if exists (
    select 1 from public.bi_abc_vendas
     where rotulo in ('produto de teste abc', 'name:cliente de teste abc')
  ) then
    raise exception 'falhou: venda eh_teste apareceu em bi_abc_vendas';
  end if;

  if exists (
    select 1 from public.bi_abc_janelas
     where rotulo = 'name:cliente de teste abc'
  ) then
    raise exception 'falhou: venda eh_teste apareceu em bi_abc_janelas';
  end if;
end
$do$;

select 'abc_sem_venda_de_teste (ausente enquanto eh_teste): OK' as resultado;

-- Contraprova: a mesma venda, agora real, TEM de aparecer. Se nao aparecer,
-- a view esta quebrada por outro motivo e o teste acima nao prova nada.
update public.sales
   set eh_teste = false
 where client_name = 'cliente de teste abc'
   and product_name = 'produto de teste abc';

do $do$
begin
  if not exists (
    select 1 from public.bi_abc_vendas where rotulo = 'produto de teste abc'
  ) then
    raise exception 'falhou: venda real nao apareceu em bi_abc_vendas';
  end if;

  if not exists (
    select 1 from public.bi_abc_janelas where rotulo = 'name:cliente de teste abc'
  ) then
    raise exception 'falhou: venda real nao apareceu em bi_abc_janelas';
  end if;
end
$do$;

select 'abc_sem_venda_de_teste (presente quando real): OK' as resultado;

rollback;
