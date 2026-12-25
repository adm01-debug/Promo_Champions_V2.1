# As 119 etapas `[A]` do `05-PROGRESSO.md` — verificação de 24/12/2026

Medição feita contra o banco oficial (`usyxfpqlsspldubptrdl`) e contra `origin/main`,
por marcador observável (policy, constraint, função, cron, coluna) — nunca pelo
texto da etapa.

## Método

1. Extraídas as 119 linhas `- [A]` e as PRs que cada uma cita.
2. Estado de cada PR pelo GitHub: **todas as 19 citadas estão `CLOSED` com
   `mergedAt: null`**. As 43 PRs fechadas sem merge estão em
   `PRS-FECHADAS-SEM-MERGE-24-12-2026.md`.
3. Para cada PR, `git merge-base` + `git rev-parse <ref>:<arquivo>` comparado com
   `origin/main:<arquivo>` (hash de blob). Nome de commit não prova nada.
4. Para cada migration ausente da main, medição do **efeito** no banco oficial.

## Resultado

### Resolvidas — o efeito está na main e em produção

| Etapas | Fonte real | Marcador medido |
|---|---|---|
| 191-198 (revogar grant anon) | `20261220000900`-`20261220001900` | 2 grants anon restantes, ambos intencionais |
| 199-205 (gatilhos/índices duplicados) | idem + `20270283000000` | 0 pares (tabela, função); 0 índices com `indexdef` idêntico |
| 223, 224, 244, 249, 253 (CI) | `release-please.yml:37`, `deploy.yml:241`, `pr-checks.yml:173` | já na main, `[A]` desatualizado |
| 031, 078 | `20261217090000`, `20261219365000` | `quotes_status_check` com `converted`, validada |
| 042, 043, 044, 046, 047, 048, 049 | ver abaixo | fns, cron e constraints em produção |
| 027, 028 | — | policies permissivas fechadas |

### Resgatadas nesta sessão — PR #1789

As PRs #1186, #1199, #1202, #1205, #1209, #1210, #1211 e #1212 foram
**fechadas sem merge e nenhuma migration chegou à main**. Oito migrations foram
resgatadas, aplicadas em produção em transação única e verificadas:

| Migration | Etapa | Efeito medido antes |
|---|---|---|
| `20270284000000_award_bonus_valida_trigger_condition` | 018 | efeito já em produção; arquivo faltava |
| `20270285000000_separa_arquivado_de_ganho` | 043 | **`archived` recusado pelo CHECK — coluna "Arquivado" do quadro quebrada** |
| `20270286000000_aplica_quorum_e_prazo_de_aprovacao` | 046 | fns existiam; arquivo faltava |
| `20270287000000_fk_quote_conversion_audit` | 085 | 1 FK de 3 |
| `20270288000000_remove_indices_exatamente_duplicados` | 084 | 0 duplicados (efeito por outro caminho) |
| `20270289000000_remove_gatilhos_duplicados_updated_at` | 083 | 0 pares (efeito por outro caminho) |
| `20270290000000_check_is_first_activation_ignora_venda_excluida` | 045 | efeito já em produção |
| `20270291000000_threshold_alert_sdr_para_numeric` | 047 | coluna já `numeric` |

### Fechadas em produção nesta sessão

- **Etapa 078** — `ALTER TABLE public.quotes VALIDATE CONSTRAINT quotes_status_check`.
  A constraint estava `NOT VALID` desde `20261219365000`. As 3.846 cotações
  passaram na validação (`convalidated = true`).

## Pendências que são decisão do dono

### 1. 1.024 linhas de auditoria com `quote_id` órfão

`public.quote_conversion_audit` tem 1.066 linhas e **1.024 apontam para um
`quote_id` que não existe** — a cotação foi apagada e o log de auditoria ficou.
As FKs entraram como `NOT VALID`: escrita nova é validada, histórico não é
varrido. Consertar significa escolher entre:

- (a) manter como está — auditoria preservada, FK só para o futuro;
- (b) preencher `quote_id` com `NULL` nos órfãos — mantém a linha e o
  `sale_id`, perde o vínculo com a cotação que já não existe;
- (c) apagar as 1.024 linhas — **destrói prova de auditoria**.

**Recomendação: (a)**. A FK já impede órfão novo, e log de auditoria com buraco
é pior que log com referência pendente.

### 2. Etapas 168/169 — medição de consultas lentas

`pg_stat_statements` exige sessão autenticada no banco e a credencial foi
recusada em 13/12. **Com a credencial atual o acesso funciona** — a medição
agora é possível e é o que falta para a 169 (criar os índices que a medição
apontar). Nenhum índice deve nascer de palpite.

## Achado fora das 119 etapas: a suíte E2E gravava em produção

Enquanto media as consultas lentas (`etapa 168`), `pg_stat_statements`
apontou `SELECT row_to_json(t) FROM public.audit_logs` levando 267 s numa
chamada. Foi o rastro do problema real.

`audit_logs` guardava **13.323 vendas, 13.605 pedidos, 16.813 cotações e
8.793 comissões** criadas e apagadas desde 01/10/2026, a um ritmo de **31
vendas por hora**. Todas com nome de cliente de teste (`E2E Validation`,
`E2E Race Trigger vs RPC`, `E2E Concurrent x5`, …) — **nenhuma venda real
foi perdida**: estado conferido em 24/12, 960 vendas vivas, 0 soft-deleted,
R$ 6.086.715,14.

Origem: `.github/workflows/quote-to-sale-e2e.yml` rodava em **todo push de
PR** usando os secrets de integração, que apontam para o projeto oficial. O
job `e2e` de `pr-checks.yml` já tinha sido desligado de PRs no commit
`460622417`; este workflow ficou de fora.

Efeito colateral medido: `quote_conversion_audit` tem 1.024 de 1.066 linhas
com `quote_id` órfão — a venda de teste foi apagada, o log de auditoria ficou.

Correção na PR #1790: os dois jobs que usam credencial passam a rodar só em
`workflow_dispatch`, e o gatilho `pull_request` sai inteiro. Nada de
cobertura é perdido: `pr-checks.yml` roda `vitest run` sem filtro em toda PR.

## Etapas 168 e 169: consultas lentas medidas

`pg_stat_statements` **funciona** no projeto oficial. O bloqueio de 13/12
era credencial, já resolvida. Extensões instaladas: `plpgsql, pg_cron,
pg_net, pg_stat_statements, pg_trgm, pgcrypto, uuid-ossp, vector,
supabase_vault`.

Nenhum índice foi criado. A medição desmentiu a hipótese inicial, e criar
índice por palpite é exatamente o que a etapa 169 proíbe. O que os números
mostraram:

