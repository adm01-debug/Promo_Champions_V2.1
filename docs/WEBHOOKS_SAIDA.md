# Webhooks de saída — como o receptor valida a assinatura

Toda entrega de `dispatch-webhook` leva três cabeçalhos quando o webhook tem segredo cadastrado.
O corpo enviado é sempre JSON com `event`, `data` e `timestamp`.

## Cabeçalhos

| Cabeçalho                | Conteúdo                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `X-Webhook-Event`        | nome do evento (`quote.approved`, `sale.created`, …)                                                            |
| `X-Webhook-Signature`    | **legado** — `hex(HMAC-SHA256(segredo, corpo))`. Continua sendo enviado para não quebrar integrações já feitas. |
| `X-Webhook-Timestamp`    | carimbo em **segundos** Unix do momento do envio                                                                |
| `X-Webhook-Signature-V2` | `t=<carimbo>,v1=<hex(HMAC-SHA256(segredo, carimbo + "." + corpo))>`                                             |

## Validação recomendada (receptor)

1. Ler `X-Webhook-Timestamp`; rejeitar se estiver a mais de **5 minutos** do relógio local (evita reexecução de entrega capturada).
2. Recalcular `HMAC-SHA256(segredo, <t> + "." + <corpo bruto>)` e comparar em tempo constante com o `v1` de `X-Webhook-Signature-V2`.
3. Ler o corpo **bruto** (bytes recebidos), não o resultado de um parse seguido de reserialização — a ordem das chaves muda o hash.

O mesmo formato `t=…,v1=…` é o que este sistema já aceita de provedores externos (`_shared/webhook-auth.ts`), então um receptor que valide webhooks do Resend/Svix reaproveita o código.

## Reenvio automático

Uma entrega que falha não vira perda definitiva: ela é reagendada em `webhook_deliveries.next_retry_at`
e a função `dispatch-webhook-retry` (cron a cada 5 minutos) tenta de novo.

| Regra              | Valor                                                                         |
| ------------------ | ----------------------------------------------------------------------------- |
| Tentativas máximas | 5                                                                             |
| Espera             | exponencial a partir de 60 s, teto de 30 min, com jitter de até 15 s          |
| `Retry-After`      | se o receptor responder com esse cabeçalho, ele manda (segundos ou data HTTP) |
| Esgotamento        | `retry_exhausted = true` — a linha serve de dead letter para inspeção         |

Em reenvio o cabeçalho `X-Webhook-Retry-Attempt` (2, 3, …) vem preenchido, para o receptor
distinguir retentativa de entrega nova; o primeiro envio não leva esse cabeçalho. O corpo é o mesmo payload
original, com `timestamp` atualizado. A assinatura V2 é recalculada com carimbo novo, então continua válida
pela regra dos 5 minutos.

O receptor deve ser **idempotente** pelo `event` + `data.id` — a mesma entrega pode chegar mais de uma vez.

## Rollback

A assinatura legada nunca deixou de ser enviada. Se for preciso desativar a V2, basta o receptor ignorar `X-Webhook-Signature-V2`.
