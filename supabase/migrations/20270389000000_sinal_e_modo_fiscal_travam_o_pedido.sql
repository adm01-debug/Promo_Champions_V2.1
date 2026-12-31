-- 20270389000000_sinal_e_modo_fiscal_travam_o_pedido.sql
-- types-drift: pre-migration (adiciona orders.sinal_pago_em; types.ts ja descreve o schema pos-merge)
--
-- Causa (etapa E378): o Financeiro ja manda `sinal_percentual`, `sinal_valor` e
-- `modo_fiscal`, e o card "Definido pelo Financeiro" ja mostra os tres. Mas nada
-- impedia um pedido de seguir para producao sem o sinal pago e sem o modo fiscal
-- decidido: em producao hoje sao 988 pedidos, 26 em `preparing`, e nenhum com
-- sinal pago ou modo fiscal gravado.
--
-- O que esta migration faz:
--   1. `orders.sinal_pago_em` - o Financeiro confirma que o sinal caiu. Sem ela,
--      `sinal_valor` era uma cobranca, nao um pagamento, e nao dava para travar.
--   2. `private.pedido_pode_produzir(pedido)` - responde sim/nao e, quando nao,
--      o motivo. Uma so regra, para a tela e o banco nao divergirem.
--   3. Gatilho no INSERT e no UPDATE de status: recusa nascer ou passar para
--      `preparing` sem o sinal pago e sem o modo fiscal decidido.
--   4. `public.sinal_confirmar_por_evento(...)` - quem grava `sinal_pago_em`:
--      o tratador do evento do Finance. Sem ele a trava so teria um lado
--      (recusar) e nunca a saida (liberar), e o primeiro pedido com sinal nunca
--      mais produziria.
--   5. Trava que NASCE DESLIGADA: a chave `e378_trava_de_producao` em
--      `app_config` comeca em 'desligada'. O gatilho so recusa quando a chave
--      diz 'ligada'. Enquanto o Finance nao estiver mandando o evento de sinal,
--      ligar a trava barraria todo pedido com sinal; desligada ela nao muda o
--      comportamento de hoje e pode ser ligada sem migration nova.
--
-- Nao mexer na regra depois: se um dia a regra mudar, entra migration nova.
--
-- Rollback: supabase/volta/20270389000000_sinal_e_modo_fiscal_travam_o_pedido.volta.sql

BEGIN;

set local lock_timeout = '10s';

-- -----------------------------------------------------------------------------
-- 1. O sinal pago passa a ser um fato com data.
--    Fica nulo para o historico: os 988 pedidos de hoje nunca tiveram sinal
--    confirmado, e inventar data para eles seria mentir sobre o pagamento.
-- -----------------------------------------------------------------------------
alter table public.orders
  add column if not exists sinal_pago_em timestamptz;

comment on column public.orders.sinal_pago_em is
  'Quando o Financeiro confirmou que o sinal caiu. Nulo = sinal cobrado e nao pago.';

-- -----------------------------------------------------------------------------
-- 2. A chave da trava. Nasce desligada: ligar e um ato do dono, quando o
--    Finance estiver no ar mandando o evento de sinal.
-- -----------------------------------------------------------------------------
insert into public.app_config (key, value, description)
values ('e378_trava_de_producao', '"desligada"'::jsonb,
        'E378: ligada = pedido nao vai para producao sem sinal pago e sem modo fiscal decidido. Desligada = comportamento antigo. Valores: ligada | desligada')
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- 3. A regra, num lugar so.
--    Devolve null quando o pedido pode produzir; senao, o motivo.
-- -----------------------------------------------------------------------------
create or replace function private.pedido_pode_produzir(p_orders public.orders)
returns text
language plpgsql
stable
security definer
set search_path = pg_catalog, public, private
as $fn$
begin
  if coalesce(p_orders.sinal_valor, 0) > 0 and p_orders.sinal_pago_em is null then
    return 'sinal_nao_pago';
  end if;

  if nullif(btrim(coalesce(p_orders.modo_fiscal, '')), '') is null then
    return 'modo_fiscal_sem_decisao';
  end if;

  if nullif(btrim(coalesce(p_orders.modo_fiscal_a_conferir, '')), '') is not null then
    return 'modo_fiscal_a_conferir';
  end if;

  return null;
