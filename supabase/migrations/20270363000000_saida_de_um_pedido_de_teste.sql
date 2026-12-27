-- types-drift: pre-migration
-- Um pedido de teste por vez pode sair para os outros sistemas, por poucas horas, quando o coordenador abre.
--
-- Causa: pedido de teste nao sai do Champions (20270346000000), e assim deve ficar. Para provar a jornada inteira
-- com um pedido so, falta uma porta que abra para ele e se feche sozinha.
--
-- 1. private.pedido_teste_abrir_saida(numero, horas, quem, motivo): um pedido, de 1 a 24 horas, com registro de quem
--    abriu. So quem aplica migration consegue chamar: nem usuario logado, nem as funcoes do servidor.
-- 2. So abre para pedido marcado como teste, um por vez, e cada pedido uma vez na vida: nao se reabre.
-- 3. Passou a hora, fecha sozinha: a trava olha o relogio a cada aviso. Tambem se fecha antes, a mao.
-- 4. Nasce fechada. Todo outro pedido de teste continua retido.
-- 5. O registro nao se altera nem se apaga.
--
-- Rollback: recriar private.champions_fato_publicar, private.pedido_formalizado_publicar,
-- private.quem_grava_conferir e private.tg_fila_vendedor_e_teste do schema.sql anterior; DROP das funcoes criadas
-- aqui. A tabela pode ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS private.pedido_teste_saida (
  order_id     uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE RESTRICT,
  order_number text NOT NULL,
  aberta_por   text NOT NULL CHECK (length(btrim(aberta_por)) >= 3),
  motivo       text NOT NULL CHECK (length(btrim(motivo)) >= 5),
  aberta_em    timestamptz NOT NULL DEFAULT now(),
  vale_ate     timestamptz NOT NULL,
  fechada_em   timestamptz,
  fechada_por  text,
  CONSTRAINT pedido_teste_saida_prazo CHECK (vale_ate > aberta_em AND vale_ate <= aberta_em + interval '24 hours')
);
COMMENT ON TABLE private.pedido_teste_saida IS 'Pedido de teste que pode sair para os outros sistemas, quem abriu e ate quando. Um por vez, uma vez na vida.';
ALTER TABLE private.pedido_teste_saida ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.pedido_teste_saida FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.tg_pedido_teste_saida_so_fecha()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.fechada_em IS NULL AND NEW.fechada_em IS NOT NULL
     AND to_jsonb(NEW) - 'fechada_em' - 'fechada_por' = to_jsonb(OLD) - 'fechada_em' - 'fechada_por' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '[REGISTRO_FIXO] A saida de um pedido de teste so pode ser fechada, nunca alterada ou apagada.' USING ERRCODE = 'check_violation';
END;
$$;
DROP TRIGGER IF EXISTS trg_pedido_teste_saida_so_fecha ON private.pedido_teste_saida;
CREATE TRIGGER trg_pedido_teste_saida_so_fecha BEFORE UPDATE OR DELETE ON private.pedido_teste_saida
  FOR EACH ROW EXECUTE FUNCTION private.tg_pedido_teste_saida_so_fecha();
DROP TRIGGER IF EXISTS trg_pedido_teste_saida_sem_truncate ON private.pedido_teste_saida;
CREATE TRIGGER trg_pedido_teste_saida_sem_truncate BEFORE TRUNCATE ON private.pedido_teste_saida
  FOR EACH STATEMENT EXECUTE FUNCTION private.tg_pedido_teste_saida_so_fecha();

