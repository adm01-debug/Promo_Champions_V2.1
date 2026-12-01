# Pipeline, leads, scoring e roteamento

[Voltar ao índice](README.md)

122 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (26)

### F2358 · Transferência de leads em massa na UI

- **Tipo:** Ação/botão
- **O que os docs afirmam:** RPC existe com 0 usos na UI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:170`
- **O que falta:** criar ação de UI (seleção múltipla no pipeline) que invoque supabase.rpc('bulk_update_deal_stages', ...).
- **Evidência:** ausente: grep -n -i "transfer" contexto/supabase/functions.md → 0 resultados (nenhuma RPC de transferência em massa no banco real; as únicas RPCs de reatribuição são unitárias: route_unassigned_client_portfolio p_client_id uuid functions.md:328 e reassign_inactive_client_portfolio p_portfolio_id uuid functions.md:306); grep -rn -i "transferir\|bulk_transfer\|transfer_leads\|bulk_reassign" src/ supabase/migrations → 0 resultados; grep -rn -i "massa\|bulk\|transfer" src/components/lead-routing src/pages/LeadRoutingPage.tsx src/components/portfolio → 0. A afirmação do doc "RPC existe" não se confirma no snapshot.| cético: RPC public.bulk_update_deal_stages(p_deal_ids uuid[], p_new_stage text) existe no banco real (functions.md:104, assinatura confirmada). grep 'bulk_update_deal_stages' em src/ → só em src/integrations/supabase/types.ts:23855 (tipagem gerada); nenhuma chamada real (.rpc(...…

### F2364 · Lead magnets com tracking (ebooks, webinars)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta lead magnets com tracking.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:91`
- **O que falta:** criar do zero: tabela/landing page gated, formulário, upload de asset e registro de download/tracking.
- **Evidência:** ausente: ls contexto/supabase/tables/public| grep -i "landing\|magnet\|web_form" → 0 resultados (sem tabela landing_pages/lead_magnets no banco real); grep -rn -i "lead_magnet\|leadMagnet\|landing_pages\|ebook" src/ supabase/functions (excluindo types.ts) → 0 resultados; único 'webinar' é placeholder de texto em src/pages/FollowUpInteligente.tsx:450. \| cético: grep -i 'landingpage\|landing-page\|LeadMagnet' em src/ → 0 resultados; ls supabase/functions \| grep -i landing → 0 resultados (só inbound-email-webhook e whatsapp-inbound-webhook, não relacionados a landing page/lead magnet).

### F3742 · Agendamento (cron) lead-scoring (3 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** lead-scoring é edge batch sem cron e sem auth de cron; não tem invoke nenhum (nunca roda).| NÃO INICIADO: lead-scoring sem cron; lê deal_stage_history (index.ts:71). \| NÃO INICIADO: nenhuma migration agenda lead-scoring (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:167`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:104`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`
- **O que falta:** Colocar lead-scoring na allowlist de deploy, criar cron.schedule com auth de cron e incluir o nome no allowlist de trigger_internal_edge_job.
- **Evidência:** nenhum job em pg_cron para "lead-scoring" (cron.md, 45 jobs)| cético: Não existe agendamento: grep lead-scoring no cron.md → 0 jobs. A edge supabase/functions/lead-scoring/index.ts existe, mas está FORA da allowlist (.github/workflows/deploy.yml:144), então não roda em produção. Correção à pré-checagem: a função não é órfã. Ela é chamada por src/hooks/useLeadScoring.ts:111 e :268, mas falha (404) e o hook cai no cálculo local.

### F2368 · Regra para carteira inactive após reatribuição

