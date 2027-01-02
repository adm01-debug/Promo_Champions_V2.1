-- pre-migration: SELECT (to_regprocedure('private.singu_tratar_evento(uuid)') IS NOT NULL AND to_regprocedure('public.fn_convert_quote_to_sale(uuid)') IS NOT NULL)::int
-- E263 - a carteira do cliente segue o responsavel que o Singu define, e o
-- pedido de qualquer site (inclusive Sicoob) entra no vendedor da carteira.
-- Roda em transacao e desfaz tudo: nenhuma linha real e tocada.
begin;

do $t$
declare
  v_admin      uuid := '00000000-0000-4000-8000-000000000001';
  v_resp_a     uuid := '00000000-0000-4000-8000-0000000000a2';
  v_resp_b     uuid := '00000000-0000-4000-8000-0000000000b2';
  v_resp_x     uuid := '00000000-0000-4000-8000-0000000000c2';
  v_vend_a     uuid := '00000000-0000-4000-8000-0000000000a3';
  v_vend_b     uuid := '00000000-0000-4000-8000-0000000000b3';
  v_vend_x     uuid := '00000000-0000-4000-8000-0000000000c3';
  v_cli        uuid := '00000000-0000-4000-8000-0000000000a4';
  v_cli2       uuid := '00000000-0000-4000-8000-0000000000b4';
  v_ev         uuid;
  v_ret        jsonb;
  v_vendedor   uuid;
  v_n          integer;
  v_q1         uuid := '00000000-0000-4000-8000-0000000000a5';
  v_q2         uuid := '00000000-0000-4000-8000-0000000000b5';
  v_q3         uuid := '00000000-0000-4000-8000-0000000000c5';
  v_ped        uuid;
  v_ped_v      uuid;
  v_emp        text := '00000000-0000-4000-8000-0000000000a1';
  v_emp2       text := '00000000-0000-4000-8000-0000000000b1';
  v_quando_a   timestamptz := now() - interval '2 hours';
  v_quando_b   timestamptz := now() - interval '1 hour';
  v_t0         timestamptz;
  v_erro       text;
  v_orc        uuid;
  v_res        jsonb;
  v_cli_sem_carteira uuid;
  v_cli_excluido     uuid;
  v_clientes         text;
  v_prova            uuid := gen_random_uuid();
  v_prova2           uuid := gen_random_uuid();
  v_prova3           uuid := gen_random_uuid();
