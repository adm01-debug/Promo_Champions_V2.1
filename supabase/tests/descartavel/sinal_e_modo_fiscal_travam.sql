-- Etapa E378: o Financeiro decide sinal e modo fiscal; pedido sem sinal pago
-- nao entra em producao. Este teste mede COMPORTAMENTO, nao so o catalogo:
-- liga a trava no banco descartavel, insere pedidos e confere a recusa/aceite.
--
-- SO EM BANCO DESCARTAVEL (liga a trava e cria pedidos de teste).
--   psql <url> -f supabase/schema.sql          (duas passadas)
--   psql <url> -f supabase/migrations/20270406000000_sinal_e_modo_fiscal_travam_o_pedido.sql
--   psql <url> -v ON_ERROR_STOP=1 -f supabase/tests/descartavel/sinal_e_modo_fiscal_travam.sql
BEGIN;

CREATE FUNCTION pg_temp.deve_falhar(p_sql text, p_trecho text, p_rotulo text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho IN SQLERRM) = 0 THEN
      RAISE EXCEPTION '[%] erro inesperado: %', p_rotulo, SQLERRM;
    END IF;
    RETURN;
  END;
  RAISE EXCEPTION '[%] deveria ter sido recusado', p_rotulo;
END $$;

-- ---------------------------------------------------------------------
-- 0. A trava existe ligada? Aqui e o banco de teste: ligamos.
-- ---------------------------------------------------------------------
DO $t$
DECLARE
  v_valor jsonb;
BEGIN
  SELECT value INTO v_valor FROM public.app_config WHERE key = 'e378_trava_de_producao';
  IF v_valor IS NULL THEN
    RAISE EXCEPTION 'a chave e378_trava_de_producao nao existe';
  END IF;
  RAISE NOTICE '0 chave e378_trava_de_producao existe com valor %', v_valor;
END
$t$;

UPDATE public.app_config SET value = '"ligada"'::jsonb WHERE key = 'e378_trava_de_producao';

DO $t$
BEGIN
  IF NOT private.trava_de_producao_ligada() THEN
    RAISE EXCEPTION 'trava_de_producao_ligada() nao reconheceu o valor ligada';
  END IF;
  RAISE NOTICE '1 trava ligada: private.trava_de_producao_ligada() = true';
END
$t$;

-- ---------------------------------------------------------------------
-- 2. Chave desligada: pedido sem sinal pago entra em producao (comportamento antigo).
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid;
BEGIN
  UPDATE public.app_config SET value = '"desligada"'::jsonb WHERE key = 'e378_trava_de_producao';
  INSERT INTO public.orders (order_number, status) VALUES ('E378-SEM-TRAVA', 'preparing') RETURNING id INTO v_id;
  UPDATE public.orders SET status = 'preparing' WHERE id = v_id;
  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '2 chave desligada: pedido sem sinal pago e sem modo fiscal passou (comportamento antigo)';
END
$t$;

UPDATE public.app_config SET value = '"ligada"'::jsonb WHERE key = 'e378_trava_de_producao';

-- ---------------------------------------------------------------------
-- 3. Trava ligada: pedido sem sinal e sem modo fiscal e recusado (UPDATE).
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid; v_status text; v_pode text;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-SEM-SINAL', 'pending') RETURNING id INTO v_id;
  v_pode := public.pedido_pode_produzir(v_id);
  IF v_pode IS DISTINCT FROM 'modo_fiscal_sem_decisao' THEN
    RAISE EXCEPTION 'leitura do motivo esperava modo_fiscal_sem_decisao, veio %', v_pode;
  END IF;
  PERFORM pg_temp.deve_falhar(
    format('UPDATE public.orders SET status = ''preparing'' WHERE id = %L', v_id),
    '[PEDIDO_SEM_MODO_FISCAL]', '3 update sem modo fiscal');
  SELECT status INTO v_status FROM public.orders WHERE id = v_id;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'status mudou para % mesmo com a recusa', v_status;
  END IF;
  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '3 trava ligada: sem sinal e sem modo fiscal = recusado, status segue pending';
