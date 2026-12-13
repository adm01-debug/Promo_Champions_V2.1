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

### Tabela de uso exclusivo do serviço: negar por grant **e** por policy

Tabela que só `service_role` lê ou escreve (segredos, caches internos, contadores de cron) recebe **as duas
camadas**. Grant sozinho cai quando alguém recria o privilégio padrão do `public`; policy sozinha deixa a
tabela respondendo `200 []` para o papel anônimo e transforma vazamento em "parece vazio".

```sql
-- 1) grant: nenhum papel de usuário toca a tabela
REVOKE ALL ON TABLE public.<tabela> FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.<tabela> TO service_role;

-- 2) policy: mesmo que o grant volte, a RLS barra
ALTER TABLE public.<tabela> ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deny all access to <tabela>" ON public.<tabela>;
CREATE POLICY "Deny all access to <tabela>" ON public.<tabela>
  AS PERMISSIVE FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);
```

`service_role` bypassa RLS, então o `GRANT` acima é o que mantém a função privilegiada funcionando — e o
revoke de `PUBLIC` já cobre `anon`/`authenticated`; o segundo nome é redundância explícita, de propósito.

**Nunca remova a policy `USING (false)` ao acrescentar o revoke** — são camadas independentes, e o objetivo é
justamente as duas. A policy também documenta a intenção para quem abrir a tabela depois.

**Prova de que está certo:** o papel anônimo recebe **401/42501** (`permission denied`), não `200 []`.
`200 []` significa que a policy barrou mas o grant ficou — a tabela segue na superfície da API.

Estado em 13/12/2026, conferido no repositório:

| Tabela | Grant | Policy | Situação |
| --- | --- | --- | --- |
| `geocode_cache` | revogado em `20261001210000_geocode_cache.sql:22` | — | fora da superfície da API (401/42501) |
| `_internal_secrets` | revogado em `20261219180000_revoga_dml_anonimo_segredos_e_configuracao.sql:36` | `USING (false)` (`supabase/schema.sql:26202-26204`) | as duas camadas — padrão correto |
| `daily_challenge_rotations` | revogado na mesma migration (`:38`) | `USING (false)` (`supabase/schema.sql:27619-27621`) | as duas camadas — padrão correto |

Falta só o grant do `geocode_cache` e o revoke das outras duas chegarem em produção: a migration
`20261219180000` está no repositório e entra pelo apply-migration. Depois disso a etapa 182 do plano de QA
fecha com a verificação `SELECT` de `anon` devolvendo 42501 nas três.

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
