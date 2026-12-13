# Superfície pública das edge functions — medição (QA-160, achado A-114)

Medido ao vivo contra `usyxfpqlsspldubptrdl.supabase.co` em **13/12/2026**, sem
header `Authorization`. Universo: **todas** as pastas de `supabase/functions/`
(exceto `_shared`), não só as declaradas no `config.toml`.

## Método — e por que `OPTIONS` não serve

    curl -s -o /dev/null -w '%{http_code}' https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/<slug>

Classificação pelo **corpo e código**, não só pelo status:

| resposta                                              | leitura                                  |
| ----------------------------------------------------- | ---------------------------------------- |
| `401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER"}`          | gateway exige JWT → **fechada**          |
| `405 method_not_allowed`, `400`, `200`, `500`, `503`  | o handler executou → **aberta**          |
| `401 {"error":"unauthorized"}` / `invalid_signature`  | **aberta**, recusada **pelo próprio código** |

**Armadilha medida:** `OPTIONS` **não** discrimina. O gateway responde `200` de
preflight mesmo em função fechada — `ai-copilot` e `get-client-ip` devolvem
`200` no `OPTIONS` e `401 UNAUTHORIZED_NO_AUTH_HEADER` no `GET`. Uma medição
feita só com `OPTIONS` conclui que tudo está aberto, e é falso. A medição de
07/12 deste documento usou `POST` sem header e por isso estava correta; a
reconferência de 09/12 não refez a medição.

## Resultado

| situação                                         | quantidade |
| ------------------------------------------------ | ---------- |
| funções no repositório                           | 182        |
| funções existentes em produção                   | 182        |
| gateway **exige JWT**                            | 80         |
| gateway **não exige JWT**                        | 102        |
| declaradas `verify_jwt = false` no `config.toml` | 102        |
| declaradas como abertas mas **fechadas**         | 0          |
| abertas e **não declaradas**                     | 0 (eram 72)|

O `config.toml` declara **30** funções antes desta etapa; a medição mostrou
**102** abertas. As **72** restantes foram declaradas nesta entrega, agrupadas
pelo tipo de credencial que o handler já exigia — nenhuma foi aberta por causa
disso, só passaram a estar descritas.

## As 72 que passaram a ser declaradas

| grupo  | quantidade | credencial conferida no handler                                    |
| ------ | ---------- | ------------------------------------------------------------------ |
| CRON   | 12         | `X-Cron-Secret` contra `public._internal_secrets`                  |
| HMAC   | 1          | assinatura HMAC do corpo (`dispatch-webhook`)                      |
| USER   | 59         | Bearer do usuário + papel/permissão no banco antes de ler payload  |

Nomes completos: ver os blocos `[functions.*]` sob o cabeçalho
`Superfície pública medida ao vivo em 13/12/2026` em `supabase/config.toml`.

## Nada está exposto sem credencial

Auditoria das 102 abertas, uma por uma, procurando guarda antes do uso do
payload:

- **101** têm guarda própria (`X-Cron-Secret`, HMAC, `X-Twilio-Signature`,
  `x-api-key`, Bearer do usuário com checagem de papel, ou token HMAC de
  descadastro/relatório embutido);
- **1** é pública por desenho: `health` — sonda de uptime, sem acesso a banco
  nem a dado de usuário (`{status, version, timestamp}`);
- ordem guarda × payload: **58 de 59** autenticam antes de ler o corpo. A
  exceção aparente é `calculate-deal-health` (`index.ts:394` lê o corpo,
  `:401` autentica) — a autenticação acontece **antes** de qualquer trabalho
  (`processOne`), e há comentário no código explicando que o branch rodava com
  `service_role` sem identidade no passado (corrigido).

## Divergências encontradas nesta medição

Nenhuma função do repositório está ausente em produção e nenhuma função
declarada aberta está fechada de fato. O que existia era **documentação
incompleta** (72 abertas sem declaração), agora corrigida — não havia
superfície exposta indevidamente.

## Como repetir a medição

```bash
U=https://usyxfpqlsspldubptrdl.supabase.co/functions/v1
ls -1 supabase/functions | grep -v '^_shared$' | grep -v '\.' > /tmp/fns.txt
cat /tmp/fns.txt | xargs -P 10 -I{} sh -c \
  'c=$(curl -s -o /tmp/o_{}.txt -w "%{http_code}" --max-time 15 "'"$U"'/{}"); \
   b=$(head -c 60 /tmp/o_{}.txt | tr -d "\n"); echo "$c {} $b"; rm -f /tmp/o_{}.txt' \
  > /tmp/med.txt
grep -c UNAUTHORIZED_NO_AUTH_HEADER /tmp/med.txt   # fechadas
```

Regra: `401` com `UNAUTHORIZED_NO_AUTH_HEADER` = fechada; qualquer outra coisa
= aberta. **Não use `OPTIONS`.**