- **Tipo:** Doc/config
- **O que os docs afirmam:** ONDA_0 bloq. 3 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:396`
- **O que falta:** Decisão de negócio + implementação na RPC (ex.: status → 'reassigned'/'active' ou coluna reassigned_count/cooldown) e ajuste do filtro em auto-reassign-inactive
- **Evidência:** RPC reassign_inactive_client_portfolio no banco real (functions/public/reassign_inactive_client_portfolio__44c2342520a40fa4.sql:32 exige status='inactive'; :64-68 UPDATE só salesperson_id, assigned_at, updated_at — status permanece 'inactive' após reatribuição; :70 grava lead_routing_log); supabase/functions/auto-reassign-inactive/index.ts:148-160 seleciona status='inactive' e updated_at < cutoff, logo a carteira reatribuída volta a ser elegível após o cutoff; nenhuma regra de pós-reatribuição (mudar status, cooldown explícito, limite de reatribuições) codificada — grep -n "status: 'active'\|status:"active\"\|update(" supabase/functions/auto-reassign-inactive/index.ts → 0. Cron auto-reassign-inactive-daily existe (cron.md:49). \| cético: src/hooks/usePortfolioSettings.ts:24,54,62,73 lê/grava portfolio_settings (auto_reassign_inactive, rotation_strategy, inactivity_threshold_days, min_da…

### F2369 · Regra Top Performer Premium com filter_min_value

- **Tipo:** Doc/config
- **O que os docs afirmam:** ROTEAMENTO NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:408`
- **O que falta:** migration/UPDATE que configure filter_min_value na regra 'Top Performer Premium' (ou confirmar, via consulta direta ao banco de produção, que o valor já foi setado manualmente fora de migration).
- **Evidência:** Coluna existe: lead_routing_rules.filter_min_value numeric (tables/public/lead_routing_rules.md:25; RLS sim, 2 policies :59-76), mas a tabela tem 0 linhas em produção (stats.md:288) — a regra seed 'Top Performer Premium' (supabase/migrations/20260416181656_6c621378-b2d7-42d5-a6d9-0fff5c1e78bd.sql:60, sem filter_min_value) não está no banco real. UI só lê e liga/desliga regras: src/hooks/useLeadRoutingEngine.ts:33 (select) e :57-66 (update is_active); src/components/lead-routing/RoutingRulesPanel.tsx:55-56 e src/pages/LeadRoutingPage.tsx:149-151 apenas exibem filter_min_value; grep -n "insert\|Nova regra" useLeadRoutingEngine.ts RoutingRulesPanel.tsx LeadRoutingPage.tsx → 0 (sem formulário de criação/edição).| cético: Coluna lead_routing_rules.filter_min_value existe (snapshot tables/public/lead_routing_rules.md, coluna #7, numeric nullable) e é respeitada pelas RPCs reais (supabase/migr…

### F3754 · Mapeamento filter_state/filter_role

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** ROTEAMENTO NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:409`
- **O que falta:** Implementar o mapeamento de filter_state e filter_role (UF do cliente, cargo do contato) na RPC de roteamento.
- **Evidência:** função "filter_state" ausente do banco real (functions.md)| cético: Correção à pré-checagem: filter_state e filter_role não são funções, são colunas de lead_routing_rules (tables/public/lead_routing_rules.md:24,27). O mapeamento delas para colunas de sales/clients não existe em lugar nenhum: auto_assign_lead__0b6752e84136f64e.sql:56-57 só filtra min_value e source. Fora de types.ts, o código só lê esses campos para exibição (LeadRoutingPage.tsx:154, RoutingRulesPanel.tsx:58).

### F3761 · Hook useDeals.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useDeals.ts` — gestão de deals.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:263`
- **O que falta:** Nada a construir: corrigir docs/DOCUMENTACAO_SISTEMA.md, que cita um hook inexistente.
- **Evidência:** hook useDeals ausente (hooks.json e arquivos src/)| cético: ausente: find src -name 'useDeals*' → 0 resultados. O arquivo src/hooks/useDeals.ts foi apagado no commit 06484329b ('Add quote detail export'), cuja mensagem não registra remoção deliberada. Só a documentação ainda o lista (docs/DOCUMENTACAO_SISTEMA.md:263,1111). A gestão de deals hoje está em src/hooks/usePipeline.ts.

### F2375 · Base de empresas / captura no LinkedIn

- **Tipo:** Integração externa
- **O que os docs afirmam:** linkedin só como tipo de atividade; nenhum fornecedor externo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:57`
- **O que falta:** Integrar um fornecedor real de base de empresas/LinkedIn.
- **Evidência:** linkedin só aparece como valor de tipo de atividade/canal (TemplateManager.tsx:124); nenhuma API/OAuth/scraper externo.| cético: ausente: grep -rniE 'linkedin\.com\|api\.linkedin\|oauth.*linkedin\|proxycurl\|apollo\|lusha\|snov\|clearbit\|sales.?navigator' em src e supabase/functions → 0 integrações (único hit: rótulo 'Mensagem InMail' em ActivityLogForm.tsx:174). LinkedIn aparece só como canal ou tarefa manual (sequence-runner/index.ts:74-75).

### F2377 · Email finder/verifier integrado

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta localizador/verificador de e-mail.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:129`
- **O que falta:** Criar uma edge function de verificação de e-mail com provedor externo e gravar o status no contato.
- **Evidência:** ausente: não existe supabase/functions/verify-email nem qualquer finder/verifier de e-mail; functions de e-mail existentes são só envio/composição.| cético: ausente: ls supabase/functions \| grep -iE 'verif\|valid\|lookup' → 0; snapshot functions.md tem só verify_* de MFA/reauth, nenhum verificador de e-mail; grep 'hunter\|zerobounce\|neverbounce' → 0.

### F2378 · Extensão/integração LinkedIn para captura

- **Tipo:** Integração externa
- **O que os docs afirmam:** Gap: linkedin existe só como canal/atividade em TemplateManager.tsx e tipos de atividade.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:35`
- **O que falta:** Construir uma extensão ou integração de captura do LinkedIn.
- **Evidência:** TemplateManager.tsx:124 — linkedin é só <SelectItem value="linkedin"> num seletor de canal.| cético: LinkedIn só como canal: TemplateManager.tsx:124 (SelectItem) e sequence-runner/index.ts:74-75,743 (tarefa manual). ausente: nenhuma extensão de navegador ou endpoint de captura (grep 'api.linkedin\|oauth.*linkedin' → 0).

### F2380 · LinkedIn Sales Navigator (enriquecimento + InMail)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta integração com LinkedIn Sales Navigator.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:54`
- **O que falta:** Integração oficial com o LinkedIn Sales Navigator (enriquecimento e InMail).
- **Evidência:** ausente: nenhuma referência a Sales Navigator/InMail/OAuth LinkedIn em src/ ou supabase/functions/.| cético: ausente: grep -rniE 'sales.?navigator\|api\.linkedin\|oauth.*linkedin' em src e supabase/functions → 0; o único 'InMail' é um rótulo de tipo de atividade manual (ActivityLogForm.tsx:174).

### F2381 · People intelligence (job changes)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta monitoramento de mudanças de cargo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:127`
- **O que falta:** Fornecedor de people intelligence, tabela de eventos de cargo e alertas por contato.
- **Evidência:** ausente: grep 'contact_changes\|job_change\|people.intelligence' → nenhum artefato correspondente.| cético: ausente: grep -rniE 'job.?change\|mudan[cç]a de cargo\|career_change\|title_change' em src e supabase/functions → 0; tables.md não tem tabela contact_changes nem tabela de carreira (as contact_* existentes são só contact_engagement_score e contact_send_time_profile).

### F2382 · Phone validation automática

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta validação automática de telefone.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:130`
- **O que falta:** Criar uma edge function com Twilio Lookup (ou similar) chamada ao salvar o contato.
- **Evidência:** ausente: não existe supabase/functions/twilio-lookup; as functions Twilio existentes são de voz (call-status, call-twiml, click-to-call), não de validação de número.| cético: ausente: ls supabase/functions \| grep -iE 'lookup\|phone\|valid' → 0. As funções SQL de telefone no banco (canonical_phone_key, has_phone_consent, is_recipient_opted_out em functions.md) normalizam ou checam consentimento, não validam o número via API.

### F2384 · Atribuição multi-touch e lead magnets

- **Tipo:** Outro
- **O que os docs afirmam:** attribution/first_touch/u_shape ausentes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:61`
- **O que falta:** Modelo de atribuição multi-touch (tabela de touchpoints, cálculo e tela).
- **Evidência:** Únicos hits de 'attribution' são falsos positivos: ClientsMap.tsx:417 (copyright de mapa) e WorkflowsPage.tsx:338 (hideAttribution do React Flow).| cético: ausente: grep -rniE 'attribution\|first.?touch\|multi.?touch\|u.?shape\|lead.?magnet' em src e supabase/functions → só falsos positivos (ClientsMap.tsx:417, WorkflowsPage.tsx:338, dialer-queue-builder lastTouch:96). Banco: nenhuma tabela, view ou função de atribuição (grep 'attribution\|touch' em tables.md, views.md, functions.md → só touch_winloss_alert_settings, que é um trigger).

### F2386 · Coletor de visitantes do site (website_visitor_logs)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** website_visitor_logs só em types.ts; não há script de coleta.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:59`
- **O que falta:** Script de tracking com consentimento de cookies mais um endpoint público (edge na allowlist) gravando em website_visitor_logs.
- **Evidência:** website_visitor_logs só em types.ts/migrations; ausente: nenhum script de coleta ou endpoint público em src/ ou supabase/functions/.| cético: A tabela website_visitor_logs existe no banco com RLS (tables.md:390), mas tem 0 linhas (stats.md:335). ausente: grep -rln 'website_visitor\|visitor_log' em src, supabase/functions e public → só src/integrations/supabase/types.ts. Nenhum script ou endpoint de coleta.

### F2388 · G7 Coletor de visitantes do site

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** website_visitor_logs vazia; precisa script + endpoint público com consentimento.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:168`
- **O que falta:** Idem F2386: script e endpoint público com consentimento.
- **Evidência:** Mesma evidência de F2386 — tabela só no schema, sem coletor.| cético: Mesma evidência de F2386: tabela website_visitor_logs com 0 linhas (stats.md:335); grep 'website_visitor' fora de types.ts → 0 resultados.

### F2398 · Forms builder com lead routing automático

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta construtor de formulários com roteamento.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:87`
- **O que falta:** confirmado ausente; nada a refutar.
- **Evidência:** ausente: ls tables/public| grep -iE '^form\|landing\|submission\|captcha\|web_form\|lead_form' → só lead_routing_log.md e lead_routing_rules.md; grep -rli 'form_submissions\|landing_pages\|public_form\|web_forms\|captcha\|turnstile' src/ supabase/functions/ → 0 resultados; AppRoutes.tsx só tem rotas públicas de auth (l.217) e report-embed (l.221). lead_routing_rules existe (tables/public/lead_routing_rules.md:7-9, RLS 2 policies) e é usada por src/hooks/useLeadRoutingEngine.ts, mas sem formulário. \| cético: src/routes/AppRoutes.tsx:217-221 mostra as únicas rotas públicas (/auth, /reset-password, /embed/report/:token) — sem rota de formulário; grep -rli 'form_submissions\|landing_pages\|public_form\|web_forms\|captcha' src/ supabase/functions/ → 0 resultados.

### F2399 · Formulários públicos de captura

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Gap.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:80`
- **O que falta:** confirmado ausente.
- **Evidência:** ausente: grep -rli 'form_submissions\|lead_capture\|public_form\|web_forms' src/ supabase/ → 0 resultados; nenhuma tabela forms/form_submissions em tables.md; AppRoutes.tsx:217-221 únicas rotas sem auth são login/recovery e /report-embed.| cético: mesma busca de F2398 (AppRoutes.tsx:217-221, grep 0 resultados).

### F2400 · G4 Rotas públicas de forms/landing com RLS anon e anti-spam

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Superfície pública nova em app 100% autenticado; exige revisão de segurança.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:165`
- **O que falta:** confirmado ausente.
- **Evidência:** ausente: nenhuma tabela forms/form_submissions (tables.md); grep -i captcha/turnstile/hcaptcha em src/ supabase/functions/ → 0; policies.md com INSERT para anon: só error_logs (l.366) e sms_verification_codes deny (l.841) — nenhuma de submissões; AppRoutes.tsx sem rota /f/ ou /lp/.| cético: mesma busca; nenhuma tabela forms/form_submissions, nenhuma policy anon de INSERT para submissões, nenhuma rota pública além de auth/embed.

### F2401 · Landing pages builder

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta construtor de landing pages para captura.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:86`
- **O que falta:** confirmado ausente.
- **Evidência:** ausente: ls tables/public| grep -i landing → 0; grep -rli 'landing_pages\|landing' src/ supabase/functions/ → 0 resultados; grep -i landing src/routes/AppRoutes.tsx → 0. \| cético: ls tables/public \| grep -i landing → 0; grep -rli landing src/ supabase/functions/ → 0.

### F2403 · UI useStagnantTasks: inbox dedicada "Deals Esquecidos" com bulk actions

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta inbox dedicada "Deals Esquecidos" com bulk actions para useStagnantTasks (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:65`
- **O que falta:** confirmado: sem inbox dedicada; mantém NAO_IMPLEMENTADO.
- **Evidência:** useStagnantTasks continua com 1 único importador: grep -rn useStagnantTasks src/ → apenas src/pages/Tarefas.tsx:5 (botão 'Gerar Tarefas de Follow-up', l.51-60); ausente: grep -rni 'deals esquecidos\|forgotten deals' src/ → 0 resultados; nenhuma rota/inbox dedicada em AppRoutes.tsx.| cético: grep -rn 'useStagnantTasks\|useCreateStagnantTasks' src/ (excl. teste) → único uso em src/pages/Tarefas.tsx:5,14; grep -rni 'deals esquecidos\|forgotten deals' src/ → 0 resultados.

### F2404 · W3.1 Construtor de formulário público + landing page com roteamento

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Submissão cria lead reaproveitando lead_routing_rules (G4); revisão de segurança anon.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:202`
- **O que falta:** confirmado ausente.
- **Evidência:** ausente: nenhuma tabela forms/landing_pages em tables.md (ls tables/public| grep -iE '^form\|landing' → 0); grep -rli 'form_submissions\|landing_pages\|public_form\|web_forms' src/ supabase/functions/ → 0 resultados; AppRoutes.tsx:217-221 sem rota pública de form/landing. Só a peça de roteamento existe: lead_routing_rules (tables/public/lead_routing_rules.md:7-9, RLS) + src/hooks/useLeadRoutingEngine.ts e RPC auto_assign_lead (functions.md:92), sem formulário que a acione. Doc RAMPER_2026-07.md:202 declara planejado. \| cético: mesmas buscas de F2398-F2401 confirmam ausência de forms/landing_pages; lead_routing_rules existe mas sem formulário que a acione.

### F3766 · Base de empresas/contatos para gerar listas

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Gap: nenhuma tabela de company database.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:34`
- **O que falta:** Uma base de empresas e contatos pesquisável (tabela com RLS, hook e tela) para montar listas.
- **Evidência:** tabela/view "company_database" ausente do banco real (tables.md, views.md)| cético: ausente: grep company_database em tables.md e views.md → 0 resultados. A tabela mais próxima, public.enriched_company_intelligence (cache firmográfico), tem 0 linhas (stats.md:365). Fora de types.ts, só é referenciada em supabase/functions/enrich-lead/contract_test.ts e não tem UI de busca nem de montagem de listas. Não há rota de prospecção ou lista em AppRoutes.tsx.

### F5556 · FK documentada territory_history.territory_id → sales_territories.id não existe no banco real

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário declara constraint FK de `territory_history.territory_id` para `sales_territories.id`. A coluna existe no banco, mas nenhuma constraint FOREIGN KEY correspondente consta em relationships.md do snapshot real.
- **Fontes:** `docs/DATA_DICTIONARY.md:6244`
- **O que falta:** Corrigir o dicionário para territories(id) ou, se o alvo correto for sales_territories, migrar a FK.
- **Evidência:** A FK documentada (→ sales_territories.id) não existe. A única FK em territory_id é territory_history_territory_id_fkey REFERENCES territories(id) (tables/public/territory_history.md:35; relationships.md:382), e public.territories é outra tabela (tables.md:361). Saber que sales_territories.id existe não prova a constraint.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5580 · UNIQUE em lead_assignments.sale_id

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** ROTEAMENTO NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:412`
- **O que falta:** Falta deduplicar lead_assignments por sale_id e criar UNIQUE (ou CREATE UNIQUE INDEX) em sale_id, com o arquivo de migration em supabase/migrations/.
- **Evidência:** No banco real, as constraints de lead_assignments são só PK(id) e as FKs rule_id, sale_id e salesperson_id (supabase/tables/public/lead_assignments.md:32-35). O índice idx_lead_assignments_sale é btree com único=não (:44), e o único índice único é lead_assignments_pkey (:46). O próprio docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:412 registra NI ('nenhum UNIQUE em migrations').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2412 · Teste de automações em massa (50+ leads simultâneos)

- **Tipo:** Teste
- **O que os docs afirmam:** Gatilhos em massa com 50+ leads simultâneos operando sem gargalos.
- **Fontes:** `docs/reports/STRESS_TEST_REPORT.md:10-10`
- **O que falta:** confirmado: nenhum teste de carga/concorrência cria ou dispara automação sobre 50+ leads; o único artefato '50' é sobre quotes/sales, domínio distinto.
- **Evidência:** docs/reports/STRESS_TEST_REPORT.md:10 afirma '50+ leads simultâneos' mas não há artefato: grep -rli 'stress\|load test\|k6\|artillery' tests/ supabase/tests/ scripts/ → scripts/load/k6-smoke.js (só GET auth/v1/health e OPTIONS preflight em edge functions, l.52-70; vus default 5), supabase/tests/quote-to-sale-stress.sql (orçamentos→venda, não leads) e tests/migrations/authz_hardening_contract_test.ts (regex); grep -rni '50.*leads\|leads.*50' tests/ supabase/tests/ scripts/ → 0 resultados.| cético: scripts/load/k6-smoke.js:1-70 só testa /auth/v1/health e OPTIONS preflight de 4 edge functions genéricas (log-web-vitals, send-multichannel-message, send-transactional-email, detect-client-churn-alerts), vus default 5, nada sobre criar leads; supabase/tests/quote-to-sale-stress.sql:2,76,88 testa 100 conversões quote→sale (50 won + 50 approved), não leads; grep -rni '50.*leads\|leads.*50' tests/…

## Parcial (96)

### F2347 · Botão "Rotear leads pendentes" do Pipeline Pulse invoca smart-lead-router inexistente

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: useQuickAction.ts:21 (fn smart-lead-router), botão QuickActionsPanel.tsx:23-26; sempre falha; não há function de roteamento de leads.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:312-312`
- **O que falta:** Ligar o botão a roteamento real (ex.: RPC route_unassigned_client_portfolio em lote para client_portfolio sem vendedor, ou useLeadRoutingEngine) ou renomear rótulo/descrição para 'Reconstruir fila de discagem' em QuickActionsPanel.tsx:22-26
- **Evidência:** src/hooks/pipeline-pulse/useQuickAction.ts:20-23 agora aponta 'route-pending-leads' → fn 'dialer-queue-builder' (existe em supabase/functions/dialer-queue-builder/index.ts e está na allowlist deploy.yml:144), :44-56 busca a dialer_queue mais recente e envia {queue_id}; botão em QuickActionsPanel.tsx:22-26 rotulado 'Rotear leads pendentes — Distribui leads na fila para closers'. Porém dialer-queue-builder/index.ts:57-67 só pega sales do próprio owner da fila (`.eq('salesperson_id', ownerScope)`) e :110-127 regrava dialer_queue_items priorizados — reconstrói fila de discagem, não roteia/distribui leads entre vendedores. grep -rn "smart-lead-router" src/ supabase/ → 0 resultados.| cético: useQuickAction.ts:20-23 mapeia 'route-pending-leads' -> fn 'dialer-queue-builder'; pasta supabase/functions/dialer-queue-builder existe; deploy.yml:144 lista 'dialer-queue-builder' na ACTIVE allowlist. Bo…

### F2351 · Quick action route-pending-leads referencia Edge Function smart-lead-router ausente

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: quick action route-pending-leads invoca smart-lead-router que não existe no repositório.
- **Fontes:** `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:99`
- **O que falta:** Mesmo de F2347: trocar o alvo por roteamento real (route_unassigned_client_portfolio em lote / useLeadRoutingEngine) ou ajustar rótulo e descrição do botão
- **Evidência:** src/hooks/pipeline-pulse/useQuickAction.ts:20-23,44-56: 'route-pending-leads' não referencia mais smart-lead-router (grep -rn "smart-lead-router" src/ supabase/ → 0); invoca 'dialer-queue-builder' (existe e está na allowlist deploy.yml:144) com queue_id da fila mais recente. Mas supabase/functions/dialer-queue-builder/index.ts:57-67,110-127 só reprioriza sales do dono da fila em dialer_queue_items — não é roteamento de leads pendentes para closers como o rótulo em QuickActionsPanel.tsx:22-26 promete.| cético: Mesma correção de F2347: useQuickAction.ts:20-23 chama 'dialer-queue-builder' (existe e na allowlist, deploy.yml:144). grep -r 'smart-lead-router' em src/, supabase/, .github/ → 0 resultados.

### F2352 · Quick action smart-lead-router aponta para Edge Function inexistente

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Quick action aponta para a Edge Function smart-lead-router, inexistente no repo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:231-234`
- **O que falta:** Mesmo de F2347/F2351: alvo de roteamento real ou renomear a ação
- **Evidência:** Nenhuma quick action aponta mais para smart-lead-router: grep -rn "smart-lead-router\|smart_lead_router" src/ supabase/ → 0 resultados; ls supabase/functions/smart-lead-router → não existe. A action 'route-pending-leads' em src/hooks/pipeline-pulse/useQuickAction.ts:20-23 chama 'dialer-queue-builder' (deployada, allowlist deploy.yml:144), porém a function (supabase/functions/dialer-queue-builder/index.ts:57-67) só reconstrói a fila de discagem do próprio owner — não roteia leads, divergindo do rótulo 'Rotear leads pendentes' (QuickActionsPanel.tsx:22-26).| cético: Idêntico a F2350/F2347: 0 resultados para 'smart-lead-router' em src/, supabase/functions, .github/workflows. As quick actions de roteamento/saúde hoje apontam para dialer-queue-builder e calculate-deal-health, ambas existentes e na allowlist (deploy.yml:144).

### F2354 · SDRCommandBar: botão "Log Call"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem `onClick`.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:51-51`
- **O que falta:** abrir formulário/dialog de registro de ligação e persistir a atividade; hoje é navegação genérica.
- **Evidência:** src/components/sdr/SDRCommandBar.tsx:34-37: botão 'Log Call' tem onClick={() => navigate('/atividades')} — só navega para a página genérica de atividades, sem abrir formulário pré-preenchido (type=call) nem gravar em activities. Montado em src/components/sdr/SDRDashboard.tsx:40-41,215 → rota /sdr src/routes/AppRoutes.tsx:256.| cético: src/components/sdr/SDRCommandBar.tsx:30-38, onClick={() => navigate('/atividades')} (linha 34) — corrige a ausência de onClick mas só navega para página genérica, sem abrir formulário de registro de ligação nem persistir atividade diretamente.

### F2355 · SDRCommandBar: botão "Log Email"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem `onClick`.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:51-51`
- **O que falta:** implementar registro real de atividade de e-mail em vez de apenas navegar.
- **Evidência:** src/components/sdr/SDRCommandBar.tsx:44-47: botão 'Log Email' com onClick={() => navigate('/atividades')} — apenas navegação genérica, não registra e-mail nem abre formulário com tipo pré-definido. Montado em SDRDashboard.tsx:215 → /sdr (AppRoutes.tsx:256).| cético: SDRCommandBar.tsx:40-48, onClick={() => navigate('/atividades')} (linha 44), mesmo padrão do 'Log Call'. Não registra atividade de e-mail por si só.

### F2356 · SDRCommandBar: botão "Log Social"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem `onClick`.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:51-51`
- **O que falta:** implementar registro real de atividade social em vez de apenas navegar.
- **Evidência:** src/components/sdr/SDRCommandBar.tsx:54-57: botão 'Log Social' com onClick={() => navigate('/atividades')} — navegação genérica, sem registro de atividade social. Montado em SDRDashboard.tsx:215 → /sdr (AppRoutes.tsx:256).| cético: SDRCommandBar.tsx:50-58, onClick={() => navigate('/atividades')} (linha 54), mesmo padrão dos outros dois botões. Não registra atividade social.

### F2357 · SDRCommandBar: botão "Novo Lead"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem `onClick`.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:51-51`
- **O que falta:** fazer o botão abrir diretamente o formulário de novo lead (query param ou modal) que persista no Supabase.
- **Evidência:** src/components/sdr/SDRCommandBar.tsx:22-25: botão 'Novo Lead' com onClick={() => navigate('/vendas')} — leva à lista de vendas, não abre o formulário de novo lead. Montado em SDRDashboard.tsx:215 → /sdr (AppRoutes.tsx:256).| cético: SDRCommandBar.tsx:19-26, onClick={() => navigate('/vendas')} (linha 22) — não passa parâmetro algum para abrir formulário de novo lead automaticamente; só leva ao pipeline geral.

### F5489 · Componente/tela DealCard (8 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Componentes UI com animações integradas automaticamente.| Playbook por estágio no DealCard. UI: src/components/pipeline/DealCard.tsx:32. Hook/Service: src/hooks/usePlaybooks.ts → hooks/playbooks/*. Tabela/Function: playbooks, playbook_items, playbook_progress. Linhas no banco: 0 / 0 / 0. O que falta: Nenhum playbook cadastrado; modal nunca abre com conteúdo \| Cards de deals exibem valor, cliente, vendedor, probabilidade e tempo no estágio. \| Doc lista o componente `DealCard.tsx` — card de negócio no kanban. \| pipeline/DealCard.tsx: glass + hover-lift, gradient-text values, badges condicionais, cadence status dropdown, dark:border-glow, animate-flip-in. \| Card do deal no Kanban. \| DealC…
- **Fontes:** `docs/DESIGN_SYSTEM.md:398-406,571-575`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:37-37`, `docs/FUNCIONALIDADES_SISTEMA.md:74-74`, `docs/DOCUMENTACAO_SISTEMA.md:253-261`, `docs/DESIGN_SYSTEM.md:714,574,1122`, `docs/FUNCIONALIDADES_COMPLETAS.md:141-141` e mais 2
- **O que falta:** playbooks/playbook_items/playbook_progress com 0 linhas em produção; modal de playbook no DealCard nunca exibe conteúdo real.
- **Evidência:** Snapshot real (stats.md): public.playbooks=0, public.playbook_items=0, public.playbook_progress=0 linhas em produção. Card do deal funciona, mas sub-recurso de playbook por estágio não tem dado real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5490 · Componente/tela DealIntelligence (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Deal Health Score + histórico. UI: src/pages/DealIntelligence.tsx → health/DealHealthHub.tsx. Hook/Service: src/hooks/deal-intelligence/useDealHealth.ts:53,83,102,120. Tabela/Function: deal_health_scores, deal_health_history, edge calculate-deal-health. Linhas no banco: 900 / 900. Sem lacuna declarada.| Conversão entre estágios / gargalos. UI: src/pages/DealIntelligence.tsx:10 → ConversionOptimizerPanel. Hook/Service: useStageConversion.ts:37,51,65. Tabela/Function: stage_conversion_metrics (6), stage_bottleneck_insights (0). Linhas no banco: parcial. O que falta: Métricas de conversão congeladas em 2026-07-12; gargalos nunca gerados \| Comitê de compra / cobertura. UI: src/pages/DealIntell…
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:72-72`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:76-76`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:77-77`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:79-79`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:75-75`
- **O que falta:** Submódulo de comitê de compra (UI+2 edge functions) sem nenhum dado real; stage_bottleneck_insights, deal_velocity_alerts e win_loss_insights vazios em produção.
- **Evidência:** Snapshot real (stats.md) confirma zeradas: buying_committee_members=0, deal_committee_coverage=0, committee_coverage_history=0, committee_extraction_runs=0, stage_bottleneck_insights=0, deal_velocity_alerts=0, win_loss_insights=0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5492 · Componente/tela FollowUpInteligente (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Follow-up inteligente (leads frios). UI: src/pages/FollowUpInteligente.tsx:63,351. Hook/Service: src/hooks/follow-up/useFollowUpData.ts:22,33,49. Tabela/Function: sales, tasks, activities. Linhas no banco: 954 / 600 / 2.228. O que falta: health_score é fórmula hardcoded (useFollowUpData.ts:75: 100 - dias*5 + score/10), não vem de deal_health_scores| Configurações de follow-up. UI: src/pages/FollowUpInteligente.tsx:21. Hook/Service: useFollowUpData.ts:10. Tabela/Function: follow_up_settings. Linhas no banco: 0. O que falta: maybeSingle() sempre retorna null → defaults implícitos
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:67-67`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:68-68`
- **O que falta:** health_score ainda é fórmula local (useFollowUpData.ts:87-89), não vem de deal_health_scores; follow_up_settings sem nenhuma linha em produção.
- **Evidência:** src/hooks/follow-up/useFollowUpData.ts:87-89: healthScore = Math.max(0, Math.min(100, 100 - daysInactive*5 + score/10)) — fórmula local hardcoded, não lê deal_health_scores. Linhas 15-17 consultam 'follow_up_settings' com .maybeSingle(); stats.md confirma follow_up_settings=0 linhas em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5493 · Componente/tela LeadScoring (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Detalhamento dos fatores que compõem o score.| Lead scoring. UI: src/pages/LeadScoring.tsx:5, lead-scoring/LeadScoringDashboard.tsx. Hook: useLeadScoring.ts:102,245. Edge/Tabela: lead-scoring (225 l) / lead_scores, lead_score_history. Linhas no banco: 900 / 1221. Quem dispara: usuário (batch manual). O que falta: Único fio com dado real, mas rodou em só 2 dias (12/jul e 13/ago). Sem cron → score envelhece
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:149-149`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:288-288`
- **O que falta:** Nenhum cron.job dispara a function lead-scoring; score fica desatualizado sem execução periódica.
- **Evidência:** grep -i 'lead.scoring' em docs/contexto/supabase/cron.md → 0 resultados (nenhum job agendado); public.lead_scores tem ~900 linhas (stats.md) comprovando dado real mas sem agendamento periódico.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5495 · Componente/tela Pipeline (7 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Scroll horizontal com snap em telas pequenas.| Dashboard de SLA de estágio. UI: src/pages/Pipeline.tsx:113 → SLADashboard.tsx:2. Hook/Service: src/hooks/useDealSLAs.ts:39,53. Tabela/Function: deal_stage_history. Linhas no banco: 0. O que falta: Tabela-fonte vazia (todo o histórico real está em deal_stage_transitions, 1.254 linhas, que este hook não lê) \| Painel de inatividade por estágio. UI: src/pages/Pipeline.tsx:116 → InactivityPanel.tsx:2. Hook/Service: src/hooks/useInactiveDeals.ts:49,74,88. Tabela/Function: stage_inactivity_rules, sales, activities. Linhas no banco: 6 regras. Sem lacuna declarada. \| Kanban de pipeline (caminho legado). UI: src/pages/Pipeline.tsx:70 → src/components/…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:143-143`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:35-35`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:36-36`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:30-30`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:33-33`, `docs/FUNCIONALIDADES_SISTEMA.md:78-78` e mais 1
- **O que falta:** Kanban principal (usePipeline.ts:11-27) ainda usa estágios hardcoded em vez de tabela pipeline_stages.
- **Evidência:** src/hooks/usePipeline.ts:11-27 define PIPELINE_STAGES como array hardcoded no próprio arquivo (lead/qualified/proposal/negotiation/won/lost/closed), não lido de pipeline_stages.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5496 · Componente/tela PipelineBoard (11 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** PipelineBoard.tsx:204,213,219 (confete), CadenceSimulationDialog.tsx:116 e DailyActivityRanking.tsx:101 (id local), useQuotes.ts:295 (fallback de crypto.randomUUID para X-Request-Id).| Score de lead no card. UI: src/components/pipeline/PipelineBoard.tsx:44. Hook/Service: src/hooks/useLeadScoring.ts:54,102. Tabela/Function: lead_scores (900), lead_score_trends (0), icp_data (0). Linhas no banco: parcial. O que falta: Scores existem; tendências e ICP nunca populados \| Drag & drop de deal entre estágios. UI: src/components/pipeline/PipelineBoard.tsx. Hook/Service: src/hooks/usePipeline.ts:88 (useMoveDeal). Tabela/Function: sales.status. Linhas no banco: 954. Sem lacuna declarada. \| Multi-pip…
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:190-195`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:38-38`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:31-31`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:32-32`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:184-186`, `docs/DESIGN_SYSTEM.md:716` e mais 5
- **O que falta:** Refactor multi-pipeline coexiste com board legado sem substituí-lo; DEFAULT_PIPELINE_ID hardcoded não corresponde necessariamente ao id real do único pipeline em produção.
- **Evidência:** src/components/pipeline/PipelineBoard.tsx:57 hardcoda DEFAULT_PIPELINE_ID = '00000000-0000-0000-0000-000000000001' (seed original); stats.md confirma public.pipelines com exatamente 1 linha em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2361 · Estágios configuráveis do pipeline

- **Tipo:** Componente
- **O que os docs afirmam:** Estágios Lead → Qualificação → Proposta → Negociação → Fechamento configuráveis.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:73-73; docs/FEATURE_SUMMARY.md:110-111`
- **O que falta:** construir UI de administração para CRUD de pipeline_stages; hoje só há leitura e o pipeline padrão é hardcoded.
- **Evidência:** Fonte editável existe no banco: public.pipeline_stages (tables.md:239, RLS sim, 6 policies incl. pipeline_stages_insert/update/delete_admin_manager em tables/public/pipeline_stages.md:59-99; 7 linhas stats.md:153) e public.pipelines (tables.md:240); src/hooks/useMultiplePipelines.ts:48-54 lê pipeline_stages e PipelineBoard.tsx:75-84,116 usa dynamicStages para pipelines não-padrão. Porém o pipeline padrão usa lista hardcoded PIPELINE_STAGES (src/hooks/usePipeline.ts:20-40; PipelineBoard.tsx:107-108) e não há UI de edição: grep -rn "pipeline_stages" src/components src/pages → 0 resultados; nenhum insert/update em pipeline_stages em src/.| cético: src/hooks/usePipeline.ts:22-59 define PIPELINE_STAGES como constante TS fixa (7 entradas hardcoded), consumida pelo board. Tabela pipeline_stages só é lida em src/hooks/useMultiplePipelines.ts:54 (.from('pipeline_stages').select, sem insert/updat…

### F3740 · Filtros filter_state, filter_role, cargo/produto da UI de regras sem mapeamento para sales/clients

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: filtros expostos na UI de regras de roteamento não têm mapeamento para colunas atuais e não devem ser fingidos como implementados.
- **Fontes:** `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:98`
- **O que falta:** Aplicar filter_state, filter_role, filter_job_titles e filter_products em auto_assign_lead (mapeando para colunas de sales/clients), ou tirar o badge 'UF' de LeadRoutingPage.tsx:154-155 e RoutingRulesPanel.tsx:58.
- **Evidência:** A UI de regras existe com outro nome, na rota /lead-routing (src/routes/AppRoutes.tsx:541-544), e mostra filter_state: src/pages/LeadRoutingPage.tsx:154-155 (Badge 'UF:') e src/components/lead-routing/RoutingRulesPanel.tsx:58. A RPC auto_assign_lead só aplica filter_min_value e filter_source (functions/public/auto_assign_lead__0b6752e84136f64e.sql:56-57). filter_state, filter_role, cargos e produtos não têm efeito. O critério ('UI não expõe filtros sem efeito ou RPC os aplica') não é atendido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2363 · Landing pages/formulários inbound (website_visitor_logs)

- **Tipo:** Componente
- **O que os docs afirmam:** Sem landing pages, formulários ou coletor; website_visitor_logs sem produtor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:190`
- **O que falta:** criar o produtor (landing page pública ou webhook/function) que grave em website_visitor_logs; tabela existe mas está órfã.
- **Evidência:** Tabela existe no banco real: public.website_visitor_logs (tables.md:390; RLS sim, 1 policy só de leitura 'Admins e Managers podem ver logs de visitantes' em tables/public/website_visitor_logs.md), 0 linhas (stats.md:335). Nenhum produtor: grep -rn "website_visitor_logs" src/ supabase/functions (excluindo types.ts) → 0 resultados; grep -rln -i "visitor" supabase/functions src/hooks src/pages → só texto em src/components/intelligence/StrategicRecommendations.tsx:22. Sem landing page ou formulário inbound.| cético: website_visitor_logs só aparece em src/integrations/supabase/types.ts (tipagem gerada); grep 'website_visitor' em src/ e supabase/functions/ não encontra nenhum produtor (landing page, webhook ou function) que grave na tabela.

### F5503 · Transferência de leads em massa com preview de carga

- **Tipo:** Componente
- **O que os docs afirmam:** Modal de transferência de leads em massa com preview de carga; useLeadAssignment só é usado em CapacityDashboard.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:18`
- **O que falta:** Modal/ação de transferência em massa com preview de carga inexistente; CapacityDashboard é apenas visualização, sem reatribuição.
- **Evidência:** src/components/lead-routing/CapacityDashboard.tsx (83 linhas, lido na íntegra): apenas lista vendedores (linha 10) e conta deals abertos via query read-only (linhas 12-27); sem Modal/Dialog/mutation. grep -ni 'bulk\|Transfer\|reassign\|Modal\|Dialog' em CapacityDashboard.tsx e useLeadAssignment.ts → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2365 · UI useLeadAssignment: modal de transferência em massa com preview de carga

- **Tipo:** Componente
- **O que os docs afirmam:** Falta modal de transferência em massa com preview de carga para useLeadAssignment (UI atual: 2 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:64`
- **O que falta:** Falta criar a própria funcionalidade de transferência em massa (nenhum componente, hook ou handler existe): um modal de bulk-transfer de leads entre vendedores com preview de carga/capacidade resultante. O dashboard de capacidade existe e está integrado ponta a ponta (rota, menu, montagem, dado real do Supabase), mas é apenas leitura — não substitui a ação de transferência pedida. Por isso PARCIAL, não NAO_IMPLEMENTADO (há infraestrutura de capacidade já montada que a nova feature poderia reaproveitar) e não IMPLEMENTADO (a ação central pedida não existe em nenhum arquivo do domínio lead-routing).
- **Evidência:** Confirmado em código (HEAD atual): CapacityDashboard NÃO é órfão — cadeia completa de montagem: RevenueIntelligenceHub.tsx:75-77 (lazy import de LeadRoutingHub) e :164 (TabsTrigger value="lead-routing" "Smart Routing") e :208-209 (TabsContent value="lead-routing" renderiza <LeadRoutingHub/>); LeadRoutingHub.tsx:4 importa CapacityDashboard e :8 o renderiza dentro de <LeadRoutingHub>; RevenueIntelligence.tsx:2,17 monta <RevenueIntelligenceHub/>; AppRoutes.tsx rota "/revenue-intelligence" (bloco em torno da linha 355-361) renderiza <RevenueIntelligence/> dentro de <Manager>. Ou seja, é alcançável via UI real (menu/rota), contrariando o veredito inicial 'órfão/sem rota'. Porém a funcionalidade pedida — modal de transferência em massa com preview de carga — está de fato ausente: CapacityDashboard.tsx (83 linhas, lido integralmente) só busca contagem de leads abertos por vendedor via useQuery…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F5504 · Agendamento (cron) auto-reassign-inactive (6 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Doc: só BackendAutomationMonitor.tsx:59; carteiras inativas não redistribuídas; "round_robin" é sort(()=>Math.random()-0.5) (index.ts:250).| auto-reassign-inactive não tem cron; UI mostra "Configurável". DIVERGENTE. \| auto-reassign-inactive sem cron; só comentário em 20260830000002:197. \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Cron / alertas agendados (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados. \| auto-reassign-inactive é edge batch sem cron e sem auth de cron; não tem invoke nenhum (nunca roda). \| AdminSystemStatus.tsx declara auto-reassign-inactive com schedule "6h diário"; cron.job não tem job com esse nome.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:238-238`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:66`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:167`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:55-66`
- **O que falta:** Estratégia 'round_robin' é embaralhamento aleatório (Math.random), não rodízio determinístico.
- **Evidência:** supabase/functions/auto-reassign-inactive/index.ts:259: sortedSalespeople = rankedSalespeople.sort(() => Math.random() - 0.5) no case 'round_robin'. Cron 'auto-reassign-inactive-daily' ativo e function na allowlist ACTIVE (.github/workflows/deploy.yml:144).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5505 · Agendamento (cron) check-lead-sla (9 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** check-lead-sla importa isAuthorizedCronRequest/X-Cron-Secret mas não tem cron.schedule nem entrada na allowlist de trigger_internal_edge_job (mig/20261002010000:27-38). O SLA de leads não é verificado.| Função periódica sem entrada em cron.job. \| check-lead-sla não tem cron; UI mostra "6h diário". DIVERGENTE. \| check-lead-sla só roda no botão testar. \| Doc: sem cron.schedule nas 644 migrations; só botão BackendAutomationMonitor.tsx:43. SLA de leads não é vigiado. \| AdminSystemStatus.tsx declara check-lead-sla com schedule "Configurável"; cron.job não tem job com esse nome. \| PARCIAL: 12 jobs HTTP agendados; sem cron.schedule: check-lead-sla, sequence-runner, qbr-scheduler, detect-stuck…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:158`, `docs/estado/ESTADO_ATUAL.md:129-130`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:66`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:228-234`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:55-66` e mais 3
- **O que falta:** Edge function check-lead-sla existe no repo e o cron a chama, mas está fora da allowlist de deploy (linha 144) e não roda em produção.
- **Evidência:** cron.md linha 44: job 'check-lead-sla-15min' chama trigger_internal_edge_job('check-lead-sla'); função SQL permite esse nome (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:31). grep -o 'check-lead-sla' .github/workflows/deploy.yml → 0 ocorrências na allowlist ACTIVE (linha 144), enquanto 'auto-reassign-inactive' e 'deal-risk-digest' constam nela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3741 · Agendamento (cron) detect-stuck-deals (4 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** detect-stuck-deals grava deal_velocity_alerts mas não está em cron.schedule.| Função periódica sem entrada em cron.job. \| detect-stuck-deals é edge batch sem cron e sem auth de cron; roda só por invoke manual no front. \| PARCIAL (operacional): refresh-stage-baselines upsert e detect-stuck-deals existem mas não agendados; detect-client-churn-alerts agendado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:35`, `docs/estado/ESTADO_ATUAL.md:129-130`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:166`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:91`
- **O que falta:** Criar um job pg_cron (via trigger_internal_edge_job, com auth de cron) que chame detect-stuck-deals periodicamente.
- **Evidência:** A edge detect-stuck-deals existe (supabase/functions/detect-stuck-deals) e está na allowlist ACTIVE (.github/workflows/deploy.yml:144). É chamada só manualmente: src/hooks/deal-intelligence/useStageVelocity.ts:151, via StuckDealsPanel.tsx:21, montado em src/pages/DealIntelligence.tsx:108. Não há job no cron.md: grep 'stuck' → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3743 · Detecção automática de deals em risco

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Edge detect-at-risk-deals (Service) marca deals em risco; AtRiskDealsPanel + useAtRiskDeals exibem.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1007,261-263`
- **O que falta:** Agendar detect-at-risk-deals no pg_cron (trigger_internal_edge_job). Hoje só roda por ação do usuário.
- **Evidência:** A edge detect-at-risk-deals existe e está na allowlist (.github/workflows/deploy.yml:144). É chamada sob demanda em src/hooks/deal-intelligence/useAtRiskDeals.ts:179, via useAnalyzeAtRiskDeal em src/components/pipeline/AtRiskDealsPanel.tsx:14. O painel está montado em src/pages/Pipeline.tsx:3, :114 e :144. Não há job no cron.md: grep 'at-risk\|at_risk' → 0 resultados. O critério exige 'edge agendada'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2367 · Estágios do pipeline: Lead, Qualificado, Proposta, Negociação, Fechado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc fixa 5 estágios do pipeline Kanban.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:243-251`
- **O que falta:** nada (divergência de nomenclatura/contagem entre doc e código é cosmética)
- **Evidência:** Constante PIPELINE_STAGES em src/hooks/usePipeline.ts:20-40 define 7 estágios: lead 'Ativação (SDR)', qualified 'Qualificado', proposal 'Proposta', negotiation 'Negociação', won 'Venda Concluída', lost 'Perdido', closed 'Arquivado'; renderizados por PipelineBoard.tsx:107-108 (currentStages → colunas) via PipelineColumn.tsx. Os 5 estágios do doc existem como ids (lead/qualified/proposal/negotiation/won), mas rótulos 'Lead' e 'Fechado' não correspondem e há 2 colunas extras; tabela pipeline_stages (7 linhas, stats.md:153) cobre pipelines não-padrão.| cético: src/hooks/usePipeline.ts:22-59 define PIPELINE_STAGES (lead/qualified/proposal/negotiation/won/lost/closed, 7 estados) como constante; src/components/pipeline/PipelineBoard.tsx consome PIPELINE_STAGES para montar e renderizar colunas via PipelineColumn. A progressão central do doc (Lead→Qualificado→Proposta→Negociação→Fechado) está pr…

### F2370 · Runbook deal-risk-digest com nomes de log reais (slack_circuit_open etc.)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: função emite slack_circuit_open, slack_retry_exhausted, slack_fallback_failed; slack_post_failed/deal_risk_query_failed não existem.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:326`
- **O que falta:** Reescrever o runbook com os nomes reais (slack_circuit_open, slack_retry_exhausted, slack_fallback_failed, deal_health_query_failed, notifications_insert_failed) e remover os inexistentes.
- **Evidência:** docs/runbooks/deal-risk-digest.md:10,18,22 cita slack_post_failed e deal_risk_query_failed. Código real (supabase/functions/deal-risk-digest/index.ts:68,72,76) loga slack_circuit_open, slack_retry_exhausted, slack_fallback_failed — nenhum bate com o runbook.| cético: Confirmado: docs/runbooks/deal-risk-digest.md:10,11,18,22 citam slack_post_failed e deal_risk_query_failed; o código loga slack_circuit_open (supabase/functions/deal-risk-digest/index.ts:68), slack_retry_exhausted (:72), slack_fallback_failed (:76) e deal_health_query_failed (:139), não deal_risk_query_failed. Runbook existe, mas continua divergente.

### F3744 · Comitê de compra: 2 edge functions + 6 componentes sem dado

- **Tipo:** Edge function
- **O que os docs afirmam:** deal_committee_coverage, committee_coverage_history, committee_extraction_runs, buying_committee_members = 0/0/0/0.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:75-75`
- **O que falta:** Colocar calculate-committee-coverage e extract-deal-stakeholders na allowlist de .github/workflows/deploy.yml:144 e deployar. Depois, popular deal_committee_coverage, committee_coverage_history, committee_extraction_runs e buying_committee_members.
- **Evidência:** Componentes em src/components/deal-intelligence/committee/ (5 arquivos). CommitteeInsightsPanel e RelationshipHealthGraph estão montados em src/pages/DealIntelligence.tsx:98 e :101. BuyingCommitteeCard está em src/pages/AccountDetail.tsx:101. extract-committee-from-call está na allowlist (deploy.yml:144) e é chamada em src/hooks/deal-intelligence/useCommitteeCoverage.ts:163. calculate-committee-coverage e extract-deal-stakeholders existem no repo, mas estão FORA da allowlist de deploy.yml:144, e são chamadas em useDealStakeholders.ts:108, :126 e :143 e em useCommitteeCoverage.ts:194. As tabelas de comitê têm 0 linhas (stats.md, citado pelo cético). O critério 'tabelas populadas' não é atendido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3745 · Edge function check-lead-sla (9 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Das 24 órfãs, check-lead-sla só é disparada por BackendAutomationMonitor/useStartAgentRun.| Relatório lista check-lead-sla entre as funções sem qualquer verificação de autenticação; roadmap #8 pede proteger as ~20 funções. \| Catálogo API.md lista a edge function `check-lead-sla` na categoria "Leads / Roteamento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "criticalHours, notifyEmail" e resposta "JSON". \| Doc lista a edge function `check-lead-sla` (#7) — verificação de SLA de leads. Auth: Service. \| 171 linhas; chamador: só string em src/components/admin/BackendAutomationMonitor.tsx (sem invoke); verify_jwt true (default); tabelas tocadas (linhas em pr…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:139-139`, `docs/API.md:206-206`, `docs/FUNCIONALIDADES_COMPLETAS.md:160-160`, `docs/FUNCIONALIDADES_SISTEMA.md:514-514`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021` e mais 5
- **O que falta:** Colocar check-lead-sla na allowlist de deploy para o cron de 15 min passar a executar de fato; validar auth do handler.
- **Evidência:** supabase/functions/check-lead-sla/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/check-lead-sla/index.ts existe, mas está FORA da allowlist (.github/workflows/deploy.yml:144). Correção à pré-checagem: a função não é órfã. Existe o job pg_cron 81 check-lead-sla-15min (cron.md:44), que chama trigger_internal_edge_job('check-lead-sla'), e o nome está no allowlist dessa função (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:31). As execuções aparecem como 'succeeded' (cron-runs.md:331-337), mas isso só confirma o enfileiramento do http_post: a function não está publicada. Também é citada em src/components/admin/BackendAutomationMonitor.tsx:43.

### F5509 · Edge function deal-probability (14 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** NÃO INICIADO: deal-probability ainda lê deal_stage_history (vazia).| 171 linhas; chamador: FE src/hooks/useDealProbability.ts; edge: create-stagnant-tasks:42; verify_jwt true (default); tabelas tocadas (linhas em produção): deal_outcomes(500), deal_stage_history(0), sales(954). Classificação do doc: IMPLEMENTADO_TOTAL. \| supabase/functions/deal-probability existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Doc lista a edge function `deal-probability` (#9) — cálculo de probabilidade de deal. Auth: JWT. \| Cálculo de probabilidade de fechamento em tempo real. \| Probabilidade calibrada de deal. UI: src/components/pipeline/PipelineBoard.tsx:4…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:22`, `docs/estado/10_EDGE_FUNCTIONS.md:352-352`, `docs/prod-readiness.md:306`, `docs/FUNCIONALIDADES_COMPLETAS.md:367-367`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/FUNCIONALIDADES_SISTEMA.md:191-191; docs/FUNCIONALIDADES_SISTEMA.md:516-516; docs/FEATURE_SUMMARY.md:41-41; docs/FEATURE_SUMMARY.md:116-116` e mais 9
- **O que falta:** deal-probability roda e é chamada, mas não persiste nada em deal_probability_scores (0 linhas em produção).
- **Evidência:** stats.md: public.deal_probability_scores = 0 linhas em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3746 · Edge function deal-risk-digest (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Envia resumo diário de negócios parados/em risco via SLACK_WEBHOOK_URL; digest vazio é por design.| supabase/functions/deal-risk-digest existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| POST falho → log slack_post_failed + texto com link do runbook; query falha → 500 + deal_risk_query_failed. \| Digest de notificações de deals em risco usa a constante HEALTH_THRESHOLD (50) sobre health_score. \| Catálogo API.md lista a edge function `deal-risk-digest` na categoria "CRM / Pipeline" com auth "segredo interno (cron/service_role) · verify_jwt off", método "só POST", payload "—" e resposta "JSON {error, ok}". \| 247 linhas; chamador: **nenhum**…
- **Fontes:** `docs/runbooks/deal-risk-digest.md:1-4,13,29`, `docs/prod-readiness.md:307`, `docs/runbooks/deal-risk-digest.md:8-11`, `docs/DEAL_RISK_CRITERIA.md:8-9,20`, `docs/API.md:65-65`, `docs/estado/10_EDGE_FUNCTIONS.md:353-353` e mais 4
- **O que falta:** Ajustar o job 21 para enviar X-Cron-Secret (coaching_cron_secret) ou usar trigger_internal_edge_job. Confirmar no painel que SLACK_DIGEST_WEBHOOK_URL está configurado (não verificável daqui).
- **Evidência:** supabase/functions/deal-risk-digest/index.ts existe; está na allowlist de deploy (.github/workflows/deploy.yml:144); ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A edge existe e está na allowlist. Correção à pré-checagem: a função não é órfã. Existe o job 21 deal-risk-digest-daily '0 11 * * *' (cron.md:22), com execuções 'succeeded' (cron-runs.md:137-143). Porém o cron só envia os headers Content-Type e apikey (anon), e o handler exige isAuthorizedCronRequest (supabase/functions/deal-risk-digest/index.ts:105-117), que aceita apenas Authorization service_role ou X-Cron-Secret (_shared/cron-request-auth.ts:15-20). Resultado: cada execução recebe 401 'unauthorized'. Além disso, o env lido é SLACK_DIGEST_WEBHOOK_URL (index.ts:34), não SLACK_WEBHOOK_URL.

### F5510 · Edge function detect-at-risk-deals (11 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/detect-at-risk-deals existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK.| Doc lista a edge function `detect-at-risk-deals` (#11) — detecção de deals em risco. Auth: Service. \| Avaliação preditiva de risco de deals via edge functions. \| Análise por IA de risco de um deal, complementando a heurística local do painel de pipeline. \| Painel de deals em risco. UI: src/pages/Pipeline.tsx:110 → AtRiskDealsPanel.tsx:8. Hook/Service: src/hooks/deal-intelligence/useAtRiskDeals.ts:39,52,164. Tabela/Function: sales, activities, edge detect-at-risk-deals, deal_risk_signals. Linhas no banco: sales/activities OK; deal_risk_signals = 0. O …
- **Fontes:** `docs/prod-readiness.md:309`, `docs/FUNCIONALIDADES_COMPLETAS.md:377-377`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/FUNCIONALIDADES_SISTEMA.md:190-190; docs/FUNCIONALIDADES_SISTEMA.md:518-518`, `docs/DEAL_RISK_CRITERIA.md:17`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:34-34` e mais 6
- **O que falta:** detect-at-risk-deals nunca grava em deal_risk_signals (0 linhas); risco é recalculado localmente no frontend.
- **Evidência:** stats.md: public.deal_risk_signals = 0 linhas em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5511 · Edge function detect-stuck-deals (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/detect-stuck-deals existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK.| Detecta deals cujo tempo no estágio excede p75/p90 da tabela stage_velocity_baselines. \| `StuckDealsPanel.tsx` + `useStageVelocity.ts` → `detect-stuck-deals`; `deal_stage_history` 0. \| Catálogo API.md lista a edge function `detect-stuck-deals` na categoria "CRM / Pipeline" com auth "Bearer manual · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, ok}". \| 95 linhas; chamador: FE src/hooks/deal-intelligence/useStageVelocity.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): deal_velocity_alerts(0). Classificação do d…
- **Fontes:** `docs/prod-readiness.md:314`, `docs/DEAL_RISK_CRITERIA.md:18`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:275`, `docs/API.md:67-67`, `docs/estado/10_EDGE_FUNCTIONS.md:360-360`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:89-89` e mais 1
- **O que falta:** detect-stuck-deals não persiste alertas (0 linhas em deal_velocity_alerts) apesar de haver dado-fonte real.
- **Evidência:** stats.md: public.deal_velocity_alerts = 0 linhas em produção, enquanto deal_stage_transitions tem ~1.3k linhas — dado-fonte real existe mas nenhum alerta foi persistido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3747 · Edge function extract-deal-stakeholders (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc classifica como REAL. Chamador(es): FE hooks/deal-intelligence/useDealStakeholders.ts:142. DUPLICATA parcial de extract-committee-from-call.| supabase/functions/extract-deal-stakeholders existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| Catálogo API.md lista a edge function `extract-deal-stakeholders` na categoria "CRM / Pipeline" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "recording_id, sale_id, manual_text" e resposta "JSON {error, success}". \| 278 linhas; chamador: FE src/hooks/deal-intelligence/useDealStakeholders.ts; verify_jwt true (default)…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:111-111`, `docs/prod-readiness.md:336`, `docs/API.md:71-71`, `docs/estado/10_EDGE_FUNCTIONS.md:382-382`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:277`
- **O que falta:** Colocar extract-deal-stakeholders na allowlist de deploy (ou consolidar com extract-committee-from-call, que está deployada).
- **Evidência:** supabase/functions/extract-deal-stakeholders/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/deal-intelligence/useDealStakeholders.ts| cético: supabase/functions/extract-deal-stakeholders/index.ts existe e é chamada por src/hooks/deal-intelligence/useDealStakeholders.ts:142. Está FORA da allowlist (.github/workflows/deploy.yml:144), então dá 404 em produção. A tabela public.deal_stakeholders tem cerca de 600 linhas (stats.md:46).

### F3748 · Edge function lead-scoring (15 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** NÃO INICIADO: lead-scoring ainda lê deal_stage_history (vazia).| LeadScoreExplainCard.tsx:38 e DealCard.tsx via useLeadScoreExplanation.ts, useExplainBatch.ts:15. Edge function predictive-scoring-explain; Lovable Gateway (index.ts:90,102). Sem persistência. \| Score de leads calculado pela function lead-scoring. \| Falta score por conta distinto do lead scoring. \| Catálogo API.md lista a edge function `lead-scoring` na categoria "Leads / Roteamento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "dealIds, contrato:leadScoring" e resposta "JSON {error}". \| Doc lista a edge function `lead-scoring` (#14) — pontuação de leads. Auth: JWT. \| 267 linhas; chamad…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:22`, `docs/estado/06_DOMINIO_IA_COACHING.md:257`, `docs/FUNCIONALIDADES_COMPLETAS.md:148-148`, `docs/GAPS_CLASSE_MUNDIAL.md:79`, `docs/API.md:209-209`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021` e mais 9
- **O que falta:** Colocar lead-scoring na allowlist de deploy; falta também o score por conta (account_scores).
- **Evidência:** supabase/functions/lead-scoring/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/lead-scoring/index.ts existe, mas está FORA da allowlist (.github/workflows/deploy.yml:144). Correção à pré-checagem: há chamador, src/hooks/useLeadScoring.ts:111 (batch de dealIds) e :268, usado pelo PipelineBoard.tsx e pelos componentes lead-scoring/*. Sem deploy, o hook sempre cai no fallback local (useLeadScoring.ts:115 só usa o resultado se !edgeError). A edge lê deal_stage_history (index.ts:71), tabela que hoje tem cerca de 1,3 mil linhas (stats.md:41), então a afirmação de que está 'vazia' está desatualizada.

### F5513 · Edge function predictive-scoring-explain (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/predictive-scoring-explain existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK.| 274 linhas; chamador: FE src/hooks/scoring/useExplainBatch.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): lead_score_explanations(0). Classificação do doc: PARCIAL. \| Catálogo API.md lista a edge function `predictive-scoring-explain` na categoria "IA / Forecast" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "sale_id, sale_ids" e resposta "JSON {error}". \| Doc classifica como REAL. Chamador(es): FE hooks/scoring/useExplainBatch.ts:16, useLeadScoreExplanation.ts:28. 7 erros de tipo legado…
- **Fontes:** `docs/prod-readiness.md:365`, `docs/estado/10_EDGE_FUNCTIONS.md:409-409`, `docs/API.md:175-175`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:140-140`, `docs/GAPS_CLASSE_MUNDIAL.md:171`
- **O que falta:** predictive-scoring-explain nunca grava em lead_score_explanations (0 linhas); não há histórico de explicações, só a resposta pontual da chamada.
- **Evidência:** stats.md: public.lead_score_explanations = 0 linhas em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2371 · IA Predictive Scoring: score de fechamento e análise comportamental

- **Tipo:** Edge function
- **O que os docs afirmam:** Score de fechamento e análise comportamental por IA.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:12-12`
- **O que falta:** Pôr lead-scoring na allowlist para o score ser recalculado em produção; corrigir total_score→score em predictive-intelligence; expor o erro em vez do fallback silencioso.
- **Evidência:** deal-probability e behavioral-analysis (deployadas, chamadas pelo front) funcionam. Mas lead_scores só é escrita por lead-scoring (supabase/functions/lead-scoring/index.ts:214-216), que NÃO está na allowlist ACTIVE (deploy.yml:144); useLeadScoring.ts:118 engole o erro silenciosamente.| cético: lead-scoring ausente da allowlist (deploy.yml:144, lista ACTIVE sem 'lead-scoring'); useLeadScoring.ts:118-120 engole o erro ('Fallback handled silently'). Correção ao verificador: lead_scores NÃO está vazia, tem ~900 linhas e lead_score_history ~1.2k (snapshot stats.md:29,32), provavelmente históricas, com idx scans 0. Achado extra: predictive-intelligence/index.ts:105 seleciona 'total_score', coluna inexistente (lead_scores tem só score: tables/public/lead_scores.md:21). behavioral-analysis e deal-probability estão na allowlist.

### F3751 · Função SQL/RPC auto_assign_lead (5 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Regras consideram valor, estado geográfico e fonte do lead.| Tornar auto_assign_lead consumido e round-robin transacional, sem localStorage/N+1. Saída esperada: teste concorrente multiusuário. Gate: autorização RPC/trigger. \| Função SQL que atribui lead automaticamente conforme regras. \| Doc: auto_assign_lead bloqueia venda, atualiza salesperson_id apenas se nulo, cria no máximo uma lead_assignments; chamador useAutoAssignLead (MATRIZ aponta hook sem importador produtivo). \| API.md lista a function SQL `auto_assign_lead` com última definição em 20260830000002_harden_lead_routing.sql, grants "authenticated, service_role" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:154-154`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:728-728`, `docs/FUNCIONALIDADES_COMPLETAS.md:155-155`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:21,30`, `docs/API.md:481-481`
- **O que falta:** Ligar a RPC a um chamador (trigger em sales, cron ou UI), aplicar filter_state, e criar o teste concorrente multiusuário.
- **Evidência:** função public.auto_assign_lead existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.auto_assign_lead existe no banco real (functions.md:92, grants authenticated e service_role). Não tem chamador: a única menção no código é um comentário em src/hooks/useLeadAssignment.ts:13. Nenhuma trigger ou cron a chama. A regra só considera valor e fonte (auto_assign_lead__0b6752e84136f64e.sql:56-57), ignorando o estado geográfico. O hook useAutoAssignLead foi removido no commit 9e4b2231a.

### F3752 · Função SQL/RPC calculate_deal_health (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Deal Health Score determinístico via RPC.| Lado SQL de saúde do deal sem chamador (mig/20260416195725:69). \| API.md lista a function SQL `calculate_deal_health` com última definição em 20260416195725_4d7ca4a9-1812-4b95-83ca-d216d7fc129c.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:572-572`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:86`, `docs/API.md:505-505`
- **O que falta:** Ter um chamador real (.rpc ou cron), ou registrar formalmente a substituição pela edge calculate-deal-health.
- **Evidência:** função public.calculate_deal_health existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.calculate_deal_health existe no banco (functions.md:109). A única referência em src é a lista de src/test/activities-soft-delete-functions.test.ts:23. ausente: grep -rn "rpc('calculate_deal_health'" src → 0 resultados. Sem chamada em cron.md, triggers.md ou outras funções.

### F3753 · Função SQL/RPC calculate_deal_risk_score (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Score de risco de deal movido para private sem chamador.| API.md lista a function SQL `calculate_deal_risk_score` com última definição em 20260513194322_de774cc9-8b6f-4814-9c4e-3f80fbffaadb.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:86`, `docs/API.md:508-508`
- **O que falta:** Ter um chamador (trigger, cron ou função viva), ou dropar a função se for legado.
- **Evidência:** função private.calculate_deal_risk_score existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: private.calculate_deal_risk_score existe no banco (functions.md:35). ausente: grep -rnw calculate_deal_risk_score src supabase/functions → 0 resultados, e nenhuma outra função, trigger ou cron no snapshot a referencia.

### F5514 · Função SQL/RPC calculate_lead_distribution (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Distribuição de leads sem chamador.| API.md lista a function SQL `calculate_lead_distribution` com última definição em 20260513192039_fd28a7be-6453-4c57-8641-e230e85db2f5.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:86`, `docs/API.md:509-509`
- **O que falta:** Função existe no banco mas não tem nenhum chamador real (nem .rpc(), nem edge function); é código morto.
- **Evidência:** grep -rn 'calculate_lead_distribution' src supabase → única ocorrência de uso em src/integrations/supabase/types.ts:23890 (declaração de tipo TS gerada automaticamente), não uma chamada real; demais ocorrências são definição da função em migrations/schema.sql. Nenhum '.rpc("calculate_lead_distribution")' encontrado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5516 · Função SQL/RPC enrich_lead_data (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Enriquecimento de lead em SQL movido para private, sem chamador.| API.md lista a function SQL `enrich_lead_data` com última definição em 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:87`, `docs/API.md:553-553`
- **O que falta:** Não tem chamador (edge, cron, trigger, front ou outra função), então é código morto. Falta ligar a um chamador ou dropar, como pede o critério.
- **Evidência:** Banco: contexto/supabase/functions.md:41 mostra private.enrich_lead_data, com grants authenticated e service_role, e a coluna de uso aponta só para a migration 20260513192406. Foi movida para private em supabase/migrations/20260619144542_a653d2f5-450c-42f6-9c81-6ec8f008b20a.sql:12,24. Ausente: `grep -rn enrich_lead_data src supabase/functions scripts` → 0 resultados. Ausente: grep em triggers.md e cron.md → 0. Nenhum outro corpo em functions/ a chama (só o próprio arquivo).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3755 · RPC/função SQL `calculate_deal_health_score`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `calculate_deal_health_score` com última definição em 20260104181000_stored_procedures_additional.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:506-506`
- **O que falta:** Ter um chamador real, ou dropar a função duplicada (há também calculate_deal_health e a edge calculate-deal-health).
- **Evidência:** função public.calculate_deal_health_score existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.calculate_deal_health_score(p_deal_id uuid) existe no banco (functions.md:110). ausente: grep -rnw calculate_deal_health_score src supabase/functions → 0 resultados, e não há referência em cron.md, triggers.md ou em outras funções.

### F3756 · RPC/função SQL `update_lead_score`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `update_lead_score` com última definição em 20260104170152_stored_procedures.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:776-776`
- **O que falta:** Ter um chamador real, ou dropar a função.
- **Evidência:** função public.update_lead_score existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.update_lead_score(client_id uuid) existe no banco (functions.md:379). A menção em supabase/functions/ai-agent-orchestrator/index.ts:82 e :292 é só o nome de uma tool, que faz update direto em leads, e não chama a RPC; essa edge, aliás, não está na allowlist. Não há chamada em src, cron ou trigger.

### F5527 · Hook duplicado useAccountContacts definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: abm/useAccounts.ts e engagement/useAccountEngagement.ts. engagement/ vence (BuyingCommitteeCard.tsx:4); cópia em abm/ sem importador.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:419`
- **O que falta:** Deixar uma única definição de useAccountContacts, ou renomear uma delas, e apontar os imports para a vencedora.
- **Evidência:** Há duas definições vivas: src/hooks/abm/useAccounts.ts:147 e src/hooks/engagement/useAccountEngagement.ts:45. As duas são consumidas: a de abm em src/pages/AccountBasedSelling.tsx:61,114 e a de engagement em src/components/engagement/Account/BuyingCommitteeCard.tsx:4,36.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5529 · Hook duplicado useStageBottlenecks definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: deal-intelligence/useStageConversion.ts e deal-intelligence/useStageVelocity.ts. useStageVelocity.ts vence (StageBottlenecksChart.tsx:15); duas implementações no mesmo módulo.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:421`
- **O que falta:** Unificar useStageBottlenecks em uma implementação, ou renomear uma delas, e migrar o consumidor restante.
- **Evidência:** Há duas definições: src/hooks/deal-intelligence/useStageConversion.ts:48 e src/hooks/deal-intelligence/useStageVelocity.ts:84. As duas estão em uso: ConversionOptimizerPanel.tsx:6,14 e velocity/StageBottlenecksChart.tsx:16,22, ambos montados em src/pages/DealIntelligence.tsx:9-10.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5535 · Hook useInactiveDeals (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.| Falso-positivo descartado.
- **Fontes:** `docs/prod-readiness.md:1006`, `docs/estado/09_HOOKS_SERVICES.md:144-150`
- **O que falta:** Criar uma RPC ou view com max(created_at) por sale_id e trocar a consulta das linhas 147-153 por ela.
- **Evidência:** src/hooks/useInactiveDeals.ts:147-153 busca todas as activities (sale_id, created_at) sem RPC, view ou paginação e agrega no cliente nas linhas 165-170. sales também vem sem limite (linhas 127-132). Como activities tem ~2,2 mil linhas (stats.md:22), o teto de 1000 linhas do PostgREST trunca o resultado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5536 · Hook useLeadAssignment (5 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** NÃO INICIADO: useLeadAssignment.ts:30; servidor endurecido em 20260830000002_harden_lead_routing.sql.| ROTEAMENTO NI: useLeadAssignment.ts só prévia. \| Backend/hook pronto para atribuição manual de leads; UI atual: 2 imports. \| `src/hooks/useLeadAssignment.ts:26` distribuição ponderada não determinística no front. \| Doc: useLeadAssignment virou prévia; cursor global removido; weighted/territory não devem escrever lead sem contrato.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:245`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:411`, `docs/FUNCIONALIDADES_SEM_UI.md:64`, `docs/estado/09_HOOKS_SERVICES.md:378`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:100`
- **O que falta:** Fazer a distribuição no servidor de forma auditável, consumindo auto_assign_lead, ou remover o modo weighted com Math.random do front.
- **Evidência:** src/hooks/useLeadAssignment.ts:23-25 faz o sorteio ponderado no front com Math.random. O hook só lê salespeople (linhas 46-50) e não chama RPC. O único consumidor, src/components/lead-routing/CapacityDashboard.tsx:4,10, usa só `salespeople`. A RPC public.auto_assign_lead existe (functions.md:92), mas não tem chamador: `grep -rn auto_assign_lead src supabase/functions` → só o comentário em useLeadAssignment.ts:13.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5537 · Hook useLeadRouting (5 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useLeadRouting.ts` — roteamento de leads.| Etapa canônica 57 (plano 26/08, matriz de status 30/08, estado 🔒): useLeadRouting.ts:118-131 executa 2 consultas por vendedor; teste concorrente multiusuário. \| DIVERGENTE (cosmético): useLeadRouting.ts:63 e useClientPortfolio.ts:235. \| Doc: dois testes de useLeadRouting falharam porque o contrato antigo exigia null; função viva usa DEFAULT NULL; cliente e testes ajustados. \| Etapa 57: src/hooks/useLeadRouting.ts:118-131 executa 2 consultas por vendedor em Promise.all; exigido agregação em lote/RPC sem N+1 e consumo de auto_assign_lead.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:299`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:202-202`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:201`, `docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:33-37,76-77`
- **O que falta:** Agregar em lote ou por RPC no lugar do N+1 de useSalespersonPerformance (linhas 118-131), e consumir ou remover auto_assign_lead (Etapa 57).
- **Evidência:** O N+1 continua: src/hooks/useLeadRouting.ts:118-131 faz duas consultas por vendedor (sales e client_portfolio) dentro de Promise.all. A parte boa existe: route_unassigned_client_portfolio é chamada via rpc em useLeadRouting.ts:42, e o hook é consumido em src/pages/Portfolio.tsx:15 e src/components/portfolio/AutoRouteDialog.tsx:27. auto_assign_lead não tem chamador (functions.md:92, uso '—').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5538 · Hook useLeadScoring (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useLeadScoring.ts` — pontuação de leads.| Listado entre os 29 call-sites blindados que usam o helper chunkedIn (.in('id', chunk)). \| Doc afirma pontuação preditiva de leads baseada em comportamento e ICP.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:299`, `docs/reports/FRONTEND_IN_AUDIT.md:28-28`, `docs/auditoria_enterprise_v5.md:41`
- **O que falta:** Publicar lead-scoring (incluir na allowlist) ou calcular por RPC; ler lead_scores; parar de engolir o erro da edge.
- **Evidência:** src/hooks/useLeadScoring.ts:101-111 invoca a edge 'lead-scoring', que está fora da allowlist ACTIVE (.github/workflows/deploy.yml:144; a pasta existe só no repo). O erro é engolido nas linhas 116-118, e o score cai no cálculo local. Ausente: `grep lead_scores src/hooks/useLeadScoring.ts` → 0 resultados. O chunkedIn está presente (linhas 3, 132 e 147).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3763 · Hook usePipeline (7 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.| 7 estágios com rótulos, cores e probabilidades (10/25/50/75/100/0/0) hardcoded apesar de pipeline_stages ter 7 linhas. \| usePipeline.ts:88 useMoveDeal persiste mudança de estágio em sales.status. \| Doc lista o hook `usePipeline.ts` — pipeline kanban. \| PARCIAL: usePipeline.ts:22-42 fixo; stage_probabilities duplica fonte. \| PipelineBoard drag-and-drop faz update({status}) sem regra de transição nem dados obrigatórios; confete antes da confirmação. \| usePipeline select('*') sem filtro; salespersonId opcional ausente por padrão.
- **Fontes:** `docs/prod-readiness.md:1006`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:182-183`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:31-31`, `docs/DOCUMENTACAO_SISTEMA.md:263`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:89`, `docs/auditoria/RELATORIO_FALHAS.md:635-638` e mais 1
- **O que falta:** Ler os estágios e probabilidades de pipeline_stages e paginar a query de sales para mais de 1000 linhas.
- **Evidência:** arquivo src/hooks/usePipeline.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: O hook existe, é exportado e é consumido por src/pages/Pipeline.tsx, PipelineBoard.tsx, DealCard.tsx e outros, então a evidência da pré-checagem estava errada, mas o veredito se mantém. Os 7 estágios e as probabilidades estão fixos em PIPELINE_STAGES (src/hooks/usePipeline.ts:22-59), embora public.pipeline_stages exista (tables.md:239). usePipelineDeals não pagina nem usa range (usePipeline.ts:107-117), o que trunca em 1000 linhas. useMoveDeal já usa a RPC transition_sale_status com optimistic locking (usePipeline.ts:158-165).

### F3764 · Hook usePlaybookMutations (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** usePlaybookMutations.ts:27 sem completed_by; agora salespeople.id do logado (#470).| Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:973`, `docs/prod-readiness.md:1006`
- **O que falta:** Conferir as linhas afetadas no delete (.select() ou count) e avisar quando a etapa pertence a outro usuário.
- **Evidência:** arquivo src/hooks/playbooks/usePlaybookMutations.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: A correção do PR #470 está no main: completed_by vem de get_current_salesperson_id (src/hooks/playbooks/usePlaybookMutations.ts:27-37). Mas o delete (usePlaybookMutations.ts:20-25) não filtra por autor nem confere linhas afetadas. A policy de DELETE exige completed_by = get_current_salesperson_id() ou admin (tables/public/playbook_progress.md:70-77). Por isso, ao desmarcar a etapa de outro vendedor, a operação apaga 0 linhas sem erro e a UI mostra como concluída.

### F5539 · Hook useQuickAction (5 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useQuickAction.ts:15,20 chama deal-health-scorer e smart-lead-router, que não existem.| NÃO INICIADO: useQuickAction.ts / BackendAutomationMonitor.tsx. \| `supabase.functions.invoke(meta.fn, …)` — nome não validável estaticamente. \| Doc: `useQuickAction.ts:15,20` invoca `deal-health-scorer` e `smart-lead-router`, que não existem; botões "Recomputar health" e "Rotear leads pendentes" do Pipeline Pulse sempre falham. \| 2 arquivos, 1 edge function com nome dinâmico.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:134`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:238`, `docs/estado/09_HOOKS_SERVICES.md:286`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:194-195`, `docs/estado/09_HOOKS_SERVICES.md:79,286`
- **O que falta:** Publicar generate-revenue-forecast e implementar o modo batch_recent em analyze-conversation, ou apontar a ação para uma function de análise em lote.
- **Evidência:** src/hooks/pipeline-pulse/useQuickAction.ts:16 (calculate-deal-health) e :21 (dialer-queue-builder) estão na allowlist de deploy.yml:144. Duas ações seguem quebradas. 'refresh-forecast' chama generate-revenue-forecast (linha 27), que está fora da allowlist. 'analyze-recent-calls' envia {batch_recent:true} (linhas 32-33), mas supabase/functions/analyze-conversation/index.ts:46 exige body.transcript com pelo menos 30 caracteres e devolve 400. Ausente: `grep batch_recent supabase/functions/analyze-conversation/index.ts` → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2372 · Real-time Pipeline: sincronização entre múltiplos usuários

- **Tipo:** Hook
- **O que os docs afirmam:** Sincronização automática do pipeline entre múltiplos usuários em tempo real.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:14-14`
- **O que falta:** Assinar postgres_changes de sales no Pipeline invalidando ['pipeline-deals'] e ['pipeline-deals-multi'].
- **Evidência:** sales está em supabase_realtime, mas usePipeline.ts não assina postgres_changes. useSalesRealtime.ts (único listener de 'sales' com invalidação) só é montado em src/pages/Index.tsx e invalida ['sales'], nunca ['pipeline-deals'].| cético: ausente: grep -rniE 'realtime\|channel\|subscribe' em src/pages/Pipeline*.tsx, src/components/pipeline, src/hooks/usePipeline.ts e useMultiplePipelines.ts → 0 resultados. useSalesRealtime (src/hooks/sales/useSalesRealtime.ts:71-74, só INSERT em sales) só é montado em src/pages/Index.tsx:129 e não invalida ['pipeline-deals'] (:56-63). Existe realtime de sales em outras telas (dashboard), não no pipeline.

### F2376 · Buying signals (intent data, news triggers)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta sinais de intenção de compra.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:126`
- **O que falta:** Uma edge function com cron que busque intent/news numa fonte externa e grave em buying_signals, mais uma UI que mostre os sinais por conta.
- **Evidência:** A tabela public.buying_signals existe no banco real com RLS (snapshot tables.md:42; colunas company_id, signal_type, signal_description, source_url, significance_score, occurred_at em tables/public/buying_signals.md:19-26), mas tem 0 linhas (stats.md:345). Nenhum código lê ou grava nela: grep -rnE "from\(['\"]buying_signals" src supabase/functions → 0 resultados. As outras ocorrências de 'buying_signals' são um campo de array da análise de conversa (AnalysisResultCard.tsx:91, conversationHelpers.ts:24), não intent data externo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2379 · G6 Base de empresas / captura LinkedIn via fornecedor externo

- **Tipo:** Integração externa
- **O que os docs afirmam:** Substituível por importação + enrich-lead; custo recorrente e LGPD.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:167`
- **O que falta:** Contratar e configurar um fornecedor externo com base legal LGPD documentada, trocar o 503 pela chamada real e gravar em enriched_company_intelligence.
- **Evidência:** A enrich-lead existe e está na allowlist (deploy.yml:144). É chamada por src/hooks/useLeadEnrichment.ts:31, que é montado em src/components/sdr/RecentProspects.tsx:23,45. Porém é um stub: supabase/functions/enrich-lead/index.ts:34-47 sempre responde 503 'enrichment_provider_not_configured'. A tabela enriched_company_intelligence existe (tables.md:152) com 0 linhas (stats.md:365), e nenhum fornecedor está integrado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2383 · W3.3 Enriquecimento em escala via fornecedor externo

- **Tipo:** Integração externa
- **O que os docs afirmam:** Avaliação de custo e LGPD (G6).
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:204`
- **O que falta:** Um fornecedor real configurado e um processamento em lote (fila ou cron) sobre a enrich-lead.
- **Evidência:** O mesmo stub de F2379: enrich-lead está deployada (deploy.yml:144), mas sempre responde 503 (supabase/functions/enrich-lead/index.ts:34-47). useLeadEnrichment.ts:21-33 é uma mutation para um único leadId, sem lote. Não há cron de enriquecimento: ausente: grep -i enrich contexto/docs/contexto/supabase/cron.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2387 · Detecção de deals estagnados (5+ dias)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Identificação de deals parados há 5+ dias sem atividade.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:79-79; docs/FUNCIONALIDADES_SISTEMA.md:330-331`
- **O que falta:** Agendar create-stagnant-tasks via pg_cron e alinhar o limiar à doc (5 dias) ou corrigir a doc para 14.
- **Evidência:** create-stagnant-tasks (allowlist ACTIVE) + useStagnantTasks.ts + Tarefas.tsx funcionam, mas threshold default real é 14 dias (index.ts:51-58), não '5+' como a doc, e é mutation manual — ausente qualquer entrada 'stagnant' em cron.md (sem agendamento automático).| cético: create-stagnant-tasks está na allowlist (deploy.yml:144), mas o limiar é 14 dias, não 5: create-stagnant-tasks/index.ts:50-57 usa o default 14, a coluna stagnant_threshold_days tem default 14 (tables/public/notification_preferences.md:26) e a tabela tem 0 linhas (stats.md:380), então vale sempre 14. ausente: grep 'stagn' em cron.md → 0, ou seja, só roda por gatilho manual (useCreateStagnantTasks em Tarefas.tsx:5). O AtRiskDealsPanel usa outros limiares (48h e 7 dias, useAtRiskDeals.ts:84,93).

### F2389 · Handoff formal MQL → SQL

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta handoff formal de MQL para SQL.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:89`
- **O que falta:** Passar o lead selecionado ao MQLQualificationForm na página /sdr; gravar o BANT em mql_qualifications; adotar status MQL→SQL explícitos.
- **Evidência:** MQLQualificationForm.tsx existe e é montado (SDRDashboard.tsx:614,392); atualiza sales.status/closer_id e insere notificação 'lead_handoff' (linhas 75-112) — handoff funciona. Mas não usa status explícitos MQL/SQL (só lead/qualified) e a tabela mql_qualifications existe no banco (types.ts:10930) mas está órfã: nenhum código lê/escreve nela.| cético: O handoff funciona só numa das duas montagens: src/components/sdr/SDRDashboard.tsx:392-395 passa saleId e é usado em Index via IntelligenceModule.tsx:99. Achado novo: na rota /sdr (AppRoutes.tsx:256 → src/pages/SDRDashboard.tsx:614) o formulário é montado sem saleId, então handleSave sempre para em toast 'Nenhum lead selecionado' (MQLQualificationForm.tsx:53-58). mql_qualifications tem 0 linhas (stats.md:291), e nenhum código a usa (grep fora de types.ts → 0). Os status gravados são 'qualified'/'lead' (:80), não MQL/SQL.

### F2390 · Monitor de SLA de leads (LeadSLAMonitor + check-lead-sla)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** LeadSLAMonitor exibe SLA; edge check-lead-sla verifica SLA de leads (Service).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:631,1007`
- **O que falta:** Adicionar check-lead-sla à allowlist e ligar o componente ao resultado gravado pela edge.
- **Evidência:** check-lead-sla existe e tem cron ativo a cada 15min (cron.md:44, cron-runs.md 'succeeded'), mas está AUSENTE da allowlist ACTIVE (deploy.yml:144) — o 'succeeded' mede só a chamada SQL, não a function HTTP. LeadSLAMonitor.tsx não chama check-lead-sla; consulta sales/activities/app_config diretamente (linhas 23,32,42).| cético: O cron check-lead-sla-15min existe (cron.md:44, via trigger_internal_edge_job), mas a function check-lead-sla está fora da allowlist ACTIVE (deploy.yml:144), então o cron chama uma function não deployada. LeadSLAMonitor consulta as tabelas diretamente, sem consumir o resultado da edge.

### F2391 · Pontuação de leads (lead-scoring + lead_scores)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Edge lead-scoring (JWT) + useLeadScoring + tabela lead_scores (RLS own or admin).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1011,299,1063`
- **O que falta:** Adicionar lead-scoring à allowlist (ou trocar por outra no limite de 100) e expor o erro em vez de mascará-lo.
- **Evidência:** Fio completo no código: rota /lead-scoring → LeadScoringDashboard → useLeadScoring → edge lead-scoring (upsert em lead_scores, index.ts:214-219). Porém lead-scoring está AUSENTE da allowlist ACTIVE (deploy.yml:144); useLeadScoring.ts:118 mascara o erro com fallback silencioso.| cético: lead-scoring está fora da allowlist (deploy.yml:144); useLeadScoring.ts:111-120 invoca e engole o erro. Correção: lead_scores tem ~900 linhas (stats.md:32), resquício de deploy ou execução anterior, e não 'nunca populada'; com a function fora da allowlist, os scores não são recalculados. PipelineBoard.tsx:174-177 também usa useLeadScores e useCalculateLeadScores, que dependem da mesma edge.

### F2393 · Roteamento automático de leads (/lead-routing)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Superior: /lead-routing, lead_routing_rules, lead_routing_log.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:41`
- **O que falta:** Chamar auto_assign_lead num trigger AFTER INSERT em sales (ou numa edge na criação do lead), gravando em lead_routing_log.
- **Evidência:** Rota /lead-routing com UI de regras/histórico existe, mas a RPC auto_assign_lead (que aplicaria as regras na criação do lead) está órfã: ausente — nenhuma chamada rpc('auto_assign_lead') em src/ ou supabase/, sem trigger em sales, sem entrada em cron.md.| cético: A RPC auto_assign_lead existe no banco (functions.md:92), mas nenhum trigger ou função a chama: grep 'auto_assign_lead' em triggers.md, cron.md e functions/ → só o próprio .sql; no código só aparece num comentário (useLeadAssignment.ts:13). lead_routing_rules tem 3 linhas e lead_routing_log tem 0 (stats.md:288,203): as regras nunca foram aplicadas. A UI /lead-routing (AppRoutes.tsx:541) só lista e alterna regras.

### F2395 · Tarefas geradas automaticamente para deals estagnados aparecem em /tarefas

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Integração entre create-stagnant-tasks e a fila de tarefas.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:193-193`
- **O que falta:** confirmado: geração é só por clique manual em /tarefas, sem agendamento; nada de novo para refutar o veredito do verificador.
- **Evidência:** supabase/functions/create-stagnant-tasks/index.ts:128-141 insere em tasks {title:'Follow-up: <cliente>', task_type:'follow_up', sale_id, due_date:hoje}; .github/workflows/deploy.yml:144 contém create-stagnant-tasks na allowlist ACTIVE; src/hooks/useStagnantTasks.ts:19 invoca a function e invalida ['tasks']; src/pages/Tarefas.tsx:5,14,51,68 monta botão 'Gerar Tarefas de Follow-up' e <TaskQueue/>; src/components/tasks/TaskQueue.tsx:77 usa useTodayTasks; src/hooks/tasks/useTaskQueries.ts:53-58 lê tasks com due_date=hoje; AppRoutes.tsx:287 rota /tarefas; sidebarMenuData.ts:131 menu; tabela tasks com RLS (tables/public/tasks.md:7). Sem agendamento: grep -i stagnant cron.md → 0 resultados; único chamador é o hook da UI.| cético: grep -i stagnant /tmp/.../supabase/cron.md → 0 resultados (nenhum pg_cron chamando create-stagnant-tasks); grep -rn 'useStagnantTasks\|useCreateStagnantTasks' src/ (e…

### F2396 · W2.4 Coletor de visitantes com consentimento

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Alimenta website_visitor_logs (G7).
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:199`
- **O que falta:** nenhuma evidência nova; mantém PARCIAL como no verificador.
- **Evidência:** Tabela existe no banco real: tables/public/website_visitor_logs.md:7-9 (RLS sim, 1 policy SELECT admin/manager, colunas ip_address, company_name, domain, legal_basis, consent_record_id, retention_expires_at); migrations 20261001150100_lgpd_consent_and_anonymization.sql:158-166 e 20261018190000_lgpd_fixes_consent_anonymize.sql:445-464 só adicionam base legal/anonimização. Nenhum escritor: grep website_visitor_logs em src/ e supabase/functions/ (exceto types.ts) → 0 resultados; grep -i visitor em scripts/ public/ → 0; cron.md → 0; no banco só fn_apply_data_retention e anonymize_data_subject referenciam a tabela.| cético: grep -rli 'form_submissions\|landing_pages\|public_form\|web_forms\|captcha\|turnstile\|hcaptcha' src/ supabase/functions/ → 0 resultados; ls tables/public \| grep -iE '^form\|landing\|submission\|captcha' → 0 (tabela website_visitor_logs em si confere, mas sem escritor).

### F2397 · Website visitor identification (de-anonymization)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta identificação de visitantes do site.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:128`
- **O que falta:** nada novo a acrescentar.
- **Evidência:** Tabela website_visitor_logs existe com colunas company_name/domain/ip_address (tables/public/website_visitor_logs.md:19-29), mas nenhum código popula ou resolve empresa: grep -rn website_visitor_logs src/ supabase/functions/ (fora types.ts) → 0; grep -i 'de-anonym\|deanonym\|visitor' src/ supabase/functions/ → 0 resultados. Doc fonte GAPS_CLASSE_MUNDIAL.md:128 declara pendente.| cético: mesmas buscas de F2396 confirmam ausência de script coletor/IP→empresa.

### F5542 · Rota /deal-intelligence (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions analyze-stage-conversion, analyze-win-loss, calculate-committee-coverage, calculate-deal-health, detect-stuck-deals, detect-winloss-at-risk, export-winloss-pdf, extract-committee-from-call, extract-deal-stakeholders, mine-win-loss-patterns, recompute-stage-baselines, winloss-webhook-replay. Status no doc: BLOQUEADO: edge calculate-committee-coverage, extract-deal-stakeholders, recompute-stage-baselines, winloss-webhook-replay indisponível; `NextBestActionPanel.tsx:182` mostra 'raciocínio da IA' inventado quando não há recomendação — correção em #442| Rota /deal-intelligence (AppRoutes.…
- **Fontes:** `docs/prod-readiness.md:153`, `docs/estado/01_FRONTEND_ROTAS.md:136-136`, `docs/API.md:377-377`
- **O que falta:** Publicar recompute-stage-baselines, calculate-committee-coverage, extract-deal-stakeholders e winloss-webhook-replay, ou tirar da UI as ações que dependem delas.
- **Evidência:** A rota está em src/routes/AppRoutes.tsx:703 e o menu em sidebarMenuData.ts:277. Quatro edges chamadas pela árvore estão fora da allowlist (deploy.yml:144). recompute-stage-baselines: useStageVelocity.ts:132, botão em StageBottlenecksChart.tsx:49, e useStageBaselines.ts:42. calculate-committee-coverage: useDealStakeholders.ts:108,126. extract-deal-stakeholders: useDealStakeholders.ts:143. winloss-webhook-replay: useWebhookDeliveries.ts:50. As demais (analyze-stage-conversion, analyze-win-loss, detect-stuck-deals etc.) estão dentro da allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5543 · Rota /fonte-leads (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** UI existe; lead_source_configs com 0 linhas.| Origem dos leads: orgânico, paid, referral. \| Doc declara a rota `/fonte-leads` servida pela página `FonteLeads.tsx` (acesso: Admin/Manager). Fonte de leads. \| Rastreamento de origem dos leads e análise de efetividade por fonte. \| API.md declara a rota `/fonte-leads` renderizando o componente FonteLeads com acesso "admin ou gestor". \| Rota /fonte-leads (AppRoutes.tsx:136) renderiza src/pages/FonteLeads.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=0 (árvore 13 arq.) · somente leitura — nenhuma mutação/persistência na árvore
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:38`, `docs/FUNCIONALIDADES_COMPLETAS.md:201-203`, `docs/DOCUMENTACAO_SISTEMA.md:1669`, `docs/prod-readiness.md:172`, `docs/FUNCIONALIDADES_SISTEMA.md:300-303; docs/FUNCIONALIDADES_SISTEMA.md:495-495`, `docs/API.md:308-308` e mais 1
- **O que falta:** Criar o CRUD de lead_source_configs (orçamento por fonte) para que ROI e custo por lead tenham dado real.
- **Evidência:** A rota tem guarda Manager (src/routes/AppRoutes.tsx:296-302) e está no menu (sidebarMenuData.ts:343). lead_source_configs só é lida, em src/hooks/useLeadSourceAnalysis.ts:80; `grep -rn lead_source_configs src` → só esse select. A tabela tem 0 linhas (stats.md:374), então monthlyBudget e o investimento saem sempre 0 (useLeadSourceAnalysis.ts:124-126).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5544 · Rota /gatilhos-inatividade (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/gatilhos-inatividade` renderizando o componente InactivityTriggers com acesso "admin ou gestor".| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| Configuração de gatilhos de inatividade. \| Rota /gatilhos-inatividade (AppRoutes.tsx:259) renderiza src/pages/InactivityTriggers.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=0 (árvore 7 arq.) · somente leitura — nenhuma mutação/persistência na árvore
- **Fontes:** `docs/API.md:422-422`, `docs/prod-readiness.md:177`, `docs/FUNCIONALIDADES_COMPLETAS.md:226-226`, `docs/estado/01_FRONTEND_ROTAS.md:181-181`
- **O que falta:** Exibir as regras lidas de stage_inactivity_rules em vez da constante, e ligar /admin/regras-inatividade ao menu ou a um link na página.
- **Evidência:** A rota tem guarda Manager (src/routes/AppRoutes.tsx:929-935) e está no menu (sidebarMenuData.ts:334). A seção de regras da página renderiza a constante fixa INACTIVITY_RULES (src/pages/InactivityTriggers.tsx:10,156), e não stage_inactivity_rules (6 linhas, stats.md:167), que é a fonte usada no cálculo (useInactiveDeals.ts:96-99). A tela de edição /admin/regras-inatividade (AppRoutes.tsx:474) não tem link: `grep -rn regras-inatividade src` → só AppRoutes.tsx:474.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5545 · Rota /icp (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions semantic-index-entity. Status no doc: BLOQUEADO: edge semantic-index-entity indisponível| Superior: /icp, icp_parameters, icp_data. \| Definição de ICP por critérios. \| Dados de ICP por cliente em icp_data com ramo_atividade, grupo_nicho, num_colaboradores, capital_social e flag is_icp_match. \| API.md declara a rota `/icp` renderizando o componente ICP com acesso "admin ou gestor". \| Rota /icp (AppRoutes.tsx:135) renderiza src/pages/ICP.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=3 useQuery=4 mut=3 (árvore 22 a…
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:744-747`, `docs/prod-readiness.md:179`, `docs/benchmark/RAMPER_2026-07.md:40`, `docs/FUNCIONALIDADES_COMPLETAS.md:195-197`, `docs/FUNCIONALIDADES_SISTEMA.md:281-285; docs/FUNCIONALIDADES_SISTEMA.md:493-493`, `docs/API.md:307-307` e mais 1
- **O que falta:** Descobrir por que o bitrix24-sync não popula icp_data (exige logs e o segredo do Bitrix) ou permitir criar icp_data na UI; publicar semantic-index-entity.
- **Evidência:** A rota tem guarda Manager (src/routes/AppRoutes.tsx:288-294) e está no menu (sidebarMenuData.ts:341). icp_parameters persiste (useICPConfig.ts:38-56). Porém icp_data tem 0 linhas (stats.md:111), embora o cron 48 bitrix24-sync-hourly rode com status succeeded (cron.md:37; cron-runs.md:270-276) e seja o escritor (bitrix24-sync/index.ts:381,434). A UI só faz update (useICPData.ts:86). A árvore também usa semantic-index-entity (src/hooks/semantic/useIndexEntity.ts:11), que está fora da allowlist de deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3765 · Rota /inactivity-triggers (2 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Existe /inactivity-triggers mas é básica.| Falta página de regras de inatividade (existe /inactivity-triggers mas é básica).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:102`
- **O que falta:** Fazer a página ler e editar as regras reais (stage_inactivity_rules e portfolio_settings.inactivity_threshold_days) usadas por auto-reassign-inactive, em vez de exibir INACTIVITY_RULES fixa.
- **Evidência:** A rota existe com outra URL: /gatilhos-inatividade (src/routes/AppRoutes.tsx:929-932, página InactivityTriggers). Está no menu (src/components/layout/sidebar/sidebarMenuData.ts:334). A página lista a constante fixa INACTIVITY_RULES (src/pages/InactivityTriggers.tsx:10 e :156; src/hooks/useInactiveDeals.ts:17). Ela não lê nem grava portfolio_settings.inactivity_threshold_days, que é o que auto-reassign-inactive consome (supabase/functions/auto-reassign-inactive/index.ts:92 e :122-124).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5546 · Rota /lead-routing (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Motor de roteamento com regras configuráveis.| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| A rota /lead-routing está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado). \| API.md declara a rota `/lead-routing` renderizando o componente LeadRouting com acesso "admin ou gestor". \| Rota /lead-routing (AppRoutes.tsx:182) renderiza src/pages/LeadRoutingPage.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 8 arq.)
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:151-153`, `docs/prod-readiness.md:185`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:351-351`, `docs/estado/01_FRONTEND_ROTAS.md:110-110`
- **O que falta:** CRUD de regras na UI (insert/edição em lead_routing_rules), regras reais cadastradas e auto_assign_lead ligada a um fluxo (trigger, cron ou ação na UI) que popule lead_assignments.
- **Evidência:** Rota com guarda de gestor em src/routes/AppRoutes.tsx:541-544, lazyPages.ts:142 e menu em sidebarMenuData.ts:366. A página src/pages/LeadRoutingPage.tsx:39-41 usa só useRoutingRules, useLeadAssignments e useToggleRoutingRule. As únicas escritas em lead_routing_rules são src/hooks/useLeadRoutingEngine.ts:62-63 (.update({is_active})); não existe insert nem edição de regra. Banco: lead_routing_rules ~0 linhas vivas e 3 mortas (stats.md:288), lead_assignments 0 (stats.md:151). A RPC auto_assign_lead existe (functions/public/auto_assign_lead__0b6752e84136f64e.sql), mas grep -rn auto_assign_lead src supabase/functions só acha o comentário em src/hooks/useLeadAssignment.ts:13. grep auto_assign_lead em triggers.md e cron.md → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5547 · Rota /lead-scoring (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /lead-scoring testada no smoke Playwright (HTTP 200, 0 erros reais).| Tela de lead scoring com anéis de score. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions predictive-scoring-explain. Status no doc: OK \| API.md declara a rota `/lead-scoring` renderizando o componente LeadScoring com acesso "autenticado". \| Rota /lead-scoring (AppRoutes.tsx:147) renderiza src/pages/LeadScoring.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=3 useQuery=2 mut=3 (árvore 12 arq.)
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:47-47`, `docs/FUNCIONALIDADES_COMPLETAS.md:145-147`, `docs/prod-readiness.md:186`, `docs/API.md:319-319`, `docs/estado/01_FRONTEND_ROTAS.md:78-78`
- **O que falta:** Colocar lead-scoring na allowlist; criar policy de INSERT em lead_score_trends (ou gravar via RPC) e tratar o erro; deixar de engolir o erro da edge.
- **Evidência:** Rota em AppRoutes.tsx:343 e menu em sidebarMenuData.ts:156. src/pages/LeadScoring.tsx:13 monta LeadScoringDashboard, que usa useLeadScoring (LeadScoringDashboard.tsx:20). O hook invoca a edge 'lead-scoring' (src/hooks/useLeadScoring.ts:111 e :268), que está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -cx lead-scoring → 0). O erro é engolido em useLeadScoring.ts:118-119. O insert em lead_score_trends (LeadScoringDashboard.tsx:177-179) não checa erro, e a tabela só tem policy SELECT (tables/public/lead_score_trends.md:41-48; policies.md:468), então a RLS nega a escrita. predictive-scoring-explain está na allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5548 · Rota /pipeline (9 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rotas de smoke do checklist.| Marca Pipeline Visual como ✅. \| Paridade: pipelines, pipeline_stages, /pipeline. \| Rota /pipeline testada no smoke Playwright (HTTP 200, 0 erros reais). \| Pipeline visual com arrastar e soltar. \| Pipeline de vendas em Kanban; auditoria cita Pipeline.tsx + PipelineBoard + AtRiskDealsPanel + usePipeline. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions deal-probability, detect-at-risk-deals, predictive-scoring-explain. Status no doc: OK \| Rota /pipeline (AppRoutes.tsx:124) renderiza src/pages/Pipeline.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidên…
- **Fontes:** `docs/DEPLOYMENT.md:92`, `docs/GAPS_CLASSE_MUNDIAL.md:251`, `docs/benchmark/RAMPER_2026-07.md:91`, `docs/reports/QA_ONDA_L_FINAL.md:47-47`, `docs/FUNCIONALIDADES_COMPLETAS.md:137-139`, `docs/FUNCIONALIDADES_SISTEMA.md:70-80; docs/FUNCIONALIDADES_SISTEMA.md:476-476; docs/FEATURE_SUMMARY.md:14-14` e mais 4
- **O que falta:** Deployar lead-scoring (allowlist) ou trocar o recálculo de score do board por uma function deployada.
- **Evidência:** Rota em AppRoutes.tsx:267 e menu em sidebarMenuData.ts:77. src/pages/Pipeline.tsx:2-3,70,114 monta PipelineBoard e AtRiskDealsPanel. O arrastar usa a RPC transition_sale_status (src/hooks/usePipeline.ts:159), que existe (functions/public/transition_sale_status__1dd8748ee402139c.sql). deal-probability, detect-at-risk-deals e predictive-scoring-explain estão na allowlist. Mas o board dispara useCalculateLeadScores (PipelineBoard.tsx:177 e 204-207), que invoca a edge 'lead-scoring' (useLeadScoring.ts:268), fora da allowlist (deploy.yml:144 → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5549 · Rota /sla-tracking (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK| Tela de SLA de leads. \| API.md declara a rota `/sla-tracking` renderizando o componente SLATracking com acesso "admin ou gestor". \| Rota /sla-tracking (AppRoutes.tsx:181) renderiza src/pages/SLATrackingPage.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 10 arq.)
- **Fontes:** `docs/prod-readiness.md:236`, `docs/FUNCIONALIDADES_COMPLETAS.md:157-159`, `docs/API.md:350-350`, `docs/estado/01_FRONTEND_ROTAS.md:109-109`
- **O que falta:** Criar política de SLA pela UI (insert em sla_policies) ou cadastrar as políticas; deployar check-lead-sla (allowlist) para o cron gerar violações.
- **Evidência:** Rota com guarda em AppRoutes.tsx:533-536 e menu em sidebarMenuData.ts:365. Hooks reais em src/hooks/useSLATracking.ts:32,46,88,111. sla_policies só tem .update (useSLATracking.ts:67-68); grep sla_policies em src → só :32 e :67, sem insert. Banco: sla_policies ~0 vivas e 5 mortas (stats.md:165), sla_violations 0 (stats.md:166). O cron 81 check-lead-sla-15min (cron.md:44) chama a edge 'check-lead-sla', que também está fora da allowlist (deploy.yml:144 → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2405 · Migration 20260903000001_enable_rls_leads excluída deliberadamente

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Migration que abriria a tabela leads para qualquer usuário logado ficou de fora do catch-up de propósito.
- **Fontes:** `docs/execucao/catchup-migrations-2026-10-20/README.md:180-181`
- **O que falta:** igual ao apontado: arquivo com policy aberta sobre tabela inexistente ainda não removido/corrigido; versão zerada no ledger não limpa.
- **Evidência:** Decisão registrada em docs/execucao/catchup-migrations-2026-10-20/README.md:30 (ficou de fora de propósito). Porém o arquivo segue inalterado com policy permissiva: supabase/migrations/20260903000001_enable_rls_leads.sql:5-10 (USING true / WITH CHECK true TO authenticated). E a versão ESTÁ no ledger do banco real: migrations.md:609 '20260903000001| enable_rls_leads \| 0 statements' (snapshot migrations/20260903000001_...sql: 'sem statements registrados'). Agravante: tabela public.leads não existe no banco (grep '[public.leads' tables.md → 0; grep 'TABLE.*leads' supabase/schema.sql → 0) — leads vivem em sales (lints.md:598-603 policies 'Closers can view leads'). \| cético: supabase/migrations/20260903000001_enable_rls_leads.sql:1-10 ainda tem ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY + policy USING(true)/WITH CHECK(true) TO authenticated, referenciando tabela leads que não exist…

### F5550 · RLS da tabela client_portfolio (5 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O dicionário nomeia a policy "Admins and managers can delete client_portfolio" na tabela `client_portfolio`; não consta em pg_policies no snapshot real (policies.md). Provavelmente substituída/renomeada por migration de hardening posterior sem que o gerador processe DROP POLICY.| Tabela client_portfolio existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK. \| Doc: migration removeu INSERT próprio mas manteve UPDATE próprio; front atualiza status direto, fora da RPC/auditoria. \| C: 20260827000001:18. \| Doc: migration remove policy que permitia INSERT direto do vendedor na própria client_portfolio; UPDATE/DELETE por RLS permanecem.
- **Fontes:** `docs/DATA_DICTIONARY.md:1695`, `docs/prod-readiness.md:514`, `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:42-44,90`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:390`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:33`
- **O que falta:** Remover ou restringir em produção as policies de UPDATE (e de INSERT, se o hardening exigir) do vendedor, para o status só mudar pela RPC; atualizar o dicionário com o nome real da policy de DELETE.
- **Evidência:** Snapshot tables/public/client_portfolio.md: a policy 'Users can insert own client_portfolio' está ativa (:65-73); 'Users can update own client_portfolio' também está ativa, sem WITH CHECK (:85-93), embora supabase/migrations/20260827000001_harden_webhooks_portfolio_and_idempotency.sql:18 faça o DROP dela. O DELETE se chama 'admin_delete_client_portfolio' (:95-102), não 'Admins and managers can delete client_portfolio'. O front já usa a RPC update_client_portfolio_status (src/hooks/crm/useClientPortfolio.ts:66-67).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5551 · RLS da tabela lead_routing_log (3 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ROTEAMENTO NI.| Doc: policy ainda permite INSERT administrativo direto em lead_routing_log (trilha forjável). \| Tabela lead_routing_log existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:413`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:102`, `docs/prod-readiness.md:630`
- **O que falta:** Trocar a policy de INSERT por uma restrita a service_role (escrita só pelas RPCs de roteamento) e adicionar updated_at, ou registrar exceção.
- **Evidência:** tables/public/lead_routing_log.md:60-68: a policy 'Admins can insert lead_routing_log' (INSERT, authenticated, WITH CHECK is_admin_or_manager(auth.uid())) permite INSERT direto, quando o critério pede escrita só por service_role/RPC. A tabela também não tem updated_at (grep -c updated_at lead_routing_log.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5554 · Colunas integralmente nulas em deal_stage_transitions: transitioned_by

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia deal_stage_transitions: transitioned_by. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Gravar auth.uid() em transitioned_by no trigger ou na RPC transition_sale_status, ou registrar a decisão de deprecar a coluna.
- **Evidência:** A coluna existe, mas o único escritor, o trigger record_sale_stage_transition (functions/public/record_sale_stage_transition__12ae32cb1ec02d01.sql:10 e :21), faz INSERT só de (sale_id, from_stage, to_stage, entered_at). grep -rn transitioned_by em src e supabase/functions (sem types.ts) → 0, e 0 em snapshot functions/. Em docs a coluna só aparece no dicionário e nas auditorias, sem decisão registrada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5555 · Colunas integralmente nulas em deal_stakeholders: evidence_quote, last_interaction_at, linkedin_url, notes

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia deal_stakeholders: evidence_quote, last_interaction_at, linkedin_url, notes. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Deployar extract-deal-stakeholders ou gravar last_interaction_at em outro fluxo, ou deprecar a coluna.
- **Evidência:** linkedin_url e notes são gravados em src/components/deal-intelligence/StakeholderFormDialog.tsx:87-88. evidence_quote é gravado em supabase/functions/extract-committee-from-call/index.ts:218 (edge na allowlist). O único produtor de last_interaction_at é supabase/functions/extract-deal-stakeholders/index.ts:233, que está fora da allowlist (deploy.yml:144 → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5557 · Qualificação MQL em activities (lead_status, mql_qualified_at, qualification_score)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas de MQL sem uso; casam com a tabela morta mql_qualifications.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:207,50`
- **O que falta:** Fluxo de qualificação que grave as três colunas em activities e UI que mostre o status MQL, ou decisão de deprecar.
- **Evidência:** As colunas existem (tables/public/activities.md:30-32). grep -rn 'mql_qualified_at\|qualification_score' em src e supabase/functions (sem types.ts) → 0, e 0 em snapshot functions/. grep lead_status → 0 também. O formulário MQL grava em sales (src/components/sdr/MQLQualificationForm.tsx:77-79), não em activities.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5558 · Tabela deal_risk_signals (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O doc lista deal_risk_signals entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Sinais de risco por deal; calculate_deal_health e get_revenue_forecast também mortas.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:41`, `docs/estado/11_DADOS_BANCO.md:176-176`
- **O que falta:** Escritor (edge, trigger ou cron) e leitor na UI para deal_risk_signals, ou decisão de remover.
- **Evidência:** A tabela existe com RLS (tables.md) e tem 0 linhas (stats.md:191). grep deal_risk_signals em src e supabase/functions → 0, e 0 em snapshot functions/, triggers.md, cron.md e views.md. get_revenue_forecast não existe no banco (ls functions/public| grep get_revenue_forecast → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5560 · Tabela enriched_company_intelligence (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Falta inteligência de empresa. \| O doc lista enriched_company_intelligence entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Enriquecimento persistido planejado; enrich-lead não grava (só contract_test.ts:30/34).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:180-180`, `docs/GAPS_CLASSE_MUNDIAL.md:125`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:49`
- **O que falta:** Persistir o enriquecimento em enriched_company_intelligence e exibi-lo na UI, ou remover a tabela.
- **Evidência:** A tabela existe com RLS e tem 0 linhas (stats.md:365). A única referência no código é supabase/functions/enrich-lead/contract_test.ts:30, um teste que garante que enrich-lead NÃO grava nela. No banco só há triggers de updated_at (triggers.md:144-145); 0 em functions/ e cron.md.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5561 · Tabela lead_assignments (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice B: tabelas public sem linhas no snapshot (grupo L): lead_assignments, lead_churn_risk, lead_detailed_logs, lead_intelligence_metrics, lead_routing_log, lead_routing_rules, lead_score_explanations, lead_score_trends, lead_source_configs, league_history, league_members, leagues, login_alerts, login_attempts. Vazio não significa inútil; várias têm código, migrations ou jobs associados.| Doc: lead_assignments sem unicidade em sale_id; escrita privilegiada direta pode duplicar auditoria; exige reconciliar dados. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:101`, `docs/estado/11_DADOS_BANCO.md:186-186`
- **O que falta:** Ligar auto_assign_lead a um fluxo real e criar UNIQUE(sale_id), ou documentar que o histórico múltiplo é intencional.
- **Evidência:** 0 linhas (stats.md:151). O único leitor é src/hooks/useLeadRoutingEngine.ts:46-47. O único escritor é auto_assign_lead (único .sql em functions/ que cita lead_assignments), sem chamador (grep → só o comentário em src/hooks/useLeadAssignment.ts:13), sem trigger e sem cron. Não há UNIQUE(sale_id): as constraints únicas se resumem a lead_assignments_pkey (id) (tables/public/lead_assignments.md:32,46); idx_lead_assignments_sale não é único.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5563 · Tabela lead_routing_rules (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc: regra seed em lead_routing_rules pode capturar todos os deals; migration não altera dados.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:97`, `docs/estado/11_DADOS_BANCO.md:187-187`
- **O que falta:** UI ou RPC para criar regras e um fluxo que consuma as regras (auto_assign_lead).
- **Evidência:** lead_routing_rules tem ~0 linhas vivas e 3 mortas (stats.md:288): a regra seed sumiu. O código só lê (useLeadRoutingEngine.ts:33) e liga/desliga (useLeadRoutingEngine.ts:62-63); não há insert. O consumidor auto_assign_lead não tem chamador (grep → só src/hooks/useLeadAssignment.ts:13).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5564 · Tabela lead_score_history (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Estado real 2026-11-20: existe no banco (~1,2k).| Censo count(*) real em 2026-08-16: 1.221 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DEAD_TABLES.md:60`, `docs/estado/11_DADOS_BANCO.md:57-57`
- **O que falta:** Deployar a edge lead-scoring para que lead_scores e lead_score_history recebam dado orgânico.
- **Evidência:** O escritor SQL é o trigger trg_lead_scores_history em lead_scores (triggers.md:178), e o consumidor é a RPC get_score_trend (src/hooks/scoring/useScoreTrend.ts:16), usada em LeadScoreExplainCard.tsx:39. Mas o único código que grava em lead_scores é a edge lead-scoring (supabase/functions/lead-scoring/index.ts:213-215, upsert), fora da allowlist (deploy.yml:144 → 0). Não há função SQL que faça INSERT ou UPDATE em lead_scores. As ~1,2k linhas (stats.md:29) não vêm de fluxo vivo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5565 · Tabela lead_scores (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `lead_scores` (pontuação de leads) com RLS: Own or admin.| Censo count(*) real em 2026-08-16: 900 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:64-64`
- **O que falta:** Incluir lead-scoring na allowlist de deploy ou mover a escrita para uma function deployada.
- **Evidência:** A RLS tem 4 policies e há trigger de updated_at (triggers.md:177,179). O único escritor é supabase/functions/lead-scoring/index.ts:213-215 (upsert), fora da allowlist (deploy.yml:144 → 0). Todos os demais acessos são select: src/components/sdr/*, src/hooks/useSDRMetrics.ts:131,290, predictive-scoring-explain/index.ts:140,158 e next-best-action/index.ts:194. As ~900 linhas (stats.md:32) não têm produtor ativo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5566 · Tabela mql_qualifications (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| O dicionário lista a coluna `nurture` (tipo "unqualified_reason TEXT") em `mql_qualifications`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "unqualified_reason TEXT" não é tipo SQL). \| MQLQualificationForm grava em sales; mql_qualifications não tem produtor. DIVERGENTE. \| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: qualificação MQL; sem produtor. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.…
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/DATA_DICTIONARY.md:3748`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:62`, `docs/DEAD_TABLES.md:35`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:50`, `docs/estado/11_DADOS_BANCO.md:190-190`
- **O que falta:** Fazer o MQLQualificationForm gravar em mql_qualifications ou aplicar o drop planejado.
- **Evidência:** A tabela existe com RLS e tem 0 linhas (stats.md:291). grep mql_qualifications em src e supabase/functions → 0. No banco só há triggers de updated_at (triggers.md:185-186); 0 em functions/. O formulário MQL grava em sales (MQLQualificationForm.tsx:77-79). Não é remoção: ls supabase/migrations| grep -iE 'mql\|drop_dead' → 0, e a tabela segue no banco.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5568 · Tabela public.committee_coverage_history criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:172-172`
- **O que falta:** Deployar calculate-committee-coverage para alimentar deal_committee_coverage e, pelo trigger, o histórico.
- **Evidência:** O escritor é o trigger trg_snapshot_committee_coverage em deal_committee_coverage (triggers.md:122; functions/public/snapshot_committee_coverage__12ae32cb1ec02d01.sql). O leitor fica em src/hooks/deal-intelligence/useCommitteeCoverage.ts. Mas o único escritor de deal_committee_coverage é a edge calculate-committee-coverage (index.ts:91), fora da allowlist (deploy.yml:144 → 0), chamada por useCommitteeCoverage.ts:193-194 e por extract-committee-from-call/index.ts:250-251, onde o erro é engolido (:252-254). 0 linhas (stats.md:358).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5570 · Tabela public.deal_committee_coverage criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:176-176`
- **O que falta:** Incluir calculate-committee-coverage na allowlist ou mover a escrita para uma function deployada.
- **Evidência:** Os leitores fazem só select: src/hooks/deal-intelligence/useCommitteeCoverage.ts:48,64,115 e predict-deal-velocity/index.ts:195,356. O único escritor é supabase/functions/calculate-committee-coverage/index.ts:91, fora da allowlist (deploy.yml:144 → 0), invocado pelo botão de recalcular (useCommitteeCoverage.ts:193-194). Não há função SQL que faça INSERT nela. 0 linhas (stats.md:268).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5574 · Tabela public.lead_detailed_logs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:187-187`
- **O que falta:** Enviar created_by no callFeedbackService; em TodaysCadenceTasks gravar o client_id correto e checar o error.
- **Evidência:** (1) src/services/callFeedbackService.ts:15-24 faz insert sem created_by. A coluna não tem default (tables/public/lead_detailed_logs.md:25), e as duas policies de INSERT exigem auth.uid() = created_by (:56, :66), então a RLS rejeita. (2) src/components/cadences/TodaysCadenceTasks.tsx:184-193 grava client_id = prospectCadence.sale_id, mas client_id tem FK para clients(id) (:32), e o error do insert não é lido. 0 linhas (stats.md:287). O leitor existe em src/hooks/cadences/useLeadLogs.ts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5575 · Tabela public.lead_score_trends criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:188-188`
- **O que falta:** Criar policy de INSERT (ou gravar via RPC ou edge) e tratar o erro do insert no dashboard; adicionar updated_at ou registrar exceção.
- **Evidência:** O escritor é src/components/lead-scoring/LeadScoringDashboard.tsx:177-179 (insert sem checar erro). A tabela só tem a policy SELECT 'Allow read for all authenticated users' (tables/public/lead_score_trends.md:41-48; policies.md:468), sem INSERT, então a RLS nega. Não tem updated_at (grep → 0). Os leitores em useLeadScoring.ts:54 e no realtime em LeadScoringDashboard.tsx:34 ficam vazios. 0 linhas (stats.md:424).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5576 · Tabela public.lead_source_configs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:188-188`
- **O que falta:** Falta UI/hook para cadastrar e editar o orçamento mensal por fonte (insert/update em lead_source_configs). Sem isso, investimento e ROI em /fonte-leads saem sempre 0.
- **Evidência:** A tabela existe com RLS e 1 policy (supabase/tables.md:202). O único uso no código é leitura, em src/hooks/useLeadSourceAnalysis.ts:80 (select '*'). O hook está montado em src/pages/FonteLeads.tsx:14, na rota /fonte-leads (src/routes/AppRoutes.tsx:297-300). Nada grava na tabela: grep 'lead_source_configs' em src e supabase/functions, fora types.ts → só :80. Também não há trigger nem cron (grep em triggers.md e cron.md → 0). Sem config, o orçamento cai para 0 (useLeadSourceAnalysis.ts:124).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5577 · Tabela public.pipeline_coverage_recommendations criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:192-192`
- **O que falta:** Falta incluir analyze-pipeline-coverage na allowlist ACTIVE (deploy.yml:144). Falta um gatilho (cron ou botão) e uma tela que leia pipeline_coverage_recommendations.
- **Evidência:** A tabela existe com RLS e 4 policies (supabase/tables.md:235). O único gravador é supabase/functions/analyze-pipeline-coverage/index.ts:283 (insert). Essa function está fora da allowlist: grep -c 'analyze-pipeline-coverage' .github/workflows/deploy.yml → 0. Ela é órfã: codigo/edge-functions.json:585-624 mostra chamada_pelo_front [], chamada_por_sql_ou_cron false, orfa true. Não há cron (grep -ci coverage cron.md → 0). O front não lê a tabela (grep em src, fora types.ts → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5578 · Tabela public.pipeline_stages populada (7 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 7 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:113-113`
- **O que falta:** Falta CRUD (UI e hook) para criar e editar etapas de pipeline. Hoje os dados são só o seed de migration, nada orgânico.
- **Evidência:** A tabela existe com RLS e 6 policies (supabase/tables.md:239). É lida em src/hooks/useMultiplePipelines.ts:54, consumido por src/components/pipeline/PipelineBoard.tsx:76, que é montado em src/pages/Pipeline.tsx:70 (rota /pipeline, AppRoutes.tsx:267). Nada grava nela: grep 'pipeline_stages' em src e supabase/functions, fora types.ts → só :54. Nenhum trigger grava (triggers.md não cita pipeline_stages). As linhas vêm do seed em supabase/migrations/20260416104458_a8fc916a-0907-4aa4-92a7-42a4bf4ed461.sql:65+. A contagem de 7 linhas não é verificável no snapshot.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5579 · Tabela public.pipelines populada (1 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 1 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:142-142`
- **O que falta:** Falta CRUD (UI e hook) para criar e gerenciar pipelines. O único dado é o seed da migration.
- **Evidência:** A tabela existe com RLS e 5 policies (supabase/tables.md:240). É lida em src/hooks/useMultiplePipelines.ts:36, via PipelineBoard.tsx:74, na rota /pipeline (AppRoutes.tsx:267). Nada grava nela: grep "'pipelines'" em src e supabase/functions → só a leitura em :33/:36. O único trigger é set_updated_at (triggers.md:208). Os dados vêm do seed em supabase/migrations/20260416104458_a8fc916a-0907-4aa4-92a7-42a4bf4ed461.sql:58-62.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5581 · View public.v_pipeline_coverage_summary retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:273-273`
- **O que falta:** Falta fazer deploy de analyze-pipeline-coverage (allowlist), agendar a execução (cron) para alimentar pipeline_coverage_snapshots e criar um hook/página que consuma v_pipeline_coverage_summary.
- **Evidência:** A view existe com security_invoker e depende só de pipeline_coverage_snapshots (supabase/views.md:1019-1041). Ninguém a consome: grep 'v_pipeline_coverage_summary' em src e supabase/functions, fora types.ts → 0. A única fonte dos snapshots é supabase/functions/analyze-pipeline-coverage/index.ts:188, function órfã (codigo/edge-functions.json:585-624, orfa true) e fora da allowlist (grep -c em .github/workflows/deploy.yml → 0). Não há cron (grep -ci coverage cron.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2410 · Cenários simulados de roteamento em PostgreSQL 15 isolado (idempotência, concorrência, negação anon)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc lista 8 cenários verificados localmente (repetição manual, troca sem transferência, auto_assign repetido, CAS, concorrência, negação anon).
- **Fontes:** `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:35-46`
- **O que falta:** confirmado: nenhuma suíte SQL reproduz os 8 cenários; apenas checagem de existência de função.
- **Evidência:** Os 8 cenários (CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:37-46) foram 'simulados localmente' e não há suíte correspondente: ls supabase/tests/ → canonical_post_migration_assertions.sql, canonical_role_simulation.sql, db01_default_acl_assertions.sql, quote-to-sale-stress.sql, rls_test_suite.sql, role_helpers_matrix_assertions.sql — nenhum exercita route_unassigned_client_portfolio/auto_assign_lead (grep → 0 nesses arquivos; canonical_post_migration_assertions.sql:23-80 só checa privilégios anon de outras tabelas/RPCs); tests/migrations/canonical_hardening_contract_test.ts:25 só faz regex no texto da migration; src/hooks/useLeadRouting.test.tsx:11,39-93 é unit test com supabase mockado (vi.mock), sem concorrência/idempotência de banco.| cético: supabase/tests/canonical_post_migration_assertions.sql:88-93 só verifica to_regprocedure(...) IS NULL (existência das funções), não exercita idempot…

### F2411 · E2E isolados para UI de roteamento/portfólio, passkeys e estados de pedidos (vazio/erro/detalhe)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: faltam E2E isolados para roteamento/portfólio, passkeys e estados vazio/erro/detalhe de pedidos.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:59`
- **O que falta:** confirmado ausente: nenhum spec isolado cobrindo roteamento/portfólio/passkeys/estados de pedidos.
- **Evidência:** Roteamento: tests/e2e/pages-admin-config.spec.ts:190-197 só smoke 'carrega página /lead-routing' (h1 visível), exige sessão real (test.skip(!HAS_AUTH), helpers/auth.ts:32) — não isolado por mocks. Pedidos: pages-reports-hubs.spec.ts:284-288 só smoke de /acompanhamento-pedidos, sem estados vazio/erro/detalhe. Passkeys: ausente — grep -rli 'passkey\|webauthn' tests/e2e/ → 0 resultados. Nenhum spec lead-routing*/portfolio*/orders* (ls tests/e2e).| cético: tests/e2e/ não tem lead-routing*/portfolio*/orders*/passkey*; tests/e2e/quote-to-sale-order-reuse.spec.ts:1-60 é sobre reuso de order em conversão quote→sale (requer sessão real via HAS_AUTH), não é um spec isolado para estados vazio/erro/detalhe de pedidos nem portfólio/roteamento; grep -rli 'passkey\|webauthn' tests/e2e/ → 0 resultados (não achei nenhum arquivo passkey).

### F3769 · Função de trigger `trigger_recalculate_deal_health`

- **Tipo:** Trigger
- **O que os docs afirmam:** API.md lista a function SQL `trigger_recalculate_deal_health` com última definição em 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:762-762`
- **O que falta:** Migration corrigindo private.trigger_recalculate_deal_health para usar computed_at (ou outro marcador de score desatualizado) em vez de calculated_at; hoje o trigger está anexado mas quebra quando há sale_id.
- **Evidência:** Função existe em private (functions.md:64) e é executada por dois triggers enabled: tr_critical_moment_health em call_critical_moments (triggers.md:58) e tr_competitor_mention_health em competitor_mentions (triggers.md:104); ambas as tabelas têm recording_id (call_critical_moments.md:20, competitor_mentions.md:20). Porém o corpo faz `UPDATE public.deal_health_scores SET calculated_at = now() - interval '1 day'` (functions/private/trigger_recalculate_deal_health__12ae32cb1ec02d01.sql:16-18) e deal_health_scores não tem calculated_at: `grep -n calculated_at tables/public/deal_health_scores.md` → 0 resultados (colunas reais computed_at :26 e updated_at :34). Quando a gravação tem sale_id e existe score, o trigger falha em runtime e aborta o INSERT/UPDATE nas tabelas de origem. Também está em private, não em public como o doc (API.md:762) afirma.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.
