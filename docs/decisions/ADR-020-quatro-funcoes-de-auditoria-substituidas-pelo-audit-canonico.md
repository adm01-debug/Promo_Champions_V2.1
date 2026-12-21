# ADR-020: as quatro funções de auditoria sem trigger foram substituídas de propósito pelo audit canônico — e nenhuma delas é apagada

**Data:** 2026-12-18
**Status:** Aceito
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

Uma varredura desta sessão nas 471 funções de `public` achou 121 com `RETURNS trigger`, das quais 16 não estão ligadas a nenhum `CREATE TRIGGER`. Quatro são de auditoria:

- `public.audit_trigger()` — `supabase/schema.sql:12442`
- `public.audit_trigger_func()` — `supabase/schema.sql:12399`
- `public.log_audit()` — `supabase/schema.sql:22344`
- `public.log_audit_event()` (sobrecarga **sem argumentos**, `RETURNS trigger`) — `supabase/schema.sql:22318`

A pergunta a responder era séria: se alguma delas registrasse em tabela ou coluna que o mecanismo de hoje não registra, isso seria **perda de trilha de auditoria** — e exigiria religar o trigger, não documentar. A conclusão, medida, é que não há perda. Este ADR registra a medição para que a próxima varredura não refaça o trabalho nem apague nada por engano.

### As quatro escrevem no mesmo destino, e são as únicas que escrevem nele

As **seis** únicas ocorrências de `INSERT INTO audit_log` (singular) em `supabase/schema.sql` — linhas `12418`, `12425`, `12432`, `12449`, `22325`, `22350` — estão todas dentro dessas quatro funções. Nenhum outro objeto do banco escreve em `public.audit_log`.

Esse destino foi aposentado de propósito pelo pacote canônico de auditoria:

- os dados de `public.audit_log` foram copiados para `public.audit_logs` (plural) — `supabase/migrations/20261001193100_audit_log_canonical.sql:100-115`;
- a tabela antiga ficou congelada como somente-leitura, com motivo escrito — mesma migration, `:49-51` (não é dropada "para não perder auditoria histórica nem quebrar consumidores desconhecidos") e `COMMENT` em `:117`, já presente no retrato de produção (`supabase/schema.sql:33103`);
- as quatro funções foram marcadas como `superseded` — mesma migration, `:124-135`, também já em produção: `supabase/schema.sql:37654` (`audit_trigger`), `:37655` (`audit_trigger_func`), `:37713` (`log_audit`), `:37714` (`log_audit_event`);
- os triggers `audit_*` legados foram removidos das tabelas de negócio e trocados por um único trigger canônico — mesma migration, `:259-294`, com o motivo escrito em `:257-259`: escreviam "na tabela superseded e/ou em colunas inexistentes como changes/reason — quebravam o soft delete".

### Por que duas das quatro nem poderiam gravar: a corrida do `CREATE TABLE IF NOT EXISTS`

Cada uma das quatro nasceu junto com a **sua própria** definição de `public.audit_log`, e as quatro usaram `CREATE TABLE IF NOT EXISTS`. Só a primeira a rodar criou a tabela de verdade; as outras três viraram no-op e deixaram funções apontando para colunas que nunca existiram.

| migration que a criou | colunas que a `CREATE TABLE` declarava | função irmã |
|---|---|---|
| `20250102000001_audit_log.sql:1-10` | `table_name, record_id, action, old_data, new_data, user_id` | `log_audit()` |
| `20260104143930_audit_trail.sql:2-13` | `action, resource_type, resource_id, old_data, new_data` | `log_audit_event()` (trigger) |
| `20260104200100_audit_trail_complete.sql:2-13` | `action, table_name, record_id, **old_values, new_values**` | `audit_trigger()` |
| `20260105000002_audit_trail.sql:7-18` | `action, table_name, record_id, **old_values, new_values**` | `audit_trigger_func()` |

