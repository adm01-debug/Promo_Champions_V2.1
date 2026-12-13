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
BEGIN
  SELECT count(*) INTO v_intrusas
    FROM public.quotes
   WHERE total_value <> round(total_value, 2)
      OR subtotal <> round(subtotal, 2)
      OR coalesce(discount_amount, 0) <> round(coalesce(discount_amount, 0), 2);

  IF v_intrusas > 0 THEN
    RAISE EXCEPTION
      'Etapa 080 abortada: % orcamento(s) em public.quotes tem mais de 2 casas decimais; numeric(15,2) arredondaria esse dado. Leve o numero ao dono e decida antes de aplicar.',
      v_intrusas;
  END IF;

  EXECUTE 'ALTER TABLE public.quotes
             ALTER COLUMN total_value     TYPE numeric(15,2),
             ALTER COLUMN subtotal        TYPE numeric(15,2),
             ALTER COLUMN discount_amount TYPE numeric(15,2)';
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

DO $$
DECLARE
  v_produtos bigint;
  v_clientes bigint;
BEGIN
  SELECT count(*) INTO v_produtos FROM public.products WHERE price <> round(price, 2);
  SELECT count(*) INTO v_clientes FROM public.clients  WHERE total_value <> round(total_value, 2);

  IF v_produtos > 0 OR v_clientes > 0 THEN
    RAISE EXCEPTION
      'Etapa 082 abortada: % produto(s) e % cliente(s) com valor fora de 2 casas; numeric(12,2) arredondaria esse dado (products.price aparece no relatorio publico de embed). Leve os numeros ao dono.',
      v_produtos, v_clientes;
  END IF;

  EXECUTE 'ALTER TABLE public.products ALTER COLUMN price       TYPE numeric(12,2)';
  EXECUTE 'ALTER TABLE public.clients  ALTER COLUMN total_value TYPE numeric(12,2)';
END $$;
