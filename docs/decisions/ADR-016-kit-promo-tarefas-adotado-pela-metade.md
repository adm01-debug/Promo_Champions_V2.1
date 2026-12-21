# ADR-016: o kit `promo-tarefas` fica adotado pela metade — eventos sim, tarefas não — e nada dele é apagado

**Data:** 2026-12-18
**Status:** Aceito
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

`supabase/functions/_shared/promo-tarefas/` é um kit de integração entre os sistemas da casa (Champions, Zapp, Supply, Gifts, Design, Estoki, Departamento_Pessoal_V3). Ele tem duas metades: **eventos** (a malha de publicação/recebimento) e **tarefas** (caixa de entrada de tarefas de outro sistema).

Uma varredura desta sessão, procurando trabalho de outro agente de IA deixado pela metade, apontou quatro arquivos do kit sem nenhum consumidor em produção e sugeriu removê-los. Antes de remover qualquer coisa, o alcance real foi medido a partir das duas edge functions deployadas que usam o kit.

### O que está adotado (medido)

Só duas functions importam o kit, e ambas estão registradas em `supabase/config.toml`:

| function | config.toml | módulos do kit que importa |
|---|---|---|
| `eventos-inbox` | `:412` | `assinatura.ts`, `envelope.ts`, `eventos.ts` (`index.ts:11-13`) |
| `eventos-despachante` | `:418` | `eventos.ts` |

Seguindo os imports internos do kit, o alcance transitivo a partir dessas duas é:
`eventos.ts` → `assinatura.ts`, `contrato.ts`, `envelope.ts`, `http.ts`; `contrato.ts` → `contratos.gerado.ts`; `envelope.ts` → `http.ts`.

Ou seja, **seis** dos dez módulos rodam em produção: `eventos.ts`, `assinatura.ts`, `envelope.ts`, `http.ts`, `contrato.ts`, `contratos.gerado.ts`.

### O que não está adotado (medido)

Quatro módulos, 276 linhas, sem nenhum importador fora do próprio kit e dos próprios testes:

| arquivo | linhas | único importador | por que não roda |
|---|---|---|---|
| `api.ts` | 61 | nenhum | a edge function `tarefas-api` não existe |
| `inbox.ts` | 48 | nenhum | a edge function `tarefas-inbox` não existe |
| `banco.ts` | 43 | `api.ts:12` e `inbox.ts:14` (ambos `import type`) | chama `tarefas_processar_evento`, `tarefas_api_listar` e `tarefas_api_atualizar` (`banco.ts:3-4`), que **não existem** neste banco |
| `chaveNegocio.ts` | 124 | `chaveNegocio.test.ts:19` | nada neste repositório publica evento (ver abaixo) |

Confirmações, todas em `origin/main`:

- `git grep -n "promo-tarefas/\(api\|inbox\|banco\)" -- 'supabase/*' 'src/*' 'scripts/*'` → nenhuma ocorrência.
- `git grep -nE "function public\.tarefas_" -- 'supabase/migrations/*' 'supabase/schema.sql'` → nenhuma.
- `git grep -nE "create table[^;]*\.(tarefas|tarefa_inbox)\b" -- 'supabase/migrations/*' 'supabase/schema.sql'` → nenhuma. (A tabela `public.tasks`, que a UI usa, é outra coisa: é a tarefa interna do CRM, não a caixa de entrada entre sistemas.)
- `git grep -n "eventos_publicar" -- 'src/*' 'supabase/functions/*' 'scripts/*'` → só a assinatura em `types.ts:26708` e dois comentários. A função existe no banco (`supabase/migrations/20270101000000_promo_eventos_receptor.sql:184`) e **nenhum produtor deste repositório a chama**: quem publica hoje são os outros sistemas (ex.: `Departamento_Pessoal_V3`, citado em `contratos.gerado.ts:471-473`).

## Decisão

**Os quatro módulos ficam no repositório, sem alteração de comportamento.** Cada um recebe uma única linha de cabeçalho dizendo que está reservado e apontando para esta ADR, para que nenhuma varredura futura — de pessoa ou de agente — os apague por parecerem código morto.

**Não se constrói a metade de tarefas agora.** Adotá-la exige, no mínimo: migration com duas tabelas (`tarefas`, `tarefa_inbox`) e as três funções SQL, duas edge functions novas (`tarefas-api`, `tarefas-inbox`) com entrada no `config.toml`, um segredo HMAC novo e uma tela que leia a tabela. Isso é DDL em produção, segredo novo e decisão de arquitetura — as três classes que o `AGENTS.md §5.8` manda deixar na mão do dono.

**`chaveNegocio.ts` fica esperando o primeiro produtor deste repositório.** O módulo não tem defeito: ele não tem a quem servir, porque Champions ainda só *recebe* da malha. No dia em que algo daqui publicar, o publicador monta a chave com os construtores de `chaveNegocio.ts` (`chaveVenda`, `chaveOs`, `chavePedidoRemessa`, `chavePagamento`) em vez de concatenar texto à mão, e `conferirChaveNegocio` entra no caminho de publicação.

## Consequências

- **Prós:** nenhuma linha de trabalho de outro agente se perde; a trava de idempotência já escrita e testada continua disponível para o primeiro produtor, em vez de ser reescrita do zero; e o custo de manter 276 linhas que não executam é zero em runtime (nada as importa, nada as empacota — `supabase/functions/_shared/` só entra no bundle de quem importa).
- **Contras:** quem abrir `api.ts` ou `inbox.ts` sem ler o cabeçalho pode achar que existe uma integração de tarefas pronta e tentar plugá-la; ela responderia erro, porque as três funções SQL não existem. O cabeçalho novo é exatamente a defesa contra isso.
- **O que reabre esta decisão:** o dono pedir a integração de tarefas com outro sistema (aí a metade reservada vira ponto de partida, não trabalho do zero), ou este repositório passar a publicar evento na malha (aí `chaveNegocio.ts` sai da reserva e entra no caminho de publicação).
