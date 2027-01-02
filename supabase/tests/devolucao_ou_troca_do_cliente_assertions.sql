-- E491: devolucao ou troca do cliente. Roda num banco descartavel, inteiro em uma transacao,
-- com dados ficticios, e desfaz tudo ao fim (ROLLBACK). Sem saida de ERRO/FALHOU e exit 0 = passou.
\set ON_ERROR_STOP 1
BEGIN;

INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-00000000c0a1', 'vendedor.a.e491@teste.invalid', '{"name":"Vendedor A"}'),
  ('00000000-0000-4000-8000-00000000c0b2', 'vendedor.b.e491@teste.invalid', '{"name":"Vendedor B"}'),
  ('00000000-0000-4000-8000-00000000c0c3', 'gestor.e491@teste.invalid', '{"name":"Gestor"}');

INSERT INTO public.salespeople (id, name, email, auth_user_id, eh_teste, is_active) VALUES
  ('00000000-0000-4000-8000-00000000e4a1', 'Vendedor A', 'vendedor.a.e491@teste.invalid', '00000000-0000-4000-8000-00000000c0a1', true, true),
  ('00000000-0000-4000-8000-00000000e4b2', 'Vendedor B', 'vendedor.b.e491@teste.invalid', '00000000-0000-4000-8000-00000000c0b2', true, true);
INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-4000-8000-00000000c0c3', 'manager');

INSERT INTO public.orders (id, user_id, order_number, status, salesperson_id, eh_teste) VALUES
  ('00000000-0000-4000-8000-00000000e4f1', '00000000-0000-4000-8000-00000000c0a1', 'TESTE-E491-1', 'confirmed', '00000000-0000-4000-8000-00000000e4a1', true),
  ('00000000-0000-4000-8000-00000000e4f2', '00000000-0000-4000-8000-00000000c0b2', 'TESTE-E491-2', 'confirmed', '00000000-0000-4000-8000-00000000e4b2', true);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price) VALUES
  ('00000000-0000-4000-8000-0000000001a1', '00000000-0000-4000-8000-00000000e4f1', 'Caneca ficticia', 5, 10),
  ('00000000-0000-4000-8000-0000000001a2', '00000000-0000-4000-8000-00000000e4f1', 'Camiseta ficticia', 3, 20),
  ('00000000-0000-4000-8000-0000000001b1', '00000000-0000-4000-8000-00000000e4f2', 'Bone ficticio', 2, 15);

-- pedidos de teste so aparecem para quem ve demonstracao: a suite liga a demonstracao
SELECT set_config('app.eh_demonstracao_ligada', '', false);
CREATE FUNCTION pg_temp.como(_user uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', _user, 'role', 'authenticated')::text, false);
  SELECT set_config('request.jwt.claim.role', 'authenticated', false);
$$;
SET LOCAL ROLE authenticated;

-- ================================================================== A: vendedor A abre devolucao
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
CREATE TEMP TABLE r_abrir AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":2}]'::jsonb,
  'Cliente disse que a estampa saiu errada', 'envio-e491-ficticio-0001', 'outro');
DO $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM r_abrir;
  IF c.ja_existia THEN RAISE EXCEPTION 'FALHOU A: ja_existia deveria ser false'; END IF;
  IF c.situacao <> 'aberta' THEN RAISE EXCEPTION 'FALHOU A: situacao %', c.situacao; END IF;
  IF (SELECT jsonb_array_length(c.frentes)) <> 3
     OR NOT (SELECT bool_and(e->>'frente' IN ('logistica','nota','reposicao') AND e->>'situacao' = 'pendente') FROM jsonb_array_elements(c.frentes) e) THEN
    RAISE EXCEPTION 'FALHOU A: tres frentes pendentes esperadas, veio %', c.frentes;
  END IF;
  IF c.numero <> 'TESTE-E491-1' OR c.vendedor <> 'Vendedor A' THEN RAISE EXCEPTION 'FALHOU A: vinculo pedido/vendedor'; END IF;
  IF (c.itens->0->>'quantidade')::int <> 2 THEN RAISE EXCEPTION 'FALHOU A: item/quantidade'; END IF;
  IF c.historico->0->>'para' <> 'aberta' THEN RAISE EXCEPTION 'FALHOU A: historico inicial'; END IF;
