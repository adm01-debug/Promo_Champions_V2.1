-- E491: devolucao ou troca pedida pelo cliente, com tres encaminhamentos visiveis.
-- types-drift: pre-migration
--
-- O vendedor do pedido registra o caso (devolucao ou troca), com itens, quantidades
-- e motivo. O caso gera TRES frentes: logistica, nota e reposicao. Cada frente tem
-- situacao propria (pendente -> em_andamento -> concluida; ou cancelada no desfecho).
-- O vendedor acompanha ate o desfecho na mesma tela; outro vendedor nao ve nem altera.
-- Registrar e encaminhar e controle interno: nao emite nota, nao contrata frete,
-- nao compra, nao envia mensagem ao cliente e nao mexe em comissao, meta ou pontuacao.
--
-- Lacunas de regra (nao decididas em nenhum documento; adoto o mais restrito):
--   - prazo para aceitar: nao aplicado;
--   - motivos: texto livre com minimo de 5 caracteres; sem aprovacao previa;
--   - quem atualiza cada frente: o vendedor do pedido, o gestor comercial ou admin;
--     gestor/admin enxergam todas as frentes de todos os casos, vendedor so o proprio;
--   - devolucao sem troca tambem gera reposicao (a frente fica visivel e pode ser cancelada);
--   - quem paga o frete: nao registrado aqui;
--   - efeito em comissao, meta ou pontuacao: nenhum.
--
-- Regras de integridade:
--   1. abertura numa so transacao: caso + tres frentes + historico inicial; falha reverte tudo;
--   2. quantidade inteira, de 1 ate a quantidade do item no pedido; item repetido recusado;
--   3. pedido precisa ser do vendedor logado (ou gestao); pedido cancelado nao aceita caso;
--   4. anti-repeticao: o mesmo envio (chave de idempotencia) devolve o caso ja criado;
--      e o mesmo pedido nao recebe dois casos abertos do mesmo tipo;
--   5. mudanca de situacao exige versao atual (concorrencia otimista): duas mudancas
--      simultaneas na mesma frente, uma vale e a outra recebe [DESATUALIZADO] recarregue.
--
-- Desfazer: supabase/volta/20270418000000_devolucao_ou_troca_do_cliente.volta.sql
-- (com casos registrados, o desfazer para e preserva os dados).

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ o caso
CREATE TABLE IF NOT EXISTS public.devolucao_caso (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  client_id     uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  salesperson_id uuid NOT NULL REFERENCES public.salespeople(id) ON DELETE RESTRICT,
  tipo          text NOT NULL CHECK (tipo IN ('devolucao', 'troca')),
  motivo        text NOT NULL CHECK (char_length(btrim(motivo)) >= 5),
  situacao      text NOT NULL DEFAULT 'aberta' CHECK (situacao IN ('aberta', 'em_andamento', 'concluida', 'cancelada')),
  desfecho      text CHECK (desfecho IS NULL OR desfecho IN ('resolvida', 'recusada', 'cancelada')),
  aberto_por    uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  aberto_em     timestamptz NOT NULL DEFAULT now(),
  encerrado_em  timestamptz,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  versao        integer NOT NULL DEFAULT 1,
  chave_envio   text NOT NULL CHECK (char_length(btrim(chave_envio)) >= 8),
  eh_teste      boolean NOT NULL DEFAULT false
);
COMMENT ON TABLE public.devolucao_caso IS 'E491: devolucao ou troca registrada pelo vendedor do pedido; andamento fica nas frentes e no historico.';
CREATE UNIQUE INDEX IF NOT EXISTS devolucao_caso_chave_envio_idx ON public.devolucao_caso (chave_envio);
CREATE UNIQUE INDEX IF NOT EXISTS devolucao_caso_um_aberto_por_pedido_tipo_idx
  ON public.devolucao_caso (order_id, tipo) WHERE situacao IN ('aberta', 'em_andamento');
