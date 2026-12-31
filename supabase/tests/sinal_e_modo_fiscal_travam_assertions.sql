-- Etapa E378: o Financeiro decide o sinal e o modo fiscal, e o pedido nao vai
-- para producao sem eles. A regra vive em private.pedido_pode_produzir; este
-- teste garante que a regra continua existindo, continua sendo chamada pelo
-- gatilho de orders e nao perdeu nenhum dos tres motivos que barram.
-- pre-migration: SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_proc p ON p.oid = t.tgfoid WHERE c.relname = 'orders' AND p.proname = 'orders_exige_sinal_e_modo_fiscal' AND NOT t.tgisinternal
-- Somente leitura.
DO $t$
DECLARE
  v_trigger text;
  v_habilitado char;
  v_gatilho text;
  v_regra text;
  v_leitura text;
BEGIN
  SELECT t.tgname, t.tgenabled, pg_get_functiondef('private.pedido_pode_produzir(public.orders)'::regprocedure)
    INTO v_trigger, v_habilitado, v_regra
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
   WHERE n.nspname = 'public'
     AND c.relname = 'orders'
     AND p.proname = 'orders_exige_sinal_e_modo_fiscal'
     AND NOT t.tgisinternal
   LIMIT 1;

  IF v_trigger IS NULL THEN
    RAISE EXCEPTION 'pedido_vai_para_producao_sem_gatilho';
  END IF;

  -- 'D' = desligado. Gatilho desligado barra tanto quanto gatilho ausente.
  IF v_habilitado = 'D' THEN
    RAISE EXCEPTION 'gatilho_do_sinal_desabilitado_%', v_trigger;
  END IF;

  -- O gatilho tem de perguntar a regra, e nao ter copia propria dela.
  SELECT pg_get_functiondef('private.orders_exige_sinal_e_modo_fiscal()'::regprocedure) INTO v_gatilho;

  IF position('pedido_pode_produzir' in v_gatilho) = 0 THEN
    RAISE EXCEPTION 'gatilho_do_sinal_parou_de_usar_a_regra';
  END IF;

  IF position('preparing' in v_gatilho) = 0 THEN
    RAISE EXCEPTION 'gatilho_do_sinal_nao_olha_mais_a_producao';
  END IF;

  -- Os tres motivos que barram. Perder um = perder a etapa.
  IF position('sinal_nao_pago' in v_regra) = 0 THEN
    RAISE EXCEPTION 'regra_do_sinal_perdeu_o_sinal_nao_pago';
  END IF;
  IF position('modo_fiscal_sem_decisao' in v_regra) = 0 THEN
    RAISE EXCEPTION 'regra_do_sinal_perdeu_o_modo_fiscal_sem_decisao';
  END IF;
  IF position('modo_fiscal_a_conferir' in v_regra) = 0 THEN
    RAISE EXCEPTION 'regra_do_sinal_perdeu_o_modo_fiscal_a_conferir';
  END IF;

  -- A coluna que separa cobranca de pagamento.
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'sinal_pago_em'
  ) THEN
    RAISE EXCEPTION 'orders_perdeu_sinal_pago_em';
  END IF;

  -- A tela pergunta pelo motivo; sem esta funcao ela teria de refazer a regra.
  SELECT pg_get_functiondef('public.pedido_pode_produzir(uuid)'::regprocedure) INTO v_leitura;

  IF position('private.pedido_pode_produzir' in v_leitura) = 0 THEN
    RAISE EXCEPTION 'leitura_do_motivo_parou_de_usar_a_regra';
  END IF;


  -- ---------------------------------------------------------------
  -- Defeito 1 (rejeicao do coordenador): alguem tem de GRAVAR o sinal.
  -- Sem tratador do evento do Finance, o primeiro pedido com sinal nunca
  -- mais produziria.
  -- ---------------------------------------------------------------
  IF position('sinal.pago' in pg_get_functiondef('public.eventos_tratador_do_sistema(uuid)'::regprocedure)) = 0 THEN
    RAISE EXCEPTION 'roteador_de_eventos_perdeu_o_sinal_do_financeiro';
  END IF;

  IF position('sinal_tratar_evento' in pg_get_functiondef('public.eventos_tratador_do_sistema(uuid)'::regprocedure)) = 0 THEN
    RAISE EXCEPTION 'roteador_de_eventos_nao_chama_o_tratador_do_sinal';
  END IF;

  IF position('insert into public.pedido_fato' in lower(pg_get_functiondef('public.sinal_confirmar_por_evento(uuid, numeric, timestamptz, text, uuid)'::regprocedure))) = 0 THEN
    RAISE EXCEPTION 'confirmacao_do_sinal_nao_deixa_trilha';
  END IF;

  -- ---------------------------------------------------------------
  -- Defeito 2: o gatilho so via UPDATE; pedido criado ja em preparing
  -- passava livre. O evento do gatilho tem de cobrir INSERT.
  -- ---------------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
     JOIN pg_class c ON c.oid = t.tgrelid
     JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE c.relname = 'orders' AND p.proname = 'orders_exige_sinal_e_modo_fiscal'
      AND NOT t.tgisinternal AND (t.tgtype & 4) = 4
  ) THEN
    RAISE EXCEPTION 'gatilho_do_sinal_nao_pega_pedido_criado_em_producao';
  END IF;

  -- ---------------------------------------------------------------
  -- Defeito 3: a trava nasce DESLIGADA. modo_fiscal so chega pelo evento
  -- do Finance, que espera o clique do dono; ligada hoje, travaria todo
  -- pedido sem saida.
  -- ---------------------------------------------------------------
  IF (SELECT lower(btrim(value #>> '{}')) FROM public.app_config WHERE key = 'e378_trava_de_producao') IS DISTINCT FROM 'desligada' THEN
    RAISE EXCEPTION 'trava_do_sinal_nasceu_ligada_ou_sem_chave';
  END IF;

  IF position('trava_de_producao_ligada' in pg_get_functiondef('private.orders_exige_sinal_e_modo_fiscal()'::regprocedure)) = 0 THEN
    RAISE EXCEPTION 'gatilho_do_sinal_ignora_a_chave_que_liga_a_trava';
  END IF;

  RAISE NOTICE 'trava do sinal e do modo fiscal confere';
END
$t$;