END $$;

-- ================================================================== repetido: mesmo envio devolve o mesmo caso
CREATE TEMP TABLE r_rep AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":2}]'::jsonb,
  'Cliente disse que a estampa saiu errada', 'envio-e491-ficticio-0001', 'outro');
DO $$
DECLARE a UUID; b UUID; n INT;
BEGIN
  SELECT caso_id INTO a FROM r_abrir; SELECT caso_id INTO b FROM r_rep;
  IF a <> b THEN RAISE EXCEPTION 'FALHOU REPETIDO: dois casos criados'; END IF;
  IF NOT (SELECT ja_existia FROM r_rep) THEN RAISE EXCEPTION 'FALHOU REPETIDO: ja_existia=false'; END IF;
  SELECT count(*) INTO n FROM public.devolucao_caso WHERE order_id = '00000000-0000-4000-8000-00000000e4f1';
  IF n <> 1 THEN RAISE EXCEPTION 'FALHOU REPETIDO: % casos', n; END IF;
END $$;

-- ================================================================== B: vendedor A abre troca (limite igual ao pedido e aceito)
CREATE TEMP TABLE r_troca AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'troca',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a2","quantidade":3}]'::jsonb,
  'Tamanho trocado, cliente pediu troca', 'envio-e491-ficticio-0002', 'outro');
DO $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM r_troca;
  IF c.tipo <> 'troca' OR (SELECT jsonb_array_length(c.frentes)) <> 3 THEN RAISE EXCEPTION 'FALHOU B: troca sem 3 frentes'; END IF;
  IF (c.itens->0->>'quantidade')::int <> 3 THEN RAISE EXCEPTION 'FALHOU B: limite igual ao pedido deveria aceitar'; END IF;
END $$;

-- ================================================================== limites, vazio, duplicado aberto (recusados pela causa certa)
DO $$
BEGIN
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":6}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0003', 'outro');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade acima do pedido aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":0}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0004', 'outro');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade zero aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":-1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0005', 'outro');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade negativa aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1},{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb,
      'Motivo qualquer valido', 'envio-e491-ficticio-0006', 'outro');
    RAISE EXCEPTION 'FALHOU LIMITE: item repetido aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001b1","quantidade":1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0010', 'outro');
    RAISE EXCEPTION 'FALHOU LIMITE: item de outro pedido aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0007', 'outro');
    RAISE EXCEPTION 'FALHOU VAZIO: sem item aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITENS_OBRIGATORIOS%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, '   ', 'envio-e491-ficticio-0008', 'outro');
    RAISE EXCEPTION 'FALHOU VAZIO: sem motivo aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%MOTIVO_OBRIGATORIO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0009', 'outro');
    RAISE EXCEPTION 'FALHOU DUPLICADO ABERTO: segundo caso do mesmo tipo aceito';
  EXCEPTION WHEN unique_violation THEN IF SQLERRM NOT LIKE '%CASO_ABERTO%' THEN RAISE; END IF; END;
END $$;

-- ================================================================== C: outro vendedor (B) nao ve nem altera
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
DECLARE n INT; cid UUID := (SELECT caso_id FROM r_abrir);
BEGIN
  SELECT count(*) INTO n FROM public.devolucao_listar(NULL);
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: vendedor B viu % caso(s) de A', n; END IF;
  SELECT count(*) INTO n FROM public.devolucao_detalhar(cid);
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: vendedor B detalhou o caso de A'; END IF;
  SELECT count(*) INTO n FROM public.devolucao_caso;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: RLS deixou ver % caso(s) de A', n; END IF;
  SELECT count(*) INTO n FROM public.devolucao_frente;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: RLS deixou ver frentes de A'; END IF;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-b001', 'outro');
    RAISE EXCEPTION 'FALHOU C: vendedor B abriu caso em pedido de A';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN IF SQLERRM NOT LIKE '%PEDIDO_NAO_ENCONTRADO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'logistica', 'em_andamento', 1, 'Tentativa de B');
    RAISE EXCEPTION 'FALHOU C: vendedor B alterou caso de A';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN IF SQLERRM NOT LIKE '%CASO_NAO_ENCONTRADO%' THEN RAISE; END IF; END;
END $$;

