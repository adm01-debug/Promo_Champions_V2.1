# Branches sem PR — prova byte a byte (24/12/2026)

Regra do projeto: só se apaga branch depois de provar que o conteúdo já está na
`main` ou que ficou obsoleto. Esta nota registra a prova.

## `copilot/chore-bitrix-fora-de-verdade-241223-0100`

**Último commit:** `a9cbd3e4b` — "chore(bitrix24): tira bitrix24_sync_logs e
icp_data.bitrix_id do sistema"

**Situação: já incorporada, e melhorada**, pela branch da PR **#1776**
(`20270277000000_bitrix_fora_de_verdade.sql`), que no próprio cabeçalho diz:
*"Retoma o trabalho da branch copilot/chore-bitrix-fora-de-verdade-241223-0100
(commit a9cbd3e4b), que ficou sem PR."*

**Prova por blob (`git rev-parse`):**

| Arquivo | Blob na branch órfã | Blob na #1776 | |
|---|---|---|---|
| `src/hooks/useICPData.ts` | `39e206fde` | `39e206fde` | idêntico |
| `supabase/functions/external-db-bridge/index.ts` | `83281cb44` | `83281cb44` | idêntico |
| `.env.example` | — | — | `diff` vazio |

**`src/integrations/supabase/types.ts`:** a branch órfã tem **3 linhas a mais**
(`bitrix_id`, `bitrix_id?`, `bitrix_id?`) que a #1776 **não** tem — porque a
#1776 removeu a coluna do banco e o tipo acompanhou. A versão da #1776 é a
correta; a da branch órfã estava desatualizada.

**Conclusão:** nada a perder. A #1776 é superconjunto estrito do conteúdo útil,
e corrige dois problemas que o texto original teria criado:

1. a versão `20270273000000` já estava ocupada pela #1766;
2. a `20261230160000_auditoria_guardada_para_sempre.sql` preserva
   `bitrix24_sync_logs` dentro de `purge_old_telemetry` — o `DROP TABLE` levaria
   a função junto e a limpeza de telemetria pararia para todas as outras tabelas.

## `claude/chore-bump-simplewebauthn-server-261222-2120`

**Último commit:** `280b0679e` — bump de `@simplewebauthn/server` para 14.2.1

**Situação: obsoleta.** A `main` já está em `"@simplewebauthn/server": "14.2.1"`
e o `diff` dos quatro arquivos da branch (`deno.lock`, `package-lock.json`,
`package.json`, `supabase/functions/webauthn/index.ts`) contra a `main` sai
**vazio**. O mesmo bump entrou pela PR #1749.

## `computador_local` e `contexto`

Automação, não trabalho de agente: `computador_local` está com **0 commits** à
frente da `main`; `contexto` é a regeneração automática das fontes de contexto
(`chore(contexto): ... [skip ci]`) e não compartilha histórico com a `main`
(sem merge-base). Nada a preservar.