END
$t$;

-- ---------------------------------------------------------------------
-- 4. Sinal cobrado e nao pago: recusado mesmo com modo fiscal decidido.
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-SINAL-COBRADO', 'pending') RETURNING id INTO v_id;
  -- Pedido nasce sem sinal/modo fiscal (tg_orders_so_o_financeiro_define): eles entram depois.
  UPDATE public.orders SET sinal_valor = 500, modo_fiscal = 'venda_na_saida' WHERE id = v_id;
  PERFORM pg_temp.deve_falhar(
    format('UPDATE public.orders SET status = ''preparing'' WHERE id = %L', v_id),
    '[PEDIDO_SEM_SINAL_PAGO]', '4 sinal cobrado e nao pago');
  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '4 sinal cobrado e nao pago: recusado com [PEDIDO_SEM_SINAL_PAGO]';
END
$t$;

-- ---------------------------------------------------------------------
-- 5. Sinal pago e modo fiscal nulo: recusado.
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-PAGO-SEM-MODO', 'pending') RETURNING id INTO v_id;
  UPDATE public.orders SET sinal_valor = 500, sinal_pago_em = now() WHERE id = v_id;
  PERFORM pg_temp.deve_falhar(
    format('UPDATE public.orders SET status = ''preparing'' WHERE id = %L', v_id),
    '[PEDIDO_SEM_MODO_FISCAL]', '5 pago sem modo fiscal');
  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '5 sinal pago e modo fiscal nulo: recusado com [PEDIDO_SEM_MODO_FISCAL]';
END
$t$;

-- ---------------------------------------------------------------------
-- 6. Modo fiscal a conferir: recusado.
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-A-CONFERIR', 'pending') RETURNING id INTO v_id;
  UPDATE public.orders SET sinal_valor = 500, sinal_pago_em = now(), modo_fiscal = 'venda_na_saida', modo_fiscal_a_conferir = 'x9' WHERE id = v_id;
  PERFORM pg_temp.deve_falhar(
    format('UPDATE public.orders SET status = ''preparing'' WHERE id = %L', v_id),
    '[PEDIDO_COM_MODO_FISCAL_A_CONFERIR]', '6 modo fiscal a conferir');
  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '6 modo fiscal a conferir: recusado com [PEDIDO_COM_MODO_FISCAL_A_CONFERIR]';
END
$t$;

-- ---------------------------------------------------------------------
-- 7. Pedido que NASCE em producao sem sinal pago: INSERT recusado.
-- ---------------------------------------------------------------------
DO $t$
BEGIN
  PERFORM pg_temp.deve_falhar(
    'INSERT INTO public.orders (order_number, status) VALUES (''E378-NASCE-PRODUCAO'', ''preparing'')',
    '[PEDIDO_SEM_MODO_FISCAL]', '7 insert direto em preparing');
  RAISE NOTICE '7 pedido criado ja em preparing sem sinal e sem modo fiscal: INSERT recusado';
END
$t$;

