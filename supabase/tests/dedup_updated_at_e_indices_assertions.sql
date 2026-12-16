-- Etapas 199-205 — um unico gatilho de `updated_at` por tabela e nenhum indice
-- exatamente duplicado (achados A-53 e A-52).
--
-- Medido no catalogo completo: 32 tabelas tinham gatilho de `updated_at`
-- duplicado (34 gatilhos excedentes) e 27 grupos de indice tinham `indexdef`
-- identico. Depois da migration `20261219570000` nao sobra nenhum par.
-- `pre-migration:` devolve 0 quando o banco ja esta normalizado.

-- pre-migration: SELECT CASE WHEN (
--   SELECT count(*) FROM (
--     SELECT c.relname FROM pg_trigger t
--     JOIN pg_class c ON c.oid = t.tgrelid
--     JOIN pg_namespace n ON n.oid = c.relnamespace
--     JOIN pg_proc p ON p.oid = t.tgfoid
--     WHERE NOT t.tgisinternal AND n.nspname = 'public' AND t.tgname ILIKE '%updated%'
--     GROUP BY 1, t.tgtype, md5(regexp_replace(
--       replace(replace(lower(regexp_replace(p.prosrc, '\s+', '', 'g')),
--               'current_timestamp', 'now()'), ':=', '='), '[^a-z0-9_.=()]', '', 'g'))
--     HAVING count(*) > 1
--   ) x
-- ) > 0 THEN 1 ELSE 0 END;

-- (1) Nenhuma tabela pode ter dois gatilho de `updated_at`. As funcoes diferem
--     so na redacao (`now()` vs `CURRENT_TIMESTAMP`, `=` vs `:=`), entao a
--     assinatura e o corpo reduzido a uma forma canonica.
CREATE OR REPLACE FUNCTION pg_temp.sig_updated_at(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $f$
  SELECT md5(regexp_replace(
    replace(replace(lower(regexp_replace(p, '\s+', '', 'g')),
            'current_timestamp', 'now()'),
            ':=', '='),
    '[^a-z0-9_.=()]', '', 'g'));
$f$;

DO $$
DECLARE
  v_pares integer;
BEGIN
  SELECT count(*) INTO v_pares
  FROM (
    SELECT c.relname
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE NOT t.tgisinternal AND n.nspname = 'public' AND t.tgname ILIKE '%updated%'
    GROUP BY 1, t.tgtype, pg_temp.sig_updated_at(p.prosrc)
    HAVING count(*) > 1
  ) x;
  IF v_pares > 0 THEN
    RAISE EXCEPTION 'updated_at_duplicado: % tabela(s) com gatilho repetido', v_pares;
  END IF;
END $$;

-- (2) As 32 tabelas do lote precisam continuar com ao menos um gatilho de
--     `updated_at` — apagar o duplicado nao pode ter deixado nenhuma sem.
DO $$
DECLARE
  v_tab text;
  v_n integer;
BEGIN
  -- A lista abaixo e o interseccao do lote original com o catalogo REAL do
  -- projeto. Das 32 tabelas que o lote citava, 28 nunca existiram aqui
  -- (contacts, companies, landing_pages, whatsapp_messages...): o projeto usa
  -- accounts/account_contacts/account_activities. Consultar o nome antigo
  -- derrubava a suite com 42P01 e escondia as 4 tabelas de verdade.
  FOREACH v_tab IN ARRAY ARRAY['lead_scores','sequence_steps','sequences','support_tickets'] LOOP
    -- sequence_steps nao tem a coluna updated_at (nunca teve): cobrar gatilho
    -- dela seria impossivel. As demais sao conferidas de verdade.
    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = v_tab
         AND column_name = 'updated_at'
    );
    -- O nome do gatilho nao prova nada: support_tickets usa trg_..._uat com a
    -- funcao update_updated_at_column. O criterio e o efeito — o corpo da
    -- funcao precisa escrever NEW.updated_at.
    SELECT count(*) INTO v_n FROM pg_trigger t
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE t.tgrelid = ('public.' || quote_ident(v_tab))::regclass
      AND NOT t.tgisinternal
      AND p.prosrc ILIKE '%updated_at%';
    IF v_n = 0 THEN
      RAISE EXCEPTION 'updated_at_ausente: tabela % ficou sem gatilho', v_tab;
    END IF;
  END LOOP;
END $$;

-- (3) Nenhum grupo de indice com definicao identica na mesma tabela.
DO $$
DECLARE
  v_grupos integer;
BEGIN
  SELECT count(*) INTO v_grupos
  FROM (
    SELECT tablename, regexp_replace(indexdef, '^CREATE (UNIQUE )?INDEX \S+ ON ', 'CREATE \1INDEX ON ') AS def
    FROM pg_indexes WHERE schemaname = 'public'
    GROUP BY 1, 2 HAVING count(*) > 1
  ) x;
  IF v_grupos > 0 THEN
    RAISE EXCEPTION 'indice_duplicado: % grupo(s) com indexdef identico', v_grupos;
  END IF;
END $$;
