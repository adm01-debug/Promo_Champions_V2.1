# Itens que dependem do dono — 335

Decisão, credencial de terceiro, custo ou aprovação (regra 8 do AGENTS.md). Agrupados por módulo. Detalhe em [itens.csv](itens.csv).

## Clientes, contas e agenda (4)

- **F0051** Edge de sync com OAuth Google/Microsoft/iCloud, tabela de tokens/mapeamento com RLS, cron e UI de conexão.
- **F0052** Embed de Google Docs/Office, vínculo documento↔registro com RLS e auth no provedor.
- **F0058** Cadastrar destinatário em notification_preferences e confirmar RESEND_API_KEY; depois validar uma linha em email_logs. Não há notificação in-app.
- **F4160** Manter um só trigger de total_value em sales e recalcular clients.total_value já gravado (corrige dado em produção).

## Customer Success (4)

- **F0085** Confirmar no painel de secrets se ZENDESK*\*/FRESHDESK*\*/INTERCOM_ACCESS_TOKEN existem; indício forte de que não: nenhum ticket externo sincronizado.
- **F0091** Credenciais por tenant (tabela/Vault com RLS) e cron chamando helpdesk-sync; credenciais de terceiros pelo dono.
- **F0092** Configurar FRESHDESK_DOMAIN/FRESHDESK_API_KEY (credencial do dono) e agendar sync. Código (vínculo, paginação, upsert) já corrigido.
- **L2446** PR #973 aberta: crons de Customer Success (renewal-automation, helpdesk-sync) e cron aceito nas expansões

## Dados e banco (28)

- **F0155** Retenção de objetos de storage (função + cron sobre storage.objects) e a decisão sobre antivírus, que traz custo ou serviço externo.
- **F0176** Aval do dono para apagar as 22 candidatas (etapa 207). Também falta decisão para as demais tabelas vazias e views fora das 31 órfãs.
- **F0244** Contratar/ativar PITR (add-on pago; decisão de custo). Backup off-site já funciona.
- **F0283** Confirmar tier e PITR (add-on pago) e registrar em DR_PLAN. O backup off-site já opera.
- **F0285** Nomear a região secundária. Uma réplica real tem custo.
- **F0340** Staging (custo) e ciclo REVOKE→telemetria→janela→DROP para as views e índices duplicados.
- **F0369** O dono decidir entre manter, marcar por flag ou purgar a massa de teste; depois executar a purga ou a flag e excluir esses registros de BI, ranking e metas.
- **F0380** Autorizar e executar o DELETE do registro de sonda e proteger scripts/seed-probe.ts, que ainda grava notes '**probe**'.
- **F0444** Migration de DROP das 5 fn*test*_ e das tabelas marcadas 'Apagar' (ab_tests, experiments_) após aval do dono.
- **F0448** Parecer por índice e migration DROP INDEX aprovada pelo dono.
- **F0451** Decidir ON DELETE nas 7 FKs → auth.users ou registrar aceite.
- **F0452** Reescrever policies com (select auth.uid()), consolidar permissivas múltiplas, relatório de índices.
- **F0459** Parecer nominal e migration DROP INDEX dos duplicados.
- **F0463** Parecer por índice sem scan e migrations DROP INDEX autorizadas.
- **F0466** Proposta formal por par e DROP INDEX dos duplicados restantes após aval.
- **F0475** Revogar TRUNCATE do default ACL de supabase_admin (exige supabase_admin/suporte Supabase); hoje só mitigado.
- **F0500** Parecer por índice (idx_scan, tamanho, EXPLAIN) e DROP INDEX aprovado.
- **F0501** Medição por grupo e migration DROP INDEX após aprovação.
- **F0505** Lista nominal validada + DROP INDEX aprovado, ou decisão de manter.
- **F0507** Revisão nominal de pg_stat_user_indexes e DROP INDEX aprovado.
- **F3285** Migration de DROP das candidatas 'Apagar' após janela de 30 dias e aval.
- **F4334** Provedor real de enriquecimento de pessoa (credencial/contrato) gravando em person_intelligence.
- **L2376** Limpeza resíduo E2E (24 contas)
- **L2457** Repo não reconstrói o banco do zero (\_internal_secrets usada em julho e criada só em novembro; tabela deals fantasma)
- **E004** Versões de migration continuam datadas no futuro (até 20261209000000, e 20261208460000/…530000 com hora 46/53 inválida); o gate exige versão estritamente maior, então quem usar o timestamp de hoje é recusado [depende do dono]
- **E022** Três CHECK seguem NOT VALID: quotes_total_value_non_negative, orders_total_non_negative, lead_scores_score_range [depende do dono]
- **E023** commissions sem CHECK de valor (aceita negativo) e quote_items sem CHECK de quantidade/preço [depende do dono]
- **E045** As duas migrations com BOM UTF-8 continuam com BOM [depende do dono]

## Forecast, BI e relatórios (7)

