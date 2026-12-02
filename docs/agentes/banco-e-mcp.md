# Banco oficial e conectores MCP — Promo_Champions_V2.1

Referência para quando um conector Supabase falhar ou o rótulo confundir. Movido do antigo `CLAUDE.md` (seção 1) na limpeza das instruções para agentes.

## Identidade do banco

| O que            | Valor                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------- |
| Projeto Supabase | `usyxfpqlsspldubptrdl` (Cloud)                                                         |
| URL              | `https://usyxfpqlsspldubptrdl.supabase.co`                                             |
| Dashboard        | https://supabase.com/dashboard/project/usyxfpqlsspldubptrdl                            |
| MCP para SQL     | gateway `supabase-promo-champions-v2-mcp.adm01.workers.dev` (rótulo "…LOVABLE CLOUD…") |
| Migrations       | timestamp `YYYYMMDDHHmmss`, estritamente crescente                                     |

> Corrigido em 2026-09-02 (ref antigo `rapjswienfhkobhlamxb`) e **reprovado em 2026-09-13**: a "prova" anterior citava `_internal_secrets.functions_base_url`, chave que **não existe** no banco. A prova reproduzível está em `docs/estado/IDENTIDADE_BANCO_2026-09-13.md` (health endpoint do gateway MCP + laço escrita-pela-API/leitura-pelo-MCP). Conclusão igual, evidência real.
>
> **Atenção ao rótulo do conector:** o MCP que funciona aparece no Claude como "MCP - SUPABASE LOVABLE CLOUD - PROMO CHAMPIONS V2" — apesar do nome, aponta para `usyxfpqlsspldubptrdl`. O conector `SUPABASE_PROMO_CHAMPIONS_-_V2_MCP` responde 401 e está inutilizável. (Observação de 2026-10-18; os rótulos dos conectores mudam com o tempo — confira pelo health endpoint do gateway antes de concluir qual funciona.)

## Conferir a identidade ANTES de escrever (incidente de 2026-12-02)

O rótulo do conector não é prova, e o conector errado **não dá erro**: aceita `CREATE FUNCTION`
mesmo quando a tabela citada não existe (plpgsql só valida o corpo na execução) e aceita
`INSERT` em `supabase_migrations.schema_migrations`. Foi o que aconteceu nesta sessão: um conector
Supabase ligado ao Claude (rótulo "BRINDES SICOOB V2") respondia normalmente, mas era o banco de
catálogo/e-commerce — `cart_items`, `blog_posts`, `bitrix_deals`, 244 tabelas em `public` e nenhuma
`sales`. A função `claim_email_bulk_drafts_for_retry` e três linhas de `schema_migrations` foram
criadas lá por engano e desfeitas no mesmo minuto (`DROP FUNCTION` + `DELETE` das três versões;
conferido em 0 função e 0 linha). O banco deste projeto tem **414 tabelas** em `public`.

Faça esta query antes de qualquer escrita; ela custa um round-trip e distingue os dois bancos:

```sql
select count(*) as crm
  from pg_tables
 where schemaname = 'public'
   and tablename in ('sales','salespeople','email_bulk_drafts',
                     'call_coaching_scorecards','cadence_enrollment_rules');
-- 5 = banco certo. Qualquer outro número = banco errado, pare.
```

## Canal de SQL provado em sessão de nuvem

Em sessão de nuvem o proxy já autentica `api.supabase.com`, então o endpoint de query da Management
API é o caminho mais curto e não depende de qual conector MCP está ligado:

```bash
curl -s -X POST \
  https://api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query \
  -H 'Content-Type: application/json' \
  --data-binary '{"query":"select now() as server_time"}'
```

Nenhum token no comando (o proxy injeta). O `project ref` na URL é a garantia de identidade — é por
isso que este canal é preferível ao conector quando houver qualquer dúvida de rótulo.

Deploy de edge function pelo mesmo caminho, sem secret no repo (medido em 2026-12-02, 21 functions):

```bash
SUPABASE_ACCESS_TOKEN="sbp_$(printf '0%.0s' {1..40})" \
  npx --yes supabase@3.0.0 functions deploy <slug> \
  --remote=usyxfpqlsspldubptrdl --use-api --yes
```

O token é um placeholder só de formato (prefixo `sbp_` + 40 zeros) para a CLI subir; o proxy substitui pelo real. O `--yes` é
obrigatório: sem ele a CLI 3.x recusa com `HostedMutationConsentRequiredError` em modo agente.

## Bancos que NÃO são deste projeto

- Supabase self-hosted VPS AtomicaBR
- Qualquer outro projeto Supabase da lista do usuário

## Como a DDL chega em produção (conferido em 2026-12-02)

Não aplique DDL à mão. `supabase/migrations/*.sql` mergeado na `main` dispara
`.github/workflows/auto-apply-migrations.yml`, que encadeia o `apply-migration.yml` canônico para cada
arquivo do push; ele valida o nome, confere o ledger `supabase_migrations.schema_migrations` e não
reaplica versão já registrada. É por isso que o `name` do ledger em produção é o nome COMPLETO do
arquivo (`20261202070000_claim_email_bulk_drafts_for_retry`): quem registrou foi o workflow, não um
agente. Linha de ledger com nome curto é sinal de DDL aplicada à mão — foi o que delatou o incidente
do banco errado.

Depois do merge, confirme pelo canal de leitura: `select version, name from
supabase_migrations.schema_migrations order by version desc limit 3` e uma consulta ao catálogo que
prove o efeito (coluna, policy, grant da function).

## Regras de migration (cópia integral)

1. Usar `db_query` no MCP com DDL direto — NÃO usar `supabase_apply_migration`.
2. `migrate-helper` edge function foi removida (security: expunha service_role).
3. Versão = timestamp estritamente crescente. Conferir `SELECT max(version)` antes.
4. Toda DDL = arquivo em `supabase/migrations/` + comentário descritivo no topo.
5. `CREATE INDEX CONCURRENTLY` falha (gateway transacional) — usar `CREATE INDEX` simples.
6. Convenções de schema (nomes, `TIMESTAMPTZ`, `NUMERIC(15,2)` para dinheiro, RLS + `updated_at` obrigatórios): **docs/SCHEMA_CONVENTIONS.md**.
7. Padrão de hardening: functions com `SECURITY INVOKER`, grants mínimos por role.
