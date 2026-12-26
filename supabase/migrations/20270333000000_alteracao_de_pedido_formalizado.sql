-- Alterar pedido formalizado: quatro aprovacoes internas e nova aprovacao do cliente.
-- types-drift: pre-migration
--
-- Decisao do dono (15/12/2026, Q049): Coordenador Comercial + Coordenador de Compras +
-- Financeiro + arte-final (fechamento), e depois o cliente aprova de novo por e-mail.
-- "Coordenador financeiro" foi entendido como Diretora Financeira (o cargo saiu em
-- 14/12); quem e a pessoa de cada area se cadastra em tela, sem codigo.
--
-- Como funciona:
--   1. o vendedor do pedido (ou a gestao comercial) descreve a mudanca: quantidade e
--      preco dos itens, novo prazo, e texto para o que nao e campo (endereco, arte);
--   2. as quatro areas decidem, cada uma por uma pessoa diferente, nunca quem pediu;
--      uma recusa encerra;
--   3. com as quatro, o vendedor anexa o e-mail NOVO do cliente (mesma prova da RN-24,
--      anexada depois da quarta aprovacao) e so entao o pedido muda;
--   4. ninguem logado muda valor, itens ou prazo de pedido formalizado por fora.
--      Integracoes (service_role) nao sao barradas.
-- Item retirado fica com quantidade 0: nenhuma linha e apagada.
--
-- O que esta migration NAO decide: prazo de cada aprovacao, destino da compra ja
-- emitida e recalculo de comissao. Nada disso muda sozinho aqui.
--
-- Rollback:
--   DROP TRIGGER IF EXISTS trg_orders_guarda_formalizado ON public.orders;
--   DROP TRIGGER IF EXISTS trg_order_items_guarda_formalizado ON public.order_items;
--   DROP FUNCTION IF EXISTS private.tg_orders_guarda_formalizado(), private.tg_order_items_guarda_formalizado(),
--     public.alteracao_pedido_solicitar(uuid, jsonb, text, date, text), public.alteracao_pedido_decidir(uuid, text, boolean, text),
--     public.alteracao_pedido_confirmar_cliente(uuid, uuid), public.alteracao_pedido_cancelar(uuid),
--     public.alteracao_pedido_listar(uuid), public.alteracao_pedido_aprovadores(),
--     public.alteracao_pedido_aprovador_definir(text, text, boolean), private.alteracao_pedido_areas_de(uuid),
--     private.alteracao_pedido_avisar(uuid[], uuid, text, text);
--   (as tabelas podem ficar: guardam a trilha das decisoes)

-- ------------------------------------------------------------------ quem aprova por area
CREATE TABLE IF NOT EXISTS public.alteracao_pedido_aprovador (
  area text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ativo boolean NOT NULL DEFAULT true,
  alterado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  alterado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (area, user_id),
  CONSTRAINT alteracao_pedido_aprovador_area_check
    CHECK (area IN ('comercial', 'compras', 'financeiro', 'arte_final'))
);
COMMENT ON TABLE public.alteracao_pedido_aprovador IS
  'Quem decide por area a alteracao de pedido formalizado. Sair da lista = ativo false.';
CREATE INDEX IF NOT EXISTS alteracao_pedido_aprovador_user_idx
  ON public.alteracao_pedido_aprovador (user_id) WHERE ativo;

CREATE TABLE IF NOT EXISTS public.alteracao_pedido (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  -- [{ item_id, produto, de: {quantidade, preco}, para: {quantidade, preco} }]
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  prazo_anterior date,
  prazo_novo date,
  outras_mudancas text,
  valor_anterior numeric NOT NULL,
  valor_novo numeric NOT NULL,
  motivo text NOT NULL,
  status text NOT NULL DEFAULT 'em_aprovacao',
  solicitado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  solicitado_em timestamptz NOT NULL DEFAULT now(),
  aprovada_em timestamptz,
  prova_cliente_id uuid REFERENCES public.quote_client_approval_evidence(id) ON DELETE RESTRICT,
  encerrada_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  encerrada_em timestamptz,
  CONSTRAINT alteracao_pedido_status_check
    CHECK (status IN ('em_aprovacao', 'aguardando_cliente', 'aplicada', 'recusada', 'cancelada')),
  CONSTRAINT alteracao_pedido_aplicada_tem_prova_check
    CHECK (status <> 'aplicada' OR (prova_cliente_id IS NOT NULL AND aprovada_em IS NOT NULL)),
  CONSTRAINT alteracao_pedido_valor_check CHECK (valor_novo >= 0)
);
COMMENT ON TABLE public.alteracao_pedido IS
  'Mudanca em pedido formalizado: so vale com as 4 aprovacoes internas e o novo e-mail do cliente.';
