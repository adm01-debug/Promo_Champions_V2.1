# SEC-08 · Auditoria de uso de `SUPABASE_SERVICE_ROLE_KEY`

**Data:** 2026-07-11  
**Escopo:** ~140 edge functions em `supabase/functions/`  
**Objetivo:** eliminar uso de `service_role` onde uma chamada em nome do usuário (RLS-aware) já resolve.

## Padrão a seguir

Use `supabase/functions/_shared/auth-client.ts`:

```ts
import { getUserClient, getServiceClient, requireAdmin } from "../_shared/auth-client.ts";

// Caminho preferido (RLS aplicada)
const ctx = await getUserClient(req);
const { data } = await ctx.client.from("quotes").select("*").eq("user_id", ctx.userId);

// Bypass legítimo — SEMPRE com string de justificativa
const admin = getServiceClient("insert into audit table user cannot write directly");
await admin.from("access_denied_logs").insert({ ... });
```

`getServiceClient` rejeita chamadas sem uma `reason` de pelo menos 10 caracteres para forçar documentação.

## Categorização das ~122 funções que usam `service_role`

### Legítimo (mantém service_role) — ~35 funções

- Jobs pg_cron: `check-quote-expiration`, `challenge-expiration-alerts`, `csat-ces-trigger`, `rotate-daily-challenges`, `qbr-scheduler`, `scheduled-reports-runner`, `check-v4-callback-alerts`, `wal-health-alert`, `refresh-stage-baselines`, `recompute-stage-baselines`, `snapshot-forecast`, `compute-forecast-accuracy`, `engagement-score-recompute`, `email-engagement-scorer`
- Dedupe/idempotência: `winloss-webhook-dispatcher`, `winloss-webhook-replay*`, `dispatch-webhook`, `receive-quote-sync`
- Escrita em tabelas de auditoria/analytics restritas: `notify-quote-conversion`, `log-web-vitals`, `page-analytics-writer`, `stress-test-contracts`, `simulate-load`
- Webhooks inbound sem sessão: `inbound-email-webhook`, `twilio-call-status`, `multichannel-status-webhook`

### Refatorar para `getUserClient` — ~50 funções (priorizar)

Funções que fazem operações SOMENTE em dados do próprio usuário e hoje bypassam RLS sem necessidade:

- `enrich-lead`, `analyze-call`, `analyze-conversation`, `deal-probability`, `behavioral-analysis`
- `coaching-intelligence`, `coaching-impact-summary`, `generate-loss-coaching`
- `customer-success-hub`, `customer-success-360`, `expansion-detector`, `renewal-automation`
- `dialer-queue-builder`, `auto-enroll-cadence`, `process-cadence-tasks`, `sequence-enroll`, `sequence-record-reply`, `sequence-ab-promote`
- `deal-committee-*`, `calculate-committee-coverage`, `qbr-generator`
- `revenue-intelligence`, `revenue-forecast`, `demand-forecast`
- `elevenlabs-voice`, `elevenlabs-tts`, `elevenlabs-stt` (usam chave externa, não precisam de service_role)

### Onda 1 — canário ligado nas funções (2026-12-09)

Quatro funções já consultam `usaClientDoUsuario(FUNCTION_NAME, Deno.env.toObject())`
e trocam o bypass por `caller.client` quando a flag está ligada. A autorização
(`getUserClient` + `is_admin_or_manager`) continua acontecendo antes, então ligar
a flag só aumenta a restrição:

| Função                 | Flag                                   |
| ---------------------- | -------------------------------------- |
| `customer-success-hub` | `USE_USER_CLIENT_CUSTOMER_SUCCESS_HUB` |
| `customer-success-360` | `USE_USER_CLIENT_CUSTOMER_SUCCESS_360` |
| `auto-enroll-cadence`  | `USE_USER_CLIENT_AUTO_ENROLL_CADENCE`  |
| `demand-forecast`      | `USE_USER_CLIENT_DEMAND_FORECAST`      |

As demais da lista continuam no `getServiceClient`, agora com o motivo declarado
(e é esse motivo que a próxima função precisa revisitar para saber se a flag é
segura). `enrich-lead`, `analyze-call`, `deal-probability`,
`generate-loss-coaching`, `process-cadence-tasks`, `sequence-record-reply`,
`calculate-committee-coverage`, `revenue-intelligence` e as três
`elevenlabs-*` já não usam `getServiceClient` — refatoração concluída. `analyze-conversation`, `coaching-impact-summary` e
`sequence-enroll` não têm caminho de dados que precise de bypass.

### Migração — Playbook

Para cada função da lista "Refatorar":

1. Trocar `createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)` por `await getUserClient(req)`.
2. Substituir queries que dependem de `service_role` por versões que usem `ctx.userId` ou RPCs `SECURITY DEFINER` já existentes.
3. Se a função escreve em tabela de auditoria que o usuário não pode tocar, criar RPC `SECURITY DEFINER` com guard interno (padrão `fn_record_conversion_attempt`).
4. Adicionar teste Deno mínimo cobrindo 401 sem token + 403 quando dado é de outro usuário.

## Riscos e mitigação

- **Risco:** função quebrar em produção após remover service_role. **Mitigação:** deploy em canário via feature-flag `USE_USER_CLIENT_${FN_NAME}`; rollback trivial.

  O canário está implementado em `supabase/functions/_shared/auth-client-canary.ts`
  (decisão da flag) e ligado em `getServiceClient` (`auth-client.ts`), que passa a
  escrever um `console.warn` `[SEC-08] canario ligado para <função>` sempre que a
  flag estiver ativa — é o sinal para não deixar a flag esquecida.

  Liga e desliga sem deploy de código:

  ```bash
  supabase secrets set USE_USER_CLIENT_ENRICH_LEAD=true   # liga o canário
  supabase secrets unset USE_USER_CLIENT_ENRICH_LEAD      # volta ao service_role
  ```

  A flag é por função (normaliza hífen/ponto para `_`) e não vaza entre funções
  com prefixo parecido — coberto por `auth-client-canary_test.ts`. Só `1`,
  `true`, `on` e `yes` ligam; qualquer outro valor mantém o comportamento atual,
  porque o default seguro é não mudar produção.

- **Risco:** RLS policy insuficiente cobre o caso. **Mitigação:** rodar `supabase/tests/rls_test_suite.sql` antes/depois.

## Rastreio

| Fase                                                                        | Status                                    | Data       |
| --------------------------------------------------------------------------- | ----------------------------------------- | ---------- |
| Helper `_shared/auth-client.ts`                                             | ✅                                        | 2026-07-11 |
| Documentação (este arquivo)                                                 | ✅                                        | 2026-07-11 |
| Migração das 50 funções priorizadas                                         | ⏳ onda 1 ligada em 4 funções             | 2026-12-09 |
| Canário `USE_USER_CLIENT_${FN_NAME}`                                        | ✅ `auth-client-canary.ts`                | 2026-12-08 |
| Rejeição CI se `SUPABASE_SERVICE_ROLE_KEY` for usado sem `getServiceClient` | ✅ `scripts/check-service-role-usage.mjs` | 2026-12-08 |
