-- Porta `indicadores-360`: a carga passa a ser aceita pelo Promo 360 (contrato 1.2).
--
-- Passada no validador do Promo 360, a versao da 20270265000000 era recusada inteira:
--   1. a hora saia como hora de Sao Paulo com "+00" (3 h errada e fora do formato);
--   2. `referencia_abrir` vinha sem https:// e apontava para /pedidos, rota que nao existe;
--   3. a etapa do pedido ia em `setor`, que la e departamento do DP. Agora vai em `etapa`,
--      com um item de total e o nome das etapas em `dimensoes`;
--   4. pedido entregue contava como parado na jornada;
--   5. a meta do mes saia antes da data de estreia;
--   6. a chave era argumento da funcao. A leitura e GET, e argumento de GET vai no endereco,
--      que fica em log. Agora a chave vem no cabecalho X-Indicadores-Chave.
--
-- Cadastra tambem o Promo 360 como consumidor (so o hash da chave).
--
-- Quem chama usa GET /rest/v1/rpc/indicadores_360_champions. O Promo 360 manda `?desde=` a partir da
-- segunda leitura: sem esse parametro na funcao, o PostgREST responderia 404. A versao com a chave
-- como argumento continua sendo o calculo, mas ninguem de fora a executa mais.
--
-- types-drift: pre-migration

CREATE OR REPLACE FUNCTION public.indicadores_360_champions(p_chave text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Data de estreia (Q55): antes dela o dado nao e real e nao entra na conta.
  c_estreia constant date := DATE '2027-01-05';
  c_formalizado constant text[] := ARRAY['confirmed','preparing','shipped','delivered'];
  -- Endereco completo: o clique do diretor abre a tela daqui (o contrato recusa link sem https://).
  c_site constant text := 'https://promo-champions-v2-1.vercel.app';
  -- Etapas em que o pedido ainda espera algo. Entregue saiu da jornada e nao conta como parado.
  c_na_jornada constant text[] := ARRAY['confirmed','preparing','shipped'];
  v_hoje      date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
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
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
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
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
  END IF;

  -- ---- 4. P01.F2.I04 meta do mes ----
  SELECT sum(g.goal_amount) INTO v_meta
    FROM public.sales_goals g
   WHERE g.month = v_inicio_mes;
  IF v_hoje >= c_estreia AND v_meta IS NOT NULL AND v_meta > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F2.I04',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', v_inicio_mes, 'fim', v_fim_mes),
      'valor', v_meta,
      'unidade', 'BRL',
      'n_amostra', 1,
      'referencia_abrir', c_site || '/metas'
    );
  END IF;

  -- ---- 5. P01.F4.I02/I03 pedidos parados em cada etapa, agora ----
  -- Um item por etapa e um de total (sem a chave `etapa`): o painel nao soma as etapas sozinho.
  -- Etapa vazia vai com zero: sem o item, o painel seguiria mostrando o ultimo numero dela.
  -- `amostra` = pedidos formalizados desde a estreia; sem nenhum, nada vai (sem dado).
  FOR v_rec IN
    WITH base AS (
      SELECT o.status, o.total
        FROM public.vw_pedidos_reais o
       WHERE o.status = ANY (c_formalizado)
         AND (o.created_at AT TIME ZONE 'America/Sao_Paulo')::date >= c_estreia
    )
    SELECT e.etapa,
           count(b.status) FILTER (WHERE b.status = e.etapa OR (e.etapa IS NULL AND b.status = ANY (c_na_jornada))) AS qtd,
           COALESCE(sum(b.total) FILTER (WHERE b.status = e.etapa OR (e.etapa IS NULL AND b.status = ANY (c_na_jornada))), 0) AS valor,
           count(*) AS amostra
      FROM unnest(c_na_jornada || NULL::text) AS e(etapa)
     CROSS JOIN base b
     GROUP BY e.etapa
  LOOP
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I02',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL)
        || CASE WHEN v_rec.etapa IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('etapa', v_rec.etapa) END,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_rec.qtd,
      'unidade', 'pedidos',
      'n_amostra', v_rec.amostra,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
    );
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P01.F4.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL)
        || CASE WHEN v_rec.etapa IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('etapa', v_rec.etapa) END,
      'periodo', jsonb_build_object('tipo', 'agora', 'inicio', c_estreia, 'fim', v_hoje),
      'valor', v_rec.valor,
      'unidade', 'BRL',
      'n_amostra', v_rec.amostra,
      'referencia_abrir', c_site || '/acompanhamento-pedidos'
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
      'referencia_abrir', c_site || '/orcamentos'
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
      'referencia_abrir', c_site || '/comissoes'
    );
  END IF;

  RETURN jsonb_build_object(
    'contrato_versao', '1',
    'fonte', 'champions',
    'gerado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'sinal_de_vida', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
    'itens', v_itens,
    -- Nome de cada etapa para o filtro do painel; os mesmos rotulos de src/components/orders/orderHelpers.ts.
    'dimensoes', jsonb_build_array(
      jsonb_build_object('dimensao', 'etapa', 'chave', 'confirmed', 'rotulo', 'Confirmado'),
      jsonb_build_object('dimensao', 'etapa', 'chave', 'preparing', 'rotulo', 'Em preparação'),
      jsonb_build_object('dimensao', 'etapa', 'chave', 'shipped', 'rotulo', 'Enviado')
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.indicadores_360_champions(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.indicadores_360_champions(desde timestamptz DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.indicadores_360_champions(
    NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'x-indicadores-chave'
  );
$$;

COMMENT ON FUNCTION public.indicadores_360_champions(timestamptz) IS
  'Porta indicadores-360 (Q70): GET, chave no cabecalho X-Indicadores-Chave. Chave ausente ou invalida: 401. `desde` e aceito e ignorado: a resposta e sempre completa.';

REVOKE ALL ON FUNCTION public.indicadores_360_champions(timestamptz) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.indicadores_360_champions(timestamptz) TO anon;

-- A chave de leitura do Promo 360 fica so no cofre dele; aqui entra so o sha256.
INSERT INTO public.indicadores_360_chaves (nome, chave_hash)
VALUES ('promo_360', 'af9af5676f56f8a5beaebf805b9ddb781ce98d247dce013e11cf7fe230287bc3')
ON CONFLICT (chave_hash) DO NOTHING;
