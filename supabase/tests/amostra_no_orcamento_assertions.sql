-- E463: amostra por foto e amostra enviada no orcamento (migration 20270416000000).
-- Roda no banco descartavel (pg-descartavel) com o schema da main + a migration.
-- Cobre: registro, aprovacao do Diretor, recusa com motivo, limites como aviso,
-- integridade de item/quantidade, permissoes e cobranca bloqueada (Q037 sem regra).
BEGIN;
CREATE FUNCTION pg_temp.exige(ok boolean, o_que text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', o_que; END IF; END $$;
CREATE FUNCTION pg_temp.recusa(p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN RAISE EXCEPTION 'erro inesperado em [%]: %', p_sql, SQLERRM; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria recusar com %: %', p_trecho, p_sql;
END $$;
CREATE FUNCTION pg_temp.u(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e4630000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
CREATE FUNCTION pg_temp.o(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e4630000-0000-4000-8000-0000000001' || lpad(n::text, 2, '0'))::uuid $$;
CREATE FUNCTION pg_temp.i(n int) RETURNS uuid LANGUAGE sql AS $$ SELECT ('e4630000-0000-4000-8000-0000000002' || lpad(n::text, 2, '0'))::uuid $$;
CREATE FUNCTION pg_temp.item_repetido(p_tipo text, p_motivo text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM public.orcamento_amostra_registrar(pg_temp.o(10), p_tipo,
    ('[{"item_id":"' || pg_temp.i(1) || '","quantidade":60},{"item_id":"' || pg_temp.i(1) || '","quantidade":60}]')::jsonb, p_motivo);
  RETURN 'SEM_ERRO';
EXCEPTION WHEN OTHERS THEN
  RETURN SQLERRM;
END $$;
-- entra(n) = usuario logado como authenticated (RLS e grants de verdade).
CREATE FUNCTION pg_temp.entra(p uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN p IS NULL THEN '' ELSE json_build_object('sub', p, 'role', 'authenticated', 'aud', 'authenticated')::text END, true);
  PERFORM set_config('request.jwt.claim.sub', COALESCE(p::text, ''), true);
  PERFORM set_config('role', CASE WHEN p IS NULL THEN 'postgres' ELSE 'authenticated' END, true);
END $$;
CREATE FUNCTION pg_temp.registra(p_uid uuid, p_pedido int, p_tipo text, p_itens jsonb, p_motivo text, p_end integer DEFAULT 1) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE v uuid;
BEGIN
  PERFORM pg_temp.entra(p_uid);
  v := public.orcamento_amostra_registrar(pg_temp.o(p_pedido), p_tipo, p_itens, p_motivo, p_end);
  RETURN v;
END $$;
CREATE FUNCTION pg_temp.itens(p_pares text) RETURNS jsonb LANGUAGE sql AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object('item_id', pg_temp.i(split_part(x, ':', 1)::int),
    'quantidade', CASE WHEN split_part(x, ':', 2) ~ '^-?[0-9]+$' THEN to_jsonb((split_part(x, ':', 2))::int) ELSE to_jsonb(split_part(x, ':', 2)) END)), '[]'::jsonb)
    FROM unnest(string_to_array(p_pares, ',')) x $$;
CREATE FUNCTION pg_temp.id_de(p_motivo text) RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$ SELECT id FROM public.orcamento_amostra WHERE motivo = p_motivo $$;

RESET ROLE;
SELECT pg_temp.entra(NULL);
-- 1 vendedor dono do pedido 10, 2 Diretor (admin), 3 outro vendedor, 4 outro Diretor, 5 coordenador comercial
-- 6 gerente (manager), 7 sem cadastro de vendedor, 8 outro vendedor (id salespeople diferente do usuario)
INSERT INTO auth.users (id, email) SELECT pg_temp.u(n), 'amostra' || n || '@teste.local' FROM generate_series(1, 8) n;
INSERT INTO public.user_roles (user_id, role) VALUES
  (pg_temp.u(2), 'admin'), (pg_temp.u(4), 'admin'), (pg_temp.u(5), 'coordenador_comercial'), (pg_temp.u(6), 'manager');
-- vendedor 1: id de salespeople diferente do id de usuario (como no cadastro real)
INSERT INTO public.salespeople (id, name, auth_user_id) VALUES
  (pg_temp.u(21), 'Vendedor amostra', pg_temp.u(1)),
  (pg_temp.u(3), 'Outro vendedor', pg_temp.u(3)),
  (pg_temp.u(28), 'Vendedor do pedido sem dono', pg_temp.u(8));
INSERT INTO public.orders (id, order_number, status, salesperson_id, total) VALUES
  (pg_temp.o(15), 'AMOSTRA-15', 'pending', pg_temp.u(21), 1000),
  (pg_temp.o(16), 'AMOSTRA-16', 'pending', pg_temp.u(3), 500),
  (pg_temp.o(10), 'AMOSTRA-10', 'pending', pg_temp.u(21), 1000),
  (pg_temp.o(11), 'AMOSTRA-11', 'pending', pg_temp.u(3), 500),
  (pg_temp.o(12), 'AMOSTRA-12', 'pending', pg_temp.u(21), 500),
  (pg_temp.o(13), 'AMOSTRA-13', 'cancelled', pg_temp.u(21), 500);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  (pg_temp.i(1), pg_temp.o(10), 'Caneta', 100, 5, false),
  (pg_temp.i(2), pg_temp.o(10), 'Copo', 50, 10, false),
  (pg_temp.i(3), pg_temp.o(10), 'Frete', 1, 30, true),
  (pg_temp.i(4), pg_temp.o(11), 'Sacola', 80, 3, false),
  (pg_temp.i(5), pg_temp.o(12), 'Caneta', 100, 5, false),
  (pg_temp.i(6), pg_temp.o(13), 'Caneta', 100, 5, false),
  (pg_temp.i(7), pg_temp.o(16), 'Caneta', 100, 5, false);
UPDATE public.orders SET eh_teste = true WHERE id = pg_temp.o(12);

-- 1. Sem sessao ninguem registra.
SELECT pg_temp.entra(NULL);
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:2')), 'not_authenticated');

-- 2. Vendedor registra amostra por FOTO e amostra ENVIADA: as duas aguardam o Diretor.
SELECT pg_temp.registra(pg_temp.u(1), 10, 'foto', pg_temp.itens('1:2'), 'Cliente quer ver a cor');
SELECT pg_temp.registra(pg_temp.u(1), 10, 'enviada', pg_temp.itens('1:3,2:2'), 'Aprovacao de arte antes de produzir');
SELECT pg_temp.exige((SELECT count(*) = 2 AND bool_and(status = 'aguardando_aprovacao' AND solicitado_por = pg_temp.u(1)
    AND aprovado_por IS NULL AND aprovado_em IS NULL AND cobranca_status = 'pendente_regra')
  FROM public.orcamento_amostra WHERE order_id = pg_temp.o(10)), 'duas amostras aguardando o Diretor');

-- 3. Sem aprovacao do Diretor nao avanca e nao gera cobranca.
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('Aprovacao de arte antes de produzir')), 'SEM_APROVACAO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('Aprovacao de arte antes de produzir')), 'NAO_ENVIADA');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar_cobranca(%L, %L)$$, pg_temp.id_de('Aprovacao de arte antes de produzir'), pg_temp.u(9)), 'SEM_APROVACAO');

-- 4. Vendedor nao aprova a propria amostra; coordenador comercial tambem nao: so o Diretor.
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, true)$$, pg_temp.id_de('Cliente quer ver a cor')), 'SOMENTE_DIRETOR');
SELECT pg_temp.entra(pg_temp.u(5));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, true)$$, pg_temp.id_de('Cliente quer ver a cor')), 'SOMENTE_DIRETOR');
SELECT pg_temp.entra(pg_temp.u(6));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, true)$$, pg_temp.id_de('Cliente quer ver a cor')), 'SOMENTE_DIRETOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, false, 'nao pode')$$, pg_temp.id_de('Cliente quer ver a cor')), 'SOMENTE_DIRETOR');

