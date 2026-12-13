# Superfície pública das edge functions — medição (QA-160, achado A-114)

Medido ao vivo contra `usyxfpqlsspldubptrdl.supabase.co`, sem header de
autorização, em 07/12/2026. Uma função **aberta no gateway** responde sem JWT;
uma **fechada** responde `401 UNAUTHORIZED_NO_AUTH_HEADER`.

`supabase/config.toml` declarava `verify_jwt = false` para **28** funções na data
da medição. O estado real não bate com a declaração:

| situação                                                    | quantidade |
| ----------------------------------------------------------- | ---------- |
| declaradas `verify_jwt = false` e **realmente abertas**     | 7          |
| declaradas `verify_jwt = false` mas **fechadas** no gateway | 21         |

Ou seja: **a declaração mentirosa é na direção segura** — 21 funções que o
repositório diz abertas têm o JWT exigido pelo gateway. Ninguém está exposto
por causa delas. O problema é o inverso: quem lê o `config.toml` para decidir
o que é público não consegue, porque a lista não descreve a realidade.

> **Atualização de 09/12/2026 (reconferência no repositório, sem nova medição
> ao vivo):** o `config.toml` da `main` hoje declara **29** funções com
> `verify_jwt = false`. A 29ª, `receive-catalog-sync`, entrou depois pela #1161
> e **não foi medida** — repita a medição (seção final) antes de classificá-la.
> As contagens de 7 e 21 abaixo são as de 07/12 e não foram refeitas.

## Medição de 12/12/2026 — o gateway não é a autoridade

Repetida ao vivo, sem header de autorização, sobre as **30** funções que o
`config.toml` declara `verify_jwt = false`. Critério que separa gateway de
função: `{"code":"UNAUTHORIZED_NO_AUTH_HEADER"}` é o **gateway** barrando;
qualquer outro corpo é a **função** executando e decidindo sozinha.

| resposta | significado | quantidade |
| -------- | ----------- | ---------- |
| `405 Method not allowed` / `400` / `500` / `503` / `200` / `401 invalid_signature` | função executou → **aberta** | 29 |
| `401 UNAUTHORIZED_NO_AUTH_HEADER` | gateway barrou | 1 (`secrets-health`, que é declarada fechada) |

A conclusão de 07/12 ("21 declaradas abertas estão fechadas no gateway") **não se
reproduz**: hoje as 29 declaradas abertas respondem de dentro da função. E o
inverso também acontece — `generate-coaching-actions`, **declarada
`verify_jwt = true`**, responde `Method not allowed` sem autorização. Ou seja:
o `verify_jwt` do `config.toml` não descreve o gateway em nenhuma direção, e
ler o arquivo para decidir o que é público engana.

O que sustenta a segurança, então, é a **credencial própria de cada função** —
conferida uma a uma em 12/12/2026: 27 das 29 validam algo (HMAC
`x-webhook-signature`, `X-Cron-Secret` contra `_internal_secrets`, token de
embed, `verifyUnsubscribeToken`, `X-Twilio-Signature`, `validateToken`,
`getUser`), e as 2 restantes são públicas por desenho (`health`, `log-web-vitals`).

Consequência para a etapa 160: **não há o que alinhar no `config.toml`** — mudar
`verify_jwt` ali não muda o comportamento do gateway. O alinhamento correto é
declarar a verdade onde ela é verificável, e isso é a guarda da etapa 161.

## Guarda da etapa 161

`scripts/check-edge-public-surface.mjs` (`npm run check:superficie-edge`) roda em
toda PR e reprova quando:

1. uma função aberta não valida credencial própria no `index.ts`;
2. uma função aberta está sem credencial e sem justificativa escrita em
   `ALLOWLIST`;
3. uma entrada de `ALLOWLIST` virou obsoleta (a função deixou de ser aberta);
4. o `index.ts` de uma função aberta não existe.

Avisa (sem reprovar) quando o nome de uma função sugere webhook externo e ela não
está declarada aberta nem registrada como interna em `INTERNAS_POR_DESENHO` —
o caso que gerou o falso positivo desta auditoria.

## Funções realmente abertas no gateway

| função                  | resposta sem JWT | por que é aberta                                 |
| ----------------------- | ---------------- | ------------------------------------------------ |
| `health`                | 200              | sonda de disponibilidade                         |
| `log-web-vitals`        | 200              | telemetria de front, sem dado sensível           |
| `email-unsubscribe`     | 400              | link de e-mail; o token vai na query             |
| `report-embed-public`   | 400              | relatório embutido por token                     |
| `twilio-call-status`    | 400              | callback do Twilio (`X-Twilio-Signature` valida) |
| `receive-quote-webhook` | 500              | webhook de parceiro; assinatura HMAC no corpo    |
| `bitrix24-oauth`        | 500              | callback OAuth; o estado vem do provedor         |

`bitrix24-oauth`: o Bitrix24 saiu do ecossistema na UI (#931: menu, aba de
conexões e rota), mas a função e o bloco `[functions.bitrix24-oauth]` seguem no
repositório (`supabase/config.toml`). Se a integração não volta, remover a
função fecha uma superfície pública sem dono; a decisão é do dono.

As cinco que respondem 400/500 falham na validação de payload ou de assinatura
**depois** de passar pelo gateway — é o comportamento esperado para endpoint
público: recusa por conteúdo, não por credencial.

## Funções declaradas abertas e fechadas de fato

`campaign-health-alert`, `check-v4-callback-alerts`, `credit-dispatch`,
`cron-failure-alerter`, `deal-risk-digest`, `detect-client-churn-alerts`,
`edge-retry-threshold-alert`, `email-bulk-retry`,
`generate-urgent-client-tasks`, `inbound-email-webhook`,
`multichannel-status-webhook`, `notify-v4-quote-status`,
`process-call-recording-ingest`, `receive-credit-decision`,
`receive-design-sync`, `receive-quote-sync`, `supply-dispatch`,
`twilio-call-twiml`, `webhook-outbox-drain`, `whatsapp-inbound-webhook`,
`ranking-api` (403).

Estas são chamadas por cron interno ou por gateway de parceiro que carrega
`Authorization`, por isso funcionam mesmo com o gateway exigindo JWT.

## Por que não muda o `config.toml` nesta etapa

Corrigir as 21 exige confirmar, uma a uma, **quem** chama cada função — um
cron que perde o header de repente quebra. A medição acima é o insumo; a
decisão fica com o dono, porque altera a superfície pública.

O que **já está provado** e não muda comportamento: nenhuma das 28 está
exposta além do que se esperava. As realmente abertas são 7, todas com defesa
própria (assinatura, token na query ou dado público).

## Como repetir a medição

```bash
while read -r f; do
  printf '%s %s\n' "$f" "$(curl -s -m 12 -o /dev/null -w '%{http_code}' \
    -X POST "https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/$f" \
    -H 'Content-Type: application/json' -d '{}')"
done < lista-de-funcoes.txt
```

`401`/`403` = gateway fechado. Qualquer outro código = aberto (o handler
respondeu). Rodar depois de qualquer deploy que mexa em `config.toml`.
