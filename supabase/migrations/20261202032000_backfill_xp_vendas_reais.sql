-- ============================================================================
-- Backfill de XP das vendas ganhas que JA existiam, apenas das vendas reais
-- ============================================================================
--
-- O QUE ISSO CONSERTA
--
-- A gamificacao esta zerada em producao. Medido no banco oficial pelo job
-- "SQL Suites (static + remote)" da PR #837 (run 46765611683, secao 5 da sonda
-- supabase/tests/dados_de_teste_diagnostics.sql):
--
--   linhas_xp_history | xp_no_historico | linhas_agregado | xp_no_agregado
--                   0 |               0 |               0 |              0
--
-- Ou seja: /competitivo, o ranking, o nivel do vendedor e o premio dos duelos
-- mostram zero para todo mundo, porque `award_sale_xp` so comecou a creditar
-- com a 20261201200000 e nenhuma venda anterior a ela gerou historico.
--
-- A correcao do credito ja esta na main (20261201200000 criou a funcao,
-- 20261202004500 consertou o UPSERT do agregado). Falta o retroativo. Esta
-- migration e so o retroativo.
--
-- ============================================================================
-- POR QUE O FILTRO DE DADO SEMEADO, COM NUMERO
-- ============================================================================
--
-- docs/runbooks/xp-backfill.md exigia medir o peso do dado semeado antes de
-- escolher o recorte. A sonda mediu, no mesmo run acima:
--
--   secao 2 — peso na receita ganha
--     real    | 508 vendas | 2.667.193,84 | 71,4%
--     semeada |  42 vendas | 1.070.650,00 | 28,6%
--
--   secao 3 — marcas encontradas: __aug2026__ (54 vendas, ganhas + perdidas)
--
--   secao 4 — XP que o backfill geraria
--     todas as ganhas    | 431 vendas | 34.610 XP | 13 vendedores
--     so as nao semeadas | 389 vendas | 24.110 XP |  7 vendedores
--
-- 28,6% da receita e peso RELEVANTE pelo criterio do passo 2 do runbook, entao
-- o filtro entra ativo. A diferenca nao e cosmetica: creditar as semeadas
-- inventaria 6 vendedores que existem so por causa do script de seed
-- (scripts/seed-august-sales.ts:52,72) e 10.500 XP (30% do total) sem venda
-- real por tras — contaminando nivel, liga, ranking e premio de duelo de quem
-- vendeu de verdade.
--
-- As 54 linhas semeadas continuam no banco. Apagar dado de producao e decisao
-- do dono (AGENTS.md secao 5.8) e esta migration nao apaga nada: ela so deixa
-- de premiar o que nao e venda.
--
-- ============================================================================
-- SEGURANCA E REVERSAO
-- ============================================================================
--
-- Idempotente: `award_sale_xp` serializa por sale_id com advisory lock e checa
-- xp_history antes de inserir, logo uma segunda execucao devolve
-- 'already_awarded' para tudo e nao duplica credito.
--
-- Reversivel: cada linha criada aqui tem source_type = 'sale' e
-- source_id = sales.id. Para desfazer, DELETE em xp_history por esse par e
-- rodar de novo a secao 2 (reconciliacao), que recalcula o agregado a partir
-- do historico. Nenhuma outra tabela e tocada.
--
-- Nao reabre duelo encerrado: `resolve_weekly_matchups` apura por status
-- proprio do matchup e esta migration nao escreve em weekly_matchups.
--
-- O set_config existe porque award_sale_xp exige auth.role() = 'service_role'
-- ou auth.uid() nao nulo, e o apply-migration.yml roda via psql como
-- `postgres`, onde os dois sao nulos. Mesmo recurso das suites do repo
-- (supabase/tests/canonical_role_simulation.sql:9).
-- ============================================================================