CREATE INDEX IF NOT EXISTS devolucao_caso_order_idx ON public.devolucao_caso (order_id);
CREATE INDEX IF NOT EXISTS devolucao_caso_salesperson_idx ON public.devolucao_caso (salesperson_id);

-- ------------------------------------------------------------------ itens do caso
CREATE TABLE IF NOT EXISTS public.devolucao_item (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id      uuid NOT NULL REFERENCES public.devolucao_caso(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES public.order_items(id) ON DELETE RESTRICT,
  quantidade   integer NOT NULL CHECK (quantidade >= 1),
  UNIQUE (caso_id, order_item_id)
);
COMMENT ON TABLE public.devolucao_item IS 'E491: itens e quantidades da devolucao ou troca (nunca maior que a quantidade do pedido).';

-- ------------------------------------------------------------------ frentes
CREATE TABLE IF NOT EXISTS public.devolucao_frente (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id        uuid NOT NULL REFERENCES public.devolucao_caso(id) ON DELETE CASCADE,
  frente         text NOT NULL CHECK (frente IN ('logistica', 'nota', 'reposicao')),
  situacao       text NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente', 'em_andamento', 'concluida', 'cancelada')),
  responsavel    text,
  observacao     text,
  atualizado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  atualizado_em  timestamptz NOT NULL DEFAULT now(),
  versao         integer NOT NULL DEFAULT 1,
  UNIQUE (caso_id, frente)
);
COMMENT ON TABLE public.devolucao_frente IS 'E491: um encaminhamento por frente de cada caso (logistica, nota, reposicao).';

-- ------------------------------------------------------------------ historico
CREATE TABLE IF NOT EXISTS public.devolucao_historico (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caso_id     uuid NOT NULL REFERENCES public.devolucao_caso(id) ON DELETE CASCADE,
  frente      text CHECK (frente IS NULL OR frente IN ('logistica', 'nota', 'reposicao')),
  de_situacao text,
  para_situacao text NOT NULL,
  quem        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  quando      timestamptz NOT NULL DEFAULT now(),
  observacao  text
);
COMMENT ON TABLE public.devolucao_historico IS 'E491: quem mudou, quando, de qual situacao para qual.';
CREATE INDEX IF NOT EXISTS devolucao_historico_caso_idx ON public.devolucao_historico (caso_id, quando);

-- ------------------------------------------------------------------ permissoes
ALTER TABLE public.devolucao_caso ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devolucao_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devolucao_frente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devolucao_historico ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.devolucao_caso, public.devolucao_item, public.devolucao_frente, public.devolucao_historico FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.devolucao_caso, public.devolucao_item, public.devolucao_frente, public.devolucao_historico TO authenticated;

CREATE POLICY "Vendedor dono ou gestao le o caso de devolucao"
  ON public.devolucao_caso FOR SELECT TO authenticated
  USING (salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()));
CREATE POLICY "Vendedor dono ou gestao le os itens do caso"
  ON public.devolucao_item FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id
                  AND (c.salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()))));
CREATE POLICY "Vendedor dono ou gestao le as frentes do caso"
  ON public.devolucao_frente FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id
                  AND (c.salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()))));
CREATE POLICY "Vendedor dono ou gestao le o historico do caso"
  ON public.devolucao_historico FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.id = caso_id
                  AND (c.salesperson_id = public.get_current_salesperson_id() OR public.is_admin_or_manager(auth.uid()))));

