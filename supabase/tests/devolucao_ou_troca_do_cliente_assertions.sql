-- E491: devolucao ou troca do cliente. Roda num banco descartavel, inteiro em uma transacao,
-- com dados ficticios, e desfaz tudo ao fim (ROLLBACK). Sem saida de ERRO/FALHOU e exit 0 = passou.
\set ON_ERROR_STOP 1
BEGIN;

-- ------------------------------------------------------------------ dados ficticios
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

CREATE FUNCTION pg_temp.como(_user uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', _user, 'role', 'authenticated')::text, false);
$$;
SELECT set_config('app.eh_demonstracao_ligada', '', false);
SET LOCAL ROLE authenticated;

-- ------------------------------------------------------------------ A: vendedor A abre devolucao (normal)
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
CREATE TEMP TABLE r_abrir AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":2}]'::jsonb,
  'Cliente disse que a estampa saiu errada', 'envio-e491-ficticio-0001');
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
-- ------------------------------------------------------------------ Repetido: mesmo envio devolve o mesmo caso
CREATE TEMP TABLE r_rep AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":2}]'::jsonb,
  'Cliente disse que a estampa saiu errada', 'envio-e491-ficticio-0001');
DO $$
DECLARE a UUID; b UUID; n INT;
BEGIN
  SELECT caso_id INTO a FROM r_abrir; SELECT caso_id INTO b FROM r_rep;
  IF a <> b THEN RAISE EXCEPTION 'FALHOU REPETIDO: dois casos criados'; END IF;
  IF NOT (SELECT ja_existia FROM r_rep) THEN RAISE EXCEPTION 'FALHOU REPETIDO: ja_existia=false'; END IF;
  SELECT count(*) INTO n FROM public.devolucao_caso WHERE order_id = '00000000-0000-4000-8000-00000000e4f1';
  IF n <> 1 THEN RAISE EXCEPTION 'FALHOU REPETIDO: % casos', n; END IF;
END $$;

-- ------------------------------------------------------------------ B: vendedor A abre troca (normal, todas as frentes, limite = quantidade do pedido aceita)
CREATE TEMP TABLE r_troca AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'troca',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a2","quantidade":3}]'::jsonb,
  'Tamanho trocado, cliente pediu troca', 'envio-e491-ficticio-0002');
DO $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM r_troca;
  IF c.tipo <> 'troca' OR (SELECT jsonb_array_length(c.frentes)) <> 3 THEN RAISE EXCEPTION 'FALHOU B: troca sem 3 frentes'; END IF;
  IF (c.itens->0->>'quantidade')::int <> 3 THEN RAISE EXCEPTION 'FALHOU B: limite igual ao pedido deveria aceitar'; END IF;
END $$;

-- ------------------------------------------------------------------ Limites e vazio (recusados no banco)
DO $$
DECLARE err text;
BEGIN
  -- quantidade maior que a do pedido
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":6}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0003');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade acima do pedido aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  -- zero / negativa / item repetido / sem item
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":0}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0004');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade zero aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":-1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0005');
    RAISE EXCEPTION 'FALHOU LIMITE: quantidade negativa aceita';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1},{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb,
      'Motivo qualquer valido', 'envio-e491-ficticio-0006');
    RAISE EXCEPTION 'FALHOU LIMITE: item repetido aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITEM_INVALIDO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0007');
    RAISE EXCEPTION 'FALHOU VAZIO: sem item aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%ITENS_OBRIGATORIOS%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, '   ', 'envio-e491-ficticio-0008');
    RAISE EXCEPTION 'FALHOU VAZIO: sem motivo aceito';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%MOTIVO_OBRIGATORIO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-0009');
    -- ja existe caso aberto do mesmo tipo para o pedido
    RAISE EXCEPTION 'FALHOU DUPLICADO ABERTO: segundo caso aberto aceito';
  EXCEPTION WHEN unique_violation THEN IF SQLERRM NOT LIKE '%CASO_ABERTO%' THEN RAISE; END IF; END;
END $$;

