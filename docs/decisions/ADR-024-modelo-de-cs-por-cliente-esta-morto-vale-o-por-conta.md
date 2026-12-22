# ADR-024: o modelo de Customer Success "por cliente" está morto — vale o "por conta"

**Data:** 2026-12-18
**Status:** Aceito
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

O CRM tem **dois modelos de Customer Success rodando em paralelo**, criados em momentos diferentes e nunca reconciliados:

| assunto | modelo antigo, por **cliente** | modelo vivo, por **conta** |
|---|---|---|
| renovação de contrato | `public.client_renewals` | `public.renewals` |
| ticket de suporte | `public.cs_tickets` | `public.support_tickets` |

As duas tabelas da coluna do meio nasceram juntas, na migration `20260513175936_7ba0ca9a-0007-4c14-89c3-01228fd1e6c9.sql`, e têm o mesmo defeito: **leitor sem escritor**. Nada no repositório jamais gravou nelas — nem front, nem edge function, nem trigger, nem `INSERT` de migration.

A prova mais forte de que a escrita nunca chegou a ser desenhada está na própria RLS: as duas só receberam policy de `SELECT`.

- `client_renewals`: `"Client renewals scoped visibility"`, `FOR SELECT` (`supabase/schema.sql`), e na migration de origem (`:17-44`) idem.
- `cs_tickets`: `"CS tickets scoped visibility"`, `FOR SELECT` (`supabase/schema.sql`), e na migration de origem (`:2-14` e `:52`) idem.

Sem policy de `INSERT`/`UPDATE`, nem um usuário autenticado consegue gravar nelas. Não é uma ponta solta: é uma tabela que nunca teve produtor possível.

Em `cs_tickets` o comentário `-- ID do Zendesk/Intercom/etc` (migration de origem, `:5`) mostra qual era a intenção — um helpdesk externo. O helpdesk **foi** plugado, mas na outra tabela: `supabase/functions/helpdesk-sync/index.ts:244` grava em `public.support_tickets`.

### O modelo por conta, esse sim, tem produtor e consumidor

- **Renovação:** `supabase/functions/renewal-automation/index.ts:71` chama a RPC `detect_renewal_risks` e lê o resultado em `:77`; `public.renewals` é consumida por `supabase/functions/customer-success-360/index.ts:70` e renderizada em `src/components/customer-success/CS360Tabs.tsx:203-216`.
- **Suporte:** `supabase/functions/helpdesk-sync/index.ts:218-244` escreve em `public.support_tickets`, lida por `customer-success-360/index.ts:69` e pela `customer-success-hub/index.ts` no fator "Suporte" (`customer-success-hub/fator-suporte.ts:2-9`, cujo comentário `:9` já registrava que a fonte certa é `support_tickets`).

## Decisão

1. **`public.client_renewals` e `public.cs_tickets` ficam declaradas mortas.** Nenhum código novo lê ou escreve nelas.
2. **As duas abas de `/health-score` passam a ler o modelo vivo**: `RenewalView` → `public.renewals`, `SupportTicketsView` → `public.support_tickets` (`src/pages/ClientHealthScore.tsx`). O vínculo exibido deixa de ser `clients(name)` e passa a ser `accounts(name)`, porque é essa a chave das tabelas vivas.
3. **Não se cria produtor para as tabelas mortas.** Um segundo sincronizador de helpdesk, ou um segundo detector de risco de renovação, duplicaria integração para alimentar um modelo paralelo com o mesmo dado.
4. **As tabelas não são removidas nesta decisão.** `DROP TABLE` em produção é decisão do dono (AGENTS.md §5.8) e exige conferir se há linha gravada à mão por fora do repositório. Ficam marcadas aqui; a remoção, se vier, é uma PR própria.

## Consequências

- O dono passa a ver dado real nas abas "Renovações" e "Suporte" de `/health-score`, que antes estavam vazias por construção e continuariam vazias para sempre.
- As abas mostram **conta**, não cliente. É uma mudança do que a tela significa, não só de onde ela lê: a mesma granularidade que o Customer Success 360 já usa.
- Os rótulos de status são reaproveitados de `src/components/customer-success/cs360Helpers.ts` (`RENEWAL_STATUS_LABEL`, `TICKET_STATUS_LABEL`, `daysUntil`), então as duas telas falam a mesma língua em vez de inventarem dicionários concorrentes.
- Campos que só existiam no modelo morto somem da tela porque não têm equivalente no vivo: `probability` e `risk_level` de `client_renewals` dão lugar a `status` (enum `renewal_status`) e à distância até `renewal_date`; `renewal_value` vira `contract_value`.

## Pendente de verificação no banco

O PAT do Supabase desta sessão responde 401, então **não foi verificado em produção** se `client_renewals` ou `cs_tickets` têm alguma linha gravada por fora do repositório (console do Supabase, carga manual). A afirmação "zero escritores" é sobre o **código**, e é completa para ele. Antes de qualquer `DROP`, conferir:

```sql
SELECT count(*) FROM public.client_renewals;
SELECT count(*) FROM public.cs_tickets;
```

## Fora do escopo desta ADR

`public.product_usage` (aba "Uso" da mesma tela, `src/pages/ClientHealthScore.tsx`) tem exatamente a mesma doença: leitor único, zero escritores, enquanto o vivo é `product_usage_summary` (`supabase/functions/customer-success-360/index.ts:71`). É a terceira aba de `/health-score` e deveria entrar na mesma decisão, em PR própria — não foi tocada aqui porque está fora do grupo de tabelas desta tarefa.