-- Toda escrita passa pelas funcoes (SECURITY DEFINER); nenhum INSERT/UPDATE direto de tabela.
-- (transacoes: o bloco de tabelas fecha em COMMIT; o de funcoes tem BEGIN proprio)
COMMIT;

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ abertura (uma transacao)
CREATE OR REPLACE FUNCTION public.devolucao_abrir(
  p_order_id uuid,
  p_tipo text,
  p_itens jsonb,
  p_motivo text,
  p_chave_envio text
)
RETURNS TABLE (
  caso_id uuid, numero text, tipo text, situacao text, desfecho text,
  aberto_em timestamptz, encerrado_em timestamptz, motivo text, vendedor text, ja_existia boolean,
  itens jsonb, frentes jsonb, historico jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_vend   uuid := public.get_current_salesperson_id();
  v_pedido public.orders%ROWTYPE;
  v_linha  record;
  v_id     uuid;
  v_existe public.devolucao_caso%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_pedido FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_pedido.id IS NULL
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_vend IS NOT NULL AND v_pedido.salesperson_id = v_vend)) THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] Pedido nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF char_length(btrim(COALESCE(p_chave_envio, ''))) < 8 THEN
    RAISE EXCEPTION '[CHAVE_OBRIGATORIA] Reenvio sem chave de identificacao.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_existe FROM public.devolucao_caso WHERE chave_envio = btrim(p_chave_envio);
  IF FOUND THEN
    RETURN QUERY SELECT v_existe.id, v_pedido.order_number, v_existe.tipo, v_existe.situacao, v_existe.desfecho,
      v_existe.aberto_em, v_existe.encerrado_em, v_existe.motivo, s.name, true,
      COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name,
                   'quantidade', i.quantidade) ORDER BY oi.product_name)
                 FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = v_existe.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao, 'observacao', f.observacao, 'versao', f.versao) ORDER BY f.frente)
                 FROM public.devolucao_frente f WHERE f.caso_id = v_existe.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', h.frente, 'de', h.de_situacao, 'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao) ORDER BY h.quando)
                 FROM public.devolucao_historico h WHERE h.caso_id = v_existe.id), '[]'::jsonb)
      FROM public.salespeople s WHERE s.id = v_existe.salesperson_id;
    RETURN;
  END IF;
  IF p_tipo IS NULL OR p_tipo NOT IN ('devolucao', 'troca') THEN
    RAISE EXCEPTION '[TIPO_INVALIDO] Escolha devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION '[ITENS_OBRIGATORIOS] Informe ao menos um item.' USING ERRCODE = 'check_violation';
  END IF;
  IF char_length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Explique o motivo da devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_pedido.status = 'cancelled' THEN
    RAISE EXCEPTION '[PEDIDO_CANCELADO] Pedido cancelado nao aceita devolucao ou troca.' USING ERRCODE = 'check_violation';
  END IF;

  -- valida itens numa passada: repetido, de outro pedido, quantidade fora do limite
  FOR v_linha IN
    SELECT e->>'item_id' AS item_id, (e->>'quantidade')::numeric AS quantidade,
           count(*) OVER (PARTITION BY e->>'item_id') AS vezes,
           i.id, i.quantity
      FROM jsonb_array_elements(p_itens) e
      LEFT JOIN public.order_items i ON i.id::text = e->>'item_id' AND i.order_id = p_order_id
  LOOP
    IF v_linha.id IS NULL OR v_linha.vezes > 1
       OR v_linha.quantidade IS NULL OR v_linha.quantidade <= 0
       OR v_linha.quantidade <> trunc(v_linha.quantidade)
       OR v_linha.quantidade > v_linha.quantity THEN
      RAISE EXCEPTION '[ITEM_INVALIDO] Item repetido, de outro pedido, ou quantidade fora do limite do pedido.'
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  IF EXISTS (SELECT 1 FROM public.devolucao_caso c WHERE c.order_id = p_order_id
               AND c.tipo = p_tipo AND c.situacao IN ('aberta', 'em_andamento')) THEN
    RAISE EXCEPTION '[CASO_ABERTO] Este pedido ja tem um caso deste tipo em andamento.' USING ERRCODE = 'unique_violation';
  END IF;

  INSERT INTO public.devolucao_caso (order_id, client_id, salesperson_id, tipo, motivo, aberto_por, chave_envio, eh_teste)
  VALUES (p_order_id, v_pedido.client_id, v_pedido.salesperson_id, p_tipo, btrim(p_motivo), v_uid, btrim(p_chave_envio), v_pedido.eh_teste)
  RETURNING id INTO v_id;

  INSERT INTO public.devolucao_item (caso_id, order_item_id, quantidade)
  SELECT v_id, (e->>'item_id')::uuid, (e->>'quantidade')::int
    FROM jsonb_array_elements(p_itens) e;

  INSERT INTO public.devolucao_frente (caso_id, frente)
  VALUES (v_id, 'logistica'), (v_id, 'nota'), (v_id, 'reposicao');

  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
  VALUES (v_id, NULL, NULL, 'aberta', v_uid, btrim(p_motivo));

  RETURN QUERY SELECT c.id, v_pedido.order_number, c.tipo, c.situacao, c.desfecho, c.aberto_em,
      c.encerrado_em, c.motivo, s.name, false,
      COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name, 'quantidade', i.quantidade) ORDER BY oi.product_name)
                 FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = c.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao, 'observacao', f.observacao, 'versao', f.versao) ORDER BY f.frente)
                 FROM public.devolucao_frente f WHERE f.caso_id = c.id), '[]'::jsonb),
      COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', h.frente, 'de', h.de_situacao, 'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao) ORDER BY h.quando)
                 FROM public.devolucao_historico h WHERE h.caso_id = c.id), '[]'::jsonb)
    FROM public.devolucao_caso c JOIN public.salespeople s ON s.id = c.salesperson_id
   WHERE c.id = v_id;