-- 5. Diretor aprova: fica quem aprovou e quando; decidir de novo nao muda nada.
SELECT pg_temp.entra(pg_temp.u(2));
SELECT public.orcamento_amostra_decidir(pg_temp.id_de('Aprovacao de arte antes de produzir'), true);
SELECT pg_temp.exige((SELECT status = 'aprovada' AND aprovado_por = pg_temp.u(2) AND aprovado_em IS NOT NULL AND recusado_por IS NULL
  FROM public.orcamento_amostra WHERE motivo = 'Aprovacao de arte antes de produzir'), 'aprovada com quem e quando');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, true)$$, pg_temp.id_de('Aprovacao de arte antes de produzir')), 'JA_DECIDIDA');

-- 6. Recusa exige motivo; com motivo fica recusada e nao avanca.
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, false)$$, pg_temp.id_de('Cliente quer ver a cor')), 'MOTIVO_OBRIGATORIO');
SELECT public.orcamento_amostra_decidir(pg_temp.id_de('Cliente quer ver a cor'), false, 'cliente ja tem a peca');
SELECT pg_temp.exige((SELECT status = 'recusada' AND recusado_por = pg_temp.u(2) AND recusado_em IS NOT NULL
    AND motivo_recusa = 'cliente ja tem a peca' AND aprovado_por IS NULL
  FROM public.orcamento_amostra WHERE motivo = 'Cliente quer ver a cor'), 'recusada com motivo');
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('Cliente quer ver a cor')), 'JA_ENCAMINHADA');

