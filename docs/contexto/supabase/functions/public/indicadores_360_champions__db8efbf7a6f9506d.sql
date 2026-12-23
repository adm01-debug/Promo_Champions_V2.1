CREATE OR REPLACE FUNCTION public.indicadores_360_champions(p_chave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  -- Data de estreia (Q55): antes dela o dado nao e real e nao entra na conta.
  c_estreia constant date := DATE '2027-01-05';
  c_formalizado constant text[] := ARRAY['confirmed','preparing','shipped','delivered'];
  v_empresa   text;
  v_nome      text;
  v_itens     jsonb := '[]'::jsonb;
  v_inicio_mes date := date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo'))::date;
  v_fim_mes    date := (date_trunc('month', (now() AT TIME ZONE 'America/Sao_Paulo')) + interval '1 month - 1 day')::date;
  v_faturado  numeric;
  v_n_pedidos int;
  v_meta      numeric;
  v_ticket    numeric;
  v_ticket_tipico numeric;
  v_rec       record;
BEGIN
  -- ---- 1. autenticacao da chave ----
  SELECT c.nome, c.empresa_id INTO v_nome, v_empresa
    FROM public.indicadores_360_chaves c
   WHERE c.chave_hash = encode(extensions.digest(p_chave, 'sha256'), 'hex')
     AND c.ativo
     AND (c.expira_em IS NULL OR c.expira_em > now())
   LIMIT 1;

  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'chave invalida para indicadores-360' USING ERRCODE = '42501';
  END IF;

  -- ---- 2. P02.F3.I01 realizado contra a meta (mes corrente) ----
  SELECT count(*), COALESCE(sum(o.total), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.vw_pedidos_reais o
   WHERE o.status = ANY (c_formalizado)
     AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;

  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F3.I01',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', '/pedidos?status=formalizado'
    );
  END IF;

  -- ---- 3. P02.F3.I03 ticket medio ----
  IF v_n_pedidos > 0 THEN
    v_ticket := round(v_faturado / v_n_pedidos, 2);
    SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY o.total)::numeric, 2)
      INTO v_ticket_tipico
      FROM public.vw_pedidos_reais o
     WHERE o.status = ANY (c_formalizado)
       AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F3.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_ticket,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', '/pedidos'
    );
  END IF;

  -- ---- 4. P01.F2.I04 meta do mes ----
  SELECT sum(g.goal_amount) INTO v_meta
    FROM public.sales_goals g
   WHERE g.month = v_inicio_mes;
  IF v_meta IS NOT NULL AND v_meta > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F2.I04',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', v_inicio_mes, 'fim', v_fim_mes),
      'valor', v_meta,
      'unidade', 'BRL',
      'n_amostra', 1,
      'referencia_abrir', '/metas'
    );
  END IF;

  -- ---- 5. P01.F4.I02/I03 quantidade e valor por etapa da jornada ----
  FOR v_rec IN
    SELECT o.status AS etapa, count(*) AS qtd, sum(o.total) AS valor
      FROM public.vw_pedidos_reais o
     WHERE o.status = ANY (c_formalizado)
       AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= c_estreia
     GROUP BY 1
  LOOP
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I02',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', v_rec.etapa, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', (now() AT TIME ZONE 'America/Sao_Paulo')::date),
      'valor', v_rec.qtd,
      'unidade', 'pedidos',
      'n_amostra', v_rec.qtd,
      'referencia_abrir', '/pedidos?status=' || v_rec.etapa
    );
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', v_rec.etapa, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', (now() AT TIME ZONE 'America/Sao_Paulo')::date),
      'valor', COALESCE(v_rec.valor, 0),
      'unidade', 'BRL',
      'n_amostra', v_rec.qtd,
      'referencia_abrir', '/pedidos?status=' || v_rec.etapa
    );
  END LOOP;

  -- ---- 6. P02.F6.I01 desconto concedido ----
  SELECT count(*), COALESCE(sum(q.discount_amount), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.quotes q
   WHERE q.eh_teste = false
     AND q.deleted_at IS NULL
     AND q.discount_amount IS NOT NULL AND q.discount_amount > 0
     AND (q.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F6.I01',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', '/orcamentos?desconto=sim'
    );
  END IF;

  -- ---- 7. P02.F6.I06 comissao apurada ----
  SELECT count(*), COALESCE(sum(cm.commission_amount), 0)
    INTO v_n_pedidos, v_faturado
    FROM public.commissions cm
   WHERE (cm.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN GREATEST(v_inicio_mes, c_estreia) AND v_fim_mes;
  IF v_n_pedidos > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P02.F6.I06',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(v_inicio_mes, c_estreia), 'fim', v_fim_mes),
      'valor', v_faturado,
      'unidade', 'BRL',
      'n_amostra', v_n_pedidos,
      'referencia_abrir', '/comissoes'
    );
  END IF;

  RETURN jsonb_build_object(
    'contrato_versao', '1',
    'fonte', 'champions',
    'gerado_em', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
    'sinal_de_vida', to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
    'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
    'itens', v_itens
  );
END;
$function$
