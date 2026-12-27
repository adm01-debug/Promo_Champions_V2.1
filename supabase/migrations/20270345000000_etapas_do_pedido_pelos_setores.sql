-- types-drift: pre-migration
-- Etapas do pedido: o que Compras, Estoque, Arte, Gravacao, Financeiro e Logistica avisam volta para o
-- pedido, e o vendedor ve onde ele esta.
--
-- 1. public.pedido_fato guarda cada aviso ligado a um pedido (uma linha por item, quando o aviso cita
--    itens). So cresce. O mesmo aviso nao entra duas vezes, nem o mesmo fato reenviado com outro
--    evento_id: referencia e a remessa, a ordem ou o documento de que ele fala. Reenvio com outra
--    quantidade e correcao: vale o ultimo. Le quem ja le o pedido, e o Coordenador Comercial.
-- 2. orders.etapa e a etapa em que TODOS os itens ja chegaram. Compra, conferencia, gravacao e manuseio
--    contam o item com 90 por cento da quantidade vendida (perda e sobra sao normais); despacho e
--    entrega, so com tudo.
-- 3. O primeiro aviso poe o pedido em preparacao; tudo despachado, enviado; tudo entregue, entregue.
--    Nunca volta e nunca mexe em pedido pendente ou cancelado, nem na etapa (o aviso fica guardado, e
--    a gestao e avisada quando o pedido esta cancelado).
-- 4. Cada tipo so vale vindo do sistema dono dele. Credito decidido usa a mesma
--    aplicar_decisao_credito de hoje.
--    Compra que junta pedidos anda os que existem; o que nao existe nao segura os outros. Aviso que
--    falha (pedido inexistente, origem errada) avisa a gestao, alem de ficar em evento_inbox_erros.
-- 5. Tipo que ninguem trata deixa de virar erro: fica na lista de avisos sem tratador do kit.
--
-- Nenhum destino e ligado e nenhum pedido existente muda aqui.
--
-- Rollback: recriar public.eventos_tratador_do_sistema como em 20270338000000 e DROP do gatilho
-- trg_inbox_erro_de_pedido. A tabela e as colunas
-- podem ficar.

BEGIN;

CREATE TABLE IF NOT EXISTS public.pedido_fato (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  evento_id uuid NOT NULL,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  etapa text,
  titulo text NOT NULL,
  detalhe text,
  quantidade numeric CHECK (quantidade >= 0),
  referencia text,
  ocorrido_em timestamptz NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pedido_fato_uma_vez UNIQUE NULLS NOT DISTINCT (evento_id, order_id, order_item_id),
  CONSTRAINT pedido_fato_etapa_check CHECK (etapa IN ('arte_fechada', 'compra_emitida', 'material_aprovado',
    'gravado', 'manuseado', 'pronto_para_faturar', 'faturado', 'despachado', 'entregue'))
);
CREATE INDEX IF NOT EXISTS pedido_fato_order_idx ON public.pedido_fato (order_id, ocorrido_em);
CREATE INDEX IF NOT EXISTS pedido_fato_referencia_idx ON public.pedido_fato (order_id, tipo, referencia) WHERE referencia IS NOT NULL;
CREATE INDEX IF NOT EXISTS pedido_fato_item_idx ON public.pedido_fato (order_item_id) WHERE order_item_id IS NOT NULL;
COMMENT ON TABLE public.pedido_fato IS
  'O que os outros setores avisaram sobre o pedido, um registro por aviso e item. So cresce: nao tem updated_at.';
COMMENT ON COLUMN public.pedido_fato.referencia IS
  'De que o aviso fala (remessa, ordem, documento). Dois avisos com a mesma referencia sao o mesmo fato: conta o ultimo.';
ALTER TABLE public.pedido_fato ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.pedido_fato FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.pedido_fato_id_seq FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.pedido_fato TO authenticated;
GRANT SELECT, INSERT ON TABLE public.pedido_fato TO service_role;
DROP POLICY IF EXISTS pedido_fato_le_quem_le_o_pedido ON public.pedido_fato;
CREATE POLICY pedido_fato_le_quem_le_o_pedido ON public.pedido_fato
  FOR SELECT TO authenticated
  -- a consulta em orders passa pelas regras de acesso de quem le
  USING (public.pode_aprovar_comercial()
         OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = pedido_fato.order_id));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS etapa text,
  ADD COLUMN IF NOT EXISTS etapa_em timestamptz;
