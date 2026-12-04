-- F2720 — PII em JSONB livre passa a ser varrida.
--
-- docs/LGPD.md:97 registrava como limitação conhecida: anonymize_data_subject
-- só limpava colunas JSONB nomeadas explicitamente. Em produção existem 188
-- colunas jsonb em 141 tabelas de public — manter lista à mão é impossível e
-- garante que a próxima coluna criada nasça fora da anonimização.
--
-- Aqui a descoberta é feita no catálogo (information_schema), não numa lista:
-- toda coluna jsonb/json de public entra na varredura. O que sai da varredura é
-- decidido por DADO, não por nome de tabela: só as chaves cujo VALOR bate com
-- um identificador do titular são sobrescritas. Um campo `status` num metadata
-- qualquer não é tocado.
--
-- Dois guardrails para não virar bomba:
--   1. p_dry_run devolve o que SERIA alterado e não altera nada — é o modo
--      para rodar em produção e revisar antes.
--   2. o UPDATE é feito por tabela, em bloco próprio, com EXCEPTION: uma tabela
--      que falhe (permissão, tipo estranho) não aborta a anonimização das
--      outras; a falha aparece em v_erros no retorno.
--
-- Escopo do match: chave (recursiva, qualquer profundidade) cujo nome case com
-- um identificador E cujo valor seja string. Não faz match em substring de
-- texto livre (isso exigiria varrer todo texto e produziria falso positivo em
-- nome de empresa que contém o e-mail do contato, por exemplo).

CREATE OR REPLACE FUNCTION public.jsonb_pii_keys()
RETURNS text[]
LANGUAGE sql
IMMUTABLE
AS $fn$
  -- Nomes de chave que guardam identificador de titular. Comparação em
  -- minúsculas e por igualdade exata com o nome normalizado da chave.
  SELECT ARRAY[
    'email', 'e_mail', 'mail', 'emailaddress', 'email_address',
    'phone', 'telefone', 'celular', 'whatsapp', 'mobile', 'phonenumber', 'phone_number',
    'ip', 'ip_address', 'ipaddress', 'client_ip', 'remote_ip', 'user_ip',
    'cpf', 'cnpj', 'cpf_cnpj', 'tax_id', 'document', 'documento',
    'full_name', 'nome', 'name', 'contact_name', 'customer_name', 'client_name',
    'first_name', 'last_name', 'nome_completo', 'sobrenome'
  ]::text[];
$fn$;

COMMENT ON FUNCTION public.jsonb_pii_keys() IS
  'F2720: nomes de chave JSONB cujo valor string e identificador de titular.';

-- Achata um jsonb em (caminho, chave, valor) para toda folha string dentro de
-- um objeto, em qualquer profundidade. Iterativo de proposito: a versao
-- recursiva em SQL estourava max_stack_depth.
CREATE OR REPLACE FUNCTION public.jsonb_folhas(p_valor jsonb)
RETURNS TABLE (caminho jsonb, chave text, valor text)
LANGUAGE plpgsql
IMMUTABLE
AS $fn$
DECLARE
  v_pendentes jsonb[] := ARRAY[p_valor];
  v_caminhos  jsonb[] := ARRAY['{}'::jsonb];
  v_atual     jsonb;
  v_caminho   jsonb;
  v_tipo      text;
  v_k         text;
  v_v         jsonb;
  v_idx       int;
BEGIN
  WHILE coalesce(array_length(v_pendentes, 1), 0) > 0 LOOP
    v_atual     := v_pendentes[1];
    v_caminho   := v_caminhos[1];
    v_pendentes := v_pendentes[2:];
    v_caminhos  := v_caminhos[2:];

    IF v_atual IS NULL THEN CONTINUE; END IF;
    v_tipo := jsonb_typeof(v_atual);

    IF v_tipo = 'object' THEN
      FOR v_k, v_v IN SELECT key, value FROM jsonb_each(v_atual) LOOP
        IF jsonb_typeof(v_v) = 'string' THEN
          caminho := v_caminho || to_jsonb(v_k);
          chave   := v_k;
          valor   := v_v #>> '{}';
          RETURN NEXT;
        ELSIF jsonb_typeof(v_v) IN ('object', 'array') THEN
          v_pendentes := v_pendentes || v_v;
          v_caminhos  := v_caminhos  || (v_caminho || to_jsonb(v_k));
        END IF;
      END LOOP;
    ELSIF v_tipo = 'array' THEN
      v_idx := 0;
      FOR v_v IN SELECT value FROM jsonb_array_elements(v_atual) LOOP
        IF jsonb_typeof(v_v) IN ('object', 'array') THEN
          v_pendentes := v_pendentes || v_v;
          v_caminhos  := v_caminhos  || (v_caminho || to_jsonb(v_idx));
        END IF;
        v_idx := v_idx + 1;
      END LOOP;
    END IF;
  END LOOP;
  RETURN;
END;
$fn$;

