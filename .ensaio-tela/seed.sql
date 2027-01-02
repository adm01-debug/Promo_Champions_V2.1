INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-00000000c0a1', 'vendedor.a.e491@teste.invalid', '{"name":"Vendedor A"}'),
  ('00000000-0000-4000-8000-00000000c0b2', 'vendedor.b.e491@teste.invalid', '{"name":"Vendedor B"}'),
  ('00000000-0000-4000-8000-00000000c0c3', 'gestor.e491@teste.invalid', '{"name":"Gestor"}');

INSERT INTO public.salespeople (id, name, email, auth_user_id, eh_teste, is_active) VALUES
  ('00000000-0000-4000-8000-00000000e4a1', 'Vendedor A', 'vendedor.a.e491@teste.invalid', '00000000-0000-4000-8000-00000000c0a1', false, false),
  ('00000000-0000-4000-8000-00000000e4b2', 'Vendedor B', 'vendedor.b.e491@teste.invalid', '00000000-0000-4000-8000-00000000c0b2', false, false);
INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-4000-8000-00000000c0c3', 'manager');

INSERT INTO public.orders (id, user_id, order_number, status, salesperson_id, eh_teste) VALUES
  ('00000000-0000-4000-8000-00000000e4f1', '00000000-0000-4000-8000-00000000c0a1', 'TESTE-E491-1', 'confirmed', '00000000-0000-4000-8000-00000000e4a1', false),
  ('00000000-0000-4000-8000-00000000e4f2', '00000000-0000-4000-8000-00000000c0b2', 'TESTE-E491-2', 'confirmed', '00000000-0000-4000-8000-00000000e4b2', false);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES
  ('00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-00000000e4f1', 'Caneca ficticia', 5, 10),
  ('00000000-0000-4000-8000-0000000001a2', '00000000-0000-4000-8000-00000000e4f1', 'Camiseta ficticia', 3, 20),
  ('00000000-0000-4000-8000-0000000001b1', '00000000-0000-4000-8000-00000000e4f2', 'Bone ficticio', 2, 15);

-- pedidos de teste so aparecem para quem ve demonstracao: a suite liga a demonstracao
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-00000000c0d4', 'vendedor.d.e491@ficticio.invalid', '{"name":"Vendedor D"}');
INSERT INTO public.salespeople (id, name, email, auth_user_id, eh_teste, is_active) VALUES
  ('00000000-0000-4000-8000-00000000e4d4', 'Vendedor D', 'vendedor.d.e491@ficticio.invalid', '00000000-0000-4000-8000-00000000c0d4', false, false);
INSERT INTO public.orders (id, user_id, order_number, status, salesperson_id, eh_teste) VALUES
  ('00000000-0000-4000-8000-00000000e4f3', '00000000-0000-4000-8000-00000000c0d4', 'ENSAIO-E491-3', 'confirmed', '00000000-0000-4000-8000-00000000e4d4', false);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  ('00000000-0000-4000-8000-0000000001c1', '00000000-0000-4000-8000-00000000e4f3', 'Squeeze ficticio', 4, 10, false),
  ('00000000-0000-4000-8000-0000000001c9', '00000000-0000-4000-8000-00000000e4f3', 'Frete', 1, 30, false);

SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0d4');
CREATE TEMP TABLE r_env AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001c1","quantidade":4}]'::jsonb,
  'Estampa saiu errada em todas as pecas', 'envio-e491-ficticio-e001', 'erro_gravacao', false);
DO $$
BEGIN
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'troca',
      '[{"item_id":"00000000-0000-4000-8000-0000000001c1","quantidade":1}]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-e002', 'outro');
    RAISE EXCEPTION 'FALHOU SOMA: mesma peca em dois casos';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%QUANTIDADE_JA_EM_CASO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'troca',
      '[{"item_id":"00000000-0000-4000-8000-0000000001c9","quantidade":1}]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-e003', 'outro');
    RAISE EXCEPTION 'FALHOU FRETE: linha de frete aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'troca',
      '[]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-0001', 'outro');
    RAISE EXCEPTION 'FALHOU CHAVE: chave de outro pedido devolveu o caso';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%CHAVE_EM_USO%' THEN RAISE; END IF; END;