COMMENT ON COLUMN public.orders.etapa IS
  'Etapa em que todos os itens ja chegaram, calculada dos avisos em pedido_fato. Nula: nenhum aviso ainda.';
COMMENT ON COLUMN public.orders.etapa_em IS 'Quando a etapa mudou pela ultima vez.';

-- Quem pode publicar cada tipo: o nome que o sistema usa como origem, com ou sem versao no fim.
-- Nulo: nao e aviso de pedido.
CREATE OR REPLACE FUNCTION private.pedido_retorno_origem(p_tipo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_tipo = 'compra.emitida' THEN '^(promo_)?supply(_v[0-9]+)?$'
    WHEN p_tipo IN ('triagem.ok', 'pedido.completo', 'devolucao.recebida') THEN '^estoki(_v[0-9]+)?$'
    WHEN p_tipo IN ('os.fechada', 'layout.entregue') THEN '^(promo_)?design(_v[0-9]+)?$'
    WHEN p_tipo IN ('gravacao.concluida', 'manuseio.concluido') THEN '^fast(_gravacoes)?(_v[0-9]+)?$'
    WHEN p_tipo = 'primeira_peca.registrada' THEN '^(fast(_gravacoes)?|(promo_)?supply)(_v[0-9]+)?$'
    WHEN p_tipo = 'primeira_peca.decidida' THEN '^(fast(_gravacoes)?|(promo_)?(supply|design|champions))(_v[0-9]+)?$'
    WHEN p_tipo IN ('nf.autorizada', 'titulo.pago', 'pagamento.efetuado', 'credito.decidido') THEN '^(promo_)?finance(_v[0-9]+)?$'
    WHEN p_tipo IN ('despacho.data_confirmada', 'frete_final.apurado', 'pedido.despachado', 'pedido.entregue') THEN '^loggi(_flow)?(_v[0-9]+)?$'
    WHEN p_tipo = 'corrida.status' THEN '^lalamove(_v[0-9]+)?$'
  END
$$;

CREATE OR REPLACE FUNCTION private.pedido_etapa_ordem(p_etapa text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT array_position(ARRAY['arte_fechada', 'compra_emitida', 'material_aprovado', 'gravado', 'manuseado',
                              'pronto_para_faturar', 'faturado', 'despachado', 'entregue'], p_etapa)
$$;

-- A menor etapa entre os itens. Aviso sem item vale para o pedido inteiro.
CREATE OR REPLACE FUNCTION private.pedido_etapa_calcular(p_order_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH fato AS (
    -- o mesmo fato reenviado conta uma vez, pelo ultimo aviso
    SELECT DISTINCT ON (f.etapa, f.order_item_id, COALESCE(f.referencia, f.id::text))
           f.etapa, f.order_item_id, f.quantidade
      FROM public.pedido_fato f
     WHERE f.order_id = p_order_id AND f.etapa IS NOT NULL
     ORDER BY f.etapa, f.order_item_id, COALESCE(f.referencia, f.id::text), f.ocorrido_em DESC, f.id DESC
  ), por_item AS (
    SELECT i.id, f.etapa, sum(COALESCE(f.quantidade, i.quantity)) AS qtd, i.quantity
      FROM public.order_items i
      JOIN fato f ON f.order_item_id = i.id OR f.order_item_id IS NULL
     WHERE i.order_id = p_order_id AND NOT i.eh_frete
     GROUP BY i.id, f.etapa, i.quantity
  ), do_item AS (
    SELECT i.id, max(private.pedido_etapa_ordem(p.etapa)) AS ordem
      FROM public.order_items i
      LEFT JOIN por_item p ON p.id = i.id
       AND p.qtd >= p.quantity * CASE WHEN p.etapa IN ('despachado', 'entregue') THEN 1 ELSE 0.9 END
     WHERE i.order_id = p_order_id AND NOT i.eh_frete
     GROUP BY i.id
  )
  SELECT (ARRAY['arte_fechada', 'compra_emitida', 'material_aprovado', 'gravado', 'manuseado',
                'pronto_para_faturar', 'faturado', 'despachado', 'entregue'])[min(COALESCE(ordem, 0))]
    FROM do_item
$$;

CREATE OR REPLACE FUNCTION private.pedido_retorno_avisar_gestao(p_evento_id uuid, p_tipo text, p_erro text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, metadata)
  SELECT DISTINCT r.user_id, 'pedido_etapa', 'Aviso de outro setor nao entrou no pedido',
         'Aviso ' || p_tipo || ': ' || left(p_erro, 300), 'system', 'high',
         jsonb_build_object('evento_id', p_evento_id, 'tipo', p_tipo)
    FROM public.user_roles r
   WHERE r.role::text IN ('admin', 'manager')
     AND NOT EXISTS (SELECT 1 FROM public.notifications n
                      WHERE n.user_id = r.user_id AND n.type = 'pedido_etapa'
                        AND n.metadata->>'evento_id' = p_evento_id::text)
$$;

CREATE OR REPLACE FUNCTION private.pedido_tratar_retorno(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e        public.evento_inbox%ROWTYPE;
  d        jsonb;
  c_uuid   constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
  v_etapa  text;
  v_titulo text;
  v_detalhe text;
  v_avisa  boolean := false;  -- o vendedor precisa saber ou agir
  v_quando timestamptz;
  v_ref    text;
  v_varios boolean;
  v_erro   text;
  v_fora   text[] := '{}';
  v_linhas jsonb := '[]'::jsonb;  -- [{pedido, item, quantidade}]
  l        record;
  o        public.orders%ROWTYPE;
  v_nova   text;
  v_n      integer;
  v_gravou integer := 0;
  v_pedidos text[] := '{}';
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF e.origem IS NULL OR e.origem !~* private.pedido_retorno_origem(e.tipo) THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  d := COALESCE(e.dados, '{}'::jsonb);
  v_quando := COALESCE(e.ocorrido_em, now());

  CASE e.tipo
    WHEN 'compra.emitida' THEN
      v_etapa := 'compra_emitida'; v_titulo := 'Compra emitida';
      v_detalhe := 'Ordem ' || (d->>'numero') || COALESCE(', chega em ' || to_char((d->>'previsao_chegada')::timestamptz AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY'), '');
    WHEN 'triagem.ok' THEN
      v_etapa := 'material_aprovado'; v_titulo := 'Material conferido e aprovado';
    WHEN 'os.fechada' THEN
      v_etapa := 'arte_fechada'; v_titulo := 'Arte fechada';
    WHEN 'layout.entregue' THEN
      v_titulo := CASE WHEN d->>'situacao' = 'revisado' THEN 'Layout pronto para enviar ao cliente' ELSE 'Layout em revisao na criacao' END;
      v_avisa := d->>'situacao' = 'revisado';
    WHEN 'primeira_peca.registrada' THEN
      v_titulo := 'Primeira peca pronta para aprovar'; v_avisa := true;
    WHEN 'primeira_peca.decidida' THEN
      v_titulo := 'Primeira peca ' || CASE WHEN d->>'decisao' = 'aprovada' THEN 'aprovada' ELSE 'reprovada' END
                  || CASE d->>'aprovador' WHEN 'vendedor' THEN ' pelo vendedor' WHEN 'design' THEN ' pela criacao'
                                          WHEN 'cliente' THEN ' pelo cliente' ELSE '' END;
      v_detalhe := NULLIF(btrim(d->>'motivo'), ''); v_avisa := d->>'decisao' = 'reprovada';
    WHEN 'gravacao.concluida' THEN
      v_etapa := 'gravado'; v_titulo := 'Gravacao concluida';
    WHEN 'manuseio.concluido' THEN
      v_etapa := 'manuseado'; v_titulo := 'Manuseio concluido';
    WHEN 'pedido.completo' THEN
      v_etapa := 'pronto_para_faturar';
      v_titulo := CASE WHEN (d->>'entrega_total')::boolean THEN 'Pedido completo, pronto para faturar' ELSE 'Remessa pronta para faturar' END;
    WHEN 'nf.autorizada' THEN
      v_etapa := 'faturado'; v_titulo := 'Nota fiscal ' || (d->>'numero') || ' autorizada';
    WHEN 'titulo.pago' THEN
      v_titulo := CASE d->>'natureza' WHEN 'sinal' THEN 'Sinal pago' WHEN 'saldo' THEN 'Saldo pago' ELSE 'Pagamento recebido' END;
      v_detalhe := CASE WHEN (d->>'quitado')::boolean THEN 'Quitado' END;
    WHEN 'pagamento.efetuado' THEN
      v_titulo := 'Compra paga ao fornecedor';
    WHEN 'credito.decidido' THEN
      v_titulo := 'Credito ' || (d->>'decisao'); v_avisa := true;
    WHEN 'despacho.data_confirmada' THEN
      v_titulo := 'Despacho confirmado ate ' || to_char((d->>'despacho_limite')::date, 'DD/MM/YYYY');
      v_detalhe := CASE WHEN (d->>'ajustada')::boolean THEN 'A Logistica mudou a data sugerida' END;
      v_avisa := COALESCE((d->>'ajustada')::boolean, false);
    WHEN 'frete_final.apurado' THEN
      v_titulo := 'Frete final apurado pela Logistica';
    WHEN 'pedido.despachado' THEN
      v_etapa := 'despachado'; v_avisa := true;
      v_titulo := CASE WHEN (d->>'entrega_total')::boolean THEN 'Pedido despachado' ELSE 'Parte do pedido despachada' END;
      v_detalhe := NULLIF(concat_ws(', ', NULLIF(btrim(d->>'transportadora'), ''), 'rastreio ' || NULLIF(btrim(d->>'rastreio'), '')), '');
    WHEN 'pedido.entregue' THEN
      v_etapa := 'entregue'; v_avisa := true;
      v_titulo := CASE WHEN (d->>'entrega_total')::boolean THEN 'Pedido entregue' ELSE 'Parte do pedido entregue' END;
    WHEN 'devolucao.recebida' THEN
      v_titulo := 'Devolucao recebida no estoque'; v_avisa := true;
      v_detalhe := CASE WHEN NOT (d->>'completa')::boolean THEN 'Ainda falta voltar parte' END;
    WHEN 'corrida.status' THEN
      v_titulo := CASE d->>'status' WHEN 'PICKED_UP' THEN 'Entregador coletou o pedido' WHEN 'COMPLETED' THEN 'Entrega local concluida'
                                    WHEN 'CANCELED' THEN 'Corrida cancelada' WHEN 'CANCELLED' THEN 'Corrida cancelada'
                                    WHEN 'REJECTED' THEN 'Corrida recusada' WHEN 'EXPIRED' THEN 'Corrida expirou' END;
      IF v_titulo IS NULL THEN
        RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'situacao_intermediaria');
      END IF;
  END CASE;

  -- De que ele fala: sem isto, o mesmo fato reenviado com outro evento_id contaria duas vezes.
  v_ref := CASE
    WHEN e.tipo IN ('pedido.completo', 'pedido.despachado', 'pedido.entregue') THEN d->>'remessa_id'
    WHEN e.tipo = 'compra.emitida' THEN e.ids->>'supply_pedido_compra_id'
    WHEN e.tipo = 'triagem.ok' THEN (e.ids->>'supply_pedido_compra_id') || '|' || (d->>'aprovado_em') || '|' || COALESCE(d->>'lote', '')
    WHEN e.tipo IN ('gravacao.concluida', 'manuseio.concluido') THEN (e.ids->>'fast_ordem_id') || '|' || (d->>'concluido_em')
    WHEN e.tipo = 'os.fechada' THEN e.ids->>'design_os_id'
    WHEN e.tipo = 'layout.entregue' THEN (e.ids->>'layout_id') || '|' || (d->>'ciclo') || '|' || (d->>'situacao')
    WHEN e.tipo = 'primeira_peca.registrada' THEN e.ids->>'primeira_peca_id'
    WHEN e.tipo = 'primeira_peca.decidida' THEN (e.ids->>'primeira_peca_id') || '|' || (d->>'aprovador') || '|' || (d->>'decidida_em')
    WHEN e.tipo = 'nf.autorizada' THEN e.ids->>'finance_nf_id'
    WHEN e.tipo IN ('titulo.pago', 'pagamento.efetuado') THEN d->>'pagamento_id'
    WHEN e.tipo = 'credito.decidido' THEN (e.ids->>'champions_credito_id') || '|' || (d->>'decidido_em')
    WHEN e.tipo = 'despacho.data_confirmada' THEN (d->>'despacho_limite') || '|' || (d->>'confirmado_em')
    WHEN e.tipo = 'frete_final.apurado' THEN d->>'apurado_em'
    WHEN e.tipo = 'devolucao.recebida' THEN (e.ids->>'estoki_recebimento_id') || '|' || (d->>'recebida_em')
    WHEN e.tipo = 'corrida.status' THEN (d->>'corrida_id') || '|' || (d->>'status')
  END;
  -- Sem o campo, so e o mesmo fato se tudo for igual, inclusive a hora em que aconteceu.
  v_ref := COALESCE(NULLIF(btrim(v_ref), ''), md5(e.ids::text || d::text || COALESCE(e.ocorrido_em::text, '')));

  -- A quem o aviso se refere: por item quando ele cita itens e nao vale para o pedido inteiro.
  IF e.tipo = 'compra.emitida' AND jsonb_typeof(d->'itens') = 'array' THEN
    -- na v2 uma compra junta itens de varios pedidos; na v1 o pedido vem em ids
    SELECT COALESCE(jsonb_agg(jsonb_build_object('pedido', COALESCE(i->>'champions_pedido_id', e.ids->>'champions_pedido_id'),
                                                 'item', i->>'champions_item_id', 'quantidade', i->'quantidade')), '[]')
      INTO v_linhas FROM jsonb_array_elements(d->'itens') i
     -- compra para estoque vem na mesma ordem, sem pedido
     WHERE COALESCE(i->>'champions_pedido_id', e.ids->>'champions_pedido_id', '') <> '';
  ELSIF e.tipo IN ('pedido.completo', 'pedido.despachado', 'pedido.entregue')
        AND NOT COALESCE((d->>'entrega_total')::boolean, false) THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object('pedido', e.ids->>'champions_pedido_id',
                                                 'item', i->>'champions_item_id', 'quantidade', i->'quantidade')), '[]')
      INTO v_linhas FROM jsonb_array_elements(CASE WHEN jsonb_typeof(d->'itens') = 'array' THEN d->'itens' ELSE '[]' END) i;
    IF v_linhas = '[]'::jsonb THEN
      -- parcial sem dizer o que: fica na linha do tempo e nao muda a etapa
      v_etapa := NULL;
      v_linhas := jsonb_build_array(jsonb_build_object('pedido', e.ids->>'champions_pedido_id'));
    END IF;
  ELSIF NULLIF(e.ids->>'champions_pedido_id', '') IS NOT NULL THEN
    v_linhas := jsonb_build_array(jsonb_build_object('pedido', e.ids->>'champions_pedido_id',
      'item', NULLIF(e.ids->>'champions_item_id', ''),
      'quantidade', COALESCE(d->'quantidade_aprovada', d->'quantidade')));
  END IF;
  IF v_linhas = '[]'::jsonb THEN
    -- layout de orcamento, corrida ou titulo sem pedido: nao ha pedido a mudar
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'sem_pedido');
  END IF;

  SELECT count(DISTINCT x->>'pedido') > 1 INTO v_varios FROM jsonb_array_elements(v_linhas) x;

  FOR l IN SELECT DISTINCT x->>'pedido' AS pedido FROM jsonb_array_elements(v_linhas) x ORDER BY 1 LOOP
    v_erro := NULL;
    o := NULL;
    IF l.pedido IS NULL OR l.pedido !~ c_uuid THEN
      v_erro := 'pedido_invalido: ' || COALESCE(l.pedido, 'vazio');
    ELSE
      SELECT * INTO o FROM public.orders WHERE id = l.pedido::uuid FOR UPDATE;
      IF o.id IS NULL THEN
        v_erro := 'pedido_inexistente: ' || l.pedido;
      ELSIF EXISTS (SELECT 1 FROM jsonb_array_elements(v_linhas) x
                     WHERE x->>'pedido' = l.pedido AND x->>'item' IS NOT NULL
                       AND NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = o.id AND i.id::text = lower(x->>'item'))) THEN
        v_erro := 'item_fora_do_pedido: ' || l.pedido;
      END IF;
    END IF;
    IF v_erro IS NOT NULL THEN
      IF NOT v_varios THEN
        RAISE EXCEPTION '%', v_erro;
      END IF;
      -- um pedido ruim nao segura os outros da mesma compra
      v_fora := v_fora || v_erro;
      CONTINUE;
    END IF;

    INSERT INTO public.pedido_fato (evento_id, order_id, order_item_id, tipo, etapa, titulo, detalhe, quantidade, referencia, ocorrido_em)
    SELECT e.evento_id, o.id, g.item, e.tipo, v_etapa, v_titulo, left(v_detalhe, 300), g.quantidade, v_ref, v_quando
      FROM (SELECT (x->>'item')::uuid AS item, sum((x->>'quantidade')::numeric) AS quantidade
              FROM jsonb_array_elements(v_linhas) x WHERE x->>'pedido' = l.pedido GROUP BY 1) g
     -- reenvio igual ao ultimo aviso do mesmo fato: nada a guardar nem a avisar de novo
     WHERE NOT EXISTS (
             SELECT 1 FROM (SELECT f.quantidade FROM public.pedido_fato f
                             WHERE f.order_id = o.id AND f.tipo = e.tipo AND f.referencia = v_ref
                               AND f.order_item_id IS NOT DISTINCT FROM g.item
                             ORDER BY f.ocorrido_em DESC, f.id DESC LIMIT 1) u
              WHERE u.quantidade IS NOT DISTINCT FROM g.quantidade)
    ON CONFLICT ON CONSTRAINT pedido_fato_uma_vez DO NOTHING;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    v_pedidos := v_pedidos || l.pedido;
    CONTINUE WHEN v_n = 0;
    v_gravou := v_gravou + v_n;

    IF e.tipo = 'credito.decidido' THEN
      PERFORM public.aplicar_decisao_credito(o.id, d->>'decisao', (d->>'limite_aprovado')::numeric,
                                             (d->>'parcelas_max')::integer, d->>'motivo_codigo');
    END IF;

    v_nova := private.pedido_etapa_calcular(o.id);
    UPDATE public.orders SET etapa = v_nova, etapa_em = v_quando
     WHERE id = o.id AND etapa IS DISTINCT FROM v_nova
       AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
       AND COALESCE(private.pedido_etapa_ordem(v_nova), 0) > COALESCE(private.pedido_etapa_ordem(etapa), 0);
    -- Avisos de producao so existem depois de o pedido seguir: pendente e cancelado nao andam.
    IF o.status = 'confirmed' AND v_etapa IS NOT NULL THEN
      UPDATE public.orders SET status = 'preparing' WHERE id = o.id;
      o.status := 'preparing';
    END IF;
    IF o.status = 'preparing' AND v_nova IN ('despachado', 'entregue') THEN
      UPDATE public.orders SET status = 'shipped' WHERE id = o.id;
      o.status := 'shipped';
    END IF;
    IF o.status = 'shipped' AND v_nova = 'entregue' THEN
      UPDATE public.orders SET status = 'delivered' WHERE id = o.id;
    END IF;

    IF o.status = 'cancelled' THEN
      INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
      SELECT DISTINCT r.user_id, 'pedido_etapa', 'Pedido cancelado continua andando em outro setor',
             'Pedido ' || o.order_number || ': ' || v_titulo, 'sales', 'high',
             '/acompanhamento-pedidos/' || o.id, 'Ver pedido', jsonb_build_object('order_id', o.id, 'evento_id', e.evento_id)
        FROM public.user_roles r WHERE r.role::text IN ('admin', 'manager', 'coordenador_comercial');
    ELSIF v_avisa THEN
      INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
      SELECT s.auth_user_id, 'pedido_etapa', v_titulo,
             'Pedido ' || o.order_number || COALESCE(': ' || left(v_detalhe, 200), ''), 'sales', 'medium',
             '/acompanhamento-pedidos/' || o.id, 'Ver pedido', jsonb_build_object('order_id', o.id, 'evento_id', e.evento_id)
        FROM public.salespeople s WHERE s.id = o.salesperson_id AND s.auth_user_id IS NOT NULL AND s.is_active;
    END IF;
  END LOOP;

  IF cardinality(v_pedidos) = 0 THEN
    RAISE EXCEPTION '%', array_to_string(v_fora, '; ');
  END IF;
  IF cardinality(v_fora) > 0 THEN
    PERFORM private.pedido_retorno_avisar_gestao(e.evento_id, e.tipo, array_to_string(v_fora, '; '));
  END IF;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'pedidos', to_jsonb(v_pedidos),
                            'fatos', v_gravou, 'etapa', v_etapa, 'fora', to_jsonb(v_fora));
