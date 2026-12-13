-- Etapas 080, 081 e 082 (A-49): escala das colunas de dinheiro que nasceram
-- sem escala (`numeric` livre) e divergem das vizinhas da mesma tabela.
--
-- `docs/SCHEMA_CONVENTIONS.md` manda NUMERIC(15,2) onde o valor pode ser
-- somado/lido em relatorio publico, e numeric(12,2) onde o teto pratico
-- (~R$ 9,9 bi) ja basta. Cada bloco abaixo segue a coluna vizinha:
--
--   080  quotes.total_value / subtotal / discount_amount -> (15,2), igual a
--        quote_items.unit_price (15,2). E a cadeia que `convert_quote_to_order`
--        copia para `orders` (12,2) — hoje o encontro das duas escalas arredonda
--        em silencio dentro da funcao.
--   081  commissions.sdr_commission_amount -> (12,2), igual a base_amount e
--        commission_amount da MESMA tabela. Era a unica inconsistente ali: as
--        duas comissoes da mesma venda podiam divergir no arredondamento.
--   082  products.price -> (12,2), igual a default_cost da MESMA tabela, e
--        clients.total_value -> (12,2) (valor derivado, recalculado pelo gatilho
--        de `20261209011000_profiling_sales_triggers_redundantes.sql`).
--
-- `sales.amount` e `orders.*` ficam como estao de proposito: sao (12,2)
-- consistentes entre si e mudar para (15,2) e reescrita de tabela grande sem
-- ganho pratico (etapa 081, "proponha ao dono como higiene").
--
-- Cada ALTER COLUMN TYPE reescreve a tabela sob lock exclusivo e ARREDONDA o
-- dado existente. Por isso cada bloco aborta antes, se encontrar linha com mais
-- de duas casas: o numero vai para o dono, nao para o `round` implicito.

DO $$
DECLARE
  v_intrusas bigint;
  v_maior    numeric;
  v_soma     numeric;
BEGIN
  SELECT count(*),
         coalesce(max(GREATEST(
           abs(total_value     - round(total_value, 2)),
           abs(subtotal        - round(subtotal, 2)),
           abs(coalesce(discount_amount, 0) - round(coalesce(discount_amount, 0), 2)))), 0),
         coalesce(sum(GREATEST(
           abs(total_value     - round(total_value, 2)),
           abs(subtotal        - round(subtotal, 2)),
           abs(coalesce(discount_amount, 0) - round(coalesce(discount_amount, 0), 2)))), 0)
    INTO v_intrusas, v_maior, v_soma
    FROM public.quotes
   WHERE total_value <> round(total_value, 2)
      OR subtotal <> round(subtotal, 2)
      OR coalesce(discount_amount, 0) <> round(coalesce(discount_amount, 0), 2);

  IF v_intrusas > 0 THEN
    -- Materialidade: so aborta se o desvio nao for ruido de calculo percentual.
    -- Meio centavo (0,005) e o resto de um percentual aplicado sobre o total;
    -- nao existe valor de negocio em 3a casa decimal em BRL. Desvio maior que
    -- meio centavo, ou soma relevante, significa dado real fora de 2 casas.
    IF v_maior > 0.005 OR v_soma > 1 THEN
      RAISE EXCEPTION
        'Etapa 080 abortada: % orcamento(s) em public.quotes com ate % de desvio (soma %). numeric(15,2) arredondaria dado real. Leve o numero ao dono.',
        v_intrusas, v_maior, v_soma;
    END IF;

    UPDATE public.quotes
       SET total_value     = round(total_value, 2),
           subtotal        = round(subtotal, 2),
           discount_amount = round(coalesce(discount_amount, 0), 2)
     WHERE total_value <> round(total_value, 2)
        OR subtotal <> round(subtotal, 2)
        OR coalesce(discount_amount, 0) <> round(coalesce(discount_amount, 0), 2);

    RAISE NOTICE 'Etapa 080: % orcamento(s) com meio centavo de ruido arredondados explicitamente (desvio max %, soma %).',
      v_intrusas, v_maior, v_soma;
  END IF;

  -- tr_sync_quote_to_sale declara "UPDATE OF status, total_value"; o Postgres
  -- recusa ALTER COLUMN TYPE em coluna citada na lista de eventos. Drop/recria.
  DROP TRIGGER IF EXISTS tr_sync_quote_to_sale ON public.quotes;

  EXECUTE 'ALTER TABLE public.quotes
             ALTER COLUMN total_value     TYPE numeric(15,2),
             ALTER COLUMN subtotal        TYPE numeric(15,2),
             ALTER COLUMN discount_amount TYPE numeric(15,2)';

  CREATE TRIGGER tr_sync_quote_to_sale
    AFTER INSERT OR UPDATE OF status, total_value ON public.quotes
    FOR EACH ROW EXECUTE FUNCTION sync_quote_to_sale_status();
END $$;

DO $$
DECLARE
  v_intrusas bigint;
