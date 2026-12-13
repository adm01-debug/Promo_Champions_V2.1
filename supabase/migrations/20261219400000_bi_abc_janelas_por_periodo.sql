-- types-drift: pre-migration
-- Etapa 164 (A-24), segunda parte: as duas janelas comparadas da curva ABC
-- (recente x anterior, ver ABC_WINDOW_DAYS em useABCAnalysis.ts:50) tambem
-- saiam de `sales` inteira no navegador.
--
-- O gancho baixava toda venda ganha e recortava as janelas em memoria
-- (clientItemsInWindow, useABCAnalysis.ts:75). Aqui a janela vem pronta: uma
-- linha por cliente em cada eixo, ja somada.
--
-- As janelas sao ancoradas na venda ganha mais recente da propria base e
-- medidas em [from, to) — mesma regra do gancho (at >= from AND at < to).
-- Mesmo recorte de status, mesma identidade de cliente e mesmo
-- security_invoker da view de 20261219370000.

CREATE OR REPLACE VIEW public.bi_abc_janelas
    WITH (security_invoker = true)
AS
WITH ganhas AS (
  SELECT
    s.amount,
    COALESCE(s.client_id::text,
             CASE WHEN s.client_name IS NOT NULL THEN 'name:' || s.client_name END) AS cliente_key,
    s.client_name,
    s.created_at
  FROM public.sales s
  WHERE s.status IN ('completed', 'won', 'closed')
),
janelas AS (
  -- +1 ms como no gancho (max + 1): a venda ancora cai na borda aberta da janela.
  SELECT 'recente'::text AS janela,
         max(ganhas.created_at) + interval '1 millisecond' - interval '365 days' AS inicio,
         max(ganhas.created_at) + interval '1 millisecond' AS fim
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
  UNION ALL
  SELECT 'anterior'::text,
         max(ganhas.created_at) + interval '1 millisecond' - interval '730 days',
         max(ganhas.created_at) + interval '1 millisecond' - interval '365 days'
  FROM ganhas
  HAVING max(ganhas.created_at) IS NOT NULL
)
SELECT
  j.janela,
  g.cliente_key AS rotulo,
  sum(COALESCE(g.amount, 0)) AS receita,
  count(*) AS vendas,
  max(g.created_at) AS ultima_venda,
  -- Ancora da comparacao (borda aberta da janela recente, ja com o +1 ms),
  -- publicada para que o rotulo da tela nao precise refazer a conta no navegador.
  -- Vem so da janela 'recente': na 'anterior' a mesma coluna seria a borda final
  -- dela, um ano antes.
  min(j.fim) FILTER (WHERE j.janela = 'recente') AS ancora
FROM janelas j
JOIN ganhas g
  ON g.created_at >= j.inicio
 AND g.created_at <  j.fim
WHERE g.cliente_key IS NOT NULL
GROUP BY j.janela, g.cliente_key;

COMMENT ON VIEW public.bi_abc_janelas IS
  'Etapa 164 (A-24): curva ABC por cliente nas janelas recente (365d) e anterior, ancoradas na venda ganha mais recente.';