-- ================================================================== desfecho: A percorre as 3 frentes ate o fim
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_abrir); f RECORD; r jsonb; c RECORD;
BEGIN
  FOR f IN SELECT frente, versao FROM public.devolucao_frente WHERE caso_id = cid ORDER BY frente LOOP
    r := public.devolucao_mudar_situacao(cid, f.frente, 'em_andamento', 1, 'Frente iniciada');
    IF (r->>'versao')::int <> 2 THEN RAISE EXCEPTION 'FALHOU DESFECHO: versao nao subiu'; END IF;
    r := public.devolucao_mudar_situacao(cid, f.frente, 'concluida', 2, 'Frente concluida');
    IF r->>'situacao' <> 'concluida' THEN RAISE EXCEPTION 'FALHOU DESFECHO: frente % nao concluiu', f.frente; END IF;
  END LOOP;
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'concluida' OR c.desfecho <> 'resolvida' THEN RAISE EXCEPTION 'FALHOU DESFECHO: caso % / %', c.situacao, c.desfecho; END IF;
  IF c.encerrado_em IS NULL THEN RAISE EXCEPTION 'FALHOU DESFECHO: sem encerrado_em'; END IF;
  IF c.posso_mudar THEN RAISE EXCEPTION 'FALHOU DESFECHO: caso encerrado ainda permite mudar'; END IF;
  IF (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL) <> 6 THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico de frentes com % linhas, esperado 6',
      (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL); END IF;
  IF (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NULL
        AND COALESCE(de_situacao, '') = '' AND para_situacao = 'aberta') <> 1
     OR (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NULL AND para_situacao = 'concluida') <> 1 THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico sem linha de abertura ou de conclusao'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL AND (de_situacao IS NULL OR quem IS NULL)) THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico sem de/quem'; END IF;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'em_andamento', 3, 'Depois de encerrado');
    RAISE EXCEPTION 'FALHOU DESFECHO: aceitou mudar caso encerrado';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%CASO_ENCERRADO%' THEN RAISE; END IF; END;
END $$;

-- ================================================================== concorrencia: duas mudancas na mesma versao
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_troca); ok INT := 0; recusou INT := 0; r jsonb;
BEGIN
    FOR i IN 1..2 LOOP
    BEGIN
      r := public.devolucao_mudar_situacao(cid, 'logistica', 'em_andamento', 1, 'Mudanca ' || i);
      ok := ok + 1;
    EXCEPTION WHEN serialization_failure THEN
      IF SQLERRM NOT LIKE '%DESATUALIZADO%' THEN RAISE; END IF;
      recusou := recusou + 1;
    END;
  END LOOP;
  IF ok <> 1 OR recusou <> 1 THEN RAISE EXCEPTION 'FALHOU CONCORRENCIA: ok=% recusou=%', ok, recusou; END IF;
END $$;

-- ================================================================== gestor ve todos e encerra por cancelamento
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0c3');
DO $$
DECLARE n INT; cid UUID := (SELECT caso_id FROM r_troca); v INT; c RECORD; r jsonb;
BEGIN
  SELECT count(*) INTO n FROM public.devolucao_listar(NULL);
  IF n < 2 THEN RAISE EXCEPTION 'FALHOU GESTOR: viu so % casos', n; END IF;
  -- cancelar uma frente nao cancela as outras
  r := public.devolucao_mudar_situacao(cid, 'nota', 'cancelada', 1, 'Nao precisa de nota');
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'em_andamento' THEN RAISE EXCEPTION 'FALHOU CANCELAMENTO: caso %', c.situacao; END IF;
  IF (SELECT count(*) FROM public.devolucao_frente WHERE caso_id = cid AND situacao IN ('pendente','em_andamento')) <> 2 THEN
    RAISE EXCEPTION 'FALHOU CANCELAMENTO: outras frentes mudaram'; END IF;
  -- as tres canceladas: o caso fecha como cancelado
  r := public.devolucao_mudar_situacao(cid, 'reposicao', 'cancelada', 1, NULL);
  r := public.devolucao_mudar_situacao(cid, 'logistica', 'cancelada', 2, 'Cliente desistiu da troca');
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'cancelada' OR c.desfecho <> 'cancelada' OR c.encerrado_em IS NULL THEN
    RAISE EXCEPTION 'FALHOU CANCELAMENTO: % / %', c.situacao, c.desfecho; END IF;
