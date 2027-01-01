CREATE OR REPLACE FUNCTION private.orders_exige_sinal_e_modo_fiscal()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
declare
  v_motivo text;
begin
  if new.status is distinct from 'preparing' then
    return new;
  end if;

  -- Na atualizacao, so quando o pedido ENTRA em preparing.
  if tg_op = 'UPDATE' and old.status = 'preparing' then
    return new;
  end if;

  if not private.trava_de_producao_ligada() then
    return new;
  end if;

  v_motivo := private.pedido_pode_produzir(new);

  if v_motivo = 'sinal_nao_pago' then
    raise exception '[PEDIDO_SEM_SINAL_PAGO] O sinal de % ainda nao foi confirmado pelo Financeiro; o pedido nao vai para producao.', new.id
      using errcode = '22023';
  elsif v_motivo = 'modo_fiscal_sem_decisao' then
    raise exception '[PEDIDO_SEM_MODO_FISCAL] O Financeiro ainda nao decidiu o modo fiscal do pedido %; ele nao vai para producao.', new.id
      using errcode = '22023';
  elsif v_motivo = 'modo_fiscal_a_conferir' then
    raise exception '[PEDIDO_COM_MODO_FISCAL_A_CONFERIR] O modo fiscal do pedido % (%) ainda esta a conferir; ele nao vai para producao.', new.id, new.modo_fiscal_a_conferir
      using errcode = '22023';
  end if;

  return new;
end
$function$