- **F0602** Falta comprovar uma execução real, como o próprio item exige: linha em scheduled_report_runs e objeto no bucket report-snapshots. Hoje não há nenhum relatório agendado para gerar uma.
- **L2444** PR #960 aberta: forecast deixa de zerar o score (total_score→score), retenção de cron_failure_alerts e gate de tabela inexistente
- **L2452** Receita ganha 100% composta de dado de teste (excluir por flag ou purgar)
- **L2470** Dados semeados em produção (**aug2026**, Cliente Demo, E2E) continuam presentes
- **E011** Token do relatório público ainda vai na URL (?token=) além do header; a função ainda aceita token por query [depende do dono]
- **E035** view_count do relatório público é lido-somado-gravado (não atômico) [depende do dono]
- **E048** Relatório de atividades da equipe ainda lê activities do período inteiro sem paginação (trunca em 1000 linhas); #803 paginou outros hooks, não este [depende do dono]

## Gamificação e Arena (5)

- **E003** award_bonus_if_eligible (SECURITY DEFINER) não confere trigger_condition: qualquer vendedor chama a RPC direto e recebe qualquer prêmio ativo global (status pending, entra na fila de pagamento). O 009 só corrigiu o fallback do navegador [d…
- **E005** Ranking mensal não chega à avaliação de premiação: monthlyRank segue null fixo, toda premiação por rank_top nunca é atingida [depende do dono]
- **E018** Premiação conta venda excluída e venda de qualquer status: consulta de sales do mês sem deleted_at e sem filtro de ganho [depende do dono]
- **E021** Total de premiações soma computed_amount de bônus fixos (R$) e percentuais na mesma conta [depende do dono]
- **E058** Duas tabelas de nível do vendedor continuam coexistindo (useSalespersonXP vs lib/gamification) [depende do dono]

## IA e coaching (6)

- **F1122** Integração OAuth e webhook de gravação com Zoom/Meet/Teams. Exige conta e credenciais desses provedores.
- **F1126** A integração não existe. Exige credenciais de terceiros.
- **F6320** Confirmar ELEVENLABS_API_KEY no painel de secrets e fazer uma chamada real de voz.
- **F5281** O deploy foi resolvido, mas a view continua vazia: coaching_sessions tem 0 linhas, nenhuma concluída. O KPI de ROI usa uma constante fixa (10 negócios) em vez de dado real, em coaching-impact-summary/index.ts. As sessões precisam ser regis…
- **L2379** Secrets helpdesk + OPENROUTER (helpdesk-sync, executive-briefing)
- **L2442** PR #965 aberta: pilha de 11 PRs (MFA SMS real, callAi retry/circuit, secrets-health, Bitrix fora do cron, auto-enroll log, etapa 26, gate service_role, loop do CI alert)

## Infra, CI, testes e deploy (90)

- **F1169** Acesso aos painéis n8n/Zapier do dono para confirmar ausência de agendador externo.
- **F3622** Acesso à máquina local do dono para checar repo-maintenance.timer.
- **F1176** Provisionar conta/segundo admin @promo-ops ou removê-la; refletir em DR_PLAN.md.
- **F1177** Segundo owner real (bus factor 1).
- **F1184** Ligar promochampions.com.br à Vercel ou setar VITE_CANONICAL_URL no domínio real.
- **F1203** Required reviewers no environment Production (exige segundo revisor) e conta @promo-ops.
- **F1206** Listar nomes de secrets do projeto (Management API) para confirmar ALERT_FROM_EMAIL.
- **F1207** Decisão de custo: projeto Supabase de staging + secrets.
- **F1209** Dono confirmar no painel Lovable a desativação do app legado.
- **F1221** Ata formal go/no-go assinada pelo dono referenciando prod-readiness e backlog B1-B18.
- **F1224** Confirmar o PITR e os backups pela API. Ligar o PITR é um add-on pago e depende do dono.
- **F1262** Criar um projeto Supabase de staging (custo) e referenciá-lo, ou remover o arquivo.
- **F1338** Acesso ao painel Lovable para desligar ou redirecionar championgifts.lovable.app.
- **F1395** Corrigir CODEOWNERS (owner @promo-ops inválido) e ativar require_code_owner_review por path (.github/workflows/**, supabase/migrations/**) com 1 aprovação; exige 2º revisor humano.
- **F1462** Provisionar a conta @promo-ops ou removê-la do CODEOWNERS, e criar catálogo de owner e criticidade por ativo em mapa-do-sistema.md.
- **F1496** Provisionar um projeto Supabase de staging (custo), preencher o ref em docs/STAGING.md e criar o deploy de staging no CI.
- **F1500** Dono confirmar no painel (Edge Functions → Secrets) se METRICS_INGEST_URL existe.
- **F1502** Cadastrar o monitor de uptime num provedor externo e registrar o link no RUNBOOK.
- **F1512** Dono informar os nomes e canais reais da escala de contatos.
- **F1519** Dono confirmar no painel do Supabase se o PITR está ativo; é add-on pago.
- **F1524** Provisionar @promo-ops e criar catálogo de owner, criticidade e SLA para tabelas, jobs, buckets e integrações.
- **F1543** Projeto Supabase de staging (custo) + env de Preview na Vercel apontando para ele.
- **F1546** Provisionar projeto promo-champions-staging (custo/decisão) e referenciá-lo em config.staging.toml/STAGING.md/workflows.
- **F1566** Apagar scripts/seed-probe.ts e entradas em automation.config.json:714/AUTOMACAO_LOCAL.md:122; remover a linha **probe** de activities em produção (deleção de dado).
- **F1575** Dono decidir/aplicar strict=true, >=1 aprovação e code owners no ruleset 22148182 (exige 2º revisor, ver F1603).
- **F1585** Decisão de custo: Supabase Branching ou projeto staging; apontar e2e para ele.
- **F1598** Criar secrets opcionais SLACK*CI_WEBHOOK_URL, N8N_ALERT*_, AWS*BACKUP*_ (credenciais de terceiros) para alertas/backup S3; SUPABASE_DB_PASSWORD ausente mas o passo faz skip.
- **F1603** Criar segunda conta admin (GitHub e Supabase), convidar e ajustar CODEOWNERS/DR_PLAN.
- **F1604** Confirmar VITE_SENTRY_DSN em Production na Vercel e chegada de eventos (conta Sentry).
- **F1608** Configurar VITE_SENTRY_DSN na Vercel e cadastrar monitor externo (conta de terceiro), registrando link em RUNBOOK.md:118. Cron e health já resolvidos.
- **F1609** Criar status page no provedor de uptime (conta externa) e registrar link no RUNBOOK; function health já deployada.
- **F1617** Ativar sha_pinning_required=true (config de CI, regra 5.8: dono).
- **F3627** A function foi publicada e responde 200. Falta configurar o monitor de uptime externo (conta UptimeRobot/BetterStack).
- **F1686** Configurar VITE_SENTRY_DSN na Vercel (conta Sentry) e um monitor de uptime externo. O 'health' já está publicado.
- **F1688** Dar ao token do conector MCP Vercel acesso ao projeto promo-champions-v2-1 no team juca1.
- **F1691** Criar o secret SLACK_CI_WEBHOOK_URL ou N8N_ALERT_WEBHOOK_URL no repo (precisa de webhook Slack/N8N do dono). O código já está pronto.
- **F1694** Igual ao F1691: cadastrar SLACK_CI_WEBHOOK_URL ou N8N_ALERT_WEBHOOK_URL.
- **F1696** Testar db_query pelo gateway com token válido e confirmar que o token colado no chat em 13/11 foi revogado. As duas coisas exigem o token ou o painel do Worker.
- **F1697** Criar a conta no provedor de uptime e cadastrar os 3 monitores. O pré-requisito da function health já está pronto.
- **F1699** O dono criar a conta/DSN do Sentry e definir VITE_SENTRY_DSN no projeto Vercel de produção.
- **F1700** Criar o monitor externo (F1697) e registrar o link da status page em RUNBOOK.md.
- **F1702** Conta no provedor de uptime e cadastro dos monitores. A health já está publicada e responde 200.
- **F6346** Colocar crédito no Vercel Agent ou desligar o app. Não bloqueia merge.
- **F1757** Heartbeat externo, ambiente staging e registro do teste de alerta ≤15 min.
- **F1758** Projeto Supabase de staging e aplicação prévia nele. Hoje migrations vão direto ao canônico via auto-apply-migrations.yml.
- **F1800** Drill de restore diário foi codado (04/12) mas ainda não rodou; PITR não contratado.
- **F1801** Staging/canário com rollback automático.
- **F1802** Ata go/no-go após drill e canário.
- **F1806** Primeiro run verde do drill com RTO publicado; PITR, Storage e secrets fora do drill.
- **F1807** Aprovação nominal do dono para o lote de remoção (etapa 207) e drop.
- **F1808** Igual F1801: canário com rollback automático.
- **F1816** Projeto/branch Supabase de staging real e workflow de dry-run de migrations/deploy.
- **F1836** Provisionar staging e workflow de dry-run.
- **F1852** Login supervisionado via recovery code e registro em docs/postmortems/.
- **F1853** Decisão de contratar add-on PITR ou formalizar substituição pelo drill do dump.
- **F1854** Restore em projeto Supabase de staging real (custo); substituto em container ainda sem execução.
- **F5348** Projeto Supabase de staging ou banco efêmero, com VITE*SUPABASE*\* de não-produção no Preview e nos E2E. Depende de custo e decisão do dono.
- **F1938** Ambiente isolado (staging/branch Supabase ou supabase start no runner) para o E2E; hoje roda contra produção.
- **F1943** Banco staging/efêmero e troca de URL/secrets nos jobs e2e e quote-to-sale.
- **F2097** Criar secrets N8N_ALERT_WEBHOOK_URL e/ou SLACK_CI_WEBHOOK_URL (webhook externo).
- **F2113** Criar \_notify.yml (workflow_call) e o secret de webhook.
- **F2146** Configurar SLACK_CI_WEBHOOK_URL (webhook externo); jobs já existem.
- **F2147** Configurar o secret de webhook para o step if: failure() notificar.
- **F2165** Criar o secret SLACK_CI_WEBHOOK_URL. Sem ele, os jobs notify-failure só registram no log e não enviam nada.
- **F5387** Criar os secrets AWS*BACKUP*\* e as vars de bucket (custo e credencial AWS). Até lá o backup fica só como artifact de 7 dias.
- **L2365** Laço do Dependabot sem CI Gate (PAT)
- **L2373** Alerta Slack + cobertura de testes
- **L2381** E2E_TEST_EMAIL/PASSWORD
- **L2382** Copilot Code Review App
- **CI-06** Deploy automático disparado por tag do release-please (PAT)
- **CI-12** PAT para o laço Dependabot (push do deno.lock não dispara CI Gate)
- **CI-14** Ruleset strict_required_status_checks_policy=true / merge queue
- **CI-17** Edge Lint, Bundle, Request-Id, Migrations Gate e Security Audit dentro do gate obrigatório
- **CI-18** Exigir aprovação / dismiss_stale / linear history / só squash
- **CI-19** CODEOWNERS inválido (@promo-ops inexistente)
- **CI-20** require_code_owner_review para workflows/ e migrations/ + ruleset extra para .github/workflows
- **CI-35** Pinar @lhci/cli (QA semanal instala global 0.14.x sem lock)
- **CI-38** Environment ci-integration com secrets sensíveis restritos por branch
- **CI-39** Remover secret SUPABASE_DB_URL
- **CI-40** SUPABASE_ACCESS_TOKEN dedicado de escopo mínimo
- **CI-43** Rotação trimestral de secrets com lembrete agendado
- **CI-44** Parar de testar contra produção: banco efêmero (supabase start/db reset) ou staging
- **CI-45** Job 'Migrations apply cleanly' (db reset em PR de migration)
- **CI-54** Canal de alerta de falha de CI (N8N/Slack) configurado
- **CI-70** Deploy de edge functions com aprovação no environment Production
- **CI-71** deploy.yml ainda contém 'supabase db push --linked' (proibido pelo AGENTS §7)
- **L2445** PR #969 aberta: alerta de WAL que nunca dispara (pg_ls_waldir sem permissão + pg_size_pretty→NaN), resgate da #919
- **E026** Despachante de cron voltou a ser fire-and-forget: a versão viva de trigger_internal_edge_job faz net.http_post direto e não registra em edge_retry_events, então retry_pending_internal_edge_jobs não vê nada e o job sai 'succeeded' com qualq…
- **E047** health responde version 'dev' porque nenhum workflow define APP_VERSION; o front não expõe versão [depende do dono]
- **E064** Deploy Pipeline segue tratando health check != 200 como ::warning:: e terminando verde [depende do dono]

## Integrações e webhooks (38)

- **F2199** O dono precisa cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET (credencial do Bitrix24) ou desligar o cron bitrix24-sync-hourly.
- **F2208** Cadastrar o secret BITRIX24_CLIENT_ID (credencial do app Bitrix24 do dono).
- **F2209** Cadastrar o secret BITRIX24_CLIENT_SECRET.
- **F2210** Cadastrar o secret BITRIX24_DOMAIN.
- **F2214** Cadastrar BITRIX24_CLIENT_ID/SECRET/DOMAIN. Os dois leitores não rodam sem eles.
- **F2216** Fluxo real não funciona: todo POST em receive-quote-sync volta 401 e nenhum sync foi gravado. Conferir/alinhar QUOTE_SYNC_WEBHOOK_SECRET/PROMOGIFTS_WEBHOOK_SECRET com o emissor; listagem de secrets não verificável nesta sessão.
- **F2218** Cadastrar V4_CALLBACK_URL e V4_CALLBACK_API_KEY (credencial do parceiro V4).
- **F2227** Só o OAuth Bitrix24: cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET e autorizar o app para gravar tokens. whatsapp-inbound-webhook e send-push-notification já estão deployadas.
- **F2228** Faltam os secrets BITRIX24\_\* e a autorização OAuth (tokens em portfolio_settings); também falta algum log com status success.
- **F2232** Credenciais Bitrix24 em produção para a sync preencher bitrix_id.
- **F2234** Conferir no painel se EVOLUTION*\*, N8N_API_KEY e VAPID*\* estão cadastrados. As functions de push já estão deployadas.
- **F2237** Secrets BITRIX24\_\* e um token persistido e renovado.
- **F2246** Twilio e elevenlabs-stt já estão deployadas. Falta cadastrar credenciais Twilio (channel_credentials está vazio) e decidir o provedor de assinatura digital, que segue desabilitada.
- **F2247** Credenciais Bitrix24 em produção e uma sync bem-sucedida.
- **F2249** Credenciais Bitrix24 para o OAuth fechar; opcionalmente uma entrada no menu lateral.
- **F2250** Secrets BITRIX24\_\* e logs com status de sucesso.
- **F2251** Secret configurado e uma chamada real bem-sucedida ao Bitrix24.
- **F2253** test-integration-connection já está deployada. Falta cadastrar uma conexão com um Supabase externo real (credenciais) e registrar uma chamada bem-sucedida.
- **F2258** Tudo: conector ERP, credenciais, mapeamento, cron e UI.
- **F2264** Marcar P080 no checklist. Faltam credenciais Twilio e a decisão sobre o provedor de assinatura digital. Twilio e elevenlabs-stt já estão deployadas.
- **F2265** As duas funções estão deployadas, mas a sincronização de cotações nunca deu certo. receive-quote-sync recusa todo POST (401 HMAC ou 405) e receive-quote-webhook não recebe nenhum POST. Falta alinhar QUOTE_SYNC_WEBHOOK_SECRET/API_KEY e o mé…
- **F6321** Cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET. Confirmado que continuam ausentes.
- **F6322** Confirmar SLACK_ALERT_WEBHOOK_URL e SLACK_WEBHOOK_URL e uma notificação real.
- **F5481** Executar drop com snapshot _tomb_ (aval do dono, irreversível) ou registrar decisão de manter.
- **L2377** Secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET
- **CI-23** sha_pinning_required=true no repositório
- **CI-25** actionlint + zizmor em PR/pre-commit
- **CI-26** persist-credentials: false em todos os checkouts
- **CI-27** Remover actions: write desnecessário e permissions mínimas por job
- **CI-29** CodeQL analisando a linguagem 'actions' (os próprios workflows)
- **CI-30** CodeQL separar security-extended (bloqueante) de quality + regra code_scanning no ruleset
- **CI-33** Secret scanning non-provider patterns + validity checks
- **L2440** PR #967 aberta: webhooks de saída com produtor real (fila webhook_outbox), resgate da #884
- **L2467** bitrix24-sync falha 100% por secret BITRIX24_DOMAIN ausente
- **N086** Ramo de teste do Bitrix24 chama bitrix24-oauth com anon key — sai junto com o Bitrix [secrets: EXTERNAL_SUPABASE_ANON_KEY]
- **E028** Assinaturas de webhook Win/Loss: listagem faz select('\*') (segredo vai para o navegador) e a criação pela tela não grava secret → entregas sem assinatura [depende do dono]
- **E029** webhook_allowed_domains (allowlist fail-closed das entregas de webhook) continua vazia e sem tela: entrega de webhook a domínio de cliente só liga por SQL manual [depende do dono]
- **E030** Dois crons de retenção da deduplicação de webhook com janelas diferentes (30 dias e função de 90) [depende do dono]

## Outros (11)

- **F2330** Montar o lote de remoção (evidência, impacto, rollback, backup por item) e registrar aprovação/rejeição nominal do dono.
- **L2450** PR #784 (Dependabot leaflet.markercluster 2.0.0) parada há 4 dias com check bloqueado
- **L2451** PR #793 release-please 1.12.0 aberta desde 01/12
- **E014** Aprovação comercial marca 'approved' mesmo se a escrita da mudança (sales_goals/race_scoring_rules/salesperson_commission_configs) falhar: os três awaits não checam error [depende do dono]
- **E020** Markup médio ainda é média aritmética de percentuais, não ponderada pela receita: venda de R$200 com 300% pesa igual a uma de R$20 mil com 10% [depende do dono]
- **E033** /vendedor/:id continua só autenticado (sem papel) e o id da URL vai cru para filtros .or() do PostgREST; o painel financeiro de qualquer vendedor depende só da RLS [depende do dono]
- **E036** Importação de CSV ainda faz split(delimiter) ingênuo: campo entre aspas com vírgula desloca as colunas seguintes e grava dado errado no cliente [depende do dono]
- **E049** Hooks de BI, closer/vendedor e cliente seguem trazendo sales inteira para agregar no navegador, sem RPC de agregação [depende do dono]
- **E057** continue-on-error saiu do job mas continua no step do release-please: falha da automação de release segue sem alarme [depende do dono]
- **E063** enforce_status_transition continua liberando escrita de service_role/cron sem validar transição (escritas de sistema fora da máquina de estados) [depende do dono]
- **E065** Bucket avatars continua público; decisão do dono pendente [depende do dono]

## Pipeline e leads (11)

- **F2375** Contratar/integrar fornecedor de base de empresas/LinkedIn.
- **F2376** Fonte externa de intent/news + edge com cron gravando em buying_signals + UI por conta.
- **F2377** Edge de verificação de e-mail com provedor externo e status no contato.
- **F2379** Contratar fornecedor (com base legal LGPD), trocar o 503 pela chamada real e gravar em enriched_company_intelligence.
- **F2380** Integração oficial LinkedIn Sales Navigator (contrato).
- **F2381** Fornecedor de people intelligence, tabela de mudança de cargo e alertas.
- **F2382** Edge com Twilio Lookup (custo por consulta) chamada ao salvar contato.
- **F2397** Coletor + provedor de reverse-IP para resolver empresa e popular website_visitor_logs.
- **F5546** O código está ligado (CRUD na UI e trigger ativo), mas falta cadastrar regras reais. Com 0 regras, nenhum lead é atribuído: lead_assignments continua com 0 linhas.
- **F3766** Base pesquisável de empresas/contatos (tabela RLS, hook, tela) — exige fonte de dados externa paga.
- **L2368** UF do cliente para roteamento

## SDR, cadências e e-mail (11)

- **F2453** Secret configurado, mas falta confirmar a entrega real. O SDK resend@2 devolve {data,error} sem lançar exceção, e o código ignora o retorno e grava 'sent' sempre. Conferir no painel do Resend ou checar o error.
- **F3793** Continua sem redirecionador próprio e sem reescrita de links. O clique depende do click tracking do Resend, que tem de ser ligado no painel. email_tracking_events segue com 0 linhas.
- **F2466** Tudo: OAuth Google/Microsoft, functions de sync e armazenamento de tokens.
- **F2469** Ligar no painel do Resend o tracking de abertura e clique e a assinatura do webhook. O código já trata os eventos.
- **F2470** Mesmo de F2469: o webhook do provedor nunca entregou evento.
- **F2475** Falta prova de envio real. O código grava status 'sent' sem conferir o retorno {data,error} do resend@2, que não lança exceção em erro de API. Não há id do provedor salvo. É preciso checar o retorno ou o painel do Resend.
- **L2367** Cadências: zero cadência/regra (conteúdo dos toques)
- **L2371** Mapeamento lead→sales no sequence-runner
- **L2378** BULK_EMAIL_FROM / ALERT_FROM_EMAIL
- **L2456** Rastreio de clique/abertura da Resend não ligado no painel
- **E037** Duas versões do funil de prospecção continuam coexistindo com recortes diferentes [depende do dono]

## Segurança, LGPD e acesso (80)

- **F5810** Widget de captcha (hCaptcha ou Turnstile) no login e provider ativado no painel Auth. Depende de chave de terceiro e do painel.
- **F5815** O mapa falso saiu, mas o painel novo tem o sentido invertido. O GeoBlockingManager trata as linhas ativas de geo_blocked_regions como países permitidos (modo whitelist), e o BlockedRegionsPanel mostra essas mesmas linhas como 'regiões bloq…
- **F6307** A gestão completa fica em /configuracoes, mas é só tela. Nenhuma edge function ou login consulta geo_blocked_regions nem is_country_blocked, então bloquear um país não tem efeito. O switch de whitelist é estado local (useState) e não fica …
- **F2548** Reescrever o histórico (filter-repo/BFG, com force-push na main) ou registrar que as chaves expostas foram rotacionadas. As duas coisas são decisão do dono.
- **F2551** Conferir jwt_exp no painel Auth. A Management API /config/auth não respondeu desta sessão.
- **F2556** Ler o valor real do secret ALLOWED_ORIGINS no painel (a API de secrets não respondeu). Se não estiver definido, o fallback do código já cobre o domínio Vercel.
- **F2563** Widget hCaptcha ou Turnstile mais options.captchaToken no signIn, e provider ativado no painel GoTrue (exige chave de terceiro).
- **F2564** Registrar com data os valores conferidos no painel Auth. O Security Advisor mostra HIBP desligado, contrariando o checklist.
- **F2567** Ligar a proteção contra senha vazada no painel Auth (plano pro). A política de senha e a config de MFA seguem sem verificação.
- **F2578** Criar o Environment ci-integration com política de branch e mover para ele SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL e SUPABASE_ACCESS_TOKEN (é preciso digitar os valores de novo; §5.8).
- **F2592** Gerar token Supabase de escopo mínimo no painel do dono e documentar escopo em SECRETS_ROTATION.md.
- **F2594** Runbook e janela de expurgo do histórico; execução exige autorização do dono (reescreve histórico de repo público).
- **F2608** Ligar 'Prevent use of leaked passwords' no Auth (painel ou Management API; GET config/auth deu 401 nesta sessão).
- **F2613** Registrar as rotações na tabela §4 (data, motivo, downtime); executar rotação real dos secrets de CI.
- **F2615** Ler jwt_exp no painel Auth/Management API.
- **F2624** Ativar HIBP (leaked password protection) no Auth.
- **F2625** Relatório de pen test versionado ou registro formal de risco aceito pelo dono.
- **F2632** Ativar proteção contra senha vazada no Auth.
- **F2633** Ativar no Auth e corrigir RELEASE_NOTES.md:11 que afirma ativado.
- **F2636** Ler rate limits de Auth no painel/Management API.
- **F2637** Ler refresh_token_rotation e reuse_interval no painel.
- **F2641** Decisão do dono sobre visibilidade; corrigir CHANGELOG.md:306 que afirma repo privado.
- **F2656** Confirmar no painel (Edge Functions > Secrets) que ELEVENLABS_API_KEY está cadastrado.
- **F2657** Confirmar no painel que LOVABLE_API_KEY está cadastrado (ou invocar função de IA).
- **F2662** Confirmar no painel que ADMIN_NOTIFICATION_EMAIL está cadastrado.
- **F2665** Checar Authentication > Providers > Email (min length/complexidade) no painel.
- **F2670** Reconciliar ADR-007 com enforce_telemetry_retention (apaga audit_logs 90d e activity_audit_logs 30d) e definir política para sale_notifications_audit/quote_conversion_audit.
- **F2672** Renovar token do Worker do gateway MCP e revogar o token colado em 13/11 (painel Supabase Access Tokens/Cloudflare).
- **F2675** Limpeza/registro de PII no histórico do repo público (decisão do dono; reescrever histórico é destrutivo).
- **F2692** Provedor de SMS (Twilio etc., custo/credencial) ou retirar a opção SMS da UI.
- **F3853** Provedor real de SMS e código com gen_random_bytes, ou desativar SMS na UI.
- **F5852** Criar uma edge function que envie o SMS por um provedor (custo por SMS), ou tirar a opção SMS da UI.
- **F5868** Enviar o SMS de verdade (edge com provedor). Sem isso, verify_and_enable_sms nunca recebe código.
- **F5876** Provedor de SMS real (custo) e verificação TOTP pelo MFA nativo no login.
- **F2714** Criar uma edge function de envio de SMS de MFA (Twilio, custo por SMS) e chamá-la após setup_sms_mfa.
- **F2715** Trocar por supabase.auth.signInWithOAuth e habilitar o provider Google (client_id/secret do Google), ou remover o botão.
- **F2718** Migrar para supabase.auth.signInWithOAuth com o Google habilitado e validar uma identity google.
- **F2719** Substituir src/integrations/lovable/index.ts por supabase.auth.signInWithOAuth, habilitar o Google e confirmar um login real.
- **F2734** Registrar a autorização nominal (gate AUTH-DATA/LGPD) antes de qualquer export de auth.users da origem. É decisão do dono.
- **F2741** Rotacionar as chaves nos painéis Stripe, Resend, MailerSend e OpenRouter e registrar na §4.
- **F2743** Contratar um pen test externo e versionar o relatório. Tem custo e depende de fornecedor.
- **F2756** Rotacionar a chave fixa que a migrate-helper usava e registrar na §4.
- **F2757** Rotacionar a credencial que ficou no histórico Git e documentar.
- **F2758** Rotacionar ou desabilitar a service_role legada de usyxfpqlsspldubptrdl, atualizar os secrets, rodar smoke e registrar.
- **F2761** Rotacionar a service_role e as chaves antigas e preencher a §4.
- **F2762** Revogar os segredos expostos no histórico Git e registrar com data.
- **F6323** Confirmar no dashboard do Supabase Auth que a senha da conta admin exposta foi trocada.
- **F2784** Confirmar rotação/invalidação das anon keys dos projetos legados (painel externo); allowlist de scanner documentada.
- **F2797** Confirmar rotação dos anon JWTs legados (painel externo); segredos seguem em \_internal_secrets, Vault vazio.
- **F2809** Prova de rejeição da ACCESS_KEY antiga no projeto de origem.
- **F2811** Confirmar no painel que a service_role antiga foi revogada.
- **F2815** Inventário de consumidores e prova de rejeição da chave antiga.
- **F2816** Evidência de rotação da service_role no painel.
- **F2824** Rotação no projeto legado saejqkojleeaxzrslzfg; allowlist de scanner.
- **F2825** Rotação do token legado; allowlist de scanner.
- **F2826** Rotação no projeto origem rapjswienfhkobhlamxb; allowlist.
- **F2827** Mesma pendência de F2826.
- **F2828** Mesma pendência de F2826.
- **F2833** Evidência de invalidação da ACCESS_KEY no provedor.
- **F2839** Registro da rotação nos projetos legados.
- **F2840** Rotação dos tokens legados; opcional mover anon_key para Vault.
- **F2844** REVOKE TRUNCATE do default ACL de supabase_admin não aplicado (exige suporte Supabase); ledger registra versão sem efeito.
- **F2851** Reescrever histórico git (filter-repo) do repo público para remover nomes/e-mails reais dos commits antigos.
- **F2852** Confirmar no painel a revogação da chave do migrate-helper e registrar em SECRETS_ROTATION.md §4.
- **F2895** Rotacionar service_role/desativar JWT legado, registrar em SECRETS_ROTATION.md §4, decidir expurgo do histórico.
- **F2896** Rotacionar service_role e registrar; expurgar histórico.
- **F2897** Rotacionar service_role e registrar; expurgar histórico.
- **F2898** Rotacionar service_role e registrar; expurgar histórico.
- **F2899** Rotacionar service_role e registrar; expurgar histórico.
- **F5959** Migration que dropa totp_secret, backup_codes, backup_codes_generated_at e regenera types.ts (drop de dado em produção).
- **F6006** Criar usuário E2E salesperson e os secrets correspondentes, para os cenários FORBIDDEN rodarem.
- **L2374** Default ACL do supabase_admin dá tudo a anon (PR #570 fechada)
- **L2380** Rotação da senha do admin exposta
- **L2449** PR #570 bloqueada: revogar o TRUNCATE padrão de supabase_admin exige superusuário
- **E006** entity_versions segue com SELECT USING(true) para autenticado: snapshot inteiro de registros versionados legível por qualquer vendedor [depende do dono]
- **E007** deal_health_history já está escopada; faltam deal_probability_scores, deal_stage_transitions, forecast_snapshots e forecast_accuracy (SELECT USING true para todo autenticado) [depende do dono]
- **E008** quota_attainment_forecasts/predictions/alerts/actions continuam legíveis por qualquer autenticado (atingimento de meta de cada colega) [depende do dono]
- **E009** Avaliação individual (call_coaching_scorecards, coaching_opportunities, call_conversation_metrics, skill_assessments, salesperson_coaching_aggregates) legível por qualquer autenticado [depende do dono]
- **E012** SUPABASE_SERVICE_ROLE_KEY segue no env do job deno-tests inteiro, exposta aos steps que rodam código da PR (deno install e suítes unit) [depende do dono]
- **E046** portfolio_settings ainda protege segredo por lista de nomes proibidos (NOT ILIKE '%token%'…); chave nova com outro nome vaza para qualquer autenticado [depende do dono]

## Telas e UX (transversal) (2)

- **F0883** Projeto nativo (Capacitor ou React Native) e publicação nas lojas. Exige conta de desenvolvedor paga, por isso depende do dono.
- **L2384** Hooks citados que nunca existiram (useAICopilot, usePWA etc.)

## Vendas, cotações, pedidos e comissão (23)

- **F6303** Emissão e consulta de NF-e de ponta a ponta: tabela/coluna de NF, edge function, provedor fiscal (contrato e credencial), UI e uso do estágio nf_emitida.
- **F2993** Integrar um provedor real de assinatura (exige contrato e credencial). O envio e o status continuam lançando erro de propósito.
- **F6055** Contratar e integrar um provedor de assinatura (edge function, segredo e callback assinado), ligar sendForSignature/updateSignerStatus e calcular signatureIntegrationConfigured a partir da configuração real.
- **F2997** Integrar um provedor real de assinatura (contrato e credencial do provedor).
- **F2998** Integração de faturamento inteira (precisa de decisão do provedor, conta e credencial).
- **F3002** Integrar um provedor com callback assinado.
- **F3003** Provedor real com envio por e-mail e callback assinado.
- **F3006** Integrar o provedor de assinatura com callback.
- **F3016** Upload do arquivo para um bucket (file_url), envio aos signatários por provedor e registro de signed_at.
- **F6070** Provedor de assinatura (edge, segredo e webhook), ligação de envio/assinatura/status e ciclo de vida de contratos.
- **F3945** Rodar invariantes em CI com secrets fora do environment pr-preview (ex.: job em main/schedule com environment próprio) — decisão do dono sobre secrets/CI.
- **F6134** Contratar e integrar um provedor de assinatura que atualize document_signers.status e signed_at.
- **F6136** Bucket dedicado, upload com gravação de file_url e envio real a um provedor de assinatura externo.
- **F6137** Ação real de assinar que respeite sign_order e atualize status/signed_at; updated_at com trigger.
- **F6141** Aplicar a migration de drop com _tomb_, que depende de aval do dono, e corrigir o dicionário.
- **F6142** Migration de drop com _tomb_, pendente de aval do dono.
- **L2369** Quem vê margem/custo
- **E013** receive-quote-webhook ainda mapeia cotação 'expired' para venda 'closed' (= ganho, gera comissão). O caminho da tela foi corrigido (#892: trigger leva expired→cancelled), o do parceiro não [depende do dono]
- **E016** Trigger de comissão faz INSERT sem ON CONFLICT com UNIQUE (sale_id, salesperson_id): refechar venda (ganho→reaberto→ganho) quebra o UPDATE da venda [depende do dono]
- **E017** Nenhum gatilho revisa commissions quando a venda muda de valor, é cancelada ou recebe exclusão lógica; comissão pending de venda cancelada segue na fila [depende do dono]
- **E025** quote_conversion_audit sem FK em quote_id/sale_id/order_id [depende do dono]
- **E031** Venda sem regra de comissão continua gerando comissão de 5% com rule_id NULL, sem aviso nem log (closer e SDR) [depende do dono]
- **E044** Banco aceita venda de valor 0 (CHECK amount >= 0); só o navegador exige > 0 [depende do dono]

## WhatsApp, multicanal e voz (14)

- **F6184** Bloqueio de deploy resolvido. Falta cadastrar a credencial Twilio real e ver uma ligação gravada em twilio_call_sessions/call_logs.
- **F3959** Edge twilio-inbound-call com TwiML, número Twilio apontado para ela e UI de atendimento.
- **F3089** Functions já deployadas. Falta credencial Twilio real em channel_credentials e uma ligação real registrada.
- **F3100** Integração OAuth Zoom/Meet/Teams e gravação automática: nada existe.
- **F3113** Deploy resolvido. Falta credencial Twilio e uma ligação real.
- **F3119** Cadastrar credencial real de provedor e fazer um envio real. Os crons de multicanal existem.
- **F3120** Integração Zoom inteira: OAuth, importação de gravações e UI.
- **F3124** whatsapp-inbound-webhook já deployado. Falta confirmar o secret WHATSAPP_INBOUND_WEBHOOK_SECRET e cadastrar uma credencial real (0 hoje).
- **F3126** Item 1 resolvido (inbound deployado). Faltam o item 2 (credencial cadastrada) e o item 3 (envio real em outbound_messages).
- **F3127** Tudo: OAuth Zoom/Google/Microsoft, functions de reunião, tabela e UI.
- **F6319** Confirmar secrets TWILIO\_\* e fazer um teste real. As functions agora estão deployadas.
- **F6213** O SMS nunca é enviado, mas o toast diz que foi; o código usa random(). Precisa de provedor SMS (custo).
- **F6214** Functions deployadas. Falta credencial Twilio: nenhuma sessão registrada.
- **L2366** Webhook Z-API: apontar URL com token no console

## Win-Loss e competitivo (1)

- **F3158** Remover o cron 264 (winloss-webhook-dispatcher-5min), criado em 20261208300000_agenda_crons_orfaos.sql:80-82, que chama o dispatcher sem evento. Cadastrar uma assinatura ativa para winloss.deal.won/lost e provar uma entrega real.
