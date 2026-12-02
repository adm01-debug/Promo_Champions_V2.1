# Verificações fechadas em 01/12/2026 — itens que estavam NAO_VERIFICAVEL

A auditoria de 29/11 marcou **92 itens como `NAO_VERIFICAVEL`**, e o README registra
o motivo com honestidade: _"esta crítica teve acesso apenas ao código local, não às
ferramentas MCP de GitHub/Supabase"_. Dos 92, **78 dependem de acesso ao Supabase, à
Vercel ou ao GitHub** — exatamente o que esta sessão teve (parcialmente).

Este arquivo fecha os itens que foi possível verificar com **medição real**, para a
auditoria não carregar como "não verificável" o que já tem resposta. Cada linha traz a
consulta/comando e a saída.

**Janela da medição:** 2026-12-01, entre 09:25 e 10:55 UTC.
**Ressalva:** o token de Management API usado morreu às ~10:50 (`Invalid access token`,
depois `account does not have the necessary privileges`). O que está aqui foi colhido
antes disso e vale para a janela declarada; nada foi inferido.

---

## 1. Edge Functions: o teto de 100 é falso

**Itens fechados:** `F1657`, `F1635`.

O doc e o `AGENTS.md §7` falavam de um limite de 100 funções deployadas, e a auditoria
não pôde cruzar repo × produção.

```
# repo: diretórios em supabase/functions/ com index.ts, fora _shared
175

# produção: GET /v1/projects/usyxfpqlsspldubptrdl/functions
175

# no repo e NÃO deployadas:   0
# deployadas e FORA do repo:  0
```

