-- types-drift: pre-migration
-- O pedido que sai para Financeiro, Compras e demais setores leva o vendedor de verdade, com o id do
-- Departamento Pessoal; e pedido de teste nao sai.
--
-- Causa: os testes automaticos gravam orcamentos e pedidos com uma conta de teste, sem a marca
-- eh_teste (ela so vinha do cadastro do cliente, e esses orcamentos nao tem cliente). Os pedidos
-- entravam nas filas como se fossem venda, todos com o e-mail da conta de teste.
--
-- 1. salespeople.eh_teste marca as contas de teste e de demonstracao. O orcamento e o pedido herdam a
--    marca do cliente, do vendedor, do orcamento de origem ou, sem vendedor, do prefixo "E2E " dos
--    testes. Quem esta logado nao escolhe a marca.
-- 2. As tres filas (credito, venda e compra) e o barramento nao recebem pedido de teste. O que fica
--    retido e nao e de conta de teste vira notificacao para administrador e gerente.
-- 3. As tres filas levam dp_colaborador_id quando o vendedor ja esta ligado ao DP. O e-mail continua
--    indo: e o do vendedor do pedido.
--
-- Marca 11 contas (3 de teste automatico e 8 de demonstracao). Orcamentos, pedidos e filas que ja
-- existem nao mudam.
--
-- Rollback: DROP dos gatilhos trg_credit_outbox_vendedor, trg_sales_outbox_vendedor e
-- trg_supply_outbox_vendedor; recriar as funcoes tg_quotes_herda_marca_de_teste e
-- tg_orders_herda_marca_de_teste (e os gatilhos) do schema.sql anterior, e
-- private.champions_fato_publicar e private.pedido_formalizado_publicar. A coluna pode ficar.

BEGIN;

-- ------------------------------------------------------------------ 1. a marca
ALTER TABLE public.salespeople ADD COLUMN IF NOT EXISTS eh_teste boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.salespeople.eh_teste IS
  'Conta de teste automatico ou de demonstracao: orcamento e pedido dela nascem com eh_teste e nao saem para outros sistemas.';
UPDATE public.salespeople SET eh_teste = true
 WHERE NOT eh_teste
   AND (email ILIKE '%e2e%' OR name ILIKE '%e2e%' OR email ILIKE '%demo%' OR name ILIKE 'Vendedor Demo%');

CREATE OR REPLACE FUNCTION private.orcamento_e_de_teste(p_client_id uuid, p_vendedor uuid, p_client_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  -- O prefixo so vale sem vendedor: quem vende nao tira o proprio pedido das filas pelo nome do cliente.
  SELECT (p_vendedor IS NULL AND COALESCE(p_client_name ILIKE 'E2E %', false))
      OR EXISTS (SELECT 1 FROM public.clients c WHERE c.id = p_client_id AND c.eh_teste)
      OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor AND s.eh_teste)
$$;

-- Vale tambem para pedido anterior a esta regra, que ficou sem a marca.
CREATE OR REPLACE FUNCTION private.pedido_e_de_teste(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
      LEFT JOIN public.quotes q ON q.id = o.quote_id
     WHERE o.id = p_order_id
       AND (o.eh_teste OR COALESCE(q.eh_teste, false)
            OR private.orcamento_e_de_teste(o.client_id, o.salesperson_id,
                                            COALESCE(q.client_name, o.metadata->>'client_name'))))
$$;

CREATE OR REPLACE FUNCTION public.tg_quotes_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  -- Marca que veio da regra acompanha o cadastro: passou para vendedor e cliente de verdade, sai.
  -- Marca posta de outro jeito fica.
  IF TG_OP = 'UPDATE' AND OLD.eh_teste
     AND private.orcamento_e_de_teste(OLD.client_id, OLD.created_by, OLD.client_name) THEN
    NEW.eh_teste := false;
  END IF;
  NEW.eh_teste := NEW.eh_teste OR private.orcamento_e_de_teste(NEW.client_id, NEW.created_by, NEW.client_name);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_quotes_herda_marca_de_teste ON public.quotes;
CREATE TRIGGER trg_quotes_herda_marca_de_teste
  BEFORE INSERT OR UPDATE OF client_id, created_by, client_name, eh_teste ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.tg_quotes_herda_marca_de_teste();