-- ------------------------------------------------------------------ C: outro vendedor (B) nao ve nem altera
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
DO $$
DECLARE n INT; err text; cid UUID := (SELECT caso_id FROM r_abrir);
BEGIN
  SELECT count(*) INTO n FROM public.devolucao_listar(NULL);
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: vendedor B viu % caso(s) de A', n; END IF;
  SELECT count(*) INTO n FROM public.devolucao_detalhar(cid);
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: vendedor B detalhou o caso de A'; END IF;
  -- leitura direta das tabelas pela RLS
  SELECT count(*) INTO n FROM public.devolucao_caso;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: RLS deixou ver % caso(s) de A', n; END IF;
  SELECT count(*) INTO n FROM public.devolucao_frente;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU C: RLS deixou ver frentes de A'; END IF;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb, 'Motivo qualquer valido', 'envio-e491-ficticio-b001');
    RAISE EXCEPTION 'FALHOU C: vendedor B abriu caso em pedido de A';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN IF SQLERRM NOT LIKE '%PEDIDO_NAO_ENCONTRADO%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'logistica', 'em_andamento', 1, 'Tentativa de B');
    RAISE EXCEPTION 'FALHOU C: vendedor B alterou caso de A';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN IF SQLERRM NOT LIKE '%CASO_NAO_ENCONTRADO%' THEN RAISE; END IF; END;
END $$;

-- ------------------------------------------------------------------ Desfecho: A percorre as frentes ate o fim
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_abrir); f RECORD; v INT; r jsonb; err text; v_casa TEXT; c RECORD;
BEGIN
  -- avanca logistica, nota, reposicao: pendente -> em_andamento -> concluida
  FOR f IN SELECT frente, versao FROM public.devolucao_frente WHERE caso_id = cid ORDER BY frente LOOP
    v := f.versao;
    r := public.devolucao_mudar_situacao(cid, f.frente, 'em_andamento', v, 'Frente iniciada');
    IF (r->>'versao')::int <> v + 1 THEN RAISE EXCEPTION 'FALHOU DESFECHO: versao nao subiu'; END IF;
    r := public.devolucao_mudar_situacao(cid, f.frente, 'concluida', v + 1, 'Frente concluida');
    IF r->>'situacao' <> 'concluida' THEN RAISE EXCEPTION 'FALHOU DESFECHO: frente % nao concluiu', f.frente; END IF;
  END LOOP;
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'concluida' OR c.desfecho <> 'resolvida' THEN RAISE EXCEPTION 'FALHOU DESFECHO: caso % / %', c.situacao, c.desfecho; END IF;
  IF c.encerrado_em IS NULL THEN RAISE EXCEPTION 'FALHOU DESFECHO: sem encerrado_em'; END IF;
  -- historico: 1 abertura + 6 mudancas (3 frentes x 2); a conclusao do caso e registrada numa linha propria do caso
  IF (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL) <> 6 THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico de frentes com % linhas, esperado 6', (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL); END IF;
  IF (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NULL AND de_situacao IS NULL AND para_situacao = 'aberta') <> 1
     OR (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NULL AND para_situacao = 'concluida') <> 1 THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico sem linha de abertura ou de conclusao (% / %)',
      (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND de_situacao IS NULL),
      (SELECT count(*) FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NULL AND para_situacao = 'concluida'); END IF;
  -- cada linha diz quem mudou e de onde para onde
  IF EXISTS (SELECT 1 FROM public.devolucao_historico WHERE caso_id = cid AND frente IS NOT NULL AND (de_situacao IS NULL OR quem IS NULL)) THEN
    RAISE EXCEPTION 'FALHOU DESFECHO: historico sem de/quem'; END IF;
  -- passagem invalida e caso encerrado
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'pendente', 3, 'volta');
    RAISE EXCEPTION 'FALHOU DESFECHO: aceitou mudar caso encerrado';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%CASO_ENCERRADO%' THEN RAISE; END IF; END;
  -- concorrencia: versao desatualizada recusada
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'concluida', 1, 'antiga');
    RAISE EXCEPTION 'FALHOU CONCORRENCIA: versao antiga aceita';
  EXCEPTION WHEN serialization_failure THEN IF SQLERRM NOT LIKE '%DESATUALIZADO%' THEN RAISE; END IF; END;