END $$;

-- passagens invalidas e recusa sem sessao ficam no bloco do caso recem aberto (r_abrir2), no fim da suite

-- ================================================================== caso cancelado (pelo gestor) libera a abertura de outro caso do mesmo tipo
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
DECLARE r record;
BEGIN
  -- o caso anterior do pedido e4f1 esta concluido; o pedido e4f2 recebe novo caso depois do cancelamento
  SELECT * INTO r FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f2', 'troca',
    '[{"item_id":"00000000-0000-4000-8000-0000000001b1","quantidade":1}]'::jsonb,
    'Cliente pediu troca apos cancelar anterior', 'envio-e491-ficticio-g001', 'outro');
  IF r.ja_existia THEN RAISE EXCEPTION 'FALHOU REABERTURA: devolveu caso antigo'; END IF;
  IF r.tipo <> 'troca' THEN RAISE EXCEPTION 'FALHOU REABERTURA: tipo %', r.tipo; END IF;
END $$;

SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
CREATE TEMP TABLE r_abrir2 AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f2', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001b1","quantidade":1}]'::jsonb,
  'Item saiu com defeito, cliente devolveu', 'envio-e491-ficticio-g002', 'outro');
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');

-- ================================================================== passagem invalida num caso aberto (vendedor B dono do pedido e4f2)
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
DECLARE cid UUID := (SELECT id FROM public.devolucao_caso WHERE chave_envio = 'envio-e491-ficticio-g002'); r jsonb;
BEGIN
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'concluida', 1, 'Pula etapa');
    RAISE EXCEPTION 'FALHOU PASSAGEM: pendente foi direto para concluida';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%PASSAGEM_INVALIDA%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'inexistente', 'em_andamento', 1, 'Frente que nao existe');
    RAISE EXCEPTION 'FALHOU PASSAGEM: frente desconhecida aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%FRENTE_INVALIDA%' THEN RAISE; END IF; END;
  r := public.devolucao_mudar_situacao(cid, 'nota', 'em_andamento', 1, 'Frente iniciada pelo vendedor');
  IF (r->>'versao')::int <> 2 THEN RAISE EXCEPTION 'FALHOU VERSOES: versao nao subiu'; END IF;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'concluida', 1, 'Versao velha');
    RAISE EXCEPTION 'FALHOU VERSOES: versao antiga aceita';
  EXCEPTION WHEN serialization_failure THEN IF SQLERRM NOT LIKE '%DESATUALIZADO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'pendente', 2, 'Volta etapa');
    RAISE EXCEPTION 'FALHOU PASSAGEM: em_andamento voltou para pendente';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%PASSAGEM_INVALIDA%' THEN RAISE; END IF; END;
END $$;

-- ================================================================== D: sem sessao (anon) e recusado
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '', false);
DO $$
BEGIN
  BEGIN
    PERFORM * FROM public.devolucao_listar(NULL);
    RAISE EXCEPTION 'FALHOU SEM SESSAO: anon listou';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM * FROM public.devolucao_caso;
    RAISE EXCEPTION 'FALHOU SEM SESSAO: anon leu tabela';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao', '[]'::jsonb, 'xxxxxxxx', 'envio-e491-anon-01', 'outro');
    RAISE EXCEPTION 'FALHOU SEM SESSAO: anon abriu caso';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- ================================================================== E: falha ao gravar um encaminhamento nao deixa nada (transacao unica)
CREATE FUNCTION pg_temp.falha_reposicao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.frente = 'reposicao' THEN RAISE EXCEPTION '[FALHA_SIMULADA] queda ao gravar reposicao'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tg_falha_reposicao_test BEFORE INSERT ON public.devolucao_frente FOR EACH ROW EXECUTE FUNCTION pg_temp.falha_reposicao();
SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
BEGIN
  -- pedido e4f2 ja tem caso de devolucao aberto neste ponto: usa o pedido e4f1 (do vendedor A) e o bloco abaixo volta a sessao para A
  BEGIN
  EXCEPTION WHEN others THEN
    IF SQLERRM NOT LIKE '%PEDIDO_NAO_ENCONTRADO%' THEN RAISE; END IF;
  END;
