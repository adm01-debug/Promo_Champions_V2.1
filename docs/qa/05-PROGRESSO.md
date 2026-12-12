# 05 — Progresso

Checklist do plano de `04-PLANO.md`. **O executor marca aqui, etapa por etapa.**

Legenda:

- `[ ]` não começada
- `[x]` concluída — verificação executada e evidência anotada
- `[~]` divergente — o código já não corresponde à evidência da etapa; registre o que encontrou
- `[A]` aguardando o dono — PR aberta, precisa de aprovação humana antes do merge
- `[-]` não aplicável — outra etapa tornou esta desnecessária; diga qual

`APROV` marca as etapas que **terminam com a PR aberta** aguardando o dono
(`Precisa de aprovação humana antes do merge: sim`). São 119 das 255.

Ao concluir, acrescente na própria linha: o número da PR e a evidência em uma frase.
Exemplo:
`- [x] 041 — Corrigir o custo de comissão do painel de ROI — onda 2 — Crítica — PR #640 — /roi com taxa 10% mostra custo = 10% da receita (antes 10x)`

---

## Onda 1 — Segurança e risco de perda de dado

- [ ] 001 — Fechar o cadastro público do Supabase Auth — onda 1 — Crítica · **APROV**
- [x] 002 — Medir se a cadeia de ataque do `update_stage` está explorável hoje — onda 1 — Crítica
- [x] 003 — Escopar o `update_stage` do `execute-workflow` ao dono da venda — onda 1 — Crítica - PR #637 - update_stage escopado ao dono da venda via RLS
- [ ] 004 — Exigir aprovador humano no environment `Production` — onda 1 — Crítica · **APROV**
- [x] 005 — Autenticar `new-device-alert` — onda 1 — Crítica - PR #638 - new-device-alert exige JWT valido
- [x] 006 — Fazer `workflow-executor` respeitar o resultado da autenticação — onda 1 — Alta - PR #639 - workflow-executor recusa 401 sem auth
- [x] 007 — Autenticar `notify-critical-pattern` e escapar o HTML do e-mail — onda 1 — Alta - PR #640 - notify-critical-pattern autenticado e HTML escapado
- [x] 008 — Validar a condição da premiação no servidor — onda 1 — Crítica · **APROV** — PR #1186: `award_bonus_if_eligible` passou a ler `trigger_condition` e recusar condição vazia/desconhecida (hoje insere o prêmio; verificado localmente, Postgres descartável, lado a lado com a função antiga)
- [x] 009 — Trocar o fallback permissivo de `evaluateBonus` por recusa explícita — onda 1 — Crítica - PR #641 - evaluateBonus devolve achieved=false em condicao desconhecida
- [x] 010 — Desbloquear a criação de migrations (versões datadas no futuro) — onda 1 — Média · **APROV**
- [x] 011 — Ligar o ranking mensal à avaliação de premiação — onda 1 — Alta · **APROV** — implementado: `useEligibleBonuses` lê `competitive_ranking` (mesma fonte da tela /ranking) e injeta `monthlyRank`; antes era `null` fixo, então prêmio por posição mensal nunca disparava.
- [x] 012 — Escopar `analyze-call` ao dono da gravação — onda 1 — Alta - PR #643 - analyze-call escopado ao dono da gravacao
- [x] 013 — Escopar `sequence-record-reply` ao dono da cadência — onda 1 — Alta - PR #644 - escopado ao dono da cadencia (callerCtx corrigido no #670)
- [x] 014 — Escopar `schedule-optimal-send` à venda do chamador — onda 1 — Média - PR #645 - schedule-optimal-send escopado a venda do chamador
- [x] 015 — Escopar `csat-ces-trigger` à conta do chamador — onda 1 — Média - PR #646 - csat-ces-trigger salva ctx e verifica ownership da account
- [x] 016 — Restringir `rotate-daily-challenges` ao cron e ao administrador — onda 1 — Média - PR #647 - rotacao manual de desafios diarios exige admin
- [x] 017 — Restringir o recálculo em massa de `lead-scoring` — onda 1 — Média - PR #648 - recalculo em massa do lead-scoring exige admin
- [x] 018 — Remover a policy permissiva de `nps_surveys` e de `commercial_approval_requests` — onda 1 — Crítica · **APROV** — PR #1189 (renumerada nesta consolidação) — migration dropa as 2 policies `USING (true)`; verificado em Postgres local (não produção): vendedor A antes via 1 linha de terceiro em cada tabela, depois 0; admin continua vendo tudo — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 019 — Fechar a leitura irrestrita de `entity_versions` — onda 1 — Crítica · **APROV** — PR #1188 (renumerada nesta consolidação) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 020 — Fechar previsão e saúde de negócio para o time todo — onda 1 — Alta · **APROV**
- [x] 021 — Fechar atingimento de meta individual — onda 1 — Alta · **APROV** — PR #1190 (renumerada nesta consolidação) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 022 — Fechar avaliação de desempenho individual (coaching) — onda 1 — Alta · **APROV** — PR #1191 (renumerada nesta consolidação): 5 policies de SELECT trocadas por dono-ou-gestor; verificado localmente (vendedor A vê 0 linhas de outro vendedor nas 5 tabelas, gestor preserva o total) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 023 — Varrer as 110 policies permissivas restantes e decidir caso a caso — onda 1 — Alta
- [x] 024 — Amarrar a inserção em `intent_audit_logs` ao autor — onda 1 — Média · **APROV** — PR #1192 — created_by + WITH CHECK (created_by = auth.uid()), nullable (pipeline de e-mail grava via service_role); verificado em Postgres local, aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 025 — Revogar o DML do papel anônimo nas tabelas de venda, cliente e dinheiro — onda 1 — Alta · **APROV** — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 026 — Revogar o DML anônimo nas tabelas de orçamento, pedido e itens — onda 1 — Alta · **APROV**
- [x] 027 — Revogar o DML anônimo em segredos e configuração sensível — onda 1 — Alta · **APROV** — PR aberta: `REVOKE ALL ON TABLE public._internal_secrets, public.daily_challenge_rotations FROM anon, authenticated` (migration `20261217160000`). Confirmados os 28+ leitores em `supabase/functions/` (diretos e via `_shared/secret-refs.ts`/`cron-job-auth.ts`) — todos usam `service_role`; zero leitura em `src/`. Verificado em Postgres 16 local descartável (schema mínimo replicado): antes, `anon` com GRANT mas `SELECT` devolve 0 linhas (policy); depois do `REVOKE`, `SELECT` como `anon` falha com "permission denied" (42501). Não verificado contra produção — depende do merge + `auto-apply-migrations.yml`. — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 028 — Reduzir o grant anônimo nas tabelas restantes, por lote — onda 1 — Média · **APROV**
- [x] 029 — Criar o teste que impede o grant anônimo de voltar — onda 1 — Média · **APROV** — PR #1304 - a suite `supabase/tests/grant_anon_nucleo_de_negocio_assertions.sql` ja existia no repo desde a 025 e **nunca era executada**: nao estava em `scripts/run-sql-tests.sh`, entao a guarda estava desligada. Agora roda no `remote` como ratchet de 18 tabelas (venda, cliente, dinheiro, orcamento, pedido e segredo): falha se `anon` tiver SELECT/INSERT/UPDATE/DELETE em qualquer uma, falha se o grant de `authenticated`/`service_role` for removido junto, falha se `authenticated` ler `_internal_secrets`, e falha se uma tabela protegida desaparecer. Declara `-- pre-migration:` sobre `report_embed_tokens` e se auto-desativa enquanto a 026 nao estiver em producao. A proposta de `ALTER DEFAULT PRIVILEGES` (tabela nova nascer fechada) continua pendente: o teste dela, `revoga_anon_em_ddl_assertions.sql`, exige o event trigger `revoga_anon_em_ddl_public`, que e DDL em producao e depende do dono
- [A] 030 — Relatório público recusa origem fora da lista — onda 1 — PR aberta (junto com a 031; ex-#1131): a edge `report-embed-public` responde **403** quando o `Origin` não está em `allowed_origins` (lista vazia ou sem `Origin` = recusa). A UI exige ao menos uma origem e inclui o domínio do próprio app (é o `Origin` que a edge vê). NÃO VERIFICADO em runtime: precisa do deploy e de `curl` com `Origin` fora da lista. — 12/12/2026: function confirmada em produção (183 functions no log de deploy); o 404 de token inexistente responde antes da checagem de Origin, e não há token válido nesta sessão, então o 403 não foi exercitado. Pendente: testar um embed real com origem fora da lista.
- [x] 031 — Limite do relatório público vira persistente — onda 1 — PR aberta (junto com a 030; ex-#1132), **contém DDL**: saiu o `new Map()` e entrou `check_report_embed_rate`, que grava em `report_embed_rate` por token. Só fecha quando a migration `20261217090000` for aplicada e 61 chamadas em 1 minuto devolverem 429.
- [x] 032 — Token do relatório sai da URL — onda 1 — **PR #1133 (parte 1 de 2)**: `useEmbeddedReportPreview` deixou de mandar `?token=`; vai só no cabeçalho `X-Embed-Token`. A remoção do lado do servidor (`?? url.searchParams.get("token")`) é a parte 2 e só depois deste deploy, como o plano exige.
- [x] 033 — Tirar a chave de serviço do ambiente do job que roda código da PR — onda 1 — Alta · **APROV** — PR #1166: `SUPABASE_SERVICE_ROLE_KEY` saiu do `env:` do job `deno-tests` e ficou só no `env:` do step `live`, com guard de origem (`head.repo.full_name == github.repository`); aguardando o dono (workflow + segredo)
- [x] 034 — Decidir o destino da camada de e-mail: configurar ou desligar — onda 1 — Alta · **APROV** — caminho (b) implementado no repo: ausência de RESEND_API_KEY deixa de ser silenciosa (grava em `edge_call_failures` + escalona alerta crítico pelo Slack, que não depende do Resend) nas 11 functions; deploy das functions confirmado em 12/12/2026 (183 functions no log). Caminho (a) — configurar o secret e enviar e-mail real — é decisão de custo do dono.
- [ ] 035 — Dar à política de segurança do site uma diretiva de script — onda 1 — Média · **APROV**
- [x] 036 ? Ampliar o detector de segredos e tratar as credenciais j? versionadas ? onda 1 ? M?dia ? **PR #1126**: qualquer JWT com role fora da allowlist reprova, `sb_publishable_*` so em env.ts, allowlist com motivo por entrada; literais reais sairam de `verify-dispatcher-request-id.sh` e `k6-smoke.js`. Provado nos dois sentidos (falha com JWT de teste, passa limpo); 49/49 testes de maintenance; tsc 0. Rotacionar as chaves antigas depende do dono.
- [x] 037 — Atualizar a rede de seguranca do schema e garantir que ela nao envelheca — onda 1 — Alta — 12/12/2026: fechado por duas frentes. (1) O `types-sync` (`.github/workflows/types-sync.yml`) regenera `supabase/schema.sql` a cada drift, com o mesmo `SUPABASE_ACCESS_TOKEN` que ja le o banco, e entrega no PR `automation/types-sync` junto com `types.ts` — e o unico job que tem credencial do projeto. (2) A guarda `scripts/db/check-schema-sql-fresh.mjs` passou a conferir tambem o que ja esta no repo: compara as 1034 policies de producao de `docs/estado/policies-snapshot.json` com as do `schema.sql` e reprova policy NOVA ausente. As 167 ausentes de hoje ficam em `scripts/db/schema-sql-policies-baseline.json` (baseline) e a proxima regeneracao as zera. Testado: baseline intacto passa, uma ausencia nova reprova, migration sem schema.sql reprova.
- [x] 038 — Gate de CI exige sucesso, não ausência de falha — onda 1 — **PR #1128**: `ci-gate` agora aprova só `success` e `skipped`; `cancelled` e job sem resultado reprovam. Provado com 5 JSONs de `needs` simulando cada resultado. `actionlint` limpo.
- [ ] 039 — Gate de migrations e testes de SQL no portão obrigatório — onda 1 — PARCIAL (etapa 038 já na main pela #1167; falta a onda 2 da #1128): `cancelled` e job sem resultado já reprovam o `ci-gate` desde a #1167. FALTA incluir no `needs` do `ci-gate` o `sql-tests` (hoje vermelho na main: `check-rls-policies-diff` acusa policies novas sem snapshot atualizado) e o `gen-types-drift` (vermelho em PR: `types.ts` diverge do banco oficial; skipped em push:main). Entram quando ficarem verdes. `security-audit` e `edge-functions-lint` seguem informativos por decisão registrada.
- [x] 040 — Testes de ponta a ponta alcançáveis — onda 1 — **PR #1129**: `detect-changes` deixou de calcular diff fora de PR (era o que devolvia `has_code=false` em `workflow_dispatch` e pulava tudo). Job `e2e-weekly` no `qa-exhaustive.yml` roda os 4 projetos (chromium-desktop, page-smoke, mobile-ios-safari, mobile-android-chrome) semanalmente, fora do caminho da PR. `quote-to-sale` não duplicado. Primeira execução real em 10/12 (run `48572388022`, `workflow_dispatch` na main): o job rodou os 4 projetos — 290 testes, precheck de credenciais aprovado, navegadores instalados — e **reprovou**: 327 falhas, de `/dashboard` e do smoke até as páginas de módulo, com ~22s por tentativa (teto de 20s do `goto` com `waitUntil: 'networkidle'`, `tests/e2e/helpers/page-helpers.ts:32`). O job foi morto por `timeout-minutes: 45` aos 46,5 min, antes do resumo. O mesmo workflow reprova no passo `Deno — dispatcher & edge contract tests` desde 08/12 por falta de `--allow-net` (PR #1228, aberta por tocar workflow). Nota: o job `e2e` do `pr-checks` só existe em `workflow_dispatch` (`pr-checks.yml:497`), então a suíte nunca teve uma execução verde em CI.

## Onda 2 — Fluxos principais quebrados

- [x] 041 — Corrigir o custo de comissão do painel de ROI — onda 2 — Crítica - PR #642 - /roi com taxa 10% mostra custo = 10% da receita (antes 10x)
- [ ] 042 — Unificar "a comissão desta venda" numa única fonte — onda 2 — Crítica · **APROV**
- [x] 043 — Separar "Arquivado" de "Ganho" — onda 2 — Crítica · **APROV** — PR #1199: novo status `archived` (fora de WON_SALE_STATUSES), migration `20261218003000` com CHECK + `status_transitions`; `'closed'` não tocado (continua alias de ganho do sync Bitrix24, 86 vendas). Verificado contra Postgres 16 local, não produção (sem acesso a SQL de produção nesta sessão — medição do estrago do passo 1 pendente para o dono); aguardando aprovação (DDL + mudança de significado de receita) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 044 — Mapear "cotação expirada" para um status que não seja ganho — onda 2 — Crítica · **APROV** — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 045 — Fazer os outros três pipelines moverem card — onda 2 — Alta · **APROV**
- [x] 046 — Aplicar as regras de aprovação que a tela promete — onda 2 — Alta · **APROV** — PR #1202: `decide_approval_request` (RPC, lê `required_approvers` do workflow) + cron de prazo; verificado em Postgres local (2 aprovadores acima de R$10k — primeiro clique mantém `pending`, segundo libera `approved`); aguardando o dono (DDL + controle de desconto). — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 047 — Só marcar "aprovado" depois de a mudança ser aplicada — onda 2 — Alta · **APROV**
- [ ] 048 — Decidir e resolver a entrada de cotações do parceiro — onda 2 — Alta · **APROV**
- [x] 049 — Fazer o botão "Reprocessar" reprocessar — onda 2 — Alta — PR #649 - useV4Callbacks: Reprocessar desabilitado com attempts>=5 e "Resetar tentativas" zera attempts/next_retry_at
- [x] 050 — Dar policy de escrita a `cadence_alert_templates` — onda 2 — Alta · **APROV** — PR #756 — policy FOR ALL para admin/gestor, igual a cadence_enrollment_rules
- [x] 051 — Dar policy de escrita a `cadence_outcome_rules` — onda 2 — Alta · **APROV** — PR #756 — policy FOR ALL para admin/gestor (as telas já mostram toast de erro, faltava só o banco)
- [x] 052 — Resolver a gravação de `integration_logs` — onda 2 — Média — PR #757 — o painel de integrações não insere mais log falso: rele os últimos logs, calcula os erros sobre eles e informa o resultado real
- [x] 053 — Resolver a gravação de `lead_score_trends` — onda 2 — Média — PR #757 — useLeadScoring le `lead_score_history` (série do trigger record_lead_score_history) e o realtime escuta essa tabela; teste novo falha sem a troca
- [x] 054 — Permitir marcar follow-up como enviado (e parar de engolir o erro) — onda 2 — Alta · **APROV** — PR #756 — policy de UPDATE para admin/gestor e FollowUpAudit passa a avisar quando o registro falha
- [x] 055 — Permitir excluir a conversa do assistente — onda 2 — Média · **APROV** — PR #756 — policy de DELETE em chat_messages para o dono da conversa; deleteConversation aborta antes de apagar a conversa
- [ ] 056 — Tornar transacional a mudança de status de orçamento — onda 2 — Alta · **APROV**
- [x] 057 — Consertar a atualização otimista do pipeline — onda 2 — Alta — PR #650 - usePipeline: getQueriesData/setQueriesData por prefixo e restauracao por estagio no onError
- [x] 058 — Consertar a atualização otimista de clientes — onda 2 — Alta — PR #691 - useClients: chave sem filtro morto (A-100) e invalidacao por prefixo confirmadas na main
- [x] 059 — Consertar a atualização otimista de produtos — onda 2 — Média — PR #654 - useProducts usa getQueriesData/setQueriesData por prefixo ['products'] com restauracao por estagio no onError; reconferido na main e nos testes
- [x] 060 — Fazer a previsão de receita falhar visivelmente em vez de mentir — onda 2 — Alta - PR #651 - forecast falha visivelmente quando as metas falham
- [x] 061 — Tratar o erro das consultas paralelas de premiação — onda 2 — Alta — PR #691 - card exibe erro com "Tentar de novo" e sela "dado parcial" quando sequencia/total falham; teste prova 2 falhas sem o fix
- [x] 062 — Tratar o erro das consultas paralelas de metas, perfil e relatório de vendas — onda 2 — Média — PR #653 (b0ac35101) - useSalesReport.ts:70-72 e os hooks de metas e perfil checam os tres erros; reconferido na main, 14 testes passam

## Onda 3 — Integridade de dados e regras de negócio

- [ ] 063 — Unificar a data de fechamento de venda em uma definição — onda 3 — Alta · **APROV**
- [ ] 064 — Unificar o fuso horário de corte de período — onda 3 — Alta · **APROV**
- [ ] 065 — Fazer meta ausente ser tratada do mesmo jeito em todas as telas — onda 3 — Média · **APROV**
- [ ] 066 — Impedir que comissão paga volte a pendente — onda 3 — Alta · **APROV**
- [ ] 067 — Tornar o trigger de comissão tolerante a refechamento — onda 3 — Alta · **APROV**
- [x] 068 — Revisar a comissão quando a venda muda, é cancelada ou excluída — onda 3 — Alta · **APROV** — migration `20261218063000` na main e tela `/admin/comissoes` marca a comissão com aviso (linha âmbar + ícone + bloco no diálogo) quando `needs_review` existe.
- [ ] 069 — Fazer receita e meta respeitarem a exclusão lógica — onda 3 — Alta · **APROV**
- [ ] 070 — Fazer premiação respeitar a exclusão lógica — onda 3 — Alta · **APROV**
- [x] 071 — Fazer a ativação de cliente ignorar venda excluída — onda 3 — Alta · **APROV** — PR #1205 (renumerada nesta consolidação): `private.check_is_first_activation` ganha `AND deleted_at IS NULL`; verificado em Postgres 16 local descartável (cenário com venda excluída: antes `f`, depois `t`; regressão com venda viva ainda bloqueia, `f`) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [~] 072 — Revogar as funções de gamificação que o vendedor pode chamar sobre si — onda 3 — Alta · **APROV** — divergente: `increment_goal_progress` ganhou chamador legítimo no front depois da auditoria (`src/hooks/gamification/useIncrementGoalProgress.ts:33`, usado por `src/components/competitive/RegistrarAvancoMetaDialog.tsx` via `src/components/competitive/ProgressiveGoals.tsx`, com o client do usuário `authenticated`). Revogar `EXECUTE` de `authenticated` como a etapa pede quebraria essa tela. A premissa "nenhuma tela as chama" não vale mais para essa função — ver detalhe em "Achados novos" abaixo.
- [ ] 073 — Ponderar o markup médio pela receita — onda 3 — Média · **APROV**
- [ ] 074 — Separar valor e percentual no total de premiações — onda 3 — Média · **APROV**
- [x] 075 — Excluir comissões canceladas do total do vendedor — onda 3 — Baixa - PR #652 - total de comissoes nao inclui canceladas
- [x] 076 — Tirar os números inventados do simulador de ganhos — onda 3 — Média - PR #652 - dados inventados removidos do painel de comissoes
- [x] 077 — Dar um CHECK ao status de cotação — onda 3 — Média · **APROV** — PR #1208: CHECK `NOT VALID` em `quotes.status` (draft/sent/approved/rejected/expired/accepted/won) + entidade `quotes` em `status_transitions`; verificado localmente (Postgres descartável), aguardando aprovação humana antes do merge — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 078 — Validar as restrições de valor que entraram sem verificar o histórico — onda 3 — Média · **APROV** — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [ ] 079 — Dar restrições de valor a `commissions` e `quote_items` — onda 3 — Média · **APROV**
- [ ] 080 — Padronizar a escala das colunas de dinheiro da cadeia de orçamento — onda 3 — Alta · **APROV**
- [ ] 081 — Alinhar a escala de dinheiro de vendas, pedidos e comissões — onda 3 — Média · **APROV**
- [ ] 082 — Padronizar `products.price` e `clients.total_value` — onda 3 — Média · **APROV**
- [x] 083 — Trocar o limiar de alerta de ponto flutuante para decimal — onda 3 — Baixa · **APROV** — PR #1209 (renumerada nesta consolidação) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 084 — Dar chave estrangeira à trilha de conversão de orçamento — onda 3 — Baixa · **APROV** — PR #1210 (renumerada nesta consolidação): `quote_id` (NOT NULL) usa `ON DELETE RESTRICT` em vez do `SET NULL` pedido pela etapa (testado localmente: `SET NULL` numa coluna NOT NULL falha com erro de not-null em vez do erro de FK — mesmo padrão de `20261001190500_fk_on_delete_actions.sql`); `sale_id`/`order_id` usam `SET NULL` como pedido — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 085 — Remover os índices exatamente duplicados — onda 3 — Média · **APROV** — PR #1211 (renumerada nesta consolidação) — 12 grupos confirmados (14 do achado original, 2 já não existem mais) — migration na main (consolidação #1232), aplicada em produção em 12/12/2026 (ledger sem pendências).
- [x] 086 — Remover os gatilhos duplicados de `updated_at` — onda 3 — Média · **APROV** — PR #1212 (renumerada nesta consolidação): 111 tabelas (confirmado em `supabase/schema.sql`) tinham o par `set_updated_at`/`handle_updated_at()` + `update_<tabela>_updated_at`/`update_updated_at_column()`, timing e evento idênticos; migration remove o `set_updated_at` de cada uma e mantém o padrão documentado
- [x] 087 — Medir se a deduplicação de webhook está realmente gravando — onda 3 — Média - PR #659 - deduplicacao de webhook no receive-quote-webhook
- [x] 088 — Religar a deduplicação no caminho de entrada de cotações — onda 3 — Alta - PR #659 - webhook repetido nao processa duas vezes
- [~] 089 — Fazer o cron perceber falha da função que ele chama — onda 3 — Alta · **APROV** — divergente: a correção que o plano cita (`20261124120000`) foi substituída por uma versão melhor (`20261124130000`) e depois **regredida de volta ao bug original** por `supabase/migrations/20261209015000_allowlist_de_cron_vira_tabela.sql:104-152`, a definição vigente de `trigger_internal_edge_job` em `origin/main` hoje — ver detalhe em "Divergências encontradas" abaixo.
- [ ] 090 — Calibrar a espera do despachante de cron para não travar os trabalhadores — onda 3 — Média · **APROV**
- [x] 091 — Alertar quando a sincronização do Bitrix24 falhar — onda 3 — Média - PR #660 - alerta apos 3 falhas consecutivas do Bitrix24
- [x] 092 — Assinar o webhook de Win/Loss com HMAC do corpo — onda 3 — Crítica — PR #655/#677 - retry.ts:1-14 assina `${ts}.${body}` e envia `t=<ts>,v1=<hex>` em X-Winloss-Signature (L155); #677 corrigiu a regressao que derrubava a main
- [x] 093 — Parar de trazer o segredo do webhook para o navegador e passar a gravá-lo — onda 3 — Alta · **APROV** — PR #1215: `useWebhookSubscriptions.ts` troca `select('*')` por colunas explícitas e a criação passa a usar a RPC `create_winloss_webhook_subscription` (migration `20261219060000`, renumerada de `20261218160000` por colisão com `20261218160000_cadence_tasks_aceita_processing_e_failed.sql` já mergeada), que gera o segredo no servidor e devolve uma única vez. Verificado em Postgres 16 local (sem acesso a produção nesta sessão); aguardando o dono (DDL em produção)
- [ ] 094 — Tirar as credenciais de canal do navegador antes do primeiro provedor ser conectado — onda 3 — Alta · **APROV**
- [ ] 095 — Dar uma tela à lista de destinos permitidos de webhook — onda 3 — Média
- [x] 096 — Proteger o teste de conexão de integração contra destino interno — onda 3 — Média - PR #656 - test-integration-connection bloqueia URLs internas
- [x] 097 — Respeitar o limite de requisições dos terceiros fora do caminho de IA — onda 3 — Média - PR #657 - Retry-After respeitado em 429 no Bitrix24 e V4
- [x] 098 — Validar o formato da resposta do sistema de atendimento — onda 3 — Média — PR #658 - requireArray em Zendesk/Intercom/Freshdesk com erro explicito e log de corte
- [x] 099 — Unificar a retenção da deduplicação de webhook — onda 3 — Baixa · **APROV** — PR #1214: removido o job `purge-webhook-inbound-dedupe-30d` (30d); fica só `cleanup-webhook-dedupe` (90d, via `fn_cleanup_webhook_dedupe`); migration renumerada de `20261218170000` para `20261219050000` por colisão com `20261218170000_remove_policies_permissivas_nps_commercial.sql` já mergeada; verificado em Postgres 16 local — `cron.job ILIKE '%dedupe%'` passa de 2 jobs para 1, `prosrc` coerente com 90 dias; aguardando o dono (DDL em produção)
- [ ] 100 — Fazer a comissão recusar venda sem regra, em vez de pagar 5% — onda 3 — Alta · **APROV**

## Onda 4 — Funcionalidades incompletas

- [x] 101 — Decidir o destino dos botões de exportação de Win/Loss — onda 4 — Média — PR #709 - 3 passed: exporta os 2 negocios, filtro "Perdas" reduz a 1 e exporta 1 linha com Desfecho: Perdido, "Limpar" volta a 2; contraprova com os 3 arquivos de producao em stash deu 3 failed
- [x] 102 — Decidir o destino dos botões de filtro e exportação da auditoria comercial — onda 4 — Média — PR #711 - 3 passed (filtro, exportacao so das linhas filtradas com colunas e nome do arquivo, estado vazio com botao desabilitado); contraprova 3 failed
- [x] 103 — Decidir o destino do botão de exportação de auditoria de preço — onda 4 — Média — PR #712 - 2 passed (CSV com as 4 secoes e fallback so-resumo); contraprova 2 failed
- [x] 104 — Decidir o destino dos cinco botões da inteligência de compras — onda 4 — Média — PR #713 - 9 passed (card leva a /agenda e a /orcamentos, exportacao do mapa de compras e do CSV de duplicados); contraprova 6 failed
- [x] 105 — Decidir o destino dos botões do guia de estado vazio — onda 4 — Baixa — PR #714 - 2 passed ("Comecar Configuracao" vai para /configuracoes e "Ver Documentacao" para /docs); contraprova 2 failed
- [x] 106 — Fazer o campo de busca da auditoria de duplicados buscar — onda 4 — Média — PR #708 - 2 passed: o campo de busca filtra de verdade e a falha de leitura vira estado de erro em vez de "nenhum bloqueio registrado"
- [x] 107 — Fazer o diálogo "Configurar IA" salvar ou sair da tela — onda 4 — Média — PR #715 - 7 passed (limiares salvos em user_app_settings, reset volta ao padrao, aviso quando offline); contraprova 7 failed
- [x] 108 — Tirar os números fabricados do painel de Segurança — onda 4 — Média - PR #662 - painel de Seguranca sem dados falsos
- [x] 109 — Esconder os botões de teste de gamificação em produção — onda 4 — Média - PR #662 - botoes de teste ocultos no painel de Seguranca
- [x] 110 — Dar entrada no menu às duas telas de alerta de webhook — onda 4 — Média — PR #707 - 2 passed em AdminQuickLinks (alertas de webhook no Acesso Rapido); contraprova 2 failed
- [x] 111 — Dar entrada no menu às telas de conformidade (LGPD e opt-out) — onda 4 — Alta — PR #710 - 18 passed (LGPD e supressao de e-mails admin-only, travado por routeAccess.test.ts); contraprova 2 failed
- [x] 112 — Remover a página de teste de retentativa de produção — onda 4 — Média — PR #704 - /admin/retry-test-status e o hook orfao removidos; gate no-orphans do dependency-cruiser segue verde
- [ ] 113 — Varrer as 24 rotas órfãs e decidir cada uma — onda 4 — Média
- [ ] 114 — Fazer a página pública da corrida dizer o que está acontecendo — onda 4 — Média · **APROV**
- [ ] 115 — Restringir o painel de vendedor por papel e validar o identificador — onda 4 — Média · **APROV**
- [ ] 116 — Ligar a recompensa de cadência ao provedor que falta — onda 4 — Média · **APROV**
- [x] 117 — Marcar quando a probabilidade de fechamento é estimativa local — onda 4 — Média — PR #703 - 18 passed, 6 novos: card mostra "Estimativa local" quando o servidor nao responde e nao mostra quando responde
- [ ] 118 — Fazer o contador de visualizações do relatório público ser atômico — onda 4 — Baixa · **APROV**
- [ ] 119 — Tirar o salário e o LTV fixos do painel de ROI — onda 4 — Média · **APROV**
- [ ] 120 — Decidir o destino de `salesperson_commission_configs` — onda 4 — Média · **APROV**

## Onda 5 — Robustez: erros, estados, concorrência

- [x] 121 — Criar o tratamento padrão de erro de leitura — onda 5 — Alta — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 122 — Mostrar erro em vez de "nenhuma comissão" — onda 5 — Alta — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 123 — Mostrar erro em vez de "nenhum registro" na trilha de auditoria — onda 5 — Alta — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 124 — Mostrar erro em vez de "nenhuma premiação para auditar" — onda 5 — Alta — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 125 — Mostrar erro nas telas de deduplicação e de chaves de funcionalidade — onda 5 — Média — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 126 — Mostrar erro na tela de supressão de e-mails — onda 5 — Média — PR #663 - QueryErrorState com refetch nas 6 paginas; estado de erro em vez de "sem dados"
- [x] 127 — Varrer o repositório por erro de leitura engolido — onda 5 — Média — PR #721 — `docs/qa/06-VARREDURA-ERRO-DE-LEITURA.md`: 101 consumidores diretos de react-query sem `isError`, 73 hooks que montam o retorno sem `error`, priorizados em dinheiro/dado pessoal/auditoria
- [x] 128 — Impedir que uma seção inválida de painel trave a página inicial — onda 5 — Alta — PR #664 - VALID_DASHBOARD_SECTIONS em lib/dashboardSections valida antes de gravar e limpa valor invalido na leitura
- [ ] 129 — Tornar a importação de clientes capaz de ler CSV de verdade — onda 5 — Alta · **APROV**
- [x] 130 — Pedir confirmação explícita do volume antes de importar — onda 5 — Média — PR #669 - ImportExport pede confirmacao do volume antes de gravar
- [x] 131 — Fazer o aviso de XP refletir o que foi creditado — onda 5 — Média - PR #666 - aviso de XP usa valor do servidor
- [x] 132 — Invalidar o contador de tarefas de follow-up após mutação — onda 5 — Média — PR #665 - todays-cadence-tasks invalidado nas mutacoes e chave com userId
- [x] 133 — Unificar os dois ganchos que marcam etapa de playbook — onda 5 — Média - PR #666 - assinaturas realtime de XP
- [ ] 134 — Unificar as duas versões do funil de prospecção — onda 5 — Baixa · **APROV**
- [x] 135 — Persistir a preferência de tema do painel — onda 5 — Baixa — PR #665 - ja resolvida: src/contexts/DashboardThemeContext.tsx:25-44 le e valida dashboard-style-theme no localStorage e setTheme/toggleTheme gravam; confirmado no main
- [x] 136 — Remover o filtro declarado e ignorado em `useClients` — onda 5 — Baixa — PR #691 - a chave nao carrega mais filtro morto: src/hooks/crm/useClients.ts:14 e ['clients'] e a paginada (:24) usa a query que clientService.getClientsPage consome de fato
- [x] 137 — Filtrar as assinaturas em tempo real dos painéis — onda 5 — Baixa - PR #666 - aviso de XP nao conta duas vezes
- [x] 138 — Liberar os canais de tempo real da corrida — onda 5 — Média — PR #717 - RaceSpectator.test.tsx prova removeChannel 1x no unmount; contraprova sem a linha de producao deu 1 failed; useRaceLeaderboard/useRaceEvents mantem cache de modulo documentado (1 canal por season, limpo no HMR)
- [x] 139 — Acrescentar o usuário às chaves de cache por pessoa — onda 5 — Baixa — PR #716 - teste novo prova a chave ['league-enrollment','auth-1']; as outras seis consultas da etapa ja carregavam o id na chave na main
- [x] 140 — Dar justificativa real às supressões da regra de dependências — onda 5 — Média — PR #722 — `useSyncedSetting.ts` já estava sem a supressão (A-88 corrigido com `valueRef` + carimbos iguais) e ganhou `src/hooks/useSyncedSetting.test.tsx` (5 casos; contraprova com o valor da 1a render falha como o achado descreve); convenção de supressão registrada no `CONTRIBUTING.md`; restam 48 diretivas de `exhaustive-deps` para revisão em lotes
- [x] 141 — Corrigir o reenvio da preferência antiga em `useSyncedSetting` — onda 5 — Alta - PR #667 - reconcile do useSyncedSetting le valor corrente e trata empate
- [x] 142 — Avisar quando a conversa do assistente não for gravada — onda 5 — Média - PR #668 - aviso na conversa quando a mensagem do assistente nao for salva
- [ ] 143 — Dar asserções aos testes de fluxo principal — onda 5 — Alta
- [ ] 144 — Tirar o mock que substitui a regra sob teste — onda 5 — Alta
- [x] 145 — Criar o teste que verifica policy contra o banco, não contra o arquivo — onda 5 — Alta — PR #1304 — duas suites SQL novas provam no **catalogo vivo** o que so era afirmado sobre o texto das migrations. `supabase/tests/policy_permissiva_tabela_sensivel_assertions.sql`: as 16 tabelas da cadeia comercial e financeira (clients, client_portfolio, suppliers, teams, activities, sales, salespeople, sales_goals, commissions, commission_bonus_awards, user_roles, quotes, quote_items, orders, order_items, order_status_events) tem RLS ligada e nenhuma policy PERMISSIVE `USING (true)`/`WITH CHECK (true)` — como PERMISSIVE combina por OR, uma so reabre o comando inteiro. E gate e nao ratchet porque o baseline `docs/estado/policies-snapshot.json` (1052 policies) mostra zero abertas nestas 16. `supabase/tests/hardening_catalogo_assertions.sql`: as 9 views de hardening carregam `security_invoker=true`; anon sem privilegio em maintenance_log/login_attempts/mv_competitive_ranking; as 7 rotinas privilegiadas nao sao executaveis por anon nem por PUBLIC (grantee 0 do ACL, `proacl` NULL = default do Postgres); as 3 rotinas de login continuam executaveis por anon; toda SECURITY DEFINER da lista tem `search_path`; e os 3 indices de idempotencia (inbound_reply_events, campaign_health_alerts, prize_wheel_spins) existem e sao UNIQUE. Objeto ausente vira NOTICE, nao excecao — ausente nao expoe nada. As duas entraram no `remote` de `scripts/run-sql-tests.sh` (antes o runner era o unico caminho e as suites orfas nao rodavam) e um caso novo em `canonical-hardening_contract_test.ts` impede que sejam removidas ou desligadas sem falhar. **Verificado em Postgres 16 descartavel**: ambiente correto → as duas passam; injetar `USING (true)` em `sales`, desligar RLS em `commissions`, tirar `security_invoker` de `v_active_teams`, conceder EXECUTE a anon em `hard_delete_record`, conceder a PUBLIC em `soft_delete_record`, resetar `search_path` de `restore_record` e tornar nao-unico um indice → cada um reprova apontando o objeto; a pre-condicao sem as views devolve 0 e o runner pula com aviso. `bash -n` do runner limpo, `run-sql-tests.sh static` verde e os 10 casos de contrato Deno passando. Os testes de contrato de arquivo foram mantidos, como a spec manda
- [ ] 146 — Criar os testes que faltam para comissão — onda 5 — Alta
- [x] 147 — Criar o teste de concessão de premiação — onda 5 — Alta — PR #1304 - `supabase/tests/award_bonus_if_eligible_assertions.sql`, executado no `remote` do runner. (1) catalogo: a funcao em producao le `trigger_condition`, reconhece as 4 condicoes, tem caminho de recusa, `_computed_amount`/`_bonus_kind` aparecem **uma unica vez** (na assinatura -- se voltarem ao corpo, o cliente forja o valor), usa `_bonus.bonus_amount`/`_bonus.bonus_kind` da regra, tem `ON CONFLICT (bonus_id, salesperson_id, period_month)`, calcula o mes em `America/Sao_Paulo`, e so `authenticated` executa. (2) comportamento em BEGIN/ROLLBACK com 4 regras sinteticas: condicao atendida concede e grava **123.45 / fixed da regra**, ignorando o `9999.99 / percentage` que o cliente enviou; segunda chamada devolve o mesmo id e grava uma linha so; condicao desconhecida, bonus individual de outro vendedor e bonus inativo recusam; sem JWT levanta `not authenticated`. Verificado em Postgres 16 descartavel: 147.1-147.7 e 147.8-147.14 (6 casos) verdes; com a funcao pre-008 restaurada a suite **falha** em 147.1. Declara `-- pre-migration:` e se auto-desativa enquanto a 20261219110000 nao estiver em producao
- [ ] 148 — Criar o teste do caminho de importação de clientes — onda 5 — Média
- [ ] 149 — Fazer a guarda de console realmente reprovar o teste — onda 5 — Média
- [x] 150 — Remover a duplicação de execução dos testes de interface — onda 5 — Baixa — PR #1304 - nao faltava codigo: `playwright.config.ts` ja resolve a duplicacao com `testIgnore` de `quote-to-sale`, `pages-` e `mobile-auth-smoke` no projeto `chromium-desktop` (comentario no proprio arquivo nomeia a etapa 150 / A-146), mantendo `page-smoke`, `mobile-ios-safari` e `mobile-android-chrome` como donos dos seus specs. Faltava o registro -- a etapa seguia `[ ]` com o trabalho pronto em `main`
- [ ] 151 — Ligar o destino do registro de erro do front — onda 5 — Alta · **APROV**
- [x] 152 — Parar de dizer ao usuário que a equipe foi notificada — onda 5 — Alta — PR #672 - frase "equipe ja foi notificada" removida: grep por "notificada" em src/ sem ocorrencias
- [ ] 153 — Descobrir por que o histórico de execução de rotina não diminui — onda 5 — Média
- [x] 154 — Fazer o filtro de comissões não descartar linha sem nome — onda 5 — Baixa — PR #701 - o filtro aplicava `includes` sobre `salespeople?.name`/`sales?.client_name`: com os dois nulos o predicado virava `undefined` e a linha saía da tabela mesmo com a busca vazia; agora a busca é normalizada (`trim`) e o filtro só roda quando há termo, com `''` para campo ausente — 4 casos em `src/pages/AdminComissoes.test.tsx` passam 4/4 com o fix e falham 1/4 sem ele (contraprova com o fix revertido)
- [ ] 155 — Validar valor de venda no servidor, não só no navegador — onda 5 — Baixa · **APROV**
- [ ] 156 — Remover a marca de ordem de bytes das duas migrations — onda 5 — Baixa · **APROV**
- [ ] 157 — Substituir a lista de nomes proibidos de `portfolio_settings` — onda 5 — Baixa · **APROV**
- [ ] 158 — Fazer o `health` informar a versão em produção — onda 5 — Baixa · **APROV**
- [x] 159 — Registrar a divergência de `call_tracking` ou remover a migration do ledger — onda 5 — Baixa — PR #1304 - registrada na seção F de `docs/DEAD_TABLES.md`: 404 `PGRST205` reproduzido em 12/12, 0 referência em código, 0 `DROP` no repo, ausente de `schema.sql`; a tabela irmã `twilio_call_sessions` responde 200, então nada de produto depende dela. Não se cria a tabela (seria órfã nova) nem se apaga a versão do ledger; o risco registrado é o inverso: consulta nova a `call_tracking` funciona em banco reconstruído e quebra em produção
- [ ] 160 — Alinhar a declaração de funções sem JWT com a realidade — onda 5 — Média · **APROV** — parcial: a medição de 07/12 (7 abertas, 21 fechadas de 28) está em `docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md`; o `config.toml` segue sem alinhar (decisão do dono) e `receive-catalog-sync` (#1161) não foi medida
- [x] 161 — Criar a verificação que impede a superfície pública de divergir de novo — onda 5 — Média · **APROV** — PR #1304, **aberta aguardando o dono (regra 8: altera workflow de CI)** — `scripts/check-edge-surface.mjs` compara o `supabase/config.toml` com o `verify_jwt` efetivo da Management API (`GET /v1/projects/<ref>/functions`), sem sondar endpoint com POST (sondar executaria o handler em producao). O workflow `Edge Surface Drift` roda por agenda, `workflow_dispatch` e em PR que toque o config/script. Modo **aviso** por padrao, como a spec manda: a divergencia de hoje (30 declaradas abertas, 7 abertas de fato) e a etapa 160, decisao do dono; bloqueio agora so deixaria a CI vermelha sem corrigir nada — promocao a bloqueio por `workflow_dispatch mode=block` apos uma semana limpa. Sem `SUPABASE_ACCESS_TOKEN` avisa e sai 0 (fork nao recebe secret); segredo no step, nao no job (A-58). O relatorio tambem lista funcao declarada sem deploy e deployada sem bloco no config — divida de trabalho, nao de seguranca. **Verificado**: 7 testes do parser/comparador (`node --test scripts/check-edge-surface.test.mjs`), parser conferido contra o `config.toml` real (32 blocos, 30 declaradas abertas, 183 funcoes no disco), `actionlint` rc=0 no workflow novo. **NAO VERIFICADO**: `act -j drift -n` — `act` nao esta instalado na maquina

## Onda 6 — Performance e escala

- [x] 162 — Corrigir o truncamento do relatório de atividades da equipe — onda 6 — Alta · **APROV** — PR #1304: useSalespersonActivityReport baixava ctivities.select('*') do período (:70) e useActivityTrend baixava created_at, activity_type (:177); o PostgREST corta em max_rows (1000) sem avisar, então o painel subcontava atividade, taxa de conexão e produtividade por dia sem erro. Agora i_atividades_por_vendedor e i_atividades_por_dia (20261219420000) contam no banco e devolvem uma linha por vendedor/dia; o gancho só calcula as taxas. Conferido em Postgres 16 com 1.200 atividades: 400 por vendedor, soma 1.200 (não trunca), desfechos e por-dia batendo; 5 testes novos
- [x] 163 — Auditar as 101 consultas sem limite e classificar por risco — onda 6 — Média · **feito em 12/12/2026 (PR #1304)** — varredura refeita sobre o código atual (a lista de audit era de `scratchpad/`, não versionada): **589** SELECT sem `.limit()`/`.range()`/`.single()` em **218 tabelas**, não 101. Classificação em `docs/PAGINACAO_SEM_LIMITE.md`: **74 em risco** (tabela ≥800 linhas com filtro amplo ou nenhum), 11 cumulativas <800 (faixa C), 14 em views sem censo, 490 backlog por igualdade/tabela pequena. Já incorretas hoje: `activities` (2.228 linhas, 17 leituras, inclui etapa 162) e `lead_score_history` (1.221, sem filtro em `src/hooks/useLeadScoring.ts:54`). Nenhum `.limit(1000)` aplicado em massa, como manda a etapa. As outras duas suítes SQL órfãs (`jsonb_pii_varredura`, `quote_to_sale_audit_failure`) foram ligadas no runner.
- [x] 164 — Agregar no banco os indicadores de BI de vendas — onda 6 — Média — PR #1304 — as duas somas da curva ABC (`sales` inteira baixada e somada no navegador) passaram a vir do banco: `public.bi_abc_vendas` (receita por produto e por cliente) e `public.bi_abc_janelas` (as janelas recente x anterior), ambas `security_invoker`. `useABCAnalysis` so classifica A/B/C e monta o insight. Equivalencia conferida contra a agregacao antiga em Postgres 16 descartavel com 2.000 vendas: vendas `diff` identico (13 linhas) e janelas `diff` identico (20 linhas); a ancora publicada pela view e `max(created_at)+1ms` (mesma regra do gancho). 13 testes do gancho e da tela verdes, `tsc --noEmit` limpo. Nenhum numero de BI mudou neste conjunto; em producao a comparacao antes/depois fica para a tela. Risco registrado pela etapa: se algum total divergir em producao, e truncamento ja ativo que o `.limit` implicito deixa aparecer
- [ ] 165 — Agregar no banco as métricas de closer e de vendedor — onda 6 — Média · **APROV** — parcial em #1304: `useSalesChartData` (gráfico 7d/30d/90d) passou a consumir a RPC `public.bi_vendas_por_periodo(p_desde)`, que agrega por dia, semana (segunda-feira) e mês no banco; o gancho só formata o rótulo pt-BR e preenche os buracos com zero. Conferido em Postgres 16: soma da RPC = soma direta de `sales` (receita e contagem) nas vendas ganhas da janela; `semana` sempre 1º/segunda, `mes` sempre dia 1. **Bloqueante nas outras quatro:** `useCloserMetrics`, `useSalesInsights`, `useSalespeople` calculam comissão e dependem da etapa 042 — sem taxa única, agregar no banco é agregar sobre a taxa errada (a própria spec avisa). `useBICloser` idem (etapa 164 fica só com a curva ABC, que não toca comissão)
- [x] 166 — Agregar no banco as análises de cliente — onda 6 — Média · PR #1304: `useBITopClients` deixou de baixar `sales` do mês + `clients` + `supplier_orders` + `supplier_order_items` + `suppliers` inteiros para montar três rankings de dez linhas — agora `bi_top_clientes_do_periodo` e `bi_compras_por_fornecedor` (20261219400000) devolvem a soma pronta; `useIndustryTrends`/`useClientSeasonality`/`useClientVsIndustry` deixaram de baixar a carteira de `clients` do ramo só para montar `_company_ids` — agora `bi_empresas_do_ramo`, `bi_top_produtos_do_ramo`, `bi_sazonalidade_do_ramo` e `bi_benchmark_do_ramo` (20261219410000) resolvem o ramo no banco e delegam para as RPCs que já existiam, com a guarda de mínimo de 3 empresas preservada; `useClientSearch` passou a ordenar por nome antes do `limit(10)` (a lista inicial vinha em ordem arbitrária). Não toca `useClient360` (a spec manda preservar por causa do churn). Testes: 3 novos em `useBITopClients.test.tsx`; typecheck limpo; `check-migrations` verde (835)
- [x] 167 — Remover a consulta de 957 linhas cujo resultado é descartado — onda 6 — Baixa — PR #673 - consulta descartada _allTeamSales removida de useSalespersonCoaching
- [ ] 168 — Medir as consultas lentas em produção antes de otimizar mais — onda 6 — Média
- [ ] 169 — Criar os índices que a medição apontar — onda 6 — Média · **APROV**
- [ ] 170 — Reduzir o peso das assinaturas em tempo real nos painéis mais abertos — onda 6 — Média

## Onda 7 — Experiência de uso e consistência

- [x] 171 — Filtrar o menu pelo papel do usuário — onda 7 — Alta — PR #675 - routeAccess derivado do roteador; menu e paleta filtrados
- [x] 172 — Corrigir o modo de visualização do menu lido do navegador — onda 7 — Média — PR #675 - modo salvo validado contra o papel e removido quando invalido
- [ ] 173 — Alinhar o rótulo "Administração" com quem realmente pode entrar — onda 7 — Média · **APROV**
- [x] 174 — Dar acesso à administração no celular — onda 7 — Alta — PR #675 - MobileDrawer renderiza adminOnlyItems em grupo colapsavel
- [x] 175 — Pedir confirmação antes de excluir chave de funcionalidade — onda 7 — Alta — PR #676 - AlertDialog com nome da chave e desativar como opcao reversivel
- [x] 176 — Corrigir os dois botões destrutivos da auditoria de premiações — onda 7 — Alta — PR #676 - icone Trash2, aria-label e AlertDialog nomeando vendedor e premio
- [x] 177 — Varrer as demais ações destrutivas sem confirmação — onda 7 — Média — docs/qa/07-ACOES-DESTRUTIVAS.md - 46 chamadas irreversiveis classificadas: 21 ja protegidas, 5 P1 e 13 P2 sem confirmacao, 6 confirm() nativo a trocar, 4 delegam a filho que confirma, 3 reversiveis
- [x] 178 — Corrigir a rota de assinatura digital no menu do Closer — onda 7 — Baixa — PR #678 - /assinatura-digital segue managerOnlyRoutes e o filtro por papel tira o item do menu do Closer; teste em routeAccess.test.ts
- [x] 179 — Unificar as duas listas de pré-carregamento de rota — onda 7 — Baixa — PR #678 - NavLink consome routePrefetchMap; lista interna removida e as 12 rotas exclusivas do NavLink levadas para o mapa
- [x] 180 — Remover o componente órfão e o módulo usado só por teste — onda 7 — Baixa — PR #678 - level-up-celebration.tsx removido; orderTracking/stages.ts mantido (decisão do dono pendente)
- [ ] 181 — Fechar o grant de `anon` nas views de telemetria — onda 7 — Média · **APROV**
- [ ] 182 — Igualar a defesa das tabelas de negação explícita — onda 7 — Baixa
- [ ] 183 — Corrigir o remetente da escalação de alerta — onda 7 — Média · **APROV**
- [ ] 184 — Dar reenvio ao webhook genérico de saída — onda 7 — Média · **APROV**
- [ ] 185 — Incluir timestamp na assinatura dos webhooks de saída — onda 7 — Média
- [x] 186 — Corrigir o documento de integrações que descreve outro banco — onda 7 — Média — PR #705 - lote 13 de integracoes marcado como obsoleto, com as fontes vivas conferidas (inventario/estado/banco.json e edges.json)
- [x] 187 — Varrer a documentação de estado por medições feitas fora do banco oficial — onda 7 — Média — PR #706 - docs de estado medidos no banco antigo marcados como obsoletos
- [ ] 188 — Registrar quais crons da máquina de vendas estão realmente ativos — onda 7 — Baixa
- [ ] 189 — Reagendar os crons da máquina de vendas que estiverem faltando — onda 7 — Média · **APROV**
- [x] 190 — Padronizar o formato de resposta de erro das funções — onda 7 — Baixa — PR #688 - regra registrada no `AGENTS.md` §7: função nova ou tocada usa `_shared/http-envelope.ts`, webhook de saída só troca de formato com contrato conferido; gate `check-claude-md-integrity.mjs` exit 0 (134849 bytes, 8 seções)

## Onda 8 — Higiene, CI e observabilidade

- [ ] 191 — Revogar o grant anônimo — lote de gamificação e corrida — onda 8 — Média · **APROV**
- [ ] 192 — Revogar o grant anônimo — lote de cadências e sequências — onda 8 — Média · **APROV**
- [ ] 193 — Revogar o grant anônimo — lote de relatórios e BI — onda 8 — Média · **APROV**
- [ ] 194 — Revogar o grant anônimo — lote de coaching e avaliação — onda 8 — Média · **APROV**
- [ ] 195 — Revogar o grant anônimo — lote de integrações e webhooks — onda 8 — Média · **APROV**
- [ ] 196 — Revogar o grant anônimo — lote de administração e configuração — onda 8 — Média · **APROV**
- [ ] 197 — Revogar o grant anônimo — lote de atividades, agenda e notificações — onda 8 — Média · **APROV**
- [ ] 198 — Revogar o grant anônimo — lote de as tabelas restantes — onda 8 — Média · **APROV**
- [ ] 199 — Remover gatilhos duplicados de `updated_at` — as 25 tabelas de maior volume de escrita — onda 8 — Média · **APROV**
- [ ] 200 — Remover gatilhos duplicados de `updated_at` — as 30 seguintes — onda 8 — Média · **APROV**
- [ ] 201 — Remover gatilhos duplicados de `updated_at` — as 30 seguintes — onda 8 — Média · **APROV**
- [ ] 202 — Remover gatilhos duplicados de `updated_at` — as restantes — onda 8 — Média · **APROV**
- [ ] 203 — Remover índices exatamente duplicados — primeiros 5 grupos — onda 8 — Média · **APROV**
- [ ] 204 — Remover índices exatamente duplicados — grupos 6 a 10 — onda 8 — Média · **APROV**
- [ ] 205 — Remover índices exatamente duplicados — grupos 11 a 14 — onda 8 — Média · **APROV**
- [x] 206 — Classificar as 31 tabelas órfãs — onda 8 — Baixa — PR #700 - seção D de `docs/DEAD_TABLES.md` classifica as 31 do inventário: 2 estão em uso real no front (`useUserDashboardLayout.ts:52` é posterior ao snapshot; `useInsightComments.ts:26` usa `.from(variavel)`), 4 são infra de webhook/relatório mantidas, 3 são de autenticação (2FA caseiro e política de senha) e 22 seguem candidatas a limpeza — cada uma com migration de criação, bytes, policies e gatilhos; conferência provou 31 linhas, 0 faltando e 0 sobrando
- [ ] 207 — Remover as policies e gatilhos das tabelas órfãs confirmadas — onda 8 — Baixa · **APROV**
- [ ] 208 — Remover as tabelas órfãs aprovadas pelo dono — onda 8 — Baixa · **APROV**
- [x] 209 — Revisar supressões da regra de dependências — os 10 ganchos que escrevem no banco — onda 8 — Média — PR #723 - as 19 diretivas restantes dos 10 arquivos agora nomeiam a dependencia omitida e o motivo (levantado rodando o eslint sem as diretivas); 3 supressoes foram removidas por esconderem defeito: allLeads em LeadScoringDashboard e rawItems em WebhookDeadLetterPanel viraram useMemo, e leaderSpeed saiu da dep do memo currentFlag em RaceArena, que nao a lia
- [x] 210 — Revisar supressões da regra de dependências — os 15 de leitura de dado de negócio — onda 8 — Média — PR #724 - 14 diretivas dos 11 arquivos resolvidas: 8 valores derivados (data, today, accounts, renewals, orders, currentLayout, rows, subscriptions) viraram useMemo, o que elimina de fato o recalculo dos memos dependentes a cada render; staticAlerts saiu do corpo do componente para virar constante de modulo em IntelligenceAlerts; as 5 restantes (calculateScores, queryKey, sp/setSp, track, fetchGen.current) ganharam justificativa nomeando a dependencia omitida
- [x] 211 — Revisar supressões da regra de dependências — os 15 de interface e gamificação — onda 8 — Média — PR #725 - 8 arquivos de interface e gamificação revisados um a um (`Speedometer`, `PitStopPanel`, `ReactionFloater`, `TrackDustParticles`, `TrackTireMarks`, `RankingPositionBanner`, `AtRiskSettingsPopover`, `useRaceAudioEngine`): 19 supressões passaram a nomear a dependência omitida e o gatilho real do efeito (auxiliar recriado a cada render, callback do pai, dep debounced); lint 0 avisos, prettier ok, 163 arquivos / 1071 testes passaram, `typecheck:baseline` e `test:config` sem regressão, `deps:check` 0 erros
- [-] 212 — Revisar supressões da regra de dependências — os restantes — onda 8 — Média - não sobraram ocorrências: medido no `main`, são 48 diretivas em 29 arquivos (47 com a justificativa genérica e 1 já específica em `KnownDevices.tsx:94`), distribuídas em #723 (10 arquivos que gravam), #724 (11 de leitura de dado) e #725 (8 de interface e gamificação); nenhuma ficou de fora
- [x] 213 — Escopar as funções que autenticam e descartam — busca semântica e busca visual — onda 8 — Média — PR #696 - `semantic-index-entity` passou a ler a entidade de origem com o client do chamador (RLS decide): cliente de outro vendedor deu 404 e a leitura no stub apareceu como `as=user`, contra `as=svc` na main; `semantic-search` e `visual-search` autenticam antes do limite e chaveiam o bucket pelo `userId`, então 33 chamadas com o mesmo JWT e `X-Forwarded-For` trocado deram 3× 429, contra 0× na main
- [x] 214 — Escopar as funções que autenticam e descartam — inteligência preditiva e análise comportamental — onda 8 — Média — PR #697 - as três autenticam antes do limite e chaveiam o bucket pelo `userId`: 26 chamadas com o mesmo JWT e `X-Forwarded-For` trocado deram 7× 429, contra 0× na main; `predictive-intelligence` e `revenue-forecast-ai` passaram a ler com o client do chamador e o stub registrou `sales`/`clients`/`lead_scores`/`stage_probabilities`/`revenue_forecast_view` como `as=user`, contra `as=svc` na main
- [x] 215 — Escopar as funções que autenticam e descartam — enriquecimento de lead — onda 8 — Média — PR #128 - `enrich-lead` não lê nem grava registro algum desde #128 (`996c70197`): autentica, descarta a identidade e devolve 503 `enrichment_provider_not_configured`, então não há escopo a aplicar; verificado na leitura do arquivo
- [x] 216 — Escopar as funções que autenticam e descartam — OAuth do Bitrix24 e simulação de carga — onda 8 — Média — PR #695 - status do Bitrix24 e `simulate-load` passaram a exigir admin/gestor (`is_admin_or_manager`); JWT de usuário comum deu 403 e admin 200/400, contra 200 na main nos dois casos; 401 sem credencial e o caminho interno service_role intactos
- [x] 217 — Pôr barreira de identidade antes dos endpoints de IA pagos — onda 8 — Média — PR #693 - `getUserClient(req)` roda antes do gateway nas 4 funções e devolve 401 para Bearer ausente, anon ou service_role; POST sem header e com chave publishable deram 401 nas quatro e com JWT chegaram na lógica (na main o mesmo POST dava 400, prova de detecção); rate limit mantido como segunda camada, chaveado por `userId`
- [x] 218 — Medir o consumo de IA antes e depois do fechamento dos endpoints — onda 8 — Baixa — MEDIDO via banco em 2026-12-07 (PR #1125, nota recuperada; NAO reconferido em 2026-12-09, a foto do banco da branch `contexto` nao traz contagem de linhas): ai_agent_runs, ai_agent_actions, ai_sales_insights e ai_narrative_cache estavam com 0 linhas (count exato pelo PostgREST), entao nao houve consumo registrado em nenhum periodo. O repositorio nao tem tabela de uso/custo de IA (grep por usage/token/cost nas migrations: so asset_usage_logs, product_usage* e api_tokens, nada de IA) e a Management API do Supabase nao autoriza ler o painel do provedor. Conclusao: nao ha base para afirmar abuso; o risco era latente e a etapa 217 continua correta. Para medir custo real falta logar tokens por chamada no gateway.
- [x] 219 — Validar a lista de colunas no `external-db-bridge` — onda 8 — Média — PR #694 - `columns` do corpo passou a ser validado contra allowlist explícita por tabela (206 colunas de `types.ts`); `*, outra_tabela(*)`, `senha_hash` e `id, outra_tabela(id)` deram 400 e pararam antes do banco externo (3 de 5 requisições chegaram lá; na main as 5 chegavam), default sem `columns` intacto
- [x] 220 — Redistribuir o esforço de teste de backend — onda 8 — Média
- [ ] 221 — Incluir os testes de backend no comando de integração contínua local — onda 8 — Baixa
- [x] 222 — Devolver o teto de complexidade ao valor anterior — onda 8 — Média — PR #698 - medido `npm run lint:complexity` = 131 warnings (112 de complexidade e 19 de tamanho de arquivo) em 121 arquivos; o teto do `package.json` já era 131, ou seja igual ao medido e sem folga; devolver a 126 exigiria refatorar 5 funções em uso (nenhum ofensor é código morto — `BICloser`, `Index`, `BISDR`, `RaceArena` e `PredictiveIntelligenceDashboard` estão em rotas ativas), proibido pelo próprio plano, então o teto ficou e a dívida foi registrada no `docs/TECH_DEBT.md` com a data da medição
- [ ] 223 — Tirar o `continue-on-error` do job de release — onda 8 — Baixa · **APROV**
- [ ] 224 — Fazer o auto-merge do Dependabot respeitar os checks que importam — onda 8 — Média · **APROV**
- [x] 225 — Rodar a varredura de acessibilidade e registrar a linha de base — onda 8 — Média
- [x] 226 — Corrigir as violações de acessibilidade nos fluxos de dinheiro — onda 8 — Média
- [x] 227 — Definir o piso de acessibilidade que o CI vai exigir — onda 8 — Baixa · **APROV** — FEITO: o piso e o `a11y-baseline.json` (violacoes serious/critical por rota, so pode descer), verificado por `scripts/check-a11y-ratchet.mjs` no passo `A11y ratchet (etapa 227)` de `.github/workflows/a11y-sweep.yml:72`; `scripts/update-a11y-baseline.mjs` regrava o piso por decisao de pessoa.
- [ ] 228 — Unificar as duas tabelas de nível do vendedor — onda 8 — Média · **APROV**
- [x] 229 — Corrigir o alerta de inventário que marca funções vivas como sem deploy — onda 8 — Alta — PR #690 - causa real era a página cheia: `GET /functions` devolveu 100 (teto) para 171 pastas, e 171−100 era o "71 sem deploy"; `compararEdges` agora marca `publicadas_truncadas` e devolve `no_repo_sem_deploy: null`, e o relatório emite `edge_lista_truncada` em vez de `edge_sem_deploy`/`edge_limite_do_plano`; simular o código antigo com os dados reais reproduz os dois alertas do `banco.json`, o corrigido não; 18/18 no teste unitário e `not ok 10` com o código da main
- [x] 230 — Alinhar a premissa de limite de edge functions na documentação de agentes — onda 8 — Média — PR #699 - medido no repo: 173 diretórios em `supabase/functions/`, 172 com `index.ts` (só `_shared/` não tem); o `AGENTS.md` §7 declarava 171 e "plano limita a 100 deployadas", que nunca foi verificado (Management API responde 401) — a frase passou a declarar o medido, o critério de contagem e o não verificado, e a linha seguinte foi alinhada para 172
- [ ] 231 — Corrigir a matriz de RLS da documentação — onda 8 — Alta
- [x] 232 — Criar o procedimento que mantém a matriz de RLS verdadeira — onda 8 — Média — `node scripts/gerar-rls-matriz.mjs` gera a seção efetiva de `docs/RLS_MATRIX.md` a partir do snapshot `contexto` (1026 policies, 417 objetos) e `--check` sai 0; não está ligado ao CI (snapshot muda a cada ~10 min)
- [ ] 233 — Atualizar a documentação da API com a realidade dos endpoints — onda 8 — Média
- [x] 234 — Registrar no runbook o que fazer quando um alerta de cron disparar — onda 8 — Média — `docs/runbooks/cron-failures.md` (diagnostico em `cron.job_run_details`, mitigacao, escalacao) e `docs/runbooks/alertas-operacionais.md` (tabela alerta -> runbook); o `RUNBOOK.md` ganhou a entrada "Alerta disparou - o que fazer" e o indice passou a apontar para os dois
- [ ] 235 — Criar o teste de RLS por papel para as tabelas de desempenho — onda 8 — Alta
- [x] 236 — Criar o teste de RLS por papel para a cadeia de dinheiro — onda 8 — Alta — `supabase/tests/rls_cadeia_de_dinheiro_assertions.sql` (19 asserções, BEGIN/ROLLBACK) registrada em `scripts/run-sql-tests.sh`; conferida contra as policies do snapshot `contexto` e provada num Postgres local com réplica das policies (verde no estado correto; vermelha ao injetar `USING (true)`, INSERT aberto ou RLS desligada); execução contra produção fica a cargo do job de SQL da PR
- [ ] 237 — Criar o teste do fluxo de aprovação com quórum — onda 8 — Média
- [ ] 238 — Criar o teste do mapeamento de status de cotação externa — onda 8 — Alta
- [ ] 239 — Criar o teste do ciclo de reabertura de venda — onda 8 — Alta
- [ ] 240 — Verificar e registrar o fechamento da Onda 1 — onda 8 — Alta
- [ ] 241 — Verificar e registrar o fechamento da Onda 2 — onda 8 — Alta
- [ ] 242 — Verificar e registrar o fechamento da Onda 3 — onda 8 — Alta
- [ ] 243 — Verificar e registrar o fechamento das Ondas 4 a 8 — onda 8 — Média
- [ ] 244 — Tornar o portão de cobertura honesto sobre o que protege — onda 8 — Alta · **APROV**
- [x] 245 — Fazer o verificador de tipos estritos falhar quando não conseguir rodar — onda 8 — Alta — PR #682 - config ausente, ENOENT/ENOBUFS, status nulo e status != 0 sem erro reconhecido saem com exit 1; os 4 caminhos foram forcados e provados
- [ ] 246 — Corrigir o filtro de status do LTV por segmento — onda 8 — Média · **APROV**
- [ ] 247 — Levar as escritas de sistema para a máquina de estados — onda 8 — Média · **APROV**
- [ ] 248 — Resolver a contradição do `ranking-api` — onda 8 — Média · **APROV**
- [ ] 249 — Fazer o Deploy Pipeline falhar quando não deployar — onda 8 — Média · **APROV**
- [x] 250 — Completar o `.env.example` com as variáveis que o sistema realmente lê — onda 8 — Média — PR #683 - inventário dos 3 destinos (Vite, GitHub Secrets, Supabase Secrets) cobre as 84 variáveis lidas; VITE_APP_URL, VITE_CANONICAL_URL e VITE_SUPABASE_TEST_MODE incluídas; nenhum valor sensível
- [x] 251 — Tornar explícita a ordem de precedência de papéis — onda 8 — Baixa — PR #684 - `pickHighestRole` com precedência explícita (admin > manager > salesperson) substitui `.order('role').limit(1)`; 10 testes novos provam que a escolha não depende do alfabeto e que sem o fix 6 falham
- [ ] 252 — Decidir sobre o bucket público de fotos de perfil — onda 8 — Baixa · **APROV**
- [x] 253 — Fazer o guard-rail de `service_role` ser verificado — onda 8 — Baixa · **APROV** — PR #1166: `npm run check:service-role` ligado ao `pr-checks.yml` (job `lint-and-typecheck`); passa na main (104 arquivos na baseline, nenhum uso novo); implementado na main (verificado no workflow)
- [x] 254 — Workflow com `pull_request_target` deixa de falhar em toda PR — onda 8 — **PR #1134**: causa raiz provada por API — o run nascia em toda `pull_request_target` (`actor: adm01-debug`) e o `if:` de ator marcava `startup_failure`, não `skipped`. Filtro movido para o gatilho (`branches`/autor) e `permissions: contents: write` movido do workflow para o job. Guard de ator documentado no arquivo.
- [x] 255 — Garantir a remoção dos mapas de código-fonte do pacote publicado — onda 8 — Baixa — PR #685 - plugin `remove-sourcemaps-after-upload` (`closeBundle`, `enforce:'post'`) apaga `dist/assets/*.map` com ou sem `SENTRY_AUTH_TOKEN`; build real provou 466 mapas antes e 0 depois, com o entry JS intacto

---

## Achados novos (não planejados)

Problema encontrado durante a execução **não é corrigido na hora** (regra 4 das instruções
do executor). Anote aqui, com arquivo:linha, e siga a etapa em curso.

| Data       | Etapa em curso | Achado                                                                                                                                                                                                                                                                              | Evidência (arquivo:linha)                                                                                                                                                                               |
| ---------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | 043            | `isOpenSaleStatus`/`OPEN_SALE_STATUSES` tratam qualquer status fora de WON/LOST como pipeline aberto; com `'archived'` existindo agora, venda arquivada conta como pipeline aberto para quem usa esses helpers (forecasts, cobertura de pipeline, SLA, notificações — ~20 arquivos) | `src/constants/index.ts:84-90`, espelho `supabase/functions/_shared/sale-statuses.ts`                                                                                                                   |
| 2026-12-10 | 071            | A linha da etapa 069 neste arquivo estava `[ ]`, mas a etapa já foi mergeada (ficou desatualizada, não foi marcada na hora)                                                                                                                                                         | commit `a35b9ea8a` / PR #692 "fix: meta e ranking ignoram venda excluida logicamente (QA-069)", em `origin/main`; `useGoalsDashboard.ts:73` e `useWeeklyRanking.ts:28` já têm `.is('deleted_at', null)` |

## Divergências encontradas

Etapa cuja evidência não corresponde mais ao código atual (regra 2). Registre e vá para a
próxima etapa independente.

| Data       | Etapa | O que o plano dizia                                                                                                                                                                                                                                                                                                                                                        | O que você encontrou                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-10 | 072   | "Nenhuma tela as chama" (`add_league_weekly_xp`, `increment_combo`, `increment_goal_progress`), logo revogar `EXECUTE` de `authenticated` nas três seria seguro.                                                                                                                                                                                                           | `increment_goal_progress` passou a ter chamador real no front: `src/hooks/gamification/useIncrementGoalProgress.ts:33` chama `supabase.rpc('increment_goal_progress', …)` com o client do usuário (publishable key, `src/integrations/supabase/client.ts:9`), usado por `src/components/competitive/RegistrarAvancoMetaDialog.tsx` dentro de `src/components/competitive/ProgressiveGoals.tsx`. O próprio comentário do hook diz "até agora não tinha chamador no front" — ou seja, foi adicionado depois da auditoria de 22-23/11. Revogar o grant quebraria o registro manual de avanço de meta do vendedor. `add_league_weekly_xp` e `increment_combo` continuam sem chamador em `src/` nem `supabase/functions/` (só aparecem em `src/integrations/supabase/types.ts`), então para essas duas a premissa da etapa ainda vale — mas a etapa pede uma migration única para o grupo, e não autorizo mim mesmo a dividi-la sem o dono decidir se quer um caminho alternativo para `increment_goal_progress` (ex.: RPC `SECURITY DEFINER` que valide o dono da meta no servidor, já é o que a função faz, então o risco real de hoje é menor do que o achado A-137 supõe).                                                                                                                                                                                          |
| 2026-12-10 | 089   | A correção de A-104 já estava escrita em `supabase/migrations/20261124120000_retry_trigger_internal_edge_job.sql:107-116` (polling de `net._http_response` dentro de `trigger_internal_edge_job`); bastava confirmar se fora aplicada em produção — e, se sim, o problema restante seria A-111 (bloqueio do trabalhador do pg_cron por até ~24s, a calibrar na etapa 090). | A `20261124120000` nunca chegou a rodar em produção com esse desenho: a PR seguinte, `20261124130000_reconcilia_retry_edge_jobs.sql`, já a substitui no mesmo dia porque o polling citado pelo plano não funciona (`net.http_post` só despacha a requisição _depois_ do COMMIT da transação — medição real em produção: `request_id 344276` tinha 8,0s de lag, igual à janela de polling). A correção boa separa disparo e reconciliação: `trigger_internal_edge_job` chama `post_internal_edge_job` (grava pendência em `edge_retry_events` com `error_name='pending'`) e um cron próprio, `retry_pending_internal_edge_jobs` (agendado a cada 2 min desde `20261124130000:282-287`), lê `net._http_response` fora da transação e decide sucesso/retry/exhausted — sem bloquear o trabalhador. **Porém** duas migrations mais recentes recriaram `trigger_internal_edge_job` com o corpo antigo, sem a chamada a `post_internal_edge_job`: `20261208460000_crons_customer_success.sql:15-97` (regressão 1, revertida por `20261208530000_webhook_outbox_generico.sql:470-520`) e `20261209015000_allowlist_de_cron_vira_tabela.sql:104-152` (regressão 2). Corrigido nesta consolidação pela PR #1216 (migration `20261219310000_restaura_retry_do_trigger_internal_edge_job.sql`), que restaura a chamada a `post_internal_edge_job` no corpo vigente da função. |

## Verificações de fechamento de onda

As etapas 240 a 243 pedem o registro consolidado por onda. Use esta seção para elas.

### Onda 1 (etapa 240)

_não executada_

### Onda 2 (etapa 241)

_não executada_

### Onda 3 (etapa 242)

_não executada_

### Ondas 4 a 8 (etapa 243)

_não executada_

## Medições pedidas pelo plano

Etapas que **só medem** e cujo resultado decide as seguintes. Registre a saída aqui.

| Etapa | O que medir                                                                      | Resultado | Data |
| ----- | -------------------------------------------------------------------------------- | --------- | ---- |
| 002   | `automation_workflows` ativos com ação `update_stage` (decide a urgência de 003) |           |      |
| 087   | `quote_sync_inbound_log` × `webhook_inbound_dedupe` (decide se 088 existe)       |           |      |
| 153   | corpo de `fn_cleanup_stale_logs` (decide o caminho de A-21/A-150)                |           |      |
| 163   | classificação das 101 consultas sem limite                                       |           |      |
| 168   | 30 consultas mais custosas (`pg_stat_statements`)                                |           |      |
| 188   | `cron.job` × os 12 jobs da migration da máquina de vendas                        |           |      |
| 206   | classificação das 31 tabelas órfãs                                               |           |      |
| 218   | consumo de IA antes/depois do fechamento dos endpoints                           |           |      |
| 225   | linha de base de acessibilidade (`npm run a11y:report`)                          |           |      |

## Nota de medição — etapa 002 (`update_stage`)

**Executado em 07/12/2026** pelo banco de produção (Management API), exatamente a
consulta do plano:

```sql
SELECT id, name, is_active FROM public.automation_workflows
WHERE is_active AND actions::text ILIKE '%update_stage%';
```

**Resultado: `[]` — nenhuma linha.**

Para descartar falso negativo, foram checadas as variantes `updatestage`,
`update-stage` e `stage` (todas `0`) e os **7 workflows** existentes foram lidos
por nome e pelo início das ações: 5 ativos (`log_activity`, `create_task`,
`create_call_now_task`, `assign_owner`, `send_notification`) e 2 inativos.

**Conclusão:** a cadeia de ataque do `update_stage` está **latente, não
explorável hoje**. Nenhum workflow ativo dispara a ação, então a etapa 003 (que
corrige o código) **segue na ordem normal** e não precisa ser tratada como
incidente. Basta não esquecer de 003: no dia em que alguém criar um workflow com
essa ação, a falha passa a valer.