A que venceu foi a mais antiga, `20250102000001`: o retrato de produção (`supabase/schema.sql:490-498`) tem exatamente as colunas dela — `table_name, record_id, action, old_data, new_data, user_id, created_at`, e **não** tem `old_values`, `new_values`, `resource_type` nem `resource_id`.

Consequência direta, lendo os corpos no retrato de produção:

- `audit_trigger()` insere `old_values`/`new_values` (`supabase/schema.sql:12449-12457`) → falharia hoje; a tabela não tem essas colunas.
- `log_audit_event()` (trigger) insere `resource_type`/`resource_id` (`supabase/schema.sql:22325-22331`) → idem.
- `audit_trigger_func()` insere `old_data`/`new_data` (`supabase/schema.sql:12418`, `:12425`, `:12432`) → compatível; era a versão que de fato funcionava.
- `log_audit()` insere as mesmas seis colunas (`supabase/schema.sql:22350`) → compatível.

### Classificação

| função | classe | por quê |
|---|---|---|
| `audit_trigger()` | **A** — substituída de propósito | listada em `20261001193100_audit_log_canonical.sql:6` entre as definições concorrentes substituídas; estava ligada a `clients`/`deals`/`users`/`activities` em `20260104200100_audit_trail_complete.sql:44-58`, triggers removidos pelo loop de `20261001193100:263-294`. Além disso cita colunas inexistentes (acima). |
| `audit_trigger_func()` | **A** — substituída de propósito | listada em `20261001193100:7`; estava ligada a `deals`/`clients`/`users`/`activities` em `20260105000002_audit_trail.sql:118-136`, todos removidos pelo mesmo loop. Detalhe de qualidade: declara `excluded_cols` e o preenche a partir de `TG_ARGV[0]` (`supabase/schema.sql:12408` e `:12411`), e **nunca lê a variável** no resto do corpo (as duas linhas são as únicas ocorrências do nome no arquivo inteiro) — a "exclusão de colunas" que o nome promete nunca existiu. |
| `log_audit()` | **C** — duplicata morta | mesmo destino e mesmas seis colunas de `audit_trigger_func()` (`supabase/schema.sql:22350` vs `:12418`). Diferenças: usa `row_to_json` em vez de `to_jsonb`, e **não** é `SECURITY DEFINER` (`:22344-22347`, contra `:12402`). Como `public.audit_log` tem RLS ligada (`supabase/schema.sql:29304`) com políticas **apenas de SELECT** (`:29810-29811`, nenhuma de INSERT), se ela fosse religada hoje o INSERT seria recusado pela RLS para `authenticated`. |
| `log_audit_event()` (trigger, sem args) | **A** — substituída de propósito | listada em `20261001193100:5`; cita colunas inexistentes (acima). **Não confundir com a sobrecarga viva de 5 argumentos** (ver armadilha abaixo). |

### Quem faz o trabalho hoje

- **Trigger de linha:** `public.audit_log_row_change()` (`supabase/schema.sql:12301-12356`), via o trigger `audit_business_changes` em 13 tabelas (`supabase/schema.sql:28941-28954`). Grava em `public.audit_logs` um **super-conjunto** do que as quatro gravavam: além de `table_name`, `record_id`, `action`, `old_data`, `new_data`, acrescenta `actor_email`, `request_id`, `entity_type`, `entity_id`, `changes` e sanitização de dados sensíveis por `public.audit_scrub()` (`:12329-12331`).
- **Registro explícito pelo app:** a sobrecarga viva `public.log_audit_event(text, text, text, jsonb, jsonb)` (`supabase/schema.sql:22282-22316`), recriada pela própria migration canônica (`20261001193100:304-344`), que também grava em `audit_logs` com `audit_scrub` (`:22310`).
- `public.audit_scrub(jsonb)` (`supabase/schema.sql:12358`) **não** é função de trigger e **não** está solta: é o utilitário de redação chamado pelos dois caminhos vivos acima.