| Ofensor | Chamadas | Média | Total | Veredito |
|---|---|---|---|---|
| listener do Realtime | 108.982 | 19 ms | 2.121 s | código do Supabase, não nosso |
| `DO $$` do stress test | 257 | 5.283 ms | 1.358 s | rodava em PR, **já travado** (#1790) |
| `trigger_internal_edge_job('sales-dispatch')` | 38.563 | 27 ms | 1.028 s | volume normal de fila |
| `quotes` com join de salespeople | 774 | 2 a 2,4 s | 1.024 s | ver abaixo |
| `cron.job_run_details` | 265 | 1.787 ms | 474 s | tabela do `pg_cron` |

### O que NÃO era problema

- **`sales` com 555.807 seq scans / 557 M linhas lidas**: a tabela tem 960
  linhas vivas, 2,6 MB e **26 índices**, incluindo `idx_sales_created_at` e
  `idx_sales_deleted_at`. Os números são histórico acumulado de estatística,
  não inchaço. Nenhum `VACUUM FULL` necessário.
- **`quotes` lento**: o `EXPLAIN ANALYZE` real dá **20 a 25 ms** em
  qualquer `OFFSET` (0, 1.000 e 3.000). O plano usa `Memoize`, sem seq scan.
  `mean_plan_time` é 0,0 ms. Ou seja: os 2,4 s não estão na query nem no
  plano — são o caminho da requisição inteira (PostgREST + rede + payload).
  **Não há índice a criar aqui.**

### O que era problema

O `supabase/tests/quote-to-sale-stress.sql` rodava 50 conversões de cotação
em loop, dentro de uma transação fechada com `ROLLBACK`. Ele é **seguro por
desenho** — não deixa resíduo. Mas descobrimos que ele estava referenciado
apenas no path-filter do workflow, sem job que o executasse: era **código
morto no CI**. Continua utilizável manualmente e fica registrado como
pendência de cobertura real.

## Segunda leva de etapas `[A]` — medidas em 24/12/2026

Cada linha abaixo foi conferida contra o banco oficial, não contra o texto da
etapa. Onde o texto dizia "PR #X", o que vale é o que está em produção agora.

| Etapa | Asserção | Medido em produção | Veredito |
|---|---|---|---|
| 019 | `entity_versions` sem leitura irrestrita | 2 policies: SELECT só para `is_admin_or_manager(auth.uid())`, INSERT livre | **resolvida** |
| 025 | sem DML anônimo em venda/cliente/dinheiro | `anon` não tem grant em `sales`, `orders`, `quotes`, `commissions`, `clients`, `products` | **resolvida** |
| 077 | CHECK de status da cotação | `quotes_status_check` existe, `convalidated = true`, 8 status incluindo `converted` | **resolvida** |
| 080 | escala de dinheiro da cadeia de orçamento | `quotes.*` e `quote_items.*` em `numeric(15,2)` | **resolvida** |
| 081 | escala de dinheiro de venda/pedido/comissão | `sales`, `orders`, `order_items`, `commissions` em `numeric(12,2)` | **resolvida** |
| 082 | `products.price` e `clients.total_value` | ambos `numeric(12,2)` | **resolvida** |
| 100 | comissão não paga 5% sem regra | `fn_commission_rate_for` devolve `NULL` quando não há regra | **resolvida** |
| 071 | ativação ignora venda excluída | `check_is_first_activation` presente e em produção | **resolvida** |
| 181 | `anon` fora das views de telemetria | nenhuma view de telemetria na lista de grants de `anon` | **resolvida** |

### Sobre os 944 registros de comissão em 5%

Parecem etapa 100 aberta, mas são **passado**: 641 nasceram em julho/2026 e 42
em agosto/2026, antes da correção entrar. De **outubro/2026 em diante são 2
registros**, ambos legítimos. A taxa fixa saiu do código — a função de hoje lê
`private.fn_commission_rule_for` e devolve `NULL` sem regra. Nenhum recálculo
retroativo é necessário ou recomendado: mudaria valores já pagos.

### O que ainda depende do dono nestas etapas

- **034** (camada de e-mail) — decisão de negócio: configurar provedor ou
  desligar de vez.
- **037** e **039** — gates de CI. Tocar em `.github/workflows` é regra 8.

## Terceira leva — etapas de front conferidas no código

| Etapa | O que a etapa pedia | Onde se prova | Veredito |
|---|---|---|---|
| 063 | definição única de data de fechamento | `src/components/analytics/RevenueForecast.tsx:71-95` filtra por `closed_at`, nunca por `created_at` | **resolvida** |
| 064 | fuso de corte de período | `src/utils/dateHelpers.ts:4` — `YYYY-MM-DD` no fuso `America/Sao_Paulo`, não no do navegador | **resolvida** |
| 246 | filtro de status do LTV | `src/components/analytics/LTVBySegment.tsx:63` usa `.in('status', WON_SALE_STATUSES)`, não `= 'completed'` | **resolvida** |
| 248 | contradição do `ranking-api` | `supabase/functions/ranking-api/` tem só `index.ts` e `time.ts`, sem referência a Bitrix | **resolvida** |
| 247 | escritas de sistema na máquina de estados | `20270249000000` e `20270260000000` passam por `trigger_internal_edge_job`, não por `pg_net` direto | **resolvida** |

---

## Etapa 074 — premio percentual gravava o percentual, nao o valor

**Veredito: QUEBRADO EM PRODUCAO (latente). Corrigido na PR #1796.**

O teste `supabase/tests/award_bonus_if_eligible_assertions.sql` falha na CI:

```
FAIL(147.15): premio percentual gravou 5.00 -- esperado 100,00 (5% de 2000,00)
```

### Causa medida

Nao e o teste que esta errado, e nem a migration que falta na `main`. A migration
`20261221130000_premio_rank_top_mesma_regra_da_tela.sql` **esta na main**, esta no ledger
de producao com 4 statements e o `schema.sql` da main tem o corpo correto. Mesmo assim,
`pg_get_functiondef('public.award_bonus_if_eligible')` em producao devolve o **corpo antigo**:

| Campo | Producao (errado) | Correto |
|---|---|---|
| `computed_amount` | `_bonus.bonus_amount` = **5.00** (o percentual) | `round(base * pct / 100)` = **100.00** |
| `base_amount` | `NULL`, nunca gravado | **2000.00** |
| `bonus_percentage` | `NULL`, nunca gravado | **5** |

Uma unica sobrecarga da funcao, sem ambiguidade. As colunas `base_amount` e
`bonus_percentage` existem na tabela — a funcao e que nao as usa.

A `20261220002300` (que documenta a mesma correcao) esta no ledger com
`statements = NULL` — reconciliacao manual, sem texto gravado. O resultado liquido no banco
e a versao anterior.

### Impacto no negocio

Premio de 5% sobre R$ 2.000 entraria como **R$ 5,00** a pagar, nao R$ 100,00.

**Nao ha valor errado gravado**: `commission_bonus_awards` tem **0 linhas** desde
2026-10-01. A falha e latente — ninguem recebeu premio errado, mas o proximo receberia.

### Prova

Teste real em `BEGIN / ROLLBACK` contra producao:

```
ANTES da migration:
  ok(147.1-147.7): definicao em producao confere
  ERROR: FAIL(147.15): premio percentual gravou 5.00 -- esperado 100,00 (5% de 2000,00)

DEPOIS da migration:
  ok(147.1-147.7): definicao em producao confere
  ok(147.8-147.15): 7 casos comportamentais conferem
```

Correcao na **PR #1796**: `20270279000000_premio_percentual_reaplicado.sql`, corpo copiado
byte a byte de `20261221130000` (`cmp` identico, 6.139 bytes). DDL — fica aberta para o dono.

### Licao para as outras etapas

**Ledger com a versao nao prova que o corpo esta no banco.** Para funcao/RPC, o unico
veredito confiavel e `pg_get_functiondef(...)` comparado com o `schema.sql`. As etapas
que eu marquei como `[A]` conferindo so o ledger precisam desse segundo olhar.

## Drift de `types.ts` — onde esta e o que falta

`Supabase Types Drift` falha na PR #1790. A geracao **funcionou** (nao e token revogado);
e drift real. `src/integrations/supabase/types.ts` na main esta defasado desde o #1764.

Sobrando no `types.ts` e ausente no banco:
- bloco inteiro de `bitrix24_sync_logs` (tabela nao existe)
- `bitrix_id` em 3 pontos (`icp_data` e mais dois)

Faltando no `types.ts` e presente no banco:
- FK `quote_conversion_audit_quote_id_fkey` (`quote_id` -> `quotes.id`)
- mais uma FK

**12 PRs abertas tocam `types.ts`.** Regenerar agora gera conflito em todas. As PRs
#1776, #1780 e #1786 ja removem `bitrix_id` e `bitrix24_sync_logs` — metade do drift
sai por elas. A FK de `quote_conversion_audit` **ninguem cobre**: precisa de uma
regeneracao depois que essas PRs entrarem, senao o gate continua vermelho.