-- 7. A amostra aprovada sai e conclui; quem registrou acompanha. Depois de enviada nao conclui de novo.
SELECT public.orcamento_amostra_iniciar_envio(pg_temp.id_de('Aprovacao de arte antes de produzir'));
SELECT pg_temp.exige((SELECT status = 'enviada' FROM public.orcamento_amostra WHERE motivo = 'Aprovacao de arte antes de produzir'), 'enviada');
SELECT public.orcamento_amostra_concluir(pg_temp.id_de('Aprovacao de arte antes de produzir'));
SELECT pg_temp.exige((SELECT status = 'concluida' FROM public.orcamento_amostra WHERE motivo = 'Aprovacao de arte antes de produzir'), 'concluida');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('Aprovacao de arte antes de produzir')), 'NAO_ENVIADA');

-- 8. Cobranca: a regra de cobranca do dono nao esta escrita (Q037); a funcao recusa em vez de inventar.
SELECT pg_temp.entra(pg_temp.u(2));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar_cobranca(%L, %L)$$, pg_temp.id_de('Aprovacao de arte antes de produzir'), pg_temp.u(9)), 'REGRA_DE_COBRANCA_PENDENTE');
SELECT pg_temp.exige((SELECT cobranca_status = 'pendente_regra' AND cobranca_id IS NULL
  FROM public.orcamento_amostra WHERE motivo = 'Aprovacao de arte antes de produzir'), 'nenhuma cobranca inventada');

-- 9. Limites 10 unidades / 3 enderecos (C21-35) sao AVISO e nao bloqueiam.
SELECT pg_temp.registra(pg_temp.u(1), 10, 'enviada', pg_temp.itens('1:4,2:6'), 'no limite exato', 3);
SELECT pg_temp.exige((SELECT aviso_limite IS NULL FROM public.orcamento_amostra WHERE motivo = 'no limite exato'), 'limite exato nao avisa');
SELECT pg_temp.registra(pg_temp.u(1), 10, 'enviada', pg_temp.itens('1:7,2:4'), 'passa das unidades', 1);
SELECT pg_temp.exige((SELECT aviso_limite = 'Acima de 10 unidades (limite a confirmar com o dono).' AND status = 'aguardando_aprovacao'
  FROM public.orcamento_amostra WHERE motivo = 'passa das unidades'), 'aviso de unidades nao bloqueia');
