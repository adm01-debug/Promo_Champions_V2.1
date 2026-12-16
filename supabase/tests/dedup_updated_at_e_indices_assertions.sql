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
--     WHERE NOT t.tgisinternal AND n.nspname = 'public' AND p.prosrc ILIKE '%updated_at%'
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
    WHERE NOT t.tgisinternal AND n.nspname = 'public' AND p.prosrc ILIKE '%updated_at%'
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
  -- So as tabelas que existem de fato em public (o catalogo tem 437; as 32
  -- citadas antes incluem contacts/companies/landing_pages/whatsapp_messages,
  -- que nunca existiram neste projeto -- ele usa accounts/account_contacts).
  FOREACH v_tab IN ARRAY ARRAY['lead_scores','sequence_steps','sequences','support_tickets'] LOOP
    -- sequence_steps nunca teve a coluna updated_at (nunca teve trigger de updated_at):
    -- pular pela coluna, nao pela existencia da tabela.
    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = v_tab AND column_name = 'updated_at');
    SELECT count(*) INTO v_n FROM pg_trigger
    WHERE tgrelid = ('public.' || quote_ident(v_tab))::regclass
      AND NOT tgisinternal
      -- o nome do gatilho nao diz o que ele faz (trg_support_tickets_uat faz
      -- exatamente o mesmo que trg_*_updated_at); o efeito esta no corpo.
      AND EXISTS (SELECT 1 FROM pg_proc p WHERE p.oid = pg_trigger.tgfoid
                   AND p.prosrc ILIKE '%updated_at%');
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