END $$;
-- duas mudancas simultaneas na mesma frente (troca): a primeira vale, a segunda com a mesma versao recebe DESATUALIZADO
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_troca); v1 INT; ok INT := 0; recusou INT := 0; r jsonb;
BEGIN
  SELECT versao INTO v1 FROM public.devolucao_frente WHERE caso_id = cid AND frente = 'logistica';
  FOR i IN 1..2 LOOP
    BEGIN
      r := public.devolucao_mudar_situacao(cid, 'logistica', 'em_andamento', v1, 'Mudanca ' || i);
      ok := ok + 1;
    EXCEPTION WHEN serialization_failure THEN recusou := recusou + 1; END;
  END LOOP;
  IF ok <> 1 OR recusou <> 1 THEN RAISE EXCEPTION 'FALHOU CONCORRENCIA: ok=% recusou=%', ok, recusou; END IF;
END $$;

-- ------------------------------------------------------------------ Gestor ve todos e encerra por cancelamento
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c003');
DO $$
DECLARE n INT; cid UUID := (SELECT caso_id FROM r_troca); v INT; c RECORD; r jsonb;
BEGIN
  SELECT count(*) INTO n FROM public.devolucao_listar(NULL);
  RAISE EXCEPTION 'DIAG gestao=% role=% n=% ordens=% casos=% roles=%', public.is_admin_or_manager(auth.uid()), current_user,
    n, (SELECT count(*) FROM public.orders), (SELECT count(*) FROM public.devolucao_caso), (SELECT string_agg(role::text, ',') FROM public.user_roles);
  -- e o gestor ve o do vendedor B tambem (o r_g foi aberto pelo proprio gestor, entao conferimos pelo detalhe do caso de A)
  IF NOT EXISTS (SELECT 1 FROM public.devolucao_listar(NULL) l WHERE l.id = (SELECT caso_id FROM r_abrir)) THEN RAISE EXCEPTION 'FALHOU GESTOR: nao viu o caso do vendedor A'; END IF;
  SELECT versao INTO v FROM public.devolucao_frente WHERE caso_id = cid AND frente = 'nota' AND situacao = 'pendente';
  r := public.devolucao_mudar_situacao(cid, 'nota', 'cancelada', v, 'Cliente desistiu da troca');
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'cancelada' OR c.desfecho <> 'cancelada' THEN RAISE EXCEPTION 'FALHOU CANCELAMENTO: % / %', c.situacao, c.desfecho; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_frente WHERE caso_id = cid AND situacao IN ('pendente','em_andamento')) THEN
    RAISE EXCEPTION 'FALHOU CANCELAMENTO: sobrou frente aberta'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_historico WHERE caso_id = cid AND observacao LIKE 'Encerrado pela frente%' AND de_situacao NOT IN ('pendente','em_andamento')) THEN
    RAISE EXCEPTION 'FALHOU CANCELAMENTO: historico sem a situacao anterior real'; END IF;
END $$;

-- ------------------------------------------------------------------ D: sem sessao (anon) e recusado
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
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao', '[]'::jsonb, 'xxxxxxxx', 'envio-e491-anon-01');
    RAISE EXCEPTION 'FALHOU SEM SESSAO: anon abriu caso';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- ------------------------------------------------------------------ E: falha ao gravar um encaminhamento nao deixa nada (transacao unica)
-- Simula: trigger de falha na insercao da frente "reposicao"; nada do caso deve ficar gravado.
CREATE FUNCTION pg_temp.falha_reposicao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.frente = 'reposicao' THEN RAISE EXCEPTION '[FALHA_SIMULADA] queda ao gravar reposicao'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tg_falha_reposicao_test BEFORE INSERT ON public.devolucao_frente FOR EACH ROW EXECUTE FUNCTION pg_temp.falha_reposicao();
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0b2');
SET LOCAL ROLE authenticated;
DO $$
DECLARE antes INT; depois INT; err text; v_casos INT; v_frentes INT; v_hist INT;
BEGIN
  SELECT count(*) INTO antes FROM public.devolucao_caso;
  BEGIN
    PERFORM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f2', 'devolucao',
      '[{"item_id":"00000000-0000-4000-8000-0000000001b1","quantidade":1}]'::jsonb, 'Teste de falha no meio', 'envio-e491-ficticio-f001');
  EXCEPTION WHEN others THEN
    IF SQLERRM NOT LIKE '%FALHA_SIMULADA%' THEN RAISE; END IF;
    RAISE NOTICE 'falha simulada capturada como esperado';
  END;
  -- dentro da mesma transacao o savepoint do bloco reverteu; conferimos por tabela como superusuario depois
