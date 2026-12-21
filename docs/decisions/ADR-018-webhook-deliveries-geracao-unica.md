# ADR-018 — `webhook_deliveries` é a geração única de log de entrega de webhook

**Status:** aceito · **Data:** 2026-12-18 · **Achado:** varredura escritor-sem-leitor / leitor-sem-escritor (grupo `integracao-entrada`)

## Contexto

Existem **duas gerações** da mesma tabela de log de entrega de webhook de saída,
criadas com três meses de diferença:

| Geração | Criada em | Colunas de situação |
| --- | --- | --- |
| `webhook_logs` | `supabase/migrations/20260104143931_webhooks_system.sql:13` | `status` (texto), `attempt`, `request_body`, `response_status`, `response_body` |
| `webhook_deliveries` | `supabase/migrations/20260416180740_8f30bfcc-c013-4df1-9dd9-4c7ed8b2621e.sql:30` | `success` (boolean), `attempts`, `payload`, `response_status`, `response_body`, `duration_ms`, `next_retry_at`, `retry_exhausted`, `last_retry_at` |

Só uma tem produtor:

- **`webhook_deliveries` é escrita** por `supabase/functions/dispatch-webhook/index.ts:297`
  (`.from('webhook_deliveries').insert(deliveryRows)`) e por
  `supabase/functions/dispatch-webhook-retry/index.ts:67,112,127,193`. É lida por
  `src/hooks/useWebhooks.ts:73`, consumida em `src/components/debug/QualityReportView.tsx:19`.
- **`webhook_logs` não tem escritor nenhum** no repositório. Procurando o nome em
  `src/`, `supabase/` e `scripts/`, a única ocorrência de acesso era a *leitura*
  em `src/hooks/admin/useSaudeOperacional.ts` — nenhum `insert`, nenhuma view,
  nenhuma função de banco (em `supabase/schema.sql` ela só aparece em DDL,
  índices, RLS, policy, grants e `COMMENT`), nenhum acesso por `/rest/v1`.

O efeito para o dono: o bloco **"Webhooks de saída (entregas)"** do painel
`/admin/saude-operacional` lia `webhook_logs` e por isso ficava
**permanentemente vazio**, embora o sistema estivesse entregando webhooks e
gravando tudo em `webhook_deliveries`. O leitor nasceu assim na PR #1165
(commit `abc98dc9b`, 09/12/2026), que deu uso a tabelas órfãs e apontou para a
geração morta.

A própria migration `20261117190000_fix_403_policies_lendo_auth_users.sql:16` já
registrava que `webhook_logs` "ainda não tem leitor no front — latente", e
`docs/DEAD_TABLES.md` a classificava como "Manter (planejada)" com a hipótese de
que "o escritor pode ser gateway externo".

## Decisão

**`webhook_deliveries` é a única tabela de log de entrega de webhook de saída.**
`webhook_logs` fica declarada **superada**: nada novo escreve ou lê nela.

Não se cria produtor para `webhook_logs` nem se duplica a escrita nas duas: o
dispatcher já grava tudo o que o painel precisa, com mais informação
(`duration_ms`, controle de retry).

O `DROP` de `webhook_logs` **não** faz parte desta decisão — é dado em produção e
depende de aval do dono (AGENTS §5.8).

## Consequências

1. `src/hooks/admin/useSaudeOperacional.ts` (`useWebhooksSaida`) passa a ler
   `webhook_deliveries`. Como a tabela nova **não tem** a coluna `status` de
   texto nem `attempt`, o hook adapta: `status = success ? 'success' : 'failed'`
   e `attempt = attempts`. O contrato que a tela e
   `entregaSaidaFalhou` (`src/lib/ops/saudeOperacional.ts:369-373`) consomem fica
   igual — nenhuma regra de severidade muda, e nenhuma linha do componente
   `Saida` (`src/components/admin/saude-operacional/WebhooksTab.tsx:171-233`)
   precisou mudar.
2. O rótulo "Origem dos dados" do painel passa a citar `webhook_deliveries`.
3. `docs/DEAD_TABLES.md` deixa de classificar `webhook_logs` como "planejada"
   e passa a registrá-la como superada por `webhook_deliveries`.
4. `docs/DATA_DICTIONARY.md` listava em `webhook_logs` uma coluna
   `webhook_event_id NOT NULL` que **não existe** no schema
   (`supabase/schema.sql:5106-5116`); a linha falsa sai.

## Alternativas descartadas

- **Criar o escritor de `webhook_logs`.** Duplicaria o log de entrega em duas
  tabelas, com dois vocabulários de situação (`status` texto vs. `success`
  boolean) e sem ganho — a tabela nova é superconjunto da antiga.
- **Manter o painel como está e esperar um gateway externo.** A hipótese do
  escritor externo (`docs/DEAD_TABLES.md`) não se sustenta: quem dispara webhook
  de saída neste sistema é `dispatch-webhook`, que é deste repositório e grava em
  `webhook_deliveries`.

## Não verificado

Contagem de linhas de `webhook_logs` e `webhook_deliveries` em produção: o PAT
do Supabase desta sessão responde 401, nenhuma consulta ao banco real foi feita.
A decisão se apoia apenas no código e nas migrations do repositório.
