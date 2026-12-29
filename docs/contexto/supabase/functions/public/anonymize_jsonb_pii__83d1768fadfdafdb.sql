CREATE OR REPLACE FUNCTION public.anonymize_jsonb_pii(p_subject_email text DEFAULT NULL::text, p_subject_id uuid DEFAULT NULL::uuid, p_phone text DEFAULT NULL::text, p_ip text DEFAULT NULL::text, p_dry_run boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec     record;
  v_alvos   text[];
  v_chaves  text[] := public.jsonb_pii_keys();
  v_nome    text;
  v_token   text;
  v_total   int := 0;
  v_tabelas jsonb := '{}'::jsonb;
  v_erros   jsonb := '{}'::jsonb;
  v_n       int;
  v_cond    text;
  v_novos   text;
  v_sql     text;
BEGIN
  IF auth.role() <> 'service_role'
     AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'forbidden: somente admin/manager ou service_role podem varrer PII em JSONB';
  END IF;

  v_alvos := ARRAY(
    SELECT x FROM unnest(ARRAY[
      NULLIF(lower(trim(p_subject_email)), ''),
      NULLIF(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), ''),
      NULLIF(trim(p_ip), ''),
      p_subject_id::text
    ]::text[]) AS x
    WHERE x IS NOT NULL AND length(x) > 0
  );
  IF coalesce(array_length(v_alvos, 1), 0) = 0 THEN
    RAISE EXCEPTION 'pelo menos um identificador do titular e obrigatorio (email, subject_id, phone ou ip)';
  END IF;

  v_token := left(md5(array_to_string(v_alvos, '|')), 16);
  v_nome  := '[anonimizado ' || v_token || ']';

  FOR v_rec IN
    SELECT c.table_name AS t,
           array_agg(c.column_name::text ORDER BY c.column_name) AS cols,
           -- PK de uma coluna so; sem ela o UPDATE por FROM nao e possivel e a
           -- tabela cai no bloco de erro sem abortar a varredura.
           (SELECT a.attname
              FROM pg_index i
              JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
             WHERE i.indrelid = format('public.%I', c.table_name)::regclass
               AND i.indisprimary
               AND i.indnatts = 1
             LIMIT 1) AS pk
    FROM information_schema.columns c
    JOIN information_schema.tables tb
      ON tb.table_schema = c.table_schema AND tb.table_name = c.table_name
     AND tb.table_type = 'BASE TABLE'
    WHERE c.table_schema = 'public'
      AND c.data_type IN ('jsonb', 'json')
    GROUP BY c.table_name
    -- Tabelas internas do Supabase/Postgres nao guardam PII de titular.
    HAVING c.table_name NOT LIKE '\_%'
    ORDER BY c.table_name
  LOOP
    BEGIN
      IF v_rec.pk IS NULL THEN
        RAISE EXCEPTION 'sem primary key de coluna unica: update por caminho nao aplicavel';
      END IF;

      -- Pre-filtro: a linha so passa para o teste completo quando o
      -- identificador aparece cru no texto de alguma coluna JSONB. Nao ha
      -- falso negativo (ver comentario do cabecalho).
      v_cond := '(' || (
        SELECT string_agg(
          format('public.jsonb_pii_tem_alvo(t0.%1$I, %2$L::text[])', col, v_alvos),
          ' OR '
        )
        FROM unnest(v_rec.cols) AS col
      ) || ')';

      -- Teste completo, UMA vez por coluna e linha sobrevivente, com o mesmo
      -- EXISTS por folha que jsonb_folhas ja expunha.
      v_cond := v_cond || ' AND ((' || (
        SELECT string_agg(
          format(
            'EXISTS (SELECT 1 FROM public.jsonb_folhas(t0.%1$I) f WHERE lower(f.chave) = ANY(%2$L) AND (f.valor = ANY(%3$L) OR (regexp_replace(f.valor, ''\D'', '''', ''g'') <> '''' AND regexp_replace(f.valor, ''\D'', '''', ''g'') = ANY(%3$L))))',
            col, v_chaves, v_alvos
          ),
          ' OR '
        )
        FROM unnest(v_rec.cols) AS col
      ) || '))';

      v_novos := (
        SELECT string_agg(
          format('public.jsonb_pii_reescrever(t0.%1$I, %2$L, %3$L, %4$L) AS %1$I',
                 col, v_chaves, v_alvos, v_nome),
          ', '
        )
        FROM unnest(v_rec.cols) AS col
      );

      IF p_dry_run THEN
        v_sql := 'SELECT count(*) FROM public.' || quote_ident(v_rec.t) || ' t0 WHERE ' || v_cond;
        EXECUTE v_sql INTO v_n;
      ELSE
        v_sql := 'UPDATE public.' || quote_ident(v_rec.t) || ' t SET '
                 || (SELECT string_agg(format('%1$I = n.%1$I', col), ', ')
                       FROM unnest(v_rec.cols) AS col)
                 || ' FROM (SELECT ' || quote_ident(v_rec.pk) || ', ' || v_novos
                 || ' FROM public.' || quote_ident(v_rec.t) || ' t0 WHERE ' || v_cond || ') n'
                 || ' WHERE t.' || quote_ident(v_rec.pk) || ' = n.' || quote_ident(v_rec.pk);
        EXECUTE v_sql;
        GET DIAGNOSTICS v_n = ROW_COUNT;
      END IF;

      IF v_n > 0 THEN
        v_tabelas := v_tabelas || jsonb_build_object(v_rec.t, v_n);
        v_total := v_total + v_n;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Tabela problematica nao derruba a varredura; fica registrada no retorno.
      v_erros := v_erros || jsonb_build_object(v_rec.t, SQLERRM);
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'dry_run',         p_dry_run,
    'linhas_afetadas', v_total,
    'por_tabela',      v_tabelas,
    'erros',           v_erros,
    'chaves_varridas', v_chaves
  );
END;
$function$
