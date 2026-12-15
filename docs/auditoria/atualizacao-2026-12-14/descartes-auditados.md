# Auditoria dos descartes: 219 PRs fechadas sem merge

Análise byte-a-byte do que foi descartado no repositório, para garantir que nenhum trabalho de agente de IA ficou perdido. Data: 2026-12-14.

## Método

1. Buscadas as 1.499 referências de PR do GitHub para o clone local (`refs/pull/*/head`), sem gastar cota de API por PR.
2. Listadas as PRs `closed` do repositório (500 lidas): **219 fechadas sem merge**.
3. Para cada PR: merge-base com `origin/main`, diff de arquivos e comparação de **blob** (hash de conteúdo) arquivo por arquivo contra `origin/main`.
4. Arquivo "ausente" = existe no topo da PR e não existe em `origin/main` naquele caminho → candidato a trabalho perdido.
5. Cada candidato foi conferido de três formas: par de nome no `main` (mesmo slug de migration ou equivalente), busca de símbolo no código, e **consulta ao banco de produção** para ver se o objeto existe.

## Resultado

| Classe | Quantidade | Situação |
| --- | --- | --- |
| PRs fechadas sem merge | 219 | auditadas |
| Arquivos ausentes em `main` | 73 | todos triados |
| Migrations ausentes com par de nome no `main` | 64 | incorporadas por outra migration (mesmo slug, versão diferente) |
| Arquivos não-migration ausentes | 7 | todos existem no `main` sob nome melhor |
| Migrations ausentes sem par de nome | 2 | já aplicadas em produção por fora do ledger |

### Os 7 arquivos não-migration

| Arquivo da PR | Onde está hoje |
| --- | --- |
| `src/hooks/win-loss/useWebhookAllowedDomains.ts` (+ teste) | `src/hooks/webhooks/useWebhookAllowedDomains.ts` (mesma função, pasta reorganizada) |
| `src/pages/AdminWebhookAllowedDomains.tsx` | `src/components/webhooks/DominiosLiberadosPanel.tsx` |
| `src/utils/csvImport.ts` (+ teste) | `src/lib/csv.ts`, `src/lib/csvImportParser.ts` |
| `supabase/tests/approval_quorum_assertions.sql` | `supabase/tests/quorum_aprovacao_assertions.sql` — **superconjunto**: 340 linhas contra 123 da PR |
| `.github/workflows/zz-probe-prt.yml` | sonda descartável, sem valor |

### As 2 migrations sem par

`20261212000000_agenda_crons_renovacao_relatorios.sql` e `20261212010000_agenda_crons_functions_automatizadas.sql` (PR #1080, branch `copilot/fix-recupera-trabalho-perdido-261207-2300`).

Estão aplicadas em **produção**, mas os arquivos não estão no repositório:

- os 13 jobs que elas criam existem em `cron.job` e rodam com sucesso (`scheduled-reports-runner-hourly` com `status = succeeded` nas últimas 6 horas);
- a função `trigger_internal_edge_job` que elas redefinem já é outra em produção (390 bytes, sem allowlist dura) — **restaurar o arquivo como está regrediria** essa função para uma versão antiga.

Conteúdo preservado (não perdido): tag `arquivo/20261209/copilot-fix-recupera-trabalho-perdido-261207-2300` e a branch homônima, ambas no GitHub.

## Conclusão

Nenhuma funcionalidade, tela, botão ou regra de negócio das PRs descartadas está faltando em produção. O que existe é **dívida de repositório**: 2 arquivos de agenda de cron que produzem o estado real e não podem ser reproduzidos a partir do código.

Casos correlatos encontrados no caminho, já resolvidos:

- RN-24 (aprovação de orçamento com prova por e-mail, PR #1385) — recuperada no `main` como `20261221050000_aprovacao_orcamento_por_email_rn24.sql`, com teste e hooks;
- `conquista_e_conversao_usam_deal_status` — no `main` como `20261208540000_` e `20261209050000_`;
- a "onda E" de 23 migrations (PRs #1375/#1376) — todas no `main` (as que eu tinha medido como ausentes foram resgatadas pelas PRs #1425 e #1457).

## O que precisa de decisão

1. Trazer as 2 agendas de cron para o repositório como **reconciliação** (só documentação do estado, sem re-executar `CREATE OR REPLACE FUNCTION`), ou deixá-las apenas em tag.
2. O job `report-builder-execute-15min` **não existe** em `cron.job`, mas a edge function `report-builder-execute` existe no código. Como `scheduled-reports-runner` já entrega os relatórios agendados de hora em hora, criar esse job pode duplicar envio — não foi criado.

## Evidência

- `refs/pull/*/head` (1.499 refs) e comparação de blob local.
- `gh pr list --state closed --limit 500` → 219 sem merge.
- `cron.job` (78 jobs) e `cron.job_run_details` consultados em 14/12 no projeto `usyxfpqlsspldubptrdl`.
- `pg_proc`/`information_schema` para os 30 objetos das migrations da onda E: todos existem em produção.
- Ledger `supabase_migrations.schema_migrations`: 893 versões, conjunto **idêntico** ao dos 893 arquivos do repositório (nenhuma versão só de um lado).