END $$;

RESET ROLE;
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_env); o record; n INT;
BEGIN
  SELECT * INTO o FROM public.outbox WHERE tipo = 'devolucao.solicitada' AND chave_unica = 'devolucao:' || cid || ':solicitada';
  IF o.evento_id IS NULL THEN RAISE EXCEPTION 'FALHOU ENVIO: nada na caixa de saida'; END IF;
  IF NOT (o.dados->>'total')::boolean OR NOT (o.dados->>'coletar')::boolean OR o.dados->>'motivo_codigo' <> 'erro_gravacao'
     OR o.dados ? 'motivo' OR o.ids->>'champions_devolucao_id' <> cid::text THEN
    RAISE EXCEPTION 'FALHOU ENVIO: conteudo %', o.dados; END IF;
  SELECT count(*) INTO n FROM public.outbox_entregas WHERE evento_id = o.evento_id AND destino LIKE 'sim-%';
  IF n <> 4 THEN RAISE EXCEPTION 'FALHOU ENVIO: % entregas aos destinos simulados', n; END IF;
  SELECT count(*) INTO n FROM public.outbox WHERE tipo = 'devolucao.solicitada';
  IF n <> 1 THEN RAISE EXCEPTION 'FALHOU ENVIO: % eventos (caso de teste ou recusado nao publica)', n; END IF;
END $$;
\echo EVENTO_SOLICITADA
SELECT jsonb_build_object('ids', ids, 'dados', dados) FROM public.outbox WHERE tipo = 'devolucao.solicitada';

-- o estoque (simulado) responde: primeiro uma parte, depois o resto
CREATE FUNCTION pg_temp.estoque_recebeu(_evento uuid, _recebimento text, _toda boolean, _qtd int) RETURNS void LANGUAGE sql AS $$
  SELECT public.eventos_receber(_evento, 'devolucao.recebida', 'estoki_v2', now(),
    jsonb_build_object('champions_devolucao_id', (SELECT caso_id FROM r_env), 'champions_pedido_id', '00000000-0000-4000-8000-00000000e4f3',
                       'estoki_recebimento_id', _recebimento),
    jsonb_build_object('recebida_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'completa', _toda,
      'itens', jsonb_build_array(jsonb_build_object('champions_item_id', '00000000-0000-4000-8000-0000000001c1',
                                                    'quantidade_recebida', _qtd, 'condicao', 'erro_gravacao'))));
$$;
SELECT pg_temp.estoque_recebeu('00000000-0000-4000-8000-00000000ee01', 'REC-1', false, 1);
DO $$
BEGIN
  IF (SELECT situacao FROM public.devolucao_frente WHERE caso_id = (SELECT caso_id FROM r_env) AND frente = 'logistica') <> 'em_andamento' THEN
    RAISE EXCEPTION 'FALHOU RETORNO parcial: %', (SELECT string_agg(erro, ' | ') FROM public.evento_inbox_erros); END IF;
END $$;

-- aviso de devolucao que o Champions nao conhece: aceito como aviso do pedido, sem erro e sem mexer em caso
SELECT public.eventos_receber('00000000-0000-4000-8000-00000000ee09', 'devolucao.recebida', 'estoki_v2', now(),
  '{"champions_devolucao_id":"nao-e-um-caso","champions_pedido_id":"00000000-0000-4000-8000-00000000e4f3","estoki_recebimento_id":"REC-9"}'::jsonb,
  jsonb_build_object('recebida_em', '2027-01-01T10:00:00Z', 'completa', true, 'itens',
    '[{"champions_item_id":"00000000-0000-4000-8000-0000000001c1","quantidade_recebida":4,"condicao":"boa"}]'::jsonb));
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.evento_inbox_erros WHERE evento_id = '00000000-0000-4000-8000-00000000ee09') THEN
    RAISE EXCEPTION 'FALHOU RETORNO desconhecido: virou erro'; END IF;
  IF (SELECT situacao FROM public.devolucao_frente WHERE caso_id = (SELECT caso_id FROM r_env) AND frente = 'logistica') <> 'em_andamento' THEN
    RAISE EXCEPTION 'FALHOU RETORNO desconhecido: mexeu no caso'; END IF;
