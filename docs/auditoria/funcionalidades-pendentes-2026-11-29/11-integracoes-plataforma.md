# Integrações e plataforma

[Voltar ao índice](README.md)

155 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (21)

### F5416 · Crons que chamam functions não publicadas (process-call-recording-ingest a cada minuto, check-v4-callback-alerts, winloss-webhook-health-monitor, rotate-daily-…

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** net._http_response (6 h): 457× 404 "Requested function was not found" vindos desses jobs.
- **Fontes:** `docs/prod-readiness.md:1026`
- **O que falta:** Publicar as 5 functions ou desagendar os jobs 37, 39, 42, 44 e 46 e confirmar zero 404 em net._http_response.
- **Evidência:** Correção do B18 não feita: jobs 37, 39, 42, 44, 46 ativos em cron.md:27,29,32,33,35 com execuções em cron-runs.md:182,200,227,236,254; as 5 functions existem só no repo (supabase/functions/<nome>) e nenhuma está na allowlist deploy.yml:144 (grep -cx de cada → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2189 · API pública com OpenAPI e SDK

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255`
- **O que falta:** Publicar openapi.json próprio e gerar SDK.
- **Evidência:** ausente: `find . -iname 'openapi*' -not -path './node_modules/*'` → 0 resultados; `grep -n -i 'openapi\|sdk' docs/API.md` só linha 9 (menção à OpenAPI gerada pelo PostgREST do Supabase, não spec própria). Nenhum SDK no repo.| cético: Confirmado: `find . -iname 'openapi*' -not -path './node_modules/*'` → 0 resultados; docs/API.md:9 só menciona a OpenAPI gerada automaticamente pelo PostgREST do Supabase, não uma spec própria nem SDK.

### F2200 · docs/API.md com chave de idempotência de cada edge function pública

- **Tipo:** Doc/config
- **O que os docs afirmam:** Recomenda documentar em docs/API.md a chave de idempotência esperada por edge function pública.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:127-127`
- **O que falta:** Adicionar seção de chave de idempotência por edge function pública em docs/API.md.
- **Evidência:** docs/API.md existe (800 linhas) mas `grep -i -c 'idempotency-key\|chave de idempot' docs/API.md` → 0; única ocorrência de 'idempot' é o campo de resposta de notify-quote-conversion (:73) e um nome de migration (:773). Não há seção de chave de idempotência por function.| cético: Confirmado: docs/API.md não tem seção de 'chave de idempotência' por function (busca no arquivo não encontrou tal seção; só menções isoladas não relacionadas).

### F3716 · Webhook de entrada Bitrix24

- **Tipo:** Edge function
- **O que os docs afirmam:** Sem webhook de entrada.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:138`
- **O que falta:** Edge function de webhook de entrada Bitrix24 (eventos ONCRM*), com validação de application_token e atualização do CRM.
- **Evidência:** pasta supabase/functions/bitrix24-webhook/index.ts ausente| cético: ausente: ls supabase/functions \| grep -i bitrix → só bitrix24-oauth e bitrix24-sync. grep -rniE 'ONCRM\|event.bind\|application_token\|webhook' supabase/functions/bitrix24-*/index.ts → 0 resultados. A sincronização é só de saída/pull, por cron (cron.md:37).

### F3717 · RPC transacional unindo mudança de status, engajamento e dedupe (exactly-once)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc aponta ausência de RPC que una na mesma transação status + record_engagement_signal + dedupe.
- **Fontes:** `docs/auditoria/CONTENCAO_INTEGRIDADE_WEBHOOKS_2026-08-26.md:21-23`
- **O que falta:** Criar uma RPC única e transacional (status + record_engagement_signal + marca de dedupe) e trocar as chamadas separadas nos webhooks por ela.
- **Evidência:** função "dedupe" ausente do banco real (functions.md)| cético: Os webhooks ainda fazem operações separadas: multichannel-status-webhook/index.ts:181 (reserva dedupe), com compensação manual em :164-174 e rpc record_engagement_signal separada em :248-249. inbound-email-webhook/index.ts:86,179,288,335,372 chama várias RPCs separadas. No banco real só existem record_engagement_signal e auto_pause_enrollment isoladas (functions/public/record_engagement_signal__7795eee600e34da9.sql). A fonte confirma a lacuna: docs/auditoria/CONTENCAO_INTEGRIDADE_WEBHOOKS_2026-08-26.md:21-23.

### F5424 · Hook duplicado useCreateWorkflow definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: admin/useApprovalWorkflows.ts e automation/useAutomationWorkflows.ts. Domínios diferentes (aprovação vs automação) — colisão de nome.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:429`
- **O que falta:** Renomear uma das definições (ex.: useCreateApprovalWorkflow) e ajustar imports.
- **Evidência:** Deduplicação não feita: src/hooks/admin/useApprovalWorkflows.ts:144 (importado em src/pages/ApprovalWorkflowsPage.tsx:43,48) e src/hooks/automation/useAutomationWorkflows.ts:82 (importado em src/pages/AutomationBuilder.tsx:49,59).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5425 · Hook duplicado useExecuteWorkflow definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: automation/useAutomationWorkflows.ts e src/hooks/useWorkflows.ts. Ambíguo — requer confirmação.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:430`
- **O que falta:** Escolher um motor/hook, remover ou renomear o outro e apontar os imports.
- **Evidência:** Duas definições vivas: src/hooks/automation/useAutomationWorkflows.ts:196 (AutomationBuilder.tsx:53,96) e src/hooks/useWorkflows.ts:126 (invoca workflow-executor em :136; usado em src/pages/WorkflowsPage.tsx:42,81).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5426 · Hook duplicado useWebhookDeliveries definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: src/hooks/useWebhooks.ts e src/hooks/win-loss/useWebhookDeliveries.ts. AMBOS: raiz → QualityReportView.tsx:6; win-loss → WebhookDeliveriesDrawer.tsx:14.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:416`
- **O que falta:** Renomear uma (ex.: useWinlossWebhookDeliveries) ou unificar.
- **Evidência:** Duas definições vivas: src/hooks/useWebhooks.ts:67 (src/components/debug/QualityReportView.tsx:19) e src/hooks/win-loss/useWebhookDeliveries.ts:19 (src/components/win-loss/WebhookDeliveriesDrawer.tsx:14).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2245 · GraphQL API

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta API GraphQL.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:209`
- **O que falta:** Habilitar pg_graphql (ou outro endpoint GraphQL) e documentar.
- **Evidência:** Snapshot supabase/extensions.md lista 9 extensões (pg_cron, pg_net, pg_stat_statements, pg_trgm, pgcrypto, plpgsql, supabase_vault, uuid-ossp, vector) — pg_graphql ausente. grep -rniE 'graphql' src supabase/functions → só src/integrations/supabase/types.ts (tipo gerado), nenhum cliente/endpoint/doc. grants.md:1357-1361 mostra apenas os schemas graphql/graphql_public padrão do Supabase.| cético: contexto/supabase/extensions.md:3-13 lista as extensões instaladas e pg_graphql não está entre elas. Os schemas graphql/graphql_public só aparecem em 'Default privileges' (contexto/supabase/grants.md:1344,1357-1362) e na lista de schemas internos excluídos (schemas.md:3), o que não prova extensão ativa. Nenhum uso de GraphQL em src além de types.ts gerado.

### F2258 · Integrações ERP (SAP, Oracle, TOTVS)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta integração com ERPs.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:58`
- **O que falta:** Tudo: conector ERP, credenciais, mapeamento, cron e UI.
- **Evidência:** ausente: ls supabase/functions| grep -i erp → 0; grep -rniE 'totvs\|\bsap\b\|oracle' src supabase/functions → só rótulos de UI: src/components/settings/ApiIntegrationSettings.tsx:107 (placeholder 'Ex: Sistema ERP, Bitrix24...'), src/pages/Orcamentos.tsx:387 (Label 'ID Externo (ERP/Ref)'), src/components/purchase-intelligence/PurchasePredictionCard.tsx:122 (string descritiva). Nenhum conector, function ou tabela de ERP. \| cético: ausente: ls supabase/functions \| grep -iE 'erp\|omie\|bling\|totvs\|sap' → 0; grep -iE 'erp\|omie\|bling\|totvs' tables.md (snapshot) → 0 tabelas. Só rótulos de UI citados pelo verificador.

### F2260 · Marketplace, Zapier e ERP

- **Tipo:** Integração externa
- **O que os docs afirmam:** Não iniciados.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255`
- **O que falta:** Tudo: marketplace, Zapier/Make e ERP.
- **Evidência:** ausente: grep -rniE 'zapier\|make\.com' src supabase → 0; grep -rni marketplace src --include=_.ts --include=_.tsx → 0; ls supabase/functions| grep -i erp → 0. Confirma 'não iniciados' (docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255). \| cético: ausente: grep -rliE 'zapier\|make\.com\|integromat\|sales.?navigator' src supabase → 0 (só docs/GAPS_CLASSE_MUNDIAL.md); ls supabase/functions \| grep -iE 'erp\|zapier\|marketplace' → 0.

### F2261 · Marketplace, Zapier/Make, ERP, LinkedIn Sales Navigator

- **Tipo:** Integração externa
- **O que os docs afirmam:** zapier/make.com/totvs/sap_ = 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:128`
- **O que falta:** Tudo: nenhum dos conectores existe.
- **Evidência:** ausente: grep -rniE 'zapier\|make\.com\|sales navigator\|totvs\|sap_' src supabase scripts → 0; 'linkedin' aparece apenas como valor de enum de canal (src/types/index.ts:45,134), sem integração. Nenhum conector funcional.| cético: ausente: grep -rliE 'zapier\|make\.com\|integromat\|sales.?navigator' src supabase → 0; ls supabase/functions \| grep -iE 'erp\|linkedin\|zapier' → 0; nenhuma tabela correspondente em tables.md.

### F2270 · Sync bidirecional Gmail/Outlook e calendário

- **Tipo:** Integração externa
- **O que os docs afirmam:** gmail/outlook/google calendar/text/calendar = 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:126`
- **O que falta:** Tudo: OAuth Google/Microsoft, sync de e-mail/eventos, tabelas e UI.
- **Evidência:** ausente: grep -rniE 'gmail\|outlook\|googleapis.com/calendar\|graph\.microsoft\|google_calendar\|text/calendar' src supabase/functions → 0; ls supabase/functions| grep -iE 'gmail\|outlook\|calendar\|google' → 0. Nenhum OAuth Google/Microsoft nem sync de eventos. \| cético: ausente: grep -rliE 'gmail\|outlook\|google ?calendar\|googleapis\|graph\.microsoft\|BEGIN:VCALENDAR' src supabase/functions → só src/index.css (import de Google Fonts). Existe inbound-email-webhook genérico (sem OAuth Gmail/Outlook), não é sync bidirecional.

### F2274 · Sync Gmail/Outlook e calendário

- **Tipo:** Integração externa
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255`
- **O que falta:** Tudo: OAuth e sync de e-mail/calendário.
- **Evidência:** ausente: grep -rniE 'gmail\|outlook\|googleapis.com/calendar\|graph\.microsoft\|google_calendar' src supabase/functions → 0; nenhuma pasta em supabase/functions com gmail/outlook/calendar. Confirma 'não iniciado' (README.md:255 da auditoria 2026-10-12).| cético: ausente: grep -rliE 'gmail\|outlook\|google ?calendar\|googleapis\|graph\.microsoft' src supabase/functions → só src/index.css (Google Fonts); nenhuma pasta gmail/outlook/calendar em supabase/functions.

### F2275 · Zapier/Make native app

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta app nativo Zapier/Make.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:59`
- **O que falta:** App Zapier/Make publicado usando api_tokens/webhooks e eventos de negócio reais.
- **Evidência:** ausente: grep -rniE 'zapier\|make\.com' src supabase scripts → 0. Pré-requisitos existem: rota /webhooks (src/routes/AppRoutes.tsx:517-520, WebhooksPage.tsx), dispatch-webhook na allowlist (deploy.yml:144) porém só dispara test.ping (src/hooks/useWebhooks.ts:173-176), tabelas api_tokens e webhooks com RLS (tables.md:25,389). Nenhum app Zapier/Make nem manifesto.| cético: ausente: grep -rliE 'zapier\|make\.com\|integromat' src supabase → 0; nenhum manifesto de app. dispatch-webhook está na allowlist (deploy.yml:144=1) mas é só pré-requisito.

### F2278 · SDKs oficiais (JS, Python, Ruby)

- **Tipo:** Outro
- **O que os docs afirmam:** Falta SDKs.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:211`
- **O que falta:** Tudo: SDKs JS/Python/Ruby e publicação.
- **Evidência:** ausente: find . -path ./node_modules -prune -o -iname '_sdk_' -print → 0; ls packages sdk sdks → inexistentes; package.json não publica pacote cliente. Nenhum SDK JS/Python/Ruby no repo.| cético: ausente: find . (sem node_modules/.git) -iname '_sdk_' -o -iname '*.gemspec' -o -iname setup.py → 0 (único pyproject.toml é tools/graphify, ferramenta interna); package.json:3 "private": true.

### F2280 · Analytics de uso da API

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255`
- **O que falta:** Criar api_request_logs (RLS) e tela de métricas por token/endpoint; incluir ranking-api na allowlist se usado.
- **Evidência:** ausente: grep -rniE 'api_request_logs\|api_usage\|api_analytics' src supabase scripts → 0 resultados; contexto/supabase/tables.md não lista tabela api_request_logs/api_usage (grep → 0). Único rastro: coluna usage_count incrementada em validate_api_token (contexto/supabase/functions/public/validate_api_token__969d36e50afbbc55.sql:16), chamada só por supabase/functions/ranking-api/index.ts, que NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144). api_tokens=0 linhas (stats.md:241).| cético: grep -riE 'api_request_logs\|api_usage\|api_analytics\|ApiUsage' src → 0 (confirmado); api_tokens=0 linhas (stats.md:241); ranking-api confirmado FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144 — não contém 'ranking-api').

### F2290 · Reprocesso de falhas do sync Bitrix24

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Sem reprocesso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:138`
- **O que falta:** Criar ação de retry em bitrix24-sync lendo bitrix24_sync_logs com erro.
- **Evidência:** supabase/functions/bitrix24-sync/index.ts só aceita ações sync-* (l.1054-1066: sync-companies-from-bitrix, sync-companies-to-bitrix, sync-deals-from-bitrix, sync-deals-to-bitrix, sync-all); grep -ni 'retry\|reprocess' no index.ts → só comentário de lock (l.999). src/components/bitrix/BitrixSyncHistory.tsx: grep -i 'button\|mutate\|retry\|reprocess' → 0; src/hooks/useBitrix24.ts:131-134 só dispara sync com action. Nenhum cron de reprocesso (cron.md:37 só bitrix24-sync-hourly).| cético: Confirmado: grep -i 'retry\|reprocess\|reprocessar' em supabase/functions/bitrix24-sync/index.ts → 0 ocorrências. cron.md:37 job 48 'bitrix24-sync-hourly' só dispara sync normal, sem reprocesso de falhas.

### F2296 · API analytics dashboard

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta dashboard de uso da API.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:214`
- **O que falta:** Criar api_request_logs e tela de analytics por token/endpoint.
- **Evidência:** Nenhuma rota/componente de analytics de API: grep -rniE 'api_request_logs\|api_usage\|api_analytics\|ApiUsage' src → 0 (só src/hooks/useApiTokens.ts e types.ts por 'api_tokens'). src/components/settings/ApiIntegrationSettings.tsx:195-198 exibe apenas 'Usos: usage_count' e 'Último uso' por token. Tabela api_request_logs ausente em contexto/supabase/tables.md (grep → 0); api_tokens=0 linhas (stats.md:241).| cético: Confirmado: grep -riE 'api_request_logs\|api_usage\|api_analytics\|ApiUsage' em src → 0 resultados (nenhum arquivo encontrado).

### F2304 · Tokens Bitrix24 criptografados

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** bitrix24-oauth grava access_token em texto plano nas settings.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:130`
- **O que falta:** Guardar bitrix24_access_token e bitrix24_refresh_token no Vault (vault.create_secret) ou cifrar com pgcrypto, e ler por uma função segura em bitrix24-oauth e bitrix24-sync. Remover ou restringir a policy 'Authenticated can view portfolio settings' (USING true).
- **Evidência:** supabase/functions/bitrix24-oauth/index.ts:157-168 faz upsert de tokens.access_token e tokens.refresh_token direto em portfolio_settings.setting_value. No banco real, setting_value é text (contexto/supabase/tables/public/portfolio_settings.md, coluna 3). Os únicos triggers da tabela são set_updated_at e update_portfolio_settings_updated_at (triggers.md:211-212), nenhum de cifra. Ausente: grep -rnEi 'encrypt\|vault\|pgp_' supabase/functions/bitrix24-oauth supabase/functions/bitrix24-sync → 0 resultados. Ausente: grep -ni bitrix contexto/supabase/vault.md → 0 resultados. Não existe nenhum artefato de criptografia, então não há o que chamar de PARCIAL. Agravante confirmado: a policy PERMISSIVE SELECT 'Authenticated can view portfolio settings' usa USING true para authenticated (portfolio_settings.md, seção Policies). Ela soma por OR com a policy 'non-sensitive' e anula o filtro de '%token%…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F2311 · Teste da #476 cobre a ligação no index.ts (resolução de salespeople.id) em execute-workflow

- **Tipo:** Teste
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Criar um teste que exercite execute-workflow/index.ts:113-116 (resolução login → salespeople.id). Exige extrair essa resolução para uma função testável.
- **Evidência:** Único teste em execute-workflow é contracts_test.ts, sem 'salespeople' nem 'login' (grep -> 0 resultados). O ponto real de resolução está em index.ts:113-116 (comentário 'FK salesperson_id → salespeople.id') sem teste associado. docs/prod-readiness.md:1006 já registra isso como falha de severidade baixa 'sem correção nesta rodada' — doc e código concordam.| cético: Correção na evidência do verificador: além de execute-workflow/contracts_test.ts, existe src/hooks/automation/executeWorkflowActions.test.ts:11,25,39, que testa actions.ts. Mas esse teste recebe o salespeople.id já pronto ('grava o salespeople.id recebido') e não exercita a resolução login → salespeople.id de execute-workflow/index.ts:113-116. Nenhum teste importa index.ts: grep -rln salespeople supabase/functions/execute-workflow/*_test.ts → 0. docs/prod-readiness.md:1011 lista a falha como 'sem correção nesta rodada'.

## Parcial (119)

### F2180 · API Tokens — geração para integrações externas

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Gerar tokens de API.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:599-601`
- **O que falta:** Hash do token + exibição única; incluir ranking-api (única function que valida api_tokens) na allowlist deploy.yml:144.
- **Evidência:** UI: src/components/settings/ApiIntegrationSettings.tsx:95-115 'Gerar Novo Token', montado em src/pages/Configuracoes.tsx:297 (rota /configuracoes AppRoutes.tsx:953). Hook src/hooks/useApiTokens.ts:29 rpc('generate_api_token') e :39-41 insert token em claro. Banco: tables/public/api_tokens.md:20 coluna `token text` (sem coluna hash), RLS sim 2 policies (:7-9); functions/public/validate_api_token__969d36e50afbbc55.sql compara `t.token = p_token` (texto puro). Token fica visível a qualquer momento (ApiIntegrationSettings.tsx:162-184 toggle olho + copiar), não 'exibido uma vez'. Única validação: supabase/functions/ranking-api/index.ts:22, mas `grep -c ranking-api .github/workflows/deploy.yml` → 0 (fora da allowlist ACTIVE, linha 144).| cético: Confirmado: tables/public/api_tokens.md:20 coluna `token text` sem hash; src/components/settings/ApiIntegrationSettings.tsx tem Eye/EyeOff (linhas 22…

### F2184 · Aba N8N em /admin/conexoes

- **Tipo:** Componente
- **O que os docs afirmam:** Página /admin/conexoes tem aba N8N para cadastrar/testar a conexão.
- **Fontes:** `docs/runbooks/n8n.md:6,20,26,33`
- **O que falta:** Adicionar 'test-integration-connection' à allowlist deploy.yml:144 ou apontar o teste para function deployada.
- **Evidência:** src/pages/admin/AdminConexoesPage.tsx:106 TabsTrigger 'n8n' e :116-117 monta N8nTab; src/components/admin/connections/N8nTab.tsx:22-31 grava via useCreateConnection kind 'n8n' em integration_connections (src/hooks/admin/useIntegrationConnections.ts:66; tabela RLS sim, 1 policy). N8nTab não tem botão testar (só 'Plus'/criar, :75); o teste existe em ConnectionsOverviewTable.tsx:154 → useTestConnection (useIntegrationConnections.ts:128 invoke 'test-integration-connection'), mas `grep -c test-integration-connection .github/workflows/deploy.yml` → 0: function fora da allowlist, não roda em produção.| cético: Confirmado: src/components/admin/connections/N8nTab.tsx:17-80 só tem formulário de cadastro (Plus/'Cadastrar'), sem botão de teste próprio; useTestConnection (src/hooks/admin/useIntegrationConnections.ts:124-129) invoca 'test-integration-connection', que está ausente da allowlist (`grep …

### F2185 · Analytics de uso da API

- **Tipo:** Componente
- **O que os docs afirmam:** Só existe api_tokens; não há métrica de uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:132`
- **O que falta:** Tabela api_usage + registro por request + painel.
- **Evidência:** Só contador por token: tables/public/api_tokens.md:25-26 colunas last_used_at/usage_count, incrementadas em functions/public/validate_api_token__969d36e50afbbc55.sql (UPDATE usage_count+1); exibidas em src/components/settings/ApiIntegrationSettings.tsx:195-199 ('Usos:'). Ausente: `ls tables/public| grep -i api_usage` → 0; `grep -rn api_usage src supabase/functions` → 0 resultados. Sem série temporal, sem dashboard de requests. \| cético: Confirmado: `grep -rn api_usage src supabase/functions` → 0 resultados; `ls .../tables/public \| grep -i api` só retorna api_tokens.md. Só existe contador usage_count/last_used_at em api_tokens, sem tabela de uso detalhado.

### F5405 · AutomationRulesPanel no Admin Dashboard

- **Tipo:** Componente
- **O que os docs afirmam:** Painel de regras de automação com listagem, toggle ativar/pausar e logs em tempo real.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:587-587`
- **O que falta:** Assinatura realtime em automation_runs (postgres_changes + tabela na publicação supabase_realtime) ou refetchInterval.
- **Evidência:** Montado: src/pages/AdminDashboard.tsx:21,193. Logs via useAutomationLogs (src/hooks/automation/useAutomationRules.ts:53-71) = useQuery com staleTime 60s, sem tempo real; ausente: grep -nE 'channel\|realtime\|postgres_changes\|refetchInterval' AutomationRulesPanel.tsx useAutomationRules.ts → 0; automation_runs fora da publicação realtime (supabase/tables/public/automation_runs.md:10).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5409 · Componente/tela FeatureFlagsAdmin (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** PARCIAL: 1 flag semeada (20261002000000) consumida em useRaceSmartNotifications; src/pages/FeatureFlagsAdmin.tsx e src/components/settings/FeatureFlagsAdmin.tsx coexistem.| `src/components/settings/FeatureFlagsAdmin.tsx:28,33-42`; `Configuracoes.tsx:209`; implementação duplicada da página.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:224`, `docs/estado/08_ADMIN_SEGURANCA.md:124`
- **O que falta:** Consolidar numa única tela de admin de flags e remover/redirecionar a duplicata.
- **Evidência:** Duas implementações vivas: src/pages/FeatureFlagsAdmin.tsx (279 linhas; lazyPages.ts:290-291; AppRoutes.tsx:167,1040) e src/components/settings/FeatureFlagsAdmin.tsx (308 linhas; Configuracoes.tsx:20,354). Critério 'uma única implementação' não atendido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3708 · Nodes Trigger / Condition / Action no builder

- **Tipo:** Componente
- **O que os docs afirmam:** Três tipos de nó.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:399-399`
- **O que falta:** Criar os componentes TriggerNode, ConditionNode e ActionNode e registrá-los em nodeTypes. Gravar type='trigger'\|'condition'\|'action' nos nós e publicar workflow-executor.
- **Evidência:** O builder React Flow está montado em /workflows (src/routes/AppRoutes.tsx:549; src/pages/WorkflowsPage.tsx:4 e :331). Trigger, Condição e Ação existem só como itens de paleta (WorkflowsPage.tsx:49-58). Todo nó é criado com type:'default' (:63 e :134), e a posição usa Math.random (:135). Não existem nós customizados: grep -rniE 'TriggerNode\|ConditionNode\|ActionNode\|nodeTypes' src → 0. O executor espera next.type==='condition'/'action' (supabase/functions/workflow-executor/index.ts:125 e :136), mas está fora da allowlist (grep -cx workflow-executor na linha 144 do deploy.yml → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3709 · Quote Sync audit panel em /admin

- **Tipo:** Componente
- **O que os docs afirmam:** Auditoria de sync de orçamentos.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:582-582`
- **O que falta:** Publicar receive-quote-webhook ou apontar o painel de /admin para quote_sync_inbound_log. Hoje nenhuma function publicada alimenta quote_sync_logs.
- **Evidência:** O painel QuoteSyncLogsPanel lê quote_sync_logs (src/components/admin/QuoteSyncLogsPanel.tsx:14-15) e está montado em /admin (src/pages/AdminDashboard.tsx:22 e :182). A tabela existe com RLS (tables.md:269). Quem grava é receive-quote-webhook/index.ts:153,300,323, que está FORA da allowlist (grep -cx receive-quote-webhook → 0). Existe ainda /admin/quote-sync-inbound (AppRoutes.tsx:981), que lê quote_sync_inbound_log (RLS, tables.md:268); essa tabela é alimentada por receive-quote-sync, que está na allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5410 · WebhookSimulationPanel e QualityReportView em WebhooksPage

- **Tipo:** Componente
- **O que os docs afirmam:** `src/components/debug/WebhookSimulationPanel.tsx`, `QualityReportView.tsx` montados em `WebhooksPage.tsx:159-160`.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:156`
- **O que falta:** Publicar stress-test-contracts (vaga na allowlist) ou remover/desabilitar o painel de simulação.
- **Evidência:** Montados em src/pages/WebhooksPage.tsx:46-47,266-267, mas WebhookSimulationPanel invoca 'stress-test-contracts' (src/components/debug/WebhookSimulationPanel.tsx:43), ausente da allowlist ACTIVE de .github/workflows/deploy.yml:144 (100 nomes; grep -cx stress-test-contracts → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2190 · API pública documentada (api_tokens, docs/API.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Parcial.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:133`
- **O que falta:** Deployar ranking-api e documentar endpoints autenticados por api_tokens com exemplos.
- **Evidência:** api_tokens existe com RLS (tables/public/api_tokens.md:7-9). docs/API.md tem 800 linhas e lista funções (ex.: :154 ranking-api), mas só ranking-api aceita api_tokens (supabase/functions/ranking-api/index.ts:22 validate_api_token) e ela está fora da allowlist (`grep -c ranking-api .github/workflows/deploy.yml` → 0), logo nenhum endpoint documentado funciona com token em produção.| cético: api_tokens com RLS confirmado (2 policies, tables/public/api_tokens.md:58-76); docs/API.md tem 800 linhas (`wc -l` confirmado); ranking-api é a única function que usa validate_api_token e está fora da allowlist (confirmado 0 ocorrências em deploy.yml:144).

### F2191 · API pública documentada (OpenAPI/SDK)

- **Tipo:** Doc/config
- **O que os docs afirmam:** docs/API.md e ApiIntegrationSettings; validate_api_token só em ranking-api; sem OpenAPI nem SDK.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:131`
- **O que falta:** OpenAPI + SDK, ou mais endpoints deployados com api_tokens.
- **Evidência:** docs/API.md existe (800 linhas); src/components/settings/ApiIntegrationSettings.tsx montado em Configuracoes.tsx:297; validate_api_token existe no banco (functions/public/validate_api_token__969d36e50afbbc55.sql) e é chamada só por supabase/functions/ranking-api/index.ts:22 (`grep -rn validate_api_token supabase/functions` → 1 function). Sem OpenAPI nem SDK (find openapi* → 0). ranking-api fora da allowlist deploy.yml:144.| cético: Mesma evidência de F2189/F2190 confirmada: sem openapi*, ranking-api fora da allowlist.

### F2196 · Bucket report-exports (privado) existente nos dois ambientes

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bucket report-exports existe em origem e destino, público=não, 0 objetos; 14 policies de storage iguais.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:446-456`
- **O que falta:** Consumidor real ou descontinuação documentada.
- **Evidência:** Bucket existe: supabase/storage.md:10 `report-exports` público=não, 50 MB; policies supabase/policies.md:1039-1040 (report_owners_can_read/write_exports por pasta). Consumidor literal: `grep -rn report-exports src supabase/functions` → só supabase/functions/_shared/canonical-hardening_contract_test.ts (teste de contrato), nenhum código de produção grava/lê o bucket; nenhuma decisão de descontinuação documentada encontrada.| cético: Bucket confirmado em storage.md:10 (50.0 MB, não público); `grep -rn report-exports src supabase/functions` só retorna supabase/functions/_shared/canonical-hardening_contract_test.ts:195 (arquivo de teste), nenhum código de produção grava/lê o bucket.

### F2202 · G10 Completar documentação da API pública

- **Tipo:** Doc/config
- **O que os docs afirmam:** docs/API.md parcial.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:171`
- **O que falta:** Documentar endpoints que aceitam api_tokens e deployar ranking-api.
- **Evidência:** docs/API.md documenta funções (800 linhas, ex.: :154 ranking-api, :198 test-integration-connection) mas quase todas como 'Bearer manual · verify_jwt' (JWT), não api_tokens; única function com api_tokens é ranking-api (supabase/functions/ranking-api/index.ts:22), fora da allowlist deploy.yml:144.| cético: ranking-api confirmada fora da allowlist (deploy.yml:144); é a única function usando api_tokens/validate_api_token.

### F2203 · Handoff P030: Reconciliar contratos de dados e storage (privacidade, owner-folder, URLs públicas)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Fila canônica do handoff (onda 3): Reconciliar contratos de dados e storage (privacidade, owner-folder, URLs públicas). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:316-316`
- **O que falta:** Trocar getPublicUrl por createSignedUrl ou remover a function obsoleta; registrar reconciliação do contrato de storage.
- **Evidência:** Contrato violado: supabase/functions/receive-quote-webhook/index.ts:285 `storage.from("quote-pdfs").getPublicUrl(pdfPath)` em bucket privado (storage.md:9 público=não) — URL pública inútil/incoerente; a function não está na allowlist deploy.yml:144 (ativa é receive-quote-sync, que não usa storage: grep getPublicUrl → 0). export-winloss-pdf usa createSignedUrl (index.ts:104), coerente. Owner-folder nas policies: policies.md:1027-1040. Nenhum doc registra reconciliação concluída.| cético: Confirmado: supabase/functions/receive-quote-webhook/index.ts:285 usa `.getPublicUrl(pdfPath)` no bucket quote-pdfs, que é privado (storage.md:9 público=não); a allowlist deploy.yml:144 tem 'receive-quote-sync' mas não 'receive-quote-webhook' (grep confirma apenas receive-quote-sync na linha).

### F2204 · Plano 30/08 etapa 30 (P030): Reconciliar contratos de dados e storage (privacidade, owner-folder, URLs públicas)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 30 do plano de 100 etapas (auditoria 30/08; = P030 do handoff): Plano de migração/correção por bucket e fluxo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:682-682`
- **O que falta:** Trocar getPublicUrl por createSignedUrl em receive-quote-webhook/index.ts:285 (e decidir se a function entra na allowlist); revisar owner-folder nas policies de storage dos demais buckets privados.
- **Evidência:** storage.md (snapshot real) mostra quote-pdfs como bucket PRIVADO ("não" público). Apesar disso, supabase/functions/receive-quote-webhook/index.ts:285-287 chama `supabase.storage.from("quote-pdfs").getPublicUrl(pdfPath)` e grava esse valor em `quotes.pdf_url` — URL pública gerada para um bucket privado, exatamente o contrato quebrado que a etapa 30 do plano queria reconciliar. export-winloss-pdf (bucket winloss-reports, também privado) não apresenta o mesmo padrão (grep sem ocorrência de getPublicUrl nesse arquivo).| cético: Confirmado: storage.md (snapshot) linha do bucket quote-pdfs = público 'não'; supabase/functions/receive-quote-webhook/index.ts:285 usa getPublicUrl(pdfPath) nesse bucket privado (único getPublicUrl em supabase/functions; src sem ocorrência). export-winloss-pdf/index.ts:88-104 está correto (bucket privado winloss-reports, contentType text/markdown compatível com o mi…

### F2205 · REST API documentada (OpenAPI/Swagger)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Falta API REST com OpenAPI.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:208`
- **O que falta:** Publicar openapi.yaml real e colocar ranking-api (único endpoint que valida api_tokens) na allowlist de deploy; hoje os tokens gerados na UI não autenticam nada em produção.
- **Evidência:** docs/API.md existe (800 linhas, gerado por scripts/gen-api-catalog.mjs) mas é um catálogo Markdown, não uma spec OpenAPI/Swagger — nenhum arquivo openapi.yaml/swagger.* no repo (find/grep sem resultado). Tabela `api_tokens` existe (supabase/migrations/20260330135126_...sql:3) e há UI (src/hooks/useApiTokens.ts) para gerar tokens, mas nenhuma edge function em supabase/functions/*/index.ts lê `api_tokens` para autenticar requisições (grep sem ocorrência) — os tokens não protegem nenhum endpoint.| cético: Correção da evidência inicial: existe consumidor de api_tokens — supabase/functions/ranking-api/index.ts:22 chama rpc('validate_api_token') e grava api_token_id (linhas 297/356); a função public.validate_api_token existe no banco real (functions.md:390) e a tabela public.api_tokens existe com RLS (tables.md:25). Porém ranking-api NÃO está na allowlist ACTIVE (deploy.yml:144), logo nenhum …

### F2206 · Runbooks de integrações (bitrix24, twilio, elevenlabs, email, whatsapp)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 69 P: docs/runbooks/*; falta matriz configured/degraded com health.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:71`
- **O que falta:** Matriz configured/degraded em cada runbook e um health check de integrações efetivamente deployado (health/test-integration-connection fora da allowlist).
- **Evidência:** Os 5 arquivos existem: docs/runbooks/bitrix24.md, twilio.md, elevenlabs.md, email-transacional.md, whatsapp-multichannel.md. Nenhum deles (exceto uma menção avulsa em elevenlabs.md:11 sobre health retornar 404) traz matriz configured/degraded com health check, conforme grep -niE "health\|configur\|degraded" por arquivo.| cético: Os 5 runbooks existem (docs/runbooks/bitrix24.md 47 linhas, twilio.md 53, elevenlabs.md 50, email-transacional.md 55, whatsapp-multichannel.md 52); bitrix24.md sem nenhuma ocorrência de health/configured/degraded. A parte 'health check' também falha no código: as functions de checagem de integração supabase/functions/health e supabase/functions/test-integration-connection NÃO estão na allowlist ACTIVE (deploy.yml:144), e elevenlabs.md:11 registra 'health retorna 404 em produção'.

### F2207 · Secret ADMIN_NOTIFICATION_EMAIL (destinatário de alertas internos)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Destinatário padrão de alertas internos.
- **Fontes:** `docs/runbooks/email-transacional.md:20`
- **O que falta:** send-alert-notifications não lê o secret nem está deployada; os 2 leitores diretos estão fora da allowlist; só a escalação compartilhada usa o secret em produção, e apenas como fallback.
- **Evidência:** `ADMIN_NOTIFICATION_EMAIL` é lido em supabase/functions/notify-critical-pattern/index.ts:19 e supabase/functions/winloss-webhook-health-monitor/index.ts:229 (escalação), mas NÃO em supabase/functions/send-alert-notifications/index.ts — essa function usa `notification_preferences.email` (linha 335) e `body.recipientEmail` (linhas 312-318), sem qualquer `Deno.env.get('ADMIN_NOTIFICATION_EMAIL')` (grep sem ocorrência no arquivo).| cético: Leitores diretos: notify-critical-pattern/index.ts:19 e winloss-webhook-health-monitor/index.ts:229 — ambas FORA da allowlist ACTIVE (deploy.yml:144), embora winloss-webhook-health-monitor tenha cron (cron.md:32), que dispara uma function não deployada. Leitor indireto em produção: _shared/alert-escalation.ts:120 usa ADMIN_NOTIFICATION_EMAIL como fallback de ALERT_ESCALATION_EMAIL, importado por functions deployadas (cron-failure-alerter, wal-health-alert…

### F2219 · verify_jwt=false somente em log-web-vitals, receive-quote-sync, email-unsubscribe e migrate-helper

- **Tipo:** Doc/config
- **O que os docs afirmam:** Em supabase/config.toml, apenas log-web-vitals, receive-quote-sync, email-unsubscribe e migrate-helper estão com verify_jwt=false.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:184-184`
- **O que falta:** Revisão formal das 22 functions públicas com proteção alternativa (HMAC/rate limit) documentada e atualização da auditoria.
- **Evidência:** supabase/config.toml tem hoje 22 functions com `verify_jwt = false` (grep -c), não as 4 citadas pela auditoria de 2026-08-26 (log-web-vitals, receive-quote-sync, email-unsubscribe, migrate-helper). `migrate-helper` foi de fato removida (supabase/config.toml:85, comentário "migrate-helper removido: edge function aposentada no V2"), mas as outras 18 (campaign-health-alert, detect-client-churn-alerts, generate-urgent-client-tasks, notify-v4-quote-status, check-v4-callback-alerts, cron-failure-alerter, process-call-recording-ingest, edge-retry-threshold-alert, deal-risk-digest, email-bulk-retry, receive-quote-webhook, report-embed-public, inbound-email-webhook, bitrix24-oauth, whatsapp-inbound-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml, health) não estavam na lista do doc de 2026-08-26 — a maioria tem comentário de justificativa de proteção alternativa no pr…

### F2220 · Webhooks externos com verify_jwt=false (6/7; get-client-ip ausente)

- **Tipo:** Doc/config
- **O que os docs afirmam:** JÁ RESOLVIDO (6/7): receive-quote-webhook, inbound-email-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml, report-embed-public declarados.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:255`
- **O que falta:** Colocar as 3 webhooks na allowlist (ou corrigir a afirmação '6/7').
- **Evidência:** supabase/config.toml confirma verify_jwt=false para as 6 webhooks citadas (receive-quote-webhook, inbound-email-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml, report-embed-public) e get-client-ip de fato não tem entrada (fica com verify_jwt=true padrão), batendo com "6/7; get-client-ip ausente". Porém, cruzando com a allowlist ACTIVE de produção (.github/workflows/deploy.yml:144, parseada via Python), apenas inbound-email-webhook, multichannel-status-webhook, report-embed-public e receive-quote-sync estão de fato deployadas; receive-quote-webhook, twilio-call-status, twilio-call-twiml e get-client-ip NÃO estão na allowlist e por isso não rodam em produção (AGENTS.md §6: função fora da allowlist não roda mesmo existindo no repo).| cético: config.toml:46/79/82 configuram receive-quote-webhook, twilio-call-status e twilio-call-twiml com verify_jwt=false, mas a…

### F2221 · 137 edge functions referenciadas no front existem em supabase/functions

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: 137 nomes literais referenciados existem; invokes dinâmicos em BackendAutomationMonitor.tsx:72 e useQuickAction.ts:42.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:194-195`
- **O que falta:** 22 functions chamadas pela UI existem no repo mas não estão deployadas (fora da allowlist de deploy.yml:144, limite de 100): incluí-las trocando por functions sem chamador, ou remover/ocultar as chamadas na UI. A contagem 137 não se reproduz (94).
- **Evidência:** Varredura de functions.invoke('<nome>') e functions/v1/<nome> em src/ dá 94 nomes únicos (não 137); todos têm pasta em supabase/functions/ (critério literal OK). Porém, comparando com a allowlist ACTIVE (.github/workflows/deploy.yml:144, 100 nomes), 22 nomes chamados pelo front estão fora dela e não rodam em produção: coaching-impact-summary, geocode-proxy, nlq-query, push-subscribe, qbr-generator, qbr-scheduler, renewal-automation, report-builder-execute, rotate-daily-challenges, salesperson-coaching, schedule-optimal-send, sdr-consecutive-alerts, send-quote-to-client, send-time-optimizer, sequence-ab-promote, sequence-enroll, snapshot-forecast, stress-test-contracts, summarize-call-recording, twilio-click-to-call, winloss-webhook-replay, workflow-executor. Chamadores confirmados: src/components/quotes/QuoteCard.tsx:61 (send-quote-to-client), src/hooks/nlq/useNLQ.ts:53 (nlq-query), src…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5420 · Edge function dispatch-webhook (13 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** dispatch-webhook dispara webhooks registrados com payload arbitrário sem auth.| Reforço: qualquer JWT válido envia event_type/payload assinados com HMAC do webhook. \| dispatch-webhook aceita event_type/payload/__replay_of de qualquer autenticado e assina com secret real. \| dispatch-webhook permite a qualquer autenticado escolher evento/payload e assinar com segredo real. \| Doc: dispatch-webhook administrativo sem allowlist de hosts nem bloqueio de IPs privados/link-local. \| Doc confirma dispatch-webhook valida JWT + role admin antes do service_role. \| Dispatcher registra falhas em webhook_deliveries mas não reprocessa; roadmap #19 pede retry com backoff. \| Catálogo API.md lista a edge…
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:126-143`, `docs/auditoria/RELATORIO_FALHAS.md:712-715`, `docs/auditoria/RELATORIO_FALHAS.md:438-441`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:173-173`, `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:75`, `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:28` e mais 7
- **O que falta:** Ligar eventos reais do sistema ao dispatch-webhook e criar reprocessamento com backoff das entregas falhas.
- **Evidência:** Auth JWT + is_admin_or_manager (supabase/functions/dispatch-webhook/index.ts:68-91), isSafeWebhookUrl (:23,184), na allowlist deploy.yml:144. Único chamador envia 'test.ping' (src/hooks/useWebhooks.ts:173-176); ausente: grep dispatch-webhook em outras functions, triggers.md, cron.md, functions/ do banco → 0; grep -Ei 'retry\|backoff' dispatch-webhook/index.ts → 0; webhooks e webhook_deliveries com 0 linhas (stats.md:333-334).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5421 · Edge function execute-workflow (12 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 217 linhas; chamador: FE src/hooks/automation/useAutomationWorkflows.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): activities(2228), agenda_events(0), automation_runs(39). Classificação do doc: IMPLEMENTADO_TOTAL.| Doc: dois motores de automação paralelos (automation_workflows/automation_runs × workflows/workflow_executions). \| execute-workflow/index.ts:113-139 trata só create_task, log_activity e update_stage; as outras 3 ações viram `unsupported` com run `success`; nenhum cron/trigger chama a função (B10). \| Ação "registrar atividade" sempre falhava (enum outcome inválido e id de login) e "criar tarefa" gravava id errado; corrigido (#476), mas o deploy da função d…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:376-376`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:326-326`, `docs/prod-readiness.md:251`, `docs/prod-readiness.md:979`, `docs/FUNCIONALIDADES_SISTEMA.md:585-585`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:105-105` e mais 6
- **O que falta:** Implementar send_notification/assign_owner, criar disparador (trigger/cron) e validar ownership/idempotência do sale_id.
- **Evidência:** Na allowlist deploy.yml:144; chamador manual src/hooks/automation/useAutomationWorkflows.ts:205. send_notification/assign_owner caem em 'unsupported' (supabase/functions/execute-workflow/index.ts:8,137) e o construtor as oferece (src/pages/AutomationBuilder.tsx:74,77). Sem disparador: grep execute-workflow em cron.md, triggers.md, functions/ → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5422 · Edge function external-db-bridge (15 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `external-db-bridge` na categoria "Integrações" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "table, rpcName, columns, filters, data, limit, offset, countMode" e resposta "JSON {error, data}".| Edge function external-db-bridge declarada como "Ativa". \| Ponte para banco externo da GIFT STORE. \| 341 linhas; chamador: FE src/components/admin/ExternalDBSettings.tsx; verify_jwt true (default); tabelas tocadas (linhas em produção): query_telemetry(0). Classificação do doc: PARCIAL. \| Edge function que executa queries no banco externo (Promo Gifts) e mede todas as execuções. \| Doc classifica como REAL. Chamador(es): FE components/admi…
- **Fontes:** `docs/API.md:196-196`, `docs/FUNCIONALIDADES_SEM_UI.md:105`, `docs/FUNCIONALIDADES_COMPLETAS.md:498-498`, `docs/estado/10_EDGE_FUNCTIONS.md:379-379`, `docs/TELEMETRY_MODULE_DOCS.md:36-37,72`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:108-108` e mais 9
- **O que falta:** Devolver erro genérico ao cliente (detalhe só em log); confirmar secrets e uso real (query_telemetry com 0 linhas).
- **Evidência:** Allowlist de tabelas/RPCs (external-db-bridge/index.ts:82,100,174) e is_admin_or_manager (:142); na allowlist deploy.yml:144; chamador ExternalDBSettings.tsx:27 montado em AdminDashboard.tsx:24,172. Erros crus ao cliente: index.ts:266 (selectError.message), 307 (rpcError.message), 363 (result.error.message), 383 (err.message). Secrets EXTERNAL_SUPABASE_* não verificáveis.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3712 · Edge function push-subscribe (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `push-subscribe` na categoria "Multichannel / Push" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "Deno, user_id, action" e resposta "JSON".| Doc lista a edge function `push-subscribe` (#17) — inscrição em push notifications. Auth: JWT. \| 93 linhas; chamador: FE src/hooks/usePushNotifications.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): push_subscriptions(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/usePushNotifications.ts:58,136 (+1). VAPID_PUBLIC_KEY. \| push-subscribe/index.ts:32 lê VAPID_PUBLIC_KEY; push_subscriptions = 0. \| Funções de push ativas; falta centro …
- **Fontes:** `docs/API.md:218-218`, `docs/FUNCIONALIDADES_COMPLETAS.md:507-507`, `docs/FUNCIONALIDADES_SISTEMA.md:524-524; docs/FEATURE_SUMMARY.md:79-79`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/10_EDGE_FUNCTIONS.md:416-416`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:147-147` e mais 4
- **O que falta:** Publicar push-subscribe e send-push-notification (estão fora da allowlist de deploy.yml:144). Falta ainda o centro de preferências de push.
- **Evidência:** supabase/functions/push-subscribe/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/usePushNotifications.ts| cético: supabase/functions/push-subscribe/index.ts existe e é chamada em src/hooks/usePushNotifications.ts:58,136,187. A tabela public.push_subscriptions existe com RLS e 8 policies (tables.md:258). A crítica de segurança dos docs já foi corrigida: index.ts:74 usa getUserClient e :89 rejeita user_id diferente do JWT. Mas push-subscribe está FORA da allowlist (grep -cx push-subscribe da lista em deploy.yml:144 → 0), e send-push-notification também.

### F3713 · Edge function test-integration-connection (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `test-integration-connection` na categoria "Integrações" com auth "Bearer manual · verify_jwt", método "qualquer", payload "—" e resposta "SSE/stream {error, ok}".| 164 linhas; chamador: FE src/hooks/admin/useIntegrationConnections.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): integration_health_checks(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/admin/useIntegrationConnections.ts:130. EXTERNAL_SUPABASE_ANON_KEY. \| Testa a conexão n8n via healthz com header X-N8N-API-KEY; fallback env N8N_API_KEY. \| supabase/functions/test-integration-connection existe no repo (citada em src/: sim); sond…
- **Fontes:** `docs/API.md:198-198`, `docs/estado/10_EDGE_FUNCTIONS.md:461-461`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:193-193`, `docs/runbooks/n8n.md:8-10,21`, `docs/prod-readiness.md:417`, `docs/FAQ_TROUBLESHOOTING.md:51`
- **O que falta:** Publicar test-integration-connection (fora da allowlist de deploy.yml:144). Sem isso, o botão de teste de conexão em /admin/conexoes falha em produção.
- **Evidência:** supabase/functions/test-integration-connection/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/admin/useIntegrationConnections.ts| cético: A function existe, e src/hooks/admin/useIntegrationConnections.ts:128 a chama. As tabelas integration_health_checks e integration_connections existem com RLS (tables.md:183-184). Mas test-integration-connection está FORA da allowlist (deploy.yml:144; grep -cx → 0). Ela só grava status 'success'\|'failure' (test-integration-connection/index.ts:149).

### F3714 · Edge function workflow-executor (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 182 linhas; chamador: FE src/hooks/useWorkflows.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): workflow_executions(0), workflows(0). Classificação do doc: PARCIAL.| Executa workflows definidos no builder. \| Doc classifica como REAL. Chamador(es): FE hooks/useWorkflows.ts:136. DUPLICATA conceitual de execute-workflow (workflows/workflow_executions). \| supabase/functions/workflow-executor existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| Executar ações reais, callbacks assinados, retries/DLQ e estados truthful. Saída esperada: E2E de sucesso/falha/retry.…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:474-474`, `docs/FUNCIONALIDADES_COMPLETAS.md:401-401`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:207-207`, `docs/prod-readiness.md:432`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:742-742`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:218-218` e mais 4
- **O que falta:** Publicar a function ou unificar com execute-workflow, executar ações reais com status fiel, e ter retry/DLQ e um gatilho real (cron ou evento).
- **Evidência:** supabase/functions/workflow-executor/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/useWorkflows.ts| cético: Fora da allowlist (deploy.yml:144; grep -cx workflow-executor → 0), chamada só por src/hooks/useWorkflows.ts:136. As ações continuam simuladas: workflow-executor/index.ts:136-143 grava 'Ação ... executada (simulado)' com status 'ok', e :156 marca a execução como 'success'. Os nós vindos do builder têm type 'default' (WorkflowsPage.tsx:134), então as ramificações condition/action (:125,:136) nunca disparam. Há um motor duplicado, execute-workflow, que está na allowlist.

### F2224 · Idempotência por chave natural com onConflict (provider,message_id / source,external_id)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc afirma 51 onConflict em 43 arquivos com chaves naturais para dedupe de webhooks e sync.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:151`
- **O que falta:** Criar UNIQUE constraint/índice não parcial em support_tickets(source, external_id) (ou ajustar o upsert ao predicado); propagar upsertError em helpdesk-sync; deployar whatsapp-inbound-webhook (incluir na allowlist).
- **Evidência:** (provider,message_id) OK: supabase/functions/inbound-email-webhook/index.ts:306-321 faz upsert em inbound_reply_events com onConflict 'provider,message_id', coberto pelo índice único não parcial uq_inbound_reply_events_provider_message_id (supabase/indexes.md:601). (source,external_id) quebrado: supabase/functions/helpdesk-sync/index.ts:162-164 faz upsert em support_tickets com onConflict 'source,external_id', mas o banco real só tem o índice único PARCIAL uniq_support_tickets_external ... WHERE (external_id IS NOT NULL) (tables/public/support_tickets.md:52; indexes.md:1213) e nenhuma constraint UNIQUE (support_tickets.md:38-41: só pkey e FK); ON CONFLICT sem predicado não infere índice parcial (erro 42P10). O erro é engolido: helpdesk-sync/index.ts:165-167 calcula upserted=0 e responde ok:true. Além disso supabase/functions/whatsapp-inbound-webhook/index.ts:477 (provider,message_id) es…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3715 · S-07 Webhooks com autenticação de origem insuficiente e escrita com service role

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: endpoints de callback sem assinatura/timestamp/dedupe/RBAC suficientes antes do deploy.
- **Fontes:** `docs/auditoria/SIMULACAO_CENARIOS_ONDA_0_2026-08-26.md:32`
- **O que falta:** Aplicar assinatura + timestamp + dedupe em todo endpoint público restante (receive-quote-webhook, winloss-webhook-*) e reduzir a escrita com service role. Publicar os webhooks Twilio/WhatsApp já endurecidos, se forem usados.
- **Evidência:** O hardening compartilhado existe em supabase/functions/_shared/webhook-auth.ts: timingSafeEqual :49, verifyHmacSha256Signature :98, isFreshUnixTimestamp :111, verifyResendSvixSignature :124, verifyTwilioSignature :177, verifyMetaSignature :219 e verifySendGridSignature :298. Ele é usado só por inbound-email-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml e whatsapp-inbound-webhook (grep -l webhook-auth). Desses, só inbound-email-webhook e multichannel-status-webhook estão na allowlist; twilio-call-* e whatsapp-inbound-webhook estão fora. receive-quote-webhook e as winloss-webhook-* não usam webhook-auth.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5427 · Hook useBitrix24 (4 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** src/hooks/useBitrix24.ts orquestra oauth/sync.| Doc lista o hook `useBitrix24.ts` — integração Bitrix24. \| L234 P: useBitrix24.ts:112-121. \| authorize() cria setInterval 3s e setTimeout 2min sem refs/cleanup no unmount.
- **Fontes:** `docs/estado/13_INTEGRACOES.md:64`, `docs/DOCUMENTACAO_SISTEMA.md:874,1267-1272`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:291`, `docs/auditoria/RELATORIO_FALHAS.md:234-237`
- **O que falta:** Guardar interval/timeout em useRef e limpar no cleanup de um useEffect.
- **Evidência:** Hook existe e bitrix24-oauth/bitrix24-sync estão na allowlist deploy.yml:144. Timers locais sem ref/cleanup: setInterval/setTimeout em src/hooks/useBitrix24.ts:112-121; import só de useState (:1); grep -nE 'useRef\|useEffect' useBitrix24.ts → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2226 · Auto-sync N8N do grafo graphify em até 15 min

- **Tipo:** Integração externa
- **O que os docs afirmam:** Divergência entre HEAD e "Built from commit" é corrigida por automação N8N.
- **Fontes:** `docs/agentes/contexto-gerado.md:23`
- **O que falta:** Workflow N8N de sync do grafo versionado/verificável e o GRAPH_REPORT.md acompanhando HEAD em ≤15 min (hoje defasado ~24 dias e apontando para commit inexistente). O painel N8N externo não foi acessível nesta sessão.
- **Evidência:** graphify-out/GRAPH_REPORT.md é versionado (git ls-files graphify-out → GRAPH_REPORT.md, manifest.json) e diz 'Built from commit: 02a29b65' (GRAPH_REPORT.md:17), commit inexistente no histórico (git cat-file -t 02a29b65 → Not a valid object name), enquanto HEAD = 90170947d (2026-11-20). Último commit que tocou o arquivo: 1e3a191b2 de 2026-10-27, ~24 dias antes do HEAD; os 10 commits que o tocaram são PRs de agentes (devin-ai-integration[bot]/adm01-debug), nenhum de automação N8N. Só existe rebuild local via hook (.husky/post-commit:2-4 'graphify-hook-start'). Nenhum artefato de sync N8N: grep -rli n8n .github/workflows → só ci-failure-alert.yml (alerta de CI). A única menção ao SLA é docs/agentes/contexto-gerado.md:23.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F2227 · B7 integrações meio (PR #270)

- **Tipo:** Integração externa
- **O que os docs afirmam:** LEDGER: EM VOO, PR #270 OPEN fix/hermes-908909-integracoes-meio.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:16`
- **O que falta:** Deployar whatsapp-inbound-webhook e send-push-notification; concluir o OAuth Bitrix24 em produção (gravar tokens).
- **Evidência:** PR #270 (`fix/hermes-908909-integracoes-meio`) já está MERGED (merged_at 2026-10-14T12:24:52Z, merge_commit e65414999cb23bb79c56eb5e05ca4d07ee6917df) — não mais "OPEN" como o LEDGER de 2026-10-14 registrava. A PR adicionou bitrix24-oauth verify_jwt=false + refresh automático em bitrix24-sync (cron bitrix24-sync-hourly confirmado em cron.md:37), `whatsapp-inbound-webhook` e VAPID real em `send-push-notification`. Checando a allowlist ACTIVE (.github/workflows/deploy.yml:144): bitrix24-sync/bitrix24-oauth estão deployadas, mas `whatsapp-inbound-webhook` e `send-push-notification` (as duas functions novas da PR) NÃO estão na allowlist — não rodam em produção apesar do merge.| cético: Merge confirmado localmente: e65414999 'fix(db): integrações pela metade — Bitrix24 refresh/cron, WhatsApp Evolution, alerta N8N e VAPID (#270)'. whatsapp-inbound-webhook e send-push-notification FORA da allow…

### F2228 · Bitrix24 (bitrix24-sync, bitrix24-oauth)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Paridade.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:129`
- **O que falta:** Concluir a autorização OAuth Bitrix24 no projeto oficial (tokens persistidos em portfolio_settings) e confirmar execuções com status success em bitrix24_sync_logs.
- **Evidência:** supabase/functions/bitrix24-sync e bitrix24-oauth existem e estão na allowlist ACTIVE (deploy.yml:144); cron bitrix24-sync-hourly existe (supabase/cron.md:37) e dispara 'succeeded' (cron-runs.md:270-276, só o disparo via trigger_internal_edge_job). Mas o OAuth não está concluído em produção: bitrix24-oauth/index.ts:156-157 grava os tokens em portfolio_settings, e no banco real public.portfolio_settings tem ~0 linhas vivas e 3 mortas (supabase/stats.md:154). bitrix24-sync/index.ts:113-116 lê o token dessa tabela; sem ele, o refresh lança 'No refresh token available' (bitrix24-oauth/index.ts:240-247) e getAccessToken retorna null (bitrix24-sync/index.ts:186-189), abortando com 'No valid access token available' (:199-201).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2230 · bitrix24-oauth sem state/PKCE

- **Tipo:** Integração externa
- **O que os docs afirmam:** bitrix24-oauth não implementa state/PKCE no fluxo OAuth.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:186-186`
- **O que falta:** PKCE (code_verifier/code_challenge) no fluxo OAuth; state já está resolvido.
- **Evidência:** State: implementado — supabase/functions/_shared/oauth-state.ts:47-56 (createSignedOAuthState HMAC-SHA256 + nonce + TTL) e :62-80 (verifySignedOAuthState); usado em bitrix24-oauth/index.ts:78-84 (authorize) e :97-103 (callback rejeita state inválido/expirado com 401). PKCE: ausente — grep -rnE 'code_challenge\|code_verifier\|pkce' supabase/functions/bitrix24-oauth supabase/functions/_shared/oauth-state.ts → 0 resultados.| cético: State assinado presente: supabase/functions/bitrix24-oauth/index.ts:20 importa de supabase/functions/_shared/oauth-state.ts (arquivo existe), :78 createSignedOAuthState, :97-102 verifySignedOAuthState com 401 'invalid_or_expired_state'. PKCE ausente: grep -ciE 'pkce\|code_verifier\|code_challenge' supabase/functions/bitrix24-oauth/index.ts → 0.

### F2231 · Circuit breaker em Twilio/ElevenLabs/Bitrix24 pronto no PR mas não deployado

- **Tipo:** Integração externa
- **O que os docs afirmam:** Mudanças de circuit breaker nas integrações Twilio/ElevenLabs/Bitrix24 estão no código mas sem efeito em produção por bloqueio de deploy.
- **Fontes:** `docs/execucao/VALIDACAO_ADVERSARIAL_E_CORRECOES_2026-09-02.md:102-107`
- **O que falta:** Publicar twilio-* e elevenlabs-stt (limite de 100 = custo, decisão do dono) ou aceitá-las formalmente como desabilitadas.
- **Evidência:** Código existe: supabase/functions/_shared/circuit-breaker.ts; uso em bitrix24-oauth/index.ts:125-147 e :250-271, bitrix24-sync/index.ts:7-9, twilio-click-to-call/index.ts:222, elevenlabs-tts/index.ts:86, elevenlabs-voice/index.ts:66, elevenlabs-stt. Deploy: bitrix24-oauth, bitrix24-sync, elevenlabs-tts, elevenlabs-voice estão na allowlist (.github/workflows/deploy.yml:144); twilio-click-to-call, twilio-call-status, twilio-call-twiml e elevenlabs-stt estão FORA da allowlist. Versão deployada vs HEAD não verificável (snapshot supabase/edge-functions.md: 'Management API desabilitada').| cético: _shared/circuit-breaker.ts importado por bitrix24-oauth, bitrix24-sync, elevenlabs-tts, elevenlabs-voice, elevenlabs-stt e twilio-click-to-call (grep -rln circuit-breaker supabase/functions). Allowlist deploy.yml:144 conferida: bitrix24-oauth/sync, elevenlabs-tts/voice = 1; elevenlabs-stt, twilio-cl…

### F2232 · Coluna bitrix_id em icp_data (integração Bitrix24)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Integração do ICP com Bitrix24 via bitrix_id.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:286-286`
- **O que falta:** Credenciais Bitrix24 em produção e prova (query) de bitrix_id preenchido pela sync.
- **Evidência:** Coluna existe: snapshot tables/public/icp_data.md:26 (bitrix_id text), :47 idx_icp_data_bitrix_id, :51 ux_icp_data_bitrix_id (unique); RLS habilitado com 4 policies. Código popula: supabase/functions/bitrix24-sync/index.ts:365 e :416 (bitrix_id: company.ID), :381 e :434 upsert onConflict 'bitrix_id', :709 claim pending em bitrix_id. Em produção: portfolio_settings 0 linhas (stats.md:154) → sem token OAuth → sync não consegue chamar o Bitrix (bitrix24-sync/index.ts:198-200 'No valid access token').| cético: Coluna no banco real: contexto/supabase/tables/public/icp_data.md:26 (`bitrix_id text`), :47 idx_icp_data_bitrix_id, :51 ux_icp_data_bitrix_id. Código de preenchimento existe: bitrix24-sync/index.ts:365,381 (upsert onConflict bitrix_id), :709,:747 (write-back). Mas a sync falha em produção por credenciais ausentes (docs/prod-readiness.md:1034, B18).

### F2233 · Consumidor funcional do external-db-bridge (ExternalDBSettings)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Allowlist de 10 tabelas, JWT e ExternalDBSettings.tsx existem, mas nenhum consumidor funcional.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:145`
- **O que falta:** Um sistema externo real consumindo a bridge (documentado e com chamada registrada).
- **Evidência:** Bridge existe e está na allowlist: supabase/functions/external-db-bridge/index.ts:81-93 (ALLOWED_TABLES com 10 tabelas), :115-143 (exige Authorization, auth.getUser e is_admin_or_manager); deploy.yml:144 inclui external-db-bridge. Único chamador no repo: src/components/admin/ExternalDBSettings.tsx:27 (invoke para teste), montado em src/components/admin/connections/SupabaseConnectionsTab.tsx e src/pages/AdminDashboard.tsx. grep -rn 'external-db-bridge' src supabase/functions fora da própria function → só ExternalDBSettings.tsx. Nenhum consumidor externo é verificável do repo.| cético: Único consumidor é self-test: src/components/admin/ExternalDBSettings.tsx:27 invoke('external-db-bridge'), montado em src/pages/AdminDashboard.tsx:172 e src/components/admin/connections/SupabaseConnectionsTab.tsx:43. grep -rln external-db-bridge src supabase/functions → só ExternalDBSettings.tsx e a própria…

### F2235 · CRM chama o N8N (hoje só grava integration_connections e testa /healthz)

- **Tipo:** Integração externa
- **O que os docs afirmam:** N8nTab.tsx grava em integration_connections; test-integration-connection chama /healthz; o CRM nunca dispara workflow N8N.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:141`
- **O que falta:** Falta o POST real para o webhook N8N a partir de um evento de negócio (venda ou cotação); hoje não há trigger nem serviço que faça isso. Falta também publicar test-integration-connection (incluir na allowlist de deploy.yml:144) e cadastrar a conexão N8N em produção.
- **Evidência:** Existe a parte de cadastro e de sonda: N8nTab está montado em src/pages/admin/AdminConexoesPage.tsx:10,117 (rota /admin/conexoes em src/routes/AppRoutes.tsx:965-968) e grava em integration_connections via useCreateConnection (src/components/admin/connections/N8nTab.tsx:22,27). supabase/functions/test-integration-connection/index.ts:35,156 só faz GET ${baseUrl}/healthz. O disparo real não existe: grep -rli n8n supabase/functions → só test-integration-connection; grep -rli n8n contexto/supabase/functions* → 0; contexto/supabase/webhooks.md → '_nenhum_'; o único invoke de dispatch-webhook é o test.ping (src/hooks/useWebhooks.ts:173). Além disso, test-integration-connection está fora da allowlist (deploy.yml:144, grep → 0) e integration_connections tem 0 linhas (contexto/supabase/stats.md:284). Fica PARCIAL, e não NAO_IMPLEMENTADO, porque existem artefatos N8N correspondentes, ainda que só …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F2236 · E-mail de alerta (Resend) para deals estagnados 5+ dias

- **Tipo:** Integração externa
- **O que os docs afirmam:** Alertas críticos via e-mail Resend para deals estagnados.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:330-331; docs/FUNCIONALIDADES_SISTEMA.md:442-442; docs/FEATURE_SUMMARY.md:80-80`
- **O que falta:** Publicar send-alert-notifications (limite de 100), configurar RESEND_API_KEY e validar registros reais em email_logs; ajustar/confirmar o limiar de 5 dias nas preferências.
- **Evidência:** supabase/functions/send-alert-notifications/index.ts:1,18-20 usa Resend; :88-111 detecta deals estagnados por pref.stagnant_threshold_days (default do banco = 14, não 5: tables/public/notification_preferences.md:26); :232 grava email_logs. Cron existe: cron.md:48 job 85 send-alert-notifications-5min (*/5). Mas a function está FORA da allowlist ACTIVE (deploy.yml:144) e prod-readiness.md:857 lista-a como indisponível; email_logs tem 0 linhas (stats.md:195). Chamador UI: src/components/notifications/NotificationPreferenceCard.tsx:66.| cético: Código: supabase/functions/send-alert-notifications/index.ts:1,20 (Resend), :89-108 (stagnant_deal), :232 insert email_logs; cron real contexto/supabase/cron.md:48 (send-alert-notifications-5min). Mas a function está fora da allowlist (deploy.yml:144, grep -cx → 0) e email_logs tem ~0 linhas no banco real (contexto/supabase/stats.md:195) — nenhum e-m…

### F2237 · Edge Function bitrix24-oauth (OAuth2)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Fluxo OAuth2 com Bitrix24.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:490-490`
- **O que falta:** Secrets BITRIX24_* em produção e prova de token persistido/renovado.
- **Evidência:** Function existe e está na allowlist (deploy.yml:144). Fluxo: authorize (bitrix24-oauth/index.ts:65-89), callback grava tokens (:157-178) em portfolio_settings (não há tabela bitrix24_tokens: grep tables.md → 0), refresh (:226-307) chamado por bitrix24-sync/index.ts:135-169 antes de expirar. Em produção portfolio_settings tem 0 linhas (stats.md:154) → nenhum token persistido; secrets não verificáveis.| cético: Fluxo OAuth2 completo no código: bitrix24-oauth/index.ts:78-102 (state), :157 e :280 upsert de tokens em portfolio_settings (não há tabela bitrix24_tokens), :241 leitura para refresh; front src/hooks/useBitrix24.ts:88 (authorize) e :171 (refresh). Deployada (deploy.yml:144). Produção sem credenciais: docs/prod-readiness.md:1034 (6× 'Bitrix24 credentials not configured'); bitrix24-oauth/index.ts:61 lança o mesmo erro.

### F2240 · Etapa 69 do plano: Reconciliar integrações externas

- **Tipo:** Integração externa
- **O que os docs afirmam:** Bitrix24, Twilio, ElevenLabs, e-mail e webhooks com secret inventory e health checks. Saída esperada: matriz configured/degraded/disabled. Gate: credenciais/custo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:743-743`
- **O que falta:** Falta a matriz configured/degraded/disabled, atualizada e baseada em inventário de secrets e health check real ao provedor. Falta também reconciliar (publicar ou desabilitar) as integrações BLOQUEADAS: Twilio, Web Push, Resend, ElevenLabs STT e outras.
- **Evidência:** docs/prod-readiness.md:850-852 declara que a matriz mede só publicação e boot via sonda OPTIONS, e que 'A chamada real ao provedor não foi exercida' (bloqueio B4 em :1021). Os estados são só OK/BLOQUEADO (:854-872): não há configured/degraded/disabled nem inventário de secret configurado. Várias integrações seguem BLOQUEADAS: Twilio 0/3 (:871), Web Push 0/2, Resend 2/11 (:857) e test-integration-connection indisponível. O 'OK' do Bitrix24 (:860) contradiz o B18 (:1034). Nenhuma reconciliação foi executada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F2241 · Etapa canônica 26/08 nº 69: Reconciliar integrações externas (Bitrix24, Twilio, ElevenLabs, e-mail, webhooks)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Etapa canônica 69 (plano 26/08, matriz de status 30/08, estado 🔒): secret inventory, health checks; matriz configured/degraded/disabled.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:219-219`
- **O que falta:** Falta publicar test-integration-connection, cadastrar as conexões, gerar health checks reais em integration_health_checks e montar a partir deles a matriz configured/degraded/disabled.
- **Evidência:** O critério exige health check real, mas docs/prod-readiness.md:852 diz que a chamada real ao provedor não foi exercida (só OPTIONS). No banco real, integration_health_checks tem 0 linhas (contexto/supabase/stats.md:371) e integration_connections também tem 0 (stats.md:284). Quem grava health checks é test-integration-connection (src/hooks/admin/useIntegrationConnections.ts:129), que está fora da allowlist ACTIVE (.github/workflows/deploy.yml:144, grep → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F2242 · Eventos de negócio emitem webhooks de saída (dispatch-webhook)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Só dispara test.ping (src/hooks/useWebhooks.ts:170-180); nenhum evento de negócio emite webhook.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:147`
- **O que falta:** Acoplar dispatch-webhook a eventos reais (venda/cotação criada) via trigger ou chamada no serviço.
- **Evidência:** supabase/functions/dispatch-webhook/index.ts:124-185 aceita event_type genérico e filtra webhooks por events (:154); está na allowlist. Único chamador: src/hooks/useWebhooks.ts:170-180 (useTestWebhook, event_type 'test.ping'). grep -rn 'dispatch-webhook' src supabase/functions (fora da própria pasta) → só useWebhooks.ts:173; triggers.md em webhooks: só updated_at/audit; nenhuma função SQL chama dispatch-webhook. webhook_deliveries 0 linhas (stats.md:333). Observação: existe sistema separado winloss-webhook-dispatcher (winloss_webhook_deliveries 1 linha).| cético: Único chamador: src/hooks/useWebhooks.ts:173-176 com event_type 'test.ping'. dispatch-webhook na allowlist (deploy.yml:144). Nenhum trigger/DB webhook: contexto/supabase/webhooks.md → '_nenhum_'; triggers em public.webhooks são só audit/updated_at (contexto/supabase/triggers.md:378-380). O despachante paralelo de win/loss (winl…

### F2246 · Handoff P080: Concluir ou manter desabilitadas assinatura digital, WebAuthn e provedores incompletos

- **Tipo:** Integração externa
- **O que os docs afirmam:** Fila canônica do handoff (onda 8): Concluir ou manter desabilitadas assinatura digital, WebAuthn e provedores incompletos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:391-391`
- **O que falta:** Desabilitar explicitamente na UI o click-to-call Twilio (ou publicar twilio-*), e decidir sobre elevenlabs-stt.
- **Evidência:** Assinatura digital: rota /assinatura-digital montada sob Manager (src/routes/AppRoutes.tsx:408-414), src/hooks/useDigitalSignatures.ts:51,76,152 lê/grava tabela digital_signatures (existe, RLS 4 policies, 0 linhas — stats.md:271); nenhum provedor externo de assinatura (grep invoke no hook → 0). WebAuthn: function webauthn na allowlist, UI PasskeySettings montada em src/pages/Configuracoes.tsx:13,278; webauthn_credentials 0 linhas. ElevenLabs: elevenlabs-stt órfã (edge-functions.json orfa:true) e fora da allowlist. Handoff HANDOFF_CLINE...2026-08-30.md:391 ainda com checkbox aberto.| cético: Correção à evidência inicial: assinatura digital NÃO está concluída, está desabilitada por design (o que o handoff aceita): src/hooks/useDigitalSignatures.ts:36-37 (mensagem 'indisponíveis até que uma integração de assinatura seja configurada'), :124-125 e :137-138 (envio/confirmação lançam erro). We…

### F2247 · Integração Bitrix24

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc cita Bitrix24 como integração existente.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:51`
- **O que falta:** Credenciais em produção e sync bem-sucedido comprovado.
- **Evidência:** bitrix24-oauth e bitrix24-sync existem e estão na allowlist (deploy.yml:144); sync completa (1183 linhas) com lock try_edge_job_lock (bitrix24-sync/index.ts:1005-1012; functions.md:368), paginação (:237-258), logs em bitrix24_sync_logs (:91-100). Operação: portfolio_settings 0 linhas (stats.md:154) → sem token OAuth; secrets não verificáveis; prod-readiness.md:860 registra falha 'Bitrix24 credentials not configured'.| cético: Functions existem e estão na allowlist (deploy.yml:144); UI src/pages/Bitrix24.tsx em src/routes/AppRoutes.tsx:937-940 via src/hooks/useBitrix24.ts:46,133. Sync falha em produção: docs/prod-readiness.md:1034 (6× 'Bitrix24 credentials not configured').

### F2248 · Integração Bitrix24 (oauth + sync)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Bitrix24 integrado por bitrix24-oauth e bitrix24-sync, com cron de sync.
- **Fontes:** `docs/agentes/mapa-do-sistema.md:78`
- **O que falta:** Credenciais Bitrix24 nos secrets e execução real bem-sucedida.
- **Evidência:** Functions na allowlist (deploy.yml:144); cron.md:37 job 48 bitrix24-sync-hourly '17 * * * *' ativo via trigger_internal_edge_job (cron-runs.md:270-276 succeeded = requisição pg_net enfileirada); lock edge_job_locks via RPC try_edge_job_lock/release_edge_job_lock (bitrix24-sync/index.ts:1005-1012, :1171; functions.md:323,368); icp_data.bitrix_id (icp_data.md:26,51); sales.external_deal_id + ux_sales_source_external_deal (sales.md:63,179). Credenciais não verificáveis; portfolio_settings 0 linhas → sem token.| cético: cron contexto/supabase/cron.md:37 (bitrix24-sync-hourly); lock edge_job_locks bitrix24-sync/index.ts:26,1001-1003; icp_data.bitrix_id (tables/public/icp_data.md:26); sales.external_deal_id existe (tables/public/sales.md:63, índice único :179). Credenciais ausentes em produção (docs/prod-readiness.md:1034).

### F2249 · Integração Bitrix24: bitrix24-oauth + bitrix24-sync

- **Tipo:** Integração externa
- **O que os docs afirmam:** ARCHITECTURE: Bitrix24 via bitrix24-oauth e bitrix24-sync; tela /bitrix24.
- **Fontes:** `docs/ARCHITECTURE.md:110-110`
- **O que falta:** Credenciais em produção para OAuth completar; opcionalmente entrada no menu.
- **Evidência:** Rota /bitrix24 sob Manager (src/routes/AppRoutes.tsx:937-940); src/pages/Bitrix24.tsx:26,45 usa useBitrix24 (status real via invoke bitrix24-oauth — useBitrix24.ts:46; logs via bitrix24_sync_logs :67-71; sync via invoke bitrix24-sync :134-135; authorize :85-109). Sem entrada no menu lateral (grep -n 'bitrix' src/components/layout/sidebar/sidebarMenuData.ts → 0); acesso só por src/components/admin/AdminQuickLinks.tsx:46 e /admin/conexoes (Bitrix24Tab.tsx:15). Não há tabela bitrix24_* de tokens (usa portfolio_settings, 0 linhas em prod).| cético: Rota /bitrix24 em src/routes/AppRoutes.tsx:937-940; sem entrada no menu (grep -i bitrix src/components/layout/sidebar/sidebarMenuData.ts → 0), acessível só por src/components/admin/AdminQuickLinks.tsx:46 e Bitrix24Tab.tsx:96. Tokens em portfolio_settings (bitrix24-oauth/index.ts:157,280), não em tabela bitrix24_*. Sync falha por credenciais (docs…

### F2250 · Integração Bitrix24: bitrix24-oauth + bitrix24-sync + bitrix24_sync_logs

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sincronização de empresas e deals com Bitrix24, OAuth e logs de sync.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:441-441; docs/FUNCIONALIDADES_SISTEMA.md:511-512`
- **O que falta:** Configurar secrets BITRIX24_* e confirmar logs com status de sucesso.
- **Evidência:** bitrix24-oauth/index.ts e bitrix24-sync/index.ts existem, na allowlist; bitrix24_sync_logs existe com RLS (1 policy SELECT is_admin_or_manager — tables/public/bitrix24_sync_logs.md) e ~720 linhas (stats.md:51), gravadas por bitrix24-sync/index.ts:91-100; UI de conexão: src/pages/Bitrix24.tsx + src/components/admin/connections/Bitrix24Tab.tsx:10-15. Secrets não verificáveis; portfolio_settings 0 linhas → sem token.| cético: bitrix24-sync/index.ts:93 insere em bitrix24_sync_logs; tabela com RLS e 1 policy (contexto/supabase/tables/public/bitrix24_sync_logs.md) e ~720 linhas (contexto/supabase/stats.md:51) — compatível com execuções horárias falhando; UI lê logs em src/hooks/useBitrix24.ts:65. Credenciais ausentes (docs/prod-readiness.md:1034).

### F2251 · Integração externa: Bitrix24 (CRM)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 2 funções (bitrix24-oauth, bitrix24-sync) publicadas e iniciando. B18: job bitrix24-sync-hourly falha com "Bitrix24 credentials not configured". Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:860`
- **O que falta:** Secret configurado e chamada real ao provedor bem-sucedida em log.
- **Evidência:** cron.md:37 job 48 bitrix24-sync-hourly ativo; functions bitrix24-oauth/bitrix24-sync na allowlist (deploy.yml:144); OPTIONS tratado (oauth:51-53, sync:925-927). Sem token em produção (portfolio_settings 0 linhas, stats.md:154); doc prod-readiness.md:860 registra 'Bitrix24 credentials not configured' (B18) e chamada real não exercida (B4). Resposta OPTIONS e logs de chamada real não verificáveis desta sessão.| cético: Allowlist deploy.yml:144 contém bitrix24-oauth e bitrix24-sync; docs/prod-readiness.md:860 '2/2 OK' só por OPTIONS; cron.md:37 bitrix24-sync-hourly; docs/prod-readiness.md:1034 prova 6× 500 'Bitrix24 credentials not configured'.

### F2252 · Integração externa: Slack

- **Tipo:** Integração externa
- **O que os docs afirmam:** 5 funções usam SLACK_WEBHOOK_URL; 4/5 publicadas; webvitals-regression-alert indisponível. B18: 72× 503 "SLACK_WEBHOOK_URL not configured". Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:858`
- **O que falta:** Configurar SLACK_WEBHOOK_URL nos secrets, publicar ou desagendar webvitals-regression-alert, e registrar uma chamada real ao Slack.
- **Evidência:** Functions que leem SLACK_WEBHOOK_URL: wal-health-alert, notify-quote-conversion, webvitals-regression-alert, edge-retry-threshold-alert (grep -rl; 4, não 5 — a 5ª do doc provavelmente é _shared/alert-escalation.ts com SLACK_ALERT_WEBHOOK_URL). webvitals-regression-alert está FORA da allowlist (deploy.yml:144) mas tem cron diário ativo (cron.md:33 job 44 '15 11 * * *', cron-runs.md:236-241) — bate em function não deployada. Secret não verificável (vault.md vazio).| cético: Correção à evidência inicial ('as outras 4 funcionam' é falso): SLACK_WEBHOOK_URL é lido por wal-health-alert, notify-quote-conversion, edge-retry-threshold-alert e webvitals-regression-alert (grep -rl SLACK_WEBHOOK_URL supabase/functions); webvitals-regression-alert fora da allowlist (deploy.yml:144, grep -cx → 0) mas agendada (cron.md:33) → 404. wal-health-alert (deployada, cron.md:31 a cada 5 min) retorna 503 'SLACK…

### F2253 · Integração externa: Supabase externo (external-db-bridge)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 2 funções; 1/2 publicadas; test-integration-connection indisponível. Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:869`
- **O que falta:** Publicar test-integration-connection, cadastrar conexão e registrar chamada real bem-sucedida a um Supabase externo.
- **Evidência:** external-db-bridge na allowlist (deploy.yml:144), index.ts:81-93 allowlist de 10 tabelas e :115-143 auth JWT + is_admin_or_manager. test-integration-connection FORA da allowlist (confirma prod-readiness.md:869). public.integration_connections existe com RLS (1 policy) e 0 linhas (stats.md:284); integration_health_checks 0 linhas (stats.md:371). Secrets EXTERNAL_SUPABASE_URL/ANON_KEY não verificáveis; chamada real não registrada (query_telemetry/integration_logs 0 linhas, stats.md:85).| cético: external-db-bridge na allowlist; test-integration-connection fora (deploy.yml:144, grep -cx → 0) embora chamada por src/hooks/admin/useIntegrationConnections.ts:129. integration_connections existe mas com ~0 linhas (contexto/supabase/stats.md:284). Único consumidor da bridge é o self-test ExternalDBSettings.tsx:27.

### F2254 · Integração GIFT STORE

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc cita GIFT STORE como integração existente.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:51`
- **O que falta:** Incluir receive-quote-webhook na allowlist deploy.yml:144 (ou registrar que foi substituída por receive-quote-sync); confirmar no painel os secrets EXTERNAL_SUPABASE_* e QUOTE_SYNC_API_KEY.
- **Evidência:** docs/FUNCIONALIDADES_COMPLETAS.md:495-498 define GIFT STORE = receive-quote-webhook + external-db-bridge. supabase/functions/receive-quote-webhook/index.ts:155 grava source 'gift_store' e chama RPC sync_quote_from_webhook (existe no banco: snapshot supabase/functions.md:348, grant service_role) — mas receive-quote-webhook NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências). external-db-bridge está na allowlist; index.ts:196-197 lê EXTERNAL_SUPABASE_URL/EXTERNAL_SUPABASE_ANON_KEY; UI src/components/admin/ExternalDBSettings.tsx:27 invoca a edge, montada em src/pages/AdminDashboard.tsx:172 e SupabaseConnectionsTab.tsx:43 (rota /admin via AppRoutes.tsx:960). Caminho ativo de cotações hoje é receive-quote-sync (allowlist) com ramo promogifts (index.ts:275-297 HMAC). Valores dos secrets EXTERNAL_* não verificáveis (snapshot vault.md: _nenhum_).| cético: Confirmado:…

### F2256 · Integração Lovable AI Gateway embeddings (text-embedding-004)

- **Tipo:** Integração externa
- **O que os docs afirmam:** https://ai.gateway.lovable.dev/v1/embeddings usado em semantic-index-entity/index.ts:70,73 e semantic-search-universal/index.ts:25 com google/text-embedding-004.
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:28,37`
- **O que falta:** Deployar semantic-index-entity/semantic-reindex-batch/semantic-search-universal (liberando vagas na allowlist) ou redirecionar hooks; agendar reindexação.
- **Evidência:** supabase/functions/semantic-index-entity/index.ts:127-141 (generateEmbedding → LOVABLE_AI_EMBEDDINGS_URL, model google/text-embedding-004) e semantic-search-universal/index.ts:23-26 (fetch .../v1/embeddings). Tabela public.semantic_index existe com RLS e embedding vector(768) (snapshot tables.md:325; tables/public/semantic_index.md). UI: src/hooks/semantic/useSemanticSearch.ts:26 invoca 'semantic-search-universal' e useIndexEntity.ts:11 invoca 'semantic-index-entity' (usados em CommandPalette.tsx, SmartSearch.tsx). Porém nenhuma das duas está na allowlist ACTIVE (deploy.yml:144 → 0 para ambas; só 'semantic-search' e 'visual-search' estão). visual-search/index.ts:218,226 também usa embeddings e está deployada.| cético: Confirmado e reforçado: as únicas functions que gravam semantic_index são semantic-index-entity e semantic-reindex-batch (grep -rln semantic_index supabase/functions) e ne…

### F2257 · Integração V4/PromoGifts (receive-quote-sync HMAC, receive-quote-webhook, notify-v4-quote-status, check-v4-callback-alerts)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Funciona, mas é testada contra produção e o teste live é pulado por credencial inválida.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:146`
- **O que falta:** Deployar check-v4-callback-alerts e receive-quote-webhook; credencial no CI para o tier live de receive-quote-sync.
- **Evidência:** Edges existem: receive-quote-sync/index.ts:131-148 (HMAC QUOTE_SYNC_WEBHOOK_SECRET, ramo v4) e :275-297 (promogifts); notify-v4-quote-status, check-v4-callback-alerts (index.ts + alerts.ts), receive-quote-webhook. Allowlist deploy.yml:144: receive-quote-sync e notify-v4-quote-status SIM; receive-quote-webhook e check-v4-callback-alerts NÃO (0 ocorrências). Cron real: cron.md:26-27 jobs 36/37 a cada 5 min chamam notify-v4-quote-status e check-v4-callback-alerts via trigger_internal_edge_job (allowlist SQL inclui ambos, functions/public/trigger_internal_edge_job*.sql:16-17); cron-runs.md:173-187 'succeeded 1 row' prova só o enfileiramento SQL. Tabelas com RLS: quote_sync_inbound_log, quote_sync_logs, v4_callback_* (tables.md:268-269,374-377). UI: src/hooks/admin/useV4Callbacks.ts:51-204 lê v4_callback_dead_letters/metrics; páginas AdminV4CallbacksPage e AdminQuoteSyncInboundPage. Teste li…

### F2259 · Integrações externas declaradas (Twilio, ElevenLabs, Bitrix24, Resend/SendGrid, WhatsApp/Meta, gateway IA Lovable, helpdesk-sync)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc lista integrações ativas: Twilio, ElevenLabs, Bitrix24, Resend/SendGrid, WhatsApp/Meta multichannel, IA via ai.gateway.lovable.dev (Gemini), Freshdesk/Zendesk/Intercom via helpdesk-sync.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:28`
- **O que falta:** Deployar twilio-* e whatsapp-inbound-webhook (ou ocultar UI); cron para helpdesk-sync; corrigir doc sobre SendGrid.
- **Evidência:** Existem com chamada real e secret via Deno.env.get: helpdesk-sync/index.ts:126-137 (ZENDESK__, INTERCOM_ACCESS_TOKEN, FRESHDESK__; allowlist SIM; UI HelpdeskConnectorPanel em CS360Tabs.tsx; sem cron: grep helpdesk cron.md → 0); twilio-click-to-call/index.ts:160-161,226 (api.twilio.com, creds do banco) + twilio-call-status/twiml:112-113 (TWILIO_AUTH_TOKEN) — as 3 twilio-* NÃO estão na allowlist (deploy.yml:144 → 0) embora src/hooks/dialer/useClickToCall.ts as invoque; elevenlabs-tts/index.ts:62 (ELEVENLABS_API_KEY; tts/voice allowlist SIM, elevenlabs-stt NÃO); send-transactional-email/index.ts:234,273 (RESEND_API_KEY, api.resend.com; allowlist SIM); send-multichannel-message/index.ts:128 (graph.facebook.com v20, meta_cloud :350) e :151-153 (EVOLUTION_*; allowlist SIM; whatsapp-inbound-webhook NÃO); bitrix24-oauth/sync allowlist SIM; gateway Lovable _shared/ai-gateway.ts:6. SendGrid: ause…

### F2262 · N8N chamado pelo CRM com api_key protegida

- **Tipo:** Integração externa
- **O que os docs afirmam:** N8N nunca é chamado; api_key em texto puro; teste de conexão não valida a chave.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:251`
- **O que falta:** Chave em Vault; chamada real do CRM ao N8N; validação autenticada; deploy de test-integration-connection.
- **Evidência:** src/components/admin/connections/N8nTab.tsx:23-30 grava kind 'n8n' com config { base_url, api_key } em texto puro na tabela integration_connections (coluna config jsonb, snapshot tables/public/integration_connections.md:22; RLS sim, 1 policy). supabase/functions/test-integration-connection/index.ts:33-35 lê cfg.api_key e chama `${baseUrl}/healthz` (healthz não exige key → não valida a chave). Único uso de n8n em edges: grep -rn n8n supabase/functions → só test-integration-connection; a function NÃO está na allowlist (deploy.yml:144 → 0), então até o teste de conexão não roda em produção. Vault: snapshot vault.md '_nenhum_' → chave fora do vault. Confirma as 3 reivindicações da doc.| cético: Confirmado: única chamada a n8n é o teste de conexão, src/hooks/admin/useIntegrationConnections.ts:128-129 invoke('test-integration-connection'), function fora da allowlist deploy.yml:144 (0). Demais…

### F2264 · Plano 30/08 etapa 80 (P080): Concluir ou manter desabilitadas assinatura digital, WebAuthn e provedores incompletos

- **Tipo:** Integração externa
- **O que os docs afirmam:** Etapa 80 do plano de 100 etapas (auditoria 30/08; = P080 do handoff): UI sem promessa de sucesso para serviço indisponível.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:747-747`
- **O que falta:** Fechar P080: tratar Twilio click-to-call (deployar ou ocultar), marcar o checklist e alinhar FUNCIONALIDADES_COMPLETAS.md:500-503 sobre elevenlabs-stt.
- **Evidência:** Plano P080 segue aberto: docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:391 '- [ ] P080'. Assinatura digital: src/hooks/useDigitalSignatures.ts:123-147 sendForSignature/updateSignerStatus lançam DIGITAL_SIGNATURE_INTEGRATION_MESSAGE e exibem toast 'indisponível' (UI sem promessa falsa — ok); tabela digital_signatures existe com RLS (tables.md:137); rota /assinatura-digital AppRoutes.tsx:408. WebAuthn: function webauthn na allowlist, tabela webauthn_challenges (tables.md:380), PasskeySettings.tsx existe, mas grep loginWithPasskey src/pages/Auth.tsx → 0 (sem login por passkey). ElevenLabs: elevenlabs-tts/voice allowlisted (index.ts:62-70 trata chave ausente), elevenlabs-stt fora da allowlist. Doc FUNCIONALIDADES_COMPLETAS.md:500-503 ainda lista stt como ativa.| cético: Correção parcial da evidência do verificador: WebAuthn ESTÁ ligado no login — src/pages/Auth.tsx:5,8 …

### F2265 · QUOTE_SYNC_WEBHOOK_SECRET / QUOTE_SYNC_API_KEY

- **Tipo:** Integração externa
- **O que os docs afirmam:** Webhooks de sincronização de cotações.
- **Fontes:** `docs/SECRETS_ROTATION.md:35`
- **O que falta:** QUOTE_SYNC_API_KEY não é consumida por nenhuma function deployada: incluir receive-quote-webhook na allowlist ACTIVE de .github/workflows/deploy.yml:144 (respeitando o limite de 100) ou aposentar a chave e corrigir docs/SECRETS_ROTATION.md:35.
- **Evidência:** QUOTE_SYNC_WEBHOOK_SECRET: lida em supabase/functions/receive-quote-sync/index.ts:131-136 (401 se ausente), function presente na allowlist ACTIVE (.github/workflows/deploy.yml:144 contém 'receive-quote-sync'); grava em quote_sync_inbound_log/webhook_inbound_dedupe/quotes (index.ts:79,106,219), tabelas existentes com RLS no banco real (tables.md:268,386). QUOTE_SYNC_API_KEY: lida só em supabase/functions/receive-quote-webhook/index.ts:9,95-97 (grep -rn QUOTE_SYNC_API_KEY supabase/functions → só esse arquivo), e receive-quote-webhook NÃO está na allowlist (deploy.yml:144 → 0 ocorrências), logo não roda em produção. docs/SECRETS_ROTATION.md:35 declara as duas como secrets de produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2266 · Resend — alertas críticos transacionais por e-mail

- **Tipo:** Integração externa
- **O que os docs afirmam:** E-mails transacionais via Resend.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:510-512`
- **O que falta:** Deployar send-alert-notifications e send-password-reset (ou migrar para send-transactional-email); confirmar RESEND_API_KEY e envio real nos logs.
- **Evidência:** Resend integrado: supabase/functions/send-transactional-email/index.ts:234,273 (RESEND_API_KEY, POST https://api.resend.com/emails; allowlist SIM; chamada por src/hooks/email/useComposeEmail.ts, send-churn-alert-email, sequence-runner); 13 functions leem RESEND_API_KEY; activity-goal-alerts (allowlist) e _shared/alert-escalation.ts também usam api.resend.com. Porém as functions citadas como artefato — send-alert-notifications/index.ts:18-20,374 e send-password-reset/index.ts:29 — NÃO estão na allowlist (deploy.yml:144 → 0). RPC enqueue_email não existe no banco (grep snapshot functions.md → 0), confirmando G_infra_ci_integracoes.md:146 (bulk/alertas devolvem email_infra_missing). Secret configurado e log de envio real: não verificáveis sem painel.| cético: Confirmado e reforçado: UI chama functions de e-mail não deployadas — src/components/notifications/NotificationPreferenceCard.tsx:66…

### F2267 · Slack/Teams de negócio

- **Tipo:** Integração externa
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:255`
- **O que falta:** Integração Teams; outros eventos de negócio (deal ganho, meta); confirmar SLACK_WEBHOOK_URL configurado.
- **Evidência:** Slack de negócio existe só como código órfão: supabase/functions/notify-quote-conversion/index.ts:2,63,265-268 posta conversão quote→sale no SLACK_WEBHOOK_URL (allowlist SIM), mas nenhum chamador: grep -rn notify-quote-conversion supabase/functions supabase/migrations snapshot functions/public/*.sql src → 0 fora da própria pasta. Slack restante é ops (wal-health-alert:102, deal-risk-digest; cron.md:22,31). Teams: grep -rniE 'webhook\.office\|TEAMS_WEBHOOK' src supabase → 0.| cético: Correção da evidência: notify-quote-conversion TEM chamador real — src/hooks/useQuotes.ts:320-343 dispatchConversionNotification invoke('notify-quote-conversion'), chamado em :381 e :394 dentro de useConvertQuoteToSale, usado em src/components/quotes/QuoteDetailDialog.tsx:38, montado em src/pages/Orcamentos.tsx:673. Function na allowlist (deploy.yml:144=1) e posta no Slack se SLACK_WEBHOOK_URL existir (notif…

### F2268 · Slack/Teams notifications + commands

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta notificações e comandos via Slack/Teams.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:55`
- **O que falta:** Slash commands Slack (edge com verificação de assinatura) e webhook/app Teams.
- **Evidência:** Notificações Slack existem só para ops: wal-health-alert/index.ts:102-114 e deal-risk-digest (SLACK_WEBHOOK_URL), ambas na allowlist e com cron (cron.md:22 job 21, :31 job 41); notify-quote-conversion (negócio) sem chamador. Comandos: grep -rniE 'slack.*command\|slash' supabase/functions src → 0. Teams: 0. Functions slack-notify/teams-notify ausentes (ls supabase/functions| grep -iE 'slack\|teams' → 0). \| cético: Notificações Slack existem (ops: wal-health-alert, deal-risk-digest com cron; negócio: notify-quote-conversion chamada por src/hooks/useQuotes.ts:336, allowlist=1). Comandos: ausente (grep slash/command → 0); Teams ausente; slack-notify/teams-notify ausentes (ls supabase/functions \| grep -iE 'slack\|teams' → 0).

### F2269 · Slack/Teams: notificações de negócio e comandos

- **Tipo:** Integração externa
- **O que os docs afirmam:** Slack só envia webhooks de alerta de ops (wal-health-alert, deal-risk-digest); sem comandos nem Teams.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:127`
- **O que falta:** Slash commands e canal Teams; ampliar eventos de negócio.
- **Evidência:** Confirma a doc: Slack só em alertas ops — supabase/functions/wal-health-alert/index.ts:13,102 e deal-risk-digest/index.ts (SLACK_WEBHOOK_URL), além de cron-failure-alerter, edge-retry-threshold-alert, webvitals-regression-alert, winloss-webhook-health-monitor e _shared/alert-escalation.ts. Único Slack de negócio (notify-quote-conversion/index.ts:265-268) não tem chamador (grep → 0). Sem slash commands (grep 'slash\|slack.*command' → 0) e sem Teams (grep 'webhook.office' → 0).| cético: Mesmo quadro de F2268: notificação de negócio Slack existe via notify-quote-conversion (src/hooks/useQuotes.ts:336,381,394 → QuoteDetailDialog.tsx:38 → Orcamentos.tsx:673; allowlist=1) — o verificador errou ao dizer 'sem chamador'. Comandos Slack e Teams continuam ausentes.

### F2271 · Sync Bitrix24 de Companies, Deals e Custom Fields

- **Tipo:** Integração externa
- **O que os docs afirmam:** Entidades sincronizadas.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:492-492`
- **O que falta:** Descoberta/sync genérico de custom fields (crm.company.fields/crm.deal.fields) gravando em custom fields.
- **Evidência:** supabase/functions/bitrix24-sync/index.ts:307 crm.company.list → clients (:351,:401) e icp_data.bitrix_id (:365,:381,:416,:434); :460 crm.deal.list → sales (:524-620) com stageMapping (:469-578); ações :1054-1066 (sync-companies/deals from/to, sync-all). Custom fields: apenas UF_CRM fixos hardcoded (:23-24 UF_CRM_1590780873288/1631795570468, :54-55,:313-314 UF_CRM_CAPITAL_SOCIAL/NUM_COLABORADORES) mapeados para icp_data; sem crm.*.fields (grep '\.fields\|userfield' → 0) nem escrita em custom_fields. Allowlist SIM; cron.md:37 job 48 bitrix24-sync-hourly.| cético: Confirmado: supabase/functions/bitrix24-sync/index.ts:23-24,54-55,313-314,366-370 só mapeia 4 campos UF_CRM fixos; grep -nE '\.fields\|userfield\|custom_field' bitrix24-sync/index.ts → 0.

### F2276 · Gap "classe mundial" já existente: Webhooks com DLQ/replay

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Webhooks com DLQ/replay" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Deployar winloss-webhook-replay/replay-batch/dispatcher/health-monitor; DLQ/retry no dispatch-webhook genérico; confirmar V4_CALLBACK_URL/API key.
- **Evidência:** DLQ/replay existem só para Win/Loss: tabelas winloss_webhook_dead_letters/deliveries/alerts com RLS (tables.md:403-405); functions winloss-webhook-dispatcher, -replay, -replay-batch, -timeline, -health-monitor no repo; UI rotas /admin/webhooks-dead-letters e /admin/webhooks-timeline (AppRoutes.tsx:1061-1069), src/hooks/win-loss/useWebhookDeadLetters.ts:63,96 e useAsyncReplayQueue.ts:62 invocam 'winloss-webhook-replay'. Porém nenhuma winloss-webhook-* está na allowlist (deploy.yml:144 → 0), inclusive health-monitor chamado pelo cron 42 (cron.md:32); dispatcher só é acionado por replay/testes/RetryTestStatusPage.tsx (grep → nenhum evento de negócio). Webhooks genéricos (dispatch-webhook, allowlist) não têm DLQ/replay: grep 'retry\|dead_letter\|attempts' dispatch-webhook/index.ts → 0; useWebhooks.ts:173-176 só test.ping.| cético: Correção (mais implementado que o verificador disse, mas não…

### F2277 · Gap "classe mundial" já existente: Workflow builder visual

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Workflow builder visual" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Apontar useWorkflows.ts:136 para function deployada ou deployar workflow-executor; unificar builders.
- **Evidência:** Builder visual existe: src/pages/WorkflowsPage.tsx:4-17 usa ReactFlow de @xyflow/react (package.json:112), rota /workflows (AppRoutes.tsx:549-552), menu sidebarMenuData.ts:367; hook src/hooks/useWorkflows.ts:44-116 lê/grava tabelas workflows e workflow_executions (RLS sim, tables.md:410,412). Porém a execução invoca 'workflow-executor' (useWorkflows.ts:136) que NÃO está na allowlist (deploy.yml:144 → 0; a allowlist tem 'execute-workflow', usado só por useAutomationWorkflows.ts para /workflow-builder, página AutomationBuilder.tsx:89-96 sem canvas). /automacoes (Automacoes.tsx:16 → WorkflowBuilder.tsx) é formulário de regras workflow_rules, não visual.| cético: Confirmado: único canvas visual é src/pages/WorkflowsPage.tsx (grep @xyflow/react em src → só ele), rota /workflows AppRoutes.tsx:549; execução em src/hooks/useWorkflows.ts:135-136 invoke('workflow-executor'), pasta existe mas fora…

### F2282 · Executor das regras de workflow_rules (/automacoes)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Regras gravadas em workflow_rules por /automacoes nunca executam: nenhuma função/cron lê a tabela (só o CREATE TABLE em 20260317184958). B9: decidir construir executor ou retirar a tela.
- **Fontes:** `docs/prod-readiness.md:124`
- **O que falta:** Decidir B9: criar executor para workflow_rules ou remover a tela.
- **Evidência:** UI existe: src/pages/Automacoes.tsx:1 monta WorkflowBuilder; src/hooks/useWorkflowRules.ts:123,153,185,208 faz CRUD em workflow_rules; rota /automacoes em AppRoutes.tsx:346 e menu sidebarMenuData.ts:120. Executor ausente: grep -rln workflow_rules supabase/functions → 0; contexto/supabase/cron.md e functions/*.sql → só trigger set_updated_at (triggers.md:391). execute-workflow lê automation_workflows, não workflow_rules (supabase/functions/execute-workflow/index.ts:73). docs/prod-readiness.md:1025,1047 registra B9 como decisão pendente, sem remoção.| cético: Confirmado: supabase/functions/execute-workflow/index.ts:72-77 lê tabela 'automation_workflows', não 'workflow_rules'; grep workflow_rules em src → só src/hooks/useWorkflowRules.ts e types.ts (0 em supabase/functions); rota /automacoes confirmada em src/routes/AppRoutes.tsx:346.

### F2286 · Monitoramento em tempo real de Circuit Breakers e Dead Letter Queues

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Checklist: monitoramento real-time de breakers e DLQ.
- **Fontes:** `docs/auditoria_enterprise_v5.md:91`
- **O que falta:** Adicionar check-v4-callback-alerts e winloss-webhook-health-monitor à allowlist (ou remover os crons 37/42) e criar alerta para circuit_breaker_events.
- **Evidência:** Dashboard roteado: src/components/debug/CircuitBreakerDashboard.tsx importado em src/pages/AdminDashboard.tsx:18,171 (rota /admin AppRoutes.tsx:957-960) e Configuracoes.tsx:7,350; lê circuit_breaker_events (src/hooks/useCircuitBreakerHistory.ts:22,55; tabela RLS sim/3 policies). Alerta de retry: edge-retry-threshold-alert lê edge_retry_events (index.ts:130) e posta Slack (index.ts:27,193), na allowlist (deploy.yml:144), cron job 40 */15 (cron.md:30, cron-runs.md 'succeeded'). Faltas: nenhuma function alerta sobre circuit_breaker_events (grep -rln circuit_breaker_events supabase/functions → só _shared/circuit-breaker.ts, o gravador); alertas de DLQ check-v4-callback-alerts (cron job 37, cron.md:27) e winloss-webhook-health-monitor (job 42, cron.md:32) NÃO estão na allowlist ACTIVE (grep -c check-v4-callback-alerts deploy.yml → 0), logo os crons chamam funções não deployadas.| cético: Cir…

### F2287 · Observabilidade de webhooks com dead letters e replay

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Afirma dead letters e replay de webhooks.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:13`
- **O que falta:** Incluir as 3 functions winloss-webhook-* na allowlist e ligar o dispatcher a um gatilho real.
- **Evidência:** Tabela winloss_webhook_dead_letters existe (RLS sim, 2 policies — tables/public/winloss_webhook_dead_letters.md:7-9); UI roteada: /admin/webhooks-dead-letters e /admin/webhooks-timeline (AppRoutes.tsx:1061-1075), hook lê a tabela (src/hooks/win-loss/useWebhookDeadLetters.ts:63). Porém replay invoca 'winloss-webhook-replay' (useWebhookDeadLetters.ts:96) e timeline invoca 'winloss-webhook-timeline' (src/hooks/win-loss/useWebhookTimeline.ts:71-72), e nem essas nem winloss-webhook-dispatcher (gravador das dead letters, index.ts:60) estão na allowlist ACTIVE (deploy.yml:144: só analyze-win-loss, detect-winloss-at-risk, export-winloss-pdf, mine-win-loss-patterns). Dispatcher não tem gatilho em produção (grep winloss-webhook em contexto/supabase/functions → só trigger_internal_edge_job, que lista apenas health-monitor; triggers.md só set_updated_at/audit). 0 dead letters (stats.md:235).| cétic…

### F2291 · Retry logic do dispatch-webhook

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Reenvio em falha.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:411-411`
- **O que falta:** Implementar tentativas com backoff exponencial ou fila de reentrega para deliveries com success=false.
- **Evidência:** supabase/functions/dispatch-webhook/index.ts faz uma única tentativa por webhook (l.166-217: fetchWithTrace dentro de withEdgeCircuitBreaker, sem loop/backoff) e grava webhook_deliveries com success/response_status (l.221-230,254) e failure_count (l.232-246). Não há reenvio: grep -n 'retry\|backoff' em dispatch-webhook/index.ts → 0. Circuit breaker (failureThreshold 5, l.207) não é retry.| cético: Lido supabase/functions/dispatch-webhook/index.ts:166-249 (loop 'Phase 1') por completo: uma única tentativa fetchWithTrace por webhook dentro de withEdgeCircuitBreaker (l.188-208), sem loop de retry/backoff; grava webhook_deliveries (l.254) com success/failure_count (l.232-246). circuitBreaker (failureThreshold 5, l.207) é proteção contra cascata, não reenvio.

### F2293 · Webhooks de saída (/webhooks, dispatch-webhook, webhook_deliveries)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Paridade.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:130`
- **O que falta:** Disparar dispatch-webhook a partir de eventos reais de venda/cotação.
- **Evidência:** Rota /webhooks registrada (src/routes/AppRoutes.tsx:517-521, guard Manager) e no menu (sidebarMenuData.ts:370); dispatch-webhook na allowlist (deploy.yml:144) e grava webhook_deliveries (index.ts:254); tabelas com RLS (tables/public/webhooks.md e webhook_deliveries.md:7-9). Mas o único chamador é useTestWebhook com event_type 'test.ping' (src/hooks/useWebhooks.ts:173-177) e produção tem webhooks=0 e webhook_deliveries=0 (stats.md:333-334).| cético: Confirmado único chamador: grep dispatch-webhook em src → só src/hooks/useWebhooks.ts:173 (supabase.functions.invoke('dispatch-webhook', ...)); dispatch-webhook na allowlist ACTIVE (deploy.yml:144); stats.md:333-334 webhooks=0 e webhook_deliveries=0, confirmando ausência de tráfego real de negócio.

### F2294 · Webhooks de saída disparam eventos reais

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Só disparam test.ping.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:252`
- **O que falta:** Criar gatilhos de negócio (sale.created, quote.won etc.) que invoquem dispatch-webhook.
- **Evidência:** Confirmado: único invocador de dispatch-webhook é src/hooks/useWebhooks.ts:173-177 com event_type 'test.ping'; grep -rn dispatch-webhook src supabase/functions supabase/migrations (fora da própria pasta) → só esse; contexto/supabase/functions/*.sql, triggers.md, cron.md, webhooks.md → 0 chamadas. Função e tabela existem (dispatch-webhook/index.ts:149-154 filtra webhooks por events).| cético: Confirmado: grep -rn dispatch-webhook em src/supabase → único resultado é src/hooks/useWebhooks.ts:173 (invoke); nenhuma chamada em outras edges/migrations encontrada.

### F2295 · Webhooks robustos com retry e DLQ (existe básico)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Existe webhook básico; falta retry e DLQ.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:210`
- **O que falta:** Adicionar retry/DLQ ao dispatch-webhook genérico ou deployar o trilho winloss-webhook-*.
- **Evidência:** Webhook genérico: dispatch-webhook sem retry/backoff (index.ts:166-217) e sem DLQ (grava só webhook_deliveries, l.254). Retry+DLQ existem apenas no trilho win/loss: winloss-webhook-dispatcher/index.ts:3 (retry.ts, attempts l.66) grava winloss_webhook_dead_letters (l.60), replay em winloss-webhook-replay — mas nenhuma dessas 3 functions está na allowlist ACTIVE (deploy.yml:144) nem tem gatilho em produção.| cético: Confirmado: dispatch-webhook sem retry/DLQ (index.ts:166-254, visto integralmente); winloss-webhook-dispatcher/replay confirmados FORA da allowlist ACTIVE (deploy.yml:144, grep → 0).

### F3725 · Rota /admin-telemetria (2 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Existe parcialmente em /admin-telemetria.| Falta painel de monitoramento detalhado (existe parcialmente em /admin-telemetria).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:105`
- **O que falta:** Painel de monitoramento do external-db-bridge (latência, erros, uso) em /admin/telemetria.
- **Evidência:** A rota real é /admin/telemetria (src/routes/AppRoutes.tsx:1013-1016 → AdminTelemetria), com entrada no menu (sidebarMenuData.ts:363). A página só lê query_telemetry (src/pages/AdminTelemetria.tsx:99 e :117). grep -ic 'external\|bridge' src/pages/AdminTelemetria.tsx → 0. external-db-bridge (na allowlist) só é chamada por src/components/admin/ExternalDBSettings.tsx.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3726 · Rota /admin/conexoes (9 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/admin/conexoes` renderizando o componente AdminConexoesPage com acesso "admin".| Hoje só Bitrix24/GIFT STORE; falta marketplace de apps. \| Superior: integration_health_checks. \| Roadmap Q4 prevê marketplace com 20+ integrações. \| Rota /admin/conexoes incluída no sweep de acessibilidade autenticado. \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions bitrix24-oauth, bitrix24-sync, dispatch-webhook, edge-retry-threshold-alert, external-db-bridge, test-integration-connection. Status no doc: BLOQUEADO: edge test-integration-connection indisponível \| Rota /admin/conexoes (AppRoutes.tsx:274) renderiza src/pages/admin/…
- **Fontes:** `docs/API.md:433-433`, `docs/GAPS_CLASSE_MUNDIAL.md:51`, `docs/benchmark/RAMPER_2026-07.md:132`, `docs/GAPS_CLASSE_MUNDIAL.md:239`, `docs/reports/QA_ONDA_L_FINAL.md:124-124`, `docs/prod-readiness.md:85` e mais 3
- **O que falta:** Publicar test-integration-connection (fora da allowlist de deploy.yml:144). O marketplace de integrações não existe.
- **Evidência:** rota /admin/conexoes → src/pages/admin/AdminConexoesPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: O motivo da pré-checagem está errado: a página tem navegação, pelo menu 'Admin' (sidebarMenuData.ts:354) → /admin (AppRoutes.tsx:957, AdminDashboard.tsx:156 monta AdminQuickLinks) → link em AdminQuickLinks.tsx:39. A rota tem guarda Admin (AppRoutes.tsx:965-968). Continua PARCIAL porque o teste de conexão chama test-integration-connection (useIntegrationConnections.ts:128), que está FORA da allowlist de deploy.yml:144. O marketplace com 20+ integrações não existe.

### F3727 · Rota /admin/v4-callbacks (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota admin /admin/v4-callbacks exibe KPIs, banner de status e dead letters da fila V4.| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions notify-v4-quote-status. Status no doc: OK \| Rota /admin/v4-callbacks (AppRoutes.tsx:275) renderiza src/pages/admin/AdminV4CallbacksPage.tsx; role: admin. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/components/admin/AdminQuickLinks.tsx:40 · sb=3 useQuery=2 mut=3 (árvore 18 arq.) \| API.md declara a rota `/admin/v4-callbacks` renderizando o componente AdminV4CallbacksPage com acesso "admin".
- **Fontes:** `docs/RUNBOOK.md:177`, `docs/prod-readiness.md:100`, `docs/estado/01_FRONTEND_ROTAS.md:193-193`, `docs/API.md:434-434`
- **O que falta:** Estado de erro para as queries da lista, dos KPIs e dos alertas em AdminV4CallbacksPage.tsx. O cron 37 chama check-v4-callback-alerts, que está fora da allowlist.
- **Evidência:** rota /admin/v4-callbacks → src/pages/admin/AdminV4CallbacksPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: O motivo da pré-checagem está errado: há navegação por menu Admin (sidebarMenuData.ts:354) → AdminQuickLinks.tsx:40, montado em AdminDashboard.tsx:156. A rota tem guarda Admin (AppRoutes.tsx:973-976). Os dados são reais: useV4Callbacks.ts:51,76,131,204 leem v4_callback_dead_letters (RLS sim, tables.md:376), e :230 chama notify-v4-quote-status, que está na allowlist e tem cron 36 (cron.md:26). A página tem estados de loading (AdminV4CallbacksPage.tsx:286) e vazio (:296-302), mas nenhum estado de erro: grep -n isError src/pages/admin/AdminV4CallbacksPage.tsx → 0.

### F3728 · Rota /admin/webhooks-dead-letters (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Lista inbound/webhooks que falharam após N tentativas com replay quando aplicável.| Rota /admin/webhooks-dead-letters (AppRoutes.tsx:286) renderiza src/pages/admin/WebhooksDeadLettersAdmin.tsx; role: admin. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/components/admin/AdminQuickLinks.tsx:123 · sb=9 useQuery=9 mut=4 (árvore 28 arq.) \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions winloss-webhook-replay. Status no doc: BLOQUEADO: edge winloss-webhook-replay indisponível \| API.md declara a rota `/admin/webhooks-dead-letters` renderizando o componente WebhooksDeadLettersAdmin com acesso "admin".
- **Fontes:** `docs/runbooks/email-transacional.md:41`, `docs/estado/01_FRONTEND_ROTAS.md:204-204`, `docs/prod-readiness.md:104`, `docs/API.md:445-445`
- **O que falta:** Publicar winloss-webhook-replay (fora da allowlist de deploy.yml:144). Sem isso o botão de replay falha em produção.
- **Evidência:** rota /admin/webhooks-dead-letters → src/pages/admin/WebhooksDeadLettersAdmin.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: O motivo da pré-checagem está errado: há link em AdminQuickLinks.tsx:123, acessível pelo menu Admin (sidebarMenuData.ts:354 → AdminDashboard.tsx:156). A rota tem guarda Admin (AppRoutes.tsx:1061-1064). Continua PARCIAL porque o replay passa por WebhookDeadLetterPanel → useWebhookDeadLetters.ts:96 e useAsyncReplayQueue.ts:62, que chamam winloss-webhook-replay, FORA da allowlist (deploy.yml:144).

### F3729 · Rota /admin/webhooks-timeline (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota admin que lista entregas de webhook recebidas/falhas.| Rota /admin/webhooks-timeline (AppRoutes.tsx:287) renderiza src/pages/admin/WebhookTimelinePage.tsx; role: admin. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: link src/components/admin/AdminQuickLinks.tsx:56 · sb=1 useQuery=1 mut=0 (árvore 9 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| Status de entrega depende do webhook registrado; timeline admin mostra eventos. \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions winloss-webhook-timeline. Status no doc: BLOQUEADO: edge winloss-webhook-timeline indisponível \| API.md declara a rota `/admin/webhook…
- **Fontes:** `docs/runbooks/n8n.md:37-38`, `docs/estado/01_FRONTEND_ROTAS.md:205-205`, `docs/FAQ_TROUBLESHOOTING.md:20`, `docs/prod-readiness.md:105`, `docs/API.md:446-446`
- **O que falta:** Publicar winloss-webhook-timeline (fora da allowlist de deploy.yml:144). Sem isso a timeline não carrega dados em produção.
- **Evidência:** rota /admin/webhooks-timeline → src/pages/admin/WebhookTimelinePage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: O motivo da pré-checagem está errado: há link em AdminQuickLinks.tsx:56, acessível pelo menu Admin (sidebarMenuData.ts:354). A rota tem guarda Admin (AppRoutes.tsx:1069-1072). Continua PARCIAL porque toda a leitura da página passa por useWebhookTimeline.ts:56,72 → winloss-webhook-timeline, FORA da allowlist (deploy.yml:144). A página é somente leitura.

### F5431 · Rota /automacoes (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /automacoes é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts.| Automações baseadas em regras. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: BLOQUEADO: regras de `workflow_rules` são gravadas mas nada as executa (nenhuma função/cron lê a tabela) — B9 \| Rota /automacoes (AppRoutes.tsx:150) renderiza src/pages/Automacoes.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 13 arq.) · uso medido: 1 views (page_analytics) \| API.md declara a rota `/automacoes` renderizando o componente Automacoes com acesso "autentic…
- **Fontes:** `docs/testes/suites-ci.md:102-104`, `docs/FUNCIONALIDADES_COMPLETAS.md:404-406`, `docs/prod-readiness.md:124`, `docs/estado/01_FRONTEND_ROTAS.md:81-81`, `docs/API.md:322-322`
- **O que falta:** Executor das regras de workflow_rules (trigger/cron/edge) ou migração para automation_workflows.
- **Evidência:** Rota src/routes/AppRoutes.tsx:346, menu sidebarMenuData.ts:120. Automacoes.tsx → WorkflowBuilder → useWorkflowRules grava em workflow_rules (src/hooks/useWorkflowRules.ts:123,153-155). Nada executa: grep -rl workflow_rules supabase/functions → 0; banco só tem trigger set_updated_at (triggers.md:391); cron.md e functions/ → 0 (B9 aberto).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3730 · Rota /bitrix24 (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions bitrix24-oauth, bitrix24-sync. Status no doc: OK| Rota /bitrix24 (AppRoutes.tsx:260) renderiza src/pages/Bitrix24.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/components/admin/AdminQuickLinks.tsx:46 · sb=1 useQuery=1 mut=1 (árvore 10 arq.) \| API.md declara a rota `/bitrix24` renderizando o componente Bitrix24 com acesso "admin ou gestor".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:488-488`, `docs/DOCUMENTACAO_SISTEMA.md:869-872`, `docs/prod-readiness.md:130`, `docs/estado/01_FRONTEND_ROTAS.md:182-182`, `docs/API.md:423-423`
- **O que falta:** Expor o erro real do status (sem fallback silencioso para 'desconectado') e criar uma entrada de navegação para o gestor.
- **Evidência:** rota /bitrix24 → src/pages/Bitrix24.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: O motivo da pré-checagem está errado: há links em AdminQuickLinks.tsx:46 e em connections/Bitrix24Tab.tsx:96. A rota tem guarda Manager (AppRoutes.tsx:937-940). useBitrix24.ts:46 e :133 chamam bitrix24-oauth e bitrix24-sync, ambas na allowlist; bitrix24_sync_logs tem RLS (tables.md:38); o cron 48 está ativo. Continua PARCIAL porque useBitrix24.ts:48-52 engole o erro do bitrix24-oauth e retorna {connected:false}, mostrando 'desconectado' em vez de erro. Bitrix24.tsx não trata estado de erro (grep isError → 0). O gestor tem acesso pela rota, mas não tem navegação: os links ficam em /admin, que é só para admin.

### F5432 · Rota /webhooks (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions dispatch-webhook, stress-test-contracts. Status no doc: BLOQUEADO: edge stress-test-contracts indisponível| Rota /webhooks (AppRoutes.tsx:179) renderiza src/pages/WebhooksPage.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=1 mut=1 (árvore 17 arq.) \| API.md declara a rota `/webhooks` renderizando o componente Webhooks com acesso "admin ou gestor".
- **Fontes:** `docs/prod-readiness.md:249`, `docs/estado/01_FRONTEND_ROTAS.md:107-107`, `docs/API.md:348-348`
- **O que falta:** Publicar stress-test-contracts ou remover o painel; ligar eventos reais ao dispatch-webhook.
- **Evidência:** Rota com <Manager> em src/routes/AppRoutes.tsx:516-522, menu sidebarMenuData.ts:370. WebhooksPage.tsx:266 monta WebhookSimulationPanel que chama stress-test-contracts (WebhookSimulationPanel.tsx:43), fora da allowlist deploy.yml:144 (→ 0). Critério exige todas as edges publicadas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5433 · Rota /workflow-builder (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Marca Workflow Visual como ✅.| Existe Workflows básico; falta process builder visual completo. \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions execute-workflow. Status no doc: BLOQUEADO: 3 de 6 ações do construtor caem em `unsupported` no `execute-workflow/index.ts:113-139` e os gatilhos automáticos não têm disparador — B10 \| Workflow Automation Builder no-code com histórico de runs (duração, status, payload). \| Rota /workflow-builder (AppRoutes.tsx:156) renderiza src/pages/AutomationBuilder.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (á…
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:260`, `docs/GAPS_CLASSE_MUNDIAL.md:149`, `docs/prod-readiness.md:251`, `docs/FUNCIONALIDADES_SISTEMA.md:582-586`, `docs/estado/01_FRONTEND_ROTAS.md:87-87`, `docs/API.md:328-328` e mais 1
- **O que falta:** Implementar as 2 ações restantes e criar disparador (trigger/cron) para os gatilhos.
- **Evidência:** Rota com <Manager> em src/routes/AppRoutes.tsx:380-386, menu sidebarMenuData.ts:331. Ações send_notification/assign_owner oferecidas (AutomationBuilder.tsx:74,77) mas 'unsupported' em execute-workflow/index.ts:137; sem disparador (grep execute-workflow em cron.md/triggers.md/functions/ → 0); único chamador manual useAutomationWorkflows.ts:205 (B10 aberto).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5434 · Rota /workflows (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Builder visual de workflows.| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions workflow-executor. Status no doc: BLOQUEADO: edge workflow-executor indisponível \| Rota /workflows (AppRoutes.tsx:183) renderiza src/pages/WorkflowsPage.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 11 arq.) · Math.random() cosmético em WorkflowsPage.tsx:125 (posição de nó) · uso medido: 2 views (page_analytics) \| API.md declara a rota `/workflows` renderizando o componente Workflows com acesso "admin ou gestor".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:396-398`, `docs/prod-readiness.md:252`, `docs/estado/01_FRONTEND_ROTAS.md:111-111`, `docs/API.md:352-352`
- **O que falta:** Publicar workflow-executor ou apontar a página para execute-workflow/unificar motores.
- **Evidência:** Rota com <Manager> em src/routes/AppRoutes.tsx:548-554, menu sidebarMenuData.ts:367. Execução invoca workflow-executor (src/hooks/useWorkflows.ts:136; WorkflowsPage.tsx:81), fora da allowlist deploy.yml:144 (grep -cx → 0), logo não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5435 · Webhooks genéricos (WebhooksPage, useWebhooks, dispatch-webhook)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** `src/pages/WebhooksPage.tsx` (corrigido na Fase D; `Webhooks.tsx` não existe) + `useWebhooks.ts` → `dispatch-webhook` / `webhooks` (0 linhas).
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:187`
- **O que falta:** Emissor real dos eventos de negócio (trigger/edge chamando dispatch-webhook em deal._, client.created, task.completed, approval._); hoje só o ping de teste é entregue.
- **Evidência:** Rota src/routes/AppRoutes.tsx:517-522 (/webhooks → Webhooks, src/routes/lazyPages.ts:139); menu src/components/layout/sidebar/sidebarMenuData.ts:370; dispatch-webhook na allowlist (deploy.yml:144). Único chamador: src/hooks/useWebhooks.ts:173-178 (event_type 'test.ping'). Eventos ofertados em src/hooks/useWebhooks.ts:41-51 (deal.created, deal.won, client.created...) sem emissor: grep -rn dispatch-webhook src supabase/functions fora da pasta → só useWebhooks.ts:173; nenhuma função SQL/trigger do snapshot cita dispatch-webhook.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2298 · Etapa 47 do plano: Projetar autenticação dos endpoints externos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** JWT, HMAC/provider signature, state/PKCE, anti-replay e rate limit por rota. Saída esperada: threat model e testes negativos. Gate: mudança de config/deploy.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:715-715`
- **O que falta:** Escrever o documento de threat model (STRIDE) por endpoint externo.
- **Evidência:** Mecanismos existem: supabase/functions/_shared/webhook-auth.ts (anti-replay isFreshUnixTimestamp l.111-119), oauth-state.ts (state HMAC-SHA256 l.1,31-38), rate-limit.ts usado em 62 index.ts (grep -rln), supabase/config.toml com 22 'verify_jwt = false' de 23; testes negativos em _shared/webhook-auth_test.ts, webhook-auth_twilio_any_test.ts, webhook-integrity_test.ts, oauth-state_test.ts, cron-request-auth_test.ts, internal-service-auth_test.ts. Saída 'threat model' ausente: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:51 registra 'Threat model (ausente: procurei threat model/STRIDE em docs/)'; grep -rli 'threat model\|modelo de ameaça' docs → só menções nos planos, nenhum documento.| cético: Confirmado em docs/auditoria/funcionalidades-pendentes-2026-11-28/11-integracoes-plataforma.md:887-994 (auditoria mais recente que a citada, de 28/11/2026): libs técnicas …

### F2299 · external-db-bridge checa papel para escrita

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Sem checagem de papel para escrita (index.ts:278-288).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:145`
- **O que falta:** Adicionar checagem has_role 'admin' antes do bloco de escrita, se a regra exigir admin estrito; ou corrigir o doc para 'admin ou gestor'.
- **Evidência:** supabase/functions/external-db-bridge/index.ts:142-158 exige is_admin_or_manager para TODAS as operações (inclui insert/update/delete em l.319-334) — a lacuna 'sem checagem de papel' do doc já foi fechada, mas o critério 'escrita exige papel admin' não é atendido estritamente: gestor (manager) também pode escrever; não há checagem adicional para operações de escrita (grep -n 'has_role\|admin' → só l.141-153). Function na allowlist (deploy.yml:144).| cético: Lido supabase/functions/external-db-bridge/index.ts:140-158 (role check) e :318-341 (insert/update/delete): só exige is_admin_or_manager (l.142-158), sem checagem adicional de papel 'admin' isolado para as operações de escrita em l.319-341.

### F5436 · RLS da tabela integration_connections (3 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** api_key em texto puro; teste de conexão não valida a key.| Tabela integration_connections existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK. \| Tokens em texto puro.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:141`, `docs/prod-readiness.md:617`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:138`
- **O que falta:** Tirar api_key do config (só secret_refs/Vault), teste de conexão que valide a key e deployar test-integration-connection (allowlist).
- **Evidência:** RLS on + 1 policy admin e updated_at (tables/public/integration_connections.md). Mas supabase/functions/test-integration-connection/index.ts:33 lê cfg.api_key em texto puro do jsonb config e :35 testa só /healthz (não valida a key). test-integration-connection fora da allowlist ACTIVE (deploy.yml:144 → 0 ocorrências), então o botão de src/hooks/admin/useIntegrationConnections.ts:128-133 falha em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5437 · RLS da tabela portfolio_settings (6 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela portfolio_settings existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.| portfolio_settings ganhou uma leitura não sensível por chave e leitura total para admin. \| C10 corrigido: policy USING(true) substituída por filtro de padrão de chave. \| Tokens OAuth em texto puro em portfolio_settings com SELECT TO authenticated USING(true). FASE4: corrigido em 20260718000002 com filtro de padrão de chave. \| A.4 #43 C: 20260718000002_fix_portfolio_settings_rls_credential_leak.sql; tokens ainda em texto puro. \| bitrix24-oauth faz upsert de bitrix24_access_token/refresh_token em portfolio_settings em texto plano; recomenda vault.secrets ou pgcrypto.
- **Fontes:** `docs/prod-readiness.md:679`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:383-383`, `docs/auditoria/FASE4_PROGRESSO.md:20`, `docs/auditoria/RELATORIO_FALHAS.md:660-664`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:231`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:558-580`
- **O que falta:** DROP da policy USING(true) em produção, mover tokens Bitrix24 para Vault/pgcrypto e teste por persona (salesperson não lê _token_).
- **Evidência:** policies.md:598 'Authenticated can view portfolio settings' SELECT PERMISSIVE authenticated USING true continua em produção; por OR anula o filtro de policies.md:599, logo qualquer autenticado lê bitrix24_access_token/refresh_token. Tokens em texto puro: supabase/functions/bitrix24-oauth/index.ts:157-166 faz upsert em setting_value (text, tables/public/portfolio_settings.md:21).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5440 · Tabela public.api_tokens com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela api_tokens existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:460`
- **O que falta:** Coluna updated_at + trigger update_updated_at_column em public.api_tokens.
- **Evidência:** RLS ok (policies.md:53-54). Critério exige updated_at; tables/public/api_tokens.md:19-28 não tem a coluna; tabela é mutável (src/hooks/useApiTokens.ts:63-66 update is_active; validate_api_token__969d36e50afbbc55.sql:16 UPDATE last_used_at/usage_count); triggers.md:29 só audit.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5449 · Tabela public.integration_autotest_jobs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela integration_autotest_jobs existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:615`
- **O que falta:** Job/edge + cron que crie e atualize integration_autotest_jobs; coluna updated_at com trigger.
- **Evidência:** RLS ok (policies.md:424). Sem updated_at (tables/public/integration_autotest_jobs.md:19-26) e sem produtor: único uso é leitura em src/components/admin/connections/AutoTestJobStatusCard.tsx:19; grep integration_autotest_jobs em supabase/functions, functions/*.sql e cron.md → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5453 · Tabela public.workflow_executions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela workflow_executions existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:842`
- **O que falta:** updated_at + trigger; deployar workflow-executor e parar de registrar ação simulada como sucesso.
- **Evidência:** RLS ok (policies.md:1016-1018). Sem updated_at (tables/public/workflow_executions.md:19-28) embora mutável (supabase/functions/workflow-executor/index.ts:154 update). Único escritor workflow-executor fora da allowlist (deploy.yml:144 → 0), invocado por src/hooks/useWorkflows.ts:136; workflow-executor/index.ts:142 grava 'executada (simulado)' (registrado em docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:54).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2305 · Validação robusta de entrada em todas as edge functions

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Todas as funções Edge possuem camadas de validação e sanitização reforçada nos pontos de entrada.
- **Fontes:** `docs/reports/STRESS_TEST_REPORT.md:6-14`
- **O que falta:** Aplicar validação de schema no body das ~80 edge functions restantes que fazem req.json() sem validar.
- **Evidência:** grep -rln "req.json()" supabase/functions --include=index.ts| wc -l -> 110 funções leem body. Só ~18 usam alguma validação de schema: 7 importam zod (_shared/webhook-validator.ts, contracts.ts) e 11 importam _shared/validation.ts (semantic-search/index.ts, next-best-action/index.ts, etc). docs/reports/STRESS_TEST_REPORT.md:6 afirma 'Todas as funções Edge' possuem validação robusta, mas cobertura real é ~16% das que recebem body. \| cético: Contagem refeita: grep -rlE "req\.json\(\)\|request\.json\(\)" --include=index.ts supabase/functions → 110 functions leem body. Só 30 importam zod, _shared/validation.ts ou _shared/webhook-validator.ts (grep -rlE com esses imports → 30). O verificador contou ~18; a cobertura real é ~27%, não 16%, mas continua longe de 'todas' (docs/reports/STRESS_TEST_REPORT.md:6). Os helpers existem: supabase/functions/_shared/validation.ts e _shared/webhook-validato…

### F2306 · Verificação criptográfica de assinatura de provedores (Twilio, Meta/Evolution, Resend/Svix, SendGrid)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Padrão 'assinatura do provedor': verificação criptográfica no handler para webhooks Twilio, Meta/Evolution, Resend/Svix e SendGrid.
- **Fontes:** `docs/API.md:20-21`
- **O que falta:** Publicar twilio-call-status e twilio-call-twiml (abrindo vaga na allowlist de deploy.yml:144). Confirmar no painel os secrets de assinatura (Twilio, Svix, SendGrid, Meta).
- **Evidência:** Helper criptográfico completo existe: _shared/webhook-auth.ts:124 (Svix/Resend), :219 (Meta), :177-219 (Twilio HMAC), :298 (SendGrid ECDSA), usado por inbound-email-webhook e multichannel-status-webhook; receive-quote-sync/index.ts:35-150 tem HMAC próprio; twilio-call-status/index.ts:118-130 e twilio-call-twiml/index.ts:120-130 chamam verifyTwilioSignatureAny. Porém twilio-call-status e twilio-call-twiml NÃO estão na allowlist ACTIVE de .github/workflows/deploy.yml:144, e docs/prod-readiness.md:419-420 confirma 404 'NOT_FOUND' em produção para ambas (limite de 100 functions do plano) — a verificação Twilio de voz nunca executa em produção.| cético: Confirmado. twilio-call-status/index.ts:3 e :121-131 verifica com verifyTwilioSignatureAny e responde 401, mas twilio-call-status e twilio-call-twiml não estão no ACTIVE de .github/workflows/deploy.yml:144. Pela allowlist, só inbound-email-we…

### F2307 · Contratos tipados compartilhados (quoteSync, workflow, inboundEmail, aiCopilot, leadScoring)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Linhas do catálogo citam 'contrato:quoteSync' (receive-quote-webhook), 'contrato:workfl…' (execute-workflow), 'contrato:inboundEmail' (inbound-email-webhook), 'contrato:aiCopilot' (ai-copilot) e 'contrato:leadScoring' (lead-scoring) como schemas de payload.
- **Fontes:** `docs/API.md:76-76`
- **O que falta:** Colocar receive-quote-webhook, ai-copilot, lead-scoring e stress-test-contracts na allowlist de deploy.yml:144 (respeitando o limite de 100) ou registrar que esses contratos só valem no repositório.
- **Evidência:** Os schemas existem em supabase/functions/_shared/webhook-validator.ts:153 (inboundEmail), :169 (quoteSync), :211 (workflowExecution), :216 (leadScoring) e :220 (aiCopilot). Eles são usados em execute-workflow/index.ts:56, receive-quote-webhook/index.ts:126, ai-copilot/index.ts:50, inbound-email-webhook/index.ts:231 e lead-scoring/index.ts:42; stress-test-contracts/index.ts:75 também usa WebhookContracts[contractName]. A allowlist ACTIVE de .github/workflows/deploy.yml:144 tem 100 nomes. Dela constam só execute-workflow e inbound-email-webhook; faltam receive-quote-webhook, ai-copilot, lead-scoring e stress-test-contracts (busca por linha exata nos nomes extraídos → 0). Por isso os contratos quoteSync, aiCopilot e leadScoring e o exercitador não rodam em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3732 · Helper padrão requireAuth para edge functions

- **Tipo:** Service/lib
- **O que os docs afirmam:** Recomenda helper requireAuth(req) que valida Bearer token via supabase.auth.getUser e retorna 401, adotado por todas as edge functions.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:146-157`
- **O que falta:** Adotar o helper (ou cron/internal-service-auth, quando cabível) nas cerca de 58 functions que ainda não usam getUserClient.
- **Evidência:** tests/e2e/helpers/auth.ts existe mas nenhum import encontrado (grep)| cético: A pré-checagem citou o artefato errado (tests/e2e/helpers/auth.ts). O helper real é getUserClient, em supabase/functions/_shared/auth-client.ts:34. Ele exige Bearer (:36-38), valida o token com client.auth.getUser (:55) e lança UnauthorizedError (:23, :58). Não está adotado por todas as functions: grep -rl getUserClient supabase/functions/*/index.ts \| wc -l → 113 de 171 pastas.

### F2308 · Retry em triggerRaceEvent, dispatch-webhook e winloss-webhook-dispatcher

- **Tipo:** Service/lib
- **O que os docs afirmam:** triggerRaceEvent (fire-and-forget), dispatch-webhook e winloss-webhook-dispatcher implementam retry.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:121-123`
- **O que falta:** Adicionar retry com backoff em dispatch-webhook e em triggerRaceEvent. Publicar winloss-webhook-dispatcher na allowlist de deploy.yml:144.
- **Evidência:** Só winloss-webhook-dispatcher tem retry real: retry.ts:4-5 define MAX_ATTEMPTS=3 com testes dedicados. dispatch-webhook/index.ts:1-273 NÃO tem retry: cada webhook é chamado uma única vez dentro de withEdgeCircuitBreaker (L180-199) e em falha só incrementa failure_count (L228-234) — grep "retry\|backoff" dispatch-webhook/index.ts -> 0 resultados. O artefato real de triggerRaceEvent é src/hooks/race/useRaceTrigger.ts:1-11 (não src/lib/race/triggerRaceEvent* como esperado) e é fire-and-forget puro: supabase.functions.invoke(...).catch(e => console.warn(...)), sem retry. Além disso winloss-webhook-dispatcher NÃO está na allowlist ACTIVE de deploy.yml:144 (só winloss-at-risk/winloss-pdf aparecem) — a única implementação real de retry não roda em produção.| cético: Confirmado. Só winloss-webhook-dispatcher/retry.ts:4 (MAX_ATTEMPTS=3), :81 (backoffDelay exponencial com jitter) e :125 (loop) tê…

### F5458 · Service/lib webhook-auth (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Doc afirma webhook-auth.ts criptograficamente sólido: HMAC timing-safe, anti-replay 5 min, anti-downgrade, fail-closed, ECDSA SendGrid com parser DER próprio.| Etapa 47 P: libs existem; sem threat model.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:337`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:51`
- **O que falta:** Documento de threat model dos endpoints externos (webhook-auth, oauth-state, cron-request-auth, rate-limit) com testes negativos.
- **Evidência:** Parte técnica existe: supabase/functions/_shared/webhook-auth.ts:49 timingSafeEqual, :111 isFreshUnixTimestamp, :257 derEcdsaSignatureToP1363, :298 verifySendGridSignature. Critério também exige threat model documentado: docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:51 registra 'Threat model (ausente)'; grep -rli 'threat model\|STRIDE' docs → só documentos de plano/auditoria.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5459 · API Tokens — usage tracking

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Rastreio de uso dos tokens.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:602-602`
- **O que falta:** Deployar ranking-api (ou outra API pública que use validate_api_token).
- **Evidência:** Colunas last_used_at/usage_count (tables/public/api_tokens.md:25-26), incremento em validate_api_token__969d36e50afbbc55.sql:16, UI em src/components/settings/ApiIntegrationSettings.tsx:195-199. Único chamador: supabase/functions/ranking-api/index.ts:22, e ranking-api fora da allowlist (deploy.yml:144 → 0); em produção nenhuma chamada incrementa o uso.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5460 · automation_workflows.trigger_type aceita proposal_opened e price_clicked

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** automation_workflows expandiu trigger_type com proposal_opened e price_clicked.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:350-350`
- **O que falta:** Emissor que, ao abrir proposta/clicar em preço, busque automation_workflows ativos com esse trigger_type e chame execute-workflow.
- **Evidência:** CHECK inclui proposal_opened/price_clicked (tables/public/automation_workflows.md:40); UI em src/pages/AutomationBuilder.tsx:68-69 e src/hooks/automation/useAutomationWorkflows.ts:15-16. Nada emite: grep proposal_opened\|price_clicked em supabase/functions e functions/*.sql → 0; supabase/functions/execute-workflow/index.ts:72-76 filtra só por workflow_id.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5461 · Campo external_reference para integração futura via API

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Campo para ID de sistema externo (integração futura via API) — a integração em si é futura.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:679,690`
- **O que falta:** Produtor ativo em produção (deployar receive-quote-webhook ou preencher via receive-quote-sync/formulário).
- **Evidência:** Coluna existe (tables/public/quotes.md) e é só exibida: src/components/quotes/QuoteCard.tsx:121-124, QuoteDetailDialog.tsx:180-183, src/lib/quotePdfExporter.ts:41-42; nenhum formulário preenche. Único produtor: sync_quote_from_webhook__5c0ece810b481c61.sql:44,85, chamado só por supabase/functions/receive-quote-webhook/index.ts:192, fora da allowlist (deploy.yml:144 → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5462 · CHECK quote_sync_inbound_log.status = not_found usado

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Valor not_found sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:234`
- **O que falta:** Gravar not_found no fluxo correspondente (ou retirar do CHECK), alinhar os status de logInbound ao CHECK e tratar o erro do insert.
- **Evidência:** CHECK com not_found (tables/public/quote_sync_inbound_log.md:40), mas grep not_found supabase/functions/receive-quote-sync/index.ts → 0; cotação inexistente é criada (index.ts:218-244). logInbound (index.ts:63-92) grava status fora do CHECK (ex.: :156 invalid_json, :190 duplicate_ignored, :286 hmac_missing) e o insert em :79 não checa o error retornado, perdendo esses logs em silêncio.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5463 · Colunas integralmente nulas em external_seller_map: external_name

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia external_seller_map: external_name. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Preencher external_name no auto-map (ex.: NEW.seller_name) ou registrar decisão de deprecar a coluna.
- **Evidência:** Coluna existe, sem produtor: único INSERT em functions/public/fn_auto_map_inbound_seller__12ae32cb1ec02d01.sql:29-37 (external_id, external_source, salesperson_id, external_email), sem external_name; grep external_seller_map\|external_name em src e supabase/functions (fora de types.ts) → 0. Nenhuma decisão manter/deprecar registrada (só docs/DATA_DICTIONARY.md e auditorias).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5464 · Colunas integralmente nulas em v4_callback_alert_settings: updated_by

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia v4_callback_alert_settings: updated_by. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Gravar updated_by = auth.uid() (hook ou trigger BEFORE UPDATE) ou registrar decisão de remover a coluna.
- **Evidência:** Coluna existe (tables/public/v4_callback_alert_settings.md:29), mas src/hooks/admin/useV4Callbacks.ts:311-314 faz .update(input) com V4AlertSettingsInput (:259-270) sem updated_by; grep updated_by useV4Callbacks.ts → 0; triggers.md sem trigger em v4_callback_alert_settings (0); supabase/functions/check-v4-callback-alerts só lê. Sem decisão registrada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3734 · Enum integration_health_status valor degraded usado

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Valor degraded sem ocorrência no código (mig/20260425134635:5).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:226`
- **O que falta:** Gravar 'degraded' em condição intermediária (latência alta, resposta parcial) em test-integration-connection, publicar essa function e exibir o estado na UI.
- **Evidência:** O enum existe com o valor: types-enums.md:14 (success, failure, degraded, pending), usado em integration_health_checks.status (tables/public/integration_health_checks.md:21). O único gravador, supabase/functions/test-integration-connection/index.ts:148, tipa status como 'success'| 'failure', e está fora da allowlist (grep -cx → 0). grep -rn degraded em test-integration-connection, src/hooks/admin/useIntegrationConnections.ts e src/components/admin → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3735 · Fila de callbacks para o V4 (notificações de status de quote e criação de pedido)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** CRM mantém fila de notificações para o Promo Gifts V4 sobre mudanças de status de quotes e criação de pedidos.
- **Fontes:** `docs/RUNBOOK.md:164-166`
- **O que falta:** Enfileirar o evento de criação de pedido para o V4 (trigger em orders ou em convert_quote_to_order) e publicar check-v4-callback-alerts, hoje chamado pelo cron 37 sem estar deployado.
- **Evidência:** A fila existe como public.v4_callback_dead_letters, com RLS e realtime (tables.md:376). O trigger trg_enqueue_v4_callback, AFTER UPDATE OF status ON quotes (triggers.md:231), insere 'quote_status_changed' (functions/public/enqueue_v4_callback__12ae32cb1ec02d01.sql:19-35). O consumidor é notify-v4-quote-status/index.ts:101,121,178, que está na allowlist, via cron 36 (cron.md:26). Não há enfileiramento na criação de pedido: os triggers de orders (triggers.md:194-197) só fazem auditoria/log, e só enqueue_v4_callback escreve na fila (grep -l v4_callback_dead_letters functions/_/_.sql → 1). O cron 37 chama check-v4-callback-alerts, fora da allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5465 · Tabela automation_runs (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 39 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.| Resultado da análise persistido automaticamente em automation_runs quando vinculado a interação. \| NÃO VERIFICÁVEL: só DB. \| started_at compartilham sufixo .483+00/.484+00 em datas diferentes — assinatura de seed, não execuções reais.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:95-95`, `docs/FUNCIONALIDADES_SISTEMA.md:595-595`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:108`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:394-394`
- **O que falta:** Em behavioral-analysis/index.ts:129-135: usar um status válido e um workflow_id real (ou gravar em outra tabela) e tratar o error do insert. Confirmar por query e remover as linhas de seed em produção.
- **Evidência:** execute-workflow está na allowlist (deploy.yml:144) e grava em automation_runs (supabase/functions/execute-workflow/index.ts:91,165), e o histórico é lido em src/hooks/automation/useAutomationWorkflows.ts:71. Já o caminho 'análise vinculada a interação' está quebrado: supabase/functions/behavioral-analysis/index.ts:129-135 insere status:'completed' e workflow_id '00000000-0000-0000-0000-000000000000'. No banco real, automation_runs_status_check só aceita success/failed/skipped/partial e há FK automation_runs_workflow_id_fkey para automation_workflows (contexto/supabase/tables/public/automation_runs.md:35-36). O insert falha sempre, e o erro é ignorado porque o retorno do await não é checado (index.ts:129). A remoção do seed e a distribuição de started_at não são verificáveis sem query (stats.md:104 mostra ~40 linhas).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5467 · Tabela dead_letter_replay_audit (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Estado real 2026-11-20: existe no banco (0 linhas).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:176-176`, `docs/DEAD_TABLES.md:59`
- **O que falta:** Exibir a trilha de auditoria (por exemplo, uma lista no DeadLetterIngestPanel) ou registrar em doc que a tabela é só trilha de auditoria, sem leitor.
- **Evidência:** O escritor é real: fn_admin_replay_dead_letter_ingest_job insere em dead_letter_replay_audit (contexto/supabase/functions/public/fn_admin_replay_dead_letter_ingest_job__7f84cf1add02f920.sql:20,43). Essa função é chamada por src/components/admin/connections/DeadLetterIngestPanel.tsx:98, montado em src/pages/admin/AdminConexoesPage.tsx:86 (rota em AppRoutes.tsx:968). Não há leitor: `grep -rln dead_letter_replay_audit src supabase/functions| grep -v types.ts` → 0 resultados, e nenhuma view consome. A tabela tem 0 linhas (stats.md:362).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5468 · Tabela integration_autotest_jobs (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela integration_autotest_jobs de integração/webhook com 0 linha(s) na medição: autoteste de integração nunca rodou.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/13_INTEGRACOES.md:32`, `docs/estado/11_DADOS_BANCO.md:184-184`
- **O que falta:** Criar o job de autoteste: uma edge function na allowlist mais um cron que execute os testes de conexão e grave em integration_autotest_jobs.
- **Evidência:** Só existe leitor: src/components/admin/connections/AutoTestJobStatusCard.tsx:19, montado em AdminConexoesPage.tsx:77. Não há escritor: `grep -rn integration_autotest_jobs supabase/functions contexto/supabase/functions` → 0, e `grep -ci autotest cron.md` → 0. A tabela tem 0 linhas (stats.md:370).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5470 · Tabela integration_health_checks (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela integration_health_checks de integração/webhook com 0 linha(s) na medição: health check nunca executou.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/13_INTEGRACOES.md:30`, `docs/estado/11_DADOS_BANCO.md:185-185`
- **O que falta:** Incluir test-integration-connection na allowlist de deploy.yml:144 e criar o cron de health check periódico.
- **Evidência:** O único escritor é supabase/functions/test-integration-connection/index.ts:168, e essa function está fora da allowlist (deploy.yml:144, conferido com grep -x → ausente). Ela é chamada por src/hooks/admin/useIntegrationConnections.ts:129, e a chamada falha em produção. O leitor useIntegrationConnections.ts:171 só encontra a tabela vazia (stats.md:371, 0 linhas). Não há cron de health check: `grep -i integration cron.md` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5471 · Tabela integration_logs (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela integration_logs de integração/webhook com 0 linha(s) na medição: nenhum log de integração.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/13_INTEGRACOES.md:31`, `docs/estado/11_DADOS_BANCO.md:185-185`
- **O que falta:** Fazer os envios reais de email e push gravarem em integration_logs pelo backend (service_role). Remover a simulação com recipient fixo do IntegrationStatusPanel.tsx:170-178.
- **Evidência:** O único escritor é src/components/dashboard/IntegrationStatusPanel.tsx:170-178, com o comentário 'Simula disparo de teste'. O código insere status:'success' fixo e recipient 'user@example.com', sem envio real. A tabela só tem a policy SELECT 'Admins and managers can view integration logs' (tables/public/integration_logs.md:52-58) e nenhuma de INSERT, então o RLS bloqueia esse insert para authenticated. `grep -rn integration_logs supabase/functions` → 0. A tabela tem 0 linhas (stats.md:85).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5472 · Tabela public.api_tokens criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:161-161`
- **O que falta:** Deployar ranking-api (incluir na allowlist) ou outra API pública que valide api_tokens. Revisar o verify_jwt dessa function para aceitar autenticação por token.
- **Evidência:** A criação e a listagem existem: src/hooks/useApiTokens.ts:13,29,39 (RPC generate_api_token), em ApiIntegrationSettings, montado em src/pages/Configuracoes.tsx:297. O único consumidor de api_tokens é supabase/functions/ranking-api (rpc validate_api_token), e ranking-api está fora da allowlist (deploy.yml:144, grep -x → ausente). Os tokens gerados não têm uso em produção. A tabela tem 0 linhas (stats.md:241).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5473 · Tabela public.external_seller_map populada (1 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 1 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:140-140`
- **O que falta:** Deployar receive-quote-webhook ou passar a consumir o mapa no fluxo receive-quote-sync. Criar a UI admin para revisar os mapeamentos.
- **Evidência:** O escritor é o trigger trg_auto_map_inbound_seller em quotes_inbound (contexto/supabase/triggers.md:233; fn_auto_map_inbound_seller__12ae32cb1ec02d01.sql). Ele é alimentado por receive-quote-sync, que está na allowlist (upsert em quotes_inbound, index.ts:389). O único leitor é a RPC sync_quote_from_webhook (sync_quote_from_webhook__5c0ece810b481c61.sql:23-26), chamada só por supabase/functions/receive-quote-webhook/index.ts:192, e receive-quote-webhook está fora da allowlist. Não há UI: `grep -rn external_seller_map src` (fora types.ts) → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5474 · Tabela public.integration_autotest_settings criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:185-185`
- **O que falta:** Criar a linha singleton (seed ou upsert) e o job agendado (edge na allowlist mais cron) que use interval_minutes e failure_window_minutes.
- **Evidência:** src/components/admin/connections/AutoTestIntervalCard.tsx:29,54-58 e FailureWindowCard.tsx:27,42-48 só leem e fazem UPDATE da linha existente. Com 0 linhas (stats.md:200), o `if (!data) return;` faz o salvar não ter efeito, e não existe INSERT nem upsert. Não há consumidor: `grep -rn integration_autotest_settings supabase/functions contexto/supabase/functions` → 0, e não há cron de autoteste em cron.md.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5475 · Tabela public.v4_callback_alert_settings populada (1 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 1 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:145-145`
- **O que falta:** Incluir check-v4-callback-alerts na allowlist de deploy.yml:144.
- **Evidência:** A UI lê e grava em src/hooks/admin/useV4Callbacks.ts:296,312 (página AdminV4CallbacksPage, rota /admin/v4-callbacks em AppRoutes.tsx:973). O único consumidor é supabase/functions/check-v4-callback-alerts/index.ts:64. O cron 37 o chama a cada 5 minutos (cron.md:27), mas a function está fora da allowlist (deploy.yml:144, grep -x → ausente). O 'succeeded' em cron-runs.md:182-188 só confirma o enfileiramento do pg_net, não a execução. v4_callback_alerts tem 0 linhas (stats.md:405).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5478 · Tabela webhook_deliveries (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Entregas de webhook (incluindo falhas) ficam registradas em webhook_deliveries. \| Tabela webhook_deliveries de integração/webhook com 0 linha(s) na medição: nenhuma entrega tentada. \| Medição em 2026-08-16: `webhook_deliveries` tem count(*) = 0. Tabela existe mas nunca recebeu linha.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:214-214`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:744-744`, `docs/estado/13_INTEGRACOES.md:35`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:85-102`
- **O que falta:** Criar o produtor por evento (trigger ou chamada nos fluxos de deal, client, task e approval) que acione dispatch-webhook, e uma tela com o histórico de entregas.
- **Evidência:** dispatch-webhook está na allowlist e grava em supabase/functions/dispatch-webhook/index.ts:254. O único chamador é o botão de teste em src/hooks/useWebhooks.ts:173 (event_type 'test.ping'). Nenhum evento de negócio de useWebhooks.ts:41-51 dispara entrega: `grep -rn dispatch-webhook src supabase/functions` (fora a própria pasta) → só useWebhooks.ts:173, e não há função SQL, trigger ou cron no snapshot. Também não há leitor de webhook_deliveries na UI (os greps em src só retornam winloss_webhook_deliveries). A tabela tem 0 linhas (stats.md:333).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5479 · Tabela webhook_events (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| webhook_events deny-all com escrita futura (mig/20261001203300:33). \| Tabela webhook_events de integração/webhook com 0 linha(s) na medição: nenhum evento gerado. \| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Migration 20261001203300 documenta deny-all intencional (RLS sem policies) + REVOKE de PUBLIC/anon/authenticated. Estado real 2026-11-20: existe no banco (0 linhas). \| Medição em 2026-08-16: `webhook_events` tem count(*) = 0. Tabela existe mas nunca receb…
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:214-214`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:269,186`, `docs/estado/13_INTEGRACOES.md:34`, `docs/DEAD_TABLES.md:65`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:85-102`
- **O que falta:** Criar produtor e consumidor reais ou decidir o drop. Reconciliar o COMMENT deny-all com a policy que existe no banco.
- **Evidência:** A tabela existe com RLS, mas não há escritor nem leitor: `grep -rn 'webhook_events\b' src supabase/functions` (fora types.ts) → 0, e nenhuma ocorrência em contexto/supabase/functions, triggers.md, cron.md ou views.md. A tabela tem 0 linhas (stats.md:231). O banco contradiz o COMMENT 'deny-all' da migration supabase/migrations/20261001203300_deny_dead_tables_revoke_anon_grants.sql:32-33: existe a policy ALL 'Admins and managers can manage webhook_events' (tables/public/webhook_events.md:53-60).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5481 · Tabela webhook_inbound_log (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: log de ingresso webhook; escritor pode ser externo/gateway. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Tabela webhook_inbound_log de integração/webhook com 0 linha(s) na medição: nenhum webhook recebido.
- **Fontes:** `docs/DEAD_TABLES.md:44`, `docs/estado/11_DADOS_BANCO.md:214-214`, `docs/estado/13_INTEGRACOES.md:37`
- **O que falta:** Executar a migration de drop com snapshot _tomb_ ou registrar a decisão de manter, confirmando se existe escritor externo (gateway).
- **Evidência:** A tabela existe, mas sem escritor nem leitor: `grep -rn webhook_inbound_log src supabase/functions` → 0. Só aparece em fn_cleanup_stale_logs__463d4ab7f988f47f.sql (limpeza). A tabela tem 0 linhas (stats.md:133). A remoção está só planejada (docs/DEAD_TABLES.md:44) e não foi executada: `ls supabase/migrations| grep -ic drop_dead` → 0 e `grep -c _tomb_ tables.md` → 0. Por isso não é REMOVIDO_INTENCIONALMENTE.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5482 · Tabela webhook_logs (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `webhook_event_id` UUID em `webhook_logs` com FK → webhook_events.id; não existe no snapshot real (tables/public/webhook_logs.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador.| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: log de webhook; idem. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| O doc lista webhook_logs entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, vie…
- **Fontes:** `docs/DATA_DICTIONARY.md:6652`, `docs/DEAD_TABLES.md:45`, `docs/estado/11_DADOS_BANCO.md:214-214`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:57`, `docs/estado/13_INTEGRACOES.md:36`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:85-102`
- **O que falta:** Executar o drop com _tomb_ ou decidir manter. Corrigir docs/DATA_DICTIONARY.md:6652 (webhook_event_id inexistente).
- **Evidência:** A tabela existe, mas sem escritor nem leitor: `grep -rn webhook_logs src supabase/functions` → 0, e nenhuma função SQL no snapshot. A tabela tem 0 linhas (stats.md:232). A coluna webhook_event_id do dicionário (docs/DATA_DICTIONARY.md:6652) não existe: as colunas reais vão de id a created_at (tables/public/webhook_logs.md:19-27). A remoção planejada (docs/DEAD_TABLES.md:45) não foi feita: 0 migrations drop_dead e 0 tabelas _tomb_.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5483 · Tabela webhooks (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** ER lista "UUID user_id" na entidade WEBHOOKS; coluna não existe no snapshot real. Coluna real inexistente (não é artefato): webhooks no banco não tem user_id.| O dicionário lista a coluna `user_id` UUID em `webhooks` com FK → auth.users.id; não existe no snapshot real (tables/public/webhooks.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Tabela webhooks de integração/webhook com 0 linha(s) na medição: nenhum webhook de saída cadastrado. \| Medição em 2026-08-16: `webhooks` tem count(*) = 0. Tabela existe mas nunca recebeu linha.
- **Fontes:** `docs/ER.md:501`, `docs/DATA_DICTIONARY.md:6668`, `docs/estado/11_DADOS_BANCO.md:214-214`, `docs/estado/13_INTEGRACOES.md:33`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:85-102`
- **O que falta:** Criar o disparo por evento de negócio (ver F5478). Corrigir o ER e o dicionário (user_id → created_by).
- **Evidência:** O CRUD existe: src/hooks/useWebhooks.ts:53-168, usado em src/pages/WebhooksPage.tsx:25-30 (rota /webhooks em AppRoutes.tsx:517). A coluna user_id não existe; a coluna real é created_by, com FK para auth.users (tables/public/webhooks.md:33,40). docs/ER.md:493-501 e docs/DATA_DICTIONARY.md:6668 estão errados. Os webhooks cadastrados nunca disparam por evento de negócio: o único chamador de dispatch-webhook é o teste em useWebhooks.ts:173. A tabela tem 0 linhas (stats.md:334).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5485 · tests/e2e/v4-callbacks-admin.spec.ts pula sem SUPABASE_ANON_KEY (linhas 17, 32)

- **Tipo:** Teste
- **O que os docs afirmam:** Duas ocorrências de test.skip(!SUPABASE_ANON_KEY, …).
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:195`
- **O que falta:** Deployar check-v4-callback-alerts (incluir na allowlist de deploy.yml:144) ou ajustar o teste da linha 31. Confirmar que o secret VITE_SUPABASE_PUBLISHABLE_KEY existe no repositório.
- **Evidência:** As duas ocorrências de test.skip estão em tests/e2e/v4-callbacks-admin.spec.ts:17,32. A constante SUPABASE_ANON_KEY vem de VITE_SUPABASE_PUBLISHABLE_KEY (:8), e o CI injeta esse secret (pr-checks.yml:549) e roda o projeto chromium-desktop (pr-checks.yml:558; playwright.config.ts:61-63). Correção ao cético: notify-v4-quote-status ESTÁ na allowlist (deploy.yml:144), então o teste da linha 16 pode passar. Já check-v4-callback-alerts, chamada no teste da linha 31, está fora da allowlist: esse teste falha com 404 quando não é pulado. NÃO VERIFICADO: se o secret está definido no repositório.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2313 · Catálogo API.md regenerado em CI (geocode-proxy, health, webvitals-regression-alert)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** DIVERGENTE: faltam geocode-proxy, health, webvitals-regression-alert; fn_test_* com anon; audit_trigger_func superado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:426`
- **O que falta:** Criar um job de CI que rode node scripts/gen-api-catalog.mjs e falhe com git diff --exit-code docs/API.md. Regenerar docs/API.md agora para incluir geocode-proxy, health e webvitals-regression-alert.
- **Evidência:** scripts/gen-api-catalog.mjs:1-11 existe e docs/API.md:3-4 diz que é gerado por ele. O único registro de uso é manual: scripts/automation.config.json:410-411 e docs/AUTOMACAO_LOCAL.md:84 ('Sem chamador literal; manter manual'). Ausente: grep -rlnE 'gen-api-catalog\|API\.md' .github/workflows → 0 resultados. Ausente: grep -n gen-api-catalog package.json → 0 resultados. Há drift: as pastas supabase/functions/geocode-proxy, health e webvitals-regression-alert existem. Mesmo assim, grep -cE 'geocode-proxy\|webvitals-regression-alert' docs/API.md → 0, e 'health' só aparece como parte de outros nomes (docs/API.md:35,45,62,83). O gerador existe, mas falta o fio com a CI, o que é PARCIAL e não NAO_IMPLEMENTADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

## Não verificável (15)

### F2188 · ALERT_FROM_EMAIL como remetente; default onboarding@resend.dev só entrega à conta Resend

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sem ALERT_FROM_EMAIL o código usa 'Alertas <onboarding@resend.dev>', que falha 403 para terceiros; obrigatório em produção.
- **Fontes:** `docs/runbooks/alertas-operacionais.md:13-17`
- **O que falta:** Checar `supabase secrets list` ou painel Supabase para confirmar ALERT_FROM_EMAIL definido.
- **Evidência:** Código confirmado: supabase/functions/_shared/alert-escalation.ts:33 `Deno.env.get("ALERT_FROM_EMAIL") ?? "Alertas <onboarding@resend.dev>"`, comentário :11; docs/runbooks/alertas-operacionais.md:13-17 declara obrigatório. O secret em produção não aparece no snapshot (vault.md sem ALERT_FROM_EMAIL) e secrets de Edge Functions não estão acessíveis.| cético: Secrets de Edge Functions (ALERT_FROM_EMAIL) não aparecem no snapshot vault.md e não há acesso ao painel Supabase Secrets para confirmar se está configurado em produção; o código com default 'onboarding@resend.dev' está confirmado, mas isso não prova se o secret foi setado.

### F2199 · Credenciais Bitrix24 configuradas para o job bitrix24-sync-hourly (6× 500) — B18

- **Tipo:** Doc/config
- **O que os docs afirmam:** Job bitrix24-sync-hourly falha com "Bitrix24 credentials not configured".
- **Fontes:** `docs/prod-readiness.md:1026`
- **O que falta:** Consultar bitrix24_sync_logs e secrets BITRIX24_* no painel.
- **Evidência:** Cron existe: supabase/cron.md:37 job 48 `bitrix24-sync-hourly` `17 * * * *` → trigger_internal_edge_job('bitrix24-sync'); cron-runs.md:274-276 'succeeded 1 row' (só prova disparo do pg_cron, não o retorno da edge). bitrix24-sync na allowlist deploy.yml:144; credenciais são env BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET (supabase/functions/bitrix24-sync/index.ts:16-18) e o erro em :934. bitrix24_sync_logs ~720 linhas (stats.md:51) mas o snapshot não traz status das linhas; secrets de Edge Functions inacessíveis.| cético: Cron confirmado: cron.md:37 job 48 bitrix24-sync-hourly `17 * * * *` → trigger_internal_edge_job('bitrix24-sync'); credenciais/secrets BITRIX24_* e o retorno real do último job não são verificáveis sem consulta ao banco/painel de secrets, que não tenho.

### F2208 · Secret de edge BITRIX24_CLIENT_ID

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `BITRIX24_CLIENT_ID` — Client ID do Bitrix24 — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Listagem de Edge Function Secrets do projeto usyxfpqlsspldubptrdl (Management API/painel), indisponível nesta sessão.
- **Evidência:** `BITRIX24_CLIENT_ID` é lido em supabase/functions/bitrix24-oauth/index.ts:23 e supabase/functions/bitrix24-sync/index.ts:17; ambas as functions estão na allowlist ACTIVE de produção (.github/workflows/deploy.yml:144).| cético: Leitura confirmada em bitrix24-oauth/index.ts:22-24 e bitrix24-sync/index.ts:16-18 (ambas na allowlist). vault.md = '_nenhum_' e edge-functions.md/project-config.md do snapshot dizem 'Management API desabilitada' — o snapshot não lista Edge Function secrets. Indício indireto: portfolio_settings tem 0 linhas vivas (stats.md:154), ou seja, nenhum token OAuth persistido, mas isso não distingue secret ausente de OAuth nunca concluído.

### F2209 · Secret de edge BITRIX24_CLIENT_SECRET

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `BITRIX24_CLIENT_SECRET` — Client Secret do Bitrix24 — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Listagem de Edge Function Secrets do projeto oficial, sem acesso nesta sessão.
- **Evidência:** `BITRIX24_CLIENT_SECRET` é lido em supabase/functions/bitrix24-oauth/index.ts:24 e supabase/functions/bitrix24-sync/index.ts:18; ambas na allowlist ACTIVE (.github/workflows/deploy.yml:144).| cético: bitrix24-oauth/index.ts:24 e bitrix24-sync/index.ts:18 leem o secret; snapshot sem listagem de secrets (vault.md '_nenhum_'; edge-functions.md 'Management API desabilitada').

### F2210 · Secret de edge BITRIX24_DOMAIN

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `BITRIX24_DOMAIN` — Domínio do Bitrix24 — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Listagem de secrets ou leitura de bitrix24_sync_logs.status/error_message no banco oficial, sem acesso nesta sessão.
- **Evidência:** `BITRIX24_DOMAIN` é lido em supabase/functions/bitrix24-oauth/index.ts:22 e supabase/functions/bitrix24-sync/index.ts:16; ambas na allowlist ACTIVE (.github/workflows/deploy.yml:144). cron.md (snapshot real) linha 37 mostra o job `bitrix24-sync-hourly` disparando via pg_cron e cron-runs.md mostra 3 execuções "succeeded" em 2026-11-20 (00h/01h/02h17), mas essas execuções são apenas o disparo assíncrono (`trigger_internal_edge_job`), não prova de que a chamada HTTP real ao Bitrix24 teve sucesso.| cético: bitrix24-oauth/index.ts:22 e bitrix24-sync/index.ts:16 leem o secret; cron bitrix24-sync-hourly (cron.md:37) só registra o disparo (cron-runs.md:270-276, 0.01-0.07s). bitrix24_sync_logs ~720 linhas (stats.md:51), mas o catch em bitrix24-sync/index.ts:1113-1128 grava log de erro também quando faltam credenciais (linha 934), então o volume de logs não prova o secret.

### F2211 · Secret SLACK_WEBHOOK_URL configurado (72× 503 "SLACK_WEBHOOK_URL not configured") — B18

- **Tipo:** Doc/config
- **O que os docs afirmam:** Edges de alerta Slack retornam 503 por falta do segredo.
- **Fontes:** `docs/prod-readiness.md:1026`
- **O que falta:** Consulta a net._http_response/logs e à lista de secrets do projeto oficial; nenhuma ferramenta da sessão alcança esse projeto.
- **Evidência:** Código confirma o mecanismo descrito: supabase/functions/wal-health-alert/index.ts:110-116 e supabase/functions/webvitals-regression-alert/index.ts:227-233 retornam 503 com a mensagem literal "SLACK_WEBHOOK_URL not configured" quando o secret ausente — exatamente o padrão citado em docs/prod-readiness.md:1026. errors.md do snapshot de banco está vazio ("nenhum") e não há tabela net._http_response disponível nos snapshots coletados nem MCP apontando para o projeto oficial usyxfpqlsspldubptrdl.| cético: Mensagem 503 confirmada em wal-health-alert/index.ts:110-116 (na allowlist) e webvitals-regression-alert/index.ts:227-233 (FORA da allowlist ACTIVE, deploy.yml:144). net._http_response não consta no snapshot; errors.md vazio.

### F2214 · Segredo BITRIX24_CLIENT_ID/SECRET/DOMAIN lido por 2 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** OAuth Bitrix24. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-139`
- **O que falta:** Listagem de secrets e logs de execução (bitrix24_sync_logs.error_message) do projeto oficial.
- **Evidência:** Confirmado: exatamente 2 edge functions leem BITRIX24_CLIENT_ID/SECRET/DOMAIN — bitrix24-oauth/index.ts:22-24 e bitrix24-sync/index.ts:16-18 (grep -rln sobre supabase/functions/*/index.ts), batendo com a contagem do doc.| cético: Exatamente 2 leitores (bitrix24-oauth/index.ts:22-24, bitrix24-sync/index.ts:16-18), ambos deployados. 'Executa sem erro' não comprovável: portfolio_settings tem 0 linhas (stats.md:154), e bitrix24-sync lança 'No valid access token available' sem token (index.ts:200), o que sugere falha de execução, mas sem acesso aos logs/secrets não é possível atribuir a causa ao secret.

### F2215 · Segredo EXTERNAL_SUPABASE_URL/ANON_KEY lido por 2 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ponte para banco externo. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-143`
- **O que falta:** Listagem de secrets do projeto oficial; na prática só external-db-bridge usa o secret em produção.
- **Evidência:** Confirmado: exatamente 2 edge functions leem EXTERNAL_SUPABASE_URL/EXTERNAL_SUPABASE_ANON_KEY — supabase/functions/external-db-bridge/index.ts e supabase/functions/test-integration-connection/index.ts. `external-db-bridge` está na allowlist ACTIVE (.github/workflows/deploy.yml:144); `test-integration-connection` NÃO está (não roda em produção).| cético: grep -rln 'EXTERNAL_SUPABASE_URL\|EXTERNAL_SUPABASE_ANON_KEY' supabase/functions → external-db-bridge (na allowlist) e test-integration-connection (FORA da allowlist, deploy.yml:144).

### F2216 · Segredo QUOTE_SYNC_WEBHOOK_SECRET, PROMOGIFTS_WEBHOOK_SECRET, QUOTE_SYNC_API_KEY lido por 3 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** HMAC/API key de webhook. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-140`
- **O que falta:** Listagem de secrets do projeto oficial; contagem do doc (3) defasada; QUOTE_SYNC_API_KEY só é lido por function não deployada.
- **Evidência:** Encontrados apenas 2 arquivos (não 3) lendo esses segredos: supabase/functions/receive-quote-sync/index.ts (QUOTE_SYNC_WEBHOOK_SECRET:131 e PROMOGIFTS_WEBHOOK_SECRET:275) e supabase/functions/receive-quote-webhook/index.ts (QUOTE_SYNC_API_KEY:9). Ambas estão na allowlist, exceto receive-quote-webhook que NÃO está na ACTIVE (.github/workflows/deploy.yml:144 não contém "receive-quote-webhook").| cético: grep -rln 'QUOTE_SYNC_WEBHOOK_SECRET\|PROMOGIFTS_WEBHOOK_SECRET\|QUOTE_SYNC_API_KEY' supabase/functions → 2 arquivos (receive-quote-sync na allowlist; receive-quote-webhook FORA), não 3.

### F2217 · Segredo SLACK_WEBHOOK_URL / SLACK_DIGEST_WEBHOOK_URL lido por 3 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Alertas. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-137`
- **O que falta:** Listagem de secrets do projeto oficial; contagem do doc (3) defasada.
- **Evidência:** Encontradas 5 edge functions (não 3) lendo SLACK_WEBHOOK_URL/SLACK_DIGEST_WEBHOOK_URL: deal-risk-digest, edge-retry-threshold-alert, notify-quote-conversion, wal-health-alert, webvitals-regression-alert (grep -rln em supabase/functions/*/index.ts).| cético: grep -rln 'SLACK_WEBHOOK_URL\|SLACK_DIGEST_WEBHOOK_URL' supabase/functions → 5 functions (wal-health-alert, deal-risk-digest, notify-quote-conversion, edge-retry-threshold-alert na allowlist; webvitals-regression-alert FORA) + _shared/alert-escalation.ts.

### F2218 · Segredo V4_CALLBACK_API_KEY, V4_CALLBACK_URL lido por 1 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Callback V4. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-141`
- **O que falta:** Listagem de secrets e logs (evento v4_callback_disabled) do projeto oficial.
- **Evidência:** Confirmado: exatamente 1 edge function lê V4_CALLBACK_API_KEY e V4_CALLBACK_URL — supabase/functions/notify-v4-quote-status/index.ts:8-9, na allowlist ACTIVE (.github/workflows/deploy.yml:144), batendo com a contagem do doc.| cético: 1 leitor: notify-v4-quote-status/index.ts:8-9 (deployada, cron.md:26). Sem acesso a secrets/logs; v4_callback_dead_letters tem 2 linhas (stats.md:101), o que não comprova sucesso nem falha do callback.

### F2234 · Credenciais Evolution/N8N/VAPID configuradas

- **Tipo:** Integração externa
- **O que os docs afirmam:** LEDGER bloqueado no dono.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:26`
- **O que falta:** Dono configurar EVOLUTION_*, N8N e VAPID nos secrets (regra 5.8) e publicar as functions de push; confirmar a presença no painel Supabase → Edge Functions → Secrets (acesso que esta verificação não tem).
- **Evidência:** Código lê as envs: Deno.env.get('EVOLUTION_API_KEY'\|'EVOLUTION_API_URL'\|'EVOLUTION_INSTANCE'), 'VAPID_PUBLIC_KEY'/'VAPID_PRIVATE_KEY'/'VAPID_SUBJECT' (grep em supabase/functions) e 'N8N_API_KEY' (supabase/functions/test-integration-connection/index.ts:34). Snapshot supabase/vault.md: '_nenhum_'. Doc LEDGER_EXECUCAO_2026-10-14.md:26 lista como bloqueado no dono.| cético: Secrets de Edge Function não são legíveis (contexto/supabase/vault.md → '_nenhum_'), mas há evidência concreta de não configuração: tabelas de credenciais/conexões vazias no banco real — integration_connections ~0 linhas (contexto/supabase/stats.md:284, onde N8nTab grava) e channel_credentials ~0 linhas (stats.md:353). push-subscribe e send-push-notification fora da allowlist (deploy.yml:144, grep -cx → 0), então VAPID nem teria consumidor em produção. Ledger docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_E…

### F2244 · Gateway MCP de SQL supabase-promo-champions-v2-mcp.adm01.workers.dev com health endpoint

- **Tipo:** Integração externa
- **O que os docs afirmam:** Gateway Cloudflare Worker para db_query; rótulo "LOVABLE CLOUD" mas aponta para o banco oficial.
- **Fontes:** `docs/agentes/banco-e-mcp.md:12,15-17`
- **O que falta:** Falta acesso de rede ao host do gateway (ou ao painel Cloudflare, ou ao conector MCP) para confirmar que /health retorna o project usyxfpqlsspldubptrdl na data atual.
- **Evidência:** O gateway é um Cloudflare Worker externo, sem código no repo. Só há documentação (docs/agentes/banco-e-mcp.md:12) e uma prova antiga, de 2026-09-13 (docs/estado/IDENTIDADE_BANCO_2026-09-13.md:17-20). A 'confirmação indireta' do veredito inicial não procede: o snapshot conecta por SUPABASE_DB_URL (scripts/supabase_snapshot/snapshot.py:22,81), e manifest.json só registra o gerador snapshot.py. A sonda desta sessão, curl https://supabase-promo-champions-v2-mcp.adm01.workers.dev/health, retornou 'CONNECT tunnel failed, response 403' porque o proxy bloqueia o host. Nenhum conector MCP desse gateway está disponível nesta sessão.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F6321 · Secrets BITRIX24_* ausentes — integração com Bitrix24 responde 503

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sem os secrets BITRIX24_* configurados, as edge functions que sincronizam com o Bitrix24 respondem 503 em vez de executar a integração real.
- **Fontes:** `PENDENCIAS.md:28`
- **O que falta:** confirmar secrets Bitrix24 e sincronização real.
- **Evidência:** BITRIX24_* usado em bitrix24-oauth/index.ts e bitrix24-sync/index.ts. Sem acesso a secrets nem ao painel Bitrix24.| cético: Mesma limitação de acesso de F6317.

### F6322 · Secrets SLACK_* ausentes — notificações/alertas Slack respondem 503

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sem os secrets SLACK_* configurados, as edge functions/workflows que notificam via Slack (ex.: alertas de cron) respondem 503 ou não enviam a notificação real.
- **Fontes:** `PENDENCIAS.md:28`
- **O que falta:** confirmar secrets Slack e notificação real.
- **Evidência:** SLACK_* referenciado em _shared/alert-escalation.ts e várias functions de alerta, e em alguns workflows de CI. Sem acesso a secrets nem ao canal Slack real.| cético: Mesma limitação de acesso de F6317.