CREATE UNIQUE INDEX IF NOT EXISTS alteracao_pedido_uma_aberta
  ON public.alteracao_pedido (order_id) WHERE status IN ('em_aprovacao', 'aguardando_cliente');
CREATE INDEX IF NOT EXISTS alteracao_pedido_order_idx
  ON public.alteracao_pedido (order_id, solicitado_em DESC);

CREATE TABLE IF NOT EXISTS public.alteracao_pedido_decisao (
  alteracao_id uuid NOT NULL REFERENCES public.alteracao_pedido(id) ON DELETE RESTRICT,
  area text NOT NULL,
  aprovador uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  aprovou boolean NOT NULL,
  observacao text,
  decidido_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (alteracao_id, area),
  -- quatro areas = quatro pessoas
  CONSTRAINT alteracao_pedido_decisao_uma_por_pessoa UNIQUE (alteracao_id, aprovador),
  CONSTRAINT alteracao_pedido_decisao_area_check
    CHECK (area IN ('comercial', 'compras', 'financeiro', 'arte_final'))
);
COMMENT ON TABLE public.alteracao_pedido_decisao IS
  'Decisao de cada area sobre a alteracao do pedido. Uma por area e uma por pessoa; nao se edita.';

-- Leitura e escrita so pelas funcoes abaixo: sem policy, usuario nao alcanca as tabelas.
ALTER TABLE public.alteracao_pedido_aprovador ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alteracao_pedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alteracao_pedido_decisao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.alteracao_pedido_aprovador, public.alteracao_pedido, public.alteracao_pedido_decisao
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.alteracao_pedido_aprovador, public.alteracao_pedido, public.alteracao_pedido_decisao
  TO service_role;

-- ------------------------------------------------------------------ apoio
CREATE OR REPLACE FUNCTION private.alteracao_pedido_areas_de(p_user uuid)
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(array_agg(DISTINCT x.area), '{}'::text[])
    FROM (
      SELECT a.area FROM public.alteracao_pedido_aprovador a WHERE a.user_id = p_user AND a.ativo
      UNION ALL
      SELECT 'comercial' FROM public.user_roles r
       WHERE r.user_id = p_user AND r.role::text = 'coordenador_comercial'
    ) x
$$;