Não existe, portanto, tabela nem coluna órfã: tudo o que as quatro escreviam, o caminho de hoje escreve — com mais campos.

## Decisão

**Nenhuma das quatro é apagada, e nenhuma migration nova é aberta.**

1. **Sem DROP.** A própria migration canônica justifica mantê-las (`20261001193100:120-121`): "não removidos porque podem existir definições com assinaturas distintas em ambientes divergentes". Dropar aqui seria assumir que todo ambiente é igual ao retrato.
2. **Sem `COMMENT ON FUNCTION` novo.** Os quatro comentários de `superseded` **já estão em produção** (`supabase/schema.sql:37654`, `:37655`, `:37713`, `:37714`). Abrir migration só para reescrever o mesmo texto seria DDL em produção sem ganho nenhum, contra o `AGENTS.md §2.4` (diff mínimo). Por isso esta entrega é só documentação.
3. **Sem religar trigger.** Religar qualquer uma delas hoje pioraria a auditoria: duas quebram por coluna inexistente, uma é barrada pela RLS de `audit_log` e a quarta grava menos campos que `audit_log_row_change()`, numa tabela declarada somente-leitura.

### Armadilha a não cair: `log_audit_event` é nome sobrecarregado

Um `DROP FUNCTION public.log_audit_event` **sem assinatura**, ou com a assinatura errada, derruba o RPC de auditoria do admin. A sobrecarga de 5 argumentos está viva e é chamada pelo app em `src/hooks/admin/useAuditLogs.ts:60`. Quem um dia decidir limpar a versão de trigger precisa escrever `DROP FUNCTION public.log_audit_event()` — com os parênteses vazios, explicitamente.

## Consequências

- **Prós:** a próxima varredura de "função sem trigger" encontra a resposta pronta, com as citações, em vez de reabrir a investigação ou — pior — religar um trigger quebrado; e a armadilha da sobrecarga fica registrada antes de alguém tropeçar nela.
- **Contras:** quatro funções continuam no banco sem executar, e quem as ler sem este ADR pode achar que a auditoria está ligada a elas. Os `COMMENT` de `superseded` já em produção são a defesa de primeira linha; este ADR é a segunda.

### Dois buracos conscientes que o dono precisa conhecer

São **escopo deliberado do pacote canônico**, não defeito desta entrega, e por isso não são corrigidos aqui:

1. **Criação (INSERT) deixou de ser auditada em `clients` e `activities`.** Os triggers antigos cobriam `INSERT OR UPDATE OR DELETE` (`20260105000002_audit_trail.sql:118-136`); o canônico cobre só `UPDATE`/`DELETE` nas tabelas de negócio (`20261001193100:290` e `supabase/schema.sql:28941-28952`), e `INSERT` só em `webhooks` e `winloss_webhook_subscriptions` (`:28953-28954`). O estreitamento está escrito na mesma migration (`:21-23`). Na prática: hoje se vê quem **alterou** ou **apagou** um cliente, mas não quem o **criou**.
2. **`public.audit_log` tem RLS com políticas apenas de SELECT** (`supabase/schema.sql:29304`, `:29810-29811`). Qualquer religamento futuro de função que escreva nela exigiria `SECURITY DEFINER` — ou uma política de INSERT, que ninguém escreveu.

**O que reabre esta decisão:** o dono querer auditar criação de cliente/atividade (aí o conserto é estender o trigger canônico para `INSERT` nessas tabelas, não religar nenhuma destas quatro), ou uma auditoria externa exigir `public.audit_log` ativa de novo.

## Não verificado

Nada foi conferido no banco de produção: o PAT do Supabase desta sessão responde **401**. Toda a evidência acima vem de `supabase/schema.sql` (retrato de produção em `origin/main`) e dos arquivos de `supabase/migrations/`.
