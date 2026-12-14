-- Reconciliação retroativa de migration já aplicada em produção.
--
-- Ledger: supabase_migrations.schema_migrations tem a versão 20261220223000
-- ("dedup_gatilhos_updated_at_e_constraint_duplicada") registrada, mas a
-- coluna `statements` está NULL para essa versão — não há DDL textual
-- original para recuperar, e os objetos duplicados que a limpeza original
-- removeu já não existem no catálogo (foram dropados por aquela migration
-- em produção — possivelmente a mesma leva de 20261220001900, reaplicada ou
-- complementada), então não há como citar os nomes exatos sem inventar.
--
-- Introspecção ao vivo em 2026-12-13 confirmou que, hoje, NÃO existe:
--   - nenhuma tabela em public com mais de um trigger (gatilho) chamando
--     update_updated_at_column ou handle_updated_at;
--   - nenhum par de constraints em public com pg_get_constraintdef()
--     idêntica na mesma tabela, diferindo só no nome.
-- Ou seja, o estado atual já é o estado-alvo desta migration. Em vez de
-- inventar nomes de objetos que não existem mais, este arquivo recria o
-- MECANISMO de limpeza de forma genérica e dirigida pelo catálogo: varre
-- pg_trigger/pg_constraint ao vivo e só dropa o que encontrar duplicado,
-- mantendo um de cada grupo. Rodado hoje em produção é no-op confirmado
-- (nenhuma linha dos SELECTs internos bate). Rodado numa base nova/local
-- que acabe acumulando duplicata equivalente, chega ao mesmo resultado.

-- 1) Gatilhos duplicados de "tocar updated_at" — mesma checagem de
--    20261220001900, repetida aqui porque é o mesmo tipo de limpeza nomeado
--    nesta versão do ledger.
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

-- 2) Constraints duplicadas (mesma tabela, mesma definição via
--    pg_get_constraintdef, nomes diferentes) — mantém a de nome
--    alfabeticamente menor, dropa as demais.
DO $$
DECLARE
  r RECORD;
  i INT;
BEGIN
  FOR r IN (
    SELECT conrelid,
           array_agg(conname ORDER BY conname) AS nomes
    FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace
    GROUP BY conrelid, pg_get_constraintdef(oid)
    HAVING count(*) > 1
  )
  LOOP
    FOR i IN 2 .. array_length(r.nomes, 1) LOOP
      EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS %I', r.conrelid::regclass, r.nomes[i]);
    END LOOP;
  END LOOP;
END;
$$;