-- ---------------------------------------------------------------------
-- 8. Recepcao do Financeiro: o evento grava o sinal e o pedido passa a produzir.
--    Contrato do evento (private.sinal_tratar_evento): tipo sinal.pago ou
--    sinal.confirmado; ids.pedido (uuid); dados.valor; dados.confirmado_em.
-- ---------------------------------------------------------------------
DO $t$
DECLARE
  v_id      uuid;
  v_evento  uuid := gen_random_uuid();
  v_ret     jsonb;
  v_pago    timestamptz;
  v_fatos   int;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-RECEPCAO', 'pending') RETURNING id INTO v_id;
  UPDATE public.orders SET sinal_valor = 500, modo_fiscal = 'venda_na_saida' WHERE id = v_id;

  -- O gatilho da caixa de entrada (evento_inbox_ao_receber) ja chama o tratador:
  -- e assim que o Financeiro entrega hoje. Nada de segundo caminho.
  INSERT INTO public.evento_inbox (evento_id, tipo, origem, ids, dados, ocorrido_em)
  VALUES (v_evento, 'sinal.pago', 'finance',
          jsonb_build_object('pedido', v_id),
          jsonb_build_object('valor', 500, 'confirmado_em', '2027-01-01T10:00:00Z'),
          '2027-01-01T10:00:00Z');

  SELECT sinal_pago_em INTO v_pago FROM public.orders WHERE id = v_id;
  IF v_pago IS NULL THEN
    RAISE EXCEPTION 'o evento do Financeiro nao gravou orders.sinal_pago_em';
  END IF;

  SELECT count(*) INTO v_fatos FROM public.pedido_fato WHERE order_id = v_id AND tipo = 'sinal.pago';
  IF v_fatos <> 1 THEN
    RAISE EXCEPTION 'trilha do sinal deveria ter 1 fato, tem %', v_fatos;
  END IF;

  -- Repetido: mesma data, sem fato novo.
  v_ret := public.eventos_tratador_do_sistema(v_evento);
  IF NOT (v_ret->>'repetido')::boolean THEN
    RAISE EXCEPTION 'repetir o evento deveria responder repetido=true, veio %', v_ret;
  END IF;
  IF (SELECT sinal_pago_em FROM public.orders WHERE id = v_id) <> v_pago THEN
    RAISE EXCEPTION 'repetir o evento mudou a data do sinal';
  END IF;
  SELECT count(*) INTO v_fatos FROM public.pedido_fato WHERE order_id = v_id AND tipo = 'sinal.pago';
  IF v_fatos <> 1 THEN
    RAISE EXCEPTION 'repetir o evento criou trilha duplicada (% fatos)', v_fatos;
  END IF;

  -- Agora o pedido produz.
  UPDATE public.orders SET status = 'preparing' WHERE id = v_id;
  RAISE NOTICE '8 recepcao: evento sinal.pago gravou sinal_pago_em e a producao foi aceita; repetido nao mudou a data nem duplicou a trilha';

  DELETE FROM public.pedido_fato WHERE order_id = v_id;
  DELETE FROM public.evento_inbox WHERE evento_id = v_evento;
  DELETE FROM public.orders WHERE id = v_id;
END
$t$;

-- ---------------------------------------------------------------------
-- 9. A tela le o motivo sem mover o pedido (public.pedido_pode_produzir).
-- ---------------------------------------------------------------------
DO $t$
DECLARE v_id uuid; v_motivo text;
BEGIN
  INSERT INTO public.orders (order_number, status) VALUES ('E378-LEITURA-TELA', 'pending') RETURNING id INTO v_id;
  UPDATE public.orders SET sinal_valor = 500, modo_fiscal = 'venda_na_saida' WHERE id = v_id;
  v_motivo := public.pedido_pode_produzir(v_id);
  IF v_motivo IS DISTINCT FROM 'sinal_nao_pago' THEN
    RAISE EXCEPTION 'a tela deveria ler sinal_nao_pago, leu %', v_motivo;
  END IF;

  UPDATE public.orders SET sinal_pago_em = now() WHERE id = v_id;
  IF public.pedido_pode_produzir(v_id) IS NOT NULL THEN
    RAISE EXCEPTION 'com sinal pago e modo fiscal a tela nao deveria barrar';
  END IF;

  UPDATE public.app_config SET value = '"desligada"'::jsonb WHERE key = 'e378_trava_de_producao';
  IF public.pedido_pode_produzir(v_id) IS NOT NULL THEN
    RAISE EXCEPTION 'com a trava desligada a tela nao deveria barrar';
  END IF;
  UPDATE public.app_config SET value = '"ligada"'::jsonb WHERE key = 'e378_trava_de_producao';

  DELETE FROM public.orders WHERE id = v_id;
  RAISE NOTICE '9 leitura da tela: motivo sinal_nao_pago, nulo com sinal pago e nulo com a trava desligada';
END
$t$;

UPDATE public.app_config SET value = '"desligada"'::jsonb WHERE key = 'e378_trava_de_producao';

DO $t$ BEGIN RAISE NOTICE 'OK sinal_e_modo_fiscal_travam'; END $t$;

ROLLBACK;