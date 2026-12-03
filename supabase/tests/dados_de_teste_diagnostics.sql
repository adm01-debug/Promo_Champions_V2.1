-- Sonda read-only: quanto do dado de producao e semeado por script.
--
-- Somente leitura: nenhum INSERT/UPDATE/DDL. E RELATORIO, nao gate — ter dado
-- de teste nao e erro por si; o que nao pode e decidir sem saber o tamanho.
-- Falha so se o proprio SQL quebrar.
--
-- POR QUE EXISTE
-- scripts/seed-august-sales.ts:52,72 insere vendas com
-- client_name = '__aug2026__', status 'won'/'lost' e amount sintetico. A
-- auditoria de 29/11 (item F0369) afirma que "a receita esta dominada por
-- registros de teste", mas sem numero: a propria auditoria registra que nao
-- teve acesso ao banco.
--
-- Esse numero decide tres coisas concretas:
--   1. se o backfill de XP (gamificacao) deve ou nao incluir essas vendas —
--      creditar XP de venda semeada contamina nivel, liga e ranking de todos;
--   2. se a receita do dashboard precisa de recorte;
--   3. se vale uma flag is_test na tabela, ou se e purga pontual.
--
-- A marca procurada e o padrao '__%__' em client_name, que e o que o script
-- grava. Dado semeado por outro caminho, sem marca, nao aparece aqui — e isso
-- esta dito de proposito, para ninguem ler o resultado como prova de ausencia.
--
-- COALESCE(client_name, '') nao e decoracao: com client_name NULL o LIKE
-- devolve NULL, e `NOT NULL` tambem e NULL — a venda real cairia fora do
-- recorte "so as nao semeadas" da secao 4 e o total apareceria como zero.
-- Aconteceu na primeira versao desta sonda, no teste local.

\echo '## 1. vendas com marca de semeadura (client_name no padrao __x__), por status'
SELECT COALESCE(s.deal_status::text, 'sem deal_status') AS deal_status,
       s.status                                          AS status_cru,
       count(*)                                          AS vendas,
       round(COALESCE(sum(s.amount), 0), 2)              AS valor,
       min(s.created_at)::date                           AS mais_antiga,
       max(s.created_at)::date                           AS mais_recente
FROM public.sales s
WHERE COALESCE(s.client_name, '') LIKE '\_\_%\_\_'
  AND s.deleted_at IS NULL
GROUP BY 1, 2
ORDER BY vendas DESC;

\echo '## 2. peso no total: semeado x nao semeado (ganhas, nao excluidas)'
WITH ganhas AS (
  SELECT s.amount,
         (COALESCE(s.client_name, '') LIKE '\_\_%\_\_') AS semeada
    FROM public.sales s
   WHERE s.deal_status = 'completed'
     AND s.deleted_at IS NULL
)
SELECT CASE WHEN semeada THEN 'semeada' ELSE 'real' END AS origem,
       count(*)                                          AS vendas,
       round(COALESCE(sum(amount), 0), 2)                AS valor,
       round(
         100.0 * COALESCE(sum(amount), 0)
           / NULLIF((SELECT sum(amount) FROM ganhas), 0),
         1
       )                                                 AS pct_da_receita
FROM ganhas
GROUP BY semeada
ORDER BY valor DESC;

\echo '## 3. marcas distintas encontradas em client_name'
SELECT s.client_name, count(*) AS vendas
FROM public.sales s
WHERE COALESCE(s.client_name, '') LIKE '\_\_%\_\_'
  AND s.deleted_at IS NULL
GROUP BY s.client_name
ORDER BY vendas DESC
LIMIT 20;

\echo '## 4. XP que um backfill geraria, com e sem as semeadas'
-- Mesma formula de award_sale_xp: floor(amount / 1000) * SALE_PER_1000.
WITH por_mil AS (
  SELECT COALESCE(
           (SELECT (value ->> 'SALE_PER_1000')::numeric
              FROM public.app_config WHERE key = 'xp.rewards'),
           10
         ) AS valor
), ganhas AS (
  SELECT s.salesperson_id,
         (floor(s.amount / 1000) * (SELECT valor FROM por_mil))::int AS xp,
         (COALESCE(s.client_name, '') LIKE '\_\_%\_\_') AS semeada
    FROM public.sales s
   WHERE s.deal_status = 'completed'
     AND s.salesperson_id IS NOT NULL
     AND s.deleted_at IS NULL
)
SELECT 'todas as ganhas'            AS recorte,
       count(*) FILTER (WHERE xp > 0) AS vendas_com_xp,
       COALESCE(sum(xp), 0)           AS xp_total,
       count(DISTINCT salesperson_id) AS vendedores
FROM ganhas
UNION ALL
SELECT 'so as nao semeadas',
       count(*) FILTER (WHERE xp > 0),
       COALESCE(sum(xp), 0),
       count(DISTINCT salesperson_id)
FROM ganhas
WHERE NOT semeada;

