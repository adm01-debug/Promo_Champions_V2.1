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

## 2. O que ainda aceita o valor (e está na #1780 + #1795)

O banco está limpo de **dado**, mas três estruturas ainda **aceitam** o valor:

| Objeto | Situação hoje | Resolvido em |
|---|---|---|
| enum `integration_kind` | `database, bitrix24, n8n, mcp, webhook, other` | #1780 |
| `chk_external_seller_map_source_allowed` | aceita `bitrix24` | #1795 |
| `chk_qs_inbound_log_source_allowed` | aceita `bitrix24` | #1795 |
| `chk_quotes_inbound_source_allowed` | aceita `bitrix24` | #1795 |

Medido em 24/12/2026: essas migrations **não estão aplicadas** — o enum ainda
devolve `bitrix24`. As duas PRs estão abertas aguardando o dono, porque DDL é
regra 8.

## 3. O código não depende do Bitrix24

Das 30 ocorrências em `src/` e 14 em `supabase/functions/`, **todas menos uma**
são comentários explicando uma decisão de negócio que continua válida:

> o Bitrix24 gravava `'closed'` como status de venda ganha. Por isso
> `WON_SALE_STATUSES` inclui `'closed'` além de `'completed'` e `'won'`.

Esse comentário **não é dependência** — é a documentação de por que o sistema
trata três status como ganho. Removê-lo faria alguém "limpar" o `'closed'` da
lista e passar a esconder vendas reais do painel. O comentário fica.

A única que era código de verdade:

| Arquivo | Problema | Situação |
|---|---|---|
| `supabase/functions/external-db-bridge/index.ts:113` | allowlist listava `icp_data.bitrix_id`, coluna que **não existe** | corrigido na #1780 / #1786 / #1776 |

Prova do bug, medida no banco: `SELECT bitrix_id FROM public.icp_data` devolve
`ERROR: column "bitrix_id" does not exist`. Das **206 colunas** da allowlist,
essa era a **única** fantasma.

## 4. Nada de novo pode depender do Bitrix24

`docs/estado/BITRIX-FORA.md` (na #1786) traz a varredura e a regra. O gate de
workflow (`.github/workflows/migrations-drift.yml`) já não tem nenhuma
referência, e nenhum workflow do repositório cita o CRM.

## O que falta para fechar de vez

1. **Mergear a #1780** — tira o valor do enum. DDL: é decisão do dono.
2. **Mergear a #1795** — tira o valor dos três CHECKs. DDL: idem.
3. **`icp_match_override` fora da allowlist do bridge** — não é dívida do
   Bitrix, é um buraco adjacente: a coluna existe e não é acessível. Registrado
   como comentário na #1780.

Depois disso, o Bitrix24 não existe mais em nenhum lugar do sistema: nem como
dado, nem como valor aceito, nem como código.
