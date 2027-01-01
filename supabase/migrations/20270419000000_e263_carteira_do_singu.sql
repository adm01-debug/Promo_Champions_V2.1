-- E263 - a empresa, o contato e o vendedor responsavel que o Singu define.
--
-- O Singu e o dono do cadastro (DD-39/DD-41: so ele decide o vendedor do
-- cliente). Aqui o Champions passa a:
--   1. guardar o vinculo com a empresa do Singu tambem em clients (orders e
--      quotes ja tem singu_empresa_id/singu_contato_id);
--   2. receber responsavel.alterado e trocar a carteira do cliente pelo
--      vendedor que o Singu apontou, sem ninguem redigitar;
--   3. criar o pedido (conversao do orcamento) no vendedor da CARTA. A
--      carteira vale para qualquer site de origem, inclusive o Sicoob.
--
-- Como o vendedor do Singu vira vendedor daqui: companies.user_id do Singu e
-- profiles.id, NAO salespeople.id. O par e o cadastro de acesso
-- (salespeople.auth_user_id = responsavel_id). Sem par nao ha chute por nome:
-- a carteira fica como esta e o administrador recebe a pendencia.
--
-- Ordem: dados.alterado_em e a regua. Um aviso mais antigo que o ja aplicado
-- (ou que o responsavel definido a mao depois dele) nao sobrescreve nada; o
-- mesmo aviso duas vezes nao muda nada; duas trocas ao mesmo tempo sao
-- serializadas pelo lock da empresa.
--
-- types-drift: pre-migration
BEGIN;
SET LOCAL lock_timeout = '10s';

-- clients.singu_empresa_id e orders.singu_empresa_id/singu_contato_id ja existem
-- (20270221000000 e 20270228000000). Falta o singleton em clients (uma empresa =
-- um cliente; em producao 1 empresa: 1 cliente) e o contato no cliente (varios
-- contatos usam o mesmo cliente).
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS singu_contato_id text;
CREATE INDEX IF NOT EXISTS idx_clients_singu_contato_id ON public.clients USING btree (singu_contato_id) WHERE (singu_contato_id IS NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS ux_client_singu_empresa_id ON public.clients USING btree (singu_empresa_id) WHERE (singu_empresa_id IS NOT NULL AND deleted_at IS NULL);

CREATE TABLE IF NOT EXISTS private.singu_responsavel_aplicado (
  singu_empresa_id        text NOT NULL PRIMARY KEY,
  singu_responsavel_id    text,
  vendedor_id             uuid REFERENCES public.salespeople (id) ON DELETE SET NULL,
  alterado_em             timestamptz NOT NULL,
  evento_id               uuid NOT NULL,
  aplicado_em             timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON private.singu_responsavel_aplicado FROM PUBLIC, anon, authenticated;
ALTER TABLE private.singu_responsavel_aplicado ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE private.singu_responsavel_aplicado IS 'Ultimo aviso de responsavel do Singu aplicado em cada empresa. Serve para ordem (alterado_em) e para nao repetir efeito.';

CREATE TABLE IF NOT EXISTS private.singu_responsavel_pendente (
  singu_empresa_id     text NOT NULL,
  singu_responsavel_id text NOT NULL,
  motivo               text NOT NULL,
  evento_id            uuid NOT NULL,
  alterado_em          timestamptz NOT NULL,
  avisado_em           timestamptz,
  recebido_em          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT singu_responsavel_pendente_motivo_check CHECK (motivo IN ('vendedor_desconhecido', 'vendedor_inativo', 'cliente_sem_vinculo', 'cliente_ambiguo', 'evento_invalido')),
  PRIMARY KEY (evento_id, singu_empresa_id, motivo)
);
REVOKE ALL ON private.singu_responsavel_pendente FROM PUBLIC, anon, authenticated;
ALTER TABLE private.singu_responsavel_pendente ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE private.singu_responsavel_pendente IS 'Avisos de responsavel do Singu que o Champions nao conseguiu aplicar (vendedor sem par, cliente sem vinculo ou ambiguo). A carteira fica como estava e o administrador e avisado.';
CREATE OR REPLACE FUNCTION private.singu_vendedor_por_responsavel(p_responsavel text)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF p_responsavel IS NULL OR p_responsavel !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN NULL;
  END IF;
  SELECT s.id INTO v_id
    FROM public.salespeople s
   WHERE s.auth_user_id = p_responsavel::uuid
     AND s.eh_teste IS FALSE
   ORDER BY s.is_active DESC, s.created_at ASC
   LIMIT 1;
  RETURN v_id;
END;
$function$;
REVOKE ALL ON FUNCTION private.singu_vendedor_por_responsavel(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.singu_responsavel_avisar(p_empresa text, p_motivo text, p_responsavel text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_corpo text;
BEGIN
  v_corpo := CASE p_motivo
    WHEN 'vendedor_desconhecido' THEN 'O responsavel do Singu ainda nao tem cadastro de vendedor aqui. A carteira ficou como estava.'
    WHEN 'vendedor_inativo' THEN 'O responsavel do Singu esta inativo aqui. A carteira ficou como estava.'
    WHEN 'cliente_sem_vinculo' THEN 'Nenhum cliente daqui esta ligado a esta empresa do Singu. A carteira ficou como estava.'
    WHEN 'cliente_ambiguo' THEN 'Ha mais de um cliente daqui ligado a esta empresa do Singu. Nenhum foi trocado.'
    ELSE 'O aviso de responsavel do Singu nao pode ser aplicado. A carteira ficou como estava.'
  END;
  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT r.user_id, 'singu_responsavel_pendente', 'sales', 'high',
         'O Singu trocou o responsavel por uma empresa e o Champions nao conseguiu aplicar',
         v_corpo, '/crm/clientes?pendencia=singu',
         jsonb_build_object('singu_empresa_id', p_empresa, 'singu_responsavel_id', p_responsavel, 'motivo', p_motivo)
    FROM public.user_roles r
   WHERE r.role::text = 'admin'
     AND NOT EXISTS (
       SELECT 1 FROM public.notifications n
        WHERE n.user_id = r.user_id AND n.type = 'singu_responsavel_pendente'
          AND n.metadata->>'singu_empresa_id' = p_empresa
          AND n.metadata->>'singu_responsavel_id' = p_responsavel
          AND n.metadata->>'motivo' = p_motivo);
  UPDATE private.singu_responsavel_pendente u
     SET avisado_em = now()
   WHERE u.singu_empresa_id = p_empresa AND u.singu_responsavel_id = p_responsavel
     AND u.motivo = p_motivo AND u.avisado_em IS NULL;
END;
$function$;
REVOKE ALL ON FUNCTION private.singu_responsavel_avisar(text, text, text) FROM PUBLIC, anon, authenticated;

-- Aplica a carteira do cliente ao responsavel que o Singu apontou, na mesma
-- transacao do evento. Devolve o que fez. Pendencia e aviso FICAM dentro da
-- mesma transacao: o que foi diz "nao aplicado" nao pode ficar pela metade.
CREATE OR REPLACE FUNCTION private.singu_carteira_aplicar(p_empresa text, p_responsavel text, p_vendedor uuid, p_quando timestamptz, p_evento uuid, p_telefone text DEFAULT NULL, p_email text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_cliente uuid;
  v_n       integer;
  v_de      uuid;
  v_antes   text;
  v_jantes  timestamptz;
  v_de_quando timestamptz;
  v_fone    text;
  v_email   text;
BEGIN
  SELECT count(*) INTO v_n FROM public.clients c
   WHERE c.singu_empresa_id = p_empresa AND c.deleted_at IS NULL;
  IF v_n >= 1 THEN
    SELECT c.id INTO v_cliente FROM public.clients c
     WHERE c.singu_empresa_id = p_empresa AND c.deleted_at IS NULL
     ORDER BY c.id LIMIT 1;
  END IF;

  -- Cliente ainda sem vinculo com o Singu: casa por telefone ou e-mail, SOMENTE
  -- se houver um unico candidato. Zero ou varios: nao vincula, fica pendencia.
  IF v_n = 0 THEN
    v_fone := nullif(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g'), '');
    v_email := lower(nullif(btrim(coalesce(p_email, '')), ''));
    IF v_fone IS NOT NULL OR v_email IS NOT NULL THEN
      SELECT count(*) INTO v_n
        FROM public.clients c
       WHERE c.singu_empresa_id IS NULL AND c.deleted_at IS NULL
         AND ((v_fone IS NOT NULL AND regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') = v_fone)
           OR (v_email IS NOT NULL AND lower(btrim(coalesce(c.email, ''))) = v_email));
      IF v_n = 1 THEN
        SELECT c.id INTO v_cliente FROM public.clients c
         WHERE c.singu_empresa_id IS NULL AND c.deleted_at IS NULL
           AND ((v_fone IS NOT NULL AND regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g') = v_fone)
             OR (v_email IS NOT NULL AND lower(btrim(coalesce(c.email, ''))) = v_email))
         LIMIT 1;
      END IF;
      IF v_n > 1 THEN
        INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
        VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_ambiguo', p_evento, p_quando)
        ON CONFLICT DO NOTHING;
        PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_ambiguo', COALESCE(p_responsavel, ''));
        RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_ambiguo', 'clientes', v_n);
      END IF;
      IF v_n = 1 THEN
        UPDATE public.clients c SET singu_empresa_id = p_empresa
         WHERE c.id = v_cliente AND c.singu_empresa_id IS NULL;
        IF NOT FOUND THEN
          v_n := 0; v_cliente := NULL;
        END IF;
      END IF;
    END IF;
  END IF;

  IF v_n > 1 THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_ambiguo', p_evento, p_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_ambiguo', COALESCE(p_responsavel, ''));
    RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_ambiguo', 'clientes', v_n);
  END IF;

  IF v_cliente IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (p_empresa, COALESCE(p_responsavel, ''), 'cliente_sem_vinculo', p_evento, p_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(p_empresa, 'cliente_sem_vinculo', COALESCE(p_responsavel, ''));
    RETURN jsonb_build_object('carteira', 'nao_aplicada', 'motivo', 'cliente_sem_vinculo');
  END IF;

  SELECT p.salesperson_id, p.assigned_at INTO v_de, v_de_quando
    FROM public.client_portfolio p
   WHERE p.client_id = v_cliente AND p.is_active IS TRUE
   ORDER BY p.assigned_at DESC, p.id DESC
   LIMIT 1;
  SELECT d.singu_responsavel_id, d.alterado_em INTO v_antes, v_jantes
    FROM private.singu_responsavel_aplicado d
   WHERE d.singu_empresa_id = p_empresa;
  IF v_jantes IS NOT NULL AND v_jantes > p_quando THEN
    RETURN jsonb_build_object('carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_aplicada');
  END IF;
  -- Carteira posta a mao, a partir do evento, nao e desfeita por aviso do Singu
  -- mais antigo que ela. Carteira que o proprio Singu pos segue a fila de eventos.
  IF v_de IS DISTINCT FROM p_vendedor
     AND v_de IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.client_portfolio p2
                      WHERE p2.client_id = v_cliente AND p2.is_active IS TRUE
                        AND p2.source = 'singu' AND p2.salesperson_id = v_de)
     AND v_de_quando > p_quando THEN
    RETURN jsonb_build_object('carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_carteira_atual');
  END IF;
  IF v_de = p_vendedor THEN
    INSERT INTO private.singu_responsavel_aplicado AS d (singu_empresa_id, singu_responsavel_id, vendedor_id, alterado_em, evento_id, aplicado_em)
    VALUES (p_empresa, p_responsavel, p_vendedor, p_quando, p_evento, now())
    ON CONFLICT (singu_empresa_id) DO UPDATE
      SET singu_responsavel_id = EXCLUDED.singu_responsavel_id,
          vendedor_id = EXCLUDED.vendedor_id,
          alterado_em = EXCLUDED.alterado_em,
          evento_id = EXCLUDED.evento_id
    WHERE d.alterado_em < EXCLUDED.alterado_em;
    RETURN jsonb_build_object('carteira', 'ja_era', 'client_id', v_cliente, 'vendedor', p_vendedor);
  END IF;

  -- A carteira e uma so por cliente: fecha o que ate entao era o responsavel
  -- (o desenho antigo permitia linhas ativas duplicadas) e abre a do vendedor
  -- do Singu. O fechado e preservado como historico.
  UPDATE public.client_portfolio p
     SET is_active = false, updated_at = now()
   WHERE p.client_id = v_cliente AND p.is_active IS TRUE AND p.salesperson_id IS DISTINCT FROM p_vendedor;

  INSERT INTO public.client_portfolio AS p (client_id, salesperson_id, status, assigned_at, source, is_active, updated_at)
  VALUES (v_cliente, p_vendedor, 'active', p_quando, 'singu', true, now())
  ON CONFLICT (client_id, salesperson_id) DO UPDATE
    SET is_active = true,
        status = CASE WHEN p.status IN ('inactive', 'churned') THEN 'active' ELSE p.status END,
        assigned_at = p_quando,
        source = COALESCE(p.source, 'singu'),
        deleted_at = NULL,
        deleted_by = NULL,
        delete_reason = NULL,
        updated_at = now();

  INSERT INTO public.lead_routing_log (client_id, from_salesperson_id, to_salesperson_id, routing_reason, notes, created_at)
  VALUES (v_cliente, v_de, p_vendedor, 'singu_responsavel_alterado',
          left('Troca de responsavel definida pelo Singu (empresa ' || p_empresa || ')', 500), p_quando);

  INSERT INTO private.singu_responsavel_aplicado AS d (singu_empresa_id, singu_responsavel_id, vendedor_id, alterado_em, evento_id, aplicado_em)
  VALUES (p_empresa, p_responsavel, p_vendedor, p_quando, p_evento, now())
  ON CONFLICT (singu_empresa_id) DO UPDATE
    SET singu_responsavel_id = EXCLUDED.singu_responsavel_id,
        vendedor_id = EXCLUDED.vendedor_id,
        alterado_em = EXCLUDED.alterado_em,
        evento_id = EXCLUDED.evento_id,
        aplicado_em = now()
  WHERE d.alterado_em < EXCLUDED.alterado_em;

  RETURN jsonb_build_object('carteira', 'aplicada', 'client_id', v_cliente, 'de', v_de, 'para', p_vendedor,
                            'responsavel_anterior', v_antes);
END;
$function$;
REVOKE ALL ON FUNCTION private.singu_carteira_aplicar(text, text, uuid, timestamptz, uuid, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.singu_contato_alterado(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e          public.evento_inbox%ROWTYPE;
  v_empresa  text;
  v_contato  text;
  v_cliente  uuid;
  v_n        integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'evento_ausente' USING ERRCODE = '22023';
  END IF;
  v_empresa := nullif(btrim(coalesce(e.ids->>'singu_empresa_id', e.dados->>'singu_empresa_id', '')), '');
  v_contato := nullif(btrim(coalesce(e.ids->>'singu_contato_id', e.dados->>'singu_contato_id', '')), '');
  IF v_empresa IS NULL THEN
    RAISE EXCEPTION 'singu_empresa_ausente: o aviso de contato nao trouxe a empresa' USING ERRCODE = '22023';
  END IF;
  IF v_contato IS NULL THEN
    RETURN jsonb_build_object('contato', 'ignorado', 'motivo', 'contato_ausente');
  END IF;

  -- A empresa tem um cliente so (ux_client_singu_empresa_id). Anotar o contato
  -- nao cria cliente novo: contato e da empresa, e varios contatos usam o mesmo cliente.
  SELECT c.id INTO v_cliente FROM public.clients c
   WHERE c.singu_empresa_id = v_empresa AND c.deleted_at IS NULL
   ORDER BY c.id LIMIT 1;
  IF v_cliente IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, COALESCE(e.dados->>'responsavel_id', ''), 'cliente_sem_vinculo', p_evento_id, coalesce(e.ocorrido_em, now()))
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'cliente_sem_vinculo', COALESCE(e.dados->>'responsavel_id', ''));
    RETURN jsonb_build_object('contato', 'nao_aplicado', 'motivo', 'cliente_sem_vinculo');
  END IF;

  UPDATE public.clients c
     SET singu_contato_id = COALESCE(c.singu_contato_id, v_contato), updated_at = now()
   WHERE c.id = v_cliente AND c.singu_contato_id IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN jsonb_build_object('contato', CASE WHEN v_n = 1 THEN 'anotado' ELSE 'ja_existia' END, 'client_id', v_cliente);
END;
$function$;
REVOKE ALL ON FUNCTION private.singu_contato_alterado(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.singu_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e          public.evento_inbox%ROWTYPE;
  v_empresa  text;
  v_resp     text;
  v_quando   timestamptz;
  v_vendedor uuid;
  v_ativo    boolean;
  v_ja       timestamptz;
  v_sing_j   jsonb;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'evento_ausente' USING ERRCODE = '22023';
  END IF;

  v_empresa := nullif(btrim(coalesce(e.ids->>'singu_empresa_id', e.dados->>'singu_empresa_id', '')), '');
  IF v_empresa IS NULL THEN
    RAISE EXCEPTION 'singu_empresa_ausente: o aviso % nao trouxe ids.singu_empresa_id', e.tipo USING ERRCODE = '22023';
  END IF;
  v_resp := nullif(btrim(coalesce(e.dados->>'responsavel_id', e.ids->>'responsavel_id', '')), '');
  -- A regua de ordem e alterado_em. Sem ela nao ha como saber se este aviso e
  -- mais novo ou mais velho que o que ja esta aplicado: recusa em vez de chutar.
  BEGIN
    v_quando := coalesce(nullif(btrim(coalesce(e.dados->>'alterado_em', '')), '')::timestamptz, e.ocorrido_em);
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'singu_alterado_em_invalido' USING ERRCODE = '22023';
  END;
  IF v_quando IS NULL THEN
    RAISE EXCEPTION 'singu_alterado_em_ausente: o aviso % precisa de alterado_em', e.tipo USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('carteira_singu:' || v_empresa, 0));

  IF e.tipo = 'contato.alterado' THEN
    RETURN private.singu_contato_alterado(p_evento_id);
  END IF;

  -- Sem responsavel no aviso: a empresa ficou sem responsavel no Singu. A regra
  -- desta lacuna nao esta definida; a carteira fica como esta e o admin e avisado.
  IF v_resp IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, '', 'evento_invalido', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'evento_invalido', '');
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'sem_responsavel');
  END IF;

  IF v_resp !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'singu_responsavel_invalido: responsavel_id nao e identificador' USING ERRCODE = '22023';
  END IF;

  SELECT d.alterado_em INTO v_ja FROM private.singu_responsavel_aplicado d WHERE d.singu_empresa_id = v_empresa;
  IF v_ja IS NOT NULL AND v_ja > v_quando THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'ignorada', 'motivo', 'mais_antiga_que_a_aplicada');
  END IF;
  IF v_ja IS NOT NULL AND v_ja = v_quando THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'ja_aplicado', 'evento_id', p_evento_id);
  END IF;

  v_vendedor := private.singu_vendedor_por_responsavel(v_resp);
  IF v_vendedor IS NULL THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, v_resp, 'vendedor_desconhecido', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'vendedor_desconhecido', v_resp);
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'vendedor_desconhecido');
  END IF;
  SELECT s.is_active INTO v_ativo FROM public.salespeople s WHERE s.id = v_vendedor;
  IF v_ativo IS NOT TRUE THEN
    INSERT INTO private.singu_responsavel_pendente (singu_empresa_id, singu_responsavel_id, motivo, evento_id, alterado_em)
    VALUES (v_empresa, v_resp, 'vendedor_inativo', p_evento_id, v_quando)
    ON CONFLICT DO NOTHING;
    PERFORM private.singu_responsavel_avisar(v_empresa, 'vendedor_inativo', v_resp);
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'carteira', 'preservada', 'motivo', 'vendedor_inativo');
  END IF;

  v_sing_j := private.singu_carteira_aplicar(v_empresa, v_resp, v_vendedor, v_quando, p_evento_id,
    coalesce(e.dados->>'telefone', e.ids->>'telefone'), coalesce(e.dados->>'email', e.ids->>'email'));
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'evento_id', p_evento_id) || v_sing_j;
END;
$function$;
REVOKE ALL ON FUNCTION private.singu_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;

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

  if e.tipo in ('colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado', 'comissao.percentual.definido') then
    return private.dp_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('responsavel.alterado', 'contato.alterado') then
    return private.singu_tratar_evento(p_evento_id);
  end if;

  if e.tipo in ('acesso.revogar', 'acesso.provisionar') then
    return private.acesso_tratar_evento(p_evento_id);
  end if;

  if e.tipo = 'cliente.respondeu' then
    return private.cliente_respondeu_tratar(p_evento_id);
  end if;

  if e.tipo in ('sinal.pago', 'sinal.confirmado') then
    return private.sinal_tratar_evento(p_evento_id);
  end if;

  if private.pedido_retorno_origem(e.tipo) is not null then
    return private.pedido_tratar_retorno(p_evento_id);
  end if;

  -- Ninguem trata este tipo aqui: fica em evento_inbox_sem_tratador e volta por
  -- eventos_reprocessar_sem_tratador quando houver quem trate.
  return jsonb_build_object('sem_tratador', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_convert_quote_to_sale(_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_quote        public.quotes%ROWTYPE;
  v_sale_id      uuid;
  v_order_id     uuid;
  v_caller       uuid := auth.uid();
  v_is_admin     boolean;
  v_caller_sp    uuid;
  v_item_count   int;
  v_items_total  numeric(15,2);
  v_product_desc text;
  v_order_number text;
  v_attempts     int := 0;
  v_reused_order boolean := false;
  v_territory_id uuid;
  v_sale_status  text;
  v_vend_carteira uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] Sessão inválida ou expirada' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] Or?amento n?o encontrado' USING ERRCODE = 'P0002';
  END IF;


  -- E263: o vendedor do pedido e o da CARTA (carteira ativa do cliente), venha o
  -- pedido de qualquer site, inclusive Sicoob. So o created_by do orcamento nao e
  -- dono do pedido: quem manda e o responsavel definido no Singu.
  SELECT cp.salesperson_id INTO v_vend_carteira
    FROM public.client_portfolio cp
   WHERE cp.client_id = v_quote.client_id
     AND cp.is_active IS TRUE
     AND cp.deleted_at IS NULL
   ORDER BY cp.assigned_at DESC, cp.id DESC
   LIMIT 1;

  -- Ja convertido. Ter venda ligada nao basta: o orcamento que vem do Gifts ja nasce com a
  -- venda do funil, e o pedido dele so e confirmado aqui.
  IF v_quote.status = 'converted' AND v_quote.sale_id IS NOT NULL THEN
    SELECT id, order_number
      INTO v_order_id, v_order_number
      FROM public.orders WHERE quote_id = _quote_id
      ORDER BY created_at ASC LIMIT 1;
    RETURN jsonb_build_object(
      'sale_id', v_quote.sale_id,
      'order_id', v_order_id,
      'order_number', v_order_number,
      'idempotent', true
    );
  END IF;

  SELECT public.has_role(v_caller, 'admin'::public.app_role) INTO v_is_admin;
  IF NOT v_is_admin THEN
    SELECT id INTO v_caller_sp FROM public.salespeople
     WHERE auth_user_id = v_caller AND is_active = true LIMIT 1;
    IF v_caller_sp IS NULL OR v_caller_sp IS DISTINCT FROM v_quote.created_by THEN
      RAISE EXCEPTION '[FORBIDDEN] Você não tem permissão para converter este orçamento' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF v_quote.status NOT IN ('accepted','approved','won') THEN
    RAISE EXCEPTION '[INVALID_STATUS] Orçamento precisa estar aprovado/aceito. Status atual: %', v_quote.status USING ERRCODE = '22023';
  END IF;

  IF v_quote.total_value IS NULL OR v_quote.total_value < 0 THEN
    RAISE EXCEPTION '[INVALID_TOTAL] Valor total do orçamento inválido' USING ERRCODE = '22023';
  END IF;

  SELECT COUNT(*), COALESCE(SUM(total_price), 0)::numeric(15,2)
    INTO v_item_count, v_items_total FROM public.quote_items WHERE quote_id = _quote_id;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION '[EMPTY_ITEMS] Orçamento sem itens não pode virar venda' USING ERRCODE = '22023';
  END IF;

  IF ABS(v_items_total - v_quote.total_value) > 0.02 THEN
    RAISE EXCEPTION '[TOTAL_MISMATCH] Total do orçamento (%) não bate com a soma dos itens (%)',
      v_quote.total_value, v_items_total USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(string_agg(product_name || ' x' || quantity, ', ' ORDER BY created_at), v_quote.title)
    INTO v_product_desc FROM public.quote_items WHERE quote_id = _quote_id;

  -- Territorio da venda: o vinculo e o territory_id, nunca o nome do produto
  -- (20261208541000_territorio_fonte_unica.sql:29-31). Resolve pelo item de
  -- maior valor do orcamento; o `ORDER BY ... DESC` do casamento exato poe o
  -- nome do produto na frente da categoria dentro do mesmo item.
  SELECT t.id INTO v_territory_id
    FROM public.quote_items qi
    LEFT JOIN public.products p ON p.id = qi.product_id
    JOIN public.territories t
      ON lower(t.name) = lower(qi.product_name)
      OR lower(t.name) = lower(p.category)
   WHERE qi.quote_id = _quote_id
   ORDER BY qi.total_price DESC,
            (lower(t.name) = lower(qi.product_name)) DESC,
            t.name ASC
   LIMIT 1;

  -- Venda que ja existe e aproveitada: contar outra dobraria comissao e ranking. Venda perdida
  -- (sem volta para ganha) fica como esta, e a conversao abre uma nova.
  IF v_quote.sale_id IS NOT NULL THEN
    SELECT s.status INTO v_sale_status FROM public.sales s
     WHERE s.id = v_quote.sale_id AND s.deleted_at IS NULL FOR UPDATE;
    IF v_sale_status IN ('won', 'closed', 'completed') THEN
      v_sale_id := v_quote.sale_id;
    ELSIF v_sale_status IS NOT NULL
          AND public.is_valid_status_transition('sales', v_sale_status, 'won') THEN
      UPDATE public.sales
         SET status = 'won', amount = v_quote.total_value,
             territory_id = COALESCE(territory_id, v_territory_id), updated_at = now()
       WHERE id = v_quote.sale_id;
      v_sale_id := v_quote.sale_id;
    END IF;
  END IF;
  IF v_sale_id IS NULL THEN
    INSERT INTO public.sales (client_name, product_name, amount, salesperson_id, status, source, client_id, territory_id, category)
    VALUES (v_quote.client_name, LEFT(COALESCE(v_product_desc, v_quote.title), 500),
            v_quote.total_value, v_quote.created_by, 'won', 'quote_conversion', v_quote.client_id,
            v_territory_id, 'brindes')
    RETURNING id INTO v_sale_id;
  END IF;

  SELECT id, order_number INTO v_order_id, v_order_number
  FROM public.orders WHERE quote_id = _quote_id
  ORDER BY created_at ASC LIMIT 1
  FOR UPDATE;

  IF v_order_id IS NOT NULL THEN
    v_reused_order := true;
    UPDATE public.orders
       SET status   = 'confirmed',
           total    = v_quote.total_value,
           subtotal = COALESCE(v_quote.subtotal, v_quote.total_value),
           user_id  = COALESCE(user_id, v_caller),
           salesperson_id = COALESCE(v_vend_carteira, salesperson_id, v_quote.created_by),
           metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
             'sale_id', v_sale_id,
             'converted_by', v_caller,
             'converted_at', now(),
             'source', 'quote_conversion'
           ),
           updated_at = now()
     WHERE id = v_order_id;
  ELSE
    LOOP
      v_attempts := v_attempts + 1;
      v_order_number := 'ORC-' || to_char(now(), 'YYYYMMDD') || '-'
                        || lpad(nextval('public.orders_conversion_seq')::text, 8, '0');
      BEGIN
        INSERT INTO public.orders (order_number, status, subtotal, shipping, total,
          quote_id, client_id, salesperson_id, user_id, notes, metadata)
        VALUES (v_order_number, 'confirmed',
          COALESCE(v_quote.subtotal, v_quote.total_value), 0, v_quote.total_value,
          _quote_id, v_quote.client_id, COALESCE(v_vend_carteira, v_quote.created_by), v_caller, v_quote.notes,
          jsonb_build_object('source','quote_conversion','sale_id',v_sale_id,
            'quote_number',v_quote.quote_number,'converted_by',v_caller,'converted_at',now()))
        RETURNING id INTO v_order_id;
        EXIT;
      EXCEPTION WHEN unique_violation THEN
        IF v_attempts >= 5 THEN RAISE; END IF; CONTINUE;
      END;
    END LOOP;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.order_items WHERE order_id = v_order_id) THEN
    INSERT INTO public.order_items (order_id, product_name, quantity, unit_price, gifts_item_id, color_name, sku)
    SELECT v_order_id, product_name, quantity, unit_price, gifts_item_id, color_name, sku
      FROM public.quote_items WHERE quote_id = _quote_id;
  END IF;

  UPDATE public.quotes
     SET sale_id = v_sale_id, status = 'converted',
         approved_at = COALESCE(approved_at, now()), updated_at = now()
   WHERE id = _quote_id;

  -- Auditoria: usar colunas reais (entity_type/entity_id/actor_id)
  BEGIN
    INSERT INTO public.audit_logs (action, entity_type, entity_id, actor_id, metadata)
    VALUES ('convert_quote_to_sale','quote',_quote_id::text,v_caller,
      jsonb_build_object('quote_id',_quote_id,'sale_id',v_sale_id,'order_id',v_order_id,
        'order_number',v_order_number,'total_value',v_quote.total_value,
        'item_count',v_item_count,'reused_order',v_reused_order));
  EXCEPTION WHEN OTHERS THEN
    -- F3066: nao engolir. A venda segue (efeito de negocio), mas a falha da
    -- trilha de auditoria fica registrada e rastreavel.
    BEGIN
      INSERT INTO public.edge_call_failures (function_name, target_function, context, error_message)
      VALUES ('fn_convert_quote_to_sale', 'audit_logs',
        jsonb_build_object('quote_id', _quote_id, 'sale_id', v_sale_id,
          'order_id', v_order_id, 'order_number', v_order_number,
          'actor_id', v_caller),
        'audit_log_insert_failed: ' || SQLERRM);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'fn_convert_quote_to_sale: audit_logs e edge_call_failures falharam (%).', SQLERRM;
    END;
  END;

  RETURN jsonb_build_object('sale_id', v_sale_id, 'order_id', v_order_id,
    'order_number', v_order_number, 'items_count', v_item_count,
    'reused_order', v_reused_order, 'idempotent', false);
END;
$function$;

COMMIT;
