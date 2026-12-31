# PENDÊNCIAS — Workflows com bloqueio externo

## Rodada 2026-12-31 ? medido, nada mais depende de credencial

Medido com `gh secret list` e `gh run list` no reposit?rio:

- **Os 13 secrets do reposit?rio existem**, inclusive os cinco que as rodadas anteriores
  apontavam como faltando: `BACKUP_ENCRYPTION_KEY` (06/11), `SUPABASE_DB_URL` (15/12),
  `SUPABASE_SERVICE_ROLE_KEY` (05/10), `SUPABASE_ACCESS_TOKEN` (21/12) e `RESEND_API_KEY`
  (11/11).
- **Os tr?s workflows que as rodadas anteriores davam como travados est?o verdes:**
  `cron-monitoring.yml`, `release-please.yml` e `db-backup.yml`, todos com `conclusion=success`
  em 31/12/2026.

Ou seja: **nenhum item abaixo ? bloqueio de credencial hoje.** O hist?rico fica como est?,
pela r?gua que manda anotar o que foi medido e quando. Antes de abrir tarefa a partir deste
arquivo, reme?a com `gh secret list` e `gh run list` ? as rodadas antigas descrevem um estado
que j? n?o existe.

O que continua fora deste reposit?rio: as chaves de envio de terceiros
(`TWILIO_*`, `ELEVENLABS_*`, `SLACK_*`) n?o est?o nos secrets do reposit?rio e vivem como
segredo de fun??o no Supabase, n?o como secret do Actions.

## Rodada 2026-12-01 — o que saiu da lista e o que sobrou

Medido nesta data, com link do run. Três dos quatro itens da rodada de 27/10 **já não
existem**; o que sobrou está separado por quem consegue resolver.

### Resolvido — pode riscar

