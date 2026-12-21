# ADR-022: duas funções de carimbo `updated_at` ficam sem gatilho de propósito, e `create_version` é uma regra que nunca existiu

**Data:** 2026-12-18
**Status:** Aceito (itens 1 e 2) · Aguardando decisão do dono (item 3)
**Sub-agente:** 🗄️ Supabase Engineer

## Contexto

Uma varredura das 471 funções de `public` achou 121 com `RETURNS trigger`, das quais **16 não estão ligadas a nenhum `CREATE TRIGGER`**. Esta ADR fecha três delas, o grupo "carimbos":

| função | classe | situação |
|---|---|---|
| `public.update_saved_filters_updated_at()` | substituída de propósito | a tabela carimba `updated_at` por outra função |
| `public.touch_winloss_alert_settings()` | duplicata morta | idem, corpo idêntico ao da função que roda |
| `public.create_version()` | regra perdida | nunca teve gatilho em tabela nenhuma; decisão do dono |

A varredura existe porque o padrão já se provou real: `notify_sale_completion` foi derrubada em `20260512213243` como "old redundant trigger" e tratada como viva por dois agentes depois (religada na PR #1665). Função escrita, depurada e endurecida **não prova** que ela roda.

Toda a evidência abaixo sai de `supabase/schema.sql` em `origin/main` (o retrato do banco de produção), das migrations e dos CSVs de auditoria. **Nada foi conferido em produção nesta sessão** — ver "O que não foi verificado".

## 1. `update_saved_filters_updated_at()` — substituída de propósito, a tabela carimba

Corpo em `supabase/schema.sql:28318-28327`: apenas `NEW.updated_at = NOW(); RETURN NEW;`.

Nasceu em `supabase/migrations/20241231000000_saved_filters.sql:66-72` junto do seu **único** chamador, o gatilho `trigger_saved_filters_updated_at` (mesmo arquivo, `:74-78`).

Depois, `supabase/migrations/20260106183941_1d5b39a6-d3ee-48cb-9840-c9a068f5d84b.sql:36-40` criou um **segundo** gatilho na mesma tabela, `update_saved_filters_updated_at`, chamando `public.update_updated_at_column()`. A tabela passou a ter dois gatilhos `BEFORE UPDATE` fazendo a mesma escrita.

O motivo escrito da desduplicação está em `supabase/migrations/20261221040000_dedup_gatilhos_updated_at_e_constraint_duplicada.sql:6-8`:

> `saved_filters` e `user_2fa` com dois gatilhos BEFORE UPDATE cujo corpo é apenas "NEW.updated_at = now(); RETURN NEW;" — cada UPDATE paga duas chamadas de função e duas escritas na mesma coluna.

O laço de `:41-53` da mesma migration mantém o gatilho chamado `update_<tabela>_updated_at` e dropa os demais — ou seja, dropou `trigger_saved_filters_updated_at`, o único chamador desta função.

**Quem carimba hoje:** o gatilho `update_saved_filters_updated_at BEFORE UPDATE ON public.saved_filters` (`supabase/schema.sql:29256`) executando `public.update_updated_at_column()` (`schema.sql:28329-28337`), corpo idêntico.

**Confirmação no retrato de produção:** `grep -c trigger_saved_filters_updated_at supabase/schema.sql` → `0`. O gatilho sumiu; a função ficou órfã **de propósito**.

**Conclusão:** `saved_filters` carimba `updated_at` hoje. A convenção obrigatória do AGENTS §7 ("RLS + `updated_at` obrigatórios") **não está violada**. A função sobra, não falta.

## 2. `touch_winloss_alert_settings()` — duplicata morta, a tabela carimba

Corpo em `supabase/schema.sql:27392-27401`: `NEW.updated_at = now(); RETURN NEW;`.

Criada com o seu gatilho `trg_touch_winloss_alert_settings` em `supabase/migrations/20260422163009_2c772f27-0fbe-4eaa-a764-e0a4d67a0837.sql:32-43`. Esse gatilho **não existe mais** no retrato de produção:

```
grep -E "CREATE TRIGGER .* ON public\.winloss_alert_settings " supabase/schema.sql
```

devolve uma única linha, `schema.sql:29005`:

```sql
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.winloss_alert_settings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
```

**Diferença entre os dois corpos: nenhuma.** `handle_updated_at` (`schema.sql:21506-21515`) é `NEW.updated_at = now(); RETURN NEW;`, e as duas declaram o mesmo `search_path` (`'public'`). É duplicata exata.

**Quem carimba hoje:** o gatilho `set_updated_at` acima, via `public.handle_updated_at()`. A tabela carimba `updated_at`; AGENTS §7 **não está violado**.

Cuidado para quem vier depois: o gatilho **chamado** `set_updated_at` executa `handle_updated_at()`, não a função chamada `set_updated_at()` — essa última é outra duplicata solta, fora do escopo desta ADR.

## 3. `create_version()` — a regra nunca existiu, e religá-la é decisão do dono

Corpo em `supabase/schema.sql:16677-16687`:

```sql
INSERT INTO entity_versions (entity_type, entity_id, version_number, data, changed_by, change_summary)
SELECT TG_TABLE_NAME, NEW.id, COALESCE(MAX(version_number), 0) + 1, row_to_json(OLD), auth.uid(), 'Auto-save'
FROM entity_versions WHERE entity_type = TG_TABLE_NAME AND entity_id = NEW.id;
```

Esta é a **única** escrita em `public.entity_versions` em todo o retrato de produção: `grep -nE "INTO entity_versions|UPDATE entity_versions" supabase/schema.sql` devolve só a linha `16683`.

E a função não está ligada a nada:

- `grep -n create_version supabase/schema.sql` → só `16677` (definição) e `32474` (grant).
- `grep -rniE "EXECUTE (FUNCTION|PROCEDURE) +(public\.)?create_version" supabase/` → **vazio**: nenhum `CREATE TRIGGER` a usa, nem no schema nem em migration alguma.
- Nasceu **sem gatilho** em `supabase/migrations/20250102000003_versioning.sql:16-23` e nunca ganhou um.

### A hipótese de que `bump_row_version()` a substituiu está errada

`bump_row_version()` (`schema.sql:13839-13848`) é só `NEW.version := COALESCE(OLD.version, 0) + 1;` — incrementa a coluna inteira `version` para *optimistic locking*, criada com esse fim em `supabase/migrations/20261001193200_optimistic_locking.sql:38-47` e comentada em `schema.sql:37671` ("Incrementa a coluna version a cada UPDATE (optimistic locking)"). O gatilho que ela alimenta é o `bump_version`, montado no laço de `20261001193200:65` sobre `sales` e `quotes`. **Não escreve uma linha em `entity_versions`.** Não substituiu nada.

### A camada de auditoria também não cobre

`private.handle_audit_logging` (`schema.sql:9588`), `audit_log_row_change` (`:12301`), `log_audit_event` (`:22318`) e `process_audit_log` (`:23542`) guardam `to_jsonb(OLD)` em `audit_logs`, não em `entity_versions`. Destino, consumidor e granularidade (`version_number` por entidade) são outros.

### Efeito no negócio

A aba **Versões** de `/admin/saude-operacional` lê uma tabela que ninguém enche: `src/hooks/admin/useSaudeOperacional.ts:305-325` (`useVersoesEntidade`) e `src/components/admin/saude-operacional/VersoesTab.tsx:118` ("Histórico de versões (entity_versions)"), consumidores citados também em `supabase/migrations/20261219120000_restringe_leitura_entity_versions.sql:17-20`. **A aba está vazia desde sempre.**

Já catalogado, com medição em produção, em `docs/auditoria/reverificacao-2026-12-05/itens.csv`: linha 12 (F0031), 17 (F0036), 337 (F4322) e 353 (F3310) — *"Prod: entity_versions 0 linhas; pg_proc create_version=1, triggers que a usam=0"*.

### Por que esta ADR não religa o gatilho

Não existe "o gatilho que falta" para religar, e duas coisas impedem a correção automática:

1. **A função é genérica e nunca foi presa a tabela nenhuma.** Ela usa `TG_TABLE_NAME`, então serve a qualquer tabela — e escolher *quais* tabelas passam a ser versionadas é decisão de negócio e de custo, não de engenharia (AGENTS §2.2 e §5.8). Cada `UPDATE` na tabela escolhida passa a gravar uma linha nova em `entity_versions`; a migration `20261209011000` já mediu **87,6 ms por UPDATE em `sales` com 40 gatilhos**, e `sales`/`clients` são justamente as candidatas óbvias.
2. **O corpo tem dois defeitos**, e a instrução desta etapa proíbe alterá-lo:
   - `COALESCE(MAX(version_number), 0) + 1` corre contra a constraint `unique_entity_version` (`supabase/migrations/20241231000001_entity_versions.sql:11`) sob concorrência: dois `UPDATE` simultâneos na mesma entidade calculam o mesmo número e um falha.
   - `row_to_json(OLD)` é `NULL` num `INSERT`, o que viola o `NOT NULL` de `data` (`20241231000001_entity_versions.sql:7`). O gatilho precisa ser `AFTER UPDATE`, nunca `INSERT OR UPDATE`.

## Decisão

1. `update_saved_filters_updated_at()` e `touch_winloss_alert_settings()` **ficam como estão**: soltas, sem `DROP`. As duas tabelas carimbam `updated_at` por outra função, a desduplicação foi deliberada e documentada, e derrubar as funções é mudança de produção sem ganho de negócio.
2. Nenhum `DROP` e nenhuma DDL nesta entrega. Esta PR é só documentação.
3. `create_version()` fica **pendente de decisão do dono**, em duas opções:
   - **(a) Ligar o versionamento**, nomeando as tabelas (`sales`? `clients`?) e aceitando o custo por `UPDATE` — com os dois defeitos do corpo consertados em etapa própria, antes do gatilho.
   - **(b) Aposentar** função, tabela `entity_versions` e a aba Versões de `/admin/saude-operacional`, removendo a tela que promete histórico e entrega vazio.

Enquanto não houver decisão, F0031 / F0036 / F4322 / F3310 seguem abertos no backlog de auditoria.

## O que não foi verificado

- **Nada foi conferido no banco de produção.** O PAT do Supabase desta sessão responde **401**. Toda a evidência vem de `supabase/schema.sql` em `origin/main`, das migrations e dos CSVs de auditoria.
- **Qual migration exatamente dropou `trg_touch_winloss_alert_settings`.** A onda de desduplicação está escrita (`20261219290000_remove_gatilhos_duplicados_updated_at.sql:1-15` e `20261221040000:1-14`), mas a `20261221040000` mediu só `saved_filters` e `user_2fa`, logo o drop é anterior. O candidato é a `20261220001900`, cujo próprio cabeçalho (`20261220001900_dedup_triggers_updated_at_e_indices.sql:1-11`) diz que a coluna `statements` do ledger está `NULL` para aquela versão: o DDL original se perdeu, e não dá para citar o drop sem inventar. O que importa para a decisão está provado de outro jeito — a tabela carimba `updated_at` hoje (`schema.sql:29005`).
