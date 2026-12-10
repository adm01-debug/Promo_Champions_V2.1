# ADR-014: F0110 (regras de validação genéricas) e F3284 (custom objects) ficam adiados até haver caso de uso concreto

**Data:** 2026-12-10
**Status:** Aceito
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

Dois itens da auditoria consolidada 05/12 (`itens.csv`) seguem "Planejado e não iniciado" há sucessivas reverificações:

- **F0110**: "Tabela genérica de regras de validação com RLS e `updated_at`, um hook que aplique zod dinâmico nos formulários e uma tela de administração."
- **F3284**: "Metadados de objeto customizado, CRUD genérico, UI e RLS."

Nenhum dos dois nasceu de um pedido de negócio com campos, entidades ou formulário concretos — são descrições de **framework genérico** (motor de regras de validação configurável em runtime; sistema de objetos customizados estilo Salesforce). Não há, em nenhum lugar do código ou de `docs/`, uma lista de "quais formulários precisam de regra dinâmica" ou "quais entidades o dono quer poder customizar".

## Decisão

Não implementar nenhum dos dois agora. Ficam **adiados**, não descartados — a diferença de uma ADR de obsolescência (ex.: ADR-012) é que aqui não existe um motivo que torne a ideia errada; falta só o caso de uso que a justifique.

Razões, como engenharia sênior responsável pela execução (AGENTS.md §2.2, autorização do dono):

1. **Framework sem consumidor é abstração especulativa.** AGENTS.md §2.4 é explícito: "não refatore/invente abstração além do que a tarefa exige". Uma tabela de regras de validação sem nenhuma regra real para guardar, ou um CRUD de "objeto customizado" sem nenhum objeto customizado real para gerenciar, é exatamente esse caso — construir a casca sem o conteúdo é a abstração que a regra proíbe.
2. **Não atende à própria definição de "funcionalidade pronta" do projeto.** AGENTS.md §3 define pronto como "integrada ponta a ponta... sem mock, hardcode ou TODO". Uma tela de administração que gerencia zero regras e zero objetos (porque nenhum existe ainda) é, por definição, uma tela vazia — o mock seria a própria ausência de dado real, não um atalho de código.
3. **O escopo real decide o schema.** "Regra de validação genérica" pode significar um motor de regras por campo (tipo, obrigatoriedade, regex) ou algo mais rico (regra condicional entre campos, versionamento, regra por papel de usuário) — cada opção é um schema diferente. "Objeto customizado" pode significar um EAV genérico (lento, difícil de indexar) ou colunas JSONB por entidade (mais rápido, menos flexível). Decidir isso sem um caso de uso real é decidir no escuro — exatamente o tipo de trade-off de arquitetura que AGENTS.md §2.2 manda **perguntar ao dono**, não resolver sozinho.

## O que destrava

Qualquer um dos dois vira implementável no momento em que existir um pedido concreto, por exemplo:
- F0110: "o formulário de cadastro de produto precisa de uma regra configurável: campo X é obrigatório só se campo Y = Z" → aí a tabela, o hook de zod e a tela nascem com um caso real para validar contra.
- F3284: "o dono quer adicionar um campo próprio (ex.: 'código interno do fornecedor') a `products` sem precisar de migration a cada campo novo" → aí fica claro se é JSONB em `products` (mais simples, resolve o caso) ou um sistema genérico de verdade (se o pedido for "quero criar entidades inteiras novas pela UI", não só campos).

## Consequências

- **Prós:** nenhum código morto, nenhuma tela vazia, nenhum schema decidido sem necessidade real por traá:— zero retrabalho quando o caso de uso aparecer, porque a decisão de forma (EAV vs JSONB, motor de regras simples vs condicional) é tomada com o requisito em mãos, não antes.
- **Contras:** F0110 e F3284 continuam aparecendo como "não iniciado" em qualquer reverificação futura da auditoria 05/12, até o dono trazer o caso de uso ou decidir formalmente que nenhum dos dois é necessário. Isso é esperado e correto — não é um item esquecido, é um item que aguarda informação que só o dono tem.

## Reversão

Não aplicável — nenhuma migration ou código associado a esta ADR. Para reabrir, basta um pedido concreto de negócio para qualquer um dos dois itens; esta ADR não precisa ser revertida, só referenciada como contexto de por que não foi feito antes.