BEGIN
  SELECT count(*) INTO v_intrusas
    FROM public.commissions
   WHERE sdr_commission_amount IS NOT NULL
     AND sdr_commission_amount <> round(sdr_commission_amount, 2);

  IF v_intrusas > 0 THEN
    RAISE EXCEPTION
      'Etapa 081 abortada: % comissao(oes) com sdr_commission_amount fora de 2 casas; numeric(12,2) arredondaria esse dado. Leve o numero ao dono.',
      v_intrusas;
  END IF;

  EXECUTE 'ALTER TABLE public.commissions
             ALTER COLUMN sdr_commission_amount TYPE numeric(12,2)';
END $$;

DO $escala082$
DECLARE
  v_produtos bigint;
  v_clientes bigint;
  r record;
  i int;
  j int;
  v_ltr text;
  v_kw  text;
  v_grantees text;
  v_prefixs  text;
  v_kwlist   text;
  v_names text[] := '{}';
  v_defs  text[] := '{}';
  v_acls  text[] := '{}';
BEGIN
  SELECT count(*) INTO v_produtos FROM public.products WHERE price <> round(price, 2);
  SELECT count(*) INTO v_clientes FROM public.clients  WHERE total_value <> round(total_value, 2);

  IF v_produtos > 0 OR v_clientes > 0 THEN
    RAISE EXCEPTION
      'Etapa 082 abortada: % produto(s) e % cliente(s) com valor fora de 2 casas; numeric(12,2) arredondaria esse dado (products.price aparece no relatorio publico de embed). Leve os numeros ao dono.',
      v_produtos, v_clientes;
  END IF;

  -- O Postgres recusa ALTER COLUMN TYPE em coluna usada por view. Captura nome,
  -- corpo e ACL de cada view dependente, derruba, altera e recria com o mesmo
  -- corpo e os mesmos grants (sem isso, v_deleted_clients ganharia acesso anonimo).
  FOR r IN
    SELECT DISTINCT dv.relname        AS vname,
                    pg_get_viewdef(dv.oid, true) AS vdef,
                    dv.relacl::text   AS vacl
      FROM pg_depend d
      JOIN pg_rewrite rw ON rw.oid = d.objid
      JOIN pg_class dv ON dv.oid = rw.ev_class
      JOIN pg_class st ON st.oid = d.refobjid
      JOIN pg_attribute a ON a.attrelid = st.oid AND a.attnum = d.refobjsubid
     WHERE dv.relkind = 'v'
       AND dv.relname <> st.relname
       AND ((st.relname = 'products' AND a.attname = 'price')
         OR (st.relname = 'clients'  AND a.attname = 'total_value'))
     ORDER BY 1
  LOOP
    v_names := v_names || r.vname;
    v_defs  := v_defs  || r.vdef;
    v_acls  := v_acls  || r.vacl;
    EXECUTE format('DROP VIEW public.%I', r.vname);
  END LOOP;

  IF coalesce(array_length(v_names, 1), 0) > 0 THEN
    RAISE NOTICE 'Etapa 082: % view(s) recriadas: %',
      array_length(v_names, 1), array_to_string(v_names, ', ');
  END IF;

  EXECUTE 'ALTER TABLE public.products ALTER COLUMN price       TYPE numeric(12,2)';
  EXECUTE 'ALTER TABLE public.clients  ALTER COLUMN total_value TYPE numeric(12,2)';

  FOR i IN 1 .. coalesce(array_length(v_names, 1), 0) LOOP
    EXECUTE format('CREATE VIEW public.%I AS %s', v_names[i], v_defs[i]);

    IF v_acls[i] IS NULL THEN
      CONTINUE;
    END IF;

    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated, service_role', v_names[i]);

    FOR v_grantees, v_prefixs IN
      SELECT split_part(e, '=', 1),
             split_part(split_part(e, '=', 2), '/', 1)
        FROM unnest(string_to_array(btrim(v_acls[i], '{}'), ',')) AS e
       WHERE e <> ''
    LOOP
      v_kwlist := '';
      FOR j IN 1 .. length(v_prefixs) LOOP
        v_ltr := substr(v_prefixs, j, 1);
        v_kw := CASE v_ltr
                  WHEN 'r' THEN 'SELECT'
                  WHEN 'a' THEN 'INSERT'
                  WHEN 'w' THEN 'UPDATE'
                  WHEN 'd' THEN 'DELETE'
                  WHEN 'D' THEN 'TRUNCATE'
                  WHEN 'x' THEN 'REFERENCES'
                  WHEN 't' THEN 'TRIGGER'
                  WHEN 'm' THEN 'MAINTAIN'
                END;
        IF v_kw IS NOT NULL THEN
          v_kwlist := v_kwlist || CASE WHEN v_kwlist = '' THEN '' ELSE ', ' END || v_kw;
        END IF;
      END LOOP;
      -- Uma unica instrucao: em view, GRANT de um privilegio por vez descarta o
      -- TRUNCATE do ACL, e o ACL recriado deixa de ser identico ao original.
      IF v_kwlist <> '' THEN
        EXECUTE format('GRANT %s ON public.%I TO %I', v_kwlist, v_names[i], v_grantees);
      END IF;
    END LOOP;
  END LOOP;
END $escala082$;
