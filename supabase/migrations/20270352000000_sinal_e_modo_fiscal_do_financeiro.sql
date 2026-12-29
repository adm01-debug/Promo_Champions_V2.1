-- types-drift: pre-migration
-- O pedido guarda o sinal e o modo fiscal que o Financeiro define, e aceita a mudanca posterior.
--
-- Causa: a resposta do Financeiro a analise de credito traz tambem o percentual do sinal e o modo fiscal,
-- e o Champions guardava so limite, parcelas e parecer. O vendedor nao via as duas condicoes, e o aviso de
-- mudanca do modo fiscal era recusado como desconhecido.
--
-- 1. orders ganha sinal_percentual, sinal_valor, modo_fiscal (com versao, data e motivo da ultima mudanca) e
--    credit_refusal_reason. Quem esta logado nao grava nenhum deles: so o Financeiro, pela porta assinada.
-- 2. public.aplicar_decisao_credito recebe os campos novos, todos opcionais: a funcao publicada hoje e o
--    formato antigo do Financeiro continuam valendo. O barramento, que traz a mesma decisao, tambem os passa.
-- 3. public.aplicar_modo_fiscal aplica a mudanca posterior e avisa o vendedor. Versao igual ou menor que a
--    guardada nao muda nada. Recusa, com motivo: credito nao aprovado, pedido cancelado, nota ja emitida.
--
-- Pedidos que ja existem ficam com os campos vazios.
--
-- Rollback: DROP FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text); DROP da versao nova de
-- aplicar_decisao_credito e recriar a do schema.sql anterior, com private.pedido_tratar_retorno; DROP do gatilho trg_orders_so_o_financeiro_define
-- e das funcoes private.tg_orders_so_o_financeiro_define e private.modo_fiscal_nome. As colunas podem ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sinal_percentual numeric(5,2) CHECK (sinal_percentual BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS sinal_valor numeric(12,2) CHECK (sinal_valor >= 0),
  ADD COLUMN IF NOT EXISTS modo_fiscal text CHECK (modo_fiscal IN ('remessa_e_venda_apos_entrega', 'venda_na_saida')),
  ADD COLUMN IF NOT EXISTS modo_fiscal_versao integer CHECK (modo_fiscal_versao > 0),
  ADD COLUMN IF NOT EXISTS modo_fiscal_em timestamptz,
  ADD COLUMN IF NOT EXISTS modo_fiscal_motivo text,
  ADD COLUMN IF NOT EXISTS credit_refusal_reason text CHECK (credit_refusal_reason IN ('credito', 'margem', 'outro'));
COMMENT ON COLUMN public.orders.sinal_percentual IS 'Sinal exigido, de 0 a 100. Definido pelo Financeiro na analise de credito.';
COMMENT ON COLUMN public.orders.sinal_valor IS 'Valor do sinal, em reais, como o Financeiro calculou.';
COMMENT ON COLUMN public.orders.modo_fiscal IS 'Como a nota sai: remessa_e_venda_apos_entrega ou venda_na_saida. Definido pelo Financeiro.';
COMMENT ON COLUMN public.orders.modo_fiscal_versao IS 'Versao do modo fiscal no Financeiro: 1 na aprovacao, mais 1 a cada mudanca. So sobe.';
COMMENT ON COLUMN public.orders.modo_fiscal_motivo IS 'Por que o modo fiscal mudou, nas palavras do Financeiro. Vazio enquanto vale o da aprovacao.';
COMMENT ON COLUMN public.orders.credit_refusal_reason IS 'Por que o Financeiro reprovou: credito, margem ou outro.';

CREATE OR REPLACE FUNCTION private.modo_fiscal_nome(p_modo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE p_modo WHEN 'remessa_e_venda_apos_entrega' THEN 'remessa agora e nota de venda depois da entrega'
                     WHEN 'venda_na_saida' THEN 'nota de venda na saida' END
$$;

CREATE OR REPLACE FUNCTION private.tg_orders_so_o_financeiro_define()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Pedido nasce antes da analise: nada disto vem de quem o cria.
    NEW.sinal_percentual := NULL; NEW.sinal_valor := NULL; NEW.modo_fiscal := NULL; NEW.modo_fiscal_versao := NULL;
    NEW.modo_fiscal_em := NULL; NEW.modo_fiscal_motivo := NULL; NEW.credit_refusal_reason := NULL;
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.sinal_percentual := OLD.sinal_percentual; NEW.sinal_valor := OLD.sinal_valor;
    NEW.modo_fiscal := OLD.modo_fiscal; NEW.modo_fiscal_versao := OLD.modo_fiscal_versao;
    NEW.modo_fiscal_em := OLD.modo_fiscal_em; NEW.modo_fiscal_motivo := OLD.modo_fiscal_motivo;
    NEW.credit_refusal_reason := OLD.credit_refusal_reason;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_orders_so_o_financeiro_define ON public.orders;
CREATE TRIGGER trg_orders_so_o_financeiro_define
  BEFORE INSERT OR UPDATE OF sinal_percentual, sinal_valor, modo_fiscal, modo_fiscal_versao, modo_fiscal_em, modo_fiscal_motivo, credit_refusal_reason
  ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.tg_orders_so_o_financeiro_define();

-- Igual a de antes, com os campos novos no fim. A assinatura antiga sai: com as duas no banco a chamada
-- de hoje, com cinco campos, ficaria ambigua.
DROP FUNCTION IF EXISTS public.aplicar_decisao_credito(uuid, text, numeric, integer, text);
CREATE OR REPLACE FUNCTION public.aplicar_decisao_credito(p_order_id uuid, p_decisao text, p_limite numeric DEFAULT NULL::numeric, p_parcelas integer DEFAULT NULL::integer, p_parecer text DEFAULT NULL::text, p_sinal_percentual numeric DEFAULT NULL::numeric, p_sinal_valor numeric DEFAULT NULL::numeric, p_modo_fiscal text DEFAULT NULL::text, p_modo_fiscal_versao integer DEFAULT NULL::integer, p_motivo_recusa text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_email text;
  v_cliente text;
  v_itens integer := 0;
BEGIN
  IF p_decisao NOT IN ('aprovado', 'reprovado') THEN
    RAISE EXCEPTION 'decisao_invalida';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;

  IF v_order.credit_status <> 'aguardando_credito' THEN
    -- A mesma decisao chega pela porta e pelo barramento: a segunda completa o que a primeira nao trouxe.
    IF v_order.credit_status = 'aprovado' AND p_decisao = 'aprovado' THEN
      UPDATE public.orders
         SET sinal_percentual = COALESCE(sinal_percentual, p_sinal_percentual),
             sinal_valor = COALESCE(sinal_valor, p_sinal_valor),
             modo_fiscal = COALESCE(modo_fiscal, p_modo_fiscal),
             modo_fiscal_versao = COALESCE(modo_fiscal_versao, CASE WHEN p_modo_fiscal IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END),
             modo_fiscal_em = COALESCE(modo_fiscal_em, CASE WHEN p_modo_fiscal IS NOT NULL THEN now() END)
       WHERE id = p_order_id
         AND ((sinal_percentual IS NULL AND p_sinal_percentual IS NOT NULL) OR (sinal_valor IS NULL AND p_sinal_valor IS NOT NULL)
              OR (modo_fiscal IS NULL AND p_modo_fiscal IS NOT NULL));
    END IF;
    RETURN jsonb_build_object('status', 'ja_decidido', 'credit_status', v_order.credit_status);
  END IF;

  UPDATE public.orders
     SET credit_status = p_decisao,
         credit_limit_approved = p_limite,
         credit_max_installments = p_parcelas,
         credit_notes = left(p_parecer, 2000),
         credit_decided_at = now(),
         sinal_percentual = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_percentual END,
         sinal_valor = CASE WHEN p_decisao = 'aprovado' THEN p_sinal_valor END,
         modo_fiscal = CASE WHEN p_decisao = 'aprovado' THEN p_modo_fiscal END,
         modo_fiscal_versao = CASE WHEN p_decisao = 'aprovado' AND p_modo_fiscal IS NOT NULL THEN COALESCE(p_modo_fiscal_versao, 1) END,
         modo_fiscal_em = CASE WHEN p_decisao = 'aprovado' AND p_modo_fiscal IS NOT NULL THEN now() END,
         credit_refusal_reason = CASE WHEN p_decisao = 'reprovado' THEN p_motivo_recusa END,
         updated_at = now()
   WHERE id = p_order_id;

  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (
    p_order_id,
    'credito_' || p_decisao,
    CASE
      WHEN p_decisao = 'aprovado' THEN
        'Credito aprovado pelo Financeiro'
        || COALESCE(' - limite R$ ' || to_char(p_limite, 'FM999G999G990D00'), '')
        || COALESCE(' - ate ' || p_parcelas || 'x', '')
        || COALESCE(' - sinal de ' || trim_scale(p_sinal_percentual) || '%', '')
        || COALESCE(' - ' || private.modo_fiscal_nome(p_modo_fiscal), '')
      ELSE 'Credito reprovado pelo Financeiro' || COALESCE(': ' || left(p_parecer, 300), '')
    END
  );

  IF p_decisao = 'aprovado' THEN
    SELECT s.email INTO v_email FROM public.salespeople s WHERE s.id = v_order.salesperson_id;
    v_cliente := NULLIF(btrim(COALESCE(v_order.metadata ->> 'client_name', '')), '');

    INSERT INTO public.supply_outbox (order_id, order_item_id, event, payload)
    SELECT
      v_order.id,
      i.id,
      'pedido.criado',
      jsonb_build_object(
        'os_id', i.id,
        'champions_pedido_id', v_order.id,
        'champions_item_id', i.id,
        'os_number', v_order.order_number,
        'produto', i.product_name,
        'quantidade', GREATEST(COALESCE(i.quantity, 1), 1),
        'empresa', v_cliente,
        'observacoes', 'Pedido ' || v_order.order_number || ' aprovado no Promo Champions.',
        'source', 'promo_champions',
        'solicitante_email', v_email
      )
    FROM public.order_items i
    WHERE i.order_id = v_order.id
    ON CONFLICT (order_item_id, event) DO NOTHING;

    GET DIAGNOSTICS v_itens = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('status', 'aplicado', 'credit_status', p_decisao, 'itens_supply', v_itens);
END;
$function$;

-- O barramento traz a mesma decisao por outro caminho: igual a de antes, so a chamada acima ganha os campos.
CREATE OR REPLACE FUNCTION private.pedido_tratar_retorno(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
                                             (d->>'parcelas_max')::integer, d->>'motivo_codigo',
                                             p_sinal_percentual => (d->>'sinal_percentual')::numeric,
                                             p_modo_fiscal => NULLIF(d->>'modo_fiscal', ''),
                                             p_motivo_recusa => CASE WHEN d->>'motivo_codigo' IN ('credito', 'margem', 'outro') THEN d->>'motivo_codigo' END);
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
$function$;

CREATE OR REPLACE FUNCTION public.aplicar_modo_fiscal(p_order_id uuid, p_modo_fiscal text, p_versao integer, p_motivo text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  o public.orders%ROWTYPE;
  v_motivo text := left(NULLIF(btrim(COALESCE(p_motivo, '')), ''), 1000);
  v_recusa text;
BEGIN
  IF private.modo_fiscal_nome(p_modo_fiscal) IS NULL OR p_versao IS NULL OR p_versao < 1 OR v_motivo IS NULL THEN
    RAISE EXCEPTION 'modo_fiscal_invalido' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF o.id IS NULL THEN
    RETURN jsonb_build_object('status', 'pedido_nao_encontrado');
  END IF;
  -- Antes das recusas: repeticao de um aviso ja aplicado nao vira recusa depois que a nota sai.
  IF p_versao <= COALESCE(o.modo_fiscal_versao, 0) THEN
    RETURN jsonb_build_object('status', 'versao_ja_aplicada', 'modo_fiscal', o.modo_fiscal, 'modo_fiscal_versao', o.modo_fiscal_versao);
  END IF;
  v_recusa := CASE
    WHEN o.credit_status IS DISTINCT FROM 'aprovado' THEN 'O pedido ainda nao tem credito aprovado no Champions.'
    WHEN o.status = 'cancelled' THEN 'O pedido foi cancelado.'
    WHEN EXISTS (SELECT 1 FROM public.pedido_fato f WHERE f.order_id = o.id AND f.etapa = 'faturado')
      THEN 'A nota fiscal deste pedido ja foi emitida.' END;
  IF v_recusa IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'recusado', 'motivo', v_recusa, 'modo_fiscal', o.modo_fiscal, 'modo_fiscal_versao', o.modo_fiscal_versao);
  END IF;

  UPDATE public.orders
     SET modo_fiscal = p_modo_fiscal, modo_fiscal_versao = p_versao, modo_fiscal_em = now(), modo_fiscal_motivo = v_motivo
   WHERE id = p_order_id;
  INSERT INTO public.order_status_events (order_id, status, description)
  VALUES (p_order_id, 'modo_fiscal_alterado', 'Modo fiscal mudou para ' || private.modo_fiscal_nome(p_modo_fiscal) || ': ' || v_motivo);
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, metadata)
  SELECT s.auth_user_id, 'modo_fiscal_alterado', 'O Financeiro mudou o modo fiscal do pedido ' || o.order_number,
         'Agora: ' || private.modo_fiscal_nome(p_modo_fiscal) || '. Motivo: ' || v_motivo,
         'sales', 'high', '/acompanhamento-pedidos/' || o.id, jsonb_build_object('order_id', o.id, 'versao', p_versao)
    FROM public.salespeople s
   WHERE s.id = o.salesperson_id AND s.auth_user_id IS NOT NULL AND p_modo_fiscal IS DISTINCT FROM o.modo_fiscal;
  RETURN jsonb_build_object('status', 'aplicado', 'modo_fiscal', p_modo_fiscal, 'modo_fiscal_versao', p_versao);
END;
$$;
COMMENT ON FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text) IS
  'Mudanca do modo fiscal feita pelo Financeiro depois da aprovacao. Versao antiga nao muda nada; recusa com motivo quando nao cabe mais.';

REVOKE ALL ON FUNCTION private.pedido_tratar_retorno(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.modo_fiscal_nome(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_orders_so_o_financeiro_define() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text, numeric, numeric, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.modo_fiscal_nome(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.aplicar_decisao_credito(uuid, text, numeric, integer, text, numeric, numeric, text, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.aplicar_modo_fiscal(uuid, text, integer, text) TO service_role;

COMMIT;