\echo '## 5. estado atual da gamificacao (prova do que a tela mostra hoje)'
SELECT (SELECT count(*) FROM public.xp_history)                        AS linhas_xp_history,
       (SELECT COALESCE(sum(xp_amount), 0) FROM public.xp_history)     AS xp_no_historico,
       (SELECT count(*) FROM public.salesperson_xp)                    AS linhas_agregado,
       (SELECT COALESCE(sum(total_xp), 0) FROM public.salesperson_xp)  AS xp_no_agregado;

-- ---------------------------------------------------------------------------
-- Secoes 6 a 8, acrescentadas em 02/12/2026.
--
-- POR QUE: as secoes 1 a 5 procuram so o padrao '__x__', que e o que
-- scripts/seed-august-sales.ts grava. Foi por isso que a auditoria concluiu
-- "receita inflada em 28,6%": ela media 54 linhas e nao viu as outras duas
-- marcas. Medido em 02/12, as tres juntas dao 957 de 957 vendas do banco.
--
--   'Cliente Demo%'  900 vendas, historico fabricado de 2024 e 2025
--   '__aug2026__'     54 vendas, o que as secoes 1 a 5 ja mediam
--   'E2E%'             3 vendas, sobra de teste automatizado
--
-- Continua sendo RELATORIO, nao gate: dado semeado nao e erro. O que nao pode
-- e decidir sem o numero certo. Dado semeado por um quarto caminho, sem marca,
-- nao aparece aqui — dito de proposito, para ninguem ler como prova de
-- ausencia.
-- ---------------------------------------------------------------------------

\echo '## 6. as tres marcas de dado de teste, por tabela'
WITH marcas AS (
  SELECT 'sales' AS tabela,
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE 'Cliente Demo%')    AS demo,
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE '\_\_%\_\_')        AS seed,
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE 'E2E%')             AS e2e,
         count(*)                                                                 AS total
    FROM public.sales WHERE deleted_at IS NULL
  UNION ALL
  SELECT 'quotes',
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE 'Cliente Demo%'),
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE '\_\_%\_\_'),
         count(*) FILTER (WHERE COALESCE(client_name,'') LIKE 'E2E%'),
         count(*)
    FROM public.quotes
  UNION ALL
  SELECT 'clients',
         count(*) FILTER (WHERE COALESCE(name,'') LIKE 'Cliente Demo%'),
         count(*) FILTER (WHERE COALESCE(name,'') LIKE '\_\_%\_\_'),
         count(*) FILTER (WHERE COALESCE(name,'') LIKE 'E2E%'),
         count(*)
    FROM public.clients WHERE deleted_at IS NULL
  UNION ALL
  SELECT 'accounts',
         count(*) FILTER (WHERE COALESCE(name,'') LIKE 'Cliente Demo%'),
         count(*) FILTER (WHERE COALESCE(name,'') LIKE '\_\_%\_\_'),
         count(*) FILTER (WHERE COALESCE(name,'') LIKE 'E2E%'),
         count(*)
    FROM public.accounts
)
SELECT tabela, demo, seed, e2e, (demo + seed + e2e) AS de_teste, total,
       total - (demo + seed + e2e) AS sem_marca
  FROM marcas ORDER BY tabela;

\echo '## 7. peso das tres marcas na receita ganha'
WITH g AS (
  SELECT amount,
         (COALESCE(client_name,'') LIKE 'Cliente Demo%'
          OR COALESCE(client_name,'') LIKE '\_\_%\_\_'
          OR COALESCE(client_name,'') LIKE 'E2E%') AS de_teste
    FROM public.sales
   WHERE status = 'won' AND deleted_at IS NULL
)
SELECT count(*)                                                     AS vendas_ganhas,
       round(COALESCE(sum(amount),0), 2)                            AS receita_total,
       count(*) FILTER (WHERE de_teste)                             AS ganhas_de_teste,
       round(COALESCE(sum(amount) FILTER (WHERE de_teste),0), 2)    AS receita_de_teste,
       round(100.0 * COALESCE(sum(amount) FILTER (WHERE de_teste),0)
             / NULLIF(COALESCE(sum(amount),0), 0), 1)               AS pct_da_receita
  FROM g;

\echo '## 8. sobra de execucao do e2e (deveria ser zero depois de cada run)'
-- O cleanupQuote apaga sales/quotes/orders e, desde a PR #873, tambem a conta
-- que o trigger trg_auto_link_sale_to_account cria. Execucao que morre no meio
-- ainda deixa residuo: este recorte mostra o que ficou e desde quando.
SELECT 'accounts E2E'  AS residuo, count(*) AS linhas,
       min(created_at)::date AS mais_antiga, max(created_at)::date AS mais_recente
  FROM public.accounts WHERE COALESCE(name,'') LIKE 'E2E%'
UNION ALL
SELECT 'sales E2E', count(*), min(created_at)::date, max(created_at)::date
  FROM public.sales WHERE COALESCE(client_name,'') LIKE 'E2E%' AND deleted_at IS NULL
UNION ALL
SELECT 'quotes E2E', count(*), min(created_at)::date, max(created_at)::date
  FROM public.quotes WHERE COALESCE(client_name,'') LIKE 'E2E%';
