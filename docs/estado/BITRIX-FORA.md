# Bitrix24 fora do ecossistema — varredura de 24/12/2026

Medição feita contra o banco de produção (`usyxfpqlsspldubptrdl`) e contra a
`main` em `f0996487d`. O que segue é o estado **medido**, não o planejado.

## 1. Banco de dados — zero vestígio

Consulta única sobre `information_schema.columns`, `information_schema.tables`,
`pg_proc`, `pg_views` e `information_schema.triggers`, tudo com
`ILIKE '%bitrix%'`:

| objeto | resultado |
| --- | --- |
| colunas com `bitrix` no nome | **0** |
| tabelas com `bitrix` no nome | **0** |
| funções com `bitrix` no corpo | **0** |
| views com `bitrix` na definição | **0** |
| triggers com `bitrix` no comando | **0** |

A tabela `bitrix24_sync_logs` foi apagada pela migration
`20270277000000_bitrix_fora_de_verdade.sql` (PR #1776), aplicada em produção.

O **valor** `bitrix24` do enum `integration_kind` ainda existe na base e sai
pela migration `20270278000000_integration_kind_sem_bitrix.sql` (PR #1780),
que aplica no merge. A coluna `integration_connections` está com 0 linhas, de
modo que a remoção do valor não quebra dado nenhum.

## 2. Agendamentos (`cron.job`) — zero chamada

81 jobs ativos lidos de `cron.job`. **Nenhum** chama Bitrix24: todos chamam
função `public.*` do próprio banco ou `trigger_internal_edge_job('<nome>')`
para uma Edge Function do projeto.

## 3. Edge Functions — zero função

`supabase/functions/` não tem nenhuma função com `bitrix` no nome. Nenhuma
função lê variável `BITRIX24_*` nem monta URL `bitrix24.*` / `/rest/`.

## 4. Código da aplicação — só texto

Restavam no código, nesta varredura:

| arquivo | o que era | ação |
| --- | --- | --- |
| `.env.example` | bloco `BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET/STATE_SECRET` | removido; um segredo vazio no exemplo vira convite a recriar a integração |
| `src/hooks/useICPData.ts` | campo `bitrix_id` na interface `ICPData` | removido; a coluna não existe mais na base |
| `supabase/functions/external-db-bridge/index.ts` | `bitrix_id` na lista de colunas expostas de `icp_data` | removido; expunha coluna inexistente |
| `src/components/settings/ApiIntegrationSettings.tsx` | placeholder `Ex: Sistema ERP, Bitrix24...` | trocado por `Singu` |

Os comentários históricos que citam Bitrix24 (`src/constants/index.ts`,
`src/hooks/usePipeline.ts`, `src/hooks/crm/client360Ganhas.ts`,
`src/hooks/deal-intelligence/useAtRiskDeals.ts`,
`src/components/analytics/LTVBySegment.tsx`, `src/hooks/useQuotes.ts`)
**ficam de propósito**: explicam por que `won` e `closed` contam como venda
ganha. Apagá-los faria alguém "limpar" esse alias e derrubar 86 vendas
(R$ 442.388,11) dos indicadores.

## 5. O que substituiu o Bitrix24

| função que era do Bitrix24 | substituto no ecossistema |
| --- | --- |
| sync de empresas e negócios | `external-db-bridge` + `publish-client-to-singu` |
| dados de ICP do cliente | tabela `icp_data`, mantida sem Bitrix |
| log de sincronização | removido junto com a integração (0 chamadas) |
| campos de negócio (`bitrix_id`, `bitrix_deal_id`) | IDs próprios (`sales.id`, `clients.id`) |

Prova de que o ICP funciona sem Bitrix: `supabase/tests/icp_nativo_sem_bitrix_assertions.sql`,
que roda no job `SQL Suites (static + remote)`.

## 6. Regra daqui para frente

Nenhuma funcionalidade nova pode depender do Bitrix24. Se alguém precisar
reintegrar, isso é decisão do dono e passa por PR, não por variável solta.
