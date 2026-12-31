# Garimpo onda 3 — o que fazer, na ordem

Fonte: `INVENTARIO.md` (mesma pasta). Prova do inventário: `garimpo_confere.py` →
**F1 sem veredito: 0 · F3 sem veredito: 0 · fontes ausentes: nenhuma**.

## Já resolvido nesta rodada

- 11 PRs abertas repetidas **fechadas** com prova e tag `arquivo/2026-12-31/pr<N>`:
  #1863, #1866, #1889, #1890, #1891, #1892, #1895, #1912, #1913, #1914, #1915.
- O que elas traziam de verdade já entrou pelas PRs #1947 (mergeada) e #1949/#1951 (abertas).

## Falta conserto — grupos com prova (C)

1. **`supabase/functions/bitrix24-sync/index.ts`** — apagado e pedido por 7 PRs fechadas
   (#1304, #1375, #1376, #1379, #1460, #1461, #1494). O Bitrix saiu do ecossistema; decidir se a
   função sai do código de vez (veredito E com ordem registrada) ou volta. Sem decisão = C.
2. **`.github/workflows/edge-functions-bundle.yml` e `edge-functions-input-validation.yml`**
   (#1125, #1163) — não existem na main. Fluxos de CI: quem mexe em workflow precisa de liberação.
3. **`src/utils/csvImport.ts` + teste** (#1293) — importador de CSV do funil não está na main.
4. **`supabase/migrations/20261202180000`/`20261203130000`/`20261212000000`** (#944, #946, #1080,
   #1266) — crons de renovação e relatórios; conferir se o agendamento foi refeito com outro nome.
5. **`20270298000000_comissao_unica_de_4_por_cento.sql`** (#1810) — comissão única de 4% não tem par
   na main. Dinheiro: prioridade alta.
6. **`20270292000000_enum_integration_kind_sem_bitrix.sql`** (#1794) — Bitrix fora do enum; junto com 1.
7. **`20270340000000_barramento_kit_0230.sql`** (#1874) — kit 0.20.7→0.23.0; a main já tem a 0231.
8. **F3 — 1687 arquivos apagados** em 160 commits, sem ordem do dono registrada (G050/G051). Devolver
   por lote, começando pelos 7 arquivos de `.github`/`src` citados acima.

## Próxima rodada

- Devolver os lotes 1–4 e 8 (até 6 arquivos por PR, sem banco).
- 2, 5, 6 e 7 vão em PR de banco/CI, com liberação do dono.

## Fechado na rodada de 31/12 (F1b + F3b) - o que mudou

Os 7 itens acima foram **reverificados por assunto** contra a main de hoje; 5 dos 7 estavam mal classificados:

| Item | Antes | Agora | Prova |
|---|---|---|---|
| 1. bitrix24-sync | C pendente | **A** encerrado | Bitrix24 fora do ecossistema por ordem do dono; nenhuma `functions/bitrix24-*` na main |
| 2. workflows edge-functions-* | C (CI) | **A** coberto | `pr-checks.yml` valida as functions; `deploy.yml` faz o bundle |
| 5. comissao unica de 4% | C (dinheiro) | **A** ja na main | `20270337000000_comissao_unica_de_4_por_cento.sql` |
| 6. enum sem bitrix | C | **A** ja na main | `20270278000000_integration_kind_sem_bitrix.sql` |
| 7. barramento kit 0230 | C | **C** so a guarda | ver abaixo |
| 3. csvImport (#1293) | C | **C** confirmado | segue sem par na main - resgatar |
| 4. crons de renovacao (#944/#946/#1080/#1266) | C | **C** confirmado | conferir agendamento com outro nome |

## Falta conserto - ordens de banco (achadas nesta rodada)

1. **3 migrations na main sem `supabase/volta/`** - `20270375000000_acertos_depois_da_ordem_trocada.sql`,
   `20270368000000_item_sem_valor_nao_vira_pedido.sql`, `20270369000000_par_com_o_dp_confirmado_pelo_administrador.sql`.
   As 6 migrations vizinhas (`20270380` a `20270387`) tem a volta. As 3 voltas prontas estao na **#1930**
   (`supabase/volta/20270389500000_*.volta.sql` etc.) - reabrir a #1930 so com as voltas renumera
   para o numero real. E o unico trabalho de banco que o garimpo ainda exige.
2. **Guarda perdida na passagem 0.23.0 -> 0.23.1 do barramento** - `20270342000000_barramento_kit_0231.sql:1205`
   chama `has_function_privilege('authenticated', v, ...)` com texto direto; a `0230` (PR #1875) tinha
   `to_regprocedure(v)` antes, para funcao ausente barrar a conferencia em vez de estourar. Trazer de volta.
3. **Duas copias identicas de migration** - `20270264000000_` e `20270297000000_sales_outbox_constraint_quarentena_e_historico.sql`
   tem md5 igual (`a5946c2dc17656289a4cd3c3b5a4092e`). Decidir qual fica; a outra vira so comentario de referencia.

## Sem substituto hoje (resgatar se o dono quiser a funcao de volta)

24 componentes/hooks apagados sem equivalente: Bitrix24Tab, PullToRefresh, NotificationList, InAppAlert,
OnboardingFlow (x2), DashboardSkeletons, EducationalTooltips, TrackSky, ComboExplosion, PerformancePanel,
QueryPerformancePanel, CircuitBreakerTrendChart, HudAlert, SalesTestButton, ErrorMonitoring, TimesPerformance,
AnimacoesDemo, RetryTestStatusPage, Client360PredictiveCards, DeleteCadenceDialog, WinProbabilityCalibratorPanel,
useSalesAssistantHelpers. Detalhe em `F3-apagados-sem-veredito.md` (grupo `G50-E`).

## Rodada de 31/12 (2) - itens 3 e 4 fechados com prova

| Item | Antes | Agora | Prova |
|---|---|---|---|
| 3. csvImport (#1293) | C confirmado | **A** coberto | `src/lib/csvImportParser.ts` (parse via Papa, coluna sem cabecalho, BOM) + `src/lib/clientImport.ts` (`triageImportRows`, `suggestTarget` com dicionario ALIASES **maior**), usados em `src/pages/ImportExport.tsx:6,34`. Cabecalho repetido nao perde coluna: o Papa renomeia (`nome`,`nome_1`). 25 testes. Tag `arquivo/2026-12-31/pr1293-csvimport` |
| 4. crons (#944/#946/#1080/#1266) | C confirmado | **A** coberto | os 11 jobs da #946 e o `renewal-automation-daily` da #944 estao na main (`20261208460000`, `20261209000000`, `20261214150000`); `report-builder-execute-15min` foi **descartado com motivo medido** (`20261214150000:21`: a edge exige `report_id`, job de cron nao tem parametro; o caminho real e `scheduled-reports-runner-hourly`). As 7 migrations da #1080 tem par na main, 2 delas `diff` vazio. Tags `arquivo/2026-12-31/pr{944,946,1080,1266}-crons` |
| 6. enum sem bitrix (#1794) | A | **A** | `20270278000000_integration_kind_sem_bitrix.sql` na main |
| 7. barramento 0230 (#1874) | C so a guarda | **A** | a guarda voltou na PR #1960 (`to_regprocedure` na `20270342000000:1205`) |

Restam como `C`: item 2 (workflows `edge-functions-*`, dependem do dono) e as ordens de banco 1 e 3
(as voltas foram na #1959; as duas copias identicas de migration seguem sem decisao).

## Rodada de 31/12 (3) - cobertura de tela por perfil: medido, nao e C nem A

`e2e/rls-policies.spec.ts` (28 testes de UI por perfil) foi apagado sem substituto; hoje provavelmente
falharia, porque a UI de papel mudou (os 4 specs de RLS da main provam **dado**, nao **tela**). Antes de
resgatar, medi o que aconteceria se o job de E2E de `.github/workflows/pr-checks.yml:594` fosse religado:
o comentario ali registra "12 falhas reais" em `chromium-desktop` (18/12/2026, sem credencial).

Medicao de 31/12/2026, banco descartavel com `supabase/schema.sql` (0 erros em duas passadas) e
`npx playwright test --project=page-smoke` contra `vite` local:

| Projeto | Resultado | Causa dominante |
|---|---|---|
| `page-smoke` | **151 passaram, 62 falharam, 3 pulados** | **37** `page.goto: Timeout 20000ms exceeded`; **16** `toBeVisible` sobre elemento inexistente; **6** `ERR_ABORTED`. Carga do computador no momento: **51,8** (pico 80) em 11 nucleos - 5 a 7x o normal |

O numero de 18/12 (12 falhas) **nao se reproduz hoje**, mas a medicao nao e conclusiva: com essa carga o
tempo de navegacao estoura e a contagem infla. **Religar o job exige repetir esta medicao com a carga
normal** e corrigir o que sobrar. Nao e trabalho de codigo isolado; e medicao.