SELECT pg_temp.registra(pg_temp.u(1), 10, 'foto', pg_temp.itens('1:1'), 'passa dos enderecos', 4);
SELECT pg_temp.exige((SELECT aviso_limite = 'Acima de 3 enderecos de coleta (limite a confirmar com o dono).' AND status = 'aguardando_aprovacao'
  FROM public.orcamento_amostra WHERE motivo = 'passa dos enderecos'), 'aviso de enderecos nao bloqueia');

-- 10. Integridade: tipo, motivo, itens, quantidade, frete, item de outro pedido, pedido encerrado/inexistente/de teste.
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'brinde', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:1')), 'TIPO_INVALIDO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, '  ')$$, pg_temp.o(10), pg_temp.itens('1:1')), 'MOTIVO_OBRIGATORIO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', '[]'::jsonb, 'x')$$, pg_temp.o(10)), 'ITENS_OBRIGATORIOS');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x', 0)$$, pg_temp.o(10), pg_temp.itens('1:1')), 'ENDERECOS_INVALIDOS');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', '[{"item_id":"","quantidade":1}]'::jsonb, 'x')$$, pg_temp.o(10)), 'ITEM_OBRIGATORIO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('4:1')), 'ITEM_DE_OUTRO_PEDIDO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('3:1')), 'ITEM_INVALIDO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:0')), 'QUANTIDADE_INVALIDA');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:-1')), 'QUANTIDADE_INVALIDA');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:1.5')), 'QUANTIDADE_INVALIDA');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:101')), 'QUANTIDADE_ACIMA_DO_PEDIDO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', '[{"item_id": "%s", "quantidade": "dez"}]'::jsonb, 'x')$$, pg_temp.o(10), pg_temp.i(1)), 'QUANTIDADE_INVALIDA');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(13), pg_temp.itens('6:1')), 'PEDIDO_ENCERRADO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.u(99), pg_temp.itens('1:1')), 'PEDIDO_NAO_ENCONTRADO');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(12), pg_temp.itens('5:1')), 'PEDIDO_DE_TESTE');
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'x')$$, pg_temp.o(10), pg_temp.itens('1:1')), 'NAO_E_DO_VENDEDOR');

-- 11. Quem registrou nao aprova a propria amostra, mesmo sendo Diretor; outro Diretor aprova.
SELECT pg_temp.registra(pg_temp.u(2), 11, 'foto', pg_temp.itens('4:2'), 'Diretor pediu para outro Diretor decidir');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_decidir(%L, true)$$, pg_temp.id_de('Diretor pediu para outro Diretor decidir')), 'NAO_DECIDE_A_PROPRIA');
SELECT pg_temp.entra(pg_temp.u(4));
SELECT public.orcamento_amostra_decidir(pg_temp.id_de('Diretor pediu para outro Diretor decidir'), true);
SELECT pg_temp.exige((SELECT aprovado_por = pg_temp.u(4) FROM public.orcamento_amostra WHERE motivo = 'Diretor pediu para outro Diretor decidir'), 'outro Diretor aprova');

-- 12. Outro vendedor nao le nem acompanha a amostra do pedido alheio; o dono le. (A admins a policy libera de proposito.)
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_amostra WHERE order_id = pg_temp.o(10)), 'outro vendedor nao ve amostra do pedido do vendedor 1');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.orcamento_amostra WHERE order_id = pg_temp.o(11)), 'outro vendedor ve a amostra do proprio pedido');
-- amostra do pedido 10 (do vendedor 1) nao pode ser iniciada por outro vendedor.
SELECT pg_temp.entra(NULL);
INSERT INTO public.orcamento_amostra (order_id, tipo, itens, motivo, solicitado_por, status, aprovado_por, aprovado_em)
  VALUES (pg_temp.o(10), 'foto', pg_temp.itens('1:1'), 'reserva para teste de permissao', pg_temp.u(1), 'aprovada', pg_temp.u(2), now());