COMMENT ON FUNCTION public.jsonb_folhas(jsonb) IS
  'F2720: achata jsonb em (caminho, chave, valor) de toda folha string dentro de objeto, em qualquer profundidade.';

-- Reescreve toda folha string cuja CHAVE esteja em p_chaves e cujo VALOR seja
-- um identificador de p_alvos. Preserva ordem, tipos nao-string e chaves nao
-- identificadoras.
CREATE OR REPLACE FUNCTION public.jsonb_pii_reescrever(
  p_valor  jsonb,
  p_chaves text[],
  p_alvos  text[],
  p_nome   text
)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $fn$
DECLARE
  v_tipo text := jsonb_typeof(p_valor);
  v_res  jsonb;
  v_k    text;
  v_v    jsonb;
  v_arr  jsonb := '[]'::jsonb;
BEGIN
  IF p_valor IS NULL THEN RETURN NULL; END IF;

  IF v_tipo = 'object' THEN
    v_res := '{}'::jsonb;
    FOR v_k, v_v IN SELECT key, value FROM jsonb_each(p_valor) LOOP
      IF jsonb_typeof(v_v) = 'string'
         AND lower(v_k) = ANY(p_chaves)
         AND ((v_v #>> '{}') = ANY(p_alvos)
              -- Telefone costuma vir formatado; compara tambem so os digitos.
              OR (regexp_replace(v_v #>> '{}', '\D', '', 'g') <> ''
                  AND regexp_replace(v_v #>> '{}', '\D', '', 'g') = ANY(p_alvos))) THEN
        v_res := v_res || jsonb_build_object(v_k, p_nome);
      ELSE
        v_res := v_res || jsonb_build_object(v_k, public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome));
      END IF;
    END LOOP;
    RETURN v_res;
  END IF;

  IF v_tipo = 'array' THEN
    FOR v_v IN SELECT value FROM jsonb_array_elements(p_valor) LOOP
      v_arr := v_arr || jsonb_build_array(public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome));
    END LOOP;
    RETURN v_arr;
  END IF;

  RETURN p_valor;
END;
$fn$;

COMMENT ON FUNCTION public.jsonb_pii_reescrever(jsonb, text[], text[], text) IS
  'F2720: troca por p_nome toda folha string cuja chave esteja em p_chaves e cujo valor seja identificador de p_alvos.';

-- Varre e substitui identificadores em chaves JSONB de todas as tabelas de public.
-- p_dry_run=true (default) so RELATA. Para aplicar, p_dry_run=false.
CREATE OR REPLACE FUNCTION public.anonymize_jsonb_pii(
  p_subject_email text DEFAULT NULL,
  p_subject_id    uuid DEFAULT NULL,
  p_phone         text DEFAULT NULL,
  p_ip            text DEFAULT NULL,
  p_dry_run       boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_token   text;
  v_nome    text;
  v_chaves  text[] := public.jsonb_pii_keys();
  v_alvos   text[];
  v_total   bigint := 0;
  v_tabelas jsonb := '{}'::jsonb;
  v_erros   jsonb := '{}'::jsonb;
  v_n       bigint;
  v_rec     record;
  v_cond    text;
  v_sets    text;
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

      -- A linha entra se alguma coluna jsonb tiver, em qualquer profundidade,
      -- uma chave identificadora cujo valor seja um identificador do titular.
      v_cond := (
        SELECT string_agg(
          format(
            'EXISTS (SELECT 1 FROM public.jsonb_folhas(%1$I) f WHERE lower(f.chave) = ANY(%2$L) AND (f.valor = ANY(%3$L) OR (regexp_replace(f.valor, ''\D'', '''', ''g'') <> '''' AND regexp_replace(f.valor, ''\D'', '''', ''g'') = ANY(%3$L))))',
            col, v_chaves, v_alvos
          ),
          ' OR '
        )
        FROM unnest(v_rec.cols) AS col
      );

      v_sets := (
        SELECT string_agg(format('%1$I = n.%1$I', col), ', ')
        FROM unnest(v_rec.cols) AS col
      );

      v_novos := (
        SELECT string_agg(
          format('public.jsonb_pii_reescrever(t0.%1$I, %2$L, %3$L, %4$L) AS %1$I',
                 col, v_chaves, v_alvos, v_nome),
          ', '
        )
        FROM unnest(v_rec.cols) AS col
      );

      IF p_dry_run THEN
        v_sql := 'SELECT count(*) FROM public.' || quote_ident(v_rec.t)
                 || ' WHERE ' || v_cond;
        EXECUTE v_sql INTO v_n;
      ELSE
        v_sql := 'UPDATE public.' || quote_ident(v_rec.t) || ' t SET ' || v_sets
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
$fn$;

COMMENT ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) IS
  'F2720: descobre todas as colunas JSONB de public e troca os valores das chaves identificadoras do titular pelo nome anonimizado. p_dry_run=true por padrao.';

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated, service_role;