CREATE OR REPLACE FUNCTION private.alteracao_pedido_avisar(
  p_users uuid[], p_order_id uuid, p_titulo text, p_texto text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT u, 'alteracao_pedido', p_titulo, 'Pedido ' || o.order_number || COALESCE(': ' || p_texto, ''),
         'approval', 'high', '/alteracoes-de-pedido', 'Abrir', jsonb_build_object('order_id', o.id)
    FROM unnest(p_users) u, public.orders o
   WHERE o.id = p_order_id AND u IS NOT NULL
$$;

-- ------------------------------------------------------------------ 1. pedir
CREATE OR REPLACE FUNCTION public.alteracao_pedido_solicitar(
  p_order_id uuid,
  p_itens jsonb,
  p_motivo text,
  p_prazo_novo date DEFAULT NULL,
  p_outras_mudancas text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_pedido  public.orders%ROWTYPE;
  v_linha   record;
  v_itens   jsonb := '[]'::jsonb;
  v_dif     numeric := 0;
  v_outras  text := NULLIF(btrim(COALESCE(p_outras_mudancas, '')), '');
  v_prazo   date := p_prazo_novo;
  v_id      uuid;
  v_sem     text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_pedido FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.pode_aprovar_comercial()
             OR (v_pedido.salesperson_id IS NOT NULL
                 AND v_pedido.salesperson_id = public.get_current_salesperson_id())) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_pedido.status NOT IN ('confirmed', 'preparing') THEN
    RAISE EXCEPTION '[PEDIDO_FORA_DE_FASE] So pedido formalizado e ainda nao despachado passa por alteracao.'
      USING ERRCODE = 'check_violation';
  END IF;
  -- A nova aprovacao do cliente e anexada ao orcamento de origem (RN-24).
  IF v_pedido.quote_id IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_SEM_ORCAMENTO] Este pedido nao tem orcamento de origem para receber a nova aprovacao do cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF char_length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique por que o pedido precisa mudar.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NOT NULL AND jsonb_typeof(p_itens) <> 'array' THEN
    RAISE EXCEPTION '[ITENS_INVALIDOS] Lista de itens invalida.' USING ERRCODE = 'check_violation';
  END IF;

  FOR v_linha IN
    SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade, (e->>'preco')::numeric AS preco,
           count(*) OVER (PARTITION BY e->>'item_id') AS vezes,
           i.id, i.product_name, i.quantity, i.unit_price
      FROM jsonb_array_elements(COALESCE(p_itens, '[]'::jsonb)) e
      LEFT JOIN public.order_items i ON i.id::text = e->>'item_id' AND i.order_id = p_order_id
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1
       OR v_linha.quantidade IS NULL OR v_linha.quantidade < 0 OR v_linha.quantidade <> trunc(v_linha.quantidade)
       OR v_linha.preco IS NULL OR v_linha.preco < 0 OR v_linha.preco <> round(v_linha.preco, 2) THEN
      RAISE EXCEPTION '[ITENS_INVALIDOS] Item repetido, de outro pedido, ou com quantidade ou preco invalido.'
        USING ERRCODE = 'check_violation';
    END IF;
    CONTINUE WHEN v_linha.quantidade = v_linha.quantity AND v_linha.preco = v_linha.unit_price;
    v_dif := v_dif + v_linha.quantidade * v_linha.preco - v_linha.quantity * v_linha.unit_price;
    v_itens := v_itens || jsonb_build_object(
      'item_id', v_linha.id, 'produto', v_linha.product_name,
      'de', jsonb_build_object('quantidade', v_linha.quantity, 'preco', v_linha.unit_price),
      'para', jsonb_build_object('quantidade', v_linha.quantidade::int, 'preco', v_linha.preco));
  END LOOP;

  IF v_prazo IS NOT DISTINCT FROM v_pedido.prazo_prometido THEN
    v_prazo := NULL;
  END IF;
  IF jsonb_array_length(v_itens) = 0 AND v_prazo IS NULL AND v_outras IS NULL THEN
    RAISE EXCEPTION '[NADA_MUDOU] Nenhuma mudanca foi informada.' USING ERRCODE = 'check_violation';
  END IF;
  IF jsonb_array_length(v_itens) > 0 AND NOT EXISTS (
    SELECT 1 FROM public.order_items i
      LEFT JOIN jsonb_array_elements(v_itens) x ON x->>'item_id' = i.id::text
     WHERE i.order_id = p_order_id AND COALESCE((x->'para'->>'quantidade')::int, i.quantity) > 0
  ) THEN
    RAISE EXCEPTION '[PEDIDO_VAZIO] Tirar todos os itens e cancelamento, nao alteracao.' USING ERRCODE = 'check_violation';
  END IF;
  -- Desconto e frete do pedido ficam como estavam: o total anda so pela diferenca dos itens.
  IF v_pedido.total + v_dif < 0 THEN
    RAISE EXCEPTION '[VALOR_INVALIDO] O pedido ficaria com valor negativo.' USING ERRCODE = 'check_violation';
  END IF;

  BEGIN
    INSERT INTO public.alteracao_pedido
      (order_id, itens, prazo_anterior, prazo_novo, outras_mudancas, valor_anterior, valor_novo, motivo, solicitado_por)
    VALUES (p_order_id, v_itens, v_pedido.prazo_prometido, v_prazo, v_outras,
            v_pedido.total, v_pedido.total + v_dif, btrim(p_motivo), v_uid)
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_EXISTE_ABERTA] Ja ha uma alteracao em andamento neste pedido.' USING ERRCODE = 'unique_violation';
  END;

  PERFORM private.alteracao_pedido_avisar(
    ARRAY(SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.ativo AND a.user_id <> v_uid
          UNION SELECT r.user_id FROM public.user_roles r
                 WHERE r.role::text = 'coordenador_comercial' AND r.user_id <> v_uid),
    p_order_id, 'Alteracao de pedido aguardando sua aprovacao', btrim(p_motivo));

  -- Area sem ninguem cadastrado travaria em silencio: avisa quem cadastra.
  SELECT string_agg(x.area, ', ') INTO v_sem
    FROM unnest(ARRAY['comercial', 'compras', 'financeiro', 'arte_final']) AS x(area)
   WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_aprovador a WHERE a.area = x.area AND a.ativo)
     AND NOT (x.area = 'comercial'
              AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.role::text = 'coordenador_comercial'));
  IF v_sem IS NOT NULL THEN
    PERFORM private.alteracao_pedido_avisar(
      ARRAY(SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin'),
      p_order_id, 'Alteracao de pedido parada: falta aprovador', 'cadastre quem aprova por: ' || v_sem);
  END IF;
  RETURN v_id;
END;
$$;
COMMENT ON FUNCTION public.alteracao_pedido_solicitar(uuid, jsonb, text, date, text) IS
  'Pede mudanca em pedido formalizado. p_itens: [{"item_id", "quantidade", "preco"}]; quantidade 0 retira o item.';

-- ------------------------------------------------------------------ 2. decidir
CREATE OR REPLACE FUNCTION public.alteracao_pedido_decidir(
  p_id uuid, p_area text, p_aprovar boolean, p_observacao text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_a   public.alteracao_pedido%ROWTYPE;
  v_obs text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
  v_status text := 'em_aprovacao';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_area IS NULL OR NOT (p_area = ANY (private.alteracao_pedido_areas_de(v_uid))) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_aprovar IS NULL THEN
    RAISE EXCEPTION 'decisao_invalida' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_a FROM public.alteracao_pedido WHERE id = p_id FOR UPDATE;
  IF v_a.id IS NULL OR v_a.status <> 'em_aprovacao' THEN
    RAISE EXCEPTION '[JA_DECIDIDA] Esta alteracao nao esta mais aguardando aprovacao interna.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_a.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_A_PROPRIA] Quem pediu a alteracao nao pode aprovar.' USING ERRCODE = '42501';
  END IF;
  IF NOT p_aprovar AND v_obs IS NULL THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = 'check_violation';
  END IF;
  BEGIN
    INSERT INTO public.alteracao_pedido_decisao (alteracao_id, area, aprovador, aprovou, observacao)
    VALUES (p_id, p_area, v_uid, p_aprovar, v_obs);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_DECIDIU] Esta area ja decidiu, ou voce ja decidiu por outra area: cada aprovacao e de uma pessoa.'
      USING ERRCODE = 'unique_violation';
  END;

  IF NOT p_aprovar THEN
    v_status := 'recusada';
    UPDATE public.alteracao_pedido SET status = v_status, encerrada_por = v_uid, encerrada_em = now() WHERE id = p_id;
  ELSIF (SELECT count(*) FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = p_id AND d.aprovou) = 4 THEN
    v_status := 'aguardando_cliente';
    UPDATE public.alteracao_pedido SET status = v_status, aprovada_em = now() WHERE id = p_id;
  END IF;

  IF v_status <> 'em_aprovacao' THEN
    PERFORM private.alteracao_pedido_avisar(ARRAY[v_a.solicitado_por], v_a.order_id,
      CASE v_status WHEN 'recusada' THEN 'Alteracao de pedido recusada'
                    ELSE 'Alteracao aprovada: falta a aprovacao do cliente' END, v_obs);
  END IF;
  RETURN v_status;
END;
$$;

-- ------------------------------------------------------------------ 3. cliente aprova e o pedido muda
CREATE OR REPLACE FUNCTION public.alteracao_pedido_confirmar_cliente(p_id uuid, p_prova_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_a      public.alteracao_pedido%ROWTYPE;
  v_pedido public.orders%ROWTYPE;
  v_prova  public.quote_client_approval_evidence%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_a FROM public.alteracao_pedido WHERE id = p_id FOR UPDATE;
  SELECT * INTO v_pedido FROM public.orders WHERE id = v_a.order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.pode_aprovar_comercial()
             OR (v_pedido.salesperson_id IS NOT NULL
                 AND v_pedido.salesperson_id = public.get_current_salesperson_id())) THEN
    RAISE EXCEPTION '[ALTERACAO_NAO_ENCONTRADA] Alteracao nao encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF v_a.status <> 'aguardando_cliente' THEN
    RAISE EXCEPTION '[FALTA_APROVACAO_INTERNA] A alteracao nao esta aguardando a aprovacao do cliente.'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_prova FROM public.quote_client_approval_evidence WHERE id = p_prova_id;
  IF v_prova.id IS NULL OR v_prova.quote_id IS DISTINCT FROM v_pedido.quote_id THEN
    RAISE EXCEPTION '[PROVA_INVALIDA] O e-mail informado nao e deste pedido.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_prova.created_at < v_a.aprovada_em
     OR (v_prova.received_at IS NOT NULL AND v_prova.received_at < v_a.solicitado_em) THEN
    RAISE EXCEPTION '[PROVA_ANTIGA] O cliente precisa aprovar a alteracao: anexe o e-mail novo dele.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF v_prova.is_free_email AND v_prova.override_by IS NULL THEN
    RAISE EXCEPTION '[EMAIL_GRATUITO] E-mail gratuito nao formaliza; o coordenador precisa liberar com justificativa.'
      USING ERRCODE = 'check_violation';
  END IF;

  -- O que foi aprovado tem de ser exatamente o que esta no pedido agora.
  IF v_pedido.status NOT IN ('confirmed', 'preparing')
     OR v_pedido.total IS DISTINCT FROM v_a.valor_anterior
     OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_a.itens) x
         LEFT JOIN public.order_items i ON i.id::text = x->>'item_id' AND i.order_id = v_a.order_id
        WHERE i.id IS NULL
           OR i.quantity IS DISTINCT FROM (x->'de'->>'quantidade')::int
           OR i.unit_price IS DISTINCT FROM (x->'de'->>'preco')::numeric) THEN
    RAISE EXCEPTION '[PEDIDO_MUDOU] O pedido mudou ou ja foi despachado desde o pedido de alteracao. Cancele e refaca.'
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM set_config('champions.alteracao_pedido', v_a.order_id::text, true);
  UPDATE public.order_items i
     SET quantity = (x->'para'->>'quantidade')::int,
         unit_price = (x->'para'->>'preco')::numeric,
         total_price = CASE WHEN i.total_price IS NULL THEN NULL
                            ELSE (x->'para'->>'quantidade')::int * (x->'para'->>'preco')::numeric END
    FROM jsonb_array_elements(v_a.itens) x
   WHERE i.id::text = x->>'item_id' AND i.order_id = v_a.order_id;
  UPDATE public.orders
     SET total = v_a.valor_novo,
         subtotal = subtotal + (v_a.valor_novo - v_a.valor_anterior),
         prazo_prometido = COALESCE(v_a.prazo_novo, prazo_prometido),
         notes = CASE WHEN v_a.outras_mudancas IS NULL THEN notes
                      ELSE concat_ws(E'\n\n', NULLIF(btrim(COALESCE(notes, '')), ''),
                             'Alteracao aprovada em ' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
                             || ': ' || v_a.outras_mudancas) END,
         updated_at = now()
   WHERE id = v_a.order_id;
  PERFORM set_config('champions.alteracao_pedido', '', true);

  UPDATE public.alteracao_pedido
     SET status = 'aplicada', prova_cliente_id = p_prova_id, encerrada_por = v_uid, encerrada_em = now()
   WHERE id = p_id;
  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (v_a.order_id, v_pedido.status, 'Pedido alterado com 4 aprovacoes internas e aprovacao do cliente: ' || v_a.motivo);

  -- Quem aprovou precisa saber que agora vale (compra, arte e cobranca dependem disso).
  PERFORM private.alteracao_pedido_avisar(
    ARRAY(SELECT d.aprovador FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = p_id),
    v_a.order_id, 'Cliente aprovou: a alteracao do pedido ja vale', v_a.motivo);
