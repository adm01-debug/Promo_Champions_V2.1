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

> **Atualização de 13/12/2026 (medição oficial, seção "O que o comparador
> automático mediu"):** o `config.toml` da `main` declara **34** funções, e das
> 32 com `verify_jwt = false` **todas as que estão deployadas passam pelo
> gateway**. A contagem de "7 abertas / 21 fechadas" de 07/12 estava errada: o
> `401` do próprio handler foi confundido com `401` do gateway. O que resta de
> verdade são 2 funções declaradas e não deployadas (`csp-report`,
> `error-log-alerter`).

## Medição de 12/12/2026 — o gateway não é a autoridade

Repetida ao vivo, sem header de autorização, sobre as **30** funções que o
`config.toml` declara `verify_jwt = false`. Critério que separa gateway de
função: `{"code":"UNAUTHORIZED_NO_AUTH_HEADER"}` é o **gateway** barrando;
qualquer outro corpo é a **função** executando e decidindo sozinha.

| resposta                                                                           | significado                  | quantidade                                    |
| ---------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------- |
| `405 Method not allowed` / `400` / `500` / `503` / `200` / `401 invalid_signature` | função executou → **aberta** | 29                                            |
| `401 UNAUTHORIZED_NO_AUTH_HEADER`                                                  | gateway barrou               | 1 (`secrets-health`, que é declarada fechada) |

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

`bitrix24-oauth`: o Bitrix24 saiu do ecossistema na UI pela #931 (menu, aba de
conexões e rota), **mas a aba voltou**: a #1148 (`fe5a551`) remontou a aba
Bitrix24 em Admin → Conexões, e ela está lá hoje
(`src/pages/admin/AdminConexoesPage.tsx:12`, `:108`, `:122-123`) — regressão
registrada como D039 em `docs/auditoria/atualizacao-2026-12-14/regressoes.md:223`.
A função e o bloco `[functions.bitrix24-oauth]` seguem no
repositório (`supabase/config.toml`). **A condição desta pendência deixou de ser
hipótese: em 17/12/2026 o dono confirmou que a integração não volta — o Bitrix24
é trocado pelos outros sistemas da Promo.** Logo, remover `bitrix24-oauth` e
`bitrix24-sync` fecha uma superfície pública sem dono. Continua sendo decisão do
dono porque é deleção de código e de superfície pública (AGENTS.md §5.8), mas já
não depende de saber se a integração retorna.

As cinco que respondem 400/500 falham na validação de payload ou de assinatura
**depois** de passar pelo gateway — é o comportamento esperado para endpoint
público: recusa por conteúdo, não por credencial.

## O que o comparador automático mediu em 13/12/2026 (etapa 161)

`Edge Surface Drift` roda `scripts/check-edge-surface.mjs` contra a Management
API. Run `49050076756`, em 13/12/2026 01:39:

```text
Superficie declarada: 34 funcoes | deployadas: 182
verify_jwt: nenhuma divergencia entre config.toml e o gateway.
2 declarada(s) no repositorio sem deploy: csp-report, error-log-alerter
```

Ou seja: **o `config.toml` hoje descreve o gateway**. As 30 funções declaradas
`verify_jwt = false` são as que o gateway deixa passar; `publish-client-to-singu`
e `secrets-health` exigem JWT nos dois lados.

### A tabela de 07/12 estava errada

Aquela medição classificou como "fechada de fato" toda função que respondia
`401` sem `Authorization`. Só que o gateway responde
`{"code":"UNAUTHORIZED_NO_AUTH_HEADER"}` e **quase todo handler com auth própria
responde `{"error":"unauthorized"}`** — mesmo código HTTP, origem diferente.
Sondagem repetida em 13/12/2026 02:09 sobre as 34 declaradas: 30 passam pelo
gateway e 2 exigem JWT (`publish-client-to-singu`, `secrets-health`) — exatamente
o que o comparador reporta. As "21 fechadas" eram 401 do próprio handler.

Corolário: `401` cru **não** serve para classificar a superfície. O discriminador
é o corpo — `UNAUTHORIZED_NO_AUTH_HEADER` = gateway; qualquer outro corpo =
handler. É por isso que a verificação oficial usa a Management API, não a sonda.

### As duas dívidas que sobraram

`csp-report` e `error-log-alerter` estão **declaradas no repositório e não
deployadas** em produção (404 na sonda, e o comparador nomeia as duas).
`csp-report` é o coletor de violação de CSP (ADR-009) e `error-log-alerter` é
cron. O caminho é o Deploy Pipeline publicar as duas — não é divergência de
`verify_jwt`.

## Por que o `config.toml` não mudou

O comparador de 13/12/2026 mostra zero divergência de `verify_jwt`: não há o que
corrigir no arquivo. O que resta é deploy das duas funções acima.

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

## Verificação automática (etapa 161)

`scripts/check-edge-surface.mjs` compara, a cada dia, o `supabase/config.toml`
com o `verify_jwt` efetivo que a Management API devolve
(`GET /v1/projects/<ref>/functions`). Usa a API, e **não** sonda o endpoint com
`POST`: sonda executa o handler em produção; a API só lê a configuração.

O workflow `Edge Surface Drift` roda por agenda (`17 6 * * *`), por
`workflow_dispatch` e em PR que toque o `config.toml` ou o próprio script.

Por que **aviso** e não bloqueio: quando o comparador nasceu havia divergência
real de `verify_jwt` (etapa 160). Em 13/12/2026 ele já não acusa nenhuma, mas
segue informativo até uma semana limpa — promover a bloqueio sem essa janela é o
que produz CI vermelha sem causa. A promoção a bloqueio é o mesmo
cuidado da etapa 039: uma semana limpa primeiro — então
`workflow_dispatch` com `mode=block`, e depois fixar o default.

O relatório também lista duas dívidas que **não** são divergência de segurança,
mas importam para não perder trabalho: função declarada sem deploy (existe no
repositório e não em produção) e função deployada sem bloco no `config.toml`.

Sem `SUPABASE_ACCESS_TOKEN` o passo avisa e sai 0 — PR de fork não recebe
segredo, e credencial ausente não pode virar PR vermelha.
