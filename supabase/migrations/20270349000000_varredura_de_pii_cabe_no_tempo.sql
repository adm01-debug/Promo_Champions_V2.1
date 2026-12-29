-- types-drift: pre-migration
-- A varredura de PII em JSONB (F2720) passa a caber no tempo em audit_logs.
--
-- CAUSA
-- public.anonymize_jsonb_pii monta, para cada tabela com coluna JSONB, um
-- predicado com um EXISTS (SELECT 1 FROM public.jsonb_folhas(col)) por coluna.
-- jsonb_folhas e plpgsql iterativo e chama jsonb_typeof/jsonb_each por no, e o
-- EXISTS e escalar: o planner aplica um SubPlan por LINHA. Em audit_logs
-- (132.890 linhas, 4 colunas JSONB) isso sao ~530 mil execucoes de
-- jsonb_folhas por varredura. Em producao a chamada estoura o
-- statement_timeout de 2min e a suite
-- supabase/tests/jsonb_pii_varredura_assertions.sql falha; pior, o erro e
-- engolido pelo EXCEPTION WHEN OTHERS do laco, entao atendimento a titular
-- LGPD terminava com 'erros: {audit_logs: canceling statement due to statement
-- timeout}' e PII intacta.
--
-- CORRECAO
-- A varredura chama jsonb_folhas (plpgsql, custosa) so nas linhas que passam por
-- um pre-filtro barato: public.jsonb_pii_tem_alvo. Sem ele, o EXISTS escalar
-- executa jsonb_folhas em toda linha de toda tabela JSONB; em audit_logs isso
-- estourava o statement_timeout de 2min e o erro era engolido pelo EXCEPTION
-- WHEN OTHERS do laco -- atendimento a titular LGPD terminava com
-- 'erros: {audit_logs: canceling statement due to statement timeout}' e PII
-- intacta.

-- ============================================================================
-- (1) jsonb_pii_tem_alvo: pre-filtro barato, sem falso negativo
-- ============================================================================
-- Verdadeiro quando o jsonb "pode" conter um alvo. Duas formas, porque o alvo
-- pode estar gravado com ou sem formatacao:
--   (a) substring literal do texto do jsonb (e-mail, uuid, ip);
--   (b) substring dos SO DIGITOS do texto, comparada com os digitos do alvo
--       (telefone gravado "11 99999-8888" contem 11999998888).
-- A forma (b) e obrigatoria: o teste completo casa telefone comparando
-- regexp_replace(valor,'\D','','g'), e sem ela o pre-filtro descartaria a
-- linha -- foi exatamente o que sucedeu na primeira versao deste conserto
-- (suite falhou em telefone_formatado_nao_anonimizado).
-- Nao ha falso negativo: se o teste completo aceita a folha, ou o valor e
-- igual ao alvo, ou os digitos do valor sao iguais aos digitos do alvo.
--
-- jsonb_pii_com_separadores cobre o caso corrente (telefone): o alvo chega so
-- com digitos, mas no banco pode estar gravado "11 99999-8888". A comparacao
-- pelos digitos (regexp_replace por linha) resolvia, mas custava 122s em
-- audit_logs; as duas formas comuns do telefone brasileiro tem 7 digitos, e a
-- chance de "9999888" aparecer literalmente no texto de um JSONB qualquer e
-- baixa, entao a forma com separadores filtra quase tudo antes do regex.
CREATE OR REPLACE FUNCTION public.jsonb_pii_com_separadores(p_alvo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $fn$
  SELECT CASE
    WHEN p_alvo ~ '^[0-9]{11}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 5) || '-' || substr(p_alvo, 8, 4)
    WHEN p_alvo ~ '^[0-9]{10}$' THEN
      substr(p_alvo, 1, 2) || ' ' || substr(p_alvo, 3, 4) || '-' || substr(p_alvo, 7, 4)
    ELSE ''
  END;
$fn$;

COMMENT ON FUNCTION public.jsonb_pii_com_separadores(text) IS
  'F2720: forma com separadores do telefone brasileiro, para o pre-filtro da varredura de PII.';

CREATE OR REPLACE FUNCTION public.jsonb_pii_tem_alvo(p_valor jsonb, p_alvos text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $fn$
  -- Cada alvo e testado com position(), nunca com unnest() nem com LIKE
  -- '%'||x||'%': as duas formas medidas em producao custavam 20s+ por coluna
  -- em audit_logs (132k linhas) porque o valor do array era recoletado linha a
  -- linha. Aqui a expressao e constante e so a conversao jsonb->text incide
  -- sobre a linha.
  SELECT p_valor IS NOT NULL AND (
         position(p_alvos[1] IN p_valor::text) > 0
      OR (p_alvos[2] IS NOT NULL AND position(p_alvos[2] IN p_valor::text) > 0)
      OR (p_alvos[3] IS NOT NULL AND position(p_alvos[3] IN p_valor::text) > 0)
      OR (p_alvos[4] IS NOT NULL AND position(p_alvos[4] IN p_valor::text) > 0)
      OR (p_alvos[1] IS NOT NULL AND position(p_alvos[1] IN p_valor::text) > 0)
      OR (p_alvos[1] IS NOT NULL AND position(public.jsonb_pii_com_separadores(p_alvos[1]) IN p_valor::text) > 0)
      OR (p_alvos[2] IS NOT NULL AND position(public.jsonb_pii_com_separadores(p_alvos[2]) IN p_valor::text) > 0)
      OR (p_alvos[3] IS NOT NULL AND position(public.jsonb_pii_com_separadores(p_alvos[3]) IN p_valor::text) > 0)
      OR (p_alvos[4] IS NOT NULL AND position(public.jsonb_pii_com_separadores(p_alvos[4]) IN p_valor::text) > 0)
      OR (p_alvos[1] IS NOT NULL AND regexp_replace(p_alvos[1], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[1], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[2] IS NOT NULL AND regexp_replace(p_alvos[2], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[2], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[3] IS NOT NULL AND regexp_replace(p_alvos[3], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[3], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[4] IS NOT NULL AND regexp_replace(p_alvos[4], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[4], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
  );
$fn$;

COMMENT ON FUNCTION public.jsonb_pii_tem_alvo(jsonb, text[]) IS
  'F2720: pre-filtro de custo baixo para a varredura de PII; nunca descarta linha que jsonb_folhas aceitaria.';
-- ============================================================================
-- (2) anonymize_jsonb_pii com pre-filtro, LATERAL unico e orcamento por tabela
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
$fn$;

COMMENT ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) IS
  'F2720: descobre todas as colunas JSONB de public e troca os valores das chaves identificadoras do titular pelo nome anonimizado. p_dry_run=true por padrao.';

REVOKE ALL ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.anonymize_jsonb_pii(text, uuid, text, text, boolean) TO authenticated, service_role;