CREATE OR REPLACE FUNCTION public.tg_orders_herda_marca_de_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  q public.quotes%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.eh_teste := CASE WHEN TG_OP = 'UPDATE' THEN OLD.eh_teste ELSE false END;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.eh_teste THEN
    SELECT * INTO q FROM public.quotes WHERE id = OLD.quote_id;
    IF COALESCE(q.eh_teste, false)
       OR private.orcamento_e_de_teste(OLD.client_id, OLD.salesperson_id, COALESCE(q.client_name, OLD.metadata->>'client_name')) THEN
      NEW.eh_teste := false;
    END IF;
  END IF;
  SELECT * INTO q FROM public.quotes WHERE id = NEW.quote_id;
  NEW.eh_teste := NEW.eh_teste OR COALESCE(q.eh_teste, false)
    OR private.orcamento_e_de_teste(NEW.client_id, NEW.salesperson_id, COALESCE(q.client_name, NEW.metadata->>'client_name'));
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_orders_herda_marca_de_teste ON public.orders;
CREATE TRIGGER trg_orders_herda_marca_de_teste
  BEFORE INSERT OR UPDATE OF client_id, quote_id, salesperson_id, eh_teste ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_orders_herda_marca_de_teste();

-- ------------------------------------------------------------------ 2 e 3. as filas
-- Pedido retido nao some calado: a gestao fica sabendo, uma vez por pedido. O da propria conta de teste
-- nao avisa ninguem.
CREATE OR REPLACE FUNCTION private.pedido_de_teste_avisar_gestao(p_order_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT DISTINCT r.user_id, 'pedido_de_teste', 'Pedido marcado como teste não foi enviado',
         'O pedido ' || o.order_number || ' não foi para o Financeiro, Compras nem os demais setores porque o cliente ou o orçamento está marcado como teste. '
           || 'Se for venda de verdade, corrija o cliente e refaça o pedido.',
         'system', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id)
    FROM public.orders o
    CROSS JOIN public.user_roles r
   WHERE o.id = p_order_id
     AND NOT EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = o.salesperson_id AND s.eh_teste)
     AND r.role::text IN ('admin', 'manager')
     AND NOT EXISTS (SELECT 1 FROM public.notifications n
                      WHERE n.user_id = r.user_id AND n.type = 'pedido_de_teste' AND n.metadata->>'order_id' = o.id::text)
$$;

CREATE OR REPLACE FUNCTION private.tg_fila_vendedor_e_teste()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_dp text;
BEGIN
  IF private.pedido_e_de_teste(NEW.order_id) THEN
    PERFORM private.pedido_de_teste_avisar_gestao(NEW.order_id);
    RETURN NULL;
  END IF;
  SELECT v.dp_colaborador_id INTO v_dp
    FROM public.orders o JOIN private.vendedor_dp v ON v.salesperson_id = o.salesperson_id
   WHERE o.id = NEW.order_id;
  IF v_dp IS NOT NULL THEN
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb) || jsonb_build_object('dp_colaborador_id', v_dp);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_credit_outbox_vendedor ON public.credit_outbox;
CREATE TRIGGER trg_credit_outbox_vendedor BEFORE INSERT ON public.credit_outbox
  FOR EACH ROW EXECUTE FUNCTION private.tg_fila_vendedor_e_teste();
DROP TRIGGER IF EXISTS trg_sales_outbox_vendedor ON public.sales_outbox;
CREATE TRIGGER trg_sales_outbox_vendedor BEFORE INSERT ON public.sales_outbox
  FOR EACH ROW EXECUTE FUNCTION private.tg_fila_vendedor_e_teste();
DROP TRIGGER IF EXISTS trg_supply_outbox_vendedor ON public.supply_outbox;
CREATE TRIGGER trg_supply_outbox_vendedor BEFORE INSERT ON public.supply_outbox
  FOR EACH ROW EXECUTE FUNCTION private.tg_fila_vendedor_e_teste();

CREATE OR REPLACE FUNCTION private.champions_fato_publicar(p_tipo text, p_origem text, p_dados jsonb DEFAULT '{}'::jsonb, p_ids jsonb DEFAULT '{}'::jsonb, p_chave_unica text DEFAULT NULL::text, p_versao integer DEFAULT 1)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ret   text;
  v_id    uuid;
  v_chave text := nullif(btrim(coalesce(p_chave_unica, '')), '');
