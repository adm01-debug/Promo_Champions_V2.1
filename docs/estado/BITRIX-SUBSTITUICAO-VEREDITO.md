# Substituição do Bitrix24 — veredito medido (24/12/2026)

O dono determinou que o Bitrix24 sai do ecossistema. A regra é dura: só
desligar uma integração depois que o substituto estiver funcionando, e nada
novo pode nascer dependendo dele.

Este documento responde uma pergunta só: **o que ainda depende do Bitrix24
hoje?** Cada afirmação abaixo foi medida no projeto oficial ou lida no código
da `main`, não no texto de algum plano.

## 1. O banco já está limpo

Varredura completa em `information_schema` e `pg_*` do projeto oficial:

| O que se procurou | Resultado |
|---|---|
| Tabelas com `bitrix` no nome | **0** |
| Colunas com `bitrix` no nome | **0** |
| Funções em `public` com `bitrix` no nome | **0** |
| Views com `bitrix` na definição | 0 |
| Linhas com `source = 'bitrix24'` em `external_seller_map`, `quote_sync_inbound_log`, `quotes_inbound` | **0** |
| Linhas em `integration_connections` (qualquer tipo) | **0** |

`bitrix24_sync_logs` — a tabela que guardava os logs de sincronização — **não
existe mais**. O histórico dela foi preservado em
`docs/arquivo/bitrix24_sync_logs_2026-12-24.json` antes de sair.

## 2. Nenhuma estrutura aceita mais o valor (remensurado em 26/12/2026)

Em 24/12 três estruturas ainda aceitavam `bitrix24` e as migrations estavam
presas em PR por serem DDL. **As três foram mergeadas e aplicadas.** Medição
de 26/12/2026 contra o projeto oficial:

| Objeto | Situação em 24/12 | Situação medida em 26/12 |
|---|---|---|
| enum `integration_kind` | `database, bitrix24, n8n, mcp, webhook, other` | `database, n8n, mcp, webhook, other` — **sem `bitrix24`** |
| `chk_external_seller_map_source_allowed` | aceitava `bitrix24` | `gift_store, promogifts, n8n, manual, api` — **sem `bitrix24`** |
| `chk_qs_inbound_log_source_allowed` | aceitava `bitrix24` | `gift_store, promogifts, manual, api, webhook, n8n, v4` — **sem `bitrix24`** |
| `chk_quotes_inbound_source_allowed` | aceitava `bitrix24` | `gift_store, manual, api, webhook, promogifts` — **sem `bitrix24`** |

Consulta usada, para poder ser repetida a qualquer momento:

```sql
-- enum
SELECT enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
 WHERE t.typname = 'integration_kind' ORDER BY e.enumsortorder;
-- CHECKs
SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
 WHERE conname IN ('chk_external_seller_map_source_allowed',
                   'chk_qs_inbound_log_source_allowed',
                   'chk_quotes_inbound_source_allowed');
```

## 3. O código não depende do Bitrix24

Das ocorrências em `src/` e `supabase/functions/`, **todas menos uma** são
comentários explicando uma decisão de negócio que continua válida:

> o Bitrix24 gravava `'closed'` como status de venda ganha. Por isso
> `WON_SALE_STATUSES` inclui `'closed'` além de `'completed'` e `'won'`.

Esse comentário **não é dependência** — é a documentação de por que o sistema
trata três status como ganho. Removê-lo faria alguém "limpar" o `'closed'` da
lista e passar a esconder vendas reais do painel. O comentário fica.

A única que era código de verdade:

| Arquivo | Problema | Situação |
|---|---|---|
| `supabase/functions/external-db-bridge/index.ts:113` | allowlist listava `icp_data.bitrix_id`, coluna que **não existe** | **corrigido na main** — a linha hoje é `'capital_social', 'client_id', 'created_at', 'grupo_nicho', 'icp_match_override', ...`, sem `bitrix_id` |

Prova do bug, medida no banco à época: `SELECT bitrix_id FROM public.icp_data`
devolvia `ERROR: column "bitrix_id" does not exist`. Das **206 colunas** da
allowlist, essa era a **única** fantasma.

## 4. Nada de novo pode depender do Bitrix24

`docs/estado/BITRIX-FORA.md` traz a varredura e a regra. O gate de workflow
(`.github/workflows/migrations-drift.yml`) já não tem nenhuma referência, e
nenhum workflow do repositório cita o CRM.

## 5. O terceiro item da lista antiga também caiu

A pendência registrada como *"`icp_match_override` fora da allowlist do bridge
— buraco adjacente"* **não existe mais**: a coluna está na allowlist da `main`
(linha 113 do `external-db-bridge/index.ts`, citada acima) e existe no banco
(`information_schema.columns` devolve 1 linha para
`public.icp_data.icp_match_override`).

## O que falta para fechar de vez

**Nada.** As três pendências que este documento listava em 24/12 — enum, três
CHECKs e a coluna do bridge — foram todas mergeadas e estão medidas como
resolvidas em 26/12/2026. O Bitrix24 não existe mais em nenhum lugar do
sistema: nem como dado, nem como valor aceito, nem como código. O que restam
são comentários históricos que documentam uma regra de negócio viva.

A guarda que impede a volta está em
`supabase/tests/bitrix_fora_do_ecossistema_assertions.sql` e
`supabase/tests/icp_nativo_sem_bitrix_assertions.sql`, ambas rodando no job
`SQL Suites`.