END $$;
RESET ROLE;
DROP TRIGGER tg_falha_reposicao_test ON public.devolucao_frente;
RESET ROLE;
SELECT count(*) AS casos_falha INTO TEMP TABLE t_falha FROM public.devolucao_caso WHERE chave_envio = 'envio-e491-ficticio-f001';
DO $$
DECLARE n INT;
BEGIN
  SELECT casos_falha INTO n FROM t_falha;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHOU E: sobrou % caso apos falha', n; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_historico WHERE caso_id NOT IN (SELECT id FROM public.devolucao_caso)) THEN
    RAISE EXCEPTION 'FALHOU E: historico orfao'; END IF;
  IF EXISTS (SELECT 1 FROM public.devolucao_frente WHERE caso_id NOT IN (SELECT id FROM public.devolucao_caso)) THEN
    RAISE EXCEPTION 'FALHOU E: frente orfa'; END IF;
END $$;

-- ------------------------------------------------------------------ F: permissoes de tabela (sem escrita direta; leitura pela RLS)
SELECT has_table_privilege('authenticated', 'public.devolucao_caso', 'INSERT') = false AS sem_insert,
       has_table_privilege('anon', 'public.devolucao_caso', 'SELECT') = false AS anon_sem_select
\gset
\if :sem_insert
\else
  \echo 'FALHOU F: authenticated com INSERT direto em devolucao_caso'
  SELECT 1/0;
\endif
\if :anon_sem_select
\else
  \echo 'FALHOU F: anon le devolucao_caso'
  SELECT 1/0;
\endif

-- ------------------------------------------------------------------ G: passagem invalida (voltar situacao) e recusada antes do encerramento
SELECT pg_temp.como('00000000-0000-4000-8000-00000000c0a1');
SET LOCAL ROLE authenticated;
CREATE TEMP TABLE r_g AS
SELECT * FROM public.devolucao_abrir('00000000-0000-4000-8000-00000000e4f1', 'devolucao',
  '[{"item_id":"00000000-0000-4000-8000-0000000001a1","quantidade":1}]'::jsonb,
  'Segundo caso apos o primeiro encerrado', 'envio-e491-ficticio-g001');
DO $$
DECLARE cid UUID := (SELECT caso_id FROM r_g); r jsonb; c record;
BEGIN
  r := public.devolucao_mudar_situacao(cid, 'nota', 'em_andamento', 1, 'Andando');
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'em_andamento', 2, 'Repetindo a mesma passagem');
    RAISE EXCEPTION 'FALHOU G: aceitou em_andamento para em_andamento';
  EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%PASSAGEM_INVALIDA%' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'concluida', 1, 'Versao velha');
    RAISE EXCEPTION 'FALHOU G: aceitou versao antiga';
  EXCEPTION WHEN serialization_failure THEN IF SQLERRM NOT LIKE '%DESATUALIZADO%' THEN RAISE; END IF; END;
  PERFORM public.devolucao_mudar_situacao(cid, 'nota', 'cancelada', 2, 'Cliente desistiu');
  SELECT * INTO c FROM public.devolucao_detalhar(cid);
  IF c.situacao <> 'cancelada' OR c.desfecho <> 'cancelada' OR c.posso_mudar THEN RAISE EXCEPTION 'FALHOU G: cancelamento ou posso_mudar'; END IF;
  -- caso cancelado libera nova abertura do mesmo tipo? deve permitir pois o antigo nao esta mais ativo
  r := public.devolucao_mudar_situacao(cid, 'logistica', 'em_andamento', 3, 'Depois de encerrado');
  RAISE EXCEPTION 'FALHOU G: mudou caso encerrado';
EXCEPTION WHEN check_violation THEN IF SQLERRM NOT LIKE '%CASO_ENCERRADO%' THEN RAISE; END IF; END;
$$;
RESET ROLE;

\echo 'OK E491: devolucao/troca, frentes, desfecho, concorrencia, outro vendedor, sem sessao, falha no meio'
ROLLBACK;