END;
$$;

-- ------------------------------------------------------------------ situacoes
CREATE OR REPLACE FUNCTION private.devolucao_situacoes_validas(p_frente text, p_de text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_frente IS NULL THEN CASE WHEN p_de IN ('aberta', 'em_andamento') THEN ARRAY['cancelada'] ELSE ARRAY[]::text[] END
    WHEN p_frente IN ('logistica', 'nota', 'reposicao') THEN
      CASE p_de
        WHEN 'pendente' THEN ARRAY['em_andamento', 'cancelada']
        WHEN 'em_andamento' THEN ARRAY['concluida', 'cancelada']
        ELSE ARRAY[]::text[]
      END
    ELSE ARRAY[]::text[]
  END
$$;

-- ------------------------------------------------------------------ mudar situacao de uma frente
CREATE OR REPLACE FUNCTION public.devolucao_mudar_situacao(
  p_caso_id uuid,
  p_frente text,
  p_para text,
  p_versao integer,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_vend  uuid := public.get_current_salesperson_id();
  v_caso  public.devolucao_caso%ROWTYPE;
  v_frente public.devolucao_frente%ROWTYPE;
  v_de    text;
  v_obs   text := NULLIF(btrim(COALESCE(p_observacao, '')), '');
  v_novas text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_frente IS NULL OR p_frente NOT IN ('logistica', 'nota', 'reposicao') THEN
    RAISE EXCEPTION '[FRENTE_INVALIDA] Frente desconhecida.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_caso FROM public.devolucao_caso WHERE id = p_caso_id FOR UPDATE;
  IF v_caso.id IS NULL
     OR NOT (public.is_admin_or_manager(v_uid)
             OR (v_vend IS NOT NULL AND v_caso.salesperson_id = v_vend)) THEN
    RAISE EXCEPTION '[CASO_NAO_ENCONTRADO] Caso nao encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO v_frente FROM public.devolucao_frente WHERE caso_id = p_caso_id AND frente = p_frente FOR UPDATE;
  IF v_frente.id IS NULL THEN
    RAISE EXCEPTION '[FRENTE_NAO_ENCONTRADA] Esta frente nao existe neste caso.' USING ERRCODE = 'P0002';
  END IF;
  IF p_versao IS NULL OR p_versao <> v_frente.versao THEN
    RAISE EXCEPTION '[DESATUALIZADO] Esta frente mudou desde que voce a carregou. Recarregue a pagina antes de tentar de novo.'
      USING ERRCODE = 'serialization_failure';
  END IF;
  IF v_caso.situacao IN ('concluida', 'cancelada') THEN
    RAISE EXCEPTION '[CASO_ENCERRADO] Este caso ja foi encerrado.' USING ERRCODE = 'check_violation';
  END IF;
  v_novas := private.devolucao_situacoes_validas(p_frente, v_frente.situacao);
  IF NOT COALESCE(p_para = ANY (v_novas), false) THEN
    RAISE EXCEPTION '[PASSAGEM_INVALIDA] Da situacao % nao se pode ir para %.', v_frente.situacao, COALESCE(p_para, 'nulo')
      USING ERRCODE = 'check_violation';
  END IF;
  v_de := v_frente.situacao;
  UPDATE public.devolucao_frente
     SET situacao = p_para, observacao = COALESCE(v_obs, observacao), atualizado_por = v_uid, atualizado_em = now(), versao = versao + 1
   WHERE id = v_frente.id
   RETURNING * INTO v_frente;
  INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
  VALUES (p_caso_id, p_frente, v_de, p_para, v_uid, COALESCE(v_obs, 'Frente ' || p_frente || ': ' || p_para));
  IF p_para = 'cancelada' THEN
    WITH antes AS (
      SELECT f.id, f.frente, f.situacao FROM public.devolucao_frente f
       WHERE f.caso_id = p_caso_id AND f.frente <> p_frente AND f.situacao IN ('pendente', 'em_andamento')
         FOR UPDATE
    ), outras AS (
      UPDATE public.devolucao_frente f SET situacao = 'cancelada', atualizado_por = v_uid, atualizado_em = now(), versao = versao + 1
        FROM antes a WHERE f.id = a.id
      RETURNING a.frente, a.situacao AS de, f.versao
    )
    INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
    SELECT p_caso_id, o.frente, o.de, 'cancelada', v_uid, 'Encerrado pela frente ' || p_frente FROM outras o;
    UPDATE public.devolucao_caso SET situacao = 'cancelada', desfecho = 'cancelada', encerrado_em = now(), atualizado_em = now(), versao = versao + 1
     WHERE id = p_caso_id;
  ELSE
    UPDATE public.devolucao_caso
       SET situacao = CASE WHEN p_para = 'em_andamento' THEN 'em_andamento' ELSE situacao END,
           atualizado_em = now(), versao = versao + 1
     WHERE id = p_caso_id;
    IF NOT EXISTS (SELECT 1 FROM public.devolucao_frente f WHERE f.caso_id = p_caso_id AND f.situacao NOT IN ('concluida', 'cancelada')) THEN
      UPDATE public.devolucao_caso SET situacao = 'concluida', desfecho = 'resolvida', encerrado_em = now(), atualizado_em = now(), versao = versao + 1
       WHERE id = p_caso_id;
      INSERT INTO public.devolucao_historico (caso_id, frente, de_situacao, para_situacao, quem, observacao)
      VALUES (p_caso_id, NULL, v_caso.situacao, 'concluida', v_uid, 'Todas as providencias concluidas');
    END IF;
  END IF;
  RETURN jsonb_build_object('caso_id', p_caso_id, 'frente', p_frente, 'situacao', p_para,
    'situacao_caso', (SELECT situacao FROM public.devolucao_caso WHERE id = p_caso_id),
    'desfecho', (SELECT desfecho FROM public.devolucao_caso WHERE id = p_caso_id),
    'versao', v_frente.versao);
END;
$$;

-- ------------------------------------------------------------------ listar e detalhar
CREATE OR REPLACE FUNCTION public.devolucao_listar(p_order_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid, order_id uuid, numero text, cliente text, vendedor text, tipo text, situacao text,
  desfecho text, motivo text, aberto_em timestamptz, encerrado_em timestamptz,
  itens jsonb, frentes jsonb, posso_mudar boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_vend uuid := public.get_current_salesperson_id();
  v_gestao boolean := public.is_admin_or_manager(v_uid);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT c.id, c.order_id, o.order_number, COALESCE(q.client_name, cl.name), s.name, c.tipo, c.situacao,
         c.desfecho, c.motivo, c.aberto_em, c.encerrado_em,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name, 'quantidade', i.quantidade)
                                   ORDER BY oi.product_name)
                     FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = c.id), '[]'::jsonb),
         COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao,
                     'observacao', f.observacao, 'versao', f.versao, 'atualizado_em', f.atualizado_em)
                                   ORDER BY f.frente)
                     FROM public.devolucao_frente f WHERE f.caso_id = c.id), '[]'::jsonb),
         c.situacao IN ('aberta', 'em_andamento')
           AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend))
    FROM public.devolucao_caso c
    JOIN public.orders o ON o.id = c.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients cl ON cl.id = c.client_id
    LEFT JOIN public.salespeople s ON s.id = c.salesperson_id
   WHERE (p_order_id IS NULL OR c.order_id = p_order_id)
     AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend))
   ORDER BY c.aberto_em DESC
   LIMIT 100;
