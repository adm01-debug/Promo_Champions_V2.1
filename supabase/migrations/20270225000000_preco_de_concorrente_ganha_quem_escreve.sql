-- Deixa admin/gestor registrar preco de concorrente em public.competitors_pricing.
--
-- CAUSA: a tabela so tem policy de leitura -- "Allow read for all authenticated
-- users" (supabase/schema.sql:30096), FOR SELECT. O grant para authenticated ja
-- inclui INSERT (schema.sql:31428), mas sem policy de INSERT a RLS recusa toda
-- escrita. Resultado: ninguem nunca conseguiu cadastrar preco de concorrente, e
-- o Radar de Concorrencia (src/components/pricing/CompetitorRadarCard.tsx, via
-- supabase/functions/pricing-intelligence/index.ts:291) fica em "Sem ameaca"
-- para sempre. A cadeia de alerta tambem esta morta junto: o trigger
-- on_competitor_price_update (schema.sql:28967) AFTER INSERT chama
-- check_price_threats (schema.sql:14523), que gravaria price_alerts com
-- alert_type 'competitor_threat' -- e nunca gravou, porque nunca houve INSERT.
--
-- ESCOPO: mesmo criterio ja usado no cadastro do concorrente em si
-- (competitors_registry: "Admins and managers can insert competitors",
-- schema.sql:30097) e o mesmo de price_alerts ("Admin/manager can insert
-- price_alerts", schema.sql:30636) -- o que importa aqui, porque o trigger roda
-- como SECURITY INVOKER: se quem insere o preco nao pudesse gravar o alerta, o
-- proprio INSERT do preco falharia.
--
-- SO INSERT, de proposito: a tabela e historico (o radar usa o registro mais
-- recente por produto, pricing-intelligence/index.ts:298-302). Correcao de
-- preco errado e um registro novo, nao UPDATE/DELETE -- assim nao se apaga a
-- serie historica que a comparacao usa. UPDATE e DELETE seguem sem policy,
-- entao seguem recusados pela RLS para qualquer usuario.
--
-- Idempotente: DROP POLICY IF EXISTS antes de criar.

DROP POLICY IF EXISTS "Admin/manager can insert competitors_pricing" ON public.competitors_pricing;
CREATE POLICY "Admin/manager can insert competitors_pricing" ON public.competitors_pricing
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

COMMENT ON TABLE public.competitors_pricing IS
  'Historico de preco de concorrente por produto. Escrita so por admin/gestor (policy "Admin/manager can insert competitors_pricing"), e so INSERT: correcao vira registro novo, para nao apagar a serie que o Radar de Concorrencia compara. Cadastro pela UI em src/components/pricing/CompetitorPriceEntryDialog.tsx; leitura por supabase/functions/pricing-intelligence.';
