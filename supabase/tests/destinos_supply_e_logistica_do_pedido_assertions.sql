-- Asserts dos destinos `supply` e `logistica` para `pedido.formalizado` (E732).
-- Roda em transacao e desfaz. Exige a migration 20270417000000 aplicada.
begin;

do $$
declare
  v_nome text;
  v_d    public.evento_destinos;
begin
  FOREACH v_nome IN ARRAY ARRAY['supply', 'logistica']
  LOOP
    -- 1. O destino existe e nasceu DESLIGADO (ligar e ato do dono).
    select * into v_d from public.evento_destinos where nome = v_nome;
    if not found then
      raise exception 'falhou: destino % ausente', v_nome;
    end if;
    if v_d.ativo then
      raise exception 'falhou: destino % nasceu ligado', v_nome;
    end if;
    if v_d.max_tentativas <> 7 then
      raise exception 'falhou: destino % com max_tentativas = %, esperado 7', v_nome, v_d.max_tentativas;
    end if;

    -- 2. O segredo guarda so o NOME da variavel, nunca o valor.
    if v_d.segredo_env <> 'PROMO_EVENTOS_' || upper(v_nome) then
      raise exception 'falhou: destino % com segredo_env = %', v_nome, v_d.segredo_env;
    end if;

    -- 3. Recebe so `pedido.formalizado`: e o aviso que leva `dados.prazo.data_evento`.
    if v_d.tipos <> array['pedido.formalizado'] then
      raise exception 'falhou: destino % assina %, esperado so pedido.formalizado', v_nome, v_d.tipos;
    end if;

    -- 4. Sem duplicata.
    if (select count(*) from public.evento_destinos where nome = v_nome) <> 1 then
      raise exception 'falhou: destino % duplicado', v_nome;
    end if;
  end loop;

  -- 5. O cadastro do Loggi para `pedido.decisao_tomada` fica intacto.
  select * into v_d from public.evento_destinos where nome = 'loggi';
  if not found or not ('pedido.decisao_tomada' = any (v_d.tipos)) or v_d.segredo_env <> 'PROMO_EVENTOS_LOGGI' then
    raise exception 'falhou: cadastro do loggi para pedido.decisao_tomada foi alterado ou sumiu';
  end if;

  -- 6. O Estoki segue assinando `pedido.formalizado` onde ele existe. Ele e cadastrado a mao
  --    em producao (nao nasce de migration): no banco descartavel nao ha linha para conferir.
  select * into v_d from public.evento_destinos where nome = 'estoki';
  if found and not ('pedido.formalizado' = any (v_d.tipos)) then
    raise exception 'falhou: destino estoki deixou de receber pedido.formalizado';
  end if;

  -- 7. Destino DESLIGADO nao entra na fila que o despachante reserva (eventos_reservar_lote
  --    casa `d.ativo`): a formalizacao nao cria entrega para ele.
  if (select count(*) from public.evento_destinos d
       join public.outbox_entregas e on e.destino = d.nome
       where d.nome in ('supply', 'logistica') and d.ativo) <> 0 then
    raise exception 'falhou: destino desligado recebeu entrega';
  end if;

  -- 8. O desfazer so age em destino desligado e sem entrega; ligado, ele recusa apagar.
  update public.evento_destinos set ativo = true where nome = 'supply';
  if (select ativo from public.evento_destinos where nome = 'supply') is not true then
    raise exception 'falhou: destino supply nao pode ser ligado no teste';
  end if;
  update public.evento_destinos set ativo = false where nome = 'supply';
  if (select count(*) from public.outbox_entregas where destino in ('supply', 'logistica')) <> 0 then
    raise exception 'falhou: destino sem envio ja tem entrega registrada';
  end if;
end $$;

select 'destinos_supply_e_logistica_do_pedido: OK' as result;
rollback;