-- ============================================================================
-- 1. Backfill, so nas vendas reais
-- ============================================================================
DO $$
DECLARE
  v_sale record;
  v_resultado jsonb;
  v_creditadas integer := 0;
  v_ja_tinham integer := 0;
  v_sem_xp integer := 0;
  v_sem_vendedor integer := 0;
  v_outros integer := 0;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);

  FOR v_sale IN
    SELECT id
      FROM public.sales
     WHERE status = ANY (ARRAY['completed', 'won', 'closed'])
       AND salesperson_id IS NOT NULL
       AND deleted_at IS NULL
       -- Exclui o dado semeado por script. Ver o cabecalho: 28,6% da receita.
       AND COALESCE(client_name, '') NOT LIKE '\_\_%\_\_'
     ORDER BY created_at
  LOOP
    v_resultado := public.award_sale_xp(v_sale.id);

    IF COALESCE((v_resultado ->> 'awarded')::boolean, false) THEN
      v_creditadas := v_creditadas + 1;
    ELSIF v_resultado ->> 'reason' = 'already_awarded' THEN
      v_ja_tinham := v_ja_tinham + 1;
    ELSIF v_resultado ->> 'reason' = 'no_xp' THEN
      v_sem_xp := v_sem_xp + 1;
    ELSIF v_resultado ->> 'reason' = 'no_salesperson' THEN
      v_sem_vendedor := v_sem_vendedor + 1;
    ELSE
      v_outros := v_outros + 1;
      RAISE WARNING 'backfill de XP: venda % devolveu %', v_sale.id, v_resultado;
    END IF;
  END LOOP;

  RAISE NOTICE 'backfill de XP: % creditadas, % ja tinham, % sem XP, % sem vendedor, % outros',
    v_creditadas, v_ja_tinham, v_sem_xp, v_sem_vendedor, v_outros;
END;
$$;

-- ============================================================================
-- 2. Reconciliacao: salesperson_xp = soma de xp_history
-- ============================================================================
-- Mesma secao 3 da 20261202004500, repetida de proposito: o caminho
-- 'already_awarded' de award_sale_xp nao toca o agregado, por desenho, entao
-- depois de um laco com vendas em estados mistos o agregado pode nao fechar
-- com o historico. Esta secao RECALCULA o agregado a partir do historico, que
-- e a fonte de verdade (resolve_weekly_matchups tambem soma xp_history).
-- Idempotente: rodar de novo chega no mesmo numero.
--
-- O nivel sai dos mesmos thresholds de app_config que award_sale_xp usa, com o
-- mesmo fallback — nao se inventa escala aqui.
DO $$
DECLARE
  v_thresholds jsonb;
  v_ajustadas integer;
BEGIN
  SELECT value INTO v_thresholds FROM public.app_config WHERE key = 'xp.level_thresholds';
  v_thresholds := COALESCE(v_thresholds,
    '[0,100,250,500,850,1300,1900,2700,3700,5000,6500,8500,11000,14000,18000,23000,30000,40000,55000,75000]'::jsonb);

  WITH do_historico AS (
    SELECT h.salesperson_id, SUM(h.xp_amount)::int AS total
      FROM public.xp_history h
     GROUP BY h.salesperson_id
  ), com_nivel AS (
    SELECT d.salesperson_id,
           d.total,
           GREATEST(
             (SELECT count(*)
                FROM jsonb_array_elements_text(v_thresholds) AS t(v)
               WHERE v::numeric <= d.total),
             1
           )::int AS nivel
      FROM do_historico d
  )
  INSERT INTO public.salesperson_xp (salesperson_id, total_xp, current_level, updated_at)
  SELECT c.salesperson_id, c.total, c.nivel, now() FROM com_nivel c
  ON CONFLICT (salesperson_id) DO UPDATE
    SET total_xp = EXCLUDED.total_xp,
        current_level = EXCLUDED.current_level,
        updated_at = now();

  GET DIAGNOSTICS v_ajustadas = ROW_COUNT;

  RAISE NOTICE 'reconciliacao: % vendedores com agregado igual ao historico', v_ajustadas;
  RAISE NOTICE 'conferencia: historico soma %, agregado soma %, server_time %',
    (SELECT COALESCE(sum(xp_amount), 0) FROM public.xp_history),
    (SELECT COALESCE(sum(total_xp), 0) FROM public.salesperson_xp),
    now();
END;
$$;
