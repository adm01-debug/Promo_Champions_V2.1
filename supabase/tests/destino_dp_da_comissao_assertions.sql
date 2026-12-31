-- Asserts do destino `dp` (Departamento Pessoal) em public.evento_destinos.
-- Roda em transacao e desfaz. Exige a migration 20270390000000 aplicada.
begin;

do $$
declare
  v_d   public.evento_destinos;
begin
  -- 1. O destino existe e nasceu DESLIGADO (ligar e ato do dono).
  select * into v_d from public.evento_destinos where nome = 'dp';
  if not found then
    raise exception 'falhou: destino dp ausente';
  end if;
  if v_d.ativo then
    raise exception 'falhou: destino dp nasceu ligado';
  end if;
  if v_d.max_tentativas <> 7 then
    raise exception 'falhou: max_tentativas = %, esperado 7', v_d.max_tentativas;
  end if;

  -- 2. O segredo guarda so o NOME da variavel, nunca o valor.
  if v_d.segredo_env <> 'PROMO_EVENTOS_DP' then
    raise exception 'falhou: segredo_env = %', v_d.segredo_env;
  end if;

  -- 3. Recebe os eventos que o Champions ja sabe tratar (comissao do DP e colaborador).
  if not ('comissao.percentual.definido' = any (v_d.tipos)) then
    raise exception 'falhou: destino dp nao recebe comissao.percentual.definido';
  end if;
  if not ('colaborador.criado' = any (v_d.tipos)) then
    raise exception 'falhou: destino dp nao recebe colaborador.criado';
  end if;
  if not ('colaborador.atualizado' = any (v_d.tipos)) then
    raise exception 'falhou: destino dp nao recebe colaborador.atualizado';
  end if;
  if not ('colaborador.desligado' = any (v_d.tipos)) then
    raise exception 'falhou: destino dp nao recebe colaborador.desligado';
  end if;

  -- 4. Reaplicar nao duplica nem reescreve a linha.
  if (select count(*) from public.evento_destinos where nome = 'dp') <> 1 then
    raise exception 'falhou: destino dp duplicado';
  end if;
end $$;

select 'destino_dp_da_comissao: OK' as result;
rollback;