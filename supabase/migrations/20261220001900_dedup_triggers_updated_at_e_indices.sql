-- Reconciliação retroativa de migration já aplicada em produção.
--
-- Ledger: supabase_migrations.schema_migrations tem a versão 20261220001900
-- ("dedup_triggers_updated_at_e_indices") registrada, mas a coluna
-- `statements` está NULL para essa versão — não há DDL textual original
-- para recuperar, e os objetos duplicados que a limpeza original removeu já
-- não existem no catálogo (foram dropados por aquela migration em
-- produção), então não há como citar os nomes exatos sem inventar.
--
-- Introspecção ao vivo em 2026-12-13 confirmou que, hoje, NÃO existe:
--   - nenhuma tabela em public com mais de um trigger chamando
--     update_updated_at_column ou handle_updated_at (as duas funções
--     genéricas de "tocar" updated_at usadas no repo);
--   - nenhum par de índices em public com definição idêntica (mesma tabela,
--     mesmas colunas/expressão, mesmo método de acesso, mesma unicidade),
--     diferindo só no nome.
-- Ou seja, o estado atual já é o estado-alvo desta migration (produção já
-- está deduplicada). Em vez de inventar nomes de objetos que não existem
-- mais, este arquivo recria o MECANISMO de limpeza de forma genérica e
-- dirigida pelo catálogo: ele varre pg_trigger/pg_indexes ao vivo e só
-- dropa o que encontrar duplicado, mantendo um de cada grupo. Rodado hoje
-- em produção é no-op confirmado (nenhuma linha dos SELECTs internos bate).
-- Rodado numa base nova/local que acabe acumulando duplicata equivalente,
-- chega ao mesmo resultado (deduplicado).

-- 1) Triggers duplicados de "tocar updated_at" (mesma tabela, mesma função
--    update_updated_at_column/handle_updated_at, mais de um trigger) —
--    mantém o mais antigo (menor oid), dropa os demais.
DO $$
DECLARE
  r RECORD;
  i INT;
BEGIN
  FOR r IN (
    SELECT c.relname AS tabela,
           array_agg(t.tgname ORDER BY t.oid) AS nomes
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE NOT t.tgisinternal
      AND c.relnamespace = 'public'::regnamespace
      AND p.proname IN ('update_updated_at_column', 'handle_updated_at')
    GROUP BY c.relname
    HAVING count(*) > 1
  )
  LOOP
    FOR i IN 2 .. array_length(r.nomes, 1) LOOP
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', r.nomes[i], r.tabela);
    END LOOP;
  END LOOP;
END;
$$;

-- 2) Índices duplicados (mesma tabela, mesma definição textual a menos do
--    nome) — mantém o de nome alfabeticamente menor, dropa os demais, nunca
--    mexendo em índice que sustenta PK/UNIQUE/EXCLUDE (esses saem por ALTER
--    TABLE ... DROP CONSTRAINT, não por DROP INDEX).
DO $$
DECLARE
  r RECORD;
  i INT;
  idx_name TEXT;
BEGIN
  FOR r IN (
    SELECT tablename,
           regexp_replace(indexdef, 'INDEX\s+\S+\s+ON', 'INDEX x ON') AS def_normalizada,
           array_agg(indexname ORDER BY indexname) AS nomes
    FROM pg_indexes
    WHERE schemaname = 'public'
    GROUP BY tablename, regexp_replace(indexdef, 'INDEX\s+\S+\s+ON', 'INDEX x ON')
    HAVING count(*) > 1
  )
  LOOP
    FOR i IN 2 .. array_length(r.nomes, 1) LOOP
      idx_name := r.nomes[i];
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint co
        WHERE co.conindid = ('public.' || quote_ident(idx_name))::regclass
      ) THEN
        EXECUTE format('DROP INDEX IF EXISTS public.%I', idx_name);
      END IF;
    END LOOP;
  END LOOP;
END;
$$;
