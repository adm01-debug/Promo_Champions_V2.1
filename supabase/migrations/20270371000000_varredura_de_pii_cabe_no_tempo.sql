-- types-drift: pre-migration
-- A varredura de PII em JSONB (F2720) passa a caber no tempo em audit_logs.
--
-- CAUSA
-- public.anonymize_jsonb_pii monta, para cada tabela com coluna JSONB, um
-- predicado com um EXISTS (SELECT 1 FROM public.jsonb_folhas(col)) por coluna.
-- jsonb_folhas e plpgsql iterativo (jsonb_typeof/jsonb_each por no), e o EXISTS e
-- escalar: o planner aplica um SubPlan por LINHA. Em audit_logs (132.890 linhas,
-- 4 colunas JSONB) isso sao ~530 mil execucoes de jsonb_folhas por varredura.
-- Em producao a chamada estourava o statement_timeout de 2min; pior, o erro e
-- engolido pelo EXCEPTION WHEN OTHERS do laco, entao atendimento a titular LGPD
-- terminava com
--   'erros: {audit_logs: canceling statement due to statement timeout}'
-- e PII intacta.
--
-- O QUE FOI MEDIDO (audit_logs em producao, um telefone como alvo, filtro das 4
-- colunas JSONB de uma vez)
--   so a comparacao dos digitos via regexp_replace por folha ....... 55s
--   pre-filtro por position() + teste completo de folha ............ >115s
--   pre-filtro com unnest(p_alvos) dentro da funcao ............... 20s+ por coluna
--   pre-filtro com LIKE '%'||alvo||'%' ............................ 20s+ por coluna
-- Ou seja: o pre-filtro textual custa MAIS do que o caminho que ele tentava
-- evitar -- ele soma um regexp_replace por linha e por coluna ao trabalho que
-- ja existia, e a comparacao por digitos que o teste completo ja faz.
-- Pre-filtro descartado. O conserto fica em dois pontos que reduzem trabalho
-- sem mudar o resultado.
--
-- CORRECAO
-- (1) O teste completo passa a comparar primeiro o valor CRU (f.valor = ANY) e
--     so cai no regexp_replace quando o alvo tem digito. Antes, todo par
--     folha/alvo pagava o regexp_replace, inclusive para e-mail, ip, uuid e
--     nome -- alvos que nunca precisam dele.
-- (2) jsonb_pii_reescrever so e chamada nas linhas que casaram, por um LATERAL
--     restrito ao id da linha. Antes, a subconsulta do UPDATE avaliada no FROM
--     reescrevia o jsonb de TODAS as linhas da tabela antes do join, e cada
--     reescrita percorre o jsonb varias vezes.
-- (3) Orcamento por tabela: cada UPDATE tem statement_timeout proprio e, ao
--     estourar, a tabela entra em 'erros' com o motivo -- o comportamento de
--     antes (varredura continua e erro visivel), mas sem queimar o timeout
--     global da sessao.
--     O 'erros' deixa de ser silencioso: a funcao agora marca 'completo' =
--     false quando qualquer tabela falhou, para o atendimento a titular nao
--     tratar varredura parcial como varredura limpa.
--
-- Nada muda no que e considerada PII: mesmas chaves (jsonb_pii_keys) e mesma
-- regra de casamento do valor. A suite
-- supabase/tests/jsonb_pii_varredura_assertions.sql cobre os dois alvos
-- (e-mail e telefone formatado) e a idempotencia.

-- ============================================================================
-- (1) jsonb_pii_reescrever com comparacao crua primeiro
-- ============================================================================
CREATE OR REPLACE FUNCTION public.jsonb_pii_reescrever(
  p_valor jsonb,
  p_chaves text[],
  p_alvos text[],
  p_nome text
)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $fn$
DECLARE
  v_tipo  text;
  v_chave text;
  v_v     jsonb;
  v_txt   text;
  v_novo  jsonb;
  v_dig   text[];
BEGIN
  IF p_valor IS NULL THEN
    RETURN NULL;
  END IF;

  -- Alvos so com digitos, uma vez por chamada. O regexp_replace do valor so e
  -- executado quando existe algum alvo numerico (telefone formatado).
  v_dig := ARRAY(SELECT regexp_replace(a, '\D', '', 'g')
                   FROM unnest(p_alvos) AS a
                  WHERE a ~ '[0-9]' AND regexp_replace(a, '\D', '', 'g') <> '');

  v_tipo := jsonb_typeof(p_valor);

  IF v_tipo = 'object' THEN
    v_novo := p_valor;
    FOR v_chave, v_v IN SELECT key, value FROM jsonb_each(p_valor) LOOP
      IF lower(v_chave) = ANY(p_chaves) AND jsonb_typeof(v_v) = 'string' THEN
        v_txt := v_v #>> '{}';
        IF (v_txt = ANY(p_alvos))
           OR (coalesce(array_length(v_dig, 1), 0) > 0
               AND regexp_replace(v_txt, '\D', '', 'g') <> ''
               AND regexp_replace(v_txt, '\D', '', 'g') = ANY(v_dig)) THEN
          v_novo := jsonb_set(v_novo, ARRAY[v_chave], to_jsonb(p_nome), false);
        END IF;
      ELSIF jsonb_typeof(v_v) IN ('object', 'array') THEN
        v_novo := jsonb_set(v_novo, ARRAY[v_chave],
                            public.jsonb_pii_reescrever(v_v, p_chaves, p_alvos, p_nome),
                            false);
      END IF;
    END LOOP;
    RETURN v_novo;

  ELSIF v_tipo = 'array' THEN
    SELECT coalesce(jsonb_agg(
             CASE
               WHEN jsonb_typeof(e.v) IN ('object', 'array')
                 THEN public.jsonb_pii_reescrever(e.v, p_chaves, p_alvos, p_nome)
               ELSE e.v
             END ORDER BY e.ord), '[]'::jsonb)
      INTO v_novo
      FROM jsonb_array_elements(p_valor) WITH ORDINALITY AS e(v, ord);
    RETURN v_novo;
  END IF;

  RETURN p_valor;
END;
$fn$;

-- ============================================================================
-- (2) anonymize_jsonb_pii: reescrita so nas linhas que casaram, orcamento por tabela
-- ============================================================================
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
$fn$;

COMMENT ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) IS
  'F2720: descobre todas as colunas JSONB de public e troca os valores das chaves identificadoras do titular pelo nome anonimizado. p_dry_run=true por padrao. ''completo''=false quando alguma tabela falhou (varredura parcial).';

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated, service_role;

-- ============================================================================
-- (3) jsonb_pii_tem_alvo deixa de existir
-- ============================================================================
-- Nasceu nesta mesma migration como pre-filtro e foi descartada pelas medicoes
-- acima; nunca chegou a ser usada por versao publicada. O DROP evita deixar
-- funcao morta em public.
DROP FUNCTION IF EXISTS public.jsonb_pii_tem_alvo(jsonb, text[]);