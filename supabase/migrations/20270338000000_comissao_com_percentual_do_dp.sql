-- Comissao com o percentual que o Departamento Pessoal (DP) mandar, por pessoa e com
-- vigencia (contrato: docs/contratos/comissao-do-dp.md). O Champions so le; quem decide
-- e o DP. Sem vinculo com o DP, ou sem valor recebido para a data da venda, vale o padrao
-- de app_config['comissao.percentual_padrao'] (20270337000000).
--
-- 1. private.vendedor_dp liga o vendedor ao colaborador do DP, pelo e-mail corporativo que
--    vem em colaborador.criado/atualizado. Fica fora do cadastro do vendedor de
--    proposito: ninguem logado grava aqui. A mesma pessoa pode ter dois cadastros de
--    vendedor; e quem ganha cadastro novo no DP passa a valer pelo novo. Aviso antigo que
--    chega atrasado nao desfaz o mais novo.
-- 2. private.comissao_percentual_dp guarda cada percentual recebido. So cresce: valor
--    novo e linha nova. De cada regra do DP vale so o ultimo aviso que ja comecou na data
--    da venda: o que encerra (com vigencia_fim) substitui o que abriu, e o antigo nao
--    volta. Entre as regras em vigor, vale a ultima palavra do DP.
-- 3. private.fn_commission_rule_for, fonte unica dos gatilhos e das telas, passa a ler
--    dali. Comissao aprovada ou paga nao muda (gatilho da 20270337000000).
--
-- Rollback: recriar private.fn_commission_rule_for da 20270337000000. As tabelas podem
-- ficar.

BEGIN;

CREATE TABLE IF NOT EXISTS private.vendedor_dp (
  salesperson_id uuid PRIMARY KEY REFERENCES public.salespeople(id) ON DELETE CASCADE,
  dp_colaborador_id text NOT NULL,
  evento_id uuid NOT NULL,
  ocorrido_em timestamptz NOT NULL,
  vinculado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vendedor_dp_colaborador_idx ON private.vendedor_dp (dp_colaborador_id);
COMMENT ON TABLE private.vendedor_dp IS
  'Vendedor do Champions = colaborador do DP. So os eventos do DP gravam.';

CREATE TABLE IF NOT EXISTS private.comissao_percentual_dp (
  evento_id uuid PRIMARY KEY,
  dp_colaborador_id text NOT NULL,
  -- regra do DP (dados.regra_id); sem ela, a origem: pessoa, cargo, padrao...
  regra text NOT NULL,
  percentual numeric(5,2) NOT NULL,
  vigencia_inicio date NOT NULL,
  vigencia_fim date,
  origem text,
  ocorrido_em timestamptz NOT NULL,
  recebido_em timestamptz NOT NULL DEFAULT now(),
  -- vigencia_fim antes do inicio = regra cancelada: nunca valeu.
  CONSTRAINT comissao_percentual_dp_faixa_check CHECK (percentual >= 0 AND percentual <= 100)
);
COMMENT ON TABLE private.comissao_percentual_dp IS
  'Percentual de comissao resolvido pelo DP, um por evento recebido. So cresce.';
CREATE INDEX IF NOT EXISTS comissao_percentual_dp_colaborador_idx
  ON private.comissao_percentual_dp (dp_colaborador_id, regra, ocorrido_em DESC);

ALTER TABLE private.vendedor_dp ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.comissao_percentual_dp ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.vendedor_dp, private.comissao_percentual_dp FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.dp_tratar_evento(p_evento_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  e      public.evento_inbox%ROWTYPE;
  v_dp   text;
  v_regra text;
  v_ant  private.comissao_percentual_dp%ROWTYPE;
  v_mail text;
  v_ids  uuid[];
  v_n    integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  -- A assinatura ja prova quem mandou; percentual e vinculo so valem vindos do DP.
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  IF v_dp IS NULL THEN
    RAISE EXCEPTION 'evento_sem_colaborador: ids.dp_colaborador_id ausente';
  END IF;

  IF e.tipo = 'comissao.percentual.definido' THEN
    v_regra := COALESCE(NULLIF(btrim(e.dados->>'regra_id'), ''), NULLIF(btrim(e.dados->>'origem'), ''), 'sem_regra');
    -- Encerramento pode vir so com a data do fim: o resto e o que ja valia nessa regra.
    IF e.dados->>'vigencia_fim' IS NOT NULL THEN
      SELECT * INTO v_ant FROM private.comissao_percentual_dp c
       WHERE c.dp_colaborador_id = v_dp AND c.regra = v_regra
         AND c.ocorrido_em <= COALESCE(e.ocorrido_em, now())
       ORDER BY c.ocorrido_em DESC, c.recebido_em DESC LIMIT 1;
    END IF;
    INSERT INTO private.comissao_percentual_dp
      (evento_id, dp_colaborador_id, regra, percentual, vigencia_inicio, vigencia_fim, origem, ocorrido_em)
    VALUES (e.evento_id, v_dp, v_regra,
            COALESCE((e.dados->>'percentual')::numeric, v_ant.percentual),
            COALESCE((e.dados->>'vigencia_inicio')::date, v_ant.vigencia_inicio), (e.dados->>'vigencia_fim')::date,
            e.dados->>'origem', COALESCE(e.ocorrido_em, now()))
    ON CONFLICT (evento_id) DO NOTHING;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
      'percentual', CASE WHEN v_n = 1 THEN 'gravado' ELSE 'ja_existia' END,
      'vendedor_ligado', EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.dp_colaborador_id = v_dp));
  END IF;

  -- colaborador.criado / colaborador.atualizado: liga pelo e-mail corporativo.
  v_mail := lower(NULLIF(btrim(COALESCE(e.dados->>'email_corporativo', '')), ''));
  SELECT array_agg(DISTINCT s.id) INTO v_ids
    FROM public.salespeople s
    LEFT JOIN auth.users u ON u.id = s.auth_user_id
   WHERE v_mail IS NOT NULL AND (lower(s.email) = v_mail OR lower(u.email) = v_mail);
  IF v_ids IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'nao_e_vendedor');
  END IF;
  IF cardinality(v_ids) > 1 THEN
    RAISE EXCEPTION 'vendedor_ambiguo: % cadastros com o mesmo e-mail', cardinality(v_ids);
  END IF;
  INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
  VALUES (v_ids[1], v_dp, e.evento_id, COALESCE(e.ocorrido_em, now()))
  ON CONFLICT (salesperson_id) DO UPDATE
    SET dp_colaborador_id = EXCLUDED.dp_colaborador_id, evento_id = EXCLUDED.evento_id,
        ocorrido_em = EXCLUDED.ocorrido_em, vinculado_em = now()
    WHERE EXCLUDED.ocorrido_em > private.vendedor_dp.ocorrido_em;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'vendedor_id', v_ids[1]);