END $$;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
DO $$
BEGIN
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'troca',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a2","quantidade":1}]'::jsonb, 'Teste de falha no meio', 'envio-e491-ficticio-f002', 'outro');
  EXCEPTION WHEN others THEN
    IF SQLERRM NOT LIKE '%FALHA_SIMULADA%' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;
DROP TRIGGER tg_falha_reposicao_test ON public.devolucao_frente;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.devolucao_caso WHERE chave_envio = 'envio-e491-ficticio-f001') THEN
    RAISE EXCEPTION 'FALHOU E: sobrou caso apos falha no meio'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_historico WHERE caso_id NOT IN (SELECT id FROM public.devolucao_caso)) THEN
    RAISE EXCEPTION 'FALHOU E: historico orfao'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_frente WHERE caso_id NOT IN (SELECT id FROM public.devolucao_caso)) THEN
    RAISE EXCEPTION 'FALHOU E: frente orfa'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_item WHERE caso_id NOT IN (SELECT id FROM public.devolucao_caso)) THEN
    RAISE EXCEPTION 'FALHOU E: item orfao'; END IF;
END $$;

-- ================================================================== F: permissoes de tabela
DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.devolucao_caso', 'INSERT') THEN
    RAISE EXCEPTION 'FALHOU F: authenticated com INSERT direto em devolucao_caso'; END IF;
  IF has_table_privilege('authenticated', 'public.devolucao_caso', 'UPDATE') THEN
    RAISE EXCEPTION 'FALHOU F: authenticated com UPDATE direto em devolucao_caso'; END IF;
  IF has_table_privilege('anon', 'public.devolucao_caso', 'SELECT') THEN
    RAISE EXCEPTION 'FALHOU F: anon le devolucao_caso'; END IF;
  IF has_function_privilege('anon', 'public.devolucao_listar(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU F: anon executa devolucao_listar'; END IF;
END $$;

\echo 'OK E491: devolucao/troca, 3 frentes, desfecho, cancelamento, concorrencia, outro vendedor, anon, falha no meio, permissoes'

-- ================================================================== ENCAMINHAMENTO e RETORNO: pedido que nao e de teste
-- Destinos SIMULADOS, ligados so dentro desta transacao (que termina em ROLLBACK).
RESET ROLE;
INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo, max_tentativas)
SELECT 'sim-' || n, 'https://placeholder.invalid/eventos-inbox', ARRAY['devolucao.solicitada'], 'PROMO_EVENTOS_ESTOKI', 'ativa', true, 1
  FROM unnest(ARRAY['estoki','loggi','supply','finance']) n;
-- sem sessao: com auth.uid() preenchido o banco nao aceita marcar a linha como frete
SELECT set_config('request.jwt.claims', '', false), set_config('request.jwt.claim.role', '', false);
-- vendedor D nao e marcado como teste: pedido de teste nao publica para outros sistemas
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-00000000c0d4', 'vendedor.d.e491@ficticio.invalid', '{"name":"Vendedor D"}');
INSERT INTO public.salespeople (id, name, email, auth_user_id, eh_teste, is_active) VALUES
  ('00000000-0000-4000-8000-00000000e4d4', 'Vendedor D', 'vendedor.d.e491@ficticio.invalid', '00000000-0000-4000-8000-00000000c0d4', false, true);
INSERT INTO public.orders (id, user_id, order_number, status, salesperson_id, eh_teste) VALUES
  ('00000000-0000-4000-8000-00000000e4f3', '00000000-0000-4000-8000-00000000c0d4', 'ENSAIO-E491-3', 'confirmed', '00000000-0000-4000-8000-00000000e4d4', false);
INSERT INTO public.order_items (id, order_id, product_name, quantity, unit_price, eh_frete) VALUES
  ('00000000-0000-4000-8000-0000000001c1', '00000000-0000-4000-8000-00000000e4f3', 'Squeeze ficticio', 4, 10, false),
  ('00000000-0000-4000-8000-0000000001c9', '00000000-0000-4000-8000-00000000e4f3', 'Frete', 1, 30, true);

SET LOCAL ROLE authenticated;
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0d4');
CREATE TEMP TABLE r_env AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f3', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001c1","quantidade":4}]'::jsonb,
  'Estampa saiu errada em todas as pecas', 'envio-e491-ficticio-e001', 'erro_gravacao', true);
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