END;
$$;

CREATE OR REPLACE FUNCTION public.devolucao_detalhar(p_caso_id uuid)
RETURNS TABLE (
  id uuid, order_id uuid, numero text, cliente text, vendedor text, tipo text, situacao text,
  desfecho text, motivo text, aberto_em timestamptz, encerrado_em timestamptz,
  itens jsonb, frentes jsonb, historico jsonb, posso_mudar boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_vend uuid := public.get_current_salesperson_id();
  v_gestao boolean := public.is_admin_or_manager(v_uid);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT c.id, c.order_id, o.order_number, COALESCE(q.client_name, cl.name), s.name, c.tipo, c.situacao,
         c.desfecho, c.motivo, c.aberto_em, c.encerrado_em,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id', i.order_item_id, 'produto', oi.product_name,
                     'quantidade', i.quantidade, 'quantidade_no_pedido', oi.quantity) ORDER BY oi.product_name)
                     FROM public.devolucao_item i JOIN public.order_items oi ON oi.id = i.order_item_id WHERE i.caso_id = c.id), '[]'::jsonb),
         COALESCE((SELECT jsonb_agg(jsonb_build_object('frente', f.frente, 'situacao', f.situacao,
                     'observacao', f.observacao, 'versao', f.versao, 'atualizado_em', f.atualizado_em)
                                   ORDER BY f.frente)
                     FROM public.devolucao_frente f WHERE f.caso_id = c.id), '[]'::jsonb),
         COALESCE((SELECT jsonb_agg(jsonb_build_object('id', h.id, 'frente', h.frente, 'de', h.de_situacao,
                     'para', h.para_situacao, 'quando', h.quando, 'observacao', h.observacao, 'quem', pr.nome) ORDER BY h.quando)
                     FROM public.devolucao_historico h
                     LEFT JOIN LATERAL (SELECT COALESCE(u.raw_user_meta_data->>'name', u.email) AS nome FROM auth.users u WHERE u.id = h.quem) pr ON true
                    WHERE h.caso_id = c.id), '[]'::jsonb),
         c.situacao IN ('aberta', 'em_andamento')
           AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend))
    FROM public.devolucao_caso c
    JOIN public.orders o ON o.id = c.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients cl ON cl.id = c.client_id
    LEFT JOIN public.salespeople s ON s.id = c.salesperson_id
   WHERE c.id = p_caso_id
     AND (v_gestao OR (v_vend IS NOT NULL AND c.salesperson_id = v_vend));
END;
$$;

-- ------------------------------------------------------------------ permissoes das funcoes
REVOKE ALL ON FUNCTION private.devolucao_situacoes_validas(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.devolucao_abrir(uuid, text, jsonb, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.devolucao_mudar_situacao(uuid, text, text, integer, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.devolucao_listar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.devolucao_detalhar(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.devolucao_abrir(uuid, text, jsonb, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.devolucao_mudar_situacao(uuid, text, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.devolucao_listar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.devolucao_detalhar(uuid) TO authenticated;

COMMIT;
