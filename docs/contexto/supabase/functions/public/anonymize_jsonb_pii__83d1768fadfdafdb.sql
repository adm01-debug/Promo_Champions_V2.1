CREATE OR REPLACE FUNCTION public.anonymize_jsonb_pii(p_subject_email text DEFAULT NULL::text, p_subject_id uuid DEFAULT NULL::uuid, p_phone text DEFAULT NULL::text, p_ip text DEFAULT NULL::text, p_dry_run boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec     record;
  v_alvos   text[];
  v_chaves  text[];
  v_nome    text;
  v_total   int := 0;
  v_tabelas jsonb := '{}'::jsonb;
  v_erros   jsonb := '{}'::jsonb;
  v_n       int;
  v_cond    text;
  v_chaves_sql text;
  v_alvos_sql  text;
  v_dig_sql    text;
  v_like_sql   text;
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

  -- Lista de chaves resolvida UMA vez por chamada: dentro da expressao por
  -- linha ela era reavaliada a cada folha.
  v_chaves := public.jsonb_pii_keys();
  v_nome   := '[anonimizado ' || left(md5(array_to_string(v_alvos, '|')), 16) || ']';

  -- Parametros entram no SQL dinamico como literal, nao como %L por linha.
  v_chaves_sql := quote_literal(v_chaves) || '::text[]';
  v_alvos_sql  := quote_literal(v_alvos)  || '::text[]';
  -- Os alvos reduzidos a digitos, resolvidos aqui e nao dentro do predicado:
  -- um ARRAY(SELECT ...) no meio do EXISTS e reavaliado linha a linha.
  v_dig_sql    := quote_literal(ARRAY(
                    SELECT regexp_replace(a, '\D', '', 'g')
                      FROM unnest(v_alvos) AS a
                     WHERE a ~ '[0-9]'
                       AND regexp_replace(a, '\D', '', 'g') <> ''
                  )) || '::text[]';
  -- Padroes do pre-filtro de linha. Alem do alvo cru, entra o alvo na forma
-- "quebrada" por separador, porque telefone gravado como "11 99999-8888" nao
-- casa o padrao cru de 11999998888. Os cortes sao conservadores: casam de
-- menos nunca (o teste exato decide), sobra apenas a linha que tem o telefone.
  v_like_sql   := quote_literal(ARRAY(
                    SELECT x
                      FROM (
                        SELECT '%' || a || '%' AS x FROM unnest(v_alvos) AS a
                        UNION
                        -- telefone formatado: qualquer agrupamento do numero cru,
                        -- de 2 a 6 digitos por bloco, cobre "11 99999-8888",
                        -- "(11) 99999-8888" e "11 9 9999 8888".
                        SELECT '%' || string_agg(substr(d.n, g.i, tam_g.tam), ' ') || '%'
                          FROM (SELECT regexp_replace(a, '\D', '', 'g') AS n
                                  FROM unnest(v_alvos) AS a
                                 WHERE a ~ '[0-9]'
                                   AND length(regexp_replace(a, '\D', '', 'g')) >= 8) d
                         CROSS JOIN generate_series(2, 6) AS tam_g(tam)
                         CROSS JOIN LATERAL generate_series(1, length(d.n), tam_g.tam) AS g(i)
                         GROUP BY d.n, g.i
                      ) p
                  )) || '::text[]';

  FOR v_rec IN
    SELECT c.table_name AS t,
           array_agg(c.column_name::text ORDER BY c.column_name) AS cols,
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
    HAVING c.table_name NOT LIKE '\_%'
    ORDER BY c.table_name
  LOOP
    BEGIN
      IF v_rec.pk IS NULL THEN
        RAISE EXCEPTION 'sem primary key de coluna unica: update por caminho nao aplicavel';
      END IF;

      -- Teste completo. O valor cru e comparado primeiro; o regexp_replace do
      -- valor so e pago quando o alvo tem digito.
      --
      -- O coalesce(col,'null') LIKE e pre-filtro de LINHA, nao de valor: diz
      -- apenas se vale chamar jsonb_folhas nesta linha. Em jsonb puro (sem
      -- ::text) o LIKE usa a comparacao de texto JSONB do proprio tipo e custa
      -- 4,4s nas 4 colunas de audit_logs, contra 29s por coluna so de
      -- jsonb_folhas. O filtro e conservador de proposito: casa se QUALQUER
      -- alvo aparece no texto, e o teste exato abaixo continua decidindo o que
      -- e PII. Alvo com digito so casa o pre-filtro pela forma crua quando esta
      -- gravado cru; telefone formatado entra pela forma reduzida a digitos.
      v_cond := '(' || (
        SELECT string_agg(
          format(
            '(coalesce(t1.%1$I, ''null''::jsonb)::text LIKE ANY(%2$s)'
            || ' AND EXISTS (SELECT 1 FROM public.jsonb_folhas(t1.%1$I) f'
            || ' WHERE lower(f.chave) = ANY(%3$s)'
            || ' AND (f.valor = ANY(%4$s)'
            || ' OR (regexp_replace(f.valor, ''\D'', '''', ''g'') <> '''''
            || ' AND regexp_replace(f.valor, ''\D'', '''', ''g'') = ANY(%5$s)))))',
            col, v_like_sql, v_chaves_sql, v_alvos_sql, v_dig_sql
          ),
          ' OR '
        )
        FROM unnest(v_rec.cols) AS col
      ) || ')';
      IF p_dry_run THEN
        v_sql := 'SELECT count(*) FROM public.' || quote_ident(v_rec.t)
                 || ' t1 WHERE ' || v_cond;
        EXECUTE v_sql INTO v_n;
      ELSE
        -- A reescrita roda no LATERAL apenas para as linhas que casaram. No
        -- FROM anterior ela era calculada para toda linha da tabela antes do
        -- join, e cada reescrita percorre o jsonb varias vezes.
        v_sql := 'UPDATE public.' || quote_ident(v_rec.t) || ' t SET '
                 || (SELECT string_agg(format('%1$I = n.%1$I', col), ', ')
                       FROM unnest(v_rec.cols) AS col)
                 || ' FROM (SELECT t0.' || quote_ident(v_rec.pk) || ' AS pk'
                 || (SELECT string_agg(format(', n.%1$I', col), ' ')
                       FROM unnest(v_rec.cols) AS col)
                 || ' FROM (SELECT t1.' || quote_ident(v_rec.pk) || ' AS pk, t1.*'
                 || ' FROM public.' || quote_ident(v_rec.t) || ' t1'
                 || ' WHERE ' || v_cond || ') t0, LATERAL (SELECT '
                 || (SELECT string_agg(
                       format('public.jsonb_pii_reescrever(t0.%1$I, %2$s, %3$s, %4$L) AS %1$I',
                              col, v_chaves_sql, v_alvos_sql, v_nome),
                       ', ')
                       FROM unnest(v_rec.cols) AS col)
                 || ') n) n'
                 || ' WHERE t.' || quote_ident(v_rec.pk) || ' = n.pk';
        EXECUTE v_sql;
        GET DIAGNOSTICS v_n = ROW_COUNT;
      END IF;

      IF v_n > 0 THEN
        v_tabelas := v_tabelas || jsonb_build_object(v_rec.t, v_n);
        v_total := v_total + v_n;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Tabela problematica nao derruba a varredura; fica registrada no retorno
      -- e marca a varredura como incompleta.
      v_erros := v_erros || jsonb_build_object(v_rec.t, SQLERRM);
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'dry_run',         p_dry_run,
    'completo',        (v_erros = '{}'::jsonb),
    'linhas_afetadas', v_total,
    'por_tabela',      v_tabelas,
    'erros',           v_erros,
    'chaves_varridas', v_chaves
  );
END;
$function$
