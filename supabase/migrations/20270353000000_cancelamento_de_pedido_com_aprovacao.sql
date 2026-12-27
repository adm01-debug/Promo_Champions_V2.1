-- types-drift: pre-migration
-- Cancelar pedido passa a ser um pedido com aprovacao, e cada setor e avisado.
--
-- Causa: administrador e gerente cancelavam mudando a situacao do pedido, sem motivo, sem saber se o
-- material ja tinha sido comprado e sem dizer o que fazer com o sinal. Nenhum setor recebia o aviso.
--
-- Regra do dono (27/12/2026): antes de comprar o material, o sinal volta inteiro; depois, so com aprovacao
-- da direcao, e o sinal vira credito do cliente. Antes, aprova o gestor comercial; depois, uma pessoa da
-- direcao. Quem pede nao aprova.
--
-- 1. public.pedido_cancelamento_solicitar: vendedor do pedido ou gestao pede, com motivo e o que o cliente
--    escreveu. Pedido ainda nao confirmado e sem pagamento cancela na hora, com o mesmo registro e o mesmo
--    aviso; os outros esperam a decisao. Despachado nao se cancela aqui.
-- 2. Quem diz se o material foi comprado e Compras, pelo aviso de compra emitida (ou de etapa posterior).
--    Sem aviso, pedido confirmado fica "nao confirmado" e segue o caminho da direcao: nao ter recebido o
--    aviso nao prova que nao houve compra. "Nao" so para pedido nunca confirmado que nao chegou a Compras.
-- 3. public.pedido_cancelamento_decidir: confere de novo a compra na hora de decidir; se a resposta mudou
--    para pior, a decisao passa para a direcao.
-- 4. Cancelado: a venda ligada sai de ganha, a comissao nao paga e estornada (regra que ja existe), alteracao
--    e envio parcial abertos se encerram, o que ainda nao saiu para outro setor nao sai mais, e o barramento
--    recebe um pedido.cancelado por item, todos com o mesmo champions_cancelamento_id.
-- 5. Quem esta logado nao cancela mais pedido mudando a situacao direto: sempre ha motivo e registro.
-- 6. private.pedido_direcao: os e-mails da direcao. Vale para quem tem conta com aquele e-mail confirmado;
--    cadastra o administrador, antes ou depois de a conta existir.
-- 7. O aviso de comissao ja paga com pedido cancelado passa a sair para o administrador. Ele falhava e, junto,
--    impedia o estorno das outras comissoes do pedido.
--
-- Nenhum pedido que ja existe muda. Nada e apagado.
--
-- Rollback: DROP das funcoes public.pedido_cancelamento_* e public.pedido_direcao_*, e das private.* criadas
-- aqui; recriar private.tg_orders_guarda_formalizado do schema.sql anterior. As duas tabelas e o conserto do
-- item 7 podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ 1. tabelas
CREATE TABLE IF NOT EXISTS private.pedido_direcao (
  email          text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%._%'),
  registrado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  registrado_em  timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE private.pedido_direcao IS 'Quem e a direcao: decide cancelamento de pedido com material ja comprado. Uma pessoa basta.';
ALTER TABLE private.pedido_direcao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.pedido_direcao FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.pedido_cancelamento (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id            uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  motivo              text NOT NULL CHECK (length(motivo) BETWEEN 5 AND 1000),
  mensagem_cliente    text NOT NULL CHECK (length(mensagem_cliente) BETWEEN 3 AND 2000),
  solicitado_por      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  solicitado_em       timestamptz NOT NULL DEFAULT now(),
  material_comprado   text NOT NULL CHECK (material_comprado IN ('sim', 'nao', 'nao_confirmado')),
  direto              boolean NOT NULL DEFAULT false,
  status              text NOT NULL CHECK (status IN ('aguardando_decisao', 'aprovado', 'recusado', 'desistido')),
  decidido_por        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decidido_em         timestamptz,
  observacao          text,
  fase                text,
  destino_do_sinal    text CHECK (destino_do_sinal IN ('devolver', 'credito_cliente')),
  -- a regra do dono na propria linha: so volta o sinal do que nao foi comprado, ou do que nem foi confirmado
  CONSTRAINT pedido_cancelamento_destino_segue_a_compra CHECK (status <> 'aprovado' OR COALESCE(
    destino_do_sinal = CASE WHEN material_comprado = 'nao' OR (direto AND material_comprado <> 'sim') THEN 'devolver' ELSE 'credito_cliente' END, false))
);
COMMENT ON COLUMN private.pedido_cancelamento.direto IS 'Cancelado na hora por quem pediu: pedido ainda nao confirmado e sem pagamento.';
COMMENT ON TABLE private.pedido_cancelamento IS 'Pedidos de cancelamento e a decisao de cada um. O id e o champions_cancelamento_id que vai para os setores.';
CREATE UNIQUE INDEX IF NOT EXISTS pedido_cancelamento_um_por_vez ON private.pedido_cancelamento (order_id)
  WHERE status IN ('aguardando_decisao', 'aprovado');
CREATE INDEX IF NOT EXISTS pedido_cancelamento_por_pedido ON private.pedido_cancelamento (order_id, solicitado_em DESC);
ALTER TABLE private.pedido_cancelamento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.pedido_cancelamento FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------ 2. perguntas que as funcoes fazem
CREATE OR REPLACE FUNCTION private.e_da_direcao(p_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM private.pedido_direcao d JOIN auth.users u ON lower(u.email) = d.email
                  WHERE u.id = p_user AND u.email_confirmed_at IS NOT NULL)
$$;

CREATE OR REPLACE FUNCTION private.nome_da_conta(p_user uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((SELECT s.name FROM public.salespeople s WHERE s.auth_user_id = p_user LIMIT 1),
                  (SELECT u.email::text FROM auth.users u WHERE u.id = p_user))
$$;

CREATE OR REPLACE FUNCTION private.pedido_material_comprado(p_order_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.pedido_fato f
                  WHERE f.order_id = p_order_id
                    AND (f.tipo = 'compra.emitida' OR private.pedido_etapa_ordem(f.etapa) >= private.pedido_etapa_ordem('compra_emitida')))
      THEN 'sim'
    WHEN EXISTS (SELECT 1 FROM public.orders o WHERE o.id = p_order_id AND o.status = 'pending')
     AND NOT EXISTS (SELECT 1 FROM public.supply_outbox x WHERE x.order_id = p_order_id AND x.status IN ('processing', 'delivered'))
      THEN 'nao'
    ELSE 'nao_confirmado' END
$$;

-- O caminho do cancelamento, se fosse pedido agora: direto, gestao, direcao ou nao_cancela.
CREATE OR REPLACE FUNCTION private.pedido_cancelamento_caminho(p_order_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN o.status NOT IN ('pending', 'confirmed', 'preparing') THEN 'nao_cancela'
    WHEN o.status = 'pending' AND m.comprado <> 'sim'
     AND NOT EXISTS (SELECT 1 FROM public.pedido_fato f WHERE f.order_id = o.id AND f.tipo = 'titulo.pago') THEN 'direto'
    WHEN m.comprado = 'nao' THEN 'gestao'
    ELSE 'direcao' END
    FROM public.orders o, LATERAL (SELECT private.pedido_material_comprado(o.id) AS comprado) m
   WHERE o.id = p_order_id
$$;

CREATE OR REPLACE FUNCTION private.pedido_cancelamento_ve(p_salesperson_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.pode_aprovar_comercial() OR COALESCE(p_salesperson_id = public.get_current_salesperson_id(), false)
$$;

CREATE OR REPLACE FUNCTION private.pedido_cancelamento_avisar(p_users uuid[], p_order_id uuid, p_titulo text, p_texto text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT DISTINCT u, 'cancelamento_pedido', p_titulo, 'Pedido ' || o.order_number || COALESCE(': ' || p_texto, ''),
         'approval', 'high', '/alteracoes-de-pedido', 'Abrir', jsonb_build_object('order_id', o.id)
    FROM unnest(p_users) u, public.orders o
   WHERE o.id = p_order_id AND u IS NOT NULL
$$;

-- Chama quem precisa agir agora. Sem ninguem, o administrador fica sabendo do que falta: parado em silencio, nao.
CREATE OR REPLACE FUNCTION private.pedido_cancelamento_chamar(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c        private.pedido_cancelamento%ROWTYPE;
  v_quem   uuid[];
  v_titulo text;
  v_falta  text;
BEGIN
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id;
  IF c.material_comprado <> 'nao' THEN
    v_titulo := CASE c.material_comprado WHEN 'sim' THEN 'Cancelamento com material comprado: a direcao decide'
                                         ELSE 'Cancelamento sem resposta de Compras: a direcao decide' END;
    v_falta := 'cadastre alguem da direcao que nao seja quem pediu';
    SELECT array_agg(u.id) INTO v_quem
      FROM private.pedido_direcao d JOIN auth.users u ON lower(u.email) = d.email AND u.email_confirmed_at IS NOT NULL
     WHERE u.id IS DISTINCT FROM c.solicitado_por;
  ELSE
    v_titulo := 'Cancelamento de pedido aguardando sua decisao';
    v_falta := 'nao ha gestor comercial alem de quem pediu';
    SELECT array_agg(r.user_id) INTO v_quem FROM public.user_roles r
     WHERE r.role::text IN ('admin', 'manager', 'coordenador_comercial') AND r.user_id IS DISTINCT FROM c.solicitado_por;
  END IF;
  IF v_quem IS NULL THEN
    v_titulo := 'Cancelamento de pedido parado: falta quem decida';
    SELECT array_agg(r.user_id) INTO v_quem FROM public.user_roles r WHERE r.role::text = 'admin';
  ELSE
    v_falta := c.motivo;
  END IF;
  PERFORM private.pedido_cancelamento_avisar(v_quem, c.order_id, v_titulo, v_falta);
END;
$$;

-- ------------------------------------------------------------------ 3. cancelar de fato
-- Chamada com o pedido ja travado, por quem pede (caminho direto) ou por quem decide.
CREATE OR REPLACE FUNCTION private.pedido_cancelamento_efetivar(p_id uuid, p_por uuid, p_observacao text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c      private.pedido_cancelamento%ROWTYPE;
  o      public.orders%ROWTYPE;
  v_dest text;
  v_fase text;
  v_dp   text;
  i      record;
BEGIN
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id;
  SELECT * INTO o FROM public.orders WHERE id = c.order_id;
  v_dest := CASE WHEN c.material_comprado = 'nao' OR (c.direto AND c.material_comprado <> 'sim') THEN 'devolver' ELSE 'credito_cliente' END;
  v_fase := CASE WHEN o.etapa IS NULL THEN 'arte'
                 WHEN o.etapa IN ('arte_fechada', 'compra_emitida') THEN 'compra'
                 WHEN o.etapa = 'material_aprovado' THEN 'gravacao'
                 ELSE 'expedicao' END;
  UPDATE private.pedido_cancelamento
     SET status = 'aprovado', decidido_por = p_por, decidido_em = now(), observacao = p_observacao, destino_do_sinal = v_dest, fase = v_fase
   WHERE id = p_id;

  -- A mesma permissao da alteracao aprovada: private.tg_orders_guarda_formalizado a reconhece.
  PERFORM set_config('champions.alteracao_pedido', o.id::text, true);
  UPDATE public.orders SET status = 'cancelled', cancellation_reason = c.motivo WHERE id = o.id;
  PERFORM set_config('champions.alteracao_pedido', '', true);
  UPDATE public.sales s SET status = 'cancelled', loss_reason = COALESCE(NULLIF(btrim(s.loss_reason), ''), 'Desistiu da compra')
    FROM public.quotes q
   WHERE q.id = o.quote_id AND s.id = q.sale_id AND s.status IN ('won', 'completed', 'closed');
  UPDATE public.alteracao_pedido SET status = 'cancelada', encerrada_por = p_por, encerrada_em = now()
   WHERE order_id = o.id AND status IN ('em_aprovacao', 'aguardando_cliente');
  UPDATE public.pedido_envio_parcial SET status = 'cancelado' WHERE order_id = o.id AND status = 'pendente';
  -- O que ainda nao saiu para Compras, Financeiro e venda nao sai mais.
  UPDATE public.supply_outbox SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';
  UPDATE public.credit_outbox SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';
  UPDATE public.sales_outbox  SET status = 'dead', last_error = 'pedido cancelado antes do envio', updated_at = now() WHERE order_id = o.id AND status = 'pending';

  -- Quem aprovou vai com o id do DP, nunca com e-mail. Sem o id, o Financeiro trata como pendencia.
  v_dp := COALESCE((SELECT v.dp_colaborador_id FROM private.vendedor_dp v JOIN public.salespeople s ON s.id = v.salesperson_id
                     WHERE s.auth_user_id = p_por LIMIT 1),
                   (SELECT NULLIF(btrim(u.raw_app_meta_data->>'dp_colaborador_id'), '') FROM auth.users u WHERE u.id = p_por));
  FOR i IN SELECT oi.id FROM public.order_items oi WHERE oi.order_id = o.id AND NOT oi.eh_frete ORDER BY oi.created_at, oi.id LOOP
    PERFORM private.champions_fato_publicar(
      'pedido.cancelado', 'promo_champions',
      -- custo_incorrido vai nulo, nao ausente: o Champions nao sabe, e cada setor informa o seu.
      jsonb_build_object('fase_em_que_cancelou', v_fase, 'motivo', c.motivo, 'custo_incorrido', NULL, 'destino_do_sinal', v_dest,
                         'material_comprado', c.material_comprado, 'pedido_numero', o.order_number,
                         'aprovado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
        || CASE WHEN v_dp IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('aprovado_por_dp_colaborador_id', v_dp) END,
      jsonb_strip_nulls(jsonb_build_object('champions_pedido_id', o.id::text, 'champions_item_id', i.id::text,
                                           'champions_cancelamento_id', p_id::text, 'singu_empresa_id', NULLIF(btrim(o.singu_empresa_id), ''))),
      'cancelamento:' || p_id || ':' || i.id, 1);
  END LOOP;

  -- Quem fez nao precisa de aviso; quem pediu e o vendedor do pedido, sim.
  PERFORM private.pedido_cancelamento_avisar(
    ARRAY(SELECT x FROM unnest(ARRAY[c.solicitado_por, (SELECT s.auth_user_id FROM public.salespeople s WHERE s.id = o.salesperson_id)]) x WHERE x IS DISTINCT FROM p_por),
    o.id, 'Pedido cancelado', CASE WHEN c.direto THEN 'ainda nao estava confirmado'
                                   WHEN v_dest = 'devolver' THEN 'o sinal volta inteiro ao cliente' ELSE 'o sinal vira credito do cliente' END);
END;
$$;

-- ------------------------------------------------------------------ 4. pedir
CREATE OR REPLACE FUNCTION public.pedido_cancelamento_solicitar(p_order_id uuid, p_motivo text, p_mensagem_cliente text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  o          public.orders%ROWTYPE;
  v_motivo   text := btrim(COALESCE(p_motivo, ''), E' \t\r\n\u00a0');
  v_mensagem text := btrim(COALESCE(p_mensagem_cliente, ''), E' \t\r\n\u00a0');
  v_caminho  text;
  v_id       uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  -- a mesma resposta para "nao existe" e "nao e seu"
  IF o.id IS NULL OR NOT private.pedido_cancelamento_ve(o.salesperson_id) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido não encontrado ou de outro vendedor.' USING ERRCODE = 'PT404';
  END IF;
  IF length(v_motivo) NOT BETWEEN 5 AND 1000 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que o pedido vai ser cancelado (de 5 a 1.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF length(v_mensagem) NOT BETWEEN 3 AND 2000 THEN
    RAISE EXCEPTION '[MENSAGEM_OBRIGATORIA] Cole o que o cliente escreveu (até 2.000 letras).' USING ERRCODE = '22023';
  END IF;
  IF o.status = 'cancelled' THEN
    RAISE EXCEPTION '[JA_CANCELADO] Este pedido já está cancelado.' USING ERRCODE = '22023';
  END IF;
  v_caminho := private.pedido_cancelamento_caminho(o.id);
  IF v_caminho = 'nao_cancela' THEN
    RAISE EXCEPTION '[JA_DESPACHADO] Pedido despachado ou entregue não se cancela por aqui.' USING ERRCODE = '22023';
  END IF;

  BEGIN
    INSERT INTO private.pedido_cancelamento (order_id, motivo, mensagem_cliente, solicitado_por, material_comprado, direto, status)
    VALUES (o.id, v_motivo, v_mensagem, v_uid, private.pedido_material_comprado(o.id), v_caminho = 'direto', 'aguardando_decisao')
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION '[JA_EXISTE_ABERTO] Já há um cancelamento em andamento neste pedido.' USING ERRCODE = '22023';
  END;
  IF v_caminho = 'direto' THEN
    PERFORM private.pedido_cancelamento_efetivar(v_id, v_uid, NULL);
    RETURN 'cancelado';
  END IF;
  PERFORM private.pedido_cancelamento_chamar(v_id);
  RETURN v_caminho;
END;
$$;

-- O que acontece se a pessoa pedir agora: a tela diz antes.
CREATE OR REPLACE FUNCTION public.pedido_cancelamento_previa(p_order_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = p_order_id AND private.pedido_cancelamento_ve(o.salesperson_id)) THEN
    RETURN 'nao_cancela';
  END IF;
  RETURN private.pedido_cancelamento_caminho(p_order_id);
END;
$$;

-- ------------------------------------------------------------------ 5. decidir
CREATE OR REPLACE FUNCTION public.pedido_cancelamento_decidir(p_id uuid, p_aprovar boolean, p_observacao text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  c         private.pedido_cancelamento%ROWTYPE;
  o         public.orders%ROWTYPE;
  v_obs     text := left(NULLIF(btrim(COALESCE(p_observacao, '')), ''), 1000);
  v_direcao boolean;
  v_gestao  boolean;
  v_compra  text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  v_direcao := private.e_da_direcao(v_uid);
  v_gestao := public.pode_aprovar_comercial();
  -- O pedido primeiro, na mesma ordem de quem pede: em ordem trocada uma trava prende a outra.
  SELECT x.* INTO o FROM public.orders x
   WHERE x.id = (SELECT y.order_id FROM private.pedido_cancelamento y WHERE y.id = p_id) FOR UPDATE;
  SELECT * INTO c FROM private.pedido_cancelamento WHERE id = p_id FOR UPDATE;
  IF c.id IS NULL OR NOT (v_gestao OR v_direcao) THEN
    RAISE EXCEPTION '[NAO_ENCONTRADO] Cancelamento não encontrado, ou você não decide cancelamento.' USING ERRCODE = 'PT404';
  END IF;
  IF p_aprovar IS NULL THEN
    RAISE EXCEPTION '[DECISAO_INVALIDA] Aprove ou recuse.' USING ERRCODE = '22023';
  END IF;
  IF c.status <> 'aguardando_decisao' THEN
    RAISE EXCEPTION '[JA_DECIDIDO] Este cancelamento já foi encerrado.' USING ERRCODE = '22023';
  END IF;
  IF c.solicitado_por = v_uid THEN
    RAISE EXCEPTION '[NAO_DECIDE_O_PROPRIO] Quem pediu o cancelamento não decide.' USING ERRCODE = '42501';
  END IF;

  -- A resposta de Compras pode mudar entre o pedido e a decisao. So muda para pior: compra nao se desfaz aqui.
  IF p_aprovar THEN
    v_compra := private.pedido_material_comprado(o.id);
    IF v_compra <> c.material_comprado AND c.material_comprado <> 'sim' AND v_compra <> 'nao' THEN
      UPDATE private.pedido_cancelamento SET material_comprado = v_compra WHERE id = p_id;
      -- O destino do sinal mudou: quem ia aprovar leu outra coisa na tela, mesmo que tambem seja da direcao.
      IF c.material_comprado = 'nao' THEN
        PERFORM private.pedido_cancelamento_chamar(p_id);
        RETURN 'passou_para_a_direcao';
      END IF;
      c.material_comprado := v_compra;
    END IF;
  END IF;
  IF c.material_comprado <> 'nao' AND NOT v_direcao THEN
    RAISE EXCEPTION '[SO_A_DIRECAO] O material já foi comprado, ou Compras não confirmou: só a direção decide.' USING ERRCODE = '42501';
  ELSIF c.material_comprado = 'nao' AND NOT v_gestao THEN
    RAISE EXCEPTION '[SO_A_GESTAO] Antes da compra, quem decide é a gestão comercial.' USING ERRCODE = '42501';
  END IF;

  IF NOT p_aprovar THEN
    IF v_obs IS NULL THEN
      RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que recusou.' USING ERRCODE = '22023';
    END IF;
    UPDATE private.pedido_cancelamento SET status = 'recusado', decidido_por = v_uid, decidido_em = now(), observacao = v_obs WHERE id = p_id;
    PERFORM private.pedido_cancelamento_avisar(ARRAY[c.solicitado_por], o.id, 'Cancelamento recusado: o pedido continua', v_obs);
    RETURN 'recusado';
  END IF;

  IF o.status NOT IN ('pending', 'confirmed', 'preparing') THEN
    RAISE EXCEPTION '[JA_DESPACHADO] O pedido foi despachado ou encerrado enquanto esperava a decisão. Recuse este cancelamento.' USING ERRCODE = '22023';
  END IF;
  PERFORM private.pedido_cancelamento_efetivar(p_id, v_uid, v_obs);
  RETURN 'aprovado';
END;
$$;

CREATE OR REPLACE FUNCTION public.pedido_cancelamento_desistir(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE private.pedido_cancelamento
     SET status = 'desistido', decidido_por = auth.uid(), decidido_em = now()
   WHERE id = p_id AND status = 'aguardando_decisao' AND auth.uid() IS NOT NULL
     AND (solicitado_por = auth.uid() OR public.pode_aprovar_comercial());
  IF NOT FOUND THEN
    RAISE EXCEPTION '[NAO_DESISTE] Só quem pediu ou a gestão desiste, e só antes da decisão.' USING ERRCODE = '22023';
  END IF;
END;
$$;

-- ------------------------------------------------------------------ 6. leitura das telas
-- Com pedido: o historico dele. Sem pedido: o que esta aberto e a pessoa pode ver.
CREATE OR REPLACE FUNCTION public.pedido_cancelamento_listar(p_order_id uuid DEFAULT NULL)
RETURNS TABLE (id uuid, order_id uuid, numero text, motivo text, mensagem_cliente text, solicitado_por text, solicitado_em timestamptz,
               material_comprado text, direto boolean, status text, decidido_por text, decidido_em timestamptz, observacao text,
               destino_do_sinal text, posso_decidir boolean, posso_desistir boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_gestao  boolean;
  v_direcao boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada.' USING ERRCODE = '42501';
  END IF;
  v_gestao := public.pode_aprovar_comercial();
  v_direcao := private.e_da_direcao(v_uid);
  RETURN QUERY
  SELECT c.id, c.order_id, o.order_number, c.motivo, c.mensagem_cliente, private.nome_da_conta(c.solicitado_por), c.solicitado_em,
         c.material_comprado, c.direto, c.status, private.nome_da_conta(c.decidido_por), c.decidido_em, c.observacao,
         c.destino_do_sinal,
         c.status = 'aguardando_decisao' AND c.solicitado_por IS DISTINCT FROM v_uid
           AND CASE c.material_comprado WHEN 'nao' THEN v_gestao ELSE v_direcao END,
         c.status = 'aguardando_decisao' AND (COALESCE(c.solicitado_por = v_uid, false) OR v_gestao)
    FROM private.pedido_cancelamento c
    JOIN public.orders o ON o.id = c.order_id
   WHERE (v_gestao OR v_direcao OR private.pedido_cancelamento_ve(o.salesperson_id))
     AND (c.order_id = p_order_id
          OR (p_order_id IS NULL AND NOT o.eh_teste AND c.status = 'aguardando_decisao'))
   ORDER BY c.solicitado_em DESC
   LIMIT 200;
END;
$$;

-- ------------------------------------------------------------------ 7. quem e a direcao
CREATE OR REPLACE FUNCTION public.pedido_direcao_definir(p_email text, p_ativo boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(btrim(COALESCE(p_email, '')));
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador diz quem é a direção.' USING ERRCODE = '42501';
  END IF;
  IF p_ativo IS NULL OR v_email NOT LIKE '%_@_%._%' OR v_email ~ '\s' THEN
    RAISE EXCEPTION '[EMAIL_INVALIDO] Confira o e-mail.' USING ERRCODE = '22023';
  END IF;
  IF p_ativo THEN
    INSERT INTO private.pedido_direcao (email, registrado_por) VALUES (v_email, auth.uid()) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM private.pedido_direcao WHERE email = v_email;
  END IF;
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'pedido_direcao', 'user', v_email, jsonb_build_object('ativo', p_ativo));
END;
$$;

CREATE OR REPLACE FUNCTION public.pedido_direcao_listar()
RETURNS TABLE (email text, nome text, tem_conta boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] Só o administrador vê esta lista.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT d.email, s.name, u.id IS NOT NULL
    FROM private.pedido_direcao d
    LEFT JOIN auth.users u ON lower(u.email) = d.email AND u.email_confirmed_at IS NOT NULL
    LEFT JOIN public.salespeople s ON s.auth_user_id = u.id
   ORDER BY d.email;
END;
$$;

-- ------------------------------------------------------------------ 8. fecha o caminho direto
CREATE OR REPLACE FUNCTION private.tg_orders_guarda_formalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR current_setting('champions.alteracao_pedido', true) = OLD.id::text THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    RAISE EXCEPTION '[CANCELA_COM_REGISTRO] Pedido só é cancelado pelo pedido de cancelamento, com motivo e registro.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.status NOT IN ('confirmed', 'preparing', 'shipped', 'delivered') THEN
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

COMMENT ON FUNCTION public.pedido_cancelamento_solicitar(uuid, text, text) IS 'Pede o cancelamento, com motivo e o que o cliente escreveu. Nao confirmado e sem pagamento, cancela na hora.';
COMMENT ON FUNCTION public.pedido_cancelamento_previa(uuid) IS 'O caminho do cancelamento deste pedido agora: direto, gestao, direcao ou nao_cancela.';
COMMENT ON FUNCTION public.pedido_cancelamento_decidir(uuid, boolean, text) IS 'Aprova ou recusa: gestao comercial antes da compra, direcao depois ou sem resposta de Compras. Aprovado, cancela o pedido e avisa os setores.';
COMMENT ON FUNCTION public.pedido_cancelamento_desistir(uuid) IS 'Quem pediu, ou a gestao, desiste antes da decisao.';
COMMENT ON FUNCTION public.pedido_cancelamento_listar(uuid) IS 'Cancelamentos de um pedido, ou os abertos que a pessoa pode ver, com o que ela pode fazer em cada um.';
COMMENT ON FUNCTION public.pedido_direcao_definir(text, boolean) IS 'Administrador inclui ou tira alguem da direcao, pelo e-mail.';
COMMENT ON FUNCTION public.pedido_direcao_listar() IS 'Quem e a direcao, e se ja tem conta. So administrador.';

-- Conserta uma falha que o cancelamento encontrou: este aviso usava uma categoria que a tabela nao aceita. O erro
-- desfazia o estorno das outras comissoes do mesmo pedido, e o administrador nunca era avisado.
-- Igual a de 20261230230000, com a categoria 'sales' e sem repetir o mesmo aviso na mesma transacao.
CREATE OR REPLACE FUNCTION private.fn_notifica_admins(p_tipo text, p_titulo text, p_mensagem text, p_url text, p_metadata jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_n integer := 0;
BEGIN
    INSERT INTO public.notifications (
        user_id, type, category, priority, title, message, icon, action_url, action_label, metadata
    )
    SELECT ur.user_id, p_tipo, 'sales', 'high', p_titulo, p_mensagem,
           'AlertTriangle', p_url, 'Ver comissões', COALESCE(p_metadata, '{}'::jsonb)
      FROM public.user_roles ur
     WHERE ur.role = 'admin'
       -- cancelar o pedido e a venda dele chama duas vezes, na mesma transacao
       AND NOT EXISTS (SELECT 1 FROM public.notifications n
                        WHERE n.user_id = ur.user_id AND n.type = p_tipo AND n.created_at >= now() AND n.metadata = COALESCE(p_metadata, '{}'::jsonb));
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN v_n;
END;
$function$;

REVOKE ALL ON FUNCTION private.e_da_direcao(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.nome_da_conta(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_material_comprado(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_cancelamento_caminho(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_cancelamento_ve(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_cancelamento_efetivar(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_cancelamento_avisar(uuid[], uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_cancelamento_chamar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_guarda_formalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pedido_cancelamento_solicitar(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_cancelamento_previa(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_cancelamento_decidir(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_cancelamento_desistir(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_cancelamento_listar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_direcao_definir(text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pedido_direcao_listar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_cancelamento_solicitar(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_cancelamento_previa(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_cancelamento_decidir(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_cancelamento_desistir(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_cancelamento_listar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_direcao_definir(text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pedido_direcao_listar() TO authenticated;

COMMIT;