BEGIN
  -- dados ficticios: administrador, vendedores com par no Singu, clientes
  insert into auth.users (id, email) values (v_admin, 'admin@ficticio.test'), (v_resp_a, 'a@ficticio.test'), (v_resp_b, 'b@ficticio.test'), (v_resp_x, 'x@ficticio.test') on conflict do nothing;
  insert into public.user_roles (user_id, role) values (v_admin, 'admin') on conflict do nothing;
  insert into public.salespeople (id, name, email, is_active, auth_user_id, eh_teste)
  values (v_vend_a, 'Vendedor Ficticio A', 'a@ficticio.test', true, v_resp_a, false),
         (v_vend_b, 'Vendedor Ficticio B', 'b@ficticio.test', true, v_resp_b, false),
         (v_vend_x, 'Vendedor Ficticio Inativo', 'x@ficticio.test', false, v_resp_x, false);

  insert into public.clients (id, name, email, phone, singu_empresa_id, singu_contato_id)
  values (v_cli, 'Empresa Ficticia Um', 'um@ficticio.test', '550000000001', v_emp, 'ctt-a'),
         (v_cli2, 'Empresa Ficticia Dois', 'dois@ficticio.test', '550000000002', v_emp2, 'ctt-b');
  insert into public.client_portfolio (client_id, salesperson_id, status, is_active, source, assigned_at)
  values (v_cli, v_vend_a, 'active', true, 'singu', now() - interval '3 days');

  -- clientes auxiliares das provas 11 a 13
  v_cli_sem_carteira := gen_random_uuid();
  v_cli_excluido     := gen_random_uuid();
  insert into public.clients (id, name, email, phone, singu_empresa_id)
  values (v_cli_sem_carteira, 'Empresa Ficticia Sem Carteira', 'semcarteira@ficticio.test', '550000000003', '00000000-0000-4000-8000-0000000000c1'),
         (v_cli_excluido, 'Empresa Ficticia Excluida', 'excluida@ficticio.test', '550000000004', 'emp-ficticia-excluida');

  -- 1) Normal: A -> B muda o responsavel
  v_ev := gen_random_uuid();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (v_ev, 'responsavel.alterado', 'singu', v_quando_b,
          jsonb_build_object('singu_empresa_id', v_emp),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Um', 'alterado_em', v_quando_b,
                             'responsavel_anterior_id', v_resp_a::text, 'responsavel_id', v_resp_b::text,
                             'responsavel_nome', 'Pessoa Ficticia B'));
  select salesperson_id into v_vendedor from public.client_portfolio
   where client_id = v_cli and is_active is true;
  if v_vendedor is distinct from v_vend_b then
    raise exception 'normal: carteira deveria ter virado B (%), veio %', v_vend_b, v_vendedor;
  end if;
  if not exists (select 1 from public.lead_routing_log where client_id = v_cli and routing_reason = 'singu_responsavel_alterado') then
    raise exception 'normal: troca deveria ir para o historico de direcionamento';
  end if;
  if not exists (select 1 from public.client_portfolio where client_id = v_cli and salesperson_id = v_vend_a and is_active is false) then
    raise exception 'normal: a linha do vendedor antigo deveria ficar fechada (historico)';
  end if;
  if exists (select 1 from public.evento_inbox_erros where evento_id = v_ev) then
    raise exception 'normal: nao deveria ter erro';
  end if;

  -- 10) Repetido: a mesma mensagem de novo nao muda nada nem duplica
  v_n := (select count(*) from public.client_portfolio where client_id = v_cli);
  v_ret := public.eventos_tratador_do_sistema(v_ev);
  if (select count(*) from public.client_portfolio where client_id = v_cli) <> v_n then
    raise exception 'repetido: nao pode criar linha nova';
  end if;
  if (select salesperson_id from public.client_portfolio where client_id = v_cli and is_active is true) is distinct from v_vend_b then
    raise exception 'repetido: o responsavel mudou';
  end if;
  if not exists (select 1 from public.lead_routing_log where client_id = v_cli and routing_reason = 'singu_responsavel_alterado') then
    raise exception 'repetido: perdeu o historico';
  end if;
  v_n := (select count(*) from public.lead_routing_log where client_id = v_cli and routing_reason = 'singu_responsavel_alterado');
  if v_n <> 1 then
    raise exception 'repetido: historico duplicado (%)', v_n;
  end if;

  -- 11) Fora de ordem: mensagem antiga (A) depois da nova (B) nao volta
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_quando_a,
          jsonb_build_object('singu_empresa_id', v_emp),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Um', 'alterado_em', v_quando_a,
                             'responsavel_id', v_resp_a::text, 'responsavel_nome', 'Pessoa Ficticia A'));
  if (select salesperson_id from public.client_portfolio where client_id = v_cli and is_active is true) is distinct from v_vend_b then
    raise exception 'fora de ordem: mensagem antiga prevaleceu';
  end if;

  -- 5) Vendedor desconhecido: carteira preservada + pendencia + aviso ao admin
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_quando_b,
          jsonb_build_object('singu_empresa_id', v_emp2),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Dois', 'alterado_em', v_quando_b,
                             'responsavel_id', gen_random_uuid()::text));
  if exists (select 1 from public.client_portfolio where client_id = v_cli2 and is_active is true) then
    raise exception 'desconhecido: carteira nao deveria ter mudado';
  end if;
  if not exists (select 1 from private.singu_responsavel_pendente where singu_empresa_id = v_emp2 and motivo = 'vendedor_desconhecido') then
    raise exception 'desconhecido: pendencia deveria ter sido registrada';
  end if;
  if not exists (select 1 from public.notifications where type = 'singu_responsavel_pendente' and metadata->>'singu_empresa_id' = v_emp2) then
    raise exception 'desconhecido: administrador deveria ter sido avisado';
  end if;

  -- 5b) Vendedor inativo: mesma regra, pendencia vendedor_inativo
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_quando_b + interval '1 second',
          jsonb_build_object('singu_empresa_id', v_emp2),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Dois', 'alterado_em', v_quando_b + interval '1 second',
                             'responsavel_id', v_resp_x::text));
  if not exists (select 1 from private.singu_responsavel_pendente where singu_empresa_id = v_emp2 and motivo = 'vendedor_inativo') then
    raise exception 'inativo: pendencia deveria ter sido registrada';
  end if;

  -- 6) Vazio: mensagem sem identificador da empresa -> recusada, sem alteracao
  -- (a caixa de entrada registra a recusa em evento_inbox_erros e nao toca em nada)
  -- Compara a tabela antes e depois: o banco real tem clientes sem vinculo.
  select md5(coalesce(string_agg(md5(c::text), '' order by c.id), '')) into v_clientes from public.clients c;
  begin
    insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
    values ('00000000-0000-4000-8000-0000000000e8', 'responsavel.alterado', 'singu', now(),
            '{}'::jsonb, jsonb_build_object('nome_crm', 'Sem empresa', 'alterado_em', now(), 'responsavel_id', v_resp_b::text));
  exception when others then null;
  end;
  if not exists (select 1 from public.evento_inbox_erros
                  where evento_id = '00000000-0000-4000-8000-0000000000e8'
                    and erro ilike '%empresa_ausente%') then
    raise exception 'vazio: evento sem empresa deveria ter sido recusado e registrado';
  end if;
  if (select md5(coalesce(string_agg(md5(c::text), '' order by c.id), '')) from public.clients c) <> v_clientes then
    raise exception 'vazio: nenhum cliente deveria ficar sem vinculo ou mudar';
  end if;

  -- 7) Limite: empresa com dois contatos -> contatos distintos preservados, mesmo responsavel
  insert into public.clients (id, name, email, phone, singu_empresa_id, singu_contato_id)
  values ('00000000-0000-4000-8000-0000000000d4', 'Empresa Ficticia Multi', 'multi@ficticio.test', '550000000007', 'emp-ficticia-multi', 'ctt-m1');
  insert into public.clients (id, name, email, phone, singu_contato_id)
  values ('00000000-0000-4000-8000-0000000000e4', 'Contato Ficticio M2', 'multi2@ficticio.test', '550000000008', 'ctt-m2');
  insert into public.client_portfolio (client_id, salesperson_id, status, is_active)
  values ('00000000-0000-4000-8000-0000000000d4', v_vend_a, 'active', true),
         ('00000000-0000-4000-8000-0000000000e4', v_vend_a, 'active', true);
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_quando_b,
          jsonb_build_object('singu_empresa_id', 'emp-ficticia-multi', 'singu_contato_id', 'ctt-m2'),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Multi', 'alterado_em', v_quando_b,
                             'responsavel_id', v_resp_b::text));
  if (select count(distinct singu_contato_id) from public.clients where singu_empresa_id = 'emp-ficticia-multi' or singu_contato_id = 'ctt-m2') < 2 then
    raise exception 'limite: contatos distintos deveriam ser preservados';
  end if;
  if (select count(*) from public.clients where singu_empresa_id = 'emp-ficticia-multi') <> 1 then
    raise exception 'limite: empresa unica = um cliente';
  end if;

  -- 8) Ambiguo: dois clientes com o mesmo telefone, sem vinculo -> nenhum e vinculado
  insert into public.clients (id, name, email, phone, singu_contato_id)
  values ('00000000-0000-4000-8000-0000000000f4', 'Ficticio Ambiguo 1', 'amb1@ficticio.test', '550000000009', 'ctt-amb-1'),
         ('00000000-0000-4000-8000-000000000004', 'Ficticio Ambiguo 2', 'amb2@ficticio.test', '550000000010', 'ctt-amb-2');
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_quando_b,
          jsonb_build_object('singu_empresa_id', 'emp-ficticia-ambigua'),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Ambigua', 'alterado_em', v_quando_b,
                             'responsavel_id', v_resp_b::text, 'telefone', '550000000009', 'email', 'amb2@ficticio.test'));
  if not exists (select 1 from private.singu_responsavel_pendente where singu_empresa_id = 'emp-ficticia-ambigua') then
    raise exception 'ambiguo: pendencia deveria ter sido registrada';
  end if;
  if exists (select 1 from public.clients where singu_empresa_id = 'emp-ficticia-ambigua') then
    raise exception 'ambiguo: nenhum cliente deveria ter sido vinculado';
  end if;

  -- 12) Dois ao mesmo tempo: vale a mais recente, sem mistura
  v_t0 := clock_timestamp();
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_t0,
          jsonb_build_object('singu_empresa_id', v_emp),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Um', 'alterado_em', v_t0,
                             'responsavel_id', v_resp_a::text));
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values (gen_random_uuid(), 'responsavel.alterado', 'singu', v_t0 + interval '1 millisecond',
          jsonb_build_object('singu_empresa_id', v_emp),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Um', 'alterado_em', v_t0 + interval '1 millisecond',
                             'responsavel_id', v_resp_b::text));
  if (select salesperson_id from public.client_portfolio where client_id = v_cli and is_active is true) is distinct from v_vend_b then
    raise exception 'dois ao mesmo tempo: a mais recente deveria valer';
  end if;

  -- 2) Pedido novo de site depois da troca: entra no vendedor da carteira, com os dois identificadores
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin::text, 'role', 'service_role')::text, true);
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform set_config('request.jwt.claim.role', 'service_role', true);
  insert into public.quotes (id, quote_number, client_id, client_name, created_by, status, total_value, subtotal, title,
                             singu_empresa_id, singu_contato_id)
  values (v_q1, 'ORC-TESTE-E263-1', v_cli, 'Empresa Ficticia Um', v_vend_a, 'draft', 100, 100, 'Pedido ficticio de site', v_emp, 'ctt-a');
  -- RN-24: aprovacao so vale com a prova do e-mail corporativo do cliente
  insert into public.quote_client_approval_evidence (id, quote_id, source, sender_email,
    sender_name, suggested_classification)
  values (v_prova, v_q1, 'fuxico', 'compras@ficticio.test',
          'Comprador Ficticio', 'aprovacao');
  update public.quotes set status = 'approved', approval_evidence_id = v_prova where id = v_q1;
  insert into public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
  values (v_q1, 'Produto Ficticio', 1, 100, 100);
  v_ret := public.fn_convert_quote_to_sale(v_q1);
  v_ped := (v_ret->>'order_id')::uuid;
  select salesperson_id into v_vendedor from public.orders where id = v_ped;
  if v_vendedor is distinct from v_vend_b then
    raise exception 'pedido de site: deveria entrar no vendedor da carteira (%), veio %', v_vend_b, v_vendedor;
  end if;
  if (select singu_empresa_id from public.orders where id = v_ped) is distinct from v_emp
     or (select singu_contato_id from public.orders where id = v_ped) is distinct from 'ctt-a' then
    raise exception 'pedido de site: deveria gravar os dois identificadores do Singu';
  end if;

  -- 3) Sicoob: pedido do Sicoob para a mesma empresa entra em B
  insert into public.quotes (id, quote_number, client_id, client_name, created_by, status, total_value, subtotal, title,
                             singu_empresa_id, singu_contato_id, source)
  values (v_q2, 'ORC-TESTE-E263-2', v_cli, 'Empresa Ficticia Um', v_vend_a, 'draft', 200, 200, 'Pedido ficticio Sicoob', v_emp, 'ctt-a', 'sicoob');
  insert into public.quote_client_approval_evidence (id, quote_id, source, sender_email,
    sender_name, suggested_classification)
  values (v_prova2, v_q2, 'fuxico', 'compras@ficticio.test', 'Comprador Ficticio', 'aprovacao');
  update public.quotes set status = 'approved', approval_evidence_id = v_prova2 where id = v_q2;
  insert into public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
  values (v_q2, 'Produto Ficticio', 1, 200, 200);
  v_ret := public.fn_convert_quote_to_sale(v_q2);
  v_ped := (v_ret->>'order_id')::uuid;
  select salesperson_id into v_vendedor from public.orders where id = v_ped;
  if v_vendedor is distinct from v_vend_b then
    raise exception 'sicoob: deveria entrar no vendedor da carteira (%), veio %', v_vend_b, v_vendedor;
  end if;

  -- 4) Erro no meio: nada gravado pela metade e a falha fica registrada em evento_inbox_erros
  v_erro := null;
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values ('00000000-0000-4000-8000-0000000000e9', 'responsavel.alterado', 'singu', v_quando_b + interval '3 seconds',
          jsonb_build_object('singu_empresa_id', v_emp),
          jsonb_build_object('nome_crm', 'Empresa Ficticia Um', 'alterado_em', v_quando_b + interval '3 seconds',
                             'responsavel_id', 'nao-e-uuid'));
  select erro into v_erro from public.evento_inbox_erros where evento_id = '00000000-0000-4000-8000-0000000000e9';
  if v_erro is null then
    raise exception 'erro: falha de gravacao deveria ficar registrada em evento_inbox_erros';
  end if;

  -- 9) Sem permissao: funcoes do tratador nao executaveis por authenticated
  if has_function_privilege('authenticated', 'public.eventos_tratador_do_sistema(uuid)', 'EXECUTE') then
    raise exception 'sem permissao: authenticated nao pode executar eventos_tratador_do_sistema';
  end if;
  if has_function_privilege('authenticated', 'private.singu_carteira_aplicar(text,text,uuid,timestamptz,uuid,text,text)', 'EXECUTE') then
    raise exception 'sem permissao: authenticated nao pode executar singu_carteira_aplicar';
  end if;

  -- 10) Aviso atrasado NAO sobrescreve carteira manual mais nova
  -- v_vend_b foi posto na carteira agora (assigned_at = now()); um aviso do Singu
  -- com data anterior a isso e ignorado, e a carteira manual permanece.
  update public.client_portfolio
     set source = 'manual', assigned_at = now() - interval '30 minutes', updated_at = now()
   where client_id = v_cli and salesperson_id = v_vend_b;
  if (private.singu_carteira_aplicar(v_emp, null, v_vend_a, now() - interval '1 day', null))->>'carteira'
       is distinct from 'ignorada' then
    raise exception 'carteira: aviso atrasado deveria ser ignorado pela carteira manual mais nova';
  end if;
  if (select salesperson_id from public.client_portfolio where client_id = v_cli and is_active is true) is distinct from v_vend_b then
    raise exception 'carteira: aviso atrasado sobrescreveu a carteira manual mais nova';
  end if;

  -- 11) Orcamento de cliente sem carteira converte: a falta de carteira nao e
  -- mais confundida com orcamento inexistente. O vendedor cai no created_by.
  v_orc := gen_random_uuid();
  insert into public.quotes (id, quote_number, client_id, client_name, created_by, status, total_value, subtotal, title)
  values (v_orc, 'ORC-TESTE-E263-SEM-CARTEIRA', v_cli_sem_carteira, 'Empresa Ficticia Sem Carteira',
          v_vend_a, 'draft', 50, 50, 'Pedido ficticio sem carteira');
  insert into public.quote_client_approval_evidence (id, quote_id, source, sender_email,
    sender_name, suggested_classification)
  values (v_prova3, v_orc, 'fuxico', 'compras@ficticio.test', 'Comprador Ficticio', 'aprovacao');
  update public.quotes set status = 'approved', approval_evidence_id = v_prova3 where id = v_orc;
  insert into public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
  values (v_orc, 'Produto Ficticio', 1, 50, 50);
  update public.client_portfolio set is_active = false, updated_at = now()
   where client_id = v_cli_sem_carteira;
  v_res := public.fn_convert_quote_to_sale(v_orc);
  if (v_res->>'sale_id') is null then
    raise exception 'orcamento: conversao de cliente sem carteira falhou: %', v_res;
  end if;

  -- 12) Pedido existente nao tem o vendedor sobrescrito pela conversao
  if (select salesperson_id from public.orders where quote_id = v_orc) is distinct from v_vend_a then
    raise exception 'pedido: vendedor do pedido existente foi sobrescrito';
  end if;

  -- 13) Cliente com singu_empresa_id excluido nao trava o evento de contato
  update public.clients set deleted_at = now() where id = v_cli_excluido;
  insert into public.evento_inbox (evento_id, tipo, origem, ocorrido_em, ids, dados)
  values ('00000000-0000-4000-8000-0000000000ea', 'contato.alterado', 'singu', now(),
          jsonb_build_object('singu_empresa_id', 'emp-ficticia-excluida'),
          jsonb_build_object('singu_contato_id', 'ctt-excluido'));
  v_res := public.eventos_tratador_do_sistema('00000000-0000-4000-8000-0000000000ea'::uuid);
  if (v_res->>'contato') = 'aplicado' then
    raise exception 'contato: evento aplicou contato em cliente excluido';
  end if;

  raise notice 'CARTEIRA_DO_SINGU_OK';
END;
$t$;

rollback;
