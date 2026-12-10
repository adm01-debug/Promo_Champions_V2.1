# ADR-013: `sales.client_id` mantém `ON DELETE SET NULL`

**Data:** 2026-12-10
**Status:** Aceito
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

F4293 (auditoria consolidada 05/12, `itens.csv`): a FK `sales_client_id_fkey` está em produção como `ON DELETE SET NULL` (`pg_constraint.confdeltype = 'n'`) e nenhuma ADR documentava essa escolha — o item pedia decidir entre `RESTRICT`/`SET NULL` e registrar.

Evidência coletada nesta sessão (`supabase/schema.sql`, sem acesso a produção — PAT do Supabase inválido):

- `supabase/schema.sql:36179`: `FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL`.
- `supabase/schema.sql` (criação de `sales`): `client_id uuid` — nullable, sem `NOT NULL`, consistente com `SET NULL` ser um valor válido.
- `sales` guarda `client_name` como coluna própria (texto), independente de `client_id` — o registro da venda preserva o nome do cliente no momento da venda mesmo que o vínculo com `clients` se perca.
- Único caminho de código que hoje executa `DELETE FROM public.clients` é a função de merge de duplicados (`supabase/schema.sql:~18500`) — e ela **reatribui `sales.client_id` para o `target_id` antes de deletar o duplicado** (`UPDATE public.sales SET client_id = target_id WHERE client_id = dup_id`), assim como faz para `tasks`, `activities`, `notes` e mais uma dezena de tabelas. Ou seja: na prática, o `ON DELETE SET NULL` da FK **não é exercitado** pelo fluxo de negócio existente — ele é uma rede de segurança para qualquer outro caminho de exclusão (operação manual via SQL, função futura) que não passe por esse merge.
- `src/hooks/useProductRecommendations.ts:23` já trata `client_id` como possivelmente nulo (`.not('client_id', 'is', null)`) — o código consumidor já é defensivo.

## Decisão

Manter `ON DELETE SET NULL` em `sales.client_id → clients(id)`. Não migrar para `RESTRICT` nem para `CASCADE`.

- **Por que não `RESTRICT`**: bloquearia qualquer exclusão de cliente (inclusive um hard delete legítimo fora do fluxo de merge, ex.: operação administrativa pontual) enquanto existir qualquer venda vinculada — e vendas são praticamente permanentes (histórico financeiro), então `RESTRICT` equivaleria a proibir a exclusão de cliente para sempre.
- **Por que não `CASCADE`**: deletar o cliente apagaria a venda inteira — perda de registro financeiro/fiscal. Nunca é a ação correta para esta relação.
- **Por que `SET NULL` está certo**: a venda é o registro de valor (receita, comissão, histórico); o vínculo com `clients` é contexto, não a entidade principal. Perder a referência (`client_id = NULL`) sem perder a linha é o comportamento correto, e `client_name` (coluna própria, não derivada da FK) continua mostrando de quem era a venda mesmo depois.

## Consequências

- **Prós:** nenhuma venda é perdida ou bloqueada por causa do ciclo de vida de `clients`; o fluxo de merge de duplicados já não depende dessa ação (reatribui antes de deletar), então esta FK é puramente uma rede de segurança — manter `SET NULL` custa zero no caminho feliz.
- **Contras:** se algum hard delete de cliente ocorrer fora do fluxo de merge, vendas daquele cliente ficam com `client_id = NULL` e dependem de `client_name` para contexto humano; qualquer relatório/hook novo que faça `JOIN` ou filtro assumindo `client_id` sempre preenchido deve tratar `NULL` explicitamente (seguir o padrão já usado em `useProductRecommendations.ts`).
- Nenhuma mudança de schema necessária — a FK já está correta em produção; esta ADR só torna a decisão rastreável.

## Reversão

Não aplicável — nenhuma migration associada a esta ADR (decisão documental sobre o estado já existente).