END;
$$;

-- O tratador que falha e desfeito inteiro pelo roteador do kit, que guarda o motivo em
-- evento_inbox_erros. E dali que a gestao fica sabendo, uma vez por aviso.
CREATE OR REPLACE FUNCTION private.tg_inbox_erro_de_pedido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF private.pedido_retorno_origem(NEW.tipo) IS NOT NULL THEN
    PERFORM private.pedido_retorno_avisar_gestao(NEW.evento_id, NEW.tipo, NEW.erro);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'gestao nao avisada do aviso %: % (%)', NEW.evento_id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_inbox_erro_de_pedido ON public.evento_inbox_erros;
CREATE TRIGGER trg_inbox_erro_de_pedido
  AFTER INSERT ON public.evento_inbox_erros
  FOR EACH ROW EXECUTE FUNCTION private.tg_inbox_erro_de_pedido();

CREATE OR REPLACE FUNCTION public.eventos_tratador_do_sistema(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  e         public.evento_inbox%rowtype;
  v_ref     text;
  v_sessao  text;
  v_cliente uuid;
  v_status  text;
  v_seg     int;
  v_agente  text;
  v_quando  timestamptz;
  v_texto   text;
  v_n       int;
begin
  select * into e from public.evento_inbox where evento_id = p_evento_id;
  if not found then
    raise exception 'evento % nao esta na caixa de entrada', p_evento_id using errcode = '22023';
  end if;

  if e.tipo = 'ligacao.registrada' then
    if coalesce(e.dados->>'origem_sistema', '') <> 'champions' then
      return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
                                'ignorado', 'ligacao_de_outro_sistema');
    end if;

    v_ref    := nullif(btrim(coalesce(e.ids->>'origem_registro_id', '')), '');
    v_sessao := nullif(btrim(coalesce(e.ids->>'hello_call_session_id', '')), '');
    if v_sessao is null then
      raise exception 'ligacao_sem_sessao: ids.hello_call_session_id ausente';
    end if;
    if v_ref is null then
      raise exception 'ligacao_sem_cliente: ids.origem_registro_id ausente';
    end if;
    if v_ref !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'ligacao_cliente_invalido: ids.origem_registro_id nao e uuid';
    end if;
    select c.id into v_cliente from public.clients c where c.id = v_ref::uuid;
    if v_cliente is null then
      raise exception 'ligacao_cliente_inexistente: %', v_ref;
    end if;

    v_status := e.dados->>'status';
    v_seg    := greatest(coalesce((e.dados->>'duracao_segundos')::int, 0), 0);
    v_agente := nullif(btrim(coalesce(e.dados->>'agente', '')), '');
    v_quando := coalesce((e.dados->>'encerrada_em')::timestamptz, e.ocorrido_em, now());
    v_texto := 'Ligação pelo Hello: '
      || case v_status
           when 'completed' then 'atendida'
           when 'missed' then 'não atendida'
           when 'abandoned' then 'abandonada'
           else coalesce(v_status, 'encerrada')
         end
      || case when v_seg > 0 then ' (' || (v_seg / 60) || ' min ' || (v_seg % 60) || ' s)' else '' end
      || case when v_agente is not null then ' · ' || v_agente else '' end;

    insert into public.client_interactions (client_id, user_id, type, content, metadata, created_at)
    values (
      v_cliente, null, 'call', v_texto,
      jsonb_strip_nulls(jsonb_build_object(
        'fonte', 'hello',
        'evento_id', e.evento_id::text,
        'hello_call_session_id', v_sessao,
        'telefone', e.dados->>'telefone',
        'status', v_status,
        'direcao', e.dados->>'direcao',
        'duracao_segundos', v_seg,
        'agente', v_agente,
        'outcome', case when v_status = 'completed' then 'neutral' else 'no_answer' end
      )),
      v_quando
    )
    on conflict ((metadata->>'hello_call_session_id')) where metadata ? 'hello_call_session_id'
    do nothing;
    get diagnostics v_n = row_count;

    return jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'cliente_id', v_cliente,
                              'interacao', case when v_n = 1 then 'criada' else 'ja_existia' end);
  end if;

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

REVOKE ALL ON FUNCTION private.pedido_retorno_origem(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_etapa_ordem(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_etapa_calcular(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_tratar_retorno(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_retorno_avisar_gestao(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_inbox_erro_de_pedido() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.eventos_tratador_do_sistema(uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
