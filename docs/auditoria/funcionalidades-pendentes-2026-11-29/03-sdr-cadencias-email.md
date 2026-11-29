# SDR, cadências, sequências e e-mail

[Voltar ao índice](README.md)

166 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (29)

### F2427 · Account-Based Engagement (orquestração multi-contato por conta)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta orquestrar vários contatos da mesma conta em uma campanha.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:44`
- **O que falta:** criar modelo de múltiplos contatos por conta com regra de pausa cruzada entre eles.
- **Evidência:** ausente: grep -rln "client_contacts" src/ → 0 resultados. AccountBasedEngagement.tsx (rota /engagement/abm) só mostra score agregado/leaderboard (useTopAccounts), sem inscrição multi-contato. useAutoPause.ts:36-52 pausa um único sequence_enrollment por vez (matched_enrollment_id singular), não todos os contatos da conta.| cético: grep -rln "client_contacts" src/ → 0 resultados; src/pages/AccountBasedEngagement.tsx:6,13 usa apenas useTopAccounts(50) (leaderboard agregado), sem inscrição multi-contato; src/hooks/sequences/useAutoPause.ts:13 usa matched_enrollment_id singular (uma inscrição por vez).

### F2428 · Account-based marketing (campanhas por conta)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta campanhas direcionadas por conta.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:82`
- **O que falta:** adicionar segmentação de público por conta nas campanhas de sequences.
- **Evidência:** ausente: grep por 'account_id'/'account.based' em src/components/sequences/SequenceBuilder.tsx e hooks de sequences → 0 resultados; inscrição em sequences é por sale_id/prospect individual (useProspectCadenceMutations.ts:10-14), não por conta.| cético: Nenhuma segmentação por conta encontrada nos hooks de sequences/cadências inspecionados; inscrição é individual via useProspectCadenceMutations.ts (sale_id/prospect).

### F2431 · G5 Configuração de domínio de envio SPF/DKIM em /admin/conexoes

- **Tipo:** Componente
- **O que os docs afirmam:** Não verificado; sem isso envio cai em spam.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:166`
- **O que falta:** criar UI de configuração/verificação de domínio de envio via DNS em /admin/conexoes.
- **Evidência:** ausente: grep -irn "spf\|dkim\|dmarc\|sending_domain" src/ supabase/functions/ → 0 resultados. AdminConexoesPage.tsx (rota /admin/conexoes) não contém menção a SPF/DKIM.| cético: grep -irn "spf\|dkim\|dmarc\|sending_domain" src/ supabase/functions/ → 0 resultados; src/pages/admin/AdminConexoesPage.tsx existe mas sem menção ao tema.

### F2433 · Guia SPF/DKIM/DMARC e warm-up

- **Tipo:** Componente
- **O que os docs afirmam:** Sem SPF/DKIM/DMARC guiado, warm-up, limite diário por remetente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:189`
- **O que falta:** não existe nenhuma UI ou lógica de deliverability/warm-up no repo.
- **Evidência:** ausente: grep -irn "spf\|dkim\|dmarc\|warm.up" src/ supabase/functions/ → 0 resultados relevantes a deliverability/warm-up/limite diário.| cético: Mesmo grep de F2431 (0 resultados) cobre deliverability/warm-up/SPF/DKIM/DMARC — nada encontrado no repo.

### F2434 · Limites de alerta SDR configuráveis (sdr_performance_settings)

- **Tipo:** Componente
- **O que os docs afirmam:** sdr_performance_settings não tem leitor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:65`
- **O que falta:** criar UI que grave em sdr_performance_settings e function de alertas que leia esses limites.
- **Evidência:** Tabela sdr_performance_settings existe no banco (só referenciada em src/integrations/supabase/types.ts:17457, gerado do schema real); ausente: grep -rln "sdr_performance_settings" src/ supabase/functions/ (fora de types.ts) → 0 resultados — nenhuma UI grava e nenhuma function lê.| cético: grep -rln "sdr_performance_settings" src/ supabase/functions/ → só aparece em src/integrations/supabase/types.ts:17457 (tipo gerado do schema); nenhuma UI grava, nenhuma function lê.

### F2437 · Setup guiado de domínio de envio (SPF/DKIM)

- **Tipo:** Componente
- **O que os docs afirmam:** Gap: sem UI de setup de domínio.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:71`
- **O que falta:** criar tela de verificação de DNS SPF/DKIM/DMARC e tabela sending_domains.
- **Evidência:** ausente: grep -irn "spf\|dkim\|dmarc\|sending_domain" src/ supabase/functions/ → 0 resultados; /admin/conexoes não tem tela de verificação de DNS para domínio de envio.| cético: Mesmo grep (0 resultados) de SPF/DKIM/DMARC/sending_domain no repo; /admin/conexoes sem tela correspondente.

### F2438 · Setup guiado de SPF/DKIM/DMARC

