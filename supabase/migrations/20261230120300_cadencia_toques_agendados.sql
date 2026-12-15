-- Agenda dos toques da cadência (ANALISE-CADENCIA-PADRAO.md, seções 4 e 5):
-- âncora depois do envio (horas/dias úteis) ou antes do vencimento, um toque por
-- dia útil, janela 8h-18h de São Paulo, fecho no último dia útil dentro da
-- validade e encurtamento quando a validade é curta (aviso e fecho mandam).

BEGIN;

CREATE OR REPLACE FUNCTION public.cadencia_toques_agendados(
  _envio timestamptz,
  _validade date,
  _passos jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_base timestamp;
  v_dia_envio date;
  v_fecho date;
  v_dias_disponiveis integer := 0;
  v_cursor date;
  v_passos jsonb;
  v_item jsonb;
  v_ordem integer;
  v_dias integer;
  v_dia date;
  v_quando timestamptz;
  v_usados date[] := '{}';
  v_primeiro date;
  v_ultimo date;
  v_toques_antes jsonb := '[]'::jsonb;
  v_toques_depois jsonb := '[]'::jsonb;
  v_toques jsonb;
  v_cortados integer := 0;
  v_ancora text;
BEGIN
  IF _envio IS NULL THEN
    RETURN jsonb_build_object('toques', '[]'::jsonb, 'reduzido', false, 'motivo', 'sem_data_de_envio');
  END IF;

  v_base := _envio AT TIME ZONE 'America/Sao_Paulo';
  v_dia_envio := v_base::date;
  v_fecho := CASE WHEN _validade IS NULL THEN NULL
                  ELSE public.comercial_dia_util_anterior(_validade, false) END;

  IF v_fecho IS NOT NULL THEN
    v_cursor := public.comercial_proximo_dia_util(v_dia_envio, true);
    WHILE v_cursor <= v_fecho LOOP
      v_dias_disponiveis := v_dias_disponiveis + 1;
      v_cursor := public.comercial_proximo_dia_util(v_cursor + 1, true);
    END LOOP;
  END IF;

  v_passos := COALESCE(_passos, '[]'::jsonb);

  -- 1. Toques presos ao vencimento (aviso e fecho): contam de trás para a frente
  -- e têm a prioridade sobre os dias; o fecho nunca sai.
  FOR v_item IN
    SELECT valor FROM jsonb_array_elements(v_passos) AS valor
     WHERE COALESCE(valor ->> 'ancora', 'depois_do_envio') = 'antes_do_vencimento'
     ORDER BY COALESCE((valor ->> 'ordem')::integer, 0) DESC
  LOOP
    v_ordem := COALESCE((v_item ->> 'ordem')::integer, 0);
    v_dias := COALESCE((v_item ->> 'dias_uteis')::integer, 0);

    IF v_fecho IS NULL THEN
      v_cortados := v_cortados + 1;
      CONTINUE;
    END IF;

    IF v_dias <= 0 THEN
      v_dia := v_fecho;
      WHILE v_dia = ANY (v_usados) LOOP
        v_dia := public.comercial_dia_util_anterior(v_dia, false);
      END LOOP;
    ELSE
      v_dia := public.comercial_somar_dias_uteis(v_fecho, -v_dias);
      WHILE v_dia = ANY (v_usados) LOOP
        v_dia := public.comercial_dia_util_anterior(v_dia, false);
      END LOOP;
    END IF;

    IF v_dia < v_dia_envio THEN
      v_cortados := v_cortados + 1;
      CONTINUE;
    END IF;

    v_usados := v_usados || v_dia;
    v_toques_antes := v_toques_antes || jsonb_build_array(jsonb_build_object(
      'ordem', v_ordem,
      'canal', COALESCE(v_item ->> 'canal', 'tarefa'),
      'acao', v_item ->> 'acao',
      'titulo', v_item ->> 'titulo',
      'ancora', 'antes_do_vencimento',
      'dia', v_dia,
      'quando', (v_dia + time '10:00') AT TIME ZONE 'America/Sao_Paulo',
      'encerra', COALESCE((v_item ->> 'encerra')::boolean, false)
    ));
  END LOOP;

  -- 2. Toques depois do envio: contam para a frente, cedem o dia ao aviso e ao
  -- fecho e saem quando a validade não tem dia útil sobrando.
  FOR v_item IN
    SELECT valor FROM jsonb_array_elements(v_passos) AS valor
     WHERE COALESCE(valor ->> 'ancora', 'depois_do_envio') <> 'antes_do_vencimento'
     ORDER BY COALESCE((valor ->> 'ordem')::integer, 0)
  LOOP
    v_ordem := COALESCE((v_item ->> 'ordem')::integer, 0);

    IF (v_item ->> 'horas_uteis') IS NOT NULL
       AND (v_item ->> 'horas_uteis')::numeric > 0 THEN
      v_quando := public.comercial_somar_horas_uteis(_envio, (v_item ->> 'horas_uteis')::numeric);
      v_dia := (v_quando AT TIME ZONE 'America/Sao_Paulo')::date;
    ELSE
      v_dias := COALESCE((v_item ->> 'dias_uteis')::integer, 1);
      v_dia := public.comercial_somar_dias_uteis(v_dia_envio, v_dias);
      v_quando := (public.comercial_proximo_dia_util(v_dia, true) + time '10:00') AT TIME ZONE 'America/Sao_Paulo';
      v_dia := public.comercial_proximo_dia_util(v_dia, true);
    END IF;

    WHILE v_dia = ANY (v_usados) OR (v_ultimo IS NOT NULL AND v_dia <= v_ultimo) LOOP
      v_dia := public.comercial_proximo_dia_util(v_dia + 1, true);
      IF v_fecho IS NOT NULL AND v_dia > v_fecho THEN
        EXIT;
      END IF;
    END LOOP;

    IF v_fecho IS NOT NULL AND v_dia > v_fecho THEN
      v_cortados := v_cortados + 1;
      CONTINUE;
    END IF;

    v_usados := v_usados || v_dia;
    IF v_ultimo IS NULL OR v_dia > v_ultimo THEN
      v_ultimo := v_dia;
    END IF;

    v_toques_depois := v_toques_depois || jsonb_build_array(jsonb_build_object(
      'ordem', v_ordem,
      'canal', COALESCE(v_item ->> 'canal', 'tarefa'),
      'acao', v_item ->> 'acao',
      'titulo', v_item ->> 'titulo',
      'ancora', 'depois_do_envio',
      'dia', v_dia,
      'quando', (v_dia + time '10:00') AT TIME ZONE 'America/Sao_Paulo',
      'encerra', COALESCE((v_item ->> 'encerra')::boolean, false)
    ));
  END LOOP;

  SELECT COALESCE(jsonb_agg(t ORDER BY (t ->> 'quando')::timestamptz), '[]'::jsonb)
    INTO v_toques
    FROM (
      SELECT valor AS t FROM jsonb_array_elements(v_toques_antes) AS valor
      UNION ALL
      SELECT valor AS t FROM jsonb_array_elements(v_toques_depois) AS valor
    ) AS tudo;

  RETURN jsonb_build_object(
    'toques', v_toques,
    'fecho', v_fecho,
    'validade', _validade,
    'dias_uteis_disponiveis', v_dias_disponiveis,
    'toques_cortados', GREATEST(v_cortados, 0),
    'reduzido', GREATEST(v_cortados, 0) > 0,
    'um_toque_por_dia_util', true,
    'janela', jsonb_build_object('inicio', '08:00', 'fim', '18:00', 'fuso', 'America/Sao_Paulo')
  );
END;
$$;

COMMENT ON FUNCTION public.cadencia_toques_agendados(timestamptz, date, jsonb) IS
  'Agenda os toques de uma cadência a partir do envio e da validade, em dias e horas úteis, com um toque por dia útil, fecho no último dia útil dentro da validade e encurtamento por validade curta.';

CREATE OR REPLACE FUNCTION public.cadencia_toques_do_orcamento(_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_quote public.quotes%ROWTYPE;
  v_cadence_id uuid;
  v_passos jsonb;
  v_base timestamptz;
  v_resultado jsonb;
BEGIN
  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'orcamento_inexistente';
  END IF;

  v_cadence_id := v_quote.cadencia_id;
  IF v_cadence_id IS NULL THEN
    SELECT id INTO v_cadence_id
      FROM public.cadences
     WHERE cadence_type = 'quote_followup' AND is_active
     ORDER BY created_at ASC
     LIMIT 1;
  END IF;

  IF v_cadence_id IS NULL THEN
    RETURN jsonb_build_object('quote_id', _quote_id, 'toques', '[]'::jsonb, 'motivo', 'sem_cadencia_ativa');
  END IF;

  SELECT jsonb_agg(jsonb_build_object(
           'ordem', s.step_order,
           'canal', CASE
             WHEN s.action_type::text = 'email' THEN 'email'
             WHEN s.action_type::text = 'whatsapp' THEN 'whatsapp'
             ELSE 'tarefa'
           END,
           'acao', s.action_type,
           'titulo', s.title,
           'ancora', s.ancora,
           'dias_uteis', s.dias_uteis,
           'horas_uteis', s.horas_uteis,
           'encerra', COALESCE(s.encerra_cadencia, false)
         ) ORDER BY s.step_order)
    INTO v_passos
    FROM public.cadence_steps s
   WHERE s.cadence_id = v_cadence_id;

  v_base := COALESCE(v_quote.sent_at, now());
  v_resultado := public.cadencia_toques_agendados(v_base, v_quote.valid_until, v_passos);

  RETURN v_resultado || jsonb_build_object(
    'quote_id', _quote_id,
    'cadence_id', v_cadence_id,
    'cadencia_escolhida', v_quote.cadencia_id IS NOT NULL,
    'enviado_em', v_base
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cadencia_toques_agendados(timestamptz, date, jsonb) FROM public, anon;
REVOKE ALL ON FUNCTION public.cadencia_toques_do_orcamento(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cadencia_toques_agendados(timestamptz, date, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cadencia_toques_do_orcamento(uuid) TO authenticated, service_role;

COMMIT;