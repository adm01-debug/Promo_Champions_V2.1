# Triagem byte a byte das branches sem PR aberta (2026-12-22)

## Conclusão: conteúdo já incorporado à `main` (nada a recuperar)

Comparação de cada arquivo do branch com o conteúdo atual da `main` (`git rev-parse origin/<b>:<f>`
contra `origin/main:<f>`; para migrations, contra o arquivo de mesmo sufixo com a versão canônica).

| Branch | Migrations | Código | Veredito |
| --- | --- | --- | --- |
| `claude/resgate-1610`, `infra-cron-eventos-despachante-261218-0515` | `20270227000000_cron_eventos_despachante.sql` = `20270249000000` (idêntico) | nenhum | incorporado |
| `claude/resgate-1665`, `fix-aviso-de-venda-fechada-sem-trigger-261218-1050` | `20270226000000` = `20270248000000` (idêntico) | nenhum | incorporado |
| `claude/resgate-1678`, `fix-cliente-renovacao-pontas-soltas-261218-2015` | `20270224000000` = `20270246000000` (idêntico) | ADR-024, `ClientHealthScore.tsx`, `send-quote-to-client/index.ts`, guard test | incorporado |
| `claude/resgate-1681`, `feat-preco-concorrente-produtor-261218-1016` | `20270225000000` = `20270247000000` (idêntico) | `CompetitorPriceEntryDialog`, `CompetitorRadarCard`, hooks de preço | incorporado |
| `claude/resgate-1682`, `feat-desfecho-da-venda-261218-1012` | `20270223000000` = `20270250000000` (idêntico) | `useRegistrarPerda`, `WeightedForecastDashboard` | incorporado |
| `claude/resgate-1675`, `fix-liga-semanal-sem-alimentador-261218-0947` | `20270244000000` (idêntico) | ADR-023, assertions de XP | incorporado |
| `claude/resgate-1679`, `feat-cadastro-orcamento-origem-lead-261218-0948`, `resgate-1680` | `20270242000000`, `20270243000000` (idênticos) | `LeadSourceBudgetManager`, `FonteLeads`, hooks de análise | incorporado |
| `claude/resgate-1612`, `fix-encerrar-alcada-nao-encerra-261218-0535` | `20270229000000` (idêntico) | `useAlcadaDesconto.ts` (idêntico) | incorporado |
| `claude/resgate-1626`, `fix-cadencia-retentativa-executa-261218-0505` | `20270235000000` (idêntico) | `TodaysCadenceTasks`, `CadenceOutcomeConfig` (idênticos) | incorporado |
| `claude/resgate-1705`, `feat-produtor-status-pedido-barramento-261221-0900` | `20270230000000` (idêntico) | `docs/integracoes/outbox-kit-champions.md` (idêntico) | incorporado |
| `claude/resgate-1606`, `fix-gate-colisao-migration-prs-261218-0435`, `fix-gate-schema-sem-ddl-261218-0620` | — | `scripts/check-migrations.mjs`, `scripts/db/check-schema-sql-fresh.mjs`, `pr-checks.yml` | incorporado |
| `claude/feat-aviso-dispositivo-novo-261218-0840` | — | `AuthContext.tsx`, `deviceFingerprint.ts`, `MinhaAtividadeSeguranca`, guard test | incorporado (a `main` ainda tem a versão mais limpa de `registrar-dispositivo-login`) |
| `claude/chore-types-sync-approval-261221-2300` / `-2301` / `chore-types-sync-falha-token-261221-1650` | — | `types.ts` | a `main` é superconjunto: nenhuma linha desses branches está ausente da `main` |
| `claude/feat-agregador-uso-produto-261218-1012` / `-1016` | duplicata de `20270243000000` | — | incorporado pelo `resgate-1680` |

Só `inventario/estado/rotas.json`, `supabase/schema.sql` e `contracts.test.ts` divergem, por serem
arquivos gerados e maiores na `main` (contam com rotas/migrations criadas depois).

As branches seguem no remoto: nada é apagado sem tag `arquivo/<data>/<nome>`.
