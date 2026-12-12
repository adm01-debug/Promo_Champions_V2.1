# SCHEMA CONVENTIONS — Convenções de banco (Promo Champions V2.1)

Convenções obrigatórias para novas tabelas, colunas e funções.
Referenciada pelo CLAUDE.md §1 (regras de migration).

## Tabelas e colunas

- **Nomes**: `snake_case`, plural para entidades (`clients`, `pipeline_stages`),
  singular para mapas/dicionários (`feature_flags` é exceção histórica).
- **Chave primária**: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`.
- **Timestamps**: sempre `timestamptz` (`timestamp with time zone`),
  nunca `timestamp` sem fuso. `created_at`/`updated_at` NOT NULL
  `DEFAULT now()` em toda tabela.
- **Dinheiro**: `NUMERIC(15,2)` (nunca `float`/`real`; legado usa
  `DECIMAL(12,2)` — não aumentar a divergência).
- **Booleans**: `boolean` com default explícito.
- **FKs**: `REFERENCES public.<tabela>(id)` com `ON DELETE` explícito
  (`CASCADE` para filhos, `SET NULL` para referências opcionais).
- **JSONB livre**: permitido para metadados (`metadata jsonb DEFAULT '{}'`),
  proibido para dados consultados por filtro — esses viram coluna indexada.

## Segurança (obrigatório em toda tabela nova)

- `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` sempre.
- Policy mínima: autenticado lê o próprio dado OU admin/manager via
  `public.is_admin_or_manager(auth.uid())` / `public.has_role(auth.uid(), 'admin')`.
- Nunca recriar policy `USING (true)` aberta a `anon` (hardening de
  2026-08-31 removeu todas).
- Funções privilegiadas: `SECURITY DEFINER` + `SET search_path = public`
  - `REVOKE ALL ... FROM PUBLIC, anon` + `GRANT` mínimo + checagem de role
    no corpo. Preferir `SECURITY INVOKER` quando possível.

### Tabela de uso exclusivo do servidor: negar por policy **e** por grant

Tabela que só `service_role` acessa (segredo, cache interno, rotação de desafio)
precisa de **duas** camadas:

```sql
ALTER TABLE public.<tabela> ENABLE ROW LEVEL SECURITY;
CREATE POLICY "<tabela>_deny_all" ON public.<tabela> FOR ALL USING (false) WITH CHECK (false);
REVOKE ALL ON TABLE public.<tabela> FROM PUBLIC, anon, authenticated;
```

A policy `USING (false)` sozinha ainda devolve HTTP 200 com `[]` ao papel
anônimo — o grant existe e a resposta vaza a existência da tabela. Com o
`REVOKE`, a resposta vira `401 / 42501`. Não remova a policy ao acrescentar o
revoke: as duas juntas são o padrão (etapa 182, conferido em 12/12/2026:
`_internal_secrets`, `daily_challenge_rotations` e `geocode_cache` respondem
`42501` ao papel anônimo).

## updated_at obrigatório

Toda tabela mutável tem trigger:

```sql
CREATE TRIGGER update_<tabela>_updated_at
  BEFORE UPDATE ON public.<tabela>
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
```

## Migrations

- Arquivo `supabase/migrations/YYYYMMDDHHMMSS_<descricao>.sql`, versão
  estritamente crescente (conferir `ls supabase/migrations | tail`).
- **A versão NÃO é a data de hoje.** Ela precisa apenas ser estritamente maior
  que a maior já existente na base. A sequência do repositório está adiantada
  em relação ao calendário (em 07/12/2026 a maior versão já era
  `20261211150000`), então migration criada com o timestamp atual é **rejeitada**
  pelo gate `scripts/check-migrations.mjs` com
  "não é estritamente maior que a maior versão da base".
- Para descobrir o próximo número livre:
  `ls supabase/migrations | sed 's/_.*//' | sort | tail -1` e incrementar.
  Ex.: maior `20261211150000`, a próxima pode ser `20261212100000`.
- Nunca renomeie migration já aplicada para "arrumar" a sequência: o nome é
  a chave em `supabase_migrations.schema_migrations` em produção.
- Comentário descritivo em pt-BR no topo do arquivo.
- `CREATE INDEX` simples — `CONCURRENTLY` falha no gateway transacional.
- Idempotente: `IF NOT EXISTS`, `DROP ... IF EXISTS`, `ON CONFLICT DO NOTHING`,
  `to_regclass`/guards `EXCEPTION WHEN` quando houver risco de drift.
- Correção nunca edita migration histórica já aplicada — vai em arquivo novo.

### Estado conhecido em 07/12/2026: fila de migrations parada

Duas causas que se somam e impedem que migration nova chegue ? produ??o:

1. **Vers?o duplicada na `main`.** Existem dois arquivos com a vers?o
   `20261211120000` (`sales_outbox_para_finance.sql`, de #1079, e
   `soft_delete_usa_audit_canonico.sql`, de #1076). O gate `check-migrations.mjs`
   reprova **qualquer** PR enquanto isso existir, porque a checagem de vers?o
   duplicada roda sobre todo o diret?rio, n?o s? sobre o que a PR adiciona.
2. **Produ??o est? atr?s do reposit?rio.** Em 07/12/2026 a maior vers?o
   aplicada (`supabase_migrations.schema_migrations`) era `20261210110000`,
   enquanto o reposit?rio j? tinha at? `20261211150000`. Ou seja, as migrations
   de #1079, #1076 e as seguintes nunca rodaram em produ??o.

Consequ?ncia pr?tica: nenhuma PR pode ser mergeada at? a duplicata ser
resolvida, e o banco de produ??o est? sem essas mudan?as. A corre??o exige
decis?o do dono (renomear a migration duplicada muda a chave de aplica??o),
por isso est? registrada aqui e n?o corrigida automaticamente.