-- volta como vendedor 3 (ja logado) e tenta avancar a amostra do pedido 10
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('reserva para teste de permissao')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('reserva para teste de permissao')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.entra(NULL);
-- pedido 11: amostra do proprio vendedor 3, aprovada
INSERT INTO public.orcamento_amostra (order_id, tipo, itens, motivo, solicitado_por, status, aprovado_por, aprovado_em)
  SELECT pg_temp.o(11), 'foto', pg_temp.itens('4:1'), 'amostra do proprio vendedor 3', pg_temp.u(3), 'aprovada', pg_temp.u(2), now();
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.orcamento_amostra WHERE order_id = pg_temp.o(11)), 'vendedor 3 ve as duas do proprio pedido');
SELECT public.orcamento_amostra_iniciar_envio((SELECT id FROM public.orcamento_amostra WHERE motivo = 'amostra do proprio vendedor 3'));
SELECT pg_temp.exige((SELECT status = 'enviada' FROM public.orcamento_amostra WHERE motivo = 'amostra do proprio vendedor 3'), 'dono avanca a propria amostra');
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige((SELECT status = 'aprovada' FROM public.orcamento_amostra WHERE motivo = 'reserva para teste de permissao'), 'amostra do vendedor 1 intacta');
-- o vendedor 3 nao alcanca a amostra do vendedor 1 (a RLS esconde a linha dele)
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_amostra WHERE motivo = 'reserva para teste de permissao'), 'amostra do vendedor 1 escondida do vendedor 3');
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.exige((SELECT count(*) = 6 FROM public.orcamento_amostra WHERE order_id = pg_temp.o(10)), 'vendedor ve as amostras dos seus pedidos');
-- 15: AMOSTRA DO PEDIDO RESERVA PERTENCE AO VENDEDOR 1
SELECT pg_temp.entra(NULL);
INSERT INTO public.orcamento_amostra (order_id, tipo, itens, motivo, solicitado_por, status, aprovado_por, aprovado_em)
  VALUES (pg_temp.o(10), 'foto', pg_temp.itens('2:1'), 'trava de dono no envio', pg_temp.u(1), 'aprovada', pg_temp.u(2), now());
SELECT pg_temp.entra(pg_temp.u(7));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'sem cadastro')$$, pg_temp.o(16), pg_temp.itens('7:1')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.orcamento_amostra WHERE motivo = 'sem cadastro'), 'sem cadastro nao grava amostra');

-- 13. Pedido de teste: a gestao registra e aprova, mas a amostra some da visao comum (policy restritiva).
SELECT pg_temp.registra(pg_temp.u(2), 12, 'foto', pg_temp.itens('5:1'), 'amostra de pedido de teste');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.orcamento_amostra WHERE motivo = 'amostra de pedido de teste'), 'gestao ve a amostra do pedido de teste');
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.orcamento_amostra WHERE motivo = 'amostra de pedido de teste'), 'vendedor nao ve amostra de pedido de teste');

-- 14. Escrita direta e' bloqueada: so as funcoes escrevem; anonimo nao chama nada.
SELECT pg_temp.exige(NOT has_table_privilege('authenticated', 'public.orcamento_amostra', 'INSERT')
  AND NOT has_table_privilege('authenticated', 'public.orcamento_amostra', 'UPDATE')
  AND NOT has_table_privilege('authenticated', 'public.orcamento_amostra', 'DELETE')
  AND NOT has_table_privilege('anon', 'public.orcamento_amostra', 'SELECT'), 'grants da tabela');
-- Como authenticated (sem virar superusuario): o interno private nao e alcancavel direto.
SELECT pg_temp.recusa($$SELECT private.amostra_conferir_itens(pg_temp.o(10), '[]'::jsonb)$$, 'permission denied');
SELECT pg_temp.recusa($$SELECT private.amostra_aviso_limite('[]'::jsonb, 1)$$, 'permission denied');
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige(NOT has_function_privilege('anon', 'public.orcamento_amostra_registrar(uuid, text, jsonb, text, integer)', 'EXECUTE'), 'anonimo nao chama a funcao publica');
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM information_schema.column_privileges WHERE table_name = 'orcamento_amostra'
  AND grantee IN ('anon', 'authenticated') AND privilege_type IN ('INSERT', 'UPDATE', 'DELETE')), 'colunas sem escrita para authenticated');