END;
$$;

CREATE OR REPLACE FUNCTION public.alteracao_pedido_cancelar(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.alteracao_pedido
     SET status = 'cancelada', encerrada_por = auth.uid(), encerrada_em = now()
   WHERE id = p_id AND status IN ('em_aprovacao', 'aguardando_cliente')
     AND auth.uid() IS NOT NULL
     AND (solicitado_por = auth.uid() OR public.pode_aprovar_comercial());
  IF NOT FOUND THEN
    RAISE EXCEPTION '[NAO_CANCELA] So quem pediu ou a gestao comercial cancela, e so antes de valer.'
      USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- ------------------------------------------------------------------ leitura
-- Um pedido (p_order_id) ou a fila inteira. Cada linha so sai para quem pediu, o
-- vendedor do pedido, a gestao comercial ou quem aprova por alguma area.
CREATE OR REPLACE FUNCTION public.alteracao_pedido_listar(p_order_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid, order_id uuid, quote_id uuid, numero text, cliente text, vendedor text, itens jsonb,
  prazo_anterior date, prazo_novo date, outras_mudancas text, valor_anterior numeric, valor_novo numeric,
  motivo text, status text, solicitado_em timestamptz, aprovada_em timestamptz, encerrada_em timestamptz,
  pedi_eu boolean, posso_confirmar boolean, posso_cancelar boolean, areas_para_decidir text[], decisoes jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_areas   text[] := private.alteracao_pedido_areas_de(auth.uid());
  v_gestao  boolean := public.pode_aprovar_comercial();
  v_vend    uuid := public.get_current_salesperson_id();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT a.id, a.order_id, o.quote_id, o.order_number, COALESCE(q.client_name, c.name), s.name, a.itens,
         a.prazo_anterior, a.prazo_novo, a.outras_mudancas, a.valor_anterior, a.valor_novo,
         a.motivo, a.status, a.solicitado_em, a.aprovada_em, a.encerrada_em,
         COALESCE(a.solicitado_por = v_uid, false),
         a.status = 'aguardando_cliente' AND (v_gestao OR COALESCE(o.salesperson_id = v_vend, false)),
         a.status IN ('em_aprovacao', 'aguardando_cliente') AND (v_gestao OR COALESCE(a.solicitado_por = v_uid, false)),
         CASE WHEN a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM v_uid
                   AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                    WHERE d.alteracao_id = a.id AND d.aprovador = v_uid)
              THEN ARRAY(SELECT x FROM unnest(v_areas) x
                          WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                             WHERE d.alteracao_id = a.id AND d.area = x))
              ELSE '{}'::text[] END,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('area', d.area, 'aprovou', d.aprovou,
                                                       'observacao', d.observacao, 'decidido_em', d.decidido_em)
                                    ORDER BY d.decidido_em)
                     FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id), '[]'::jsonb)
    FROM public.alteracao_pedido a
    JOIN public.orders o ON o.id = a.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   WHERE (p_order_id IS NULL OR a.order_id = p_order_id)
     AND (v_gestao OR cardinality(v_areas) > 0 OR a.solicitado_por = v_uid OR o.salesperson_id = v_vend)
   ORDER BY (a.status IN ('em_aprovacao', 'aguardando_cliente')) DESC, a.solicitado_em DESC
   LIMIT 100;
END;
$$;

-- ------------------------------------------------------------------ cadastro de quem aprova (admin)
CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovadores()
RETURNS TABLE (area text, user_id uuid, email text, nome text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT a.area, a.user_id, u.email::text, s.name
    FROM public.alteracao_pedido_aprovador a
    JOIN auth.users u ON u.id = a.user_id
    LEFT JOIN public.salespeople s ON s.auth_user_id = a.user_id
   WHERE a.ativo
   ORDER BY a.area, u.email;
END;
$$;

CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  SELECT u.id INTO v_user FROM auth.users u WHERE lower(u.email) = lower(btrim(p_email)) LIMIT 1;
  IF v_user IS NULL THEN
    RAISE EXCEPTION '[USUARIO_NAO_ENCONTRADO] Ninguem com este e-mail tem acesso ao Champions.' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
  VALUES (p_area, v_user, p_ativo, auth.uid())
  ON CONFLICT (area, user_id) DO UPDATE
    SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'alteracao_pedido_aprovador', 'user', v_user::text,
          jsonb_build_object('area', p_area, 'ativo', p_ativo));
END;
$$;

-- ------------------------------------------------------------------ 4. ninguem muda por fora
CREATE OR REPLACE FUNCTION private.tg_orders_guarda_formalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL
     OR OLD.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered')
     OR current_setting('champions.alteracao_pedido', true) = OLD.id::text THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'pending'
     OR NEW.total IS DISTINCT FROM OLD.total
     OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
     OR NEW.shipping IS DISTINCT FROM OLD.shipping
     OR NEW.quote_id IS DISTINCT FROM OLD.quote_id
     -- o primeiro prazo e registro, nao alteracao
     OR (OLD.prazo_prometido IS NOT NULL AND NEW.prazo_prometido IS DISTINCT FROM OLD.prazo_prometido) THEN
    RAISE EXCEPTION '[PEDIDO_FORMALIZADO] Pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_guarda_formalizado ON public.orders;
CREATE TRIGGER trg_orders_guarda_formalizado
  BEFORE UPDATE OF status, total, subtotal, shipping, quote_id, prazo_prometido ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.tg_orders_guarda_formalizado();

CREATE OR REPLACE FUNCTION private.tg_order_items_guarda_formalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order uuid := CASE WHEN TG_OP = 'INSERT' THEN NEW.order_id ELSE OLD.order_id END;
  v_mudou boolean := true;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_mudou := (NEW.order_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.color_name, NEW.tecnica,
                NEW.local_aplicacao, NEW.quantidade_personalizada)
      IS DISTINCT FROM
               (OLD.order_id, OLD.product_name, OLD.quantity, OLD.unit_price, OLD.color_name, OLD.tecnica,
                OLD.local_aplicacao, OLD.quantidade_personalizada);
  ELSIF TG_OP = 'INSERT' THEN
    -- Itens que nascem junto com o pedido (conversao do orcamento) nao sao alteracao.
    v_mudou := EXISTS (SELECT 1 FROM public.order_items i
                        WHERE i.order_id = NEW.order_id AND i.created_at < transaction_timestamp());
  END IF;
  IF v_mudou
     AND auth.uid() IS NOT NULL
     AND current_setting('champions.alteracao_pedido', true) IS DISTINCT FROM v_order::text
     AND EXISTS (SELECT 1 FROM public.orders o
                  WHERE o.id = v_order AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')) THEN
    RAISE EXCEPTION '[PEDIDO_FORMALIZADO] Item de pedido formalizado so muda por alteracao aprovada pelas quatro areas e pelo cliente.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_items_guarda_formalizado ON public.order_items;
CREATE TRIGGER trg_order_items_guarda_formalizado
  BEFORE INSERT OR UPDATE OR DELETE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION private.tg_order_items_guarda_formalizado();

-- ------------------------------------------------------------------ permissoes
REVOKE ALL ON FUNCTION private.alteracao_pedido_areas_de(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.alteracao_pedido_avisar(uuid[], uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_guarda_formalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_order_items_guarda_formalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.alteracao_pedido_solicitar(uuid, jsonb, text, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_decidir(uuid, text, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_confirmar_cliente(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_cancelar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_listar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_aprovadores() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_aprovador_definir(text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_solicitar(uuid, jsonb, text, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_decidir(uuid, text, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_confirmar_cliente(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_cancelar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_listar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_aprovadores() TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_aprovador_definir(text, text, boolean) TO authenticated;