-- A trava: pedido de teste fica retido, a nao ser o que esta aberto e dentro da hora.
CREATE OR REPLACE FUNCTION private.pedido_de_teste_retido(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.pedido_e_de_teste(p_order_id)
     AND NOT EXISTS (SELECT 1 FROM private.pedido_teste_saida s
                      WHERE s.order_id = p_order_id AND s.fechada_em IS NULL AND clock_timestamp() >= s.aberta_em AND clock_timestamp() < s.vale_ate)
$$;

CREATE OR REPLACE FUNCTION private.pedido_teste_abrir_saida(p_order_number text, p_horas integer, p_quem text, p_motivo text)
RETURNS timestamptz
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_order uuid;
  v_ate   timestamptz;
BEGIN
  -- Duas aberturas ao mesmo tempo, uma de cada vez.
  LOCK TABLE private.pedido_teste_saida IN SHARE ROW EXCLUSIVE MODE;
  IF p_horas IS NULL OR p_horas NOT BETWEEN 1 AND 24 THEN
    RAISE EXCEPTION '[PRAZO_INVALIDO] De 1 a 24 horas.' USING ERRCODE = '22023';
  END IF;
  SELECT o.id INTO v_order FROM public.orders o WHERE o.order_number = p_order_number;
  IF v_order IS NULL THEN
    RAISE EXCEPTION '[PEDIDO_NAO_ENCONTRADO] %', p_order_number USING ERRCODE = '22023';
  ELSIF NOT private.pedido_e_de_teste(v_order) THEN
    RAISE EXCEPTION '[NAO_E_TESTE] O pedido % nao esta marcado como teste.', p_order_number USING ERRCODE = '22023';
  ELSIF EXISTS (SELECT 1 FROM private.pedido_teste_saida s WHERE s.order_id = v_order) THEN
    RAISE EXCEPTION '[JA_FOI_ABERTO] O pedido % ja teve a sua saida. Use outro.', p_order_number USING ERRCODE = '22023';
  ELSIF EXISTS (SELECT 1 FROM private.pedido_teste_saida s WHERE s.fechada_em IS NULL AND s.vale_ate > clock_timestamp()) THEN
    RAISE EXCEPTION '[JA_HA_UM_ABERTO] Feche a saida que esta aberta antes de abrir outra.' USING ERRCODE = '22023';
  END IF;
  INSERT INTO private.pedido_teste_saida (order_id, order_number, aberta_por, motivo, aberta_em, vale_ate)
  VALUES (v_order, p_order_number, p_quem, p_motivo, clock_timestamp(), clock_timestamp() + make_interval(hours => p_horas))
  RETURNING vale_ate INTO v_ate;
  RAISE NOTICE 'saida do pedido de teste % aberta por % ate %', p_order_number, p_quem, v_ate;
  -- Pedido que ja estava confirmado: o aviso que ficou retido sai agora.
  PERFORM private.pedido_formalizado_publicar(v_order);
  RETURN v_ate;
END;
$$;
COMMENT ON FUNCTION private.pedido_teste_abrir_saida(text, integer, text, text) IS 'So o coordenador, por migration conferida. Abre a saida de um pedido de teste por ate 24 horas.';

CREATE OR REPLACE FUNCTION private.pedido_teste_fechar_saida(p_order_number text, p_quem text)
RETURNS boolean
LANGUAGE sql
SET search_path = ''
AS $$
  WITH f AS (UPDATE private.pedido_teste_saida SET fechada_em = clock_timestamp(), fechada_por = p_quem WHERE order_number = p_order_number AND fechada_em IS NULL RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM f)
$$;

-- As quatro de baixo sao iguais as que estao no ar, com a trava que conhece a saida aberta.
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
     and private.pedido_de_teste_retido((p_ids->>'champions_pedido_id')::uuid) then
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
  IF private.pedido_de_teste_retido(p_order_id) THEN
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

CREATE OR REPLACE FUNCTION private.quem_grava_conferir(p_order_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF private.pedido_de_teste_retido(p_order_id)
     OR NOT EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = p_order_id AND private.item_quem_grava(i) = 'nao_informado')
     OR EXISTS (SELECT 1 FROM public.notifications n WHERE n.type = 'quem_grava_a_conferir' AND n.metadata->>'order_id' = p_order_id::text) THEN
    RETURN;
  END IF;
  WITH compras AS (
    SELECT a.user_id FROM public.alteracao_pedido_aprovador a WHERE a.area = 'compras' AND a.ativo
  )
  INSERT INTO public.notifications (user_id, type, title, message, category, priority, action_url, action_label, metadata)
  SELECT u.user_id, 'quem_grava_a_conferir', 'Confira quem grava os itens do pedido ' || o.order_number,
         'O orcamento nao diz se o fornecedor entrega gravado. O pedido segue; defina antes de comprar.',
         'approval', 'high', '/acompanhamento-pedidos/' || o.id, 'Conferir', jsonb_build_object('order_id', o.id)
    FROM public.orders o, (SELECT c.user_id FROM compras c
          UNION SELECT r.user_id FROM public.user_roles r WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM compras)) u
   WHERE o.id = p_order_id;
EXCEPTION WHEN OTHERS THEN
  -- O aviso nunca impede o pedido.
  RAISE WARNING 'aviso de quem grava falhou no pedido %: % (%)', p_order_id, SQLERRM, SQLSTATE;
END;
$function$;

CREATE OR REPLACE FUNCTION private.tg_fila_vendedor_e_teste()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_dp text;
BEGIN
  IF private.pedido_de_teste_retido(NEW.order_id) THEN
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
$function$;

REVOKE ALL ON FUNCTION private.tg_pedido_teste_saida_so_fecha() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.pedido_teste_abrir_saida(text, integer, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.pedido_teste_fechar_saida(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.pedido_de_teste_retido(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.pedido_de_teste_retido(uuid) TO service_role;
REVOKE ALL ON FUNCTION private.champions_fato_publicar(text, text, jsonb, jsonb, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.pedido_formalizado_publicar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.quem_grava_conferir(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_fila_vendedor_e_teste() FROM PUBLIC, anon, authenticated;

COMMIT;