SELECT pg_temp.recusa($$INSERT INTO public.orcamento_amostra (order_id, tipo, itens, motivo) SELECT order_id, tipo, itens, motivo FROM (SELECT * FROM public.orcamento_amostra LIMIT 1) x$$, 'permission denied');

-- 15. Usuario sem cadastro de vendedor, outro vendedor, item repetido e notificacao no usuario do vendedor.
-- 15.1 Usuario sem cadastro de vendedor NUNCA passa pela trava de dono (dono NULL nao autoriza).
SELECT pg_temp.entra(pg_temp.u(7));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'sem cadastro 2')$$, pg_temp.o(16), pg_temp.itens('7:1')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'enviada', %L, 'sem cadastro 3')$$, pg_temp.o(10), pg_temp.itens('1:1')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'sem cadastro 4')$$, pg_temp.o(15), pg_temp.itens('1:1')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.orcamento_amostra WHERE motivo LIKE 'sem cadastro%'), 'sem cadastro nao grava amostra');
-- 15.2 Outro vendedor tambem nao alcanca amostra do pedido alheio.
SELECT pg_temp.entra(pg_temp.u(8));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_registrar(%L, 'foto', %L, 'sem ser dono')$$, pg_temp.o(10), pg_temp.itens('1:1')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.orcamento_amostra WHERE motivo = 'sem ser dono'), 'outro vendedor nao grava amostra no pedido alheio');
-- 15.3 Gestor que nao e dono nem solicitante nao avanca amostra de outro.
SELECT pg_temp.entra(pg_temp.u(6));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.entra(pg_temp.u(5));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_iniciar_envio(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.entra(pg_temp.u(3));
SELECT pg_temp.recusa(format($$SELECT public.orcamento_amostra_concluir(%L)$$, pg_temp.id_de('trava de dono no envio')), 'NAO_E_DO_VENDEDOR');
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige((SELECT status = 'aprovada' FROM public.orcamento_amostra WHERE motivo = 'trava de dono no envio'), 'amostra do pedido 10 intacta');
-- 15.4 O dono (vendedor 1) avanca a propria amostra.
SELECT pg_temp.entra(pg_temp.u(1));
SELECT public.orcamento_amostra_iniciar_envio(pg_temp.id_de('trava de dono no envio'));
SELECT pg_temp.exige((SELECT status = 'enviada' FROM public.orcamento_amostra WHERE motivo = 'trava de dono no envio'), 'dono avanca a propria amostra');
-- 15.5 Item repetido no JSON: o mesmo item listado duas vezes e' barrado.
SELECT pg_temp.entra(pg_temp.u(1));
SELECT pg_temp.exige(position('ITEM_REPETIDO' IN pg_temp.item_repetido('foto', 'item repetido')) > 0, 'item repetido na amostra por foto e barrado');
SELECT pg_temp.exige(position('ITEM_REPETIDO' IN pg_temp.item_repetido('enviada', 'item repetido 2')) > 0, 'item repetido na amostra enviada e barrado');
SELECT pg_temp.entra(NULL);
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.orcamento_amostra WHERE motivo LIKE 'item repetido%'), 'item repetido nao grava amostra');
-- 15.6 A notificacao vai para o usuario do vendedor (auth.users), nao para o id de salespeople.
SELECT pg_temp.exige(NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id = pg_temp.u(21)), 'id de vendedor nao e user_id de notificacao');
SELECT pg_temp.exige((SELECT count(*) >= 1 FROM public.notifications n JOIN public.orcamento_amostra a ON a.id = (n.metadata->>'amostra_id')::uuid
  WHERE n.user_id = pg_temp.u(1) AND a.motivo = 'no limite exato' AND n.type = 'amostra'), 'notificacao no usuario do vendedor 1');
SELECT pg_temp.exige((SELECT count(*) = 0 FROM public.notifications n JOIN public.orcamento_amostra a ON a.id = (n.metadata->>'amostra_id')::uuid
  WHERE n.user_id = pg_temp.u(3) AND a.order_id = pg_temp.o(10)), 'notificacao do pedido do vendedor 1 nao vai para o vendedor 3');

ROLLBACK;