END;
$$;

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

  raise exception 'tipo_nao_tratado: %', e.tipo;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL::text,
  p_amount numeric DEFAULT 0,
  p_month date DEFAULT NULL::date
)
RETURNS TABLE(rule_id uuid, percentage numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  -- p_month e a data da venda (nula na tela: hoje). DEFINER: as tabelas do DP nao tem
  -- acesso para usuario logado, e a mesma conta roda na tela do vendedor.
  SELECT NULL::uuid, COALESCE(
    (SELECT u.percentual
       FROM (SELECT DISTINCT ON (c.regra) c.*
               FROM private.vendedor_dp v
               JOIN private.comissao_percentual_dp c ON c.dp_colaborador_id = v.dp_colaborador_id
              WHERE v.salesperson_id = p_salesperson_id
                AND c.vigencia_inicio <= COALESCE(p_month, (now() AT TIME ZONE 'America/Sao_Paulo')::date)
              ORDER BY c.regra, c.ocorrido_em DESC, c.recebido_em DESC) u
      WHERE u.vigencia_fim IS NULL
         OR u.vigencia_fim >= COALESCE(p_month, (now() AT TIME ZONE 'America/Sao_Paulo')::date)
      ORDER BY u.ocorrido_em DESC, u.recebido_em DESC
      LIMIT 1),
    -- Sem a chave (ou com valor que nao e percentual), 4%.
    (SELECT (c.value #>> '{}')::numeric FROM public.app_config c
      WHERE c.key = 'comissao.percentual_padrao'
        AND (c.value #>> '{}') ~ '^[0-9]{1,2}([.][0-9]{1,2})?$'),
    4.00);
$function$;

REVOKE ALL ON FUNCTION private.dp_tratar_evento(uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