begin
  -- Fato de pedido de teste nao sai (nulo: nada foi publicado).
  if p_ids->>'champions_pedido_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
     and private.pedido_e_de_teste((p_ids->>'champions_pedido_id')::uuid) then
    return null;
  end if;

  v_ret := public.eventos_publicar(p_tipo, p_origem, p_dados, p_ids, p_chave_unica, p_versao);

  if v_ret = 'sem_destino_ativo' then
    insert into public.outbox (tipo, versao, origem, dados, ids, chave_unica)
    values (p_tipo, p_versao, p_origem, coalesce(p_dados, '{}'::jsonb), coalesce(p_ids, '{}'::jsonb), v_chave)
    on conflict (tipo, chave_unica) where chave_unica is not null do nothing
    returning evento_id into v_id;
    if v_id is null then
      select o.evento_id into v_id from public.outbox o
       where o.tipo = p_tipo and o.chave_unica = v_chave;
    end if;
    return v_id;
  end if;

  v_id := v_ret::uuid;
  insert into public.outbox_entregas (evento_id, destino)
  select v_id, d.nome
    from public.evento_destinos d
   where d.ativo and (p_tipo = any (d.tipos) or '*' = any (d.tipos))
  on conflict (evento_id, destino) do nothing;
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION private.pedido_formalizado_publicar(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_chave text := 'pedido:' || p_order_id::text || ':formalizado';
  v_status text;
  v_numero text;
  p       jsonb;
  v_falta text[];
  v_id    uuid;
BEGIN
  SELECT o.status, o.order_number INTO v_status, v_numero FROM public.orders o WHERE o.id = p_order_id FOR UPDATE;
  IF v_status IS NULL OR v_status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
    RETURN jsonb_build_object('publicado', false, 'motivo', 'nao_formalizado');
  END IF;
  IF private.pedido_e_de_teste(p_order_id) THEN
    RETURN jsonb_build_object('publicado', false, 'motivo', 'pedido_de_teste');
  END IF;
  -- Uma vez so por pedido, em qualquer versao.
  SELECT b.evento_id INTO v_id FROM public.outbox b WHERE b.tipo = 'pedido.formalizado' AND b.chave_unica = v_chave;
  IF v_id IS NOT NULL THEN
    RETURN jsonb_build_object('publicado', true, 'evento_id', v_id);
  END IF;

  p := private.pedido_formalizado_montar(p_order_id);
  SELECT COALESCE(array_agg(x ORDER BY x), '{}') INTO v_falta FROM jsonb_array_elements_text(p->'faltas') x;

  IF cardinality(v_falta) = 0 THEN
    v_id := private.champions_fato_publicar('pedido.formalizado', 'promo_champions', p->'dados', p->'ids', v_chave, 2);
    UPDATE public.evento_publicacao_falha f SET republicado_em = now(), evento_id = v_id
     WHERE f.tipo = 'pedido.formalizado' AND f.chave_negocio = v_chave
       AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL;
    RETURN jsonb_build_object('publicado', true, 'evento_id', v_id);
  END IF;

  UPDATE public.evento_publicacao_falha f SET motivo = 'dados_incompletos: ' || array_to_string(v_falta, ', ')
   WHERE f.tipo = 'pedido.formalizado' AND f.chave_negocio = v_chave
     AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL;
  IF NOT FOUND THEN
    INSERT INTO public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo, versao, ids)
    VALUES ('pedido.formalizado', v_chave, 'promo_champions',
            'dados_incompletos: ' || array_to_string(v_falta, ', '), 2,
            jsonb_build_object('champions_pedido_id', p_order_id::text));
  END IF;
  -- Um aviso por conjunto de faltas, nas palavras do contrato. A rotina passa aqui a cada 30 minutos.
  v_chave := 'pedido:' || p_order_id::text || ':dados_incompletos:' || md5(array_to_string(v_falta, ','));
  IF EXISTS (SELECT 1 FROM public.outbox b WHERE b.tipo = 'pedido.dados_incompletos' AND b.chave_unica = v_chave) THEN
    RETURN jsonb_build_object('publicado', false, 'faltas', to_jsonb(v_falta));
  END IF;
  PERFORM private.champions_fato_publicar(
    'pedido.dados_incompletos', 'promo_champions',
    jsonb_build_object(
      'pedido_numero', v_numero,
      'verificado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'faltas', (SELECT jsonb_agg(DISTINCT CASE x
                   WHEN 'empresa' THEN 'contato' WHEN 'razao_social' THEN 'cnpj' WHEN 'data_evento' THEN 'prazo'
                   WHEN 'itens' THEN 'item_sem_produto' WHEN 'fornecimento' THEN 'item_sem_produto'
                   WHEN 'total_nao_confere' THEN 'item_sem_produto'
                   WHEN 'divisao_por_endereco' THEN 'endereco_entrega' ELSE x END) FROM unnest(v_falta) x)),
    (SELECT jsonb_object_agg(k, v) FROM jsonb_each(p->'ids') AS j(k, v)
      WHERE k IN ('champions_pedido_id', 'singu_empresa_id', 'dp_colaborador_id', 'gifts_orcamento_id')),
    v_chave, 1);
  RETURN jsonb_build_object('publicado', false, 'faltas', to_jsonb(v_falta));
END;
$function$;

REVOKE ALL ON FUNCTION private.orcamento_e_de_teste(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_e_de_teste(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_fila_vendedor_e_teste() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_de_teste_avisar_gestao(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.champions_fato_publicar(text, text, jsonb, jsonb, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_publicar(uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