END $$;

-- o vendedor encerra as outras duas: reposicao nao se aplica, nota concluida
SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0d4');
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_env);
BEGIN
  PERFORM public.devolucao_mudar_situacao(cid, 'reposicao', 'cancelada', 1, 'Cliente nao quer reposicao');
  PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'em_andamento', 1, NULL);
  PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'concluida', 2, NULL);
END $$;
RESET ROLE;
SELECT pg_temp.estoque_recebeu('00000000-0000-4000-8000-00000000ee02', 'REC-2', true, 3);
SELECT pg_temp.estoque_recebeu('00000000-0000-4000-8000-00000000ee02', 'REC-2', true, 3);

SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0d4');
DO $$
DECLARE c record; cid UUID := (SELECT caso_id FROM r_env);
BEGIN
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'concluida' OR c.desfecho <> 'resolvida' THEN RAISE EXCEPTION 'FALHOU DESFECHO RETORNO: % / %', c.situacao, c.desfecho; END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(c.historico) h WHERE h->>'observacao' LIKE 'Estoque recebeu%') <> 2 THEN
    RAISE EXCEPTION 'FALHOU RETORNO: historico do estoque %', c.historico; END IF;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001c1","quantidade":1}]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-e004', 'outro');
    RAISE EXCEPTION 'FALHOU SOMA: devolveu de novo o que ja voltou';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%QUANTIDADE_JA_EM_CASO%' THEN RAISE; END IF; END;
END $$;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.devolucao_detalhar((SELECT caso_id FROM r_env))) THEN
    RAISE EXCEPTION 'FALHOU C: outro vendedor viu o caso'; END IF;
END $$;

-- ================================================================== falha num encaminhamento: nada fica gravado
RESET ROLE;
CREATE FUNCTION pg_temp.falha_na_nota() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'falha simulada na frente nota'; END $$;
CREATE TRIGGER t_falha_simulada BEFORE INSERT ON public.devolucao_frente
  FOR EACH ROW WHEN (NEW.frente = 'nota') EXECUTE FUNCTION pg_temp.falha_na_nota();
CREATE TEMP TABLE antes AS SELECT (SELECT count(*) FROM public.devolucao_caso) c, (SELECT count(*) FROM public.devolucao_item) i,
  (SELECT count(*) FROM public.devolucao_frente) f, (SELECT count(*) FROM public.outbox WHERE tipo = 'devolucao.solicitada') o;
SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
DO $$
BEGIN
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a2","quantidade":0}]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-f000', 'outro');
    RAISE EXCEPTION 'FALHOU ATOMICO: quantidade zero aceita';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, 'Motivo valido qualquer', 'envio-e491-ficticio-f001', 'outro');
    RAISE EXCEPTION 'FALHOU ATOMICO: abriu sem a frente nota';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM NOT LIKE '%falha simulada%' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT (c, i, f, o) FROM antes) IS DISTINCT FROM (SELECT ((SELECT count(*) FROM public.devolucao_caso), (SELECT count(*) FROM public.devolucao_item),
       (SELECT count(*) FROM public.devolucao_frente), (SELECT count(*) FROM public.outbox WHERE tipo = 'devolucao.solicitada'))) THEN
    RAISE EXCEPTION 'FALHOU ATOMICO: sobrou registro pela metade'; END IF;
END $$;
DROP TRIGGER t_falha_simulada ON public.devolucao_frente;
\echo E491_OK

ROLLBACK;
