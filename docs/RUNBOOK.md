# 🚀 Runbook Operacional — Promo Champions

## Índice

1. [Deploy](#deploy)
2. [Rollback](#rollback)
3. [Incidentes](#incidentes)
4. [Monitoramento Externo de Uptime](#monitoramento-externo-de-uptime)
5. [Troubleshooting](#troubleshooting)
6. [Alerta disparou — o que fazer](#alerta-disparou--o-que-fazer) ·
   [Cron: falhou, parado ou sem rodar](#cron-falhou-parado-ou-sem-rodar) ·
   [Runbooks por integração](runbooks/alertas-operacionais.md) ([Bitrix24](runbooks/bitrix24.md),
   [Twilio](runbooks/twilio.md), [WhatsApp/Multichannel](runbooks/whatsapp-multichannel.md),
   [N8N](runbooks/n8n.md), [Email](runbooks/email-transacional.md),
   [ElevenLabs](runbooks/elevenlabs.md), [Plantão](runbooks/on-call.md))
7. [FAQ de integrações externas](FAQ_TROUBLESHOOTING.md) ·
   [Hotfix](HOTFIX.md) · [Deploy real](DEPLOYMENT.md) ·
   [Migrations sem downtime](ZERO_DOWNTIME_MIGRATIONS.md)

---

## Alerta disparou — o que fazer

1. **Identifique o alerta pelo nome que chegou** (ex.: `cron-failure-alerter`,
   `wal-health-alert`, `edge-retry-threshold-alert`, `winloss-webhook-health-monitor`,
   `slo.burn_rate`). A tabela alerta → procedimento está em
   [runbooks/alertas-operacionais.md](runbooks/alertas-operacionais.md#runbooks-por-integração).
2. **Abra o runbook do alerta** — todos seguem diagnóstico → mitigação →
   escalação. O primeiro comando de diagnóstico costuma bastar para separar
   "falha real" de "ruído".
3. **`severity = critical`** escala sozinho para Slack (`SLACK_ALERT_WEBHOOK_URL`)
   e e-mail (`ALERT_ESCALATION_EMAIL`). Se a escalação não chegou, o problema é
   de env — ver [alertas-operacionais.md](runbooks/alertas-operacionais.md#escalação-externa).
4. **Não desligue o alerta.** Alerta silenciado sem correção volta como falha
   silenciosa; se ele é ruído de verdade, o ajuste (limiar, dedupe) é decisão do
   dono e fica no próprio runbook.

---

### Cron: falhou, parado ou sem rodar

Três sintomas diferentes, o mesmo primeiro passo: `SELECT jobid, jobname, schedule, active FROM cron.job ORDER BY jobname;`

| Sintoma                                               | Como confirmar                                                                                                                                                    | Ação                                                                                                                                                                                                                                                 |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cron falhando**                                     | `SELECT jobname, status, return_message, start_time FROM cron.job_run_details WHERE status = 'failed' ORDER BY start_time DESC LIMIT 20;`                         | Procedimento completo em [runbooks/cron-failures.md](runbooks/cron-failures.md). Causa mais comum: secret `X-Cron-Secret` fora de sincronia com `_internal_secrets.coaching_cron_secret`.                                                            |
| **Cron parado** (não existe mais ou `active = false`) | `SELECT jobname, active FROM cron.job WHERE active = false;` e comparação com a lista esperada: `SELECT jobname FROM cron.job ORDER BY 1;`                        | Reagendar pela migration dona do job — nunca por `cron.schedule` avulso no SQL editor, porque some no próximo ambiente. Os jobs operacionais nascem em `supabase/migrations/*_reconcile_operational_edge_crons.sql` e nas migrations de cada função. |
| **Cron sem rodar há mais que o intervalo**            | `SELECT jobname, MAX(start_time) AS ultimo FROM cron.job_run_details d JOIN cron.job j USING (jobid) GROUP BY 1 ORDER BY 2 NULLS FIRST;` — `NULL` ou muito antigo | Ver se o `net.http_post` chega na função: chamar a função à mão com o mesmo header e comparar. Se a chamada manual funciona, o problema é o agendamento; se não, é a função.                                                                         |

**Dead letter acumulando.** Cada fila tem a sua:

| Fila                                                                                                    | Como listar                                                                                                                               | Ação típica                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Webhook de saída                                                                                        | `SELECT webhook_id, event_type, attempts, error_message FROM webhook_deliveries WHERE success = false ORDER BY created_at DESC LIMIT 20;` | Conferir se o receptor voltou; reenviar a entrega. A partir da etapa 184 a fila se reenvia sozinha a cada 5 min e marca `retry_exhausted = true` quando desiste. |
| Callback V4                                                                                             | `SELECT * FROM v4_callback_dead_letters WHERE resolved_at IS NULL ORDER BY next_retry_at LIMIT 20;`                                       | Ver [Callback V4](#callback-v4-promo-gifts-v4) abaixo.                                                                                                           |
| Outboxes (`webhook_outbox`, `sales_outbox`, `winloss_webhook_outbox`, `supply_outbox`, `credit_outbox`) | `SELECT count(*) FROM <outbox> WHERE processed_at IS NULL OR processed_at < now() - interval '1 hour';`                                   | Outbox parada = worker não está rodando; ver o cron dono da outbox em `cron.job`.                                                                                |

**Quem recebe e quando escalar.** Falha de cron é `severity=critical`: o `cron-failure-alerter` grava notificação para os admins **e** escala para Slack (`SLACK_ALERT_WEBHOOK_URL`) e e-mail (`ALERT_ESCALATION_EMAIL` → `ADMIN_NOTIFICATION_EMAIL` → admins em `user_roles`). Job que falha sozinho e volta na execução seguinte não exige ação; job que falha **três execuções seguidas** ou cujo silêncio passa de 3× o intervalo chama o dono.

## Deploy

### Deploy Padrão (via Vercel — atualizado 2026-10-18)

1. Merge do PR na `main` via GitHub
2. Build automático é disparado
3. Preview disponível imediatamente
4. A Vercel builda e publica a `main` automaticamente (sem botão "Publish" — o deploy saiu do Lovable em out/2026)

### Validação Pré-Deploy

```bash
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run test       # vitest
npm run build      # build de produção
```

### Deploy de Edge Functions

- O deploy padrão do frontend é o build automático da Vercel na `main` — **não é
  garantido** — confirme cada function alterada com `curl` no endpoint
  (`docs/DEPLOYMENT.md` §4) e faça deploy manual via CLI se necessário
- Existem functions no repo não publicadas (ex.: `elevenlabs-stt` responde 404)

#### Secrets obrigatórios (Supabase Dashboard → Edge Functions → Secrets)

- `ALLOWED_ORIGINS` — allowlist de CORS de produção:
  `https://promochampions.com.br,https://promo-champions-v2-1.vercel.app` (2026-10-18: o domínio `championgifts.lovable.app` é legado).
  Sem ele o CORS cai no fallback `*` (só aceitável em dev).
- ~~`BITRIX24_STATE_SECRET`~~ — **não é mais obrigatório desde 17/12/2026**: o
  Bitrix24 saiu do ecossistema e é trocado pelos outros sistemas da Promo. A
  `bitrix24-oauth` continua no projeto (remover é decisão do dono, AGENTS.md
  §5.8) e sem o secret o authorize/callback falha — o que é o comportamento
  desejado enquanto a integração estiver fora.
- `coaching_cron_secret`, `anon_key`, `functions_base_url` em
  `public._internal_secrets` — usados pelos triggers/crons internos
  (`broadcast_sale_completed`, `trigger_campaign_health_alert`,
  `trigger_internal_edge_job`). Falhas ficam em `public.edge_call_failures`.

---

## Rollback

### Rollback Rápido (< 2 min)

1. Acessar **Vercel** → Deployments do projeto `promo-champions-v2-1`
2. Selecionar versão anterior estável
3. Restaurar

### Rollback de Migrations

- Migrations não são automaticamente reversíveis
- Para reverter: criar nova migration com `DROP`/`ALTER` inverso
- **NUNCA** deletar migrations existentes

---

## Incidentes

### Severidades

| Nível | Critério                            | SLA            |
| ----- | ----------------------------------- | -------------- |
| 🔴 P1 | Sistema fora do ar / Perda de dados | < 30 min       |
| 🟠 P2 | Feature crítica quebrada            | < 2 horas      |
| 🟡 P3 | Bug não-bloqueante                  | < 24 horas     |
| 🟢 P4 | Melhoria / cosmético                | Próximo sprint |

### Procedimento de Incidente

1. **Detectar** — via monitoramento, alerta ou report de usuário
2. **Classificar** — atribuir severidade (P1-P4)
3. **Comunicar** — notificar stakeholders
4. **Investigar** — logs, métricas, reproduzir
5. **Mitigar** — hotfix ou rollback
6. **Resolver** — fix definitivo com testes
7. **Post-mortem** — documentar causa raiz e ações preventivas

---

## Monitoramento Externo de Uptime

Todo monitoramento **in-app** (alertas em edge functions, tabela error_logs)
morre junto com o sistema — só um monitor externo detecta indisponibilidade
total. Usar tier gratuito de UptimeRobot, BetterStack ou Checkly.

### Monitores a cadastrar (intervalo 60s)

| Nome              | URL                                                            | Espera                                                                                                 |
| ----------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Frontend (Vercel) | `https://promo-champions-v2-1.vercel.app/`                     | HTTP 200                                                                                               |
| Supabase Auth     | `https://usyxfpqlsspldubptrdl.supabase.co/auth/v1/health`      | HTTP 200                                                                                               |
| Edge Functions    | `https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/health` | HTTP 200 com `{"status":"ok","version":...,"timestamp":...}` (function `health`, `verify_jwt = false`) |

### Alertas

- Canal **independente do app**: e-mail do responsável + canal Slack dedicado
  (webhook do provedor de uptime, não o `SLACK_WEBHOOK_URL` interno).
- Limiar: marcar DOWN após 2 falhas consecutivas (~2 min), alerta <5 min.
- Status page pública (opcional): o próprio provedor gera — link a registrar
  aqui quando criado: _pendente_.

### Verificação do monitor

Teste trimestral: pausar o deploy na Vercel ou bloquear o domínio no monitor
e confirmar que o alerta externo chega em <5 min.

### Runbook quando o externo dispara

1. Frontend DOWN + Auth UP → problema na Vercel → rollback (seção acima).
2. Auth/Functions DOWN → incidente Supabase → status.supabase.com + abrir
   ticket no dashboard.
3. Tudo DOWN → indisponibilidade de DNS/região → acionar DR_PLAN §2.2.

---

## Troubleshooting

### DB Lento

1. Verificar queries lentas: `SELECT * FROM pg_stat_activity WHERE state = 'active'`
2. Checar índices: queries sem índice? Adicionar via migration
3. Connection pool: verificar se pooler está ativo

### Edge Function Timeout

1. Verificar logs da function
2. Checar se chamadas externas (Resend, Twilio, ElevenLabs) estão respondendo — o Bitrix24 saiu do ecossistema em 17/12/2026 e não deve ser investigado
3. Implementar timeout explícito com `AbortController`

### Erro 401/403 em API

1. Token expirado? Verificar refresh token flow
2. RLS blocking? Testar query como service_role
3. Role incorreto? Verificar `user_roles` table

### `cron.job_run_details` cresce e não diminui (etapa 153)

`cleanup-stale-logs-daily` (`SELECT public.fn_cleanup_stale_logs(90)`, 03:15) **passa
verde e não encolhe o histórico do pg_cron** — não é defeito dele. O corpo da função
(`supabase/migrations/20260711153757_a957a586-...sql:8-45`) só limpa **10 tabelas do
schema `public`**, todas por `created_at < now() - 90 dias`:

`access_denied_logs`, `geo_access_logs`, `rate_limit_logs`, `email_tracking_events`,
`login_attempts`, `webhook_inbound_log`, `error_logs`, `duplicate_block_logs`,
`mfa_verification_attempts`, `page_analytics`.

`cron.job_run_details` fica no schema `cron`, é propriedade de `supabase_admin` e o role
de migration recebe `42501: must be owner of table job_run_details` — **não dá para
apagar nem indexar**. Está medido em
`supabase/migrations/20261125100000_cron_job_run_details_sem_seq_scan.sql:1-24`
(269.138 linhas / 65 MB em 22/11/2026, ~4.390 linhas/dia).

Decisão registrada: **não** tentar `DELETE FROM cron.job_run_details` (já falhou e está
documentado) e **não** aumentar a frequência dos jobs. O custo que o volume causava — seq
scan de 156 ms por job dentro de `detect_stalled_cron_jobs()` — já foi eliminado pela
tabela espelho `public.cron_job_last_run` (`20261125100000`), e o pico de contenção caiu
com o espalhamento de schedules (`20261125110000`). O volume é aceito; para reduzi-lo de
verdade só desligando jobs, o que é decisão de negócio, não de operação.

Monitorar por `public.cron_job_last_run` (barato) e não por `cron.job_run_details` (caro).

### Webhook de saída bloqueado — domínio não liberado (etapa 095)

O despachante (`supabase/functions/winloss-webhook-dispatcher/index.ts`) recusa qualquer
destino fora de `public.webhook_allowed_domains`, e a lista é **fail-CLOSED**: vazia,
todo webhook de saída é bloqueado. Isso é intencional (proteção contra SSRF) — não
"conserte" populando com `%` nem removendo o filtro.

Caminho normal: `/webhooks` → aba **Domínios Liberados** → informe o host (`api.cliente.com`)
ou o sufixo de um nível (`*.cliente.com`) e uma descrição. A tela valida o mesmo formato do
CHECK `webhook_allowed_domains_pattern_formato` antes de gravar. Só administradores leem e
alteram (policy "Admins manage webhook_allowed_domains"; `anon` sem grant).

Fallback por SQL, quando a tela não estiver acessível:

```sql
INSERT INTO public.webhook_allowed_domains (pattern, description)
VALUES ('api.cliente.com', 'Integração X — liberado em <data>');
```

Conferir:

```sql
SELECT pattern, description, created_at FROM public.webhook_allowed_domains ORDER BY pattern;
```

Domínio que aparece na coluna "Entregas Recentes" com erro de destino bloqueado: libere o
host e reprocesse a entrega pela própria tela. Liberar `*.cliente.com` também libera
`api.cliente.com`, mas **não** libera `cliente.com` nem `a.b.cliente.com` (um nível só).

### Assinatura dos webhooks de saída (etapa 185)

Todo webhook de saída assinado (`dispatch-webhook`) envia três cabeçalhos quando o webhook
tem `secret`:

| Cabeçalho                | Conteúdo                                                  | Uso                     |
| ------------------------ | --------------------------------------------------------- | ----------------------- |
| `X-Webhook-Event`        | tipo do evento                                            | roteamento              |
| `X-Webhook-Timestamp`    | epoch em segundos                                         | janela de validade      |
| `X-Webhook-Signature`    | HMAC-SHA256 **hex** do corpo bruto                        | formato antigo, mantido |
| `X-Webhook-Signature-V2` | `t=<epoch>,v1=<hex>` do HMAC de `"<epoch>.<corpo bruto>"` | formato recomendado     |

**Receptor novo (recomendado).** Recalcule `HMAC_SHA256(secret, timestamp + "." + corpo_cru)`,
compare em tempo constante com `v1` e recuse `t` com mais de **5 minutos** de diferença —
mesma fórmula e mesma janela que `supabase/functions/_shared/webhook-auth.ts` já exige de
quem envia webhooks para nós. É o que impede um POST capturado de ser reexecutado.

```python
ts, v1 = dict(part.split("=", 1) for part in header.split(","))
esperado = hmac.new(secret.encode(), f"{ts}.{raw_body}".encode(), hashlib.sha256).hexdigest()
assert hmac.compare_digest(esperado, v1)
assert abs(time.time() - int(ts)) <= 300
```

**Receptor antigo** que valida `X-Webhook-Signature` (hex do corpo puro) continua funcionando
sem mudança — o cabeçalho não foi alterado. Nada precisa ser feito, mas migrar para o V2 é o
que fecha o replay.

A assinatura é gerada em `supabase/functions/dispatch-webhook/signature.ts`; os testes
(`signature_test.ts`) calculam o HMAC de forma independente, como um receptor faria.

### Push Notifications Não Chegam

1. Verificar `push_subscriptions` table — subscription existe?
2. Verificar VAPID keys — estão configuradas nos secrets?
3. Service Worker registrado? Checar `navigator.serviceWorker.getRegistration()`

### Build Falha

```bash
npm run typecheck   # Erros de tipo
npm run lint        # Erros de lint
npm run test        # Testes quebrados
```

---

## Contatos

| Papel      | Responsável                          |
| ---------- | ------------------------------------ |
| Lead Dev   | Configurar no README                 |
| DevOps     | Vercel (automático) + Supabase Cloud |
| Suporte DB | Supabase Cloud Dashboard             |

## Callback V4 (Promo Gifts V4)

Fila de notificações do CRM para o V4 (mudanças de status de quotes, criação de pedidos).

### Como ligar

1. Publique o endpoint receptor no V4 (POST + header `x-api-key`).
2. Configure os secrets no CRM: `V4_CALLBACK_URL` e `V4_CALLBACK_API_KEY`.
3. O cron do dispatcher `notify-v4-quote-status` drena a fila automaticamente.

### Como verificar

- Painel: `/admin/v4-callbacks` (admin) — KPIs, banner de status e tabela de dead letters.
- Logs estruturados JSON no console da edge function:
  - `v4_callback_disabled` — secrets ausentes; contém `pending` (backlog).
  - `v4_callback_misconfigured` — URL inválida.
  - `v4_callback_sent` — envio OK.
  - `v4_callback_failed` — falha isolada, com `next_retry_at`.
  - `v4_callback_exhausted` — atingiu 5 tentativas; **alerta operacional**.

### Como reprocessar

- Painel `/admin/v4-callbacks`: selecione itens e use **Reprocessar** (agenda retry para agora) ou **Resetar tentativas** (zera contador). Também é possível **Arquivar** manualmente.
- Botão **Executar dispatcher** força uma rodada imediata.

---

## Quote → Sale (`fn_convert_quote_to_sale`)

### Realidade dupla das orders

Existem dois geradores de `orders` associados a um quote — quem cria depende
do status em que o quote entra:

| Status semeado     | Trigger dispara?                       | Cria order               | Prefixo                 | `orders_conversion_seq` |
| ------------------ | -------------------------------------- | ------------------------ | ----------------------- | ----------------------- |
| `draft`            | não                                    | —                        | —                       | não avança              |
| `approved`         | **sim** (`trg_convert_quote_to_order`) | order `PED-…`            | `PED-`                  | não avança              |
| `accepted` / `won` | não                                    | RPC cria via `nextval()` | `ORC-YYYYMMDD-NNNNNNNN` | **avança +1**           |

Consequência prática:

- Toda RPC `fn_convert_quote_to_sale` sobre um quote **approved** cai no
  branch de **reuso** — devolve `reused_order: true` e o `order_number`
  original criado pelo trigger. A sequence não avança.
- A RPC só executa o path novo (ORC-) quando o quote nunca esteve
  approved ou quando o trigger falhou. Em uso normal isso é raro.

### Idempotência

Chamadas repetidas para o mesmo quote:

1. **1ª chamada** — cria/reusa a order, cria `sales`, marca quote como
   `converted`, grava `audit_logs`.
2. **2ª+ chamadas** — retornam imediatamente com `idempotent: true`,
   `order_id` e `order_number` da 1ª chamada. Zero writes adicionais.
   Nenhuma nova entrada em `audit_logs`.

### Auditoria

Cada conversão bem-sucedida grava exatamente 1 linha em `audit_logs` com:

```json
{
  "action": "convert_quote_to_sale",
  "entity_type": "quote",
  "entity_id": "<quote_id>",
  "actor_id": "<auth.uid()>",
  "metadata": {
    "quote_id":     "...",
    "sale_id":      "...",
    "order_id":     "...",
    "order_number": "PED-… | ORC-…",
    "total_value":  0,
    "item_count":   0,
    "reused_order": true|false
  }
}
```

O INSERT em `audit_logs` está envolto em `EXCEPTION WHEN OTHERS THEN NULL`
para nunca abortar a conversão — se o log falhar (por exemplo, migração
alterou o schema), a venda ainda é criada. Contudo, o spec
`tests/e2e/quote-to-sale-audit-log.spec.ts` garante que o log é gravado
corretamente nos 3 caminhos (reuso, criação, idempotente).

### Códigos de erro padronizados

Todos formato `[CODIGO] mensagem`, para o front parsear com regex:

- `[NOT_AUTHENTICATED]` — sem sessão válida.
- `[QUOTE_NOT_FOUND]` — id inexistente.
- `[FORBIDDEN]` — quote não pertence ao caller (não-admin).
- `[INVALID_STATUS]` — status ≠ approved/accepted/won.
- `[INVALID_TOTAL]` — total nulo ou negativo.
- `[EMPTY_ITEMS]` — quote sem itens.
- `[TOTAL_MISMATCH]` — soma dos itens diverge de `total_value` em mais de 0.02.

Em qualquer erro, **nada** é persistido: nem sale, nem order, nem avanço
de sequence.

### Cenários de concorrência trigger × RPC

Coberto por `tests/e2e/quote-to-sale-race-trigger-vs-rpc.spec.ts` e pela
simulação psql em `/tmp/ex5.sql` (100 conversões concorrentes: 50 `won` +
50 `approved`). Invariantes verificadas:

- `count(sales) == count(quotes WHERE status='converted')`
- `count(distinct orders.quote_id) == count(orders)` (zero duplicatas)
- `orders_conversion_seq` avança exatamente `+N_won` (nunca por reuso)
- `count(audit_logs WHERE action='convert_quote_to_sale') == count(sales criadas)`
- Sob erro (`TOTAL_MISMATCH` etc.), zero orders/sales órfãs e sequence
  intacta.

Concorrência específica:

- `quote-to-sale-concurrent.spec.ts` — 2× paralelas (baseline)
- `quote-to-sale-concurrent-x5.spec.ts` — 5× paralelas no path `approved`
- `quote-to-sale-concurrent-won.spec.ts` — 5× paralelas no path `won`

### Cleanup determinístico em testes

`cleanupQuote(client, quoteId, { strict: true })` executa em ordem:
`quotes.sale_id → NULL` → `DELETE sales` → `DELETE orders` →
`DELETE quote_items` → `DELETE quotes`, com verificação pós-delete.
Necessário porque `quotes.sale_id` tem FK para `sales`, o que bloqueia
deleção direta na ordem inversa.

---

## Quote-to-Sale — Diagnóstico de Invariantes

Suíte de invariantes que DEVEM sempre ser verdadeiras em produção. Se qualquer uma falhar, seguir o playbook correspondente.

### Execução rápida

```bash
# Verificação automatizada (exit 0 = tudo OK)
bun run scripts/verify-quote-to-sale-invariants.ts

# Stress test em transação (ROLLBACK ao final — NÃO suja produção)
psql "$PGURL" -f supabase/tests/quote-to-sale-stress.sql
```

### Invariante 1 — Zero `order_number` duplicados

```sql
SELECT order_number, COUNT(*) FROM public.orders
GROUP BY order_number HAVING COUNT(*) > 1;
```

**Se falhar:** identificar a duplicata mais nova, mover itens para a mais antiga (`UPDATE order_items SET order_id = <antiga>`), depois `DELETE FROM orders WHERE id = <nova>`. Investigar log do dispatcher para descobrir se `fn_convert_quote_to_sale` foi chamada em paralelo com bypass do lock advisory.

### Invariante 2 — Zero `sales` órfãos

```sql
SELECT s.id FROM public.sales s
LEFT JOIN public.quotes q ON q.sale_id = s.id
WHERE q.id IS NULL;
```

**Se falhar:** provável falha de cleanup manual. Antes de deletar, confirmar que o `sale.id` não é referenciado por `commissions`, `sale_notifications_audit`, `follow_up_notifications`. Rodar `cleanupQuote`-equivalente manual antes do `DELETE FROM sales`.

### Invariante 3 — Zero quotes com múltiplas orders

```sql
SELECT quote_id, COUNT(*) FROM public.orders
WHERE quote_id IS NOT NULL
GROUP BY quote_id HAVING COUNT(*) > 1;
```

**Se falhar:** race trigger×RPC vazou. Escolher a order que tem `sale_id` associado (via `quotes.sale_id → sales.id → orders`), mesclar itens da outra e deletar a órfã.

### Invariante 4 — `orders_conversion_seq` monotônica

```sql
SELECT last_value FROM public.orders_conversion_seq;
SELECT MAX(SPLIT_PART(order_number,'-',3)::BIGINT)
FROM public.orders WHERE order_number LIKE 'ORC-%';
```

Sequence DEVE ser ≥ max sufixo. **Se atrás:** `SELECT setval('public.orders_conversion_seq', <max>, true)`.

### Cenários de teste cobertos (E2E)

- Reuso approved (PED-_), criação won (ORC-_)
- Concorrência x5 em ambos os paths
- Race trigger×RPC no mesmo quote
- Backfill, reenvio, audit_logs, error paths
- Contract test: cleanup FK-safe sem órfãos