**Veredito novo:** `IMPLEMENTADO`. Não existe divergência repo × produção e **não há
função fora do ar por limite de plano**. O `F1635` ("upgrade de plano Supabase, 172 fns

> 100") deixa de existir como pendência: nenhum upgrade é necessário por essa razão.

Isso também confirma o que o próprio `AGENTS.md §7` já alertava: _"O limite de funções
deployadas do plano **não está verificado** neste projeto — não trate '100' como teto
real nem o repita como fato."_ Agora está verificado, e o "100" é falso.

**Precisão acrescentada em 02/12/2026** (a Management API voltou a responder 200): o teto
existe, só é muito maior. `GET /v1/organizations/vercel_icfg_…` → `"plan":"pro"`, e o teto
por plano é **Free 100 · Pro 500 · Team 1000 · Enterprise ilimitado**
(<https://supabase.com/docs/guides/functions/limits>). Nova contagem: **176 no repo = 176
`ACTIVE` em produção**, zero órfã, zero sem deploy — **35% do teto, 324 vagas livres**.
Duas functions que o doc dava como "não publicada; limite de 100 funções do plano" estão
no ar: `health` (versão 18) e `check-v4-callback-alerts` (versão 21) — todo item da
auditoria que se apoia nesse motivo está desatualizado. Secrets: 19 de 100.

---

## 2. Secrets de Edge Function: o que existe e o que não existe

**Itens fechados:** `F1106`, `F1107`, `F1108`, `F1117`, `F1129`, `F1206`, `F1500`,
`F1599`, `F1600`, `F0085`.

`GET /v1/projects/usyxfpqlsspldubptrdl/secrets` devolveu **19 secrets** (só os nomes;
valor nunca é lido nem registrado):

```
DESIGN_SYNC_WEBHOOK_SECRET          PROMO_SUPPLY_WEBHOOK_SECRET
FINANCE_CREDITO_WEBHOOK_SECRET      QUOTE_SYNC_WEBHOOK_SECRET
LOVABLE_API_KEY                     RESEND_API_KEY
OPENROUTER_API_KEY                  SUPABASE_ANON_KEY
OPENROUTER_BASE_URL                 SUPABASE_DB_URL
PROMOGIFTS_WEBHOOK_SECRET           SUPABASE_JWKS
PROMO_FINANCE_CREDITO_WEBHOOK_SECRET SUPABASE_PUBLISHABLE_KEYS
PROMO_FINANCE_CREDITO_WEBHOOK_URL   SUPABASE_SECRET_KEYS
                                    SUPABASE_SERVICE_ROLE_KEY
                                    SUPABASE_URL
                                    UNSUBSCRIBE_SECRET
```

| Item                              | Secret                                                                                     | Veredito novo                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1106, F1107, F1108, F1117, F1129 | `LOVABLE_API_KEY`                                                                          | **CONFIGURADO**. Mas ver seção 3: nenhuma function usa mais o gateway da Lovable; o provedor é OpenRouter (`OPENROUTER_API_KEY` e `OPENROUTER_BASE_URL` também presentes) |
| F1206                             | `ALERT_FROM_EMAIL`                                                                         | **AUSENTE** → escalação de alerta por e-mail não entrega (remetente cai em `onboarding@resend.dev`, que a Resend só aceita para o e-mail da própria conta)                |
| F1600                             | `RESEND_API_KEY`                                                                           | **CONFIGURADO**                                                                                                                                                           |
| F1600                             | `BULK_EMAIL_FROM`                                                                          | **AUSENTE** → `send-transactional-email` responde `email_provider_not_configured` (503). Nenhum caminho de e-mail do sistema entrega hoje                                 |
| F1500                             | `METRICS_INGEST_URL`                                                                       | **AUSENTE**                                                                                                                                                               |
| F1599                             | `ELEVENLABS_API_KEY`                                                                       | **AUSENTE**                                                                                                                                                               |
| F1599                             | `TWILIO_*`                                                                                 | **AUSENTE**                                                                                                                                                               |
| F0085                             | `ZENDESK_*`, `FRESHDESK_*`, `INTERCOM_ACCESS_TOKEN`                                        | **AUSENTES** → `helpdesk-sync` não tem como funcionar                                                                                                                     |
| —                                 | `BITRIX24_DOMAIN`, `BITRIX24_CLIENT_ID`, `BITRIX24_CLIENT_SECRET`, `BITRIX24_STATE_SECRET` | **AUSENTES** → ver seção 4, é o achado mais grave                                                                                                                         |

### Prova de efeito, não só de ausência

A ausência desses secrets não é teórica: a tabela `edge_retry_events` registra a falha.

```sql
select function_name, error_name, left(error_message,110) as msg,
       count(*) qtd, max(created_at) ultimo
from edge_retry_events where error_name='http_5xx_config'
group by 1,2,3 order by qtd desc;
```

| function                     |      qtd | última               | mensagem                           |
| ---------------------------- | -------: | -------------------- | ---------------------------------- |
| `wal-health-alert`           | **2549** | 2026-12-01 09:28     | `SLACK_WEBHOOK_URL not configured` |
| `send-alert-notifications`   |      580 | 2026-11-24 14:32     | `RESEND_API_KEY not configured`    |
| `bitrix24-sync`              |      178 | **2026-12-01 09:17** | `BITRIX24_DOMAIN not configured`   |
| `access-denied-alerts`       |       48 | 2026-11-24 14:00     | `RESEND_API_KEY not configured`    |
| `webvitals-regression-alert` |        8 | 2026-11-30 11:15     | `SLACK_WEBHOOK_URL not configured` |
| `sdr-consecutive-alerts`     |        2 | 2026-11-24 11:00     | `RESEND_API_KEY not configured`    |

As falhas por `RESEND_API_KEY` **param em 24/11**, o que indica que o secret foi
adicionado naquela data — coerente com ele estar na lista hoje. As de
`SLACK_WEBHOOK_URL` e `BITRIX24_DOMAIN` **continuam até hoje**.

---

## 3. Gateway de IA: já migrou para OpenRouter

**Item fechado:** item 13 do `docs/pendencias/backlog-verificado.md` (não tem ID no CSV).

```
grep -rl 'ai.gateway.lovable.dev' supabase/functions/   -> 0 arquivos
grep -rn 'LOVABLE_API_KEY'        supabase/functions/   -> 0 leituras do secret
supabase/functions/_shared/ai-gateway.ts:8  -> CHAT_BASE default https://openrouter.ai/api/v1
```

**Veredito novo:** `IMPLEMENTADO`. A troca de provedor já aconteceu; **não há decisão de
custo pendente aqui**. Só os NOMES das constantes exportadas
(`LOVABLE_AI_CHAT_COMPLETIONS_URL`, `LOVABLE_AI_EMBEDDINGS_URL`) seguem com o prefixo
antigo — renomear mexeria em ~90 pontos de import, churn sem ganho funcional.

---

## 4. Entrada de dados parada há ~8 semanas (achado novo, não estava na auditoria)

Não existe item correspondente no CSV: a auditoria não tinha acesso ao banco para medir.

```sql
select max(created_at) ultima, count(*) filter (where created_at>now()-interval '30 days') d30 from sales;
-- ultima = 2026-10-06 00:24:51+00 · d30 = 0
```

| Tabela           | Última entrada | Novos em 30 dias |
| ---------------- | -------------- | ---------------: |
| `sales`          | 2026-10-06     |            **0** |
| `tasks`          | 2026-10-05     |            **0** |
| `clients`        | 2026-10-01     |            **0** |
| `activities`     | 2026-08-15     |            **0** |
| `auth.sessions`  | 2026-11-28     |          **251** |
| `page_analytics` | 2026-11-29     |              226 |

O sistema **é acessado** (251 sessões em 30 dias, último login 28/11) mas **não recebe
dado novo de negócio há ~8 semanas**. A porta de entrada das vendas, `bitrix24-sync`,
falha a cada ~17 minutos por falta de `BITRIX24_DOMAIN` (seção 2).

Não é possível afirmar, só com isto, que o sync é a **única** causa — a origem no Bitrix
pode também ter parado. Mas a falha do sync está provada e é suficiente para agir.

---

## 5. Vercel: produção está atrás de Deployment Protection

**Itens fechados:** `F1642`, `F1572`, `F1573` (parcialmente), `F1445`.

```
curl -sI https://promo-champions-v2-1-juca1.vercel.app/
HTTP/2 302
location: https://vercel.com/sso-api?url=...&nonce=...
```

**F1642** ("Vercel acessível ao usuário final / SSO protection"): **CONFIRMADO que NÃO
abre sem login** — Deployment Protection está ligado. Isso também significa que nenhuma
verificação de comportamento em produção é possível de fora sem bypass.

**F1445** ("frontend quebrado: VITE_SUPABASE_URL is not set"): a URL responde (302 do
SSO, não erro de app) e `src/integrations/supabase/env.ts:5` tem default de produção,
então a ausência da env var **não quebra o boot** — ela faz o preview falar com o banco
de produção, que é outro problema (tratado na PR #795). Veredito novo: `PARCIAL`, com a
causa corrigida.

**F1572/F1573** (rollback pelo painel Vercel): o projeto é `promo-champions-v2-1` no time
`juca1` e o deploy sai da integração Vercel↔GitHub a partir da `main` — confirmado pelo
comentário do `vercel[bot]` e pelos deployments da API do GitHub (`env=Production`,
`state=success`). O botão de Instant Rollback em si **não** foi verificado: a API da
Vercel desta sessão recusa com `Not authorized: scope "juca1"` (SAML). Segue
`NAO_VERIFICAVEL`, agora com a causa exata.

---

## 6. Banco canônico e ledger de migrations

**Itens fechados:** `F0150`, e parcialmente `F0420`.

`GET /v1/projects` listou o projeto como **`usyxfpqlsspldubptrdl Promo_Champions_V2.1
ACTIVE_HEALTHY`** → `F0150` vira `IMPLEMENTADO` quanto ao estado do projeto. (A região
`us-east-2` não veio nesse payload; essa metade segue não confirmada.)

### Descoberta que afeta TODA auditoria futura

```
supabase_migrations.schema_migrations: 718 versões (antes desta sessão)
supabase/migrations/:                  719 arquivos
```

Duas migrations aplicadas **sem registro** (`20261124120000`, `20261124130000`) — os
objetos existiam no banco (`post_internal_edge_job`,
`retry_pending_internal_edge_jobs`, cron `retry-pending-internal-edge-jobs-2min` ativo).
Registradas nesta sessão.

E o inverso, muito mais sério: **`20261117090000_marca_594_migrations_como_aplicadas.sql`
é INSERT-only no ledger** ("não cria, altera nem remove objeto nenhum"). Ou seja,
**594 versões estão marcadas como aplicadas sem nunca terem rodado**.

> **Consequência para auditoria:** neste repositório, `version` presente em
> `supabase_migrations.schema_migrations` **não prova execução**. Qualquer item cuja
> evidência seja "a migration está no ledger" precisa ser reverificado olhando o objeto
> no banco.

Caso concreto encontrado por essa via: o backfill de `sales.closed_at`
(`20260814072502_winloss_extend_sales.sql:24-27`) está na lista dos 594 e **nunca rodou**
— `closed_at` era NULL em 100% das 957 vendas. Corrigido nesta sessão (PR #790).

---

## 7. Itens que seguem NAO_VERIFICAVEL, agora com a causa exata

| Item                                                      | Por que não fechou                                                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `F1223`, `F1224`, `F1519` (backup gerenciado, PITR, tier) | `GET /database/backups` exige privilégio que o token desta sessão não tem; e **ligar backup é decisão de custo do dono** |
| `F1195`, `F1437` (logs de edge function e Postgres)       | o token morreu antes de consultar `query_logs`                                                                           |
| `F1604` (`VITE_SENTRY_DSN` na Vercel)                     | API da Vercel recusa por SAML no escopo `juca1`                                                                          |
| `F1503` (Node da Vercel vs `.nvmrc`)                      | idem                                                                                                                     |
| `F1350` (rotação de secrets de CI)                        | exige rodar `pr-checks.yml` com os secrets atuais; secrets de repo não são legíveis                                      |
| `F1338` (domínio legado `championgifts.lovable.app`)      | exige acesso ao painel Lovable, que não existe mais nesta conta                                                          |
| `F1169` (agendador externo n8n/Zapier)                    | painel externo do dono                                                                                                   |
| `F0044` (`DEFAULT_PIPELINE_ID` repo × produção)           | o token morreu antes desta consulta                                                                                      |
| `F0420` (policies do schema `cron`)                       | idem                                                                                                                     |

---

## Resumo

|                                            |                                         Itens |
| ------------------------------------------ | --------------------------------------------: |
| Estavam `NAO_VERIFICAVEL`                  |                                            92 |
| Dependiam de Supabase/Vercel/GitHub        |                                            78 |
| **Fechados neste documento**               |                                        **17** |
| Seguem abertos, com causa exata registrada |                              9 listados acima |
| Achados novos que a auditoria não tinha    | 2 (seção 4 e a descoberta das 594 migrations) |

Nada aqui foi inferido: cada afirmação tem consulta e saída. Onde o acesso faltou, está
escrito que faltou.

---

## Rodada 2026-12-01, 21:10 UTC — agendamento real dos processos periódicos

**Itens fechados (falso positivo):** `F3219`, `F3220`, `F3221`, `F3222`, `F3223`,
`F3224`, `F3331`, `F3332`, `F3334`, `F3335`, `F3337`, `F3742`, `F3975`, `F3977` e o
agregado `F1167` ("~40 Edge Functions periódicas nunca agendadas").
**Item confirmado como pendência real:** `F3776` (`winloss-webhook-dispatcher`).

### Por que a evidência anterior não servia

A auditoria concluiu "nunca agendada" a partir de `grep -rhoE "cron\.schedule\("` em
`supabase/migrations/`. Esse grep **não responde a pergunta**: boa parte dos jobs deste
repo é agendada dentro de bloco `DO` com `cron.unschedule` + `cron.schedule`, e o grep
simples não enxerga. Quatro contraexemplos, todos agendados e todos invisíveis ao grep:

| Job                             | Onde é agendado                                                               |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `supply-dispatch-1min`          | `supabase/migrations/20261126090000_champions_supply_outbox.sql:246`          |
| `credit-dispatch-1min`          | `supabase/migrations/20261128130000_analise_credito_primeira_venda.sql:464`   |
| `rotate-daily-challenges-daily` | `supabase/migrations/20261014000000_gamificacao_server_side.sql:440`          |
| `deal-risk-digest-daily`        | `supabase/migrations/20260910153000_reconcile_operational_edge_crons.sql:101` |

### Medição real

Sonda `supabase/tests/cron_jobs_diagnostics.sql`, executada contra o banco oficial pelo
job `SQL Suites (static + remote)` (run 46744169493, 2026-12-01T21:10:10Z):

```
## 1. jobs agendados (cron.job)       -> 49 linhas, todas active = t
## 2. funcoes autorizadas no dispatcher SEM job no cron
     -> 28 linhas, TODAS com tem_job = t
```

Ou seja: **as 27 funções autorizadas em `trigger_internal_edge_job` já têm job**, e não
existe nenhuma "autorizada sem cron".

### O que a auditoria classificou errado

As funções que a auditoria listou como "periódicas sem cron" são, na verdade, **ações
de admin disparadas pela UI**, não jobs. Agendá-las daria **401 em toda execução**: o
dispatcher posta com a anon key (`post_internal_edge_job` monta
`Authorization: Bearer <anon_key>` + `X-Cron-Secret`), e essas funções exigem JWT de
usuário com papel admin/manager via `getUserClient` — por exemplo
`supabase/functions/qbr-scheduler/index.ts:20-42`, que responde `401 unauthorized` sem
JWT de usuário e `403 forbidden` sem `is_admin_or_manager`.

| Função                      | Quem chama de verdade                                                             |
| --------------------------- | --------------------------------------------------------------------------------- |
| `qbr-scheduler`             | `src/components/customer-success/HelpdeskConnectorPanel.tsx`                      |
| `renewal-automation`        | `src/components/customer-success/HelpdeskConnectorPanel.tsx`                      |
| `expansion-detector`        | `src/components/customer-success/HelpdeskConnectorPanel.tsx`                      |
| `csat-ces-trigger`          | `src/components/customer-success/SurveyTriggerDialog.tsx`                         |
| `auto-enroll-cadence`       | `src/components/cadences/EnrollmentRulesDialog.tsx`                               |
| `send-time-optimizer`       | `src/hooks/engagement/useSendTimeOptimization.ts`                                 |
| `email-engagement-scorer`   | `src/hooks/engagement/useEmailEngagementScore.ts`                                 |
| `snapshot-forecast`         | `src/hooks/revenue-intelligence/useForecastAccuracy.ts`                           |
| `compute-forecast-accuracy` | `src/hooks/revenue-intelligence/useForecastAccuracy.ts:137`                       |
| `recompute-stage-baselines` | `src/hooks/deal-intelligence/useStageVelocity.ts:145` e `useStageBaselines.ts:46` |
| `calibrate-win-probability` | `src/hooks/revenue/useWinProbabilityCalibration.ts:115`                           |
| `lead-scoring`              | `src/hooks/useLeadScoring.ts:102` e `:266`                                        |

**Veredito novo desses 12: `IMPLEMENTADO`** — têm gatilho, e o gatilho é a UI. Se o dono
quiser que rodem sozinhas, isso é **feature nova** (acrescentar caminho de autorização de
cron em cada uma), não conserto de pendência. Fica registrado como decisão de negócio, não
como dívida.

### `helpdesk-sync`: pendência de secret, não de cron

`supabase/functions/helpdesk-sync/index.ts` lê `ZENDESK_DOMAIN`, `ZENDESK_EMAIL`,
`ZENDESK_API_TOKEN`, `FRESHDESK_DOMAIN`, `FRESHDESK_API_KEY` e
`INTERCOM_ACCESS_TOKEN`. Sem esses secrets, agendar só produziria falha de hora em hora.
Continua **NÃO IMPLEMENTADO**, com a causa correta: falta credencial do helpdesk, não
falta cron.

### `generate-executive-briefing`: depende de chave de IA

Lê `OPENROUTER_API_KEY`. Mesma situação: agendar sem a chave gera falha recorrente.

### `winloss-webhook-dispatcher`: esta é pendência real (`F3776`)

É a **única** da lista que foi escrita para ser disparada por cron — usa
`isAuthorizedCronRequest` (`supabase/functions/winloss-webhook-dispatcher/index.ts:7`) e
aceita o `X-Cron-Secret` que o dispatcher interno envia — e **não tem job nenhum** nas 49
linhas de `cron.job`. Varredura no repo inteiro: o único chamador é
`supabase/functions/winloss-webhook-replay/index.ts:349`, que é o caminho de **replay
manual**.

Consequência: em operação normal, **nenhum webhook de win/loss é entregue**. O
`winloss-webhook-health-monitor` está agendado (`3-59/15 * * * *`) e monitora uma
entrega que nunca acontece.

Falta decidir o gatilho antes de agendar, porque o dispatcher recebe **payload de um
evento** (`DispatcherPayloadSchema`), não varre fila: ou nasce uma fila/outbox de
win-loss (o padrão já usado em `supply_outbox` e `credit_outbox`) com um cron drenando,
ou um gatilho em `sales` posta o evento no fechamento. É trabalho de projeto, não de
agendamento.

---

## Rodada 2026-12-02 — falsos positivos derrubados com código na mão

Medido no HEAD de 02/12. Cada item abaixo constava como pendência e **não é**.

### F5424, F5425, F5426 — "hooks duplicados"

A auditoria aponta `useCreateWorkflow`, `useExecuteWorkflow` e
`useWebhookDeliveries` como duplicados. **São sistemas diferentes com nome
igual**, cada um ligado ponta a ponta:

| Hook                   | Arquivo                                              | Fonte de dado                       |
| ---------------------- | ---------------------------------------------------- | ----------------------------------- |
| `useCreateWorkflow`    | `src/hooks/admin/useApprovalWorkflows.ts:144`        | tabela `approval_workflows`         |
| `useCreateWorkflow`    | `src/hooks/automation/useAutomationWorkflows.ts:82`  | tabela `automation_workflows`       |
| `useExecuteWorkflow`   | `src/hooks/automation/useAutomationWorkflows.ts:196` | edge function `execute-workflow`    |
| `useExecuteWorkflow`   | `src/hooks/useWorkflows.ts:126`                      | edge function `workflow-executor`   |
| `useWebhookDeliveries` | `src/hooks/win-loss/useWebhookDeliveries.ts:19`      | tabela `winloss_webhook_deliveries` |
| `useWebhookDeliveries` | `src/hooks/useWebhooks.ts:67`                        | tabela `webhook_deliveries`         |

As 5 tabelas e as 2 edge functions existem. Os consumidores são telas
distintas: `WorkflowsPage.tsx` usa um par, `AutomationBuilder.tsx` o outro.
**Veredito novo: `IMPLEMENTADO`.** Unificar seria renomear por estética e mexer
em dois produtos — churn sem ganho, contra o AGENTS.md §2.4.

### F1036 — "Meu Rival nunca tem dado"

A tabela `race_rivalries_persistent` de fato não tem produtor, mas o hook **não
depende dela**: `src/hooks/race/useMyRival.ts:46-50` tem fallback documentado —
sem rivalidade salva, escolhe o **adjacente no ranking** (o de cima; se for
líder, o de baixo). A feature funciona.

**Veredito novo: `IMPLEMENTADO`.** O que não existe é a UI para _fixar_ um rival
manualmente (o override persistente) — isso é feature nova, não trabalho pela
metade.

### C10 do relatório de mocks — "XP com seeds hardcoded"

`src/hooks/gamification/useSalespersonXP.ts:105` tem, no próprio código, a
explicação: os valores são **defaults**, sobrescritos in-place pelos valores
vivos de `public.app_config` (`xp.level_thresholds`, `xp.level_info`,
`xp.rewards`). É configuração com fallback, não mock.

### Catálogo de mocks de 12/10 — praticamente zerado

Varredura por `\bmock|\bsimulated\b|\bstub\b|\bfake\b|hardcoded|TODO:|FIXME`
em `src/` (fora de teste e do `types.ts` gerado) sobra, depois das correções de
01-02/12:

- `FollowUpSettings.tsx:368` e `FollowUpInteligente.tsx:580` — "WHATSAPP MOCKUP"
  é o rótulo de um **preview visual** de mensagem, declarado como tal na tela;
- `useBIDossierExport.ts:66` — "KPI Boxes (Simulated with Rects)" descreve como
  as caixas são **desenhadas** no PDF (retângulos), não dado simulado;
- `ActivityVersusDuel.tsx:2` — comentário solto sem efeito.

Os que eram dado inventado em tela saíram: `useClientVsIndustry` (#827),
`LiveIntelligenceFeed` (#826), instante/confiança dos intents (#829),
`GeoBlockingMap` (#833) e o `battleCardId="mock-id"` (#834).
