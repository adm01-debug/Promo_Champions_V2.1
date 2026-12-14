-- Completa o dedup que a migration 20261220001900 tentou fazer. Aquela foi
-- escrita contra um schema de template (profiles/companies/contacts), entao
-- os DROP TRIGGER/DROP INDEX dela sao no-op neste projeto. Medicao no schema
-- real (458 tabelas em public) achou exatamente dois pontos de duplicidade:
--
--   1. saved_filters e user_2fa com dois gatilhos BEFORE UPDATE cujo corpo e
--      apenas "NEW.updated_at = now(); RETURN NEW;" — cada UPDATE paga duas
--      chamadas de funcao e duas escritas na mesma coluna.
--   2. race_badges com duas constraints UNIQUE identicas em
--      (salesperson_id, badge_code, season_id). A `..._key` acumula 480 scans,
--      a `race_badges_unique_per_season` apenas 1; nenhuma FK apoia nela e o
--      codigo usa ON CONFLICT por colunas, nao por nome de constraint.
--
-- Os dois blocos medem antes de agir e sao idempotentes.

DO $dedup_gatilhos$
DECLARE
  r record;
  nome text;
  v_manter text;
BEGIN
  FOR r IN
    SELECT c.relname AS tabela,
           array_agg(t.tgname ORDER BY t.tgname) AS nomes
      FROM pg_trigger t
      JOIN pg_class c     ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc p      ON p.oid = t.tgfoid
     WHERE n.nspname = 'public'
       AND NOT t.tgisinternal
       AND t.tgenabled <> 'D'
       AND pg_get_triggerdef(t.oid) NOT LIKE '%WHEN (%'
       AND regexp_replace(lower(p.prosrc), '\s+', '', 'g') IN (
             'beginnew.updated_at=now();returnnew;end;',
             'beginnew.updated_at=current_timestamp;returnnew;end;',
             'beginnew.updated_at=clock_timestamp();returnnew;end;')
     GROUP BY c.relname
    HAVING count(*) > 1
  LOOP
    -- Mantem o nome descritivo da tabela; se nao houver, o primeiro em ordem.
    v_manter := coalesce(
      (SELECT x FROM unnest(r.nomes) AS x WHERE x = 'update_' || r.tabela || '_updated_at' LIMIT 1),
      (SELECT x FROM unnest(r.nomes) AS x WHERE x = r.tabela || '_updated_at' LIMIT 1),
      r.nomes[1]
    );

    FOREACH nome IN ARRAY r.nomes LOOP
      IF nome <> v_manter THEN
        EXECUTE format('DROP TRIGGER %I ON public.%I', nome, r.tabela);
        RAISE NOTICE 'Etapa 1: gatilho % em public.% removido; % continua mantendo updated_at.',
          nome, r.tabela, v_manter;
      END IF;
    END LOOP;
  END LOOP;
END $dedup_gatilhos$;

DO $dedup_constraint$
BEGIN
  IF (
        SELECT count(*)
          FROM pg_constraint
         WHERE conrelid = 'public.race_badges'::regclass
           AND contype  = 'u'
           AND pg_get_constraintdef(oid) = 'UNIQUE (salesperson_id, badge_code, season_id)'
       ) = 2
     AND EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conname = 'race_badges_salesperson_id_badge_code_season_id_key'
           AND conrelid = 'public.race_badges'::regclass)
  THEN
    ALTER TABLE public.race_badges DROP CONSTRAINT race_badges_unique_per_season;
    RAISE NOTICE 'Etapa 2: constraint race_badges_unique_per_season removida; a gemea race_badges_salesperson_id_badge_code_season_id_key continua garantindo a unicidade de (salesperson_id, badge_code, season_id).';
  END IF;
END $dedup_constraint$;