end
$fn$;

comment on function private.pedido_pode_produzir(public.orders) is
  'Null quando o pedido pode ir para producao; senao o motivo que barra. Usada pelo gatilho e pela tela.';

-- -----------------------------------------------------------------------------
-- 4. A trava esta ligada?
-- -----------------------------------------------------------------------------
create or replace function private.trava_de_producao_ligada()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $fn$
  select coalesce(
    (select lower(btrim(c.value #>> '{}')) = 'ligada'
       from public.app_config c
      where c.key = 'e378_trava_de_producao'),
    false);
$fn$;

revoke all on function private.trava_de_producao_ligada() from public, anon, authenticated;

comment on function private.trava_de_producao_ligada() is
  'Le a chave e378_trava_de_producao. Ausente ou qualquer valor diferente de "ligada" = desligada.';

-- -----------------------------------------------------------------------------
-- 5. O gatilho.
--    INSERT tambem: pedido que nasce ja em `preparing` passava livre.
--    Pedido que ja estava em `preparing` nao e reavaliado so por ser tocado;
--    so a entrada em `preparing` e o nascimento nesse status passam pela regra.
-- -----------------------------------------------------------------------------
create or replace function private.orders_exige_sinal_e_modo_fiscal()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $fn$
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
$fn$;

drop trigger if exists orders_exige_sinal_e_modo_fiscal on public.orders;

create trigger orders_exige_sinal_e_modo_fiscal
  before insert or update of status on public.orders
  for each row
  execute function private.orders_exige_sinal_e_modo_fiscal();

-- -----------------------------------------------------------------------------
-- 6. A tela precisa poder perguntar o motivo sem tentar mover o pedido.
--    So leitura, e so para quem ja enxerga o pedido pela RLS.
-- -----------------------------------------------------------------------------
create or replace function public.pedido_pode_produzir(p_pedido_id uuid)
returns text
language sql
stable
security invoker
set search_path = pg_catalog, public, private
as $fn$
  select case when private.trava_de_producao_ligada()
              then private.pedido_pode_produzir(o)
         end
  from public.orders o
  where o.id = p_pedido_id;
$fn$;

comment on function public.pedido_pode_produzir(uuid) is
  'Null quando o pedido pode ir para producao (ou quando a trava esta desligada); senao o motivo que barra. So leitura.';

revoke all on function public.pedido_pode_produzir(uuid) from public, anon;
grant execute on function public.pedido_pode_produzir(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 7. Quem grava `sinal_pago_em`: o tratador do evento do Finance.
--    Sem esta funcao a trava so recusaria; a saida (sinal confirmado) ficaria
--    sem quem a escrevesse, e o pedido com sinal nunca mais produziria.
--
--    Chamada pelo tratador de evento (eventos_tratador_do_sistema) e por
--    service_role. Repetir o mesmo evento nao muda a data (idempotente) e cada
--    confirmacao deixa linha em `pedido_fato` com a trilha.
-- -----------------------------------------------------------------------------
create or replace function public.sinal_confirmar_por_evento(
  p_pedido_id     uuid,
  p_valor         numeric,
  p_confirmado_em timestamptz,
  p_origem        text,
  p_evento_id     uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $fn$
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
$fn$;

comment on function public.sinal_confirmar_por_evento(uuid, numeric, timestamptz, text, uuid) is
  'Grava orders.sinal_pago_em a partir do evento do Finance, com trilha em pedido_fato. Repetir nao muda a data.';

revoke all on function public.sinal_confirmar_por_evento(uuid, numeric, timestamptz, text, uuid) from public, anon, authenticated;
grant execute on function public.sinal_confirmar_por_evento(uuid, numeric, timestamptz, text, uuid) to service_role;

-- -----------------------------------------------------------------------------
-- 8. O tratador do evento do Finance que confirma o sinal.
--    Aceita `sinal.pago` e `sinal.confirmado` (nome que o Finance usa hoje).
--    O pedido vem em ids.pedido (ou ids.champions_pedido_id); o valor em
--    dados.valor; a data em dados.confirmado_em (ou dados.pago_em).
-- -----------------------------------------------------------------------------
create or replace function private.sinal_tratar_evento(p_evento_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $fn$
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
$fn$;

revoke all on function private.sinal_tratar_evento(uuid) from public, anon, authenticated;

comment on function private.sinal_tratar_evento(uuid) is
  'Tratador de sinal.pago / sinal.confirmado vindos do Finance: grava orders.sinal_pago_em com trilha.';

-- ============================================================================
-- 9. O roteador de eventos passa a conhecer o sinal do Financeiro.
--    Antes desta secao, 'sinal.pago'/'sinal.confirmado' caiam em
--    `evento_inbox_sem_tratador` e o pedido nunca saia de "sem sinal".
-- ============================================================================
CREATE OR REPLACE FUNCTION public.eventos_tratador_do_sistema(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e         public.evento_inbox%rowtype;
  v_ref     text;
  v_sessao  text;
  v_cliente uuid;
  v_status  text;
  v_seg     int;
  v_agente  text;
  v_quando  timestamptz;
  v_texto   text;
  v_n       int;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  if e.tipo = 'ligacao.registrada' then
    if coalesce(e.dados->>'origem_sistema', '') <> 'champions' then
      return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
                                'ignorado', 'ligacao_de_outro_sistema');
    end if;

    v_ref    := nullif(btrim(coalesce(e.ids->>'origem_registro_id', '')), '');
    v_sessao := nullif(btrim(coalesce(e.ids->>'hello_call_session_id', '')), '');
    if v_sessao is null then
      raise exception 'ligacao_sem_sessao: ids.hello_call_session_id ausente';
    end if;
    if v_ref is null then
      raise exception 'ligacao_sem_cliente: ids.origem_registro_id ausente';
    end if;
    if v_ref !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'ligacao_cliente_invalido: ids.origem_registro_id nao e uuid';
    end if;
    select c.id into v_cliente from public.clients c where c.id = v_ref::uuid;
    if v_cliente is null then
      raise exception 'ligacao_cliente_inexistente: %', v_ref;
    end if;

    v_status := e.dados->>'status';
    v_seg    := greatest(coalesce((e.dados->>'duracao_segundos')::int, 0), 0);
    v_agente := nullif(btrim(coalesce(e.dados->>'agente', '')), '');
    v_quando := coalesce((e.dados->>'encerrada_em')::timestamptz, e.ocorrido_em, now());
    v_texto := 'Ligação pelo Hello: '
      || case v_status
           when 'completed' then 'atendida'
           when 'missed' then 'não atendida'
           when 'abandoned' then 'abandonada'
           else coalesce(v_status, 'encerrada')
         end
      || case when v_seg > 0 then ' (' || (v_seg / 60) || ' min ' || (v_seg % 60) || ' s)' else '' end
      || case when v_agente is not null then ' · ' || v_agente else '' end;

    insert into public.client_interactions (client_id, user_id, type, content, metadata, created_at)
    values (
      v_cliente, null, 'call', v_texto,
      jsonb_strip_nulls(jsonb_build_object(
        'fonte', 'hello',
        'evento_id', e.evento_id::text,
        'hello_call_session_id', v_sessao,
        'telefone', e.dados->>'telefone',
        'status', v_status,
        'direcao', e.dados->>'direcao',
        'duracao_segundos', v_seg,
        'agente', v_agente,
        'outcome', case when v_status = 'completed' then 'neutral' else 'no_answer' end
      )),
      v_quando
    )
    on conflict ((metadata->>'hello_call_session_id')) where metadata ? 'hello_call_session_id'
    do nothing;
    get diagnostics v_n = row_count;

    return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cliente_id', v_cliente,
                              'interacao', case when v_n = 1 then 'criada' else 'ja_existia' end);
  end if;

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if e.tipo = 'cliente.respondeu' then
    return private.cliente_respondeu_tratar(p_evento_id);
  end if;

  if e.tipo in ('sinal.pago', 'sinal.confirmado') then
    return private.sinal_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

revoke all on function public.eventos_tratador_do_sistema(uuid) from public, anon, authenticated;
grant execute on function public.eventos_tratador_do_sistema(uuid) to service_role;

COMMIT;
