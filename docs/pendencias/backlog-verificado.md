# Backlog Verificado — Funcionalidades Pendentes (Fase 1)

> Re-verificado item a item na main `8203561` (após #586/#587), 2026-11-20.
> Estado real = o que o CÓDIGO mostra hoje, com evidência arquivo:linha. Não repete a auditoria de 11/10 verbatim.
> Legenda: ✅ RESOLVIDO · 🟡 PERSISTE/PARCIAL · ⚪ NAO VERIFICADO (depende de banco/secret).

## Top 25

| #   | Estado hoje               | Evidência (main `8203561`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | ⚪ NAO VERIFICADO         | Nenhuma migration grava `_internal_secrets` (`functions_base_url`/`anon_key`); só lêem (`20261117070000:142,187`). Depende do banco vivo.                                                                                                                                                                                                                                                                                                                                                                              |
| 2   | 🟡 PARCIAL                | `sequence-runner`/`process-cadence-tasks`/`process-scheduled-sends` agendados via cron na `20261112224500`; mapeamento lead tende a `sales`; `sequence-runner/index.ts` não tem `cron.schedule` interno.                                                                                                                                                                                                                                                                                                               |
| 3   | ✅ RESOLVIDO              | Wrappers public em `20261013121000_wrappers_private_sequence_rpcs.sql` (reexportam private→public p/ PostgREST).                                                                                                                                                                                                                                                                                                                                                                                                       |
| 4   | ✅ RESOLVIDO              | `QuoteCard.tsx:58-64` invoke `send-quote-to-client` (email+whatsapp); expiração agendada (`check-quote-expiration` cron na `20261112224500`).                                                                                                                                                                                                                                                                                                                                                                          |
| 5   | ✅ RESOLVIDO              | `useWhatsApp.ts:36` envia de verdade via `send-multichannel-message`; grava conversa + atualiza sale.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 6   | ✅ RESOLVIDO              | `enqueue_email` (inexistente) trocado por `send-transactional-email` em `_shared/transactional-email-sender.ts:17`, `send-churn-alert-email/index.ts:5,117`.                                                                                                                                                                                                                                                                                                                                                           |
| 7   | ✅ RESOLVIDO              | `bi/index.tsx` exporta componentes reais (não stubs); `Speedometer.tsx` recebe `value` por prop; `revenue-intelligence/index.ts:45,75` lê `sales_goals`.                                                                                                                                                                                                                                                                                                                                                               |
| 8   | 🟡 PERSISTE               | `mv_competitive_ranking` (`20260517113746`) só conta `status='completed'` em `monthly_sales` — won/closed somem do ranking.                                                                                                                                                                                                                                                                                                                                                                                            |
| 9   | 🟡 PARCIAL                | `db-backup.yml:52` agora aponta pooler do projeto oficial `usyxfpqlsspldubptrdl`; off-site depende de secret (`upload` pulado se ausente, `db-backup.yml:41`).                                                                                                                                                                                                                                                                                                                                                         |
| 10  | 🟡 PERSISTE               | Repo ainda `visibility: PUBLIC` (gh API, 2026-11-20). Crítico: PII + segredos históricos. Decidir com dono.                                                                                                                                                                                                                                                                                                                                                                                                            |
| 11  | 🟡 PERSISTE               | `src/integrations/supabase/env.ts:5` ainda cai no default de produção sem env de preview/staging.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 12  | ✅ PARCIAL                | `deploy.yml` não faz `db push` quando falta `SUPABASE_DB_PASSWORD` (comentado em `deploy.yml:23`); deploy das edge functions publicado (171/172, health 200) nesta sessão.                                                                                                                                                                                                                                                                                                                                             |
| 13  | ✅ RESOLVIDO (2026-12-01) | Migração para OpenRouter já feita: `_shared/ai-gateway.ts:8` tem `CHAT_BASE` default `https://openrouter.ai/api/v1` e a chave é `OPENROUTER_API_KEY`. `grep -rl 'ai.gateway.lovable.dev' supabase/functions/` → **0 arquivos**; `grep -rn 'LOVABLE_API_KEY' supabase/functions/` → **0 leituras do secret**. Só os NOMES das constantes exportadas (`LOVABLE_AI_CHAT_COMPLETIONS_URL`, `LOVABLE_AI_EMBEDDINGS_URL`) seguem com o prefixo antigo — renomear mexeria em ~90 pontos de import, churn sem ganho funcional. |
| 14  | 🟡 PARCIAL                | 12 crons de rotina agendados na `20261112224500` (dependem do item 1 estar ok no banco; 404 até o deploy das functions). `AdminSystemStatus` ainda mostra horários — reconferir.                                                                                                                                                                                                                                                                                                                                       |
| 15  | ✅ PARCIAL                | `send-multichannel-message/index.ts` agora dispatcha `meta_cloud`/`evolution`/`zapi` + `whatsapp-inbound-webhook`; retry/reprocessamento de falhas implementado via PR #596 (pendente de merge).                                                                                                                                                                                                                                                                                                                       |
| 16  | 🟡 PERSISTE               | `bitrix24-sync` sem config.toml/verify_jwt; sem refresh automático de token; tokens legados em texto puro.                                                                                                                                                                                                                                                                                                                                                                                                             |
| 17  | ✅ RESOLVIDO              | `twilio-call-twiml/index.ts:70,133-137` só grava após verificar consentimento LGPD (`consent_records`).                                                                                                                                                                                                                                                                                                                                                                                                                |
| 18  | 🟡 PERSISTE               | Credenciais Twilio/Meta legíveis por manager; `external-db-bridge` e ferramentas de teste — reconferir grants no banco.                                                                                                                                                                                                                                                                                                                                                                                                |
| 19  | ✅ RESOLVIDO              | `useSecurityMonitoring.ts:61-65` usa `record_successful/failed_login_attempt` (RPC) em vez de INSERT direto.                                                                                                                                                                                                                                                                                                                                                                                                           |
| 20  | ✅ RESOLVIDO              | `useQuickAction.ts:16` chama `calculate-deal-health` (existe).                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 21  | ✅ PARCIAL                | `pages/ConversationalIntelligence.tsx` existe; 17 componentes de deal-health/segurança — reconferir quais ainda não montados.                                                                                                                                                                                                                                                                                                                                                                                          |
| 22  | ✅ RESOLVIDO (2026-11-20) | Consolidação já na main: win-probability única em `_shared/stage-probabilities.ts` (`getStageProbabilities`, seed `stage_probabilities`) usada por todas as functions e pela view `revenue_forecast_view`; forecast SSOT em `[FORECAST-SSOT]`: `revenue-forecast-ai` (tempo real via view) e `generate-revenue-forecast` (persistido, mesmas definições); `demand-forecast`/`purchase-intelligence-forecast` são métricas distintas (estoque/segmento), não duplicatas.                                                |
| 23  | ✅ RESOLVIDO              | `lib/brDocuments.ts:34-37` valida CNPJ alfanumérico 2026 (ASCII−48, módulo 11).                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 24  | ✅ RESOLVIDO              | `20261014000000_gamificacao_server_side.sql` (trigger em sales→process-race-event; roleta concede prêmio; rotate-daily-challenges com cron); `process-race-event/index.ts:206-208` corrige diff de placar.                                                                                                                                                                                                                                                                                                             |
| 25  | 🟡 PERSISTE               | `SLACK_CI_WEBHOOK_URL` citado em 4 workflows; 5 workflows vermelhos diários; cobertura 3,99%. Canal de alerta + gate completo pendentes.                                                                                                                                                                                                                                                                                                                                                                               |

## Anexos A (planos não executados)

| #   | Estado hoje               | Evidência                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | ✅ RESOLVIDO              | `20261013130000_comissao_regras_e_split_sdr.sql` — UNIQUE (sale_id, salesperson_id), regra vendedor>categoria>faixa>global, split SDR.                                                                                                                                                                                                                                                    |
| A2  | ⚪ NAO VERIFICADO         | Rotação de credenciais não executada; service_role antiga no histórico de repo PÚBLICO. Requer dono.                                                                                                                                                                                                                                                                                      |
| A3  | ✅ CONCLUÍDO (2026-11-20) | `export-winloss-pdf` agora escopa por dono (service client para admin/manager via `is_admin_or_manager`; client escopado ao JWT + RLS para demais) e valida payload `{period}`. PR #591 mergeada (be50d67). Fix no Anexo A.                                                                                                                                                               |
| A4  | 🟡 PERSISTE               | `receive-quote-webhook/index.ts:246` comenta bucket PRIVADO, mas `:285` ainda usa `getPublicUrl` (URL não assinada). Usar `createSignedUrl`.                                                                                                                                                                                                                                              |
| A5  | ✅ CONCLUÍDO (2026-11-20) | Hardening anti prompt injection aplicado nas 3 functions IA: `ai-copilot`, `sales-assistant-chat` (bloco SEGURANÇA + tags `<dados>` + allowlist, já presentes) e `personal-assistant-stream` (era o único gap — recebeu o mesmo padrão). `personal-assistant-stream` é a única function que faz chamada LLM direta com dados interpolados; as demais foram verificadas. PR #594 mergeada. |
| A6  | ✅ RESOLVIDO              | `20261014000000_gamificacao_server_side.sql` — posse/coleta só servidor; roleta concede prêmio.                                                                                                                                                                                                                                                                                           |
| A7  | ✅ PARCIAL                | `customer-success-360/index.ts:56-61` agora lê `account_id` de tabelas próprias (não mais `orders.user_id` como account).                                                                                                                                                                                                                                                                 |
| A8  | ✅ PARCIAL                | `_shared/cors.ts` — allowlist (nunca `*`); falta conferir CSP `unsafe-eval` em `index.html`.                                                                                                                                                                                                                                                                                              |
| A9  | ⚪ NAO VERIFICADO         | Reconciliar `schema_migrations` + replay em banco efêmero. Depende de produção.                                                                                                                                                                                                                                                                                                           |

## Verificações pendentes (não executadas — dependem de banco/UI/runbooks p/ decidir)

- Itens 1, 13, A2, A9: exigem consulta ao banco de produção usyxfpqlsspldubptrdl (MCP/credenciais) — fora do alcance da verificação por código.
- Item 21: inventário exato de componentes órfãos (17 deal-health/segurança) não recontado.
- Item 22: consenso da fonte única por métrica — decisão de arquitetura, não só código.

## PRs de outros agentes fechadas sem merge (verificado 2026-11-20)

- **PR #570** (`supabase/migrations/20261117220000_revoke_supabase_admin_default_truncate.sql`, +50): fecha o privilégio padrão de TRUNCATE a anon/authenticated em tabelas futuras via `supabase_admin`. **Fechada sem merge** por exigir superusuário (`permission denied to change default privileges`). Patch preservado na avaliação desta sessão. É DDL de produção — regra 8, requer dono. O risco segue ABERTO em produção (`pg_default_acl` com `anon=arwdDxtm` sob `supabase_admin`).
- **PR #488** (`.github/workflows/contexto.yml`, cron 6x/hora → 1x/hora): **objetivo já aplicado na main** — `contexto.yml` hoje roda `cron: '3 * * * *'` (1x/hora). Nada a recuperar.

## Re-verificação de 2026-12-02 (sessão de recuperação de trabalho de agentes)

Cada linha abaixo foi medida no código ou no banco nesta data. **Três itens que
constavam como abertos já estavam resolvidos** por trabalho de outros agentes
que entrou depois de 20/11; outros três mudaram de causa.

| #   | Estado em 20/11                                                            | Estado real em 02/12            | Evidência                                                                                                                                                                                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 8   | 🟡 PERSISTE (`mv_competitive_ranking` só conta `completed`)                | ✅ **RESOLVIDO**                | A MV foi recriada em `20261013152000_fix_kpis_auditoria_top25.sql:104` e de novo em `20261018200000_fix_stage_history_views_e_forecast_category.sql:98`, as duas com `status IN ('completed', 'won', 'closed')`. A entrada citava a `20260517113746`, que já não é a definição vigente.                                                                |
| 11  | 🟡 PERSISTE (`env.ts` cai no default de produção)                          | ✅ **RESOLVIDO** (visibilidade) | `src/config/deployEnv.ts` detecta build de preview apontando para o banco de produção, e `ProductionDbWarningBanner` está **montado** em `src/App.tsx:136`. O default segue intencional (AGENTS.md §8); o que faltava era o aviso em tela, e ele existe. O projeto de staging separado continua decisão de custo do dono (`docs/STAGING.md`).          |
| A4  | 🟡 PERSISTE (`getPublicUrl` no webhook de cotação)                         | ✅ **RESOLVIDO**                | `grep -rn getPublicUrl supabase/functions/` acha só o **comentário** que explica a decisão. `receive-quote-webhook/index.ts:305-310` grava o path no formato `/quote-pdfs/...` e quem consome assina na hora — `QuoteDetailDialog.tsx:118` e `send-quote-to-client/index.ts:152` usam `createSignedUrl`.                                               |
| 14  | 🟡 PARCIAL (crons dependem do item 1; 404 até o deploy)                    | ✅ **RESOLVIDO**                | Sonda `supabase/tests/cron_jobs_diagnostics.sql` contra o banco oficial (run 46744169493): **49 jobs em `cron.job`, todos `active`**, e nenhuma das 27 funções autorizadas no dispatcher sem job. Ver `docs/auditoria/funcionalidades-pendentes-2026-11-29/17-verificacoes-fechadas-2026-12-01.md`.                                                    |
| 16  | 🟡 PERSISTE (sem config.toml/verify_jwt, sem refresh, token em texto puro) | 🟡 **PARCIAL — causa mudou**    | Refresh de token existe (`bitrix24-oauth/index.ts:226-260`, chamado por `bitrix24-sync/index.ts:133-213`) e `verify_jwt = false` está em `supabase/config.toml`. **Sobra**: o token continua em texto puro em `system_settings` (`bitrix24-sync/index.ts:116-122`). Cifrar exige decisão de gestão de chave (Vault) — item próprio, não "sem refresh". |
| 1   | ⚪ NÃO VERIFICADO (`_internal_secrets` nunca gravado)                      | ✅ **RESOLVIDO na prática**     | Se as chaves faltassem, `post_internal_edge_job` abortaria em `internal_edge_job_secrets_missing` e nenhum dos 49 crons entregaria nada. A sonda mostra jobs com execução registrada e desfecho — ou seja, as três chaves existem. `supabase/tests/supply_outbox_estado.sql` confere chave por chave no job de SQL Suites.                             |

### Continuam abertos, e por quê

| #      | Por quê                                                                                                                                                                                                   |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10     | Repo público com PII e segredo histórico — **decisão do dono** (tornar privado).                                                                                                                          |
| A2     | Rotação da `service_role` antiga — **só o dono**.                                                                                                                                                         |
| 18     | Grants de credencial Twilio/Meta por papel — exige conferir `table_permissions` no banco.                                                                                                                 |
| 25     | `SLACK_WEBHOOK_URL` é secret do dono; cobertura de teste é trabalho contínuo (ratchet em `coverage-baseline.json`).                                                                                       |
| A9     | Replay em banco efêmero — a `20260903000001` deixou de abortar o replay (ver `docs/DR_PLAN.md` e a correção de 02/12), mas o replay completo ainda não foi executado ponta a ponta.                       |
| ~~16~~ | ~~Cifrar o token do Bitrix24 em repouso.~~ — **FORA DO PLANEJAMENTO (17/12/2026)**: Bitrix24 fora do ecossistema; sem integração não há token a cifrar, e cai junto a decisão de Vault que o item exigia. |
| 2      | Mapeamento de lead para `sales` no `sequence-runner` — comportamento de produto, precisa do dono.                                                                                                         |

## Segunda rodada de 02/12/2026 — T21 e T15 medidos

Duas entradas que pediam "reconferir" foram finalmente **medidas**, não
reavaliadas de cabeça.

### T21 / item 21 — "componentes órfãos de deal-health/segurança" → ✅ FECHADO

A entrada dizia "17 componentes de deal-health/segurança — reconferir quais
ainda não montados" e o `_ordem.md` classificava o item como "investimento
pronto e escondido". **Não há nada escondido.** Três medições, da mais fraca
para a mais forte:

1. A pasta `src/components/deal-health/` **não existe** — o nome vigente é
   `src/components/deal-intelligence/`. A entrada apontava para um caminho que
   não está no repositório, o que explica a contagem de 17 nunca ter fechado.
2. Nenhum dos 17 componentes de `src/components/security/` está sem
   referência: todos têm ao menos um importador fora da própria pasta e fora de
   teste (`BlockedIPsPanel`, `BlockedRegionsPanel`, `GeoBlockingManager`,
   `IPWhitelistManager`, `IPWhitelistTable`, `KnownDevices`, `MFASetup`,
   `MFATotpTab`, `MFAVerification`, `PasskeyOnboardingPrompt`,
   `PasskeySettings`, `PasswordResetApproval`, `PushNotificationSettings`,
   `RateLimitDashboard`, `RateLimitStatsCards`, `ReauthDialog`,
   `SessionManager`).
3. **O teste forte, que é o que vale**: grafo de importação do repositório
   inteiro, com busca em largura a partir de `src/main.tsx` e `src/App.tsx`,
   resolvendo `@/`, caminho relativo, `index.ts(x)` e `import()` dinâmico.
   Resultado: **1977 arquivos no grafo, 1976 alcançáveis, 0 componentes ou
   páginas `.tsx` inalcançáveis**. Dos 1312 `.tsx` varridos (fora testes e
   stories), **zero** sem referência.

"Referenciado" não é o mesmo que "alcançável pela tela", e por isso a terceira
medição existe: um componente poderia estar importado só por outro componente
igualmente inacessível. Não é o caso de nenhum.

Fica registrado o limite do que foi medido: alcançabilidade pelo grafo de
importação prova que o código **entra no bundle a partir da raiz**, não que
cada tela tenha entrada no menu para um papel específico. Entrada de menu por
papel é verificação de produto, item separado, não "componente órfão".

### T15 / item 15 — retry do multichannel → código na main, produção NÃO confirmada

A entrada dizia "implementado via PR #596 (pendente de merge)". A
[#596](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/596) **mergeou
em 2026-11-21T11:35:25Z**, então o código está na `main` e a pendência de merge
não existe mais.

O que a própria `docs/pendencias/T15-multichannel-retry.md` lista como
"Pendência pós-merge" — aplicar a migration `20261113100000_t15_multichannel_retry.sql`
em produção e deployar a edge function — **não foi confirmado nesta rodada**:
os dois canais de SQL de leitura (Management API e gateway MCP) passaram a
responder `401 / sem privilégios` no meio da sessão. Fica como NÃO VERIFICADO,
não como resolvido. A confirmação é uma query só:

```sql
select version from supabase_migrations.schema_migrations where version = '20261113100000';
select column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'scheduled_sends'
   and column_name in ('attempts', 'next_retry_at');
```

Sobre o deploy da function: medido nesta sessão, **176 functions no repo, 176
deployadas, e nenhuma com código na `main` mais novo que o deploy** — então
`process-scheduled-sends` está publicada na versão da `main`.

### Correção de número no resíduo de teste E2E

O valor de 124 contas E2E que circulava nas decisões pendentes está
desatualizado. Medido em 02/12/2026: **24 contas** com prefixo `E2E`, sendo 1
`E2E Cleanup Contract`, e 3 vendas E2E. A mais recente é de **2026-10-13**, ou
seja, o resíduo **parou de crescer** há quase dois meses. A decisão de limpeza
continua sendo do dono, mas sobre um número cinco vezes menor.

## A9 — replay ponta a ponta EXECUTADO, e o bloqueio tem nome (02/12/2026)

O item A9 ("reconciliar `schema_migrations` + replay em banco efêmero") estava
como ⚪ NÃO VERIFICADO, com a observação de que "o replay completo ainda não foi
executado ponta a ponta". **Foi executado agora**, em PostgreSQL 16.15 local, e
o resultado dá o motivo pelo qual ele nunca fechava.

**Como foi medido:** banco efêmero criado do zero, com o mínimo que o Supabase
provê e um Postgres cru não tem (schemas `extensions`, `auth`, `storage`,
`realtime`, `vault`, `private`, `supabase_migrations`; extensões `pgcrypto`,
`uuid-ossp`, `pg_trgm`; papéis `anon`, `authenticated`, `service_role`,
`authenticator`, `supabase_admin`; `auth.users`, `auth.uid()`, `auth.role()`,
`auth.jwt()`). Depois, as 735 migrations aplicadas uma a uma em ordem de versão.

**Resultado bruto: 440 OK, 295 com erro.** Esse número NÃO é o veredito — a
grande maioria dos erros é lacuna do harness, não do repo: 39 por `publication`
(o `supabase_realtime` não existe em Postgres cru), 28 por `relation`
(tabelas de `auth`/`storage`/`realtime` e falhas em cascata), 11 por `schema`,
10 por `extension` e 1 por `type vector` (pgvector, pg_net, pg_cron não estão
instalados aqui). Um replay conclusivo exige um banco Supabase efêmero (branch
do projeto), e isso depende da Management API, que nesta sessão responde 403.

**O que o replay revelou e NÃO depende de plataforma — dois arquivos com SQL
inválido, que nunca aplicaram em lugar nenhum:**

| migration                                              | erro                                                                                          | o que ela tentava fazer                                                                                              |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `20260530000002_enable_rls_and_remove_env_risk.sql:51` | `syntax error at or near "NOT"` — PostgreSQL **não suporta** `CREATE POLICY IF NOT EXISTS`    | criar 10 policies em `sales`, `activities`, `sales_goals`, `activity_goals`, `achievements`, `conversation_analyses` |
| `20261013120000_agenda_crons_maquina_vendas.sql:125`   | `syntax error at or near "LOOP"` — `FOREACH v_job SLICE 1 LOOP` **sem a cláusula `IN ARRAY`** | agendar 12 crons da "máquina de vendas"                                                                              |

**Nenhuma das duas deixou lacuna hoje**, e isso foi conferido:

- as seis tabelas da primeira estão protegidas por outras policies, com RLS
  ligado: `sales` 12 policies, `sales_goals` 4, `activity_goals` 4,
  `conversation_analyses` 4, `activities` 3, `achievements` 2 (contado em
  `supabase/schema.sql`, que reflete o banco vivo). Nenhum dos 10 nomes que a
  migration quebrada tentava criar existe lá — ou seja ela falhou mesmo, e
  outras migrations cobriram o terreno com nomes diferentes;
- os crons da segunda foram agendados por
  `20261112224500_fix_agenda_crons_maquina_vendas.sql` — o próprio nome do
  arquivo diz "fix" — e a sonda de 01/12 achou 49 jobs em `cron.job`, todos
  ativos.

**O que fazer com os dois arquivos é DECISÃO DO DONO, e consertar é mais
perigoso que deixar.** Os dois estão (presumivelmente) registrados em
`supabase_migrations.schema_migrations`, então editá-los não reaplica nada em
produção — o valor seria só tornar o conjunto replayável, o que interessa ao
plano de recuperação de desastre (`docs/DR_PLAN.md`: sem replay, não se
reconstrói o banco a partir do repo). Mas se eles **não** estiverem no ledger,
corrigir a sintaxe os torna aplicáveis no próximo push, e aí:

- a primeira acrescentaria `sales_select_policy ... FOR SELECT TO authenticated
USING (true)` por cima das 12 policies atuais de `sales`. Policies são **OR**:
  uma permissiva com `USING (true)` **abre a tabela inteira** para qualquer
  usuário autenticado. O mesmo nas outras cinco;
- a segunda reagendaria os 12 crons, e `cron.schedule` com `jobname` existente
  **atualiza no lugar** — foi exatamente assim que uma regressão de cron entrou
  em silêncio em `20261125110000` (ver o conserto de 02/12 na #894).

Logo, a ordem correta é: **primeiro ler o ledger** (`SELECT version FROM
supabase_migrations.schema_migrations WHERE version IN ('20260530000002',
'20261013120000')`) e só então decidir. Enquanto o acesso ao banco estiver em
403, nada a fazer nos dois arquivos — e eu não os toquei.