| Item de 27/10                                                                 | Prova                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Cron Monitoring Regression (`SUPABASE_SERVICE_ROLE_KEY` errado)            | 3 runs diários seguidos verdes: [#46589543065](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46589543065) (01/12), [#46365565217](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46365565217) (30/11), [#46232489681](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46232489681) (29/11)                                                                                                                                                                            |
| 2. DB Backup off-site (`BACKUP_ENCRYPTION_KEY`, `SUPABASE_DB_URL` errado)     | 3 runs diários seguidos verdes: [#46565880765](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46565880765), [#46344791394](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46344791394), [#46218623544](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46218623544). O `SUPABASE_DB_URL` também aponta para o projeto certo: o `apply-migration.yml` aplicou DDL em produção hoje e o `db-probe.yml:40-43` recusa qualquer URL que não contenha `usyxfpqlsspldubptrdl` |
| 3. Release Please sem permissão de criar PR                                   | O workflow volta verde ([#46750768537](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/46750768537)) e a PR de release existe: adm01-debug/Promo_Champions_V2.1#793                                                                                                                                                                                                                                                                                                                                        |
| 4a. "Upgrade do plano Supabase: 72 edge functions acima do limite sem deploy" | Falso: 175 no repo × 175 em produção, divergência zero — ver `docs/auditoria/funcionalidades-pendentes-2026-11-29/17-verificacoes-fechadas-2026-12-01.md` §1                                                                                                                                                                                                                                                                                                                                                                |
| 4b. `LOVABLE_API_KEY`                                                         | O gateway migrou para OpenRouter: `supabase/functions/_shared/ai-gateway.ts:8`, e `grep -rn LOVABLE_API_KEY supabase/functions/` → 0                                                                                                                                                                                                                                                                                                                                                                                        |

### Sobrou, e só o dono resolve (precisa criar credencial)

1. ~~**`BITRIX24_DOMAIN`, `BITRIX24_CLIENT_ID`, `BITRIX24_CLIENT_SECRET`**~~ — **FORA DO
   PLANEJAMENTO desde 17/12/2026.** O Bitrix24 sai do ecossistema e é trocado pelos outros
   sistemas da Promo (decisão do dono, registrada em `docs/qa/06-ROTAS-FORA-DO-MENU.md:88`
   e `docs/auditoria/auditoria-consolidada-2026-12-05/README.md:49`). Não há credencial a
   criar. A saída já está executada na infraestrutura: a migration
   `supabase/migrations/20261209013000_bitrix24_sai_do_cron.sql` desagendou o
   `bitrix24-sync-hourly` e tirou `bitrix24-sync` da allowlist de jobs internos, e
   `supabase/tests/bitrix_fora_do_ecossistema_assertions.sql` quebra se algum cron voltar a
   chamá-lo — nenhum job com `bitrix` aparece entre os 68 agendados em
   `inventario/estado/banco.json` (medido em 2026-12-07).
   **Quem assume o lugar dele.** Nenhum documento nomeia o substituto, mas o **schema
   nomeia**: os `CHECK` de `source`/`external_source` aceitam `gift_store`, `promogifts`,
   `bitrix24`, `manual`, `api` e `webhook` (`supabase/schema.sql:5683`, `:5787`, `:5798`),
   e o padrão da coluna já é `gift_store` (`:2312`, `:3625`). Na prática a entrada viva de
   orçamento/venda é a GIFT STORE: `supabase/functions/receive-quote-webhook/index.ts:149`
   e `:169` gravam com `source: "gift_store"`. **Essa ponta está coberta.**

   **RESOLVIDO em 21/12/2026:** as edge functions `bitrix24-oauth`/`bitrix24-sync`, a aba
   Bitrix24 de `/admin/conexoes` e a página `/bitrix24` foram removidas; o ICP passou a ser
   calculado nativamente (`20270220000000_icp_nativo_sem_bitrix`). Histórico do item original:
   **O que ficava realmente aberto: `icp_data`.** O `bitrix24-sync` era o
   **único** escritor automático dela (`index.ts:407` e `:460`) e três telas vivas leem a
   tabela — `/icp`, `/portfolio` e `/clientes`. A edição em `src/hooks/useICPData.ts:86`
   só faz `update` de linha existente, não cria. Candidato já no repositório, a confirmar
   com o dono: a `external-db-bridge` tem `icp_data` na allowlist de tabelas
   (`index.ts:90`) e escreve. Sem decidir isso, as três telas param de receber dado novo.

2. **`BULK_EMAIL_FROM`** e **`ALERT_FROM_EMAIL`** — sem o remetente, o
   `send-transactional-email` responde `email_provider_not_configured` (503) e **nenhum
   e-mail do sistema sai**: cadência, alerta, churn, relatório agendado. A
   `RESEND_API_KEY` já está configurada. Precisa de domínio verificado na Resend, por
   isso é decisão do dono (qual remetente usar).
3. **`SLACK_WEBHOOK_URL`** — o `wal-health-alert` acumula milhares de falhas
   `http_5xx_config`: o canal de alerta de saúde do banco está cego.
4. **Secrets de helpdesk** (`ZENDESK_*`, `FRESHDESK_*`, `INTERCOM_ACCESS_TOKEN`) e
   **`OPENROUTER_API_KEY`** — sem eles, `helpdesk-sync` e
   `generate-executive-briefing` não têm como rodar.
5. **PAT do repositório para o laço do Dependabot** — o
   `dependabot-fix-lockfile.yml:30,49` empurra o commit do `deno.lock` com
   `secrets.GITHUB_TOKEN`, e push com esse token **não dispara workflow**: o check
   obrigatório `CI Gate` nunca roda no novo head e a PR fica `BLOCKED` para sempre (foi o
   que travou as 11 PRs de 30/11). Um PAT com `contents: write` + `workflows` usado no
   checkout desse workflow fecha o laço.
6. **Rotação da senha do admin** exposta anteriormente (Dashboard → Authentication →
   Users).

---

## Rodada 2026-10-27 — itens que dependem de você (Joaquim)

### 1. Cron Monitoring Regression — secret `SUPABASE_SERVICE_ROLE_KEY` errado

- **Erro:** `edge status inesperado: 401 body={"error":"unauthorized"}` (runs 40459784297 e 40497786675, 27/10 — reconfirmado na 2ª passada).
- **Causa:** a `cron-failure-alerter` compara o `Authorization` byte a byte com a service_role key real do projeto `usyxfpqlsspldubptrdl`. O secret do repo não bate — provável chave de outro projeto.
- **Resolver:** https://supabase.com/dashboard/project/usyxfpqlsspldubptrdl/settings/api → copiar `service_role` → https://github.com/adm01-debug/Promo_Champions_V2.1/settings/secrets/actions → editar `SUPABASE_SERVICE_ROLE_KEY` → Actions → Cron Monitoring Regression → Run workflow.

### 2. DB Backup (off-site) — 2 secrets

- **Erro:** `BACKUP_ENCRYPTION_KEY não configurado — backup abortado em vez de subir dump sem criptografia` (run 40442312909, 27/10). `SUPABASE_DB_URL` também aponta para o projeto errado (Brindes).
- **Resolver** em https://github.com/adm01-debug/Promo_Champions_V2.1/settings/secrets/actions:
  1. `SUPABASE_DB_URL` = connection string Postgres do projeto `usyxfpqlsspldubptrdl` (Dashboard → Settings → Database).
  2. `BACKUP_ENCRYPTION_KEY` = senha forte criada por você (anote fora do GitHub — sem ela não dá para descriptografar o backup).

### 3. Release Please — permissão do GitHub Actions

- **Erro:** `release-please failed: GitHub Actions is not permitted to create or approve pull requests` (runs 39871923505, 22/10 e 40502268413, 27/10 — reconfirmado na 2ª passada).
- **Resolver:** https://github.com/adm01-debug/Promo_Champions_V2.1/settings/actions → "Workflow permissions" → marcar **"Allow GitHub Actions to create and approve pull requests"** → Actions → Release Please → Run workflow na main.
- **Nota:** tentativa de aplicar via API (`PUT actions/permissions/workflow`) retornou 403 — o token da automação não tem permissão de admin nas configurações do repo; só o dono resolve.

### 4. Pendências de longa data (fora desta rodada)

- **PAT do Supabase (`SUPABASE_ACCESS_TOKEN`):** salvo está revogado (401) — 4 migrations da Onda 1 aguardam aplicação. Gerar em https://supabase.com/dashboard/account/tokens e salvar como secret do repo.
- **Upgrade do plano Supabase:** 72 edge functions acima do limite sem deploy.
- **Function secrets:** `RESEND_API_KEY`, `TWILIO_*`, `ELEVENLABS_*`, `SLACK_*` — envios reais respondem 503 sem eles. (~~`BITRIX24_*`~~ saiu em 17/12/2026, ver item 1 acima; ~~`LOVABLE_API_KEY`~~ já estava morto — o gateway migrou para OpenRouter, ver "Resolvido" 4b.)
- **Rotação de senha do admin** exposta anteriormente (Dashboard → Authentication → Users).

---

## Histórico — rodada 2026-10-22

Estes workflows não podem ser verdes sem ação manual do responsável, ou estão aguardando CI para merge de correção. Cada item descreve o que trava, por quê e o passo exato para desbloquear.

---

## 0. ✅ CI Failure Alert — CONCLUÍDO (2026-10-22)

**Workflow:** `.github/workflows/ci-failure-alert.yml`  
**Último run com falha (ghost run):** [#39781606323](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39781606323) — `event=push`, `conclusion=failure`, `total_jobs=0`  
**Run de comprovação:** [#39792679213](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39792679213) — `event=workflow_dispatch`, `conclusion=success` ✅ (SHA `8092e31`)

**Correção aplicada (PR #313, mergeado 2026-10-22):**

1. `on: workflow_dispatch` — permite dispatch manual para produzir run com `conclusion=success`
2. `workflows: [14 nomes]` — filtra o `workflow_run` para evitar ghost runs
3. Guard movido de job-level para step-level — evita all-jobs-skipped → failure

**Status:** ✅ CONCLUÍDO — run `#39792679213` concluiu com `conclusion=success` em 2026-10-22T14:12:34Z.

---

---

## 1. Cron Monitoring Regression — falta `SUPABASE_SERVICE_ROLE_KEY`

**Workflow:** `.github/workflows/cron-monitoring.yml`  
**Último run com falha:** [#39851033561](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39851033561) (SHA `75e34f69`, 2026-10-22T20:43Z)

**Erro exato no log (step "Run Deno regression suite"):**

```
FAILED | 14 passed | 2 failed (6s)
  × E2E — cron-failure-alerter responde 200 com envelope válido  (index.test.ts:291)
  × E2E — chamadas consecutivas são idempotentes  (index.test.ts:310)
  - undefined
  + true
##[error]Process completed with exit code 1.
```

**Por que trava:**  
A função `cron-failure-alerter` usa `isAuthorizedCronRequest`, que valida o token `Authorization: Bearer` contra o `service_role key` ou o segredo `coaching_cron_secret`. Quando o secret `SUPABASE_SERVICE_ROLE_KEY` não está configurado no repositório, o workflow tentava usar a anon key como substituto — mas a anon key não passa a verificação de autenticação e a edge function retorna `undefined` em vez de `true`, fazendo os 2 testes E2E falharem com `assertEquals(undefined, true)`.

**O que fazer (passo a passo):**

1. Acesse: **GitHub → Settings → Secrets and variables → Actions → New repository secret**
2. Nome: `SUPABASE_SERVICE_ROLE_KEY`
3. Valor: chave de service_role do projeto `usyxfpqlsspldubptrdl` (disponível em Supabase Dashboard → Settings → API → `service_role` secret key)
4. Clique em **Add secret**
5. Dispare o workflow manualmente: Actions → Cron Monitoring Regression → Run workflow

---

## 2. DB Backup (off-site) — falta apenas `BACKUP_ENCRYPTION_KEY`

**Workflow:** `.github/workflows/db-backup.yml`  
**Último run com falha:** [#39714980171](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39714980171)

**Por que trava:**  
`SUPABASE_DB_URL` já está configurado (confirmado: log mostra `SUPABASE_DB_URL: ***` mascarado). O único secret faltante é:

- `BACKUP_ENCRYPTION_KEY`: chave para criptografar o dump com AES-256-CBC. Sem ela o workflow deliberadamente aborta para nunca subir dados de produção sem criptografia.

**Erro exato (run #39714980171):**

```
##[error]BACKUP_ENCRYPTION_KEY não configurado — backup abortado em vez de subir dump sem criptografia. Configure o secret em Settings → Secrets.
```

**O que fazer (passo a passo):**

1. Acesse: **GitHub → Settings → Secrets and variables → Actions**
2. Adicione o secret `BACKUP_ENCRYPTION_KEY`:
   - Gere uma senha forte (ex.: `openssl rand -base64 32`) e guarde em local seguro para poder restaurar o backup futuramente
3. Dispare o workflow manualmente: Actions → DB Backup (off-site) → Run workflow

---

## 3. Release Please — BLOQUEADO: Actions proibidas de criar PRs

**Workflow:** `.github/workflows/release-please.yml`  
**Último run com falha (pós-merge):** [#39823878801](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39823878801) — SHA `56cf2306`, `conclusion=failure`

**Histórico de correções aplicadas (branch fix/ci-workflows, PR #316 mergeado 2026-10-22):**

- `bootstrap-sha: "9d2be89c5835e23135acab48013ab778817a224f"` e `commit-search-depth: 50` em `release-please-config.json` — corrigiu o timeout GraphQL original.
- O release-please agora localiza corretamente a versão de bootstrap (`promo-champions-v2-v1.0.0`) e calcula a próxima versão (`1.0.1`) com busca limitada de commits. Commit search e build de estratégia estão funcionando corretamente.

**Nova causa raiz (confirmada em 2026-10-22, run `39823878801`):**

```
release-please failed: GitHub Actions is not permitted to create or approve pull requests.
```

O repositório tem a configuração **"Allow GitHub Actions to create and approve pull requests"** desabilitada. O `release-please` precisa criar um PR de release (`chore(main): release 1.0.1`), mas o `GITHUB_TOKEN` não tem permissão para isso na configuração atual do repositório.

**O que fazer (passo a passo):**

1. Acesse: **GitHub → repositório `Promo_Champions_V2.1` → Settings → Actions → General**
2. Role até a seção **"Workflow permissions"**
3. Marque a opção **"Allow GitHub Actions to create and approve pull requests"**
4. Clique em **Save**
5. Dispare manualmente: **Actions → Release Please → Run workflow** (branch: main)

**Status:** ⏳ BLOQUEADO — requer ação do usuário nas Settings do repositório.

---

## 4. E2E Logado (Quote-to-Sale Guard Rails) — falta `E2E_TEST_EMAIL` e `E2E_TEST_PASSWORD`

**Workflow:** `.github/workflows/quote-to-sale-e2e.yml`  
**Último run com falha:** branch `fix/hermes-420605-integracoes-r2`

**Por que trava:**  
Os testes Playwright de ponta a ponta precisam de credenciais de uma conta real no Supabase para simular o fluxo de cotação → venda logado. Sem `E2E_TEST_EMAIL` e `E2E_TEST_PASSWORD` o login falha e todos os specs dependentes são abortados.

**O que fazer:**

1. Crie uma conta de teste dedicada no Supabase Dashboard → projeto `usyxfpqlsspldubptrdl` → Authentication → Users → **Add user**
2. Acesse: **GitHub → Settings → Secrets and variables → Actions**
3. Adicione `E2E_TEST_EMAIL` com o e-mail da conta de teste
4. Adicione `E2E_TEST_PASSWORD` com a senha da conta de teste
5. O workflow dispara automaticamente em PRs que tocam nos arquivos de E2E

---

## 5. Running Copilot Code Review — é GitHub App, NÃO aparece no filtro `is:failure` da main

**Tipo:** GitHub App dinâmica (não há arquivo `.github/workflows/` correspondente)

**Diagnóstico confirmado (2026-10-22):**  
Verificado que "Running Copilot Code Review" **NÃO aparece no filtro `is:failure` da main** (`https://github.com/adm01-debug/Promo_Champions_V2.1/actions?query=is%3Afailure`). O motivo: o Copilot Code Review é uma feature do GitHub Copilot Enterprise/Business que roda como App e **só é acionada em Pull Requests** — nunca em pushes para a main. Logo, não gera runs no contexto `branch:main is:failure`. O App aparece nos check runs de PRs como `copilot-pull-request-reviewer`, mas isso é independente de workflows YAML. Não há arquivo `.github/workflows/` a corrigir.

**O que fazer (se o review estiver falhando em PRs):**

1. Acesse: **GitHub → Settings → GitHub Apps** ou **Settings → Integrations**
2. Verifique se o Copilot for Pull Requests está ativado para o repositório
3. Se o App não aparecer nos checks da PR, solicite ao dono da organização que habilite "Copilot code review" em **Organization Settings → Copilot → Policies**

---

## 6. ✅ Análise CodeQL (JavaScript/TypeScript) — CORRIGIDO (2026-10-22, branch fix/ci-workflows)

**Workflow:** `.github/workflows/codeql.yml` (`CodeQL`)  
**Último run com falha confirmado na main:** [#39800261877](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39800261877) — SHA `9d2be89`, `conclusion=failure`

**Causa raiz real (confirmada em 2026-10-22):**  
O step `Inicializar CodeQL` usava o SHA `24c54180a607b1449ed407dd24f251e4e9147c8d` (codeql-action **v4.38.3**) enquanto o step `Analisar` usava o SHA `6f2ac81f5cd81fe351a197ba0b00d91d03cd2aee` (codeql-action **v4.39.0**). O `github/codeql-action` exige que todos os steps no mesmo workflow usem exatamente a mesma versão. A divergência causava `configuration error: Loaded a configuration file for version '4.38.3', but running version '4.39.0'`.

**Correção aplicada (branch fix/ci-workflows, commit `3504157`):**

- SHA do step `init` atualizado de `24c54180...` para `6f2ac81f...` (ambos agora em v4.39.0)
- Arquivo alterado: `.github/workflows/codeql.yml`

**Status:** ✅ CORRIGIDO — fix incluído no PR `fix/ci-workflows → main`. Após merge, um `workflow_dispatch` manual confirma `conclusion=success`.

---

## 8. CI/CD — Post-merge Main — CORRIGIDO no PR #314 (aguardando merge)

**Workflow:** `.github/workflows/main.yml`  
**Último run com falha (main):** [#39792626899](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39792626899) — SHA `8092e31`, `conclusion=failure`

**Causa raiz:** O job `deploy-edge-functions` executava `supabase functions deploy --all`. O projeto tem 173 edge functions Deno; o plano Supabase limita a 100 deployadas simultaneamente. O secret `SUPABASE_ACCESS_TOKEN` estava configurado, então o deploy executava e falhava com HTTP 402 `Max number of functions reached for project`.

**Correção aplicada (PR #314):** Job `deploy-edge-functions` removido inteiramente do `main.yml`. O workflow agora executa apenas o job `validate` (lint + typecheck + build). Deploy controlado de edge functions permanece em `deploy.yml` (workflow_dispatch / tag `v*`).

**Status:** Aguardando merge do PR #314 e run de validação no novo SHA da main.

---

## 9. Supabase Types Drift — workflow não existe no repositório

**Investigação (2026-10-22):** O workflow `.github/workflows/supabase-types-drift.yml` **não existe** no repositório. A API retorna 404 para esse arquivo e a listagem completa de 23 workflows não contém nenhum "Supabase Types Drift". Nenhum run desse workflow aparece no filtro `is:failure` da main. Não há arquivo para corrigir.

**Status:** ✅ Sem ação necessária — workflow não existe.

---

## 7b. main.yml — deploy pode iniciar antes de PR Checks completar (Qodo Medium, pós-merge)

**Workflow:** `.github/workflows/main.yml`  
**Contexto:** Finding Medium do Qodo Code Review (PR #313, pós-merge, não corrigível retroativamente).

**O que é:** O job `deploy-edge-functions` depende só de `validate` (lint + typecheck + build). Como `PR Checks` (que inclui testes) roda independentemente em pushes para main, um deploy poderia tecnicamente iniciar antes dos testes terminarem.

**Por que não bloqueou o merge:** (1) O deploy exige `SUPABASE_ACCESS_TOKEN` — sem o secret configurado, o job é 100% skipped; (2) O finding foi classificado como Medium (não Critical); (3) A solução mais robusta requer refactor do `main.yml` para aguardar `PR Checks` via `workflow_run`.

**O que fazer quando `SUPABASE_ACCESS_TOKEN` for configurado:**  
Antes de ativar o deploy automático, refatorar `main.yml` para incluir o teste como prerequisite, ou usar o `workflow_run` do `PR Checks` como trigger do deploy em vez de `push: branches: [main]`.

---

## 7. ✅ `.github/workflows/main.yml` — CRIADO (2026-10-22)

**Workflow:** `.github/workflows/main.yml` (`CI/CD — Post-merge Main`)  
**Status:** Arquivo criado e incluso no PR #313 (aguardando merge).

**O que o workflow faz:**

1. Roda em todo push para a `main` (gate de integridade pós-merge: lint + typecheck + build)
2. Se `SUPABASE_ACCESS_TOKEN` estiver configurado: faz deploy automático de todas as edge functions para produção
3. Se o secret não estiver configurado: exibe instruções no GitHub Actions Summary e termina **verde**

**Para ativar o deploy de edge functions:**
O job `deploy-edge-functions` foi removido de `main.yml` (PR #314) pois as 173 funções do projeto excedem o limite de 100 do plano Supabase (HTTP 402). O deploy controlado permanece em `deploy.yml` (workflow_dispatch / tag `v*`).

1. Acesse: **GitHub → Settings → Secrets and variables → Actions → New repository secret**
2. Nome: `SUPABASE_ACCESS_TOKEN`
3. Valor: token de serviço da conta Supabase (disponível em supabase.com/dashboard/account/tokens)
4. ⚠️ **Atenção:** o workflow `deploy.yml` (Deploy Pipeline) também executa `supabase functions deploy --project-ref ...` sem seleção de funções — ele implantará todas as 173 funções e atingirá o mesmo limite HTTP 402. **Não use Deploy Pipeline para deploy completo de funções** até que uma seleção explícita por nome seja implementada no workflow. Use o workflow **Apply Migration** para migrations, e implante funções individualmente via Supabase CLI (`supabase functions deploy <nome>`).

---

## 7. Deploy Pipeline (CI/CD) — falta `SUPABASE_ACCESS_TOKEN` para deploy completo

**Workflow:** `.github/workflows/deploy.yml` (`Deploy Pipeline`)  
**Status:** Workflow **funciona parcialmente** — validação (lint + typecheck + build + edge functions check) roda sem secrets. O deploy real das edge functions e o push de migrations **não executam** sem configuração.

**O que trava o deploy completo:**

| Secret                  | Para que serve                                           | Onde obter                                                   |
| ----------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| `SUPABASE_ACCESS_TOKEN` | Deploy de edge functions via `supabase functions deploy` | supabase.com/dashboard/account/tokens                        |
| `SUPABASE_DB_PASSWORD`  | Aplicar migrations via `supabase db push --linked`       | Supabase Dashboard → Settings → Database → Database password |

**⚠️ AVISO — migrations:** O passo de migrations do Deploy Pipeline usa `supabase db push --linked`, que aplica **todas** as migrations pendentes de uma vez. O processo controlado do projeto é via workflow **Apply Migration** (uma migration por vez). Configure `SUPABASE_DB_PASSWORD` apenas se souber quantas migrations estão pendentes e aceitar aplicá-las em bulk — caso contrário, use Apply Migration e deixe `SUPABASE_DB_PASSWORD` sem configurar.

**O que fazer (passo a passo):**

1. Acesse: **GitHub → Settings → Secrets and variables → Actions**
2. Adicione `SUPABASE_ACCESS_TOKEN` (token da conta Supabase)
3. Para deploy das edge functions: **Actions → Deploy Pipeline → Run workflow** (ou criar uma tag `v*`)
4. Para migrations: use o workflow **Apply Migration** (controlado, uma por vez) em vez de configurar `SUPABASE_DB_PASSWORD` no Deploy Pipeline

---

## 11. Apply Migration — guard de coluna `products.active` ausente (SQL)

**Workflow:** `.github/workflows/apply-migration.yml`  
**Run original com falha (input errado):** [#39803271011](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39803271011) — `conclusion=failure`  
**Run com input válido confirmado:** [#39855957652](https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/39855957652) — `conclusion=failure` (SQL, não input)

**Histórico:**

- Run #22 (39803271011): falhou em "Validar input" — input continha path completo (`supabase/migrations/...`).
- Run #24 (39855957652, 2026-10-22T21:17Z): input `20261014000002_fix_concurrently_indexes.sql` → **"Validar input" = success**, mas "Aplicar migration" falhou.

**Erro exato do run #24 (input válido, SQL falhou):**

```
psql:supabase/migrations/20261014000002_fix_concurrently_indexes.sql:71: ERROR:  column "active" does not exist
CONTEXT:  SQL statement "CREATE INDEX IF NOT EXISTS idx_products_active ON products(active)"
PL/pgSQL function inline_code_block line 5 at SQL statement
##[error]Process completed with exit code 3.
```

**Causa raiz:** O bloco `products` da migration verificava existência da _tabela_ mas não da _coluna_ `active`. A tabela `products` existe no banco, mas a coluna `active` não.

**Correção aplicada (esta sessão):** Adicionado guard `information_schema.columns` para `products.active` no arquivo `supabase/migrations/20261014000002_fix_concurrently_indexes.sql` — mesmo padrão já usado para `activities.user_id/client_id/deal_id` e `clients.active/deleted_at`.

**`SUPABASE_DB_URL`:** já configurado (log mostra `***` nas runs de sucesso e no run #24).

**O que fazer após o PR com a correção SQL ser mergeado:**

1. Acesse: **Actions → Apply Migration → Run workflow**
2. No campo `migration_file`, informe **apenas o nome do arquivo** (sem path):
   - ✅ Correto: `20261014000002_fix_concurrently_indexes.sql`
   - ❌ Errado: `supabase/migrations/20261014000002_fix_concurrently_indexes.sql`

**Status:** ✅ **RESOLVIDO** — PR #322 mergeado em main (SHA `8999bdec`, 2026-10-22T22:47Z). Re-dispatch do workflow **Apply Migration run #25** (`39867429819`) com input `20261014000002_fix_concurrently_indexes.sql` completou com `conclusion=success` em 30 s (2026-10-22T22:47:10Z → 22:47:40Z). Evidência em RELATORIO_CI.md §16.

---

## 10. Deploy Pipeline — tags do release-please não disparam o workflow (GITHUB_TOKEN)

**Workflow:** `.github/workflows/deploy.yml`  
**Finding:** Qodo Code Review no PR #316 (comment 4350879340, finding `1ce80b78`)  
**Status:** **Requer ação do usuário** (adicionar PAT como secret)

**Causa raiz:** O GitHub suprime workflows disparados por pushes feitos com o `GITHUB_TOKEN` padrão da action. O `release-please-action` cria tags (`promo-champions-v2-v*`) usando esse token — então o `deploy.yml` nunca é acionado automaticamente pela tag, mesmo com o padrão correto no trigger.

**O que é afetado:** Deploy automático pós-release. O workflow continua funcionando corretamente quando acionado via `workflow_dispatch` (manualmente) ou via tag criada por um humano ou PAT.

**O que fazer (passo a passo):**

1. Crie um Personal Access Token (PAT) classic com permissão `workflow` (leia-se também `contents: write`) em: **GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)**
2. Acesse: **GitHub → Settings → Secrets and variables → Actions → New repository secret**
3. Nome: `GH_PAT` (ou qualquer nome que preferir)
4. Em `.github/workflows/release-please.yml`, adicione:
   ```yaml
   - uses: googleapis/release-please-action@45996ed1f6d02564a971a2fa1b5860e934307cf7 # v5
     with:
       token: ${{ secrets.GH_PAT }}
       config-file: release-please-config.json
       manifest-file: .release-please-manifest.json
   ```
5. Com o PAT, a tag criada pelo release-please aciona o `deploy.yml` normalmente.

**Alternativa sem PAT:** Disparar o deploy manualmente via **Actions → Deploy Pipeline → Run workflow** após cada release (comportamento atual).
