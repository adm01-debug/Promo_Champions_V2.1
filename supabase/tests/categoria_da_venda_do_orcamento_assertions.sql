-- pre-migration: SELECT (position($$v_territory_id, 'brindes'$$ IN pg_get_functiondef('public.fn_convert_quote_to_sale(uuid)'::regprocedure)) > 0)::int
-- Asserções da migration 20270398000000 (venda criada de orçamento nasce com categoria 'brindes').
--
-- Transacional (BEGIN ... ROLLBACK): não deixa dado. Feito para Postgres DESCARTÁVEL
-- (supabase/postgres + supabase/schema.sql, duas passadas).
--
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/categoria_da_venda_do_orcamento_assertions.sql
--
-- Cenários: (1) orçamento sem venda prévia gera venda 'brindes'; (2) converter de novo não cria outra;
-- (3) venda que já existe é aproveitada e mantém a categoria que tinha.
BEGIN;

CREATE FUNCTION pg_temp.exige(ok boolean, m text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'falhou: %', m; END IF; END $$;

INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-0000000039e1', 'vend.e398@teste.local');
INSERT INTO public.salespeople (id, name, auth_user_id, is_active)
VALUES ('b0000000-0000-4000-8000-0000000039e1', 'Vendedor E398', 'a0000000-0000-4000-8000-0000000039e1', true);
INSERT INTO public.clients (id, name) VALUES ('c1000000-0000-4000-8000-0000000039e1', 'Prova E398');

-- o orçamento nasce em rascunho: só sai dele com a prova de aprovação do cliente
INSERT INTO public.quotes (id, client_name, title, status, source, client_id, created_by, total_value, subtotal)
SELECT ('d1000000-0000-4000-8000-0000000039e' || n)::uuid, 'Prova E398', 'e398-' || n, 'draft', 'manual',
       'c1000000-0000-4000-8000-0000000039e1', 'b0000000-0000-4000-8000-0000000039e1', 4000, 4000
  FROM generate_series(1, 2) n;
INSERT INTO public.quote_items (quote_id, product_name, quantity, unit_price, total_price)
SELECT ('d1000000-0000-4000-8000-0000000039e' || n)::uuid, 'Caneca E398', 100, 40, 4000 FROM generate_series(1, 2) n;
INSERT INTO public.quote_client_approval_evidence (id, quote_id, source, sender_email)
SELECT ('f1000000-0000-4000-8000-0000000039e' || n)::uuid, ('d1000000-0000-4000-8000-0000000039e' || n)::uuid,
       'fuxico', 'compras@cliente.example' FROM generate_series(1, 2) n;

-- o segundo orçamento já tem venda do funil, de outra categoria
INSERT INTO public.sales (id, client_name, product_name, amount, status, salesperson_id, category)
VALUES ('c0000000-0000-4000-8000-0000000039e2', 'Prova E398', 'Caneca E398', 4000, 'proposal',
        'b0000000-0000-4000-8000-0000000039e1', 'service');
UPDATE public.quotes SET sale_id = 'c0000000-0000-4000-8000-0000000039e2'
 WHERE id = 'd1000000-0000-4000-8000-0000000039e2';

UPDATE public.quotes SET status = 'approved',
       approval_evidence_id = ('f1000000-0000-4000-8000-0000000039e' || right(title, 1))::uuid
 WHERE title LIKE 'e398-%';

SELECT set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-0000000039e1","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-0000000039e1', true),
       set_config('request.jwt.claim.role', 'authenticated', true);

-- (1) venda nova
SELECT public.fn_convert_quote_to_sale('d1000000-0000-4000-8000-0000000039e1');
SELECT pg_temp.exige((SELECT s.category = 'brindes' AND s.source = 'quote_conversion' AND s.status = 'won'
    FROM public.quotes q JOIN public.sales s ON s.id = q.sale_id WHERE q.id = 'd1000000-0000-4000-8000-0000000039e1'),
  'venda criada do orcamento nasce como brindes');

-- (2) repetir não cria outra venda
SELECT public.fn_convert_quote_to_sale('d1000000-0000-4000-8000-0000000039e1');
SELECT pg_temp.exige((SELECT count(*) = 1 FROM public.sales WHERE salesperson_id = 'b0000000-0000-4000-8000-0000000039e1'
    AND source = 'quote_conversion'), 'conversao repetida nao duplica a venda');

-- (3) venda aproveitada
SELECT public.fn_convert_quote_to_sale('d1000000-0000-4000-8000-0000000039e2');
SELECT pg_temp.exige((SELECT q.status = 'converted' AND q.sale_id = 'c0000000-0000-4000-8000-0000000039e2' AND s.category = 'service'
    FROM public.quotes q JOIN public.sales s ON s.id = q.sale_id WHERE q.id = 'd1000000-0000-4000-8000-0000000039e2'),
  'venda aproveitada mantem a categoria');
SELECT pg_temp.exige((SELECT count(*) = 2 FROM public.sales WHERE salesperson_id = 'b0000000-0000-4000-8000-0000000039e1'),
  'conversao com venda existente nao cria outra');

ROLLBACK;