- **Tipo:** Componente
- **O que os docs afirmam:** Nada de spf/dkim/dmarc no repo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:52`
- **O que falta:** criar tela em /admin/conexoes que oriente/valide registros SPF/DKIM/DMARC — recurso inexistente.
- **Evidência:** ausente: grep -irn "spf\|dkim\|dmarc" src/ supabase/functions/ → 0 resultados (mesma busca cobre este item, idêntico ao F2431/F2433/F2437), confirmando a afirmação do doc B_funcionalidades_docs.md:52.| cético: Mesmo grep (0 resultados) confirma ausência total de SPF/DKIM/DMARC no código.

### F2441 · UI de remetente e domínio de e-mail

- **Tipo:** Componente
- **O que os docs afirmam:** Sem UI de remetente e domínio.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:193`
- **O que falta:** Criar tela de configuração/verificação de remetente e domínio de e-mail (ex. em /admin/conexoes).
- **Evidência:** ausente: `grep -rni 'remetente.*domínio\|sender.*domain' src` → 0 resultados relevantes. Único campo de remetente é `email_from` em src/pages/AdminAlertasChurn.tsx:333-339, específico de churn, não um cadastro geral de remetente/domínio. src/pages/admin/AdminConexoesPage.tsx e src/components/admin/connections/*.tsx não têm SPF/DKIM/DMARC/sender/domain (só `Bitrix24Tab.tsx:36`, domínio do Bitrix24).| cético: Confirmado: `grep -rni 'email_from\|from_email\|sender' src/pages/admin src/components/admin` → só src/components/admin/InboundReplyLogPanel.tsx:58, que apenas EXIBE `e.from_email` de um log de resposta recebida (read-only), não é tela de cadastro/verificação de remetente/domínio. `grep -rni 'SPF\|DKIM\|DMARC' src/pages/admin/AdminConexoesPage.tsx src/components/admin/connections/*.tsx` → 0 resultados.

### F2444 · Video messages (Loom-style) para prospects

- **Tipo:** Componente
- **O que os docs afirmam:** Falta mensagens de vídeo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:140`
- **O que falta:** Gravação/upload de vídeo com link rastreável, tabela dedicada, UI e storage.
- **Evidência:** ausente: `grep -rni 'video_messages\|video-message\|loom' src supabase` → 0 resultados. Nenhuma tabela `video_messages` nos snapshots de banco.| cético: Confirmado: `grep -rni 'video_messages\|video-message\|loom' src supabase docs/contexto` → 0 resultados; nenhuma tabela com "video" no nome em docs/contexto/supabase/tables/public/*.md (busca própria, 0 resultados).

### F2445 · W2.2 Setup guiado SPF/DKIM/DMARC em /admin/conexoes com verificação automática

- **Tipo:** Componente
- **O que os docs afirmam:** Fecha G5.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:197`
- **O que falta:** Fluxo guiado em /admin/conexoes consultando a API do Resend (Domains) com verificação automática.
- **Evidência:** ausente: src/pages/admin/AdminConexoesPage.tsx e src/components/admin/connections/*.tsx não têm verificação automática de SPF/DKIM/DMARC (`grep -i 'SPF\|DKIM\|DMARC'` → 0). Única menção é manual, no runbook (docs/runbooks/email-transacional.md:42,48: "Resend → Domains — status de verificação DKIM/SPF").| cético: Confirmado: `grep -rni 'SPF\|DKIM\|DMARC' src/pages/admin/AdminConexoesPage.tsx src/components/admin/connections/*.tsx` → 0 resultados; única menção é manual em docs/runbooks/email-transacional.md (texto, não UI).

### F3775 · Agendamento (cron) email-engagement-scorer (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** NÃO INICIADO: nenhuma migration agenda email-engagement-scorer (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes.| email-engagement-scorer é edge batch sem cron e sem auth de cron; roda só por invoke manual no front.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:166`
- **O que falta:** Falta o cron.schedule, via trigger_internal_edge_job, para email-engagement-scorer, com auth de cron no handler e evidência em cron-runs.
- **Evidência:** nenhum job em pg_cron para "email-engagement-scorer" (cron.md, 45 jobs)| cético: Não há job para email-engagement-scorer em cron.md (45 jobs, ids 1-88). A function está na allowlist (deploy.yml:144), mas só é chamada pelo front: src/hooks/engagement/useEmailEngagementScore.ts e src/hooks/useEmailMetrics.ts. inbound-email-webhook/index.ts:32 apenas a cita em comentário. Ausente: grep 'email-engagement-scorer' supabase/migrations → 0 resultados.

### F3776 · Cron pg_cron para auto-enroll-cadence via trigger_internal_edge_job

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** NÃO INICIADO: nenhuma migration agenda auto-enroll-cadence (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`
- **O que falta:** Falta o cron pg_cron para auto-enroll-cadence via trigger_internal_edge_job. Isso pode ser dispensável se os triggers SQL de matrícula forem o caminho oficial; essa decisão não está registrada.
- **Evidência:** nenhum job em pg_cron para "auto-enroll-cadence" (cron.md, 45 jobs)| cético: Não há job auto-enroll-cadence em cron.md. A function está na allowlist (deploy.yml:144), mas só é chamada manualmente por src/components/cadences/EnrollmentRulesDialog.tsx. Existe matrícula automática por trigger SQL, fora da edge: trg_auto_enroll_on_sale (triggers.md:280) e trg_auto_enroll_quote_cadence (triggers.md:228).

### F3777 · Cron pg_cron para engagement-score-recompute via trigger_internal_edge_job

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** NÃO INICIADO: nenhuma migration agenda engagement-score-recompute (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`
- **O que falta:** Falta o cron.schedule para engagement-score-recompute; hoje só existe o disparo manual e o trigger por sinal.
- **Evidência:** nenhum job em pg_cron para "engagement-score-recompute" (cron.md, 45 jobs)| cético: Não há job engagement-score-recompute em cron.md. A edge está na allowlist e só é chamada pelo botão (useEngagementScore.ts:107-110). O recálculo automático é feito pelo trigger trg_recompute_engagement_on_signal em contact_send_time_profile (triggers.md:111), e não por cron.

### F3778 · Cron pg_cron para send-time-optimizer via trigger_internal_edge_job

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** NÃO INICIADO: nenhuma migration agenda send-time-optimizer (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`
- **O que falta:** Falta incluir send-time-optimizer na allowlist e criar o cron.schedule via trigger_internal_edge_job.
- **Evidência:** nenhum job em pg_cron para "send-time-optimizer" (cron.md, 45 jobs)| cético: Não há job send-time-optimizer em cron.md. A function também está fora da allowlist ACTIVE (deploy.yml:144; grep -cx 'send-time-optimizer' → 0), então não roda em produção.

### F3795 · Claim/idempotência persistente para email-bulk-retry (sent_at)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc: duas execuções ainda podem alcançar o mesmo rascunho antes de sent_at; criar claim persistente após reconciliação.
- **Fontes:** `docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:67`
- **O que falta:** Falta um claim atômico (coluna claimed_at, ou RPC com FOR UPDATE SKIP LOCKED) antes do envio em email-bulk-retry.
- **Evidência:** função "retry" ausente do banco real (functions.md)| cético: Não há claim persistente. supabase/functions/email-bulk-retry/index.ts:93-105 lê os rascunhos com .is('sent_at', null) sem reservá-los. O envio acontece em :189-196, e só depois :198-207 grava sent_at. Não há UPDATE ... WHERE claimed_at IS NULL RETURNING nem RPC de claim. Ausente: grep -n 'claim' supabase/functions/email-bulk-retry/index.ts → 0 resultados.

### F3806 · Hook duplicado useSendTimeProfile definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: engagement/ e sequences/ useSendTimeOptimization.ts. sequences/ vence (SendTimeBadge.tsx:4).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:425`
- **O que falta:** hook useSendTimeProfile não existe em nenhum arquivo do repo; artefato citado na doc é inexistente/obsoleto.
- **Evidência:** hook useSendTimeProfile ausente (hooks.json e arquivos src/)| cético: grep -rn "useSendTimeProfile" src/ → 0 resultados; find src -iname "SendTimeBadge*" → 0 resultados. O hook e o arquivo citados em docs/estado/09_HOOKS_SERVICES.md:425 não existem no código atual (esse mesmo doc também erra ao chamar engagement/useSendTimeOptimization.ts de "cópia morta integral", refutado em F3802).

### F3807 · Hook órfão useDeleteStepVariants

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/sequences/useStepVariants.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:180`
- **O que falta:** função useDeleteStepVariants não existe no arquivo citado nem em qualquer outro lugar do src/.
- **Evidência:** hook useDeleteStepVariants ausente (hooks.json e arquivos src/)| cético: src/hooks/sequences/useStepVariants.ts exporta apenas useStepVariants, useStepVariantPerformance, useUpsertStepVariant, useDeclareStepWinner (linhas 24,41,57,95); grep -rn "useDeleteStepVariants" src/ → 0 resultados.

### F3808 · Hook órfão useEnrollmentExecutions

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/sequences/useSequenceEnrollments.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:182`
- **O que falta:** função useEnrollmentExecutions não existe no arquivo citado nem em qualquer outro lugar do src/.
- **Evidência:** hook useEnrollmentExecutions ausente (hooks.json e arquivos src/)| cético: src/hooks/sequences/useSequenceEnrollments.ts exporta apenas useSequenceEnrollments (linha 21); grep -rn "useEnrollmentExecutions" src/ → 0 resultados.

### F3809 · Hook órfão useLogEmailEvent

- **Tipo:** Hook
- **O que os docs afirmam:** Exportado em `src/hooks/useEmailTracking.ts` com zero referência em src/, tests/ e scripts/, inclusive dentro do próprio arquivo (critério rg -w).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:192`
- **O que falta:** função useLogEmailEvent não existe no arquivo citado nem em qualquer outro lugar do src/.
- **Evidência:** hook useLogEmailEvent ausente (hooks.json e arquivos src/)| cético: src/hooks/useEmailTracking.ts exporta apenas useEmailTracking (linha 30) e useEmailTrackingStats (linha 54); grep -rn "useLogEmailEvent" src/ → 0 resultados.

### F2466 · Gmail/Outlook 2-way sync nativo

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta sync bidirecional de e-mail (não só tracking).
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:52`
- **O que falta:** Tudo: OAuth, edge functions de sync, armazenamento de tokens — nenhum artefato existe.
- **Evidência:** ls supabase/functions| grep -iE 'gmail\|outlook' → 0 resultados (nenhuma function gmail-sync/outlook-sync existe). 'channel_credentials' existe (src/hooks/multichannel/useChannelCredentials.ts) mas é só para canais de WhatsApp/multichannel (Twilio/Meta/Z-API/Evolution), não e-mail — confirmado em supabase/migrations/20261013153000_integration_secret_refs.sql:3. \| cético: Confirmado: nenhuma pasta gmail-sync/outlook-sync em supabase/functions (busca não retornou nada); 'channel_credentials' existe mas é de canais multicanal (WhatsApp/Twilio/Meta), não e-mail.

### F2480 · Aquecimento de caixa (warm-up)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** warm-up ausente.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:72`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:53`
- **O que falta:** Tudo — nenhuma rampa automática de volume existe.
- **Evidência:** grep -rli "warm.up\|warmup" src/ supabase/ → 0 resultados em todo o repositório.| cético: Confirmado: nenhuma referência a warm-up/warmup em src/ ou supabase/ (não encontrado em nenhuma busca realizada).

### F2496 · Lead nurturing workflows por comportamento

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta nutrição baseada em comportamento.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:88`
- **O que falta:** Criar o gatilho evento-comportamento → enrollment automático; tabela automation_workflows com regra correspondente.
- **Evidência:** execute-workflow (index.ts:30-60) só é invocado por ação manual autenticada (useAutomationWorkflows.ts:205), sem disparo por evento. workflow-executor (useWorkflows.ts:136) nem está na allowlist ACTIVE. Nenhuma edge function chama execute-workflow/workflow-executor automaticamente a partir de um evento de comportamento (abertura, clique, visita).| cético: Confirmado: src/hooks/automation/useAutomationWorkflows.ts:205 (useExecuteWorkflow) invoca supabase.functions.invoke('execute-workflow') apenas dentro de uma mutation disparada manualmente (ação do usuário), sem qualquer gatilho por evento de comportamento. 'workflow-executor' NÃO está na allowlist ACTIVE (confirmado False, apesar de 'execute-workflow' estar). Nenhum cron ou trigger de banco liga email_tracking_events/visitas a enrollment em cadência.

### F2503 · Retry de e-mail transacional

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Transacional sem retry.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:140`
- **O que falta:** Implementar retry com backoff em send-transactional-email.
- **Evidência:** send-transactional-email/index.ts não tem lógica de retry/backoff (grep sem resultado); falha só retorna erro ao chamador. Existe retry com backoff (decideRetry, _shared/retry-policy.ts) mas apenas para RASCUNHOS EM LOTE (email-bulk-retry/index.ts, cron email-bulk-retry-15min) — fluxo diferente do transacional citado.| cético: Confirmado: grep -rln 'retry-policy' supabase/functions/ retorna apenas email-bulk-send/index.ts, email-bulk-retry/index.ts e o teste _shared/retry-policy.test.ts — send-transactional-email/index.ts NÃO está na lista, confirmando que o retry/backoff (decideRetry, _shared/retry-policy.ts:75) só cobre o fluxo de lote (rascunhos), não o transacional.

### F2507 · W3.2 Fluxos de nutrição declarativos sobre workflow-executor com saved_filters

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Nutrição segmentada por saved_filters.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:203`
- **O que falta:** Toda a integração saved_filters → workflow-executor para nutrição declarativa.
- **Evidência:** Mesma verificação de F2494/F2496: 'saved_filters' não aparece em workflow-executor/index.ts nem execute-workflow/index.ts; workflow-executor nem está na allowlist ACTIVE.| cético: Confirmado: grep -rn 'saved_filters' em workflow-executor/index.ts e execute-workflow/index.ts → 0 resultados; 'workflow-executor' NÃO está na allowlist ACTIVE (confirmado False).

### F2509 · W2.3 Painel de deliverability por sequência

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Entregues/abertos/clicados/bounces/descadastros por sequência.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:198`
- **O que falta:** Construir painel consolidado por sequência (entregues/abertos/clicados/bounces/descadastros).
- **Evidência:** Não há componente/página com as 5 métricas (entregues/abertos/clicados/bounces/descadastros) agregadas POR SEQUÊNCIA. 'deliverability/entregabilidade' não aparece em src/; useEmailMetrics.ts (só usado em EmailMetricsDashboard.tsx) e useEmailTracking.ts não agregam por sequence_id.| cético: Confirmado: grep -rln 'deliverability\\|entregabilidade' em src/ → 0 resultados; os únicos arquivos de métrica de e-mail encontrados são EmailMetricsDashboard.tsx e useEmailMetrics.ts (dashboard genérico), sem agregação por sequence_id.

### F3821 · Tabela auth_users_view (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** NÃO INICIADO: FollowUpTerritoryRules.tsx:61,83; nenhuma migration cria a view.| Doc: 4 relações usadas em .from() sem definição em types.ts nem migrations. \| Doc: `db.from('auth_users_view')` — a view não existe em types.ts nem em migrations; select de vendedor fica vazio ou dá erro. \| FollowUpTerritoryRules consulta auth_users_view, ausente dos tipos gerados e das migrations. \| Relação literal auth_users_view chamada em FollowUpTerritoryRules, mas ausente nos bancos origem e destino. \| `src/components/settings/FollowUpTerritoryRules.tsx:82` (`db.from('auth_users_view').select('id, display_name')`) e `:60` (join `salesperson:auth_users_view(display_name)`); view não existe nas 432 de pu…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:237`, `docs/auditoria/MATRIZ_FORENSE_BANCOS_E_CONTRATOS_2026-08-26.md:282-284`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:20-20`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:238-238`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:212-219`, `docs/estado/09_HOOKS_SERVICES.md:264-273`
- **O que falta:** view auth_users_view nunca foi criada em produção; a chamada ativa no componente quebraria em runtime (erro PostgREST relation not found) — pior que PARCIAL, é bug real no caminho.
- **Evidência:** tabela/view "auth_users_view" ausente do banco real (tables.md, views.md)| cético: grep "auth_users_view" em contexto/supabase/views.md e tables.md → 0 resultados (view não existe no banco real). Código chama ativamente essa relação em src/components/settings/FollowUpTerritoryRules.tsx:61 (join salesperson:auth_users_view) e :83 (db.from('auth_users_view').select(...)).

### F2515 · Smoke test E2E do motor de sequências (W1.1)

- **Tipo:** Teste
- **O que os docs afirmam:** Nenhum teste em tests/ cita sequence-runner, sequence_enrollments ou SequenceBuilder.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:47`
- **O que falta:** Teste E2E (Playwright em tests/e2e/ ou Deno integrado) que cria uma sequence, inscreve em sequence_enrollments, invoca sequence-runner e confirma linhas em sequence_step_executions e outbound_messages.
- **Evidência:** grep -rl 'sequence-runner\|sequence_enrollments\|SequenceBuilder' tests/ → 0 resultados. Em todo o repo, só 3 arquivos citam esses termos em teste: supabase/functions/sequence-runner/integrity_test.ts, send-multichannel-message/authz_test.ts e _shared/cors_lint_test.ts — nenhum é E2E. integrity_test.ts (119 linhas) apenas lê o texto-fonte de index.ts via Deno.readTextFile e faz asserções sobre trechos de código, sem criar sequência, inscrever contato, rodar o runner nem consultar sequence_enrollments/outbound_messages reais. Tabelas sequence_enrollments e outbound_messages existem no banco real (tables/public/sequence_enrollments.md, outbound_messages.md) mas nenhum teste as exercita ponta a ponta.| cético: Ausente: grep -rliE 'sequence-runner\|sequence_enrollments\|SequenceBuilder\|sequence_step_executions\|outbound_messages' tests e2e supabase/tests → 0 arquivos de teste (só aparecem …

### F2518 · W1.1 Smoke test end-to-end do motor de cadência em produção

- **Tipo:** Teste
- **O que os docs afirmam:** Criar sequência → inscrever → rodar sequence-runner → confirmar sequence_step_executions e outbound_messages.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:190`
- **O que falta:** Executar e documentar o smoke test de produção (criar sequência, inscrever, rodar sequence-runner) e confirmar linhas reais em sequence_step_executions e outbound_messages. Hoje as duas estão vazias.
- **Evidência:** grep -rln 'sequence_step_executions' scripts/ supabase/ src/ tests/ só retorna migrations, supabase/schema.sql, src/integrations/supabase/types.ts e código de runtime (sequence-runner/index.ts, webhooks de inbound) — nenhum arquivo de teste/script de smoke test. Não existe script algum (CI, scripts/, docs/) que crie sequência → inscreva → rode sequence-runner → confirme registros reais em sequence_step_executions e outbound_messages em produção.| cético: Não existe script nem teste de smoke: grep em tests, e2e, supabase/tests e scripts por sequence_step_executions/outbound_messages → 0 arquivos de teste. Evidência nova do banco real: stats.md:225 mostra public.sequence_step_executions com 0 linhas e stats.md:152 mostra public.outbound_messages com 0 linhas. Ou seja, nenhuma execução controlada deixou registro em produção, mesmo com o cron sequence-runner-5min ativo (cron.md:40).

### F2519 · Auto-enroll: seed de regra padrão em cadence_enrollment_rules e log

- **Tipo:** Trigger
- **O que os docs afirmam:** NÃO INICIADO: trigger ativo, cadence_enrollment_rules vazia, sem log; nenhuma migration pós-auditoria toca a tabela.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:103`
- **O que falta:** Migration semeando uma regra padrão em cadence_enrollment_rules. Log persistente (tabela ou evento) do caso sem regra, tanto em private.auto_enroll_in_cadence quanto em auto-enroll-cadence/index.ts.
- **Evidência:** Tabela cadence_enrollment_rules existe no banco real, com RLS (2 policies, tables/public/cadence_enrollment_rules.md) mas 0 linhas (stats.md:247 → 'public.cadence_enrollment_rules| 0 \| 32.0 KB \| ...'). grep -rn 'INSERT INTO.*cadence_enrollment_rules' supabase/migrations/ → 0 resultados; todas as migrations que tocam a tabela (20260416, 20260511, 20260513, 20260708) são de antes da auditoria (30/08/2026), nenhuma posterior. O caminho de uso existe (find_matching_cadence_rule RPC + supabase/functions/auto-enroll-cadence/index.ts:84-95, na allowlist ACTIVE de .github/workflows/deploy.yml:144), mas quando nenhuma regra casa (noMatchIds) o código só devolve reason: "no_match" na resposta JSON (index.ts:150) — não grava em nenhuma tabela/log persistente, e não há console.log/console.error nesse caminho (só no catch de erro, linha 164). \| cético: O trigger está ativo: triggers.md:280 (sales…

## Parcial (135)

### F2425 · Salvar limite de rejeição do SDR (SDRAlertHistory)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: "salvar" só mostra toast e não persiste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:52-52`
- **O que falta:** mover persistência para tabela/config real lida por function de alerta no backend, em vez de localStorage por navegador.
- **Evidência:** src/components/sdr/SDRAlertHistory.tsx:188-199 — 'Salvar limite de rejeição' já não é só toast: grava em localStorage.setItem('sdr_rejection_threshold',...) (linha 191). Mas é persistência só no navegador: SDRDashboard.tsx:179-189 lê o mesmo localStorage só para um toast client-side; ausente: grep -rln "sdr_rejection_threshold" supabase/functions/ → 0 resultados — nenhuma function de alerta no backend lê esse limite.| cético: src/components/sdr/SDRAlertHistory.tsx:188-195 grava em localStorage.setItem('sdr_rejection_threshold',...), não apenas toast; grep -rln "sdr_rejection_threshold" src/ supabase/ → só src/components/sdr/SDRAlertHistory.tsx e src/pages/SDRDashboard.tsx (nenhum em supabase/functions/), confirmando que nenhuma function de backend lê o valor.

### F5584 · [SDR] Cadências — teste A/B (SUGERIDO_OU_INICIADO)

- **Tipo:** Componente
- **O que os docs afirmam:** Cadências — teste A/B. UI: src/components/cadences/ABTestDialog.tsx. Hook: useABTests.ts. Edge/Tabela: cadence_ab_tests / cadence_ab_assignments. Linhas no banco: 0 / 0 (ins 0). Quem dispara: usuário. O que falta: Nunca usado
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:259-259`
- **O que falta:** Ligar a inscrição em cadência (auto-enroll-cadence/useEnrollInCadence) a private.assign_cadence_variant gravando em cadence_ab_assignments; sem isso o teste não divide tráfego e get_ab_test_results volta vazio.
- **Evidência:** ABTestDialog montado em src/pages/Cadencias.tsx:12,138,372; src/hooks/cadences/useABTests.ts:36,73-74,97,115 só lê/cria/edita cadence_ab_tests e :50 chama rpc get_ab_test_results (functions.md:205). Ninguém grava cadence_ab_assignments nem chama a função de sorteio: grep -rn "cadence_ab_assignments\\|assign_cadence_variant" src supabase/functions (sem types.ts) → 0 resultados; private.assign_cadence_variant existe sem chamador (functions.md:22, coluna '—').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5587 · [SDR] Email — retry de falhas (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Email — retry de falhas. UI: src/components/email/FailedDraftsCard.tsx, RecoveryRateCard.tsx. Hook: useFailedDrafts.ts. Edge/Tabela: email-bulk-retry (163 l) + trigger trg_email_bulk_drafts_recovery. Linhas no banco: 0. Quem dispara: usuário. O que falta: Trigger de recovery existe e é correto; sem rascunho para recuperar
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:278-278`
- **O que falta:** Trocar o comando do cron 26 para public.trigger_internal_edge_job('email-bulk-retry') (ou enviar X-Cron-Secret/service_role) e confirmar resposta 200 em net._http_response.
- **Evidência:** Caminho manual ok: FailedDraftsCard em src/pages/AdminSupressaoEmails.tsx:40,216; src/hooks/email/useFailedDrafts.ts:84 invoca email-bulk-retry (na allowlist deploy.yml:144); trigger trg_email_bulk_drafts_recovery existe (triggers.md:138). Retry automático quebrado: cron 26 email-bulk-retry-15min (cron.md:23) manda só Content-Type e apikey anon; email-bulk-retry/index.ts:59-85 exige isAuthorizedCronRequest (_shared/cron-request-auth.ts:15-18: service_role ou X-Cron-Secret) ou Bearer de admin/gestor (_shared/auth-client.ts:35-37 lança missing_bearer_token) → 401 a cada execução.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5588 · [SDR] Email — score de engajamento (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Email — score de engajamento. UI: src/pages/EmailEngagementScoring.tsx:14, engagement/EmailScore/*. Hook: useEmailEngagementScore.ts. Edge/Tabela: email-engagement-scorer (145 l) / email_engagement_scores. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: Depende de email_tracking_events (0). Sem cron
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:282-282`
- **O que falta:** Cron (trigger_internal_edge_job('email-engagement-scorer')) ou trigger que recalcule email_engagement_scores quando chegam eventos em email_tracking_events.
- **Evidência:** Rota /engagement/email-scoring em src/routes/AppRoutes.tsx:331-332; src/hooks/engagement/useEmailEngagementScore.ts:48 lê email_engagement_scores e :78 invoca email-engagement-scorer (na allowlist deploy.yml:144). Recálculo só manual: grep -n "email.engagement\\|email_engagement" cron.md → 0 resultados; único trigger em email_tracking_events é trg_email_tracking_to_cadence_intent (triggers.md:143), que não grava score.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3772 · [SDR] Engajamento — score de contato (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Engajamento — score de contato. UI: src/components/engagement/EngagementScoreCard.tsx. Hook: useEngagementScore.ts:50,95,102. Edge/Tabela: engagement-score-recompute (42 l), rpc recompute_engagement_score / contact_engagement_score. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: RPC e edge existem; nunca executados. Sem cron
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:283-283`
- **O que falta:** Não há cron de recálculo: grep engagement cron.md → 0. As tabelas estão vazias (stats.md:89 contact_engagement_score = 0), então a feature nunca rodou em produção. O card descrito no doc não existe mais.
- **Evidência:** O card EngagementScoreCard foi apagado no commit 89aacaff8 (#285, git show --stat: src/components/engagement/EngagementScoreCard.tsx -128). O score continua por outro caminho. src/hooks/engagement/useEngagementScore.ts:49-61 lê contact_engagement_score e engagement_score_history. EngagementBadgeForContact.tsx:14 usa o hook; o badge é montado em SequenceEnrollmentsDrawer.tsx:54, que SequencesPage.tsx:38,125 importa. useRecomputeContactEngagement (useEngagementScore.ts:103-110) invoca engagement-score-recompute, que está na allowlist (deploy.yml:144). Esse hook é usado em EngagementLeaderboardWidget.tsx:19, importado em AnalyticsModule.tsx:9. RPC recompute_engagement_score existe (functions.md:307). contact_engagement_score tem RLS (tables.md:103). Trigger trg_recompute_engagement_on_signal existe (triggers.md:111).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2426 · [SDR] Enriquecimento de lead (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Enriquecimento de lead. UI: —. Hook: useLeadEnrichment.ts:10. Edge/Tabela: enrich-lead (142 l). Linhas no banco: —. Quem dispara: usuário (botão). O que falta: Implementada; sem tabela de destino verificável com dado
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:291-291`
- **O que falta:** integrar provedor de enriquecimento real; hoje a function está desativada por decisão de produto (503) e nada é gravado.
- **Evidência:** Fio completo existe: RecentProspects.tsx usa useLeadEnrichment (src/hooks/sdr/useLeadEnrichment.ts:18-47) que invoca 'enrich-lead' (allowlist ACTIVE, deploy.yml:144). Porém supabase/functions/enrich-lead/index.ts:35-48 retorna sempre 503 'enrichment_provider_not_configured' e não grava nada, por decisão deliberada (comentário linhas 35-39: versão anterior inventava dados e corrompia indicadores); commit 996c70197 'fix(enrichment): bloquear dados simulados (#128)'.| cético: supabase/functions/enrich-lead/index.ts:35-48 lido: retorna sempre 503 'enrichment_provider_not_configured', comentário linhas 35-39 explica desativação deliberada para não corromper indicadores; fio UI→hook→edge existe mas não grava dado.

### F5594 · [SDR] Lead routing (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Lead routing. UI: src/pages/LeadRoutingPage.tsx:25, lead-routing/RoutingRulesPanel.tsx. Hook: useLeadRouting.ts:13,67,100, useLeadRoutingEngine.ts. Edge/Tabela: lead_routing_rules, lead_routing_log, lead_assignments. Linhas no banco: 0 (ins 3/del 3) / 0 / 0. Quem dispara: usuário. O que falta: Regras criadas e apagadas; nenhum roteamento executado
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:292-292`
- **O que falta:** UI para criar/editar regras em lead_routing_rules e chamada de auto_assign_lead (trigger em sales ou ação na tela) que grave lead_assignments/lead_routing_log.
- **Evidência:** /lead-routing usa src/hooks/useLeadRoutingEngine.ts:33 (select regras), :47 (select lead_assignments), :62-63 (update is_active). Não há criação de regra: grep -rn "lead_routing_rules" src supabase/functions (sem types.ts) → só useLeadRoutingEngine.ts:33,62 (nenhum insert/upsert). public.auto_assign_lead existe sem chamador (functions.md:92, coluna '—'); citado só em comentário em src/hooks/useLeadAssignment.ts:13; ausente em cron.md e triggers.md.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5597 · [SDR] Otimização de horário de envio (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Otimização de horário de envio. UI: src/pages/SendTimeOptimization.tsx:16, engagement/SendTime/SendTimeHeatmap.tsx. Hook: useSendTimeOptimization.ts:53,79,136. Edge/Tabela: send-time-optimizer (146 l), schedule-optimal-send (85 l), rpc get_global_send_time_stats / send_time_profiles, contact_send_time_profile. Linhas no banco: 0 / 0 (ins 0). Quem dispara: usuário. O que falta: Perfis nunca calculados; heatmap sem base
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:269-269`
- **O que falta:** Colocar send-time-optimizer e schedule-optimal-send na allowlist de deploy (respeitando o limite de 100) ou mover a lógica para RPC; hoje 'otimizar' e agendar falham em produção e send_time_profiles nunca é calculada.
- **Evidência:** Página src/pages/SendTimeOptimization.tsx:6-10 usa useOptimizeSendTime, que em src/hooks/engagement/useSendTimeOptimization.ts:36 invoca 'send-time-optimizer'; ScheduledSendsPanel/BulkComposerWizard usam src/hooks/sequences/useSendTimeOptimization.ts:67 que invoca 'schedule-optimal-send'. Nenhuma das duas está na allowlist ACTIVE: extraindo deploy.yml:144 (100 nomes) → grep -cx send-time-optimizer = 0, schedule-optimal-send = 0. RPC get_global_send_time_stats existe (functions.md:225). Menu em sidebarMenuData.ts:116.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5598 · [SDR] Playbooks (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** Playbooks. UI: src/pages/Playbooks.tsx:8, playbooks/PlaybooksManager.tsx:23. Hook: usePlaybooks. Edge/Tabela: playbooks, playbook_items, playbook_progress. Linhas no banco: 0 (4/4) / 0 (22/22) / 0. Quem dispara: usuário. O que falta: Seed de 4 playbooks + 22 itens criado e removido
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:300-300`
- **O que falta:** Botão/diálogo 'Novo playbook' ligado a useCreatePlaybook (passar onCreate ao PlaybookEmptyState) ou seed de produção.
- **Evidência:** Rota /playbooks e menu (sidebarMenuData.ts:342); src/components/playbooks/PlaybooksManager.tsx:3 usa usePlaybooks (leitura em src/hooks/playbooks/usePlaybookQueries.ts:38). Criação sem UI: useCreatePlaybook (src/hooks/playbooks/usePlaybookMutations.ts:52) só é reexportado em src/hooks/usePlaybooks.ts:17; grep -rln "\buseCreatePlaybook\b" src --include=*.tsx → 0. PlaybooksManager.tsx:187-191 monta PlaybookEmptyState sem passar onCreate, e o botão só aparece com onCreate (PlaybookEmptyState.tsx:101-103). Tabela playbooks com 0 linhas (seed removido).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5602 · [SDR] SLA de leads (IMPLEMENTADO_PARCIAL)

- **Tipo:** Componente
- **O que os docs afirmam:** SLA de leads. UI: src/pages/SLATrackingPage.tsx. Hook: useSLATracking.ts:76 (rpc check_sla_violations). Edge/Tabela: check-lead-sla (171 l) / sla_policies, sla_violations. Linhas no banco: 0 (ins 5/del 5) / 0. Quem dispara: botão em BackendAutomationMonitor.tsx:68. O que falta: Automação dormente crítica. Políticas apagadas, 0 violações registradas, sem cron. UI declara "Configurável" (AdminSystemStatus.tsx:24)
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:293-293`
- **O que falta:** Deployar check-lead-sla (entrar na allowlist) ou trocar o cron 81 para SELECT public.check_sla_violations(); permitir criar/cadastrar políticas em sla_policies.
- **Evidência:** Tela /sla-tracking (menu sidebarMenuData.ts:365); src/hooks/useSLATracking.ts:32,46,67 (update de política),88 (rpc check_sla_violations, existe em functions.md:122),111. Automação: cron 81 check-lead-sla-15min (cron.md:44) chama trigger_internal_edge_job('check-lead-sla') e o botão src/components/admin/BackendAutomationMonitor.tsx:43 aponta para a mesma função, mas check-lead-sla não está na allowlist ACTIVE (deploy.yml:144 → grep -cx check-lead-sla = 0), logo não roda em produção. useSLATracking só faz update em sla_policies (não insert) e a tabela está vazia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5610 · Componente/tela ApprovalQueue (6 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Grep simples pegava só MOCK_PENDING; leitura achou 15 pontos (dado inventado, toast sem efeito, setTimeout simulando trabalho) corrigidos nas PRs 9b/9c.| ApprovalQueue.tsx usa dados locais e toast de envio/descarte sem backend. \| Doc: `MOCK_PENDING` (Gabriel Medeiros, Juliana Silva) em /cadencias-orcamentos. \| ApprovalQueue com MOCK_PENDING; "aprovada e enviada" sem backend (ApprovalQueue.tsx:54-63). \| MOCK_PENDING (ApprovalQueue.tsx:26,54) e botões que só mostravam toast (CadenceTemplateManager.tsx:117-122,353-401) removidos; estado vazio honesto, pois não existe backend de aprovação de mensagens de cadência (#440). \| NÃO INICIADO: ApprovalQueue.tsx:26,54 MOCK_PENDING; aprovação só loc…
- **Fontes:** `docs/prod-readiness.md:905`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:224-224`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:90-90`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:187`, `docs/prod-readiness.md:941`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:81`
- **O que falta:** Backend que retenha mensagens de passos com cadence_steps.needs_approval, fila lida do banco e ações aprovar/rejeitar que persistam.
- **Evidência:** MOCK_PENDING removido: src/components/sales/cadence/ApprovalQueue.tsx tem 41 linhas, montado em src/pages/QuoteCadencesPage.tsx:33,277 (rota /cadencias-orcamentos, AppRoutes.tsx:284). Mas é só estado vazio fixo: ApprovalQueue.tsx:13-16 declara que não existe backend de aprovação e :31-36 sempre renderiza 'Nenhuma mensagem aguardando aprovação', sem query nem mutation.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5614 · Componente/tela Cadencias (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Cadências de venda / prospecção. UI: src/pages/Cadencias.tsx. Hook/Service: src/hooks/cadences/useCadenceQueries.ts:77,93,109,169. Tabela/Function: cadences, cadence_steps, prospect_cadences, cadence_tasks. Linhas no banco: 0 / 0 / 0 / 0. O que falta: Módulo inteiro (18 hooks, 12 componentes) sem uma única linha em produção| Analytics "Elite" de cadência. UI: src/pages/Cadencias.tsx:344 → EliteCadenceAnalytics.tsx:55. Hook/Service: inline. Tabela/Function: —. Linhas no banco: —. O que falta: efficiencyScore: 88, // Mock score for overall engine — métrica de negócio hardcoded \| Cadências — CRUD. UI: src/pages/Cadencias.tsx:59. Hook: useCadences, useCadenceMutations. Edge/Tabela: tab. cadenc…
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:42-42`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:43-43`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:252-252`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:258-258`, `docs/auditoria_enterprise_v5.md:39`
- **O que falta:** Zero uso real em produção (nenhuma cadência/tarefa viva) apesar do fio UI→hook→tabela→cron estar tecnicamente completo.
- **Evidência:** Fio técnico completo: src/pages/Cadencias.tsx roteada, hooks src/hooks/cadences/useCadenceQueries.ts:77,93,109,169, cron process-cadence-tasks-5min (cron.md:78) ativo e presente na allowlist ACTIVE (.github/workflows/deploy.yml:144). Porém no banco real: public.cadences=0 (stats.md:138, 1 linha morta — criada e apagada), public.cadence_tasks=0 (stats.md:122), public.prospect_cadences=0 (stats.md:93).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5616 · Componente/tela EnrollCadenceDialog (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Cadências — inscrição de prospect. UI: src/components/cadences/EnrollCadenceDialog.tsx. Hook: useProspectCadenceMutations. Edge/Tabela: tab. prospect_cadences. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: Nunca inscreveu ninguém em 3,5 semanas| Doc lista o componente `EnrollCadenceDialog.tsx` — inscrever prospect em cadência. \| Inscrever cliente em cadência sem responsável dava erro de permissão; agora padrão = logado; vendedor vê só a si (#472). \| Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada. \| Doc: UI construída e nunca montada.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:254-254`, `docs/DOCUMENTACAO_SISTEMA.md:371-376`, `docs/prod-readiness.md:975`, `docs/prod-readiness.md:1006`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:95-95`
- **O que falta:** Zero inscrições reais em prospect_cadences, mesmo com o bug de permissão (#472) já corrigido.
- **Evidência:** Fix do bug #472 confirmado no código: src/components/cadences/EnrollCadenceDialog.tsx:48-53 implementa 'padrão = vendedor logado e seletor restrito' (comentário + responsibleId/selectableSalespeople). Mas public.prospect_cadences=0 linhas em produção (stats.md:93).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5617 · Componente/tela QuoteCadencesPage (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Fila de aprovação de mensagens. UI: src/pages/QuoteCadencesPage.tsx:282 → ApprovalQueue.tsx:11,37. Hook/Service: nenhum. Tabela/Function: nenhuma. Linhas no banco: —. O que falta: MOCK_PENDING com 2 leads fictícios ("Gabriel Medeiros", "Juliana Silva"); Aprovar/Rejeitar só faz setQueue local, não persiste nada| Cadências de orçamento (quote). UI: src/pages/QuoteCadencesPage.tsx + 9 comp. em cadences/quote/. Hook: useQuoteCadences.ts:32. Edge/Tabela: reusa prospect_cadences/cadence_tasks. Linhas no banco: 0. Quem dispara: usuário. O que falta: Camada de UI mais rica do módulo, sobre tabelas vazias
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:44-44`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:261-261`
- **O que falta:** Mock de aprovação já corrigido; falta uso real das cadências de orçamento (tabelas ainda vazias em produção).
- **Evidência:** MOCK_PENDING removido do ApprovalQueue, com teste de regressão confirmado em src/components/sales/cadence/ApprovalQueue.test.tsx:28-32 (queryByText('Gabriel Medeiros')/('Juliana Silva') → null). Mas as cadências de orçamento sobre tabelas reais seguem vazias: public.prospect_cadences=0 (stats.md:93), public.cadence_tasks=0 (stats.md:122).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5619 · Componente/tela SDRDashboard (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** SDR — dashboard/métricas. UI: src/pages/SDRDashboard.tsx:77, sdr/SDRDashboard.tsx:95. Hook: useSDRMetrics.ts:78,87,108,129,219,288,348. Edge/Tabela: salespeople, sales, tasks, lead_scores. Linhas no banco: 900 em lead_scores, 2228 em activities. Quem dispara: usuário. O que falta: Funciona sobre dados reais de vendas/tarefas. Único ✅ do domínio| Dashboard SDR exibe progresso das metas de atividades (activity_goals).
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:294-294`, `docs/FUNCIONALIDADES_SISTEMA.md:59-59`
- **O que falta:** Nenhum componente de progresso de metas (activity_goals) no SDRDashboard; o rótulo 'Goals' na seção é apenas texto decorativo, sem widget correspondente.
- **Evidência:** 1ª reivindicação (dashboard sobre dados reais de vendas/tarefas) confirmada. 2ª reivindicação sem artefato: grep 'Goal\|ActivityStats\|DailyActivityRanking\|useActivityGoals' em src/pages/SDRDashboard.tsx → 0 resultados; linha 591 tem só o comentário '/* Intelligence & Goals Row */' sem nenhum widget de progresso; useActivityGoals é usado apenas em src/pages/MetasAtividades.tsx e componentes de activities/arena, nunca no SDRDashboard.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5621 · Componente/tela SequenceBuilder (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Sequências — passos. UI: src/components/sequences/SequenceBuilder.tsx. Hook: useSequenceSteps.ts. Edge/Tabela: sequence_steps. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: Idem| Paridade: SequenceBuilder.tsx + sequence_steps. \| Existe cadência básica; falta sequences multicanal com A/B de copy.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:263-263`, `docs/benchmark/RAMPER_2026-07.md:48`, `docs/GAPS_CLASSE_MUNDIAL.md:40`
- **O que falta:** Zero passos de sequência gravados em produção; builder multicanal com A/B por variante continua ausente.
- **Evidência:** src/components/sequences/SequenceBuilder.tsx e hook useSequenceSteps.ts ligados à tabela certa, mas public.sequence_steps=0 linhas em produção (stats.md:320).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5622 · Componente/tela SequencesPage (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Sequências — CRUD. UI: src/pages/SequencesPage.tsx:20. Hook: useSequences.ts. Edge/Tabela: tab. sequences. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: Nunca foi criada uma sequência| Sequências — inscrição. UI: src/pages/SequencesPage.tsx:67. Hook: useEnrollContacts.ts:14. Edge/Tabela: sequence-enroll (110 l) / sequence_enrollments. Linhas no banco: 0 (ins 0). Quem dispara: usuário. O que falta: Idem \| Sequências — runner. UI: src/pages/SequencesPage.tsx:70,110. Hook: useEnrollContacts.ts:34. Edge/Tabela: sequence-runner (422 l) / sequence_step_executions. Linhas no banco: 0 (ins 0). Quem dispara: clique manual em botão. O que falta: Sem cron. A maior edge function do d…
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:262-262`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:264-264`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:265-265`
- **O que falta:** Zero sequências/inscrições/execuções reais em produção, apesar do runner e do cron estarem corretamente publicados.
- **Evidência:** Fio técnico completo (UI→hook→edge function→tabela) e cron sequence-runner-5min (cron.md:77) ativo e presente na allowlist ACTIVE (deploy.yml:144, 'sequence-runner'). Mas public.sequences=0 (stats.md:321), public.sequence_enrollments=0 (stats.md:162), public.sequence_step_executions=0 (stats.md:225).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5623 · Componente/tela StepVariantsManager (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Sequências — variantes A/B + promoção. UI: src/components/sequences/StepVariantsManager.tsx, ABTestPanel.tsx. Hook: usePromoteWinners.ts:9, useStepVariants.ts. Edge/Tabela: sequence-ab-promote (58 l) / sequence_step_variants, sequence_step_assignments. Linhas no banco: 0 / 0. Quem dispara: usuário. O que falta: Nunca exercitado| Paridade: StepVariantsManager.tsx, sequence_step_variants, sequence-ab-promote, cadence_ab_tests.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:266-266`, `docs/benchmark/RAMPER_2026-07.md:53`
- **O que falta:** Zero variantes A/B testadas/promovidas em produção.
- **Evidência:** Componentes/hooks/edge function existem e apontam para as tabelas certas, mas public.sequence_step_variants=0 e public.cadence_ab_tests=0 (stats.md:319,245).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5624 · Componente/tela TestSDRAlertButton (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** SDR — alertas consecutivos. UI: src/components/sdr/TestSDRAlertButton.tsx:15, sdr/SDRAlertHistory.tsx. Hook: useSDRAlertNotifications.ts. Edge/Tabela: sdr-consecutive-alerts / sdr_alert_configs, sdr_alert_history. Linhas no banco: 0 / 0 (ins 0). Quem dispara: botão "testar". O que falta: UI declara "8h diário" (AdminSystemStatus.tsx:19), cron.job não tem o job. Zero alertas gerados| Doc lista o componente `TestSDRAlertButton.tsx` — botão de teste de alerta SDR.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:296-296`, `docs/DOCUMENTACAO_SISTEMA.md:569-581`
- **O que falta:** Publicar sdr-consecutive-alerts na allowlist ACTIVE do deploy.yml; hoje o cron chama um endpoint não publicado (404) e nenhum alerta é gerado.
- **Evidência:** Cron sdr-consecutive-alerts-daily (0 11 * * *) existe em cron.job (cron.md:82). Confirmado por leitura direta que a string ACTIVE em .github/workflows/deploy.yml:144 não contém 'sdr-consecutive-alerts' — função não publicada em produção. public.sdr_alert_history=0 (stats.md:394).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5625 · Componente/tela TodaysCadenceTasks (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Cadências — tarefas do dia. UI: src/components/cadences/TodaysCadenceTasks.tsx. Hook: useCadenceQueries.ts:169. Edge/Tabela: tab. cadence_tasks. Linhas no banco: 0. Quem dispara: usuário. O que falta: Tela sempre vazia| TodaysCadenceTasks (cadences/TodaysCadenceTasks.tsx): gradient-primary icon, glow button, loading skeletons, pulse badge. \| Doc lista o componente `TodaysCadenceTasks.tsx` — tarefas de cadência do dia.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:256-256`, `docs/DESIGN_SYSTEM.md:733,1137`, `docs/DOCUMENTACAO_SISTEMA.md:371-376`
- **O que falta:** Zero tarefas de cadência reais para exibir; tela sempre vazia.
- **Evidência:** Componente e hook corretos (leem cadence_tasks real), mas public.cadence_tasks=0 linhas em produção (stats.md:122).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5627 · Email Logs Tab

- **Tipo:** Componente
- **O que os docs afirmam:** EmailLogsTab lê email_logs (0).
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:203`
- **O que falta:** Zero logs de e-mail reais para listar.
- **Evidência:** Componente lê a tabela certa (email_logs), mas public.email_logs=0 linhas em produção (stats.md:195).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2429 · Email marketing campaigns (newsletters, drip)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta campanhas de e-mail marketing.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:85`
- **O que falta:** adicionar agendamento e conceito de campanha recorrente/newsletter com opt-out dedicado; hoje é disparo imediato ad-hoc.
- **Evidência:** Existe envio em massa: useBulkComposer.ts chama 'email-composer-bulk' e 'email-bulk-send' (ambas allowlist ACTIVE, deploy.yml:144), grava em email_bulk_jobs (RLS=sim, tables.md:144) e email_bulk_drafts; UI em /engagement/bulk-composer (BulkComposer.tsx) com métricas de enviados/falhas (useBulkComposer.ts:163-180). Mas não há agendamento: ausente: grep "schedule" em useBulkComposer.ts → 0 resultados; envio é imediato para sale_ids escolhidos manualmente, não newsletter/drip recorrente para uma base.| cético: src/hooks/engagement/useBulkComposer.ts:47 chama 'email-composer-bulk', :171 chama 'email-bulk-send' (ambas presentes na allowlist ACTIVE); src/pages/BulkComposer.tsx e src/components/engagement/BulkComposer/BulkComposerWizard.tsx existem; grep -in "schedule" src/hooks/engagement/useBulkComposer.ts → 0 resultados, confirmando ausência de agendamento.

### F5629 · Painel de deliverability por sequência

- **Tipo:** Componente
- **O que os docs afirmam:** Existem InboundReplyLogPanel e EmailMetricsDashboard, sem visão consolidada por sequência.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:55`
- **O que falta:** Painel consolidado de deliverability agrupado por sequência continua ausente; hoje são dois painéis desconectados (log cru + métricas gerais).
- **Evidência:** Confirmado: grep 'sequence_id\|groupBy\|por sequ' em src/components/admin/InboundReplyLogPanel.tsx e src/hooks/sequences/useAutoPause.ts → 0 resultados; o painel (useInboundReplyEvents, InboundReplyLogPanel.tsx:8,19) só lista eventos crus. src/components/analytics/EmailMetricsDashboard.tsx existe separado, sem agregação por sequência.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3774 · UI de remetente/domínio de e-mail

- **Tipo:** Componente
- **O que os docs afirmam:** Sem UI de remetente/domínio.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:140`
- **O que falta:** Falta uma tela geral de remetente e de domínio, com verificação de domínio (DNS/SPF/DKIM). O remetente das campanhas depende da env ou do campo do alerta de churn.
- **Evidência:** Só existe campo de remetente na tela de alertas de churn. src/pages/AdminAlertasChurn.tsx:333-340 tem o campo 'Remetente (From)' (email_from), e a rota está em AppRoutes.tsx:485. Quem consome é send-churn-alert-email/index.ts:93-99. Como fallback do envio em massa, email-bulk-send/index.ts:90-96 e email-bulk-retry/index.ts:141-147 usam a env BULK_EMAIL_FROM ou churn_alert_settings.email_from. AdminAlertasChurn.tsx:327-329 manda configurar o domínio fora do app. Ausente: grep -rn 'SenderDomain\|sender_domain\|email_domain' src → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2442 · UI para sdr-consecutive-alerts: configuração de thresholds pelo gestor

- **Tipo:** Componente
- **O que os docs afirmam:** Falta configuração de thresholds pelo gestor.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:99`
- **O que falta:** Publicar `sdr-consecutive-alerts` na allowlist ACTIVE e configurar RESEND_API_KEY nas Edge Function Secrets.
- **Evidência:** UI real existe: src/components/sdr/SDRAlertHistory.tsx:42-83 lê/grava `notification_preferences.consecutive_days_threshold`, mesma coluna lida por supabase/functions/sdr-consecutive-alerts/index.ts:389-398; montada em src/pages/SDRDashboard.tsx:620 e src/pages/Notificacoes.tsx:339. Porém `sdr-consecutive-alerts` NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144, confirmado por docs/prod-readiness.md:1018 (B1) como função não publicada — não roda em produção mesmo com cron ativo (cron 82, cron.md:45, é fire-and-forget).| cético: Confirmado: UI real em src/components/sdr/SDRAlertHistory.tsx:50-62 (lê `notification_preferences.consecutive_days_threshold`) e :71-82 (grava); mesma coluna lida em supabase/functions/sdr-consecutive-alerts/index.ts:391-397. Montada em src/pages/SDRDashboard.tsx:620 e src/pages/Notificacoes.tsx:339. Porém `sdr-consecutive-alerts` NÃO aparece na al…

### F5632 · Agendamento (cron) process-scheduled-sends (6 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** process-scheduled-sends é órfã: nenhum cron e nenhum chamador.| NÃO INICIADO: nenhuma migration agenda process-scheduled-sends (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes. \| Doc: nenhuma forma de disparo; envios agendados nunca saem. \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Cron / alertas agendados (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados. \| process-scheduled-sends é edge batch sem cron e sem auth de cron; roda só por invoke manual no front. Envios agendados não avançam sozinhos (scheduled_sends tem 0 linhas). \| NÃO INICIADO: 0 refs em src/, migrations, cron.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:116`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:243-243`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:166,170`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:101`
- **O que falta:** Publicar process-scheduled-sends na allowlist ACTIVE do deploy.yml; hoje o cron chama um endpoint não publicado (responde 404 até o deploy).
- **Evidência:** Cron process-scheduled-sends-15min existe em cron.job (cron.md:79) com execuções 'succeeded' (cron-runs.md:313). Confirmado por leitura direta que process-scheduled-sends não está na allowlist ACTIVE de .github/workflows/deploy.yml:144; a própria migration supabase/migrations/20261112224500_fix_agenda_crons_maquina_vendas.sql:19-23 avisa esse risco explicitamente. public.scheduled_sends=0 (stats.md:224).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5633 · Agendamento (cron) sdr-consecutive-alerts (7 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** sdr-consecutive-alerts roda via CRON.| AdminSystemStatus.tsx declara sdr-consecutive-alerts com schedule "8h diário"; cron.job não tem job com esse nome. \| sdr-consecutive-alerts importa isAuthorizedCronRequest/X-Cron-Secret mas não tem cron.schedule nem entrada na allowlist de trigger_internal_edge_job (mig/20261002010000:27-38). Alertas SDR consecutivos nunca disparam. \| sdr-consecutive-alerts em 0 migrations; AdminSystemStatus exibe "8h diário"; só disparo manual. DIVERGENTE. \| sdr-consecutive-alerts sem cron. \| NÃO INICIADO: nenhuma migration agenda sdr-consecutive-alerts (grep cron.schedule/trigger_internal_edge_job = 0); só GH cron-monitoring.yml roda testes. \| Doc: só TestSDRAle…
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:99`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:55-66`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:162`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:64`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:97` e mais 1
- **O que falta:** Publicar sdr-consecutive-alerts na allowlist ACTIVE do deploy.yml; hoje o cron chama um endpoint não publicado.
- **Evidência:** Cron sdr-consecutive-alerts-daily existe em cron.job (cron.md:82) com execuções 'succeeded' (cron-runs.md:340). Confirmado que sdr-consecutive-alerts não está na allowlist ACTIVE de deploy.yml:144 (mesma causa de F5624). public.sdr_alert_history=0 (stats.md:394).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3779 · Envio no horário ótimo: process-scheduled-sends agendado

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** schedule-optimal-send grava scheduled_sends; process-scheduled-sends consome a fila mas não tem cron nem chamador. DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:50`
- **O que falta:** Falta incluir process-scheduled-sends e schedule-optimal-send no deploy (allowlist). Hoje nenhum item de scheduled_sends é despachado. O 'succeeded' do cron só indica que o net.http_post foi enfileirado.
- **Evidência:** O cron existe: cron.md:42 tem o job 79 process-scheduled-sends-15min, '*/15', rodando trigger_internal_edge_job('process-scheduled-sends'). cron-runs.md:313 registra execuções. Porém process-scheduled-sends e schedule-optimal-send estão fora da allowlist de 100 (deploy.yml:144; grep -cw nas 100 entradas → 0 para os dois). Por isso o POST cai numa function não publicada. scheduled_sends tem 0 linhas (stats.md:224).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5636 · Migration 20261112224500 agenda os 12 crons da máquina de vendas (PR #464)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Migration nova com FOREACH ... IN ARRAY e allowlist que preserva os 2 crons ativos, validada 2x em PG16; aberta, aguardando o dono (DDL). Jobs: sequence-runner-5min, process-cadence-tasks-5min, check-lead-sla-15min e outros 9.
- **Fontes:** `docs/prod-readiness.md:970`
- **O que falta:** Publicar (allowlist ACTIVE do deploy.yml) as 7 edge functions cujos jobs já estão agendados mas apontam para endpoints não publicados: process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-reports-runner.
- **Evidência:** Os 12 jobs existem em cron.job (cron.md linhas 77-88: sequence-runner-5min, process-cadence-tasks-5min, process-scheduled-sends-15min, check-quote-expiration-daily, check-lead-sla-15min, sdr-consecutive-alerts-daily, activity-goal-alerts-daily, challenge-expiration-alerts-daily, send-alert-notifications-5min, auto-reassign-inactive-daily, access-denied-alerts-hourly, scheduled-reports-runner-hourly). Confirmado lendo a allowlist ACTIVE em .github/workflows/deploy.yml:144 que 7 das 12 funções associadas NÃO estão publicadas: process-scheduled-sends, check-quote-expiration, check-lead-sla, sdr-consecutive-alerts, challenge-expiration-alerts, send-alert-notifications, scheduled-reports-runner (apenas sequence-runner, process-cadence-tasks, activity-goal-alerts, auto-reassign-inactive e access-denied-alerts estão presentes). A migration supabase/migrations/20261112224500_fix_agenda_crons_ma…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2450 · Runbook de e-mail sem SendGrid (provedor é Resend)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Runbook cita SendGrid, que não é usado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:140`
- **O que falta:** Reescrever o runbook deixando claro que SendGrid só aparece na verificação de assinatura de webhooks inbound, não como provedor de envio.
- **Evidência:** docs/runbooks/email-transacional.md:1,18,30,33,46,54 ainda cita SendGrid como provedor lado a lado com Resend. Código só envia via Resend: `grep api.resend.com supabase/functions` → 6 arquivos; `grep api.sendgrid.com` → 0. SendGrid só aparece em verificação de assinatura de webhook inbound (_shared/webhook-auth.ts).| cético: Confirmado: docs/runbooks/email-transacional.md:1 ("Runbook — Email transacional e bulk (Resend / SendGrid)"), :10, :33, :54 citam SendGrid como provedor/verificação lado a lado com Resend. Código de envio: `grep -rln RESEND_API_KEY supabase/functions` retorna 12 arquivos (11 funções + 1 shared), nenhum usando SendGrid para envio.

### F2452 · Secret de edge RESEND_API_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `RESEND_API_KEY` — API Key do Resend (emails) — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Dono cadastrar RESEND_API_KEY em Supabase → Edge Functions → Secrets.
- **Evidência:** Código lê `Deno.env.get("RESEND_API_KEY")` em 11+ edge functions (ex. access-denied-alerts/index.ts:13). docs/prod-readiness.md:1019 (B2, validação 2026-11-13) registra que o segredo está AUSENTE das Edge Function Secrets do Supabase ("existe só como secret do GitHub Actions, criado em 2026-11-11"), provado por OPTIONS→500 em access-denied-alerts/broadcast-sale-notification (docs/prod-readiness.md:262,286). stats.md:195 mostra `email_logs` com 0 linhas em produção (snapshot 2026-11-20).| cético: Confirmado: `grep -rln RESEND_API_KEY supabase/functions` → 11 funções leem o secret (ex. access-denied-alerts/index.ts:13). docs/prod-readiness.md:1019 (B2) registra que o segredo está ausente das Edge Function Secrets (só existe no GitHub Actions, criado 2026-11-11) — causa marcada como "NÃO VERIFICADO" no próprio doc. Corroborado por dado mais recente (20/11): `public.email_logs` com 0 linhas…

### F2453 · Secret RESEND_API_KEY configurado nas Edge Functions (B2)

- **Tipo:** Doc/config
- **O que os docs afirmam:** access-denied-alerts/index.ts:14 e broadcast-sale-notification/index.ts:10 fazem throw new Error("RESEND_API_KEY is not configured") no topo do módulo → 500 WORKER_ERROR; segredo existe só no GitHub Actions (2026-11-11). Causa NÃO VERIFICADA por log.
- **Fontes:** `docs/prod-readiness.md:1011`
- **O que falta:** Configurar RESEND_API_KEY nas Edge Function Secrets; depois confirmar entrega real via Resend.
- **Evidência:** Confirmado: access-denied-alerts/index.ts:13-14 e broadcast-sale-notification/index.ts:9-10 fazem throw no topo do módulo se RESEND_API_KEY ausente. docs/prod-readiness.md:262,286 registram teste real (OPTIONS→500 WORKER_ERROR) em produção; :1019 atribui a causa ao segredo ausente nas Edge Functions (só existe no GitHub Actions).| cético: Confirmado por leitura direta: access-denied-alerts/index.ts:13-14 e broadcast-sale-notification/index.ts:9-10 fazem `throw new Error('RESEND_API_KEY is not configured')` no topo do módulo. docs/prod-readiness.md:262,286 registram teste real (OPTIONS → 500 WORKER_ERROR) em 2026-11-12/13, e o relatório não foi atualizado desde 14/11 (git log) indicando nenhuma correção registrada depois disso; `email_logs` ainda com 0 linhas em 20/11 (stats.md:195).

### F2454 · Segredo RESEND_API_KEY lido por 9 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Envio de e-mail. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-136`
- **O que falta:** Configurar o segredo em produção (mesma ação de F2452/F2453).
- **Evidência:** `grep -rln RESEND_API_KEY supabase/functions` retorna 11 arquivos de função, próximo da contagem "9" do doc. O segredo está confirmadamente ausente das Edge Function Secrets em produção (docs/prod-readiness.md:1019), então as funções com leitura no topo do módulo quebram (500) e as demais falham funcionalmente ao enviar.| cético: Confirmado: `grep -rln RESEND_API_KEY supabase/functions` retorna 11 arquivos de edge function reais (access-denied-alerts, activity-goal-alerts, broadcast-sale-notification, check-lead-sla, new-device-alert, notify-critical-pattern, sdr-consecutive-alerts, send-alert-notifications, send-password-reset, send-transactional-email, winloss-webhook-health-monitor) além de _shared/alert-escalation.ts e um arquivo de teste — próximo da contagem "9" do doc. Segredo ausente em produção confirmado por docs/prod-readiness.md:1019 e email_logs=0 em 20/11.

### F3782 · Edge function inbound-email-webhook (23 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc aponta ausência de dedupe persistente (webhook-integrity.ts:4-5) e propõe plugar inbound-email-webhook e twilio-call-status em webhook_inbound_dedupe (chave MessageSid).| O config local marca inbound-email-webhook sem JWT (verify_jwt=false). \| Mantêm service_role por não haver sessão de usuário. \| Email — webhook de entrada (bounce/reply). UI: —. Hook: —. Edge/Tabela: inbound-email-webhook (151 l). Linhas no banco: 0. Quem dispara: provedor externo. O que falta: Não está em config.toml → Resend/SendGrid receberiam 401 \| inbound-email-webhook/index.ts:159 chama auto_pause_enrollment, movida para private (mig/20260619143950) sem recriação em public; config.toml não expõe private, então…
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:157,166,576`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:190-190`, `docs/SEC-08_SERVICE_ROLE_AUDIT.md:31`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:281-281`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:97,294`, `docs/benchmark/RAMPER_2026-07.md:68` e mais 17
- **O que falta:** Não dá para verificar se o webhook está cadastrado no painel Resend/SendGrid nem se RESEND_WEBHOOK_SECRET está configurado. inbound_reply_events e email_tracking_events têm 0 linhas (stats.md:150,108). Não invoca sequence-record-reply (ela foi replicada inline em index.ts:372-395).
- **Evidência:** supabase/functions/inbound-email-webhook/index.ts existe; está na allowlist de deploy (.github/workflows/deploy.yml:144); ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: Várias afirmações do doc estão desatualizadas. A function está na allowlist (deploy.yml:144) e tem verify_jwt=false em config.toml:60-61. A assinatura Svix/Resend e SendGrid é verificada em _shared/webhook-auth.ts:362-401 (RESEND_WEBHOOK_SECRET em :390) e chamada em inbound-email-webhook/index.ts:202-209. public.auto_pause_enrollment existe no banco (functions.md:94, grant service_role), então a chamada em index.ts:372 não falha. Tem dedupe por upsert onConflict provider,message_id (index.ts:322-340). Ser "órfã" é esperado num webhook externo.

### F3783 · Edge function process-scheduled-sends (9 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL (14/24 ainda órfãs): process-scheduled-sends segue com 0 chamadores.| 60 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): scheduled_sends(0). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Envios agendados. UI: src/components/engagement/SendTime/ScheduledSendsPanel.tsx. Hook: —. Edge/Tabela: process-scheduled-sends (60 l) / scheduled_sends. Linhas no banco: 0 (ins 0). Quem dispara: NINGUÉM. O que falta: Fila sem consumidor. Função implementada, 0 chamadores, 0 cron \| Catálogo API.md lista a edge function `process-scheduled-sends` na categoria "Cadências / Workflows" com auth "segredo interno (cron/service_role) · verify_jw…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/estado/10_EDGE_FUNCTIONS.md:414-414`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:270-270`, `docs/API.md:95-95`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:199-199`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:145-145` e mais 3
- **O que falta:** Falta incluir process-scheduled-sends na allowlist de deploy (ou removê-la e desligar o cron 79). Hoje o cron dispara a cada 15 min para uma function não publicada.
- **Evidência:** supabase/functions/process-scheduled-sends/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A pré-checagem errou ao dizer "sem chamador em SQL/cron": existe o cron 79 process-scheduled-sends-15min (cron.md:42). O veredito PARCIAL se mantém porque a function está fora da allowlist (deploy.yml:144; grep -cx 'process-scheduled-sends' → 0), então não roda em produção. scheduled_sends tem 0 linhas (stats.md:224).

### F3784 · Edge function schedule-optimal-send (4 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `schedule-optimal-send` na categoria "Cadências / Workflows" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "sale_id, channel, payload, force_now" e resposta "JSON {error, id, scheduled_for}".| supabase/functions/schedule-optimal-send implementada (não é stub). Quem dispara: src/hooks/engagement/useSendTimeOptimization.ts:79. Sem cron. \| 85 linhas; chamador: FE src/hooks/engagement/useSendTimeOptimization.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): scheduled_sends(0). Classificação do doc: PARCIAL. \| supabase/functions/schedule-optimal-send existe no repo (citada em src/: sim); sonda OPTIONS em produção:…
- **Fontes:** `docs/API.md:96-96`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:200-200`, `docs/estado/10_EDGE_FUNCTIONS.md:435-435`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:166-166`, `docs/prod-readiness.md:390`
- **O que falta:** Falta deployar a function (fora da allowlist de 100); o botão do front recebe 404 em produção.
- **Evidência:** supabase/functions/schedule-optimal-send/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/sequences/useSendTimeOptimization.ts| cético: supabase/functions/schedule-optimal-send/index.ts existe e é chamada por src/hooks/sequences/useSendTimeOptimization.ts. O hook é usado em BulkComposerWizard.tsx:30 e ScheduledSendsPanel.tsx:10. Mas está fora da allowlist (deploy.yml:144; grep -cx → 0). scheduled_sends tem 0 linhas (stats.md:224).

### F3785 · Edge function sdr-consecutive-alerts (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `sdr-consecutive-alerts` na categoria "Alertas / Monitoramento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {success, message, error}".| Doc lista a edge function `sdr-consecutive-alerts` (#21) — alertas consecutivos SDR. Auth: Service. \| 480 linhas; chamador: FE src/components/sdr/TestSDRAlertButton.tsx; verify_jwt true (default); tabelas tocadas (linhas em produção): email_logs(0), sdr_alert_history(0). Classificação do doc: PARCIAL. \| supabase/functions/sdr-consecutive-alerts existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 10…
- **Fontes:** `docs/API.md:43-43`, `docs/FUNCIONALIDADES_COMPLETAS.md:686-686`, `docs/FUNCIONALIDADES_SISTEMA.md:529-529; docs/FUNCIONALIDADES_SISTEMA.md:335-335`, `docs/FUNCIONALIDADES_SEM_UI.md:99`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/10_EDGE_FUNCTIONS.md:438-438` e mais 3
- **O que falta:** Falta deployar sdr-consecutive-alerts. Hoje o cron 82 e o botão de teste chamam uma function não publicada.
- **Evidência:** supabase/functions/sdr-consecutive-alerts/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/sdr/TestSDRAlertButton.tsx| cético: Existe o cron 82 sdr-consecutive-alerts-daily, `0 11 * * *` (cron.md:45), além do botão src/components/sdr/TestSDRAlertButton.tsx. Mas a function está fora da allowlist (deploy.yml:144; grep -cx → 0). sdr_alert_history tem 0 linhas (stats.md:394).

### F3786 · Edge function send-time-optimizer (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `send-time-optimizer` na categoria "Cadências / Workflows" com auth "Bearer manual · verify_jwt", método "qualquer", payload "sale_ids, recompute_all" e resposta "JSON {error}".| supabase/functions/send-time-optimizer implementada (não é stub). Quem dispara: src/hooks/engagement/useSendTimeOptimization.ts:53. Sem cron. \| 146 linhas; chamador: FE src/hooks/engagement/useSendTimeOptimization.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): send_time_profiles(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/engagement/useSendTimeOptimization.ts:36. Só SUPABASE_*. \| supabase/functions/send-time-opt…
- **Fontes:** `docs/API.md:97-97`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:201-201`, `docs/estado/10_EDGE_FUNCTIONS.md:450-450`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:181-181`, `docs/prod-readiness.md:405`, `docs/benchmark/RAMPER_2026-07.md:54` e mais 1
- **O que falta:** Falta deployar a function (fora da allowlist) e criar um cron de recálculo.
- **Evidência:** supabase/functions/send-time-optimizer/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/engagement/useSendTimeOptimization.ts| cético: supabase/functions/send-time-optimizer/index.ts existe e é chamada por src/hooks/engagement/useSendTimeOptimization.ts. Está fora da allowlist (deploy.yml:144; grep -cx → 0). Não tem cron (cron.md). send_time_profiles tem 0 linhas (stats.md:398).

### F5648 · Edge function send-transactional-email (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Edges existem.| Catálogo API.md lista a edge function `send-transactional-email` na categoria "Email" com auth "segredo interno (cron/service_role) + JWT do usuário (RLS) + papel admin/gestor · verify_jwt", método "só POST", payload "length, purpose, html, text, to, subject, status, errorCode, requestId, providerMessageId" e resposta "JSON". \| Doc classifica como REAL. Chamador(es): FE hooks/email/useComposeEmail.ts:72; FN process-cadence-tasks:162, send-quote-to-client:179, sequence-runner:630. BULK_EMAIL_FROM, RESEND_API_KEY, UNSUBSCRIBE_SECRET. \| supabase/functions/send-transactional-email existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:140`, `docs/API.md:140-140`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:182-182`, `docs/prod-readiness.md:406`, `docs/runbooks/email-transacional.md:7`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:193` e mais 2
- **O que falta:** Retry com backoff no envio transacional, critério explícito do item. Hoje uma falha do Resend perde o e-mail. send-quote-to-client não está deployada. Não foi possível verificar o secret RESEND_API_KEY.
- **Evidência:** Na allowlist (.github/workflows/deploy.yml:144, grep -cx send-transactional-email → 1); purpose transactional/outreach (supabase/functions/send-transactional-email/index.ts:72-85), rate limit (index.ts:210), opt-out → 409 (index.ts:267). Mas o envio faz uma única chamada fetchWithTrace a api.resend.com (index.ts:272-295) e, se falhar, grava failed e devolve 502 (index.ts:303-309, 322-328), sem nova tentativa. grep -iE 'retry\|attempt\|backoff' em index.ts e _shared/fetch-with-timeout.ts → 0. email-bulk-retry (index.ts:8,189) só reenvia o fluxo bulk via _shared/transactional-email-sender.ts. A chamadora send-quote-to-client está fora da allowlist (grep -cx → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3787 · Edge function sequence-ab-promote (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `sequence-ab-promote` na categoria "Cadências / Workflows" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, ok}".| supabase/functions/sequence-ab-promote implementada (não é stub). Quem dispara: src/hooks/sequences/usePromoteWinners.ts:9 (botão). Sem cron. \| Doc classifica como REAL. Chamador(es): FE hooks/sequences/usePromoteWinners.ts:9. Wrapper de RPC. \| 58 linhas; chamador: FE src/hooks/sequences/usePromoteWinners.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: SUGERIDO_OU_INICIADO (esqueleto). \| supabase/functions/sequence-ab-promote existe no repo…
- **Fontes:** `docs/API.md:98-98`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:192-192`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:183-183`, `docs/estado/10_EDGE_FUNCTIONS.md:451-451`, `docs/prod-readiness.md:407`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:97,294`
- **O que falta:** Falta deployar sequence-ab-promote.
- **Evidência:** supabase/functions/sequence-ab-promote/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/sequences/usePromoteWinners.ts| cético: A afirmação do doc de que a "RPC falha por estar em private" está superada: public.auto_promote_sequence_winners existe (functions.md:95, grant authenticated, service_role). Mesmo assim, sequence-ab-promote está fora da allowlist (deploy.yml:144; grep -cx → 0) e o chamador src/hooks/sequences/usePromoteWinners.ts recebe 404 em produção.

### F3788 · Edge function sequence-enroll (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `sequence-enroll` na categoria "Cadências / Workflows" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "sequence_id, contacts" e resposta "JSON {error, ok, enrolled, skipped_duplicates}".| supabase/functions/sequence-enroll implementada (não é stub). Quem dispara: src/hooks/sequences/useEnrollContacts.ts:14 (ação do usuário). Sem cron. \| 110 linhas; chamador: FE src/hooks/sequences/useEnrollContacts.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): sequence_enrollments(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/sequences/useEnrollContacts.ts:14. Aceita contact_type "lead"…
- **Fontes:** `docs/API.md:99-99`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:190-190`, `docs/estado/10_EDGE_FUNCTIONS.md:452-452`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:184-184`, `docs/prod-readiness.md:408`, `docs/agentes/mapa-do-sistema.md:48` e mais 1
- **O que falta:** Falta deployar sequence-enroll; a matrícula pela UI não funciona em produção.
- **Evidência:** supabase/functions/sequence-enroll/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/sequences/useEnrollContacts.ts| cético: supabase/functions/sequence-enroll/index.ts existe e é chamada por src/hooks/sequences/useEnrollContacts.ts. Está fora da allowlist (deploy.yml:144; grep -cx → 0). sequence_enrollments tem 0 linhas (stats.md:162).

### F3789 · Edge function sequence-record-reply (14 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL (14/24 ainda órfãs): sequence-record-reply segue com 0 chamadores.| Sequências — registro de resposta. UI: —. Hook: —. Edge/Tabela: sequence-record-reply (100 l). Linhas no banco: 0. Quem dispara: NINGUÉM. O que falta: Função órfã: 0 chamadores em src/ e em migrations \| Catálogo API.md lista a edge function `sequence-record-reply` na categoria "Cadências / Workflows" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, ok}". \| supabase/functions/sequence-record-reply implementada (não é stub). Quem dispara: NINGUÉM — 0 referências em src/, 0 em migrations. Sem cron. \| 100 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas t…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:268-268`, `docs/API.md:100-100`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:191-191`, `docs/estado/10_EDGE_FUNCTIONS.md:453-453`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:185-185` e mais 8
- **O que falta:** Falta decidir entre remover a function (a lógica já vive no inbound-email-webhook) ou deployá-la e ligá-la. Hoje é código morto.
- **Evidência:** supabase/functions/sequence-record-reply/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A function está fora da allowlist (deploy.yml:144; grep -cx → 0) e não tem chamador em src/ nem em cron.md. O próprio inbound-email-webhook/index.ts:72-75 registra que ela "não está deployada" e replica a lógica inline: sinal de reply em :86 e :316-327, pausa e replied_at em :372-395.

### F3790 · Edge function whatsapp-inbound-webhook (2 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/whatsapp-inbound-webhook existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO.| Webhook de entrada WhatsApp via Evolution API.
- **Fontes:** `docs/prod-readiness.md:426`, `docs/FEATURE_SUMMARY.md:90-92`
- **O que falta:** Falta deployá-la e cadastrar a URL na Evolution API (painel externo, não verificável).
- **Evidência:** supabase/functions/whatsapp-inbound-webhook/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/whatsapp-inbound-webhook/index.ts existe e tem verify_jwt=false com segredo próprio (config.toml:69-71). Mas está fora da allowlist (deploy.yml:144; grep -cx → 0), então não roda em produção.

### F3791 · Jobs administrativos de e-mail e alerta exigem service role interna ou papel admin

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: jobs administrativos exigem service role interna ou papel administrativo real; cron legado com token anônimo não deve ser reenviado antes da troca de credencial.
- **Fontes:** `docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:18`
- **O que falta:** O critério exige cron.job sem token anônimo, e ele não é cumprido. Falta migrar o job 26 para trigger_internal_edge_job('email-bulk-retry') ou mandar o X-Cron-Secret.
- **Evidência:** As functions rejeitam chamadas sem permissão. email-bulk-retry/index.ts:58-88 aceita isAuthorizedCronRequest, que passa com Authorization service_role (internal-service-auth.ts:44-48) ou X-Cron-Secret (cron-request-auth.ts:11-22). Fora isso, exige admin/gestor e devolve 401/403. send-churn-alert-email/index.ts:24-30 e :66-76 exige is_admin_or_manager. Porém o cron legado 26 email-bulk-retry-15min (cron.md:23) ainda manda só o header 'apikey' anon, sem Authorization e sem X-Cron-Secret, e pelo código cai em 401. Os 'succeeded' em cron-runs.md:146-151 só refletem o net.http_post enfileirado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3792 · Pixel de abertura de e-mail

- **Tipo:** Edge function
- **O que os docs afirmam:** Gap: nenhum produtor de evento de abertura.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:66`
- **O que falta:** Não há function de pixel próprio, que é o critério. A abertura depende do open tracking ativo no Resend e do webhook cadastrado (não verificável). email_tracking_events tem 0 linhas (stats.md:108).
- **Evidência:** Existe produtor de evento de abertura pelo webhook do provedor. _shared/webhook-integrity.ts:86 normaliza 'open'. inbound-email-webhook/index.ts:35 mapeia open para 'opened'. :118-175 (recordEmailTelemetry, chamada em :263) grava email_tracking_events e chama record_engagement_signal (:179). A function está na allowlist. Ausente: ls supabase/functions| grep -i pixel → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3793 · Rastreio de clique (link wrapping/redirect)

- **Tipo:** Edge function
- **O que os docs afirmam:** Gap: nenhum redirecionador implementado.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:67`
- **O que falta:** Não há redirecionador próprio nem reescrita de links no envio, que é o critério. O clique depende do click tracking do Resend e do webhook cadastrado (não verificável). email_tracking_events tem 0 linhas.
- **Evidência:** O clique é registrado pelo webhook do provedor. webhook-integrity.ts:85 normaliza 'click'. inbound-email-webhook/index.ts:35 mapeia click para 'clicked'. :96-103 (extractClickLink) e :157-175 gravam email_tracking_events com o link no metadata. Ausente: ls supabase/functions| grep -iE 'redirect\|click' → só twilio-click-to-call, sem relação.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3794 · Webhook de eventos de entrega do Resend

- **Tipo:** Edge function
- **O que os docs afirmam:** Sem webhook de eventos de entrega do Resend.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:193`
- **O que falta:** delivered não tem status próprio nem atualiza um registro de entrega. Possível bug: o opt-out de bounce usa event.fromEmail (index.ts:334-336), que para Resend vem de data.from, o remetente (webhook-integrity.ts:126), e não de recipientEmail. O cadastro do webhook no painel do Resend não é verificável. inbound_reply_events tem 0 linhas (stats.md:150).
- **Evidência:** O webhook do Resend existe com o nome inbound-email-webhook, na allowlist e com verify_jwt=false (config.toml:60-61). A assinatura é validada com RESEND_WEBHOOK_SECRET (_shared/webhook-auth.ts:390). parseResendEvent fica em webhook-integrity.ts:116-133. Eventos não telemétricos (bounce, complaint, 'other' como delivered) são gravados em inbound_reply_events (index.ts:306-320), e bounce/complaint viram opt-out (:331-344). 'delivered' cai em 'other' (webhook-integrity.ts:92).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2460 · 'Conversão Final' do relatório de cadências não fica sempre 0% (RPC conta só status completed) (#449)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Alterar a CTE `conversions` para considerar todos os WON_SALE_STATUSES e republicar a migration.
- **Evidência:** Confirmado no corpo real da função (functions/public/get_cadence_metrics__dce14589fc8d94bc.sql): CTE `conversions` filtra só `s.status = 'completed'`. src/constants/index.ts:69 mostra `WON_SALE_STATUSES = ['completed','won','closed']` — a RPC ignora 'won' e 'closed'. Índice dedicado `idx_sales_created_at_won` (tables/public/sales.md) indica que 'won' é usado de fato em produção. docs/prod-readiness.md:1006 confirma: severidade baixa, sem correção nesta rodada.| cético: Confirmado lendo o corpo real da função em docs/contexto/.../functions/public/get_cadence_metrics__dce14589fc8d94bc.sql: a CTE `conversions` filtra só `WHERE s.status = 'completed'` (linha correspondente no corpo). src/constants/index.ts:69 mostra `WON_SALE_STATUSES = ['completed', 'won', 'closed']` — a RPC ignora 'won' e 'closed', confirmando a falha #449 registrada em docs/prod-readiness.md:1006.

### F3796 · E-mail em massa e alerta de churn por e-mail (RPC enqueue_email)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc top-7: email-bulk-send, email-bulk-retry, send-churn-alert-email chamam enqueue_email inexistente; campanhas e alertas não saem.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:224-224, 349-349`
- **O que falta:** O critério pede que os e-mails saiam de fato (log), e não há prova disso: email_bulk_drafts tem 0 linhas (stats.md:97), e a chave do Resend não é verificável. O cron 26 de retry usa a apikey anon (cron.md:23) e cai em 401 (ver F3791).
- **Evidência:** O enqueue_email foi substituído pelo envio via Resend. _shared/transactional-email-sender.ts:1-5 diz 'Substitui a RPC enqueue_email'. email-bulk-send/index.ts:125, email-bulk-retry/index.ts:189 e send-churn-alert-email/index.ts:121 chamam sendTransactionalEmail, que vai para send-transactional-email. As quatro functions estão na allowlist (deploy.yml:144). O front chama email-bulk-send em src/hooks/engagement/useBulkComposer.ts:171. grep -rn 'rpc(.enqueue_email' supabase/functions → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3797 · Função SQL/RPC assign_cadence_variant (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Atribuição de variante A/B de cadência movida para private sem chamador.| API.md lista a function SQL `assign_cadence_variant` com última definição em 20260416195006_fefd2801-b414-41e2-842c-1914a9fdb276.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:87`, `docs/API.md:475-475`
- **O que falta:** Nenhum chamador ao matricular contato em cadência com A/B; é código morto. Falta ligá-la ou removê-la.
- **Evidência:** função private.assign_cadence_variant existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: private.assign_cadence_variant existe no banco (functions.md:22). Ausente: grep -rn 'assign_cadence_variant' src supabase/functions → 0 resultados. Também não é referenciada por triggers nem por outras funções (a coluna de uso em functions.md:22 está vazia). cadence_ab_assignments tem 0 linhas (stats.md:179).

### F5652 · Função SQL/RPC auto_promote_sequence_winners (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPC auto_promote_sequence_winners chamada no código e ausente no destino; aparece no código/tipos mas não no catálogo vivo.| API.md lista a function SQL `auto_promote_sequence_winners` com última definição em 20260417171744_c2d3563b-ba1c-4e4a-92ca-dc21d1729a3c.sql, grants "authenticated" e uso no front "—". \| auto_promote_sequence_winners está em private mas sequence-ab-promote/index.ts:42 chama via .rpc().
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:221-229`, `docs/API.md:489-489`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:117`
- **O que falta:** Deployar sequence-ab-promote (incluir na allowlist deploy.yml:144) ou chamar a RPC por outro caminho. Hoje o botão de promover vencedores do ABTestPanel chama uma edge function que não roda em produção.
- **Evidência:** A função existe no banco: wrapper public.auto_promote_sequence_winners (functions.md:95) → private (functions.md:29). Grants authenticated e service_role. Chamador único: supabase/functions/sequence-ab-promote/index.ts:42, invocado por src/hooks/sequences/usePromoteWinners.ts:9, com ABTestPanel montado em src/pages/SequencesPage.tsx:122. sequence-ab-promote está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144, grep -cx sequence-ab-promote → 0) e não tem cron (grep 'ab-promote\|auto_promote' cron.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5657 · Função SQL/RPC is_email_opted_out (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.| API.md lista a function SQL `is_email_opted_out` com última definição em 20260726200015_4da82c03-38f9-4478-b6f8-5ba0e25d9cbe.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:354-354`, `docs/API.md:661-661`
- **O que falta:** REVOKE EXECUTE ON FUNCTION public.is_email_opted_out(text) FROM anon, PUBLIC, ou uma guarda no corpo, mantendo authenticated e service_role. Hoje um anônimo consegue testar se um e-mail está descadastrado.
- **Evidência:** No banco real a função é SECURITY DEFINER com EXECUTE para anon, authenticated e service_role (functions.md:264). O corpo é apenas SELECT EXISTS em email_opt_outs, sem guarda auth.uid() nem has_role (functions/public/is_email_opted_out__38c8c1c19f94b1a8.sql). Tem chamador vivo: is_recipient_opted_out (functions.md:264), usado por supabase/functions/send-multichannel-message/index.ts:293, que está na allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3799 · RPC/função SQL `bulk_update_deal_stages`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `bulk_update_deal_stages` com última definição em 20260104181000_stored_procedures_additional.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:501-501`
- **O que falta:** Nenhum chamador real; é código morto. Falta ligá-lo à ação em massa do pipeline ou removê-lo.
- **Evidência:** função public.bulk_update_deal_stages existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.bulk_update_deal_stages existe no banco (functions.md:104). Ausente: grep -rn 'bulk_update_deal_stages' src supabase/functions → só src/integrations/supabase/types.ts:23855, que é tipo gerado. Não tem chamador em código, cron ou trigger.

### F3800 · RPC/função SQL `get_bulk_job_summary`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `get_bulk_job_summary` com última definição em 20260417172401_58a897ab-98e9-45fb-a275-94c9112b6be4.sql, grants "authenticated" e uso no front "—".
- **Fontes:** `docs/API.md:601-601`
- **O que falta:** Nenhum chamador (por exemplo em src/pages/BulkComposer.tsx ou useBulkComposer); é código morto.
- **Evidência:** função public.get_bulk_job_summary existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.get_bulk_job_summary existe no banco (functions.md:210, grant authenticated). Ausente: grep -rn 'get_bulk_job_summary' src supabase/functions → só src/integrations/supabase/types.ts:24406, que é tipo gerado. Não tem chamador.

### F5674 · RPC/função SQL `pick_step_variant`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `pick_step_variant` com última definição em 20260417004724_5b69c678-9bcb-4757-afa3-c7f08a0bd49c.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:692-692`
- **O que falta:** Revogar EXECUTE de authenticated/PUBLIC (deixar só service_role) ou checar user_owns_sequence_step(_step_id) no corpo; registrar a DDL em supabase/migrations/.
- **Evidência:** Existe no banco: contexto/supabase/functions.md:296, com EXECUTE para 'authenticated, service_role'. O corpo é STABLE SECURITY DEFINER (functions/public/pick_step_variant__ba63996ebc92aead.sql:4) e lê sequence_step_variants só por _step_id, sem checar dono (linhas 9 e 13-14). Isso contorna a RLS da tabela, que exige user_owns_sequence_step(step_id) (policies.md:818). O único chamador é supabase/functions/sequence-runner/index.ts:601, com client service_role (index.ts:190,202-205), e está na allowlist (deploy.yml:144). Nenhum uso no front: grep em src só acha types.ts:24862. O grant a authenticated não é necessário e expõe assunto e corpo de variantes de outros usuários.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5676 · RPC/função SQL `record_outbound_message`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `record_outbound_message` com última definição em 20260417112931_1cd3847f-3cf1-44bb-853f-20cd0066df36.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:709-709`
- **O que falta:** Revogar EXECUTE de authenticated/PUBLIC (só service_role) ou validar _owner_id = auth.uid() no corpo; migration comentada em supabase/migrations/.
- **Evidência:** Existe no banco: functions.md:314, com EXECUTE para 'authenticated, service_role'. É SECURITY DEFINER (functions/public/record_outbound_message__f60c1d306cb22989.sql:4) e faz INSERT em outbound_messages com _owner_id, _enrollment_id e _step_id livres, sem checar auth.uid() (linhas 10-16). O chamador real é supabase/functions/send-multichannel-message/index.ts:380-381 (service_role, index.ts:223; na allowlist). A própria edge chama a RPC de 'privilegiada' e bloqueia referências de cadência vindas do navegador (index.ts:254-261), mas o grant a authenticated permite chamar /rpc/record_outbound_message direto e contornar esse bloqueio.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3801 · Editar estratégia/score mínimo da fila do dialer reprocessa os itens enfileirados (#435)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Ao salvar a estratégia ou o score mínimo, falta disparar o rebuild automático (dialer-queue-builder) ou avisar que os itens enfileirados ficaram desatualizados.
- **Evidência:** O hook existe com outro nome, src/hooks/dialer/usePowerDialer.ts. Em useUpdateQueue (:102-137), editar só faz UPDATE em dialer_queues (:111-118) e invalida o cache, sem chamar dialer-queue-builder. QueueBuilderDialog.tsx:53-59 chama só update.mutateAsync. Não há trigger de rebuild em dialer_queues: triggers.md:133-134 só tem os de updated_at. O rebuild existe apenas manualmente, por useRebuildQueue (usePowerDialer.ts:167-175, invoca dialer-queue-builder, que está na allowlist) e pelo botão em src/pages/PowerDialer.tsx:44,133.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5683 · Hook duplicado useScheduleOptimalSend definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: engagement/useSendTimeOptimization.ts e sequences/useSendTimeOptimization.ts. sequences/ vence (BulkComposerWizard.tsx:18).
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:424`
- **O que falta:** Colocar schedule-optimal-send na allowlist de deploy (trocando por outra, por causa do limite de 100) ou trocar o fluxo por uma function deployada.
- **Evidência:** A duplicata foi resolvida. Só existe uma definição: src/hooks/sequences/useSendTimeOptimization.ts:58. O grep em src não acha definição em src/hooks/engagement/useSendTimeOptimization.ts, embora o arquivo ainda exista, e o único import é BulkComposerWizard.tsx:30. Mas o hook invoca 'schedule-optimal-send' (useSendTimeOptimization.ts:67), que está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -cx schedule-optimal-send na lista extraída de 100 → 0). Em produção a chamada falha; o erro vira toast (linha 79) e é engolido em BulkComposerWizard.tsx:92-94.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5686 · Hook useSDRAlertNotifications.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useSDRAlertNotifications.ts` — alertas SDR.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:583`
- **O que falta:** Adicionar sdr_alert_history à publication supabase_realtime e publicar sdr-consecutive-alerts (allowlist) ou mover a lógica para uma function deployada.
- **Evidência:** O hook existe e é montado em src/components/organisms/LayoutRealtimeEffects.tsx:2,6. Ele assina postgres_changes INSERT em sdr_alert_history (src/hooks/useSDRAlertNotifications.ts:34-42), mas a tabela não está na publication: contexto/supabase/tables/public/sdr_alert_history.md:10 'realtime (publication)| não'. Quem grava na tabela é a edge supabase/functions/sdr-consecutive-alerts, que está fora da allowlist deploy.yml:144 (grep -cx → 0), mesmo com o cron 82 chamando-a (cron.md:45). O alerta nunca chega ao front.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5692 · usePauseCadence/useCancelCadence cancelam cadence_tasks pendentes

- **Tipo:** Hook
- **O que os docs afirmam:** Hooks só mudam prospect_cadences.status, sem cancelar cadence_tasks pendentes.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:600-604`
- **O que falta:** Ao pausar ou cancelar, marcar as cadence_tasks pendentes como paused/cancelled, ou filtrar prospect_cadence.status='active' em useTodaysCadenceTasks.
- **Evidência:** Os hooks só mudam prospect_cadences.status (src/hooks/cadences/useProspectCadenceMutations.ts:54-58 e :117-125). Não há trigger AFTER UPDATE em prospect_cadences: triggers.md:217-219 mostra só updated_at e generate_cadence_tasks no INSERT. Os runners automáticos ignoram as tarefas: claim_pending_cadence_tasks filtra pc.status='active' (linha 16 do .sql) e process-cadence-tasks/index.ts:159-164 também. Assim, a cláusula 'runner ignora' do critério é atendida. Mas as tarefas continuam 'pending' para sempre e aparecem na lista manual: useTodaysCadenceTasks filtra só cadence_tasks.status='pending' (src/hooks/cadences/useCadenceQueries.ts:188), sem olhar prospect_cadence.status, e TodaysCadenceTasks.tsx:79 (montado em Cadencias.tsx:15) mostra ao SDR tarefas de cadências pausadas ou canceladas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5694 · useTriggerSequenceRunner/useEnrollContacts restritos (não disparam runner de qualquer client)

- **Tipo:** Hook
- **O que os docs afirmam:** Qualquer usuário dispara o runner pelo client via useTriggerSequenceRunner/useEnrollContacts.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:606-610`
- **O que falta:** Exigir papel (admin/gestor) ou só o segredo de cron no runner e trocar os botões por ação que só enfileira, ou o dono do negócio aceitar formalmente o 'rodar agora' restrito ao dono.
- **Evidência:** O sequence-runner aceita o cron (isAuthorizedCronJob) ou qualquer JWT de usuário via getUserClient, sem checar papel (supabase/functions/sequence-runner/index.ts:207-210). O risco cai porque, para chamador humano, ele só processa as sequências do próprio dono (index.ts:256). A UI dispara o runner direto, não só enfileira: useTriggerSequenceRunner invoca 'sequence-runner' (src/hooks/sequences/useEnrollContacts.ts:37), com botões em src/pages/SequencesPage.tsx:99 e :162. O cron existe (cron.md:40, sequence-runner-5min), mas não é o único caminho. O critério 'role/segredo ou cron exclusivo; UI só enfileira' não é cumprido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2461 · E-mail transacional: send-transactional-email + email-bulk-send

- **Tipo:** Integração externa
- **O que os docs afirmam:** ARCHITECTURE: e-mail transacional via send-transactional-email e email-bulk-send.
- **Fontes:** `docs/ARCHITECTURE.md:111-111`
- **O que falta:** Configurar RESEND_API_KEY (e confirmar BULK_EMAIL_FROM) nas Edge Function Secrets.
- **Evidência:** Arquitetura deployada: send-transactional-email e email-bulk-send na allowlist ACTIVE (deploy.yml:144); email-bulk-send delega via _shared/transactional-email-sender.ts:15-18. Porém send-transactional-email/index.ts:233-240 retorna 503 `email_provider_not_configured` sem RESEND_API_KEY/BULK_EMAIL_FROM, e docs/prod-readiness.md:1019 (B2) confirma o segredo ausente em produção. `email_logs` com 0 linhas no snapshot de 2026-11-20 (stats.md:195) — nenhum envio registrado.| cético: Confirmado: `send-transactional-email` e `email-bulk-send` estão na allowlist ACTIVE (deploy.yml:144, string inspecionada por mim). supabase/functions/send-transactional-email/index.ts:233-240 retorna 503 `email_provider_not_configured` quando falta `RESEND_API_KEY`/`BULK_EMAIL_FROM` — segredo ausente confirmado em docs/prod-readiness.md:1019 e `email_logs` com 0 linhas em stats.md:195 (snapshot 20/11), indicando …

### F2462 · E-mails transacionais via Resend

- **Tipo:** Integração externa
- **O que os docs afirmam:** RESEND_API_KEY configurado para envio de e-mails (reset de senha, alertas).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1696,1019`
- **O que falta:** Adicionar `send-password-reset` à allowlist ACTIVE e configurar RESEND_API_KEY nas Edge Function Secrets.
- **Evidência:** send-password-reset/index.ts:29 lê RESEND_API_KEY e é chamada de src/components/security/PasswordResetApproval.tsx:84, mas `send-password-reset` NÃO está na allowlist ACTIVE (deploy.yml:144) — não publicada, chamada do front recebe 404. Sem INSERT em `email_logs` nesse arquivo. `email_logs` com 0 linhas em produção (stats.md:195).| cético: Confirmado: `grep -c send-password-reset .github/workflows/deploy.yml` → 0 (nome ausente da allowlist ACTIVE que inspecionei integralmente em deploy.yml:144); função existe em supabase/functions/send-password-reset/ e é chamada de src/components/security/PasswordResetApproval.tsx:84. `email_logs` com 0 linhas em stats.md:195.

### F2464 · Edge function inbound-email-webhook sem functions.invoke literal no front

- **Tipo:** Integração externa
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Webhook de entrada (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Mesmo apontado pelo verificador: configurar o provedor externo (Resend) para de fato chamar a function; hoje deployada mas sem chamadas reais registradas.
- **Evidência:** grep -rn "inbound-email-webhook" src/ → 0 resultados (confirma: nenhum invoke literal no front, é webhook real). Function está deployada: .github/workflows/deploy.yml:144 lista 'inbound-email-webhook' no array ACTIVE. Mas nunca recebeu chamada externa real: docs/contexto/supabase/stats.md:47 webhook_inbound_dedupe=0 linhas; stats.md:108 email_tracking_events=0 linhas.| cético: Confirmado: grep -rn "inbound-email-webhook" src/ → 0. deploy.yml:144 lista 'inbound-email-webhook' no array ACTIVE (deployada). stats.md linhas 47 e 108 confirmam webhook_inbound_dedupe=0 e email_tracking_events=0.

### F2465 · Edge function sequence-record-reply sem functions.invoke literal no front

- **Tipo:** Integração externa
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Webhook de entrada (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Liberar vaga no limite de 100 functions e adicionar 'sequence-record-reply' à allowlist (deploy.yml:144).
- **Evidência:** grep -rn "sequence-record-reply" src/ → 0 resultados. A própria function inbound-email-webhook/index.ts:72-74 documenta: "a function sequence-record-reply, que faria isso, não está deployada (teto de 100 functions do plano)". Confirmado: 'sequence-record-reply' NÃO consta no array ACTIVE de .github/workflows/deploy.yml:144.| cético: Confirmado: 'sequence-record-reply' NÃO consta na allowlist ACTIVE de deploy.yml:144 (ausente da string). supabase/functions/inbound-email-webhook/index.ts:72-74 documenta literalmente: 'a function sequence-record-reply, que faria isso, não está deployada (teto de 100 functions do plano)'.

### F2469 · inbound-email-webhook v5 registra clique/abertura; falta ligar tracking na Resend

- **Tipo:** Integração externa
- **O que os docs afirmam:** Function na versão 5 com registro de email.clicked/email.opened; falta configurar tracking de clique do domínio e assinatura dos eventos no painel da Resend.
- **Fontes:** `docs/agentes/veredicto-branches-vivas-261117.md:134-136`
- **O que falta:** Configuração manual no painel Resend (tracking de clique + assinatura de eventos), como já apontado.
- **Evidência:** Código trata os eventos: inbound-email-webhook/index.ts:35 `TRACKING_EVENT_TYPE = { open: 'opened', click: 'clicked' }`, linhas 125,157,164 processam e gravam em email_tracking_events. Porém nenhum evento real chegou: stats.md:108 email_tracking_events=0 linhas. docs/agentes/veredicto-branches-vivas-261117.md:134-136 confirma: falta ligar no painel da Resend o tracking de clique do domínio e a assinatura dos eventos — "não há MCP nem API pública para isso".| cético: Código trata eventos (confirmado por leitura do index.ts e por contagem 0 em stats.md:108 email_tracking_events). Falta ação fora do repo (painel Resend) — não verificável via MCP.

### F2470 · Integração de e-mail com log automático de provedores

- **Tipo:** Integração externa
- **O que os docs afirmam:** Existe email tracking mas sem log automático vindo de provedores de e-mail.
- **Fontes:** `docs/FEATURE_SUMMARY.md:93-93`
- **O que falta:** Mesmo do F2469/F2472 — ligar webhook real no provedor.
- **Evidência:** Mecanismo de ingestão de webhook de provedor EXISTE no código (inbound-email-webhook trata email.opened/email.clicked e respostas, grava em email_tracking_events), contradizendo a frase literal "sem log automático"/"sem webhook de ingestão" do doc. Mas nunca foi exercido em produção: stats.md:195 email_logs=0; stats.md:47 webhook_inbound_dedupe=0; stats.md:108 email_tracking_events=0.| cético: Confirmado: mecanismo de ingestão existe no código (inbound-email-webhook), mas stats.md:195 email_logs=0, :47 webhook_inbound_dedupe=0, :108 email_tracking_events=0 confirmam 0 chamadas reais.

### F2471 · Integração e-mail transacional (send-transactional-email, email-bulk-send)

- **Tipo:** Integração externa
- **O que os docs afirmam:** E-mail transacional e envio em massa via provedor (Resend).
- **Fontes:** `docs/agentes/mapa-do-sistema.md:79`
- **O que falta:** Mesmo apontado: exercitar envio real; hoje 0 linhas nas tabelas de evidência.
- **Evidência:** Integração ponta a ponta existe: src/hooks/engagement/useBulkComposer.ts:171 invoca 'email-bulk-send'; src/hooks/email/useComposeEmail.ts e src/components/sales/AIEmailDialog.tsx chamam send-transactional-email; ambas deployadas (deploy.yml:144, ambas ATIVA). Porém o critério do próprio item exige "envio real registrado em logs", e isso não existe: stats.md:195 email_logs=0; stats.md:275 email_bulk_jobs=0; stats.md:97 email_bulk_drafts=0.| cético: Confirmado: send-transactional-email e email-bulk-send ambas na allowlist ACTIVE (deploy.yml:144). stats.md:195 email_logs=0, :275 email_bulk_jobs=0, :97 email_bulk_drafts=0 — nenhum envio real comprovado.

### F2472 · Integração externa: Resend (e-mail)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 11 funções leem RESEND_API_KEY; 2/11 publicadas e iniciando; indisponíveis access-denied-alerts, broadcast-sale-notification, check-lead-sla, new-device-alert, notify-critical-pattern, sdr-consecutive-alerts, send-alert-notifications, send-password-reset, winloss-webhook-health-monitor. Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:857`
- **O que falta:** Publicar as 7 functions restantes e comprovar envio real (email_logs=0, stats.md:195).
- **Evidência:** Confirmado parcial, mas números do doc (prod-readiness.md:857) estão desatualizados: diz "2/11 publicadas", mas hoje (deploy.yml:144) estão ATIVA: access-denied-alerts, activity-goal-alerts, broadcast-sale-notification, send-transactional-email (4/11); permanecem FORA: check-lead-sla, new-device-alert, notify-critical-pattern, sdr-consecutive-alerts, send-alert-notifications, send-password-reset, winloss-webhook-health-monitor (7/11). "Chamada real não exercida" confirmado: email_logs=0 (stats.md:195).| cético: Confirmado via allowlist deploy.yml:144: access-denied-alerts, activity-goal-alerts, broadcast-sale-notification, send-transactional-email presentes (4/11); check-lead-sla, new-device-alert, notify-critical-pattern, sdr-consecutive-alerts, send-alert-notifications, send-password-reset, winloss-webhook-health-monitor ausentes (7/11) — números batem exatamente com o veredito inicia…

### F2475 · Resend: RESEND_API_KEY lido em 10 pontos das Edge Functions

- **Tipo:** Integração externa
- **O que os docs afirmam:** Provedor real de e-mail; código completo mas sem evidência de envio; depende também de BULK_EMAIL_FROM.
- **Fontes:** `docs/estado/13_INTEGRACOES.md:68`
- **O que falta:** Mesmo do F2471/F2472 — comprovar envio real.
- **Evidência:** RESEND_API_KEY lido em 11 index.ts (contagem próxima de "10 pontos"); BULK_EMAIL_FROM lido em email-bulk-send/index.ts, email-bulk-retry/index.ts e send-transactional-email/index.ts (3 pontos, confirmando a dependência citada). Mesma lacuna de evidência de envio real do F2471/F2472: email_logs=0 (stats.md:195).| cético: Confirmado: BULK_EMAIL_FROM lido em email-bulk-send/index.ts, email-bulk-retry/index.ts e send-transactional-email/index.ts — exatamente 3 pontos de produção, como descrito. Mesma lacuna de envio real (email_logs=0, stats.md:195).

### F2479 · Alertas SDR com som e notificação

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** useSDRAlertNotifications + useSDRAlertSoundSettings notificam SDR; edge sdr-consecutive-alerts gera alertas consecutivos.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:583,1017`
- **O que falta:** Publicar 'sdr-consecutive-alerts' na allowlist de deploy; cron dispara mas function não existe em produção.
- **Evidência:** Front 100% real: src/hooks/useSDRAlertNotifications.ts (escuta INSERT em 'sdr_alert_history' via realtime, linhas 33-39) e useSDRAlertSoundSettings.ts usados em src/components/sdr/SDRDashboard.tsx, LayoutRealtimeEffects.tsx, src/pages/Notificacoes.tsx, SoundSettingsTabs.tsx. Cron real existe: cron.md id 82 'sdr-consecutive-alerts-daily' (0 11 * * *), com execuções 'succeeded' recentes em cron-runs.md (19/18/17-11-2026). MAS 'sdr-consecutive-alerts' está FORA da allowlist de produção (.github/workflows/deploy.yml:144). sdr_alert_history=0 linhas (stats.md:394) confirma que nenhum alerta real jamais foi gravado.| cético: Confirmado: cron.md linha 45 'sdr-consecutive-alerts-daily' (0 11 * * *) existe e aparece em cron-runs.md (linha 340). 'sdr-consecutive-alerts' está AUSENTE da allowlist ACTIVE de deploy.yml:144 (não consta na string). stats.md:394 sdr_alert_history=0 confirma 0 alertas r…

### F2481 · Auto-enroll em cadência por evento ou cron

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** auto-enroll-cadence só disparado por EnrollmentRulesDialog; sem cron nem trigger.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:67`
- **O que falta:** Mesmo apontado: edge function só dispara manualmente; trigger de banco paralelo está dormente por falta de regras cadastradas.
- **Evidência:** src/components/cadences/EnrollmentRulesDialog.tsx:104 é o único caller de `supabase.functions.invoke('auto-enroll-cadence')` (grep -rn confirma, nenhuma outra ocorrência em src/). Nenhum cron chama essa edge function (ausente de cron.md e da allowlist de `trigger_internal_edge_job`). Existe, à parte, um trigger de banco (trg_auto_enroll_on_sale → private.auto_enroll_in_cadence, triggers.md:280) que replica lógica similar em SQL puro sem passar pela edge function, mas está dormente: cadence_enrollment_rules=0 linhas (stats.md:247).| cético: Confirmado: src/components/cadences/EnrollmentRulesDialog.tsx:104 invoca supabase.functions.invoke('auto-enroll-cadence') — único chamador em src/. 'auto-enroll-cadence' está na allowlist (deploy.yml:144), mas sem cron em cron.md apontando para ela. Trigger de banco paralelo trg_auto_enroll_on_sale confirmado em triggers.md:280 e corpo SQL lido (auto_…

### F2482 · Auto-inscrição em cadência por evento

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Só manual (EnrollmentRulesDialog), sem gatilho por evento.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:186`
- **O que falta:** Mesmo apontado — gatilho existe mas sem dados de configuração (0 regras, 0 cadências).
- **Evidência:** A claim do README ("sem gatilho por evento") está desatualizada: EXISTE gatilho por evento no banco desde maio/2026 — triggers.md:228 `trg_auto_enroll_quote_cadence` (AFTER INSERT/UPDATE em quotes) e triggers.md:280 `trg_auto_enroll_on_sale` (AFTER INSERT/UPDATE em sales), introduzidos em supabase/migrations/20260511185728_8146716e-...sql. Porém ambos estão dormentes: cadence_enrollment_rules=0 linhas e cadences=0 linhas (stats.md:247,138) — nenhuma regra/cadência cadastrada para o trigger casar.| cético: Confirmado: triggers.md:228 trg_auto_enroll_quote_cadence e :280 trg_auto_enroll_on_sale existem (AFTER INSERT/UPDATE). stats.md:247 cadence_enrollment_rules=0 e :138 cadences=0 confirmam dormência.

### F2483 · AUTOMAÇÃO DORMENTE: auto-enroll-cadence + trigger com cadence_enrollment_rules vazia

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Trigger dispara a cada venda, SELECT em tabela de 0 linhas, retorna NEW silenciosamente; prospect_cadences ins=0.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:359-359`
- **O que falta:** Dono precisa cadastrar ao menos 1 regra ativa em cadence_enrollment_rules.
- **Evidência:** Confirmado com evidência exata: função de trigger private.auto_enroll_in_cadence() faz SELECT em public.cadence_enrollment_rules (0 linhas, stats.md:247), não encontra `matching_rule.id`, e `RETURN NEW` sem inserir — exatamente como descrito. prospect_cadences=0 linhas (stats.md:93) confirma "ins=0".| cético: Li o corpo completo de private.auto_enroll_in_cadence(): SELECT em public.cadence_enrollment_rules (linha 10-23), IF matching_rule.id IS NOT NULL THEN INSERT (linha 25-28) senão RETURN NEW silenciosamente — exatamente como descrito. stats.md:247 cadence_enrollment_rules=0, :93 prospect_cadences=0 confirmam ins=0.

### F2484 · AUTOMAÇÃO DORMENTE: check-lead-sla: SLA nunca verificado automaticamente

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Só roda por clique em BackendAutomationMonitor.tsx:68; sla_policies apagadas, sla_violations=0; AdminSystemStatus.tsx:24 exibe "Configurável".
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:353-353`
- **O que falta:** Publicar check-lead-sla na allowlist; cron dispara mas function não roda em produção.
- **Evidência:** Claim parcialmente desatualizada: hoje EXISTE cron (cron.md id 81 'check-lead-sla-15min', _/15min), criado em supabase/migrations/20261013120000_agenda_crons_maquina_vendas.sql e corrigido em 20261112224500_fix_agenda_crons_maquina_vendas.sql (comentário explícito nesta migration: "o plano limita a 100 Edge Functions publicadas. Vários destes jobs chamam funções que podem NÃO estar publicadas; nesse caso a chamada responde 404"). 'check-lead-sla' está FORA da allowlist de deploy (.github/workflows/deploy.yml:144). sla_violations=0 linhas (stats.md:166) confirma que nenhuma violação real foi detectada; cron_failure_alerts tem ~1,6k linhas (stats.md:28), consistente com falhas registradas.| cético: Confirmado: cron.md linha 44 'check-lead-sla-15min' (_/15min) existe. Migration 20261112224500_fix_agenda_crons_maquina_vendas.sql:19-21 contém o comentário citado quase palavra-por-palavra: 'o…

### F2485 · AUTOMAÇÃO DORMENTE: engagement-score-recompute / email-engagement-scorer / send-time-optimizer sem recálculo periódico

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Dependem de execução recorrente; nenhum tem cron; tabelas de destino 0.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:365-365`
- **O que falta:** Criar cron/trigger para recálculo periódico, como apontado.
- **Evidência:** Confirmado: nenhuma entrada em cron.md para engagement-score-recompute, email-engagement-scorer ou send-time-optimizer. Todas as 3 só disparam por ação manual (useMutation): useEngagementScore.ts:107, useEmailEngagementScore.ts:78, useSendTimeOptimization.ts:36. Tabelas de destino com 0 linhas: contact_engagement_score (stats.md:89), email_engagement_scores (stats.md:194), send_time_profiles (stats.md:398), contact_send_time_profile (stats.md:90), engagement_score_history (stats.md:109), email_engagement_score_history (stats.md:364).| cético: Confirmado: nenhuma das 3 functions (engagement-score-recompute, email-engagement-scorer, send-time-optimizer) aparece em cron.md (busca grep não retornou linhas para elas). stats.md confirma 0 linhas em contact_engagement_score(:89), email_engagement_scores(:194), send_time_profiles(:398), contact_send_time_profile(:90), engagement_score_history(:…

### F2486 · AUTOMAÇÃO DORMENTE: lead-scoring sem cron: score envelhece

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Lead criado hoje não tem score até alguém abrir /lead-scoring.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:367-367`
- **O que falta:** Criar cron de recálculo periódico, como apontado.
- **Evidência:** Confirmado: sem entrada de cron para 'lead-scoring' em cron.md. Rota real existe (/lead-scoring em AppRoutes.tsx e item em sidebarMenuData.ts) e dispara a function via src/hooks/useLeadScoring.ts quando a tela é aberta. lead_scores tem ~900 linhas (stats.md:32) — dado existe, mas só é atualizado quando alguém visita a tela, sem recálculo periódico automático.| cético: Confirmado: 'lead-scoring' não aparece em cron.md. stats.md:32 lead_scores=~900 linhas (dado real existente, só não recalculado periodicamente).

### F2488 · AUTOMAÇÃO DORMENTE: process-scheduled-sends: fila scheduled_sends sem consumidor

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Varre scheduled_sends WHERE status='pending'; 0 chamadores, 0 cron; schedule-optimal-send grava nessa fila → ficaria pending para sempre.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:351-351`
- **O que falta:** Publicar ambas as functions na allowlist de deploy, como apontado.
- **Evidência:** Claim parcialmente desatualizada: EXISTE cron (cron.md id 79 'process-scheduled-sends-15min', */15min), mas 'process-scheduled-sends' está FORA da allowlist (deploy.yml:144). O produtor da fila, 'schedule-optimal-send' (chamado por src/hooks/sequences/useSendTimeOptimization.ts), também está FORA da allowlist. scheduled_sends=0 linhas (stats.md:224) confirma que a fila está vazia e sem consumo real — nem produtor nem consumidor estão deployados em produção.| cético: Confirmado: cron.md linha 42 'process-scheduled-sends-15min' existe, mas 'process-scheduled-sends' está AUSENTE da allowlist ACTIVE (deploy.yml:144). 'schedule-optimal-send' (chamado por src/hooks/sequences/useSendTimeOptimization.ts:67) também está AUSENTE da allowlist. stats.md:224 scheduled_sends=0 confirma fila vazia.

### F2489 · AUTOMAÇÃO DORMENTE: sequence-record-reply órfã: resposta de prospect nunca pausa a sequência

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** 100 linhas, zero chamadores fora dela mesma.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:363-363`
- **O que falta:** Remover o código morto sequence-record-reply/index.ts, já que a funcionalidade real roda via inbound-email-webhook.
- **Evidência:** supabase/functions/sequence-record-reply/index.ts tem 101 linhas e nenhum chamador fora dela mesma (grep -rn "sequence-record-reply" src/ supabase/ → só o próprio arquivo e 2 comentários). A função NÃO está na allowlist ACTIVE de produção (.github/workflows/deploy.yml:144). Mas a funcionalidade que ela deveria prover (pausar sequence_enrollments ao detectar resposta) foi reimplementada diretamente dentro de supabase/functions/inbound-email-webhook/index.ts:71-77 (comentário explícito: "a function sequence-record-reply, que faria isso, não está deployada (teto de 100 functions do plano)") e :363-382, que chama a RPC auto_pause_enrollment quando há enrollment casado via match_reply_to_enrollment (migration supabase/migrations/20261117200000_fix_match_reply_to_enrollment_sales_email.sql, função confirmada no snapshot do banco). inbound-email-webhook ESTÁ na allowlist ACTIVE.| cético: Confi…

### F2490 · AUTOMAÇÃO DORMENTE: sequence-runner só roda por clique (SequencesPage.tsx:70,110)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Sem cron uma sequência de 7 dias exige clique diário em "Executar runner".
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:355-355`
- **O que falta:** Adicionar sequence-enroll à allowlist para permitir inscrição real; sem isso o runner agendado não tem o que processar.
- **Evidência:** src/pages/SequencesPage.tsx:97 ainda tem o botão "Executar agora" para disparo manual. Porém supabase/migrations/20261112224500_fix_agenda_crons_maquina_vendas.sql (2026-11-12 22:45 UTC) criou o cron 'sequence-runner-5min' (*/5 * * * *) via trigger_internal_edge_job('sequence-runner'), confirmado ativo em cron.md (job 77) e com execuções 'succeeded' em cron-runs.md (2026-11-20). sequence-runner está na allowlist ACTIVE.| cético: src/pages/SequencesPage.tsx:97-100 confirma botão 'Executar agora' (onClick={() => runner.mutate()}) ainda presente. supabase/migrations/20261112224500_fix_agenda_crons_maquina_vendas.sql:51,112 cria job 'sequence-runner-5min' */5 * * * * via trigger_internal_edge_job('sequence-runner'); cron.md linha 40 confirma job 77 ativo. 'sequence-runner' está na allowlist ACTIVE (confirmado True); 'sequence-enroll' NÃO está (confirmado False), e src/hooks/sequences/useEnr…

### F2491 · Checagem de opt-out/consentimento antes de enviar WhatsApp/e-mail

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Nenhum ponto consulta supressão/unsubscribe/consentimento antes de disparar; outcome 'unsubscribed' em activities não é consultado.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:618-622`
- **O que falta:** Documentar/revisar a exceção de purpose='transactional' que pula a checagem por desenho; ponto de risco permanece mas é menor do que a reivindicação original sugere.
- **Evidência:** O sub-claim específico é verdadeiro: activities.outcome='unsubscribed' de fato nunca é consultado (grep sem resultado). Mas a checagem de opt-out existe por outro mecanismo: send-transactional-email/index.ts:108-130 chama filterOptedOut (_shared/unsubscribe.ts:117-145, consulta email_opt_outs) e retorna 409 em :266-267; email-bulk-send/index.ts:3,76 usa o mesmo filtro; send-multichannel-message/index.ts:290-304 chama RPC is_recipient_opted_out (que chama is_email_opted_out) e bloqueia com 409. process-cadence-tasks:54-76 não envia mensagem diretamente, não se aplica ao envio.| cético: Confirmado: send-transactional-email/index.ts:107-110 pula completamente filterOptedOut quando payload.purpose==='transactional' (retorna direto sem checar). Para outros propósitos, :116 chama filterOptedOut (_shared/unsubscribe.ts:117, consulta email_opt_outs). send-multichannel-message/index.ts:290-291 (…

### F2492 · Domínio dormente: Cadences / sequências de prospecção (22 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 22 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-226`
- **O que falta:** Confirma e reforça (com dado mais fresco que o da verificação inicial) que o módulo continua dormente mesmo após o fix de cron — sequence-enroll fora da allowlist é a causa provável.
- **Evidência:** UI acessível (SequencesPage, Cadencias.tsx, EnrollmentRulesDialog.tsx) chamando edge functions reais. A medição mais recente disponível (inventario/estado/banco.json, medido 2026-11-12T14:07:03Z, mais atual que docs/estado/11_DADOS_BANCO.md de 2026-08-16) ainda mostra 0 linhas em cadences, cadence_steps, cadence_tasks, prospect_cadences, sequences, sequence_steps, sequence_enrollments e sequence_step_executions. Essa medição é ~8h ANTES da migration 20261112224500 que corrigiu os crons.| cético: Snapshot de produção MAIS RECENTE que o fornecido (origin/contexto, gerado 2026-11-29T13:12:22Z, commit 8f3e66f0b, 17 dias após o fix de cron de 12/11) — docs/contexto/supabase/stats.md linhas 106,133,152-153,179 — confirma cadences=0, cadence_steps=0, cadence_tasks=0, prospect_cadences=0, sequence_enrollments=0, todas SEM data de último autovacuum (nunca sofreram escrita/delete). Ou seja, mesmo…

### F2493 · Domínio dormente: E-mail / mensageria outbound (11 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 11 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-230`
- **O que falta:** Revisar a lista de 11 tabelas: email_logs já tem ~60 linhas reais (dado mais fresco), então o grupo não está 100% zerado — ajustar a reivindicação original para refletir que ao menos uma tabela do grupo (email_logs) já recebe dados.
- **Evidência:** banco.json (medido 2026-11-12T14:07:03Z) mostra 0 linhas em email_logs, email_bulk_jobs, email_tracking_events, outbound_messages, scheduled_sends e whatsapp_conversations. As edge functions (email-bulk-send, email-bulk-retry, send-transactional-email, send-multichannel-message, inbound-email-webhook) estão na allowlist ACTIVE e têm cron (email-bulk-retry-15min id 26; process-scheduled-sends-15min id 79, criado em 12/11). UI acessível via /sequences, /engagement/bulk-composer.| cético: Mesmo snapshot mais recente (origin/contexto, 2026-11-29): stats.md linhas 168,177,244,360 confirmam outbound_messages=0, scheduled_sends=0, whatsapp_conversations=0, channel_credentials=0, sem autovacuum. email_logs aparece com ~60 linhas (stats.md:75) — ou seja, nem todas as 11 tabelas do grupo estão zeradas hoje; email_logs já recebe algum dado real.

### F2494 · E-mail marketing / nutrição drip por segmento

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Existem email-bulk-send, /engagement/bulk-composer e /workflow-builder; falta drip por segmento (saved_filters).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:60`
- **O que falta:** Nenhuma integração entre saved_filters e disparo de e-mail/drip segmentado automático.
- **Evidência:** email-bulk-send, /engagement/bulk-composer (AppRoutes.tsx:322-325) e /workflow-builder existem e ativos. Busca por 'saved_filters' em execute-workflow/index.ts e workflow-executor/index.ts não retorna nenhum resultado — não há integração entre saved_filters (useSavedFilters.ts) e disparo de e-mail/drip.| cético: Confirmado: AppRoutes.tsx:323 monta /engagement/bulk-composer e :381 monta /workflow-builder; email-bulk-send está na allowlist ACTIVE (confirmado True). grep -rn "saved_filters" em supabase/functions/workflow-executor/index.ts e supabase/functions/execute-workflow/index.ts → 0 resultados.

### F2495 · G1 Motor de prospecção nunca exercido em produção

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Paridade teórica; risco de falha silenciosa, envio duplicado, credencial não validada.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:162`
- **O que falta:** Adicionar sequence-enroll à allowlist ACTIVE; sem isso a inscrição de prospects (via UI) falha em produção e as tabelas continuam vazias indefinidamente.
- **Evidência:** channel_credentials, sequence_enrollments e sequence_step_executions com 0 linhas na medição mais recente (banco.json, 2026-11-12T14:07Z). sequence-runner está na allowlist ACTIVE e tem cron desde 12/11, mas sequence-enroll NÃO está na allowlist ACTIVE (deploy.yml:144) e é o único caminho de inscrição usado pela UI (useEnrollContacts.ts:14); em produção essa chamada 404. Mesmo com runner agendado, não há como popular sequence_enrollments pela via oficial.| cético: Confirmado programaticamente: 'sequence-runner' está na allowlist ACTIVE (True), 'sequence-enroll' NÃO está (False) — supabase/functions/sequence-enroll/index.ts:10 existe no repo mas fica de fora do deploy. useEnrollContacts.ts:14 é o chamador real da UI. Snapshot mais fresco (origin/contexto 2026-11-29) confirma sequence_enrollments e channel_credentials ainda em 0 linhas, sem autovacuum, ~17 dias após o cron do runner estar…

### F2497 · lead_scores: 900 linhas calculadas em apenas 2 dias distintos (12/jul e 13/ago)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** min=2026-07-12 21:39, max=2026-08-13 20:29, 900 sale_id distintos, count(distinct day)=2 → lead-scoring rodou em batch 2× por clique manual.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:167-173`
- **O que falta:** Confirma o diagnóstico original: sem cron para lead-scoring; o crescimento de 900→960 linhas é mais um dado de execução manual, não prova de agendamento.
- **Evidência:** Nenhum job de cron para lead-scoring em cron.md; a function também NÃO está na allowlist ACTIVE. useLeadScoring.ts:111,268 só invoca por clique da UI. lead_scores tem 900 linhas na medição mais recente (banco.json, 2026-11-12), inalterado quanto aos 2 dias distintos originalmente achados.| cético: grep -n -i 'lead-scoring' no cron.md (seção de jobs) → 0 ocorrências (só sequence-runner job 77 e process-cadence-tasks job 78 aparecem na faixa pesquisada); 'lead-scoring' NÃO está na allowlist ACTIVE (confirmado False). Snapshot mais recente (origin/contexto, 2026-11-29) mostra lead_scores com ~960 linhas (subiu de 900 para 960, 'último autovacuum' 2026-11-28) — crescimento recente mas ainda compatível com disparo manual esporádico, não cron.

### F2501 · Reativação automática de leads frios

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Leads frios reativados automaticamente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:214-214`
- **O que falta:** Criar processo agendado de reativação automática; hoje depende de ação humana.
- **Evidência:** A reativação em FollowUpInteligente.tsx é ação MANUAL: admin seleciona o lead e confirma (~linha 304 "Apenas administradores podem reativar leads Classe A"), sem agendamento. Não existe cron/edge que reative leads frios automaticamente; auto-reassign-inactive (que tem cron) trata de reatribuição de carteira por vendedor inativo, não de reativação de leads frios.| cético: Confirmado: src/pages/FollowUpInteligente.tsx:304 ('Apenas administradores podem reativar leads Classe A'), reactivateLead state (:61) e fluxo de confirmação manual (:310-336, toast.success('Lead reativado com sucesso!')) — processo 100% disparado por clique de admin, sem cron/scheduler associado encontrado no arquivo.

### F2504 · Seed MOCK-CAD-0001..0012 removido de produção

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Migration mig/20260420172633:17-72 aplicou dados de teste (cadências/cotações) em produção.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:259`
- **O que falta:** Não verificável nesta sessão se as linhas MOCK-CAD-% ainda existem fisicamente em produção (sem acesso de leitura ao banco oficial); mas a migration com o seed continua versionada sem limpeza.
- **Evidência:** supabase/migrations/20260420172633_4c398898-55dd-4a98-becc-7910b412644e.sql:17-72 ainda está em supabase/migrations/ com o seed MOCK-CAD-0001..0012 embutido. Não há migration posterior de limpeza (grep -rl "DELETE.*MOCK-CAD" → 0 resultados).| cético: Confirmado: supabase/migrations/20260420172633_4c398898-55dd-4a98-becc-7910b412644e.sql linhas 17-28+ contêm o seed MOCK-CAD-0001 a MOCK-CAD-000x embutido em UPDATE/CASE diretamente na migration. Busca por migration de limpeza (grep -rl 'DELETE.*MOCK-CAD' supabase/migrations/) → 0 resultados.

### F3814 · Componente/tela FollowUpAudit (10 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** JÁ RESOLVIDO: FollowUpAudit.tsx:79-105 consulta só follow_up_audit_view.| JÁ RESOLVIDO. \| Etapa 63: FollowUpAudit.tsx:236. \| Auditoria de follow-up. UI: src/pages/FollowUpAudit.tsx / useFollowUpData.ts:108. Hook/Service: view follow_up_audit_view. Tabela/Function: follow_up_audit_logs. Linhas no banco: 0. O que falta: View existe, tabela-base vazia \| Leads inventados "Mariana Oliveira" e "Ricardo Santos"; :121 return [...mockLogs, ...(data \|\| [])] sempre mistura falso com real. \| Leads fictícios somados aos reais em tela. \| Remover mistura/fallback silencioso e exibir erro/estado vazio honestos. Saída esperada: testes sucesso, vazio e falha. Gate: nenhum DDL se view existir. \| Etapa…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:17`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:61`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:15`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:69-69`, `docs/estado/01_FRONTEND_ROTAS.md:342-342`, `docs/estado/ESTADO_ATUAL.md:158` e mais 4
- **O que falta:** sem entrada em sidebarMenuData.ts (grep '/follow-up/audit' e 'FollowUpAudit' → 0 resultados no menu); só alcançável via link interno em src/components/follow-up/FollowUpHeader.tsx:50, dentro da própria tela /follow-up — não está no menu principal.
- **Evidência:** Rota real é /follow-up/audit (src/routes/AppRoutes.tsx:313-320), não '/FollowUpAudit'. src/pages/FollowUpAudit.tsx:78-84 consulta follow_up_audit_view real via supabase.from(...).select('*'), sem mockLogs ou nomes fictícios (grep 0 resultados para 'mockLogs', 'Mariana Oliveira', 'Ricardo Santos'). View existe em produção (contexto/supabase/views.md:341).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3815 · Rota /admin/supressao-emails (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions email-bulk-retry. Status no doc: OK| Rota /admin/supressao-emails (AppRoutes.tsx:175) renderiza src/pages/AdminSupressaoEmails.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=8 useQuery=7 mut=2 (árvore 30 arq.) \| API.md declara a rota `/admin/supressao-emails` renderizando o componente AdminSupressaoEmails com acesso "admin ou gestor". \| NÃO INICIADO (20/20): rota /admin/supressao-emails existe mas sem link/menu; só mapas de título/prefetch.
- **Fontes:** `docs/prod-readiness.md:97`, `docs/estado/01_FRONTEND_ROTAS.md:104-104`, `docs/API.md:345-345`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`
- **O que falta:** sem entrada em sidebarMenuData.ts nem em AdminQuickLinks.tsx — só acessível digitando a URL.
- **Evidência:** rota /admin/supressao-emails → src/pages/AdminSupressaoEmails.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota confirmada em src/routes/AppRoutes.tsx:498 (/admin/supressao-emails → AdminSupressaoEmails.tsx); edge function email-bulk-retry está na allowlist ACTIVE de .github/workflows/deploy.yml:144. Confirmado grep 0 ocorrências de 'supressao' em src/components/layout/sidebar/sidebarMenuData.ts e em src/components/admin/AdminQuickLinks.tsx.

### F3816 · Rota /analytics/emails (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc lista /analytics/emails entre os itens de FUNCIONALIDADES_SEM_UI resolvidos com página ou consumidor real.| NÃO INICIADO (20/20): rota /analytics/emails existe mas sem link/menu; só mapas de título/prefetch. \| EmailMetricsDashboard.tsx:44 via useEmailMetrics.ts:72,79 sobre email_logs e email_tracking_events (0/0); página renderiza zeros. \| Doc: "Perguntas no assunto geram aberturas 40% maiores" fixo; rota /analytics/emails sem link. \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| Rota /analytics/emails (AppRoutes.tsx:200) renderiza src/pages/EmailAnalyticsPage.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDO…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:206`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/estado/04_DOMINIO_ANALYTICS_BI.md:202`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:121-121`, `docs/prod-readiness.md:112`, `docs/estado/01_FRONTEND_ROTAS.md:126-126` e mais 1
- **O que falta:** sem entrada em sidebarMenuData.ts nem em AdminQuickLinks.tsx — só acessível digitando a URL.
- **Evidência:** rota /analytics/emails → src/pages/EmailAnalyticsPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota confirmada em src/routes/AppRoutes.tsx:643 (/analytics/emails → EmailAnalyticsPage.tsx). Confirmado grep 0 ocorrências de 'analytics/emails' em sidebarMenuData.ts e em AdminQuickLinks.tsx.

### F5695 · Rota /cadencias (8 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Módulo de cadências permite criar e editar fluxos de contato automatizados.| Rota /cadencias testada no smoke Playwright (HTTP 200, 0 erros reais). \| Cadências com múltiplos passos. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions auto-enroll-cadence, process-cadence-tasks. Status no doc: BLOQUEADO: aba 'Fila de Aprovação' com dados fixos e botões que só mostram toast (`CadenceTemplateManager.tsx:117-122,353-401`) — correção em #440 \| Rota /cadencias (AppRoutes.tsx:132) renderiza src/pages/Cadencias.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) …
- **Fontes:** `docs/reports/AUDIT_REPORT.md:7-7`, `docs/reports/QA_ONDA_L_FINAL.md:47-47`, `docs/FUNCIONALIDADES_COMPLETAS.md:181-183`, `docs/DOCUMENTACAO_SISTEMA.md:366-369`, `docs/prod-readiness.md:133`, `docs/estado/01_FRONTEND_ROTAS.md:63-63` e mais 3
- **O que falta:** Backend de aprovação (reter ações com needs_approval e endpoints de aprovar/rejeitar) ou remover a aba 'Fila de Aprovação' da UI.
- **Evidência:** A rota está registrada (src/routes/AppRoutes.tsx:282) e no menu (sidebarMenuData.ts:113,188). O commit 3f027d173 (#440) removeu a fila fictícia e passou os templates a persistir em message_templates, e o grep de 'mock' em EliteCadenceAnalytics.tsx não acha nada. Mas o CadenceTemplateManager, montado em src/pages/Cadencias.tsx:44,466, ainda tem a aba 'Fila de Aprovação' (CadenceTemplateManager.tsx:156-163) sem backend: as linhas 392-399 dizem 'Sem backend que retenha ações de cadência para aprovação' e mostram um vazio fixo. É uma aba só de UI, sem funcionalidade.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5696 · Rota /cadencias-orcamentos (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: BLOQUEADO: fila de aprovação mockada `MOCK_PENDING` (`ApprovalQueue.tsx:26,54`) — correção em #440| Rota /cadencias-orcamentos (AppRoutes.tsx:133) renderiza src/pages/QuoteCadencesPage.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=12 useQuery=10 mut=6 (árvore 48 arq.) \| A rota /cadencias-orcamentos está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado). \| Superior: /cadencias-orcamentos + EnrollQuoteCade…
- **Fontes:** `docs/prod-readiness.md:134`, `docs/estado/01_FRONTEND_ROTAS.md:64-64`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/benchmark/RAMPER_2026-07.md:59`, `docs/API.md:305-305`
- **O que falta:** Implementar a fila de aprovação (flag ou tabela lida pelo runner, mais as ações de aprovar/rejeitar) ou remover o painel.
- **Evidência:** A rota está registrada (AppRoutes.tsx:284) e no menu (sidebarMenuData.ts:90), e o MOCK_PENDING foi removido (#440). Mas o ApprovalQueue montado em src/pages/QuoteCadencesPage.tsx:33,277 é estático: src/components/sales/cadence/ApprovalQueue.tsx:13-16 diz 'Ainda não existe backend que retenha mensagens de cadência para aprovação', e as linhas 18-41 renderizam só um vazio fixo, sem query nem handler. O painel promete 'Revise as mensagens antes que sejam enviadas' (linha 27) sem funcionalidade por trás.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5700 · Rota /engagement/bulk-composer (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Parcial: email-bulk-send, email_bulk_jobs/email_bulk_drafts (0 linhas), /engagement/bulk-composer.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions email-bulk-send, email-composer-bulk, schedule-optimal-send. Status no doc: BLOQUEADO: edge schedule-optimal-send indisponível \| Rota /engagement/bulk-composer (AppRoutes.tsx:141) renderiza src/pages/BulkComposer.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=2 (árvore 15 arq.) \| API.md declara a rota `/engagement/bulk-composer` renderizando o componente BulkComposer com acesso "aute…
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:81`, `docs/prod-readiness.md:162`, `docs/estado/01_FRONTEND_ROTAS.md:72-72`, `docs/API.md:313-313`
- **O que falta:** Publicar schedule-optimal-send (allowlist) ou remover/trocar o modo de agendamento ótimo; parar de engolir o erro e não mostrar 'concluído' com 0 agendados.
- **Evidência:** A rota está registrada (AppRoutes.tsx:323) e no menu (sidebarMenuData.ts:115,190). email-composer-bulk e email-bulk-send estão na allowlist (src/hooks/engagement/useBulkComposer.ts:47,171; grep -cx → 1). Mas o modo de agendamento ótimo (src/components/engagement/BulkComposer/BulkComposerWizard.tsx:70,84-99) usa useScheduleOptimalSend, que invoca 'schedule-optimal-send' (src/hooks/sequences/useSendTimeOptimization.ts:67), fora da allowlist deploy.yml:144 (grep -cx → 0). O erro é engolido (BulkComposerWizard.tsx:92-94) e depois aparece o toast 'Agendamento concluído' com 0 agendados (linhas 95-98). O próprio critério diz 'hoje faltam publicar: schedule-optimal-send'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5701 · Rota /engagement/dialer (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions dialer-queue-builder, twilio-click-to-call. Status no doc: BLOQUEADO: edge twilio-click-to-call indisponível| Rota /engagement/dialer (AppRoutes.tsx:146) renderiza src/pages/PowerDialer.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=1 (árvore 14 arq.) \| Superior: discador com Twilio. \| API.md declara a rota `/engagement/dialer` renderizando o componente PowerDialer com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:163`, `docs/estado/01_FRONTEND_ROTAS.md:77-77`, `docs/benchmark/RAMPER_2026-07.md:57`, `docs/API.md:318-318`
- **O que falta:** Publicar twilio-click-to-call (allowlist) com as credenciais Twilio configuradas; até lá, a ligação, ação principal do discador, não funciona.
- **Evidência:** A rota está registrada (AppRoutes.tsx:342) e no menu (sidebarMenuData.ts:119,191). dialer-queue-builder está na allowlist (src/hooks/dialer/usePowerDialer.ts:171; grep -cx → 1). Mas a ação de ligar, ClickToCallButton (src/components/dialer/CurrentCallCard.tsx:12,116, montado em src/pages/PowerDialer.tsx:14,165), usa useClickToCall, que invoca 'twilio-click-to-call' (src/hooks/dialer/useClickToCall.ts:46), fora da allowlist deploy.yml:144 (grep -cx → 0). A function existe no repo (supabase/functions/twilio-click-to-call/index.ts), mas não roda em produção. O critério diz 'hoje faltam publicar: twilio-click-to-call'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5703 · Rota /engagement/send-time (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions schedule-optimal-send, send-time-optimizer. Status no doc: BLOQUEADO: edge schedule-optimal-send, send-time-optimizer indisponível| Rota /engagement/send-time (AppRoutes.tsx:142) renderiza src/pages/SendTimeOptimization.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=3 useQuery=3 mut=3 (árvore 11 arq.) \| API.md declara a rota `/engagement/send-time` renderizando o componente SendTimeOptimization com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:165`, `docs/estado/01_FRONTEND_ROTAS.md:73-73`, `docs/API.md:314-314`
- **O que falta:** Publicar send-time-optimizer (e schedule-optimal-send) incluindo-as na allowlist deploy.yml:144; hoje o botão de otimizar horário falha em produção.
- **Evidência:** Rota src/routes/AppRoutes.tsx:327 (/engagement/send-time) e menu sidebarMenuData.ts:116 existem; página src/pages/SendTimeOptimization.tsx:9,18 usa useOptimizeSendTime, que chama supabase.functions.invoke('send-time-optimizer') em src/hooks/engagement/useSendTimeOptimization.ts:36. Allowlist ACTIVE de .github/workflows/deploy.yml:144 (100 nomes extraídos): grep -cx send-time-optimizer → 0; grep -cx schedule-optimal-send → 0. Leituras (send_time_profiles :81, contact_best_send_window :123) funcionam.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3817 · Rota /follow-up (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO: MenuItem não referencia.| Única entrada: src/components/semantic/semanticSearchHelpers.ts:30; não está em nenhum menu. /follow-up/audit depende de chegar antes em /follow-up (FollowUpHeader.tsx:50). \| Rota /follow-up (AppRoutes.tsx:138) renderiza src/pages/FollowUpInteligente.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/components/semantic/semanticSearchHelpers.ts:30 (deep-link da busca semântica) — não está em nenhum menu · sb=3 useQuery=3 mut=2 (árvore 23 arq.) \| Follow-up inteligente por temperatura do lead. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: O…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:55`, `docs/estado/01_FRONTEND_ROTAS.md:271-272`, `docs/estado/01_FRONTEND_ROTAS.md:69-69`, `docs/FUNCIONALIDADES_COMPLETAS.md:211-213`, `docs/prod-readiness.md:170`, `docs/API.md:310-310`
- **O que falta:** sem entrada no menu principal; única entrada é deep-link em src/components/semantic/semanticSearchHelpers.ts:30 (busca semântica).
- **Evidência:** rota /follow-up → src/pages/FollowUpInteligente.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota confirmada em src/routes/AppRoutes.tsx:312 (/follow-up → FollowUpInteligente.tsx). Confirmado grep 0 ocorrências de 'follow-up' como url em sidebarMenuData.ts e em AdminQuickLinks.tsx.

### F3818 · Rota /follow-up/audit (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /follow-up/audit (AppRoutes.tsx:139) renderiza src/pages/FollowUpAudit.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: link src/components/follow-up/FollowUpHeader.tsx:50 · sb=1 useQuery=1 mut=1 (árvore 9 arq.) · DADO FICTÍCIO FollowUpAudit.tsx:77-99 mockLogs fixos ("Mariana Oliveira","Ricardo Santos"), concatenados ao real em :121| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| A rota /follow-up/audit está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado). \| API.md declara a rota `/foll…
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:70-70`, `docs/prod-readiness.md:171`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:311-311`
- **O que falta:** sem entrada no menu principal (sidebarMenuData.ts); único acesso é o link interno em FollowUpHeader.tsx, não via navegação principal.
- **Evidência:** rota /follow-up/audit → src/pages/FollowUpAudit.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota confirmada em src/routes/AppRoutes.tsx:314-317 (/follow-up/audit → FollowUpAudit.tsx). Existe link real em src/components/follow-up/FollowUpHeader.tsx:50 (<Link to="/follow-up/audit">) — não é 'só acessível por URL' como a evidência mecânica sugere, é alcançável a partir da tela /follow-up — mas segue sem entrada no menu principal (sidebarMenuData.ts, grep 0 resultados).

### F5705 · Rota /relatorios-email (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Relatórios de e-mail.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| Rota /relatorios-email (AppRoutes.tsx:199) renderiza src/pages/RelatoriosEmail.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 11 arq.) \| API.md declara a rota `/relatorios-email` renderizando o componente RelatoriosEmail com acesso "autenticado".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:296-296`, `docs/prod-readiness.md:221`, `docs/estado/01_FRONTEND_ROTAS.md:125-125`, `docs/API.md:366-366`
- **O que falta:** Alinhar FREQUENCIES da UI ao CHECK (ou ampliar o CHECK via migration) e incluir send-alert-notifications na allowlist deploy.yml:144 para o cron realmente enviar os relatórios.
- **Evidência:** Rota AppRoutes.tsx:641 e menu sidebarMenuData.ts:289 existem; RelatoriosEmail.tsx:2 monta EmailReportConfig, que lê/grava notification_preferences (EmailReportConfig.tsx:66,82-83,90-91). Porém a UI oferece 'biweekly'/'monthly' (EmailReportConfig.tsx:54-55) e o banco real tem CHECK valid_frequency só com realtime/daily/weekly (snapshot tables/public/notification_preferences.md:40). O consumidor supabase/functions/send-alert-notifications/index.ts:336-339 é chamado pelo cron 85 (cron.md:48), mas send-alert-notifications está fora da allowlist deploy.yml:144 (grep -cx → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3819 · Rota /sdr (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/sdr` renderizando o componente SDRDashboard com acesso "autenticado".| Rota /sdr é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts. \| Dashboard específico para SDR. \| Dashboard SDR com métricas de ligações, e-mails, reuniões agendadas, volume vs resultados, taxa de conexão/agendamento e progresso de metas de atividades. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions dialer-queue-builder, enrich-lead, twilio-click-to-call. Status no doc: BLOQUEADO: edge twilio-click-to-call indisponível \| Rota /sdr (AppRoutes.tsx:113) renderiza src/pages/SDRDashboard.tsx; sem role explícito (só autenticaç…
- **Fontes:** `docs/API.md:290-290`, `docs/testes/suites-ci.md:102-104`, `docs/FUNCIONALIDADES_COMPLETAS.md:56-56`, `docs/FUNCIONALIDADES_SISTEMA.md:54-59; docs/FUNCIONALIDADES_SISTEMA.md:474-474`, `docs/DOCUMENTACAO_SISTEMA.md:564-567`, `docs/prod-readiness.md:233` e mais 2
- **O que falta:** edge function twilio-click-to-call, chamada em src/hooks/dialer/useClickToCall.ts:46, não está na allowlist ACTIVE de .github/workflows/deploy.yml (grep 'twilio-click-to-call' no arquivo → 0 ocorrências) — não é deployada em produção, bloqueando o recurso de click-to-call do SDR.
- **Evidência:** Rota /sdr confirmada em src/routes/AppRoutes.tsx:256; menu em sidebarMenuData.ts:76 ('Neural Dashboard'). SDRDashboard.tsx:3,84 usa useSDRMetrics (dado real); src/components/sdr/SDRConversationInsights.tsx:4,7 usa useConversationInsights (dado real), sem sentimento hardcoded.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5706 · Rota /sequences (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions ai-email-composer, schedule-optimal-send, sequence-ab-promote, sequence-enroll, sequence-runner. Status no doc: BLOQUEADO: edge schedule-optimal-send, sequence-ab-promote, sequence-enroll indisponível| Rota /sequences (AppRoutes.tsx:140) renderiza src/pages/SequencesPage.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=6 useQuery=6 mut=4 (árvore 23 arq.) \| API.md declara a rota `/sequences` renderizando o componente Sequences com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:235`, `docs/estado/01_FRONTEND_ROTAS.md:71-71`, `docs/API.md:312-312`
- **O que falta:** Incluir sequence-ab-promote, sequence-enroll e schedule-optimal-send na allowlist deploy.yml:144 e deployar; hoje promover vencedores A/B falha em produção.
- **Evidência:** Rota AppRoutes.tsx:321 (/sequences → Sequences, lazyPages.ts:58 → SequencesPage) e menu sidebarMenuData.ts:114,189 existem; sequence-runner (useEnrollContacts.ts:37, importado em SequencesPage.tsx:10) está na allowlist (grep -cx → 1). Porém ABTestPanel montado em SequencesPage.tsx:122 tem botão (ABTestPanel.tsx:27,84) que chama invoke('sequence-ab-promote') em src/hooks/sequences/usePromoteWinners.ts:9, fora da allowlist deploy.yml:144 (grep -cx → 0); sequence-enroll (useEnrollContacts.ts:14) e schedule-optimal-send (useSendTimeOptimization.ts:67) também → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2511 · Opt-out de e-mail checado no envio (is_email_opted_out)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O edge de email não chama is_email_opted_out (mig/20260726200015:56).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:91`
- **O que falta:** Documentar a exceção purpose='transactional' que pula o filtro por desenho — gap mais específico do que o originalmente redigido.
- **Evidência:** Literalmente, send-transactional-email e email-bulk-send não chamam a RPC is_email_opted_out pelo nome — mas usam filterOptedOut (_shared/unsubscribe.ts:117-145), que consulta a mesma tabela email_opt_outs que a RPC consulta. send-transactional-email/index.ts:108-119 aplica esse filtro para purpose!='transactional' e retorna 409 em :266-267; email-bulk-send/index.ts:3,76 idem.| cético: Confirmado: _shared/unsubscribe.ts:117 define filterOptedOut consultando email_opt_outs (:131-132); send-transactional-email/index.ts:14,116 e send-multichannel-message/index.ts:290-291 usam esse mecanismo equivalente, não a RPC is_email_opted_out pelo nome literal. Também confirmado (achado adicional desta sessão): send-transactional-email/index.ts:107-110 pula esse filtro inteiramente quando purpose==='transactional'.

### F5733 · Tabela public.lead_intelligence_metrics com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela lead_intelligence_metrics existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:629`
- **O que falta:** created_at/updated_at NOT NULL DEFAULT now() (ou exceção append-only registrada em docs/SCHEMA_CONVENTIONS.md).
- **Evidência:** docs/contexto/supabase/tables/public/lead_intelligence_metrics.md:7 RLS habilitado=sim; :9 policies =1 (:48-51 SELECT authenticated USING true); colunas só id, captured_at, avg_score, hot/warm/cold_count, distribution (nem created_at). ausente: grep -n updated_at docs/contexto/supabase/tables/public/lead_intelligence_metrics.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5735 · Tabela public.lead_score_history com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela lead_score_history existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:633`
- **O que falta:** created_at/updated_at NOT NULL DEFAULT now() (ou exceção append-only documentada).
- **Evidência:** docs/contexto/supabase/tables/public/lead_score_history.md:7 RLS habilitado=sim; :9 policies =2 (:48-51 SELECT dono da venda/admin/manager; :58 INSERT); colunas id, sale_id, score, factors, recorded_at. ausente: grep -n updated_at docs/contexto/supabase/tables/public/lead_score_history.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5736 · Tabela public.lead_score_trends com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela lead_score_trends existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:634`
- **O que falta:** created_at/updated_at NOT NULL DEFAULT now() (ou exceção append-only documentada).
- **Evidência:** docs/contexto/supabase/tables/public/lead_score_trends.md:7 RLS habilitado=sim; :9 policies =1 (:45-48 SELECT auth.role()='authenticated'); colunas id, sale_id, score, captured_at. ausente: grep -n updated_at docs/contexto/supabase/tables/public/lead_score_trends.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5737 · Tabela public.lead_source_configs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela lead_source_configs existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:636`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/lead_source_configs.md:7 RLS habilitado=sim; :9 policies =1 (:49-52 SELECT autenticado); colunas mutáveis monthly_budget/is_active e só created_at (:24). ausente: grep -n updated_at docs/contexto/supabase/tables/public/lead_source_configs.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5739 · Tabela public.mql_qualifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela mql_qualifications existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:648`
- **O que falta:** ALTER COLUMN updated_at SET NOT NULL (e created_at, :32 também nullable) e remover um dos triggers duplicados.
- **Evidência:** docs/contexto/supabase/tables/public/mql_qualifications.md:7 RLS=sim; :60-63 policy ALL (qualified_by ou is_admin_or_manager); :33 updated_at nullable='sim' DEFAULT now() (viola NOT NULL de docs/SCHEMA_CONVENTIONS.md:12-13); :71-72 dois triggers BEFORE UPDATE duplicados (set_updated_at e update_mql_qualifications_updated_at, ambos handle_updated_at).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5742 · Tabela public.quote_sync_inbound_log com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela quote_sync_inbound_log existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:702`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() (ou exceção append-only registrada em docs/SCHEMA_CONVENTIONS.md).
- **Evidência:** docs/contexto/supabase/tables/public/quote_sync_inbound_log.md:7 RLS habilitado=sim; :9 policies =1 (:61-64 SELECT has_role admin); colunas até received_at e created_at (:30). ausente: grep -n updated_at docs/contexto/supabase/tables/public/quote_sync_inbound_log.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5744 · Tabela public.scheduled_sends com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela scheduled_sends existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:751`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/scheduled_sends.md:7 RLS habilitado=sim; :9 policies =3 (:59 INSERT, :69-72 SELECT dono/admin/manager, :79-82 UPDATE); colunas mutáveis status/sent_at/error e só created_at (:29). ausente: grep -n updated_at docs/contexto/supabase/tables/public/scheduled_sends.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5746 · Tabela public.sdr_alert_history com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sdr_alert_history existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:754`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() (ou exceção append-only registrada em docs/SCHEMA_CONVENTIONS.md).
- **Evidência:** docs/contexto/supabase/tables/public/sdr_alert_history.md:7 RLS habilitado=sim; :9 policies =1 (:49-52 SELECT admin); colunas id, created_at (:20), triggered_by, sdrs_notified, threshold_used, sdr_details, admin_emails. ausente: grep -n updated_at docs/contexto/supabase/tables/public/sdr_alert_history.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5747 · Tabela public.sdr_performance_settings com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sdr_performance_settings existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:755`
- **O que falta:** ALTER COLUMN created_at/updated_at SET NOT NULL.
- **Evidência:** docs/contexto/supabase/tables/public/sdr_performance_settings.md:7 RLS=sim; :49-52 policy ALL auth.uid()=user_id; :24 updated_at nullable='sim' DEFAULT now() (e :23 created_at nullable); :60 trigger set_updated_at BEFORE UPDATE. docs/SCHEMA_CONVENTIONS.md:12-13 exige NOT NULL.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5748 · Tabela public.send_time_profiles com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela send_time_profiles existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:760`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/send_time_profiles.md:7 RLS habilitado=sim; :9 policies =1 (:58-61 SELECT admin/manager/dono da venda); perfil recalculado (last_calculated_at) e só created_at (:29). ausente: grep -n updated_at docs/contexto/supabase/tables/public/send_time_profiles.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5750 · Tabela public.sequence_step_assignments com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sequence_step_assignments existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:762`
- **O que falta:** created_at/updated_at NOT NULL DEFAULT now() (ou exceção documentada).
- **Evidência:** docs/contexto/supabase/tables/public/sequence_step_assignments.md:7 RLS habilitado=sim; :9 policies =2 (:55 INSERT, :65-68 SELECT dono da sequência/admin/manager); colunas id, enrollment_id, step_id, variant_id, variant_label, assigned_at (nem created_at). ausente: grep -n updated_at docs/contexto/supabase/tables/public/sequence_step_assignments.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5751 · Tabela public.sequence_step_executions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sequence_step_executions existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:763`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/sequence_step_executions.md:7 RLS habilitado=sim; :9 policies =1 (:60-63 SELECT dono/admin/manager); colunas mutáveis status/engagement/replied_at e só created_at (:28). ausente: grep -n updated_at docs/contexto/supabase/tables/public/sequence_step_executions.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5752 · Tabela public.sequence_step_variants com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sequence_step_variants existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:764`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/sequence_step_variants.md:7 RLS habilitado=sim; :9 policies =4 (:63 DELETE, :73 INSERT, :83 UPDATE, :93 SELECT via user_owns_sequence_step); tabela editável com só created_at (:26). ausente: grep -n updated_at docs/contexto/supabase/tables/public/sequence_step_variants.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5753 · Tabela public.sequence_steps com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sequence_steps existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:765`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/sequence_steps.md:7 RLS habilitado=sim; :9 policies =2 (:68-71 ALL e :78-81 SELECT dono/admin/manager); tabela editável com só created_at (:29). ausente: grep -n updated_at docs/contexto/supabase/tables/public/sequence_steps.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5754 · Tabela public.twilio_call_sessions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela twilio_call_sessions existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:800`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/twilio_call_sessions.md:7 RLS habilitado=sim; :9 policies =3 (:64 INSERT, :74-77 UPDATE, :84-87 SELECT dono/admin/manager); status/duration_seconds/recording_url/ended_at mutáveis e só created_at (:33). ausente: grep -n updated_at docs/contexto/supabase/tables/public/twilio_call_sessions.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5755 · Tabela public.whatsapp_conversations com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela whatsapp_conversations existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:825`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (docs/SCHEMA_CONVENTIONS.md:33-41).
- **Evidência:** docs/contexto/supabase/tables/public/whatsapp_conversations.md:7 RLS habilitado=sim; :9 policies =2 (:57 INSERT, :67-70 SELECT via sales.salesperson_id); status mutável e só created_at (:27, nullable). ausente: grep -n updated_at docs/contexto/supabase/tables/public/whatsapp_conversations.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5756 · Tabela public.whatsapp_template_versions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela whatsapp_template_versions existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:826`
- **O que falta:** updated_at NOT NULL DEFAULT now() (ou exceção de versões imutáveis documentada).
- **Evidência:** docs/contexto/supabase/tables/public/whatsapp_template_versions.md:7 RLS habilitado=sim; :9 policies =3 (:54-57 ALL admin, :64 INSERT, :74-77 SELECT autenticado); colunas id, template_id, body, version_number, created_by, created_at (:24). ausente: grep -n updated_at docs/contexto/supabase/tables/public/whatsapp_template_versions.md → 0 resultados. Critério do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' e docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5759 · Templates com merge tags (mergeTags.ts, message_templates)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Paridade.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:58`
- **O que falta:** Substituir merge tags no backend (process-cadence-tasks e sequence-runner) com o mesmo conjunto de src/lib/mergeTags.ts, carregando contexto de cliente/vendedor/negócio.
- **Evidência:** src/lib/mergeTags.ts:38-82 define tags cliente._/vendedor._/negocio._/data.hoje/data.amanha/singu._ e :148 applyMergeTags, mas o único uso é o preview da UI src/components/cadences/MergeTagPicker.tsx:48. O motor envia o texto cru: supabase/functions/process-cadence-tasks/index.ts:182 (text: step.template_content) e :195 (body: step.template_content), sem substituição. supabase/functions/sequence-runner/index.ts:48-69 resolve só nome/empresa/cargo/ultima_interacao/data.hoje e devolve `{{key}}` literal para o resto (:67). Tabela message_templates existe (snapshot tables/public/message_templates.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5760 · Timezone consistente entre inscrição e processamento de cadências

- **Tipo:** Service/lib
- **O que os docs afirmam:** useProspectCadenceMutations grava data local; process-cadence-tasks compara em UTC; display usa getLocalISODate.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:630-633`
- **O que falta:** Trigger gerar scheduled_date com (now() AT TIME ZONE 'America/Sao_Paulo')::date e mutation de inscrição usar data com TZ explícita (toBusinessDate/getLocalISODate).
- **Evidência:** Três convenções: src/hooks/cadences/useProspectCadenceMutations.ts:19 format(new Date(),'yyyy-MM-dd') (fuso do navegador, implícito); trigger public.generate_cadence_tasks (AFTER INSERT em prospect_cadences, docs/contexto/supabase/triggers.md:218) usa CURRENT_DATE sem SET timezone (docs/contexto/supabase/functions/public/generate_cadence_tasks__12ae32cb1ec02d01.sql:5,26) = fuso da sessão (UTC); supabase/functions/process-cadence-tasks/index.ts:94 toBusinessDate() em America/Sao_Paulo (supabase/functions/_shared/business-date.ts:15). Item declarado 'pendente' na fonte (docs/auditoria/RELATORIO_FALHAS.md:630-633).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3820 · Placeholder cadence_id em migration 20260508124844

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** cadence_id placeholder (mig/20260508124844:19).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:269`
- **O que falta:** coluna cadence_id sem FK no banco real e nunca lida/escrita por FollowUpTerritoryRules.tsx — placeholder confirmado, nunca preenchido pelo código.
- **Evidência:** Coluna cadence_id existe em public.follow_up_territory_rules (contexto/supabase/tables/public/follow_up_territory_rules.md linha 22: uuid, nullable), mas as constraints listadas na tabela real (linhas 29-31) só trazem follow_up_territory_rules_pkey, _salesperson_id_fkey e _whatsapp_template_id_fkey — nenhuma FK para cadence_id. grep 'cadence_id' em src/components/settings/FollowUpTerritoryRules.tsx → 0 ocorrências.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5765 · Tabela cadence_advanced_stats (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: stats de cadência; sem produtor. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.| O doc lista cadence_advanced_stats entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Comentário da migration diz "no futuro" (mig/20260508134301:29). \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DEAD_TABLES.md:29`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:52`, `docs/estado/11_DADOS_BANCO.md:163-163`
- **O que falta:** um consumidor real (hook, edge function, RPC ou trigger) ligado a um fluxo de UI ou cron que leia/grave em cadence_advanced_stats; hoje é tabela morta, só schema+RLS.
- **Evidência:** grep -rn "cadence_advanced_stats" src supabase/functions → só em src/integrations/supabase/types.ts:2142 (tipo auto-gerado); ausente de docs/contexto/supabase/triggers.md e functions.md; migration supabase/migrations/20260508134301_7ab33b60-c0d0-45ec-bb02-1821ac71c3aa.sql:31-40 só cria tabela+RLS, sem função/trigger escritora; docs/contexto/supabase/stats.md:346 confirma 0 linhas. Cético confirmado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5787 · Tabela public.scheduled_sends criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:204-204`
- **O que falta:** adicionar schedule-optimal-send e process-scheduled-sends à allowlist ACTIVE (.github/workflows/deploy.yml:144); hoje a function não é deployada, então o invoke falha (function not found) em produção.
- **Evidência:** Confirmado: UI/hook reais existem — src/hooks/sequences/useSendTimeOptimization.ts:67 (invoke 'schedule-optimal-send'), :88 e :121 (.from('scheduled_sends')), :104 (realtime). Porém grep -c "schedule-optimal-send" .github/workflows/deploy.yml = 0 e grep -c "process-scheduled-sends" .github/workflows/deploy.yml = 0 — nenhuma das duas está na allowlist ACTIVE (linha 144); cron.md não tem job para process-scheduled-sends. Cético confirmado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5789 · Tabela public.send_time_profiles criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:206-206`
- **O que falta:** adicionar send-time-optimizer à allowlist ACTIVE (.github/workflows/deploy.yml:144); hoje tabela/UI/rota/menu/hook existem mas a edge function que alimenta send_time_profiles não roda em produção.
- **Evidência:** Confirmado: rota /engagement/send-time registrada (src/routes/AppRoutes.tsx:327-328), menu 'Send Time IA' (src/components/layout/sidebar/sidebarMenuData.ts:116), hook real src/hooks/engagement/useSendTimeOptimization.ts:36 (invoke 'send-time-optimizer') e :81 (.from('send_time_profiles')). Porém grep -c "send-time-optimizer" .github/workflows/deploy.yml = 0 — não está na allowlist ACTIVE (linha 144). Cético confirmado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5793 · Tabela sdr_alert_history (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `actual_value` DECIMAL em `sdr_alert_history`; não existe no snapshot real (tables/public/sdr_alert_history.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador.| O dicionário lista a coluna `alert_type` TEXT em `sdr_alert_history`; não existe no snapshot real (tables/public/sdr_alert_history.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DATA_DICTIONARY.md:5569`, `docs/DATA_DICTIONARY.md:5566`, `docs/estado/11_DADOS_BANCO.md:205-205`
- **O que falta:** Deployar sdr-consecutive-alerts (incluir na allowlist de deploy.yml:144) ou apontar o cron 82 para uma function deployada. Corrigir docs/DATA_DICTIONARY.md:5566-5569, que cita actual_value e alert_type, colunas inexistentes.
- **Evidência:** Tabela existe com RLS e 1 policy, mas só tem 7 colunas (id, created_at, triggered_by, sdrs_notified, threshold_used, sdr_details, admin_emails), sem actual_value nem alert_type (contexto/supabase/tables/public/sdr_alert_history.md). O único escritor é supabase/functions/sdr-consecutive-alerts/index.ts:411 e :502, e essa function está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (na lista expandida só aparecem auto-enroll-cadence e sequence-runner). O cron 82 existe (cron.md:45), mas aponta para essa function não deployada. stats.md:394 mostra 0 linhas. Leitores na UI: src/components/sdr/SDRAlertHistory.tsx:111, src/hooks/admin/useAdminStats.ts:43/57 e src/hooks/useSDRAlertNotifications.ts:42.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5794 · Tabela sdr_performance_settings (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: settings SDR; sem leitor. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| O doc lista sdr_performance_settings entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Settings SDR sem leitor.
- **Fontes:** `docs/DEAD_TABLES.md:43`, `docs/estado/11_DADOS_BANCO.md:205-205`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:51`
- **O que falta:** Executar a remoção planejada (migration drop_dead_sdr_performance_settings com snapshot _tomb_) ou ligar a tabela a uma tela de configurações SDR com um hook leitor/escritor.
- **Evidência:** Tabela existe com RLS, 1 policy e o trigger set_updated_at (triggers.md:316), e tem 0 linhas (stats.md:395). Não tem consumidor: `grep -rn sdr_performance_settings src supabase/functions| grep -v types.ts` → 0 resultados; também não aparece em views.md, cron.md nem functions/. A remoção ficou só no plano (docs/DEAD_TABLES.md:43): `ls supabase/migrations \| grep drop_dead.*sdr` → 0 resultados. A única migration que cita a tabela é a de criação, 20260511141834_310eb6b0-f9b9-4a42-bac2-39a65a44f0e4.sql.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5795 · Tabela sequence_enrollments (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Tabela sequence_enrollments existe mas estava com 0 linhas em produção; motor de prospecção nunca exercido.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:206-206`, `docs/benchmark/RAMPER_2026-07.md:22`
- **O que falta:** Uma UI de inscrição que use useEnrollContacts e a function sequence-enroll deployada (incluída em deploy.yml:144). Sem isso não há como criar inscrições.
- **Evidência:** Tabela existe com RLS, 4 policies e triggers de updated_at (triggers.md:320-321), mas tem 0 linhas (stats.md:162). O único INSERT/upsert é supabase/functions/sequence-enroll/index.ts:86, e sequence-enroll está fora da allowlist de deploy.yml:144. O hook chamador, src/hooks/sequences/useEnrollContacts.ts:10-14, não é montado em lugar nenhum: src/pages/SequencesPage.tsx:10 importa só useTriggerSequenceRunner. Nenhuma função SQL faz INSERT na tabela (merge_clients só faz UPDATE, linha 59). Os demais acessos só leem ou atualizam: SDRSequenceOrchestrator.tsx:35, useSequenceEnrollments.ts:27, sequence-runner/index.ts:93/115/249.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5796 · Tabela sequence_step_executions (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Tabela sequence_step_executions existe mas estava com 0 linhas em produção; motor de prospecção nunca exercido.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:207-207`, `docs/benchmark/RAMPER_2026-07.md:22`
- **O que falta:** Liberar a inscrição em sequências (UI com useEnrollContacts e sequence-enroll deployada) para o runner ter o que executar. Avaliar o deploy de sequence-record-reply e whatsapp-inbound-webhook.
- **Evidência:** Tabela existe com RLS e 0 linhas (stats.md:225). O escritor sequence-runner está na allowlist de deploy.yml:144 e roda pelo cron 77 a cada 5 min (cron.md:40), mas só processa sequence_enrollments (sequence-runner/index.ts:93). Essa tabela não tem caminho de inserção em produção: sequence-enroll está fora da allowlist e useEnrollContacts não é montado (SequencesPage.tsx:10). Os outros escritores citados, whatsapp-inbound-webhook e sequence-record-reply, também estão fora da allowlist.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5797 · Tabela sequences (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Tabela sequences existe mas estava com 0 linhas em produção; motor de prospecção nunca exercido. \| sequences, sequence_steps, sequence_enrollments, sequence_step_executions, sequence_step_variants, sequence_step_assignments — todas count(*)=0. Módulo inteiro (1413 linhas de UI + 422 de sequence-runner) nunca teve uma sequência criada.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:207-207`, `docs/benchmark/RAMPER_2026-07.md:22`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:98-109`
- **O que falta:** Botão ou diálogo de inscrição que use useEnrollContacts, mais o deploy de sequence-enroll.
- **Evidência:** Tabela sequences existe com RLS e 4 policies. Rota /sequences registrada em src/routes/AppRoutes.tsx:321, CRUD em src/hooks/sequences/useSequences.ts:27/42/63/89 e runner com cron 77 (cron.md:40). Falta o fio central do módulo: a inscrição de contatos. useEnrollContacts (src/hooks/sequences/useEnrollContacts.ts:10) não é montado, e sequence-enroll está fora de deploy.yml:144. sequences, sequence_enrollments e sequence_step_executions têm 0 linhas (stats.md:321, 162, 225).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3824 · Tipos de step de cadência: email, call, task, linkedin, whatsapp

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Cinco tipos de passo.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:184-184`
- **O que falta:** inconsistência front-banco: o tipo ActionType do front permite 'task', valor que o CHECK constraint do banco real (sem 'task', com 'other') rejeitaria num insert/update real.
- **Evidência:** Coluna real é action_type (contexto/supabase/tables/public/cadence_steps.md linha 22), com CHECK cadence_steps_action_type_check = ARRAY['email','call','linkedin','whatsapp','meeting','other'] (linha 37) — 6 valores no banco real, sem 'task'. src/hooks/cadences/useCadenceQueries.ts:6-7 declara `export type ActionType = 'email'| 'call' \| 'linkedin' \| 'whatsapp' \| 'meeting' \| 'task' \| 'other'`, incluindo 'task' que o CHECK do banco rejeitaria.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5798 · View public.sequence_variant_performance retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:271-271`
- **O que falta:** Liberar a inscrição em sequências (useEnrollContacts montado e sequence-enroll deployada). Até lá, ABTestPanel e StepVariantBadge ficam sempre vazios.
- **Evidência:** A view existe (views.md:746) e tem consumidores montados: useSequenceVariantsOverview.ts:42, usado em ABTestPanel, que é montado em SequencesPage.tsx:39/122; e useStepVariants.ts:47, usado em StepVariantBadge, dentro de SequenceStepCard e de SequenceBuilder.tsx:11. A fonte da view é sequence_step_executions, que tem 0 linhas e não tem caminho de alimentação em produção (ver F5795/F5796). Por isso a view retorna vazio de forma estrutural.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2517 · Testes de cadências/multicanal (cadences 0/22, sequences 0/20, multichannel 0/11, engagement 0/21; hooks 0/30)

- **Tipo:** Teste
- **O que os docs afirmam:** Diretórios sem nenhum teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:98`
- **O que falta:** Ao menos um teste em src/components/multichannel/ e em src/components/engagement/; testes para os hooks de src/hooks/sequences/, src/hooks/engagement/ e src/hooks/multichannel/.
- **Evidência:** src/components/cadences/ agora tem EnrollCadenceDialog.test.tsx e ContactRulesDialog.test.tsx; src/components/sequences/ tem sendTimeHelpers.test.ts — ambos diretórios passam no critério 'ao menos um teste'. Porém src/components/multichannel/ (11 arquivos: ChannelChart.tsx, MultichannelDashboard.tsx etc.) e src/components/engagement/ (18 arquivos) continuam com 0 arquivos _.test._ (find src/components/multichannel -iname '_.test._' → 0 resultados; idem engagement). Hooks do domínio seguem majoritariamente sem teste: src/hooks/cadences (18 hooks, 2 testados: useCadenceChannelStats.test.ts, useCadenceReport.test.tsx), src/hooks/sequences (9 hooks, 0 testados), src/hooks/multichannel (2 hooks, 0 testados no próprio diretório — só existe src/hooks/useMultichannel.test.tsx fora da pasta), src/hooks/engagement (6 hooks, 0 testados).| cético: find -iname '_.test._' por diretório: src/component…

### F5800 · Função de trigger `trg_activities_auto_pause_sequences`

- **Tipo:** Trigger
- **O que os docs afirmam:** API.md lista a function SQL `trg_activities_auto_pause_sequences` com última definição em 20260417110613_75829d1b-cd98-4ce9-b51b-2c0ba819bf43.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:753-753`
- **O que falta:** Liberar a inscrição em sequências (ver F5795). Opcional: indicar o schema private em docs/API.md:753.
- **Evidência:** O trigger trg_activities_auto_pause (AFTER INSERT ON activities, enabled) executa private.trg_activities_auto_pause_sequences (triggers.md:20). A função existe só no schema private (functions/private/trg_activities_auto_pause_sequences__12ae32cb1ec02d01.sql); não há nada em functions/public. O trigger só pausa linhas de sequence_enrollments, que tem 0 linhas (stats.md:162) e não tem caminho de inserção em produção (sequence-enroll fora de deploy.yml:144; useEnrollContacts não montado). Na prática fica inerte.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5804 · Trigger trg_lead_scores_history AFTER INSERT OR UPDATE OF score ON lead_scores

- **Tipo:** Trigger
- **O que os docs afirmam:** Alimenta lead_score_history (1221 linhas) refletindo as 2 execuções de lead-scoring.
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:173-173`
- **O que falta:** Incluir lead-scoring na allowlist de deploy.yml:144 e, se fizer sentido, criar um cron de recálculo.
- **Evidência:** O trigger trg_lead_scores_history (AFTER INSERT OR UPDATE OF score ON lead_scores, enabled) executa public.record_lead_score_history (triggers.md:178); lead_score_history tem cerca de 1.2k linhas (stats.md:29). O único escritor de lead_scores é supabase/functions/lead-scoring/index.ts:213-215 (upsert), e lead-scoring está fora da allowlist de deploy.yml:144. Não há cron para ele (`grep lead-scor cron.md` → 0 resultados). As outras edges só fazem SELECT: next-best-action:194, predictive-intelligence:105, sales-assistant-chat:195/309, predictive-scoring-explain:140/158. A UI chama a edge em src/hooks/useLeadScoring.ts:111/268, mas essa edge não roda em produção. Com isso o histórico deixou de ser alimentado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

## Não verificável (2)

### F2455 · SMTP custom Resend com domínio promobrindes.com.br verificado

- **Tipo:** Doc/config
- **O que os docs afirmam:** SMTP próprio em vez do compartilhado; SPF/DKIM.
- **Fontes:** `docs/AUTH_CONFIG.md:44-47`
- **O que falta:** Acesso ao painel Supabase (Authentication → SMTP Settings) para confirmar se o SMTP custom está ativo.
- **Evidência:** Exige inspecionar Project Settings → Authentication → SMTP Settings no painel do Supabase, fora do repositório e do snapshot de contexto fornecido (que cobre tabelas/views/functions/cron, não configuração de Auth/SMTP). docs/AUTH_CONFIG.md:42-47 é checklist de "valor recomendado", não confirmação de estado atual.| cético: Confirmado: configuração de SMTP customizado fica em Project Settings → Authentication → SMTP Settings no painel do Supabase, fora do repositório e dos snapshots de contexto disponíveis (tables/views/functions/cron/policies — nenhum cobre configuração de Auth/SMTP). docs/AUTH_CONFIG.md:44-47 é checklist de valor recomendado, não confirmação de estado atual.

### F6318 · Secret de função RESEND_API_KEY ausente — envio de e-mail responde 503

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sem RESEND_API_KEY configurado, as edge functions que enviam e-mail (cadências SDR, notificações) respondem 503 em vez de enviar e-mail real. [possível relação com item já auditado F2452 "Secret de edge RESEND_API_KEY" — confirme se é o mesmo fato ou um fato adicional/mais recente antes de dar veredito]
- **Fontes:** `PENDENCIAS.md:28`
- **O que falta:** confirmar no Dashboard e com envio de e-mail real.
- **Evidência:** RESEND_API_KEY lido em send-password-reset/index.ts, access-denied-alerts/index.ts etc. Sem acesso a secrets nem a teste de envio real.| cético: Mesma limitação de acesso de F6317 — nenhum MCP conectado ao projeto correto nem ferramenta para ler secrets de função.
