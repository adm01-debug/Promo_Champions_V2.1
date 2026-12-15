-- Agenda dos toques da cadência (ANALISE-CADENCIA-PADRAO.md, seções 4 e 5):
-- âncora depois do envio (horas/dias úteis) ou antes do vencimento, um toque por
-- dia útil, janela 8h-18h de São Paulo, encurtamento quando a validade é curta
-- (aviso e fecho nunca saem) e fecho no último dia útil dentro da validade.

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
  v_ultimo_dia date;
  v_dias_disponiveis integer := 0;
  v_dia date;
  v_quando timestamptz;
  v_passos jsonb;
  v_item jsonb;
  v_toques jsonb := '[]'::jsonb;
  v_ordens integer[] := '{}';
  v_prioridade integer[] := '{}';
  v_manter integer[];
  v_ordem integer;
  v_ultima_ordem integer;
  v_cortados integer := 0;
  v_dia_cursor date;
BEGIN
  IF _envio IS NULL THEN
    RETURN jsonb_build_object(
      'toques', '[]'::jsonb,
      'reduzido', false,
      'motivo', 'sem_data_de_envio'
    );
  END IF;

  v_base := _envio AT TIME ZONE 'America/Sao_Paulo';
  v_dia_envio := v_base::date;
  v_fecho := CASE WHEN _validade IS NULL THEN NULL
                  ELSE public.comercial_dia_util_anterior(_validade, true) END;

  -- Dias úteis entre o envio e o fecho (o envio conta se caiu em dia útil).
  IF v_fecho IS NOT NULL THEN
    v_dia_cursor := public.comercial_proximo_dia_util(v_dia_envio, true);
    WHILE v_dia_cursor <= v_fecho LOOP
      v_dias_disponiveis := v_dias_disponiveis + 1;
      v_dia_cursor := public.comercial_proximo_dia_util(v_dia_cursor + 1, true);
    END LOOP;
  END IF;

  v_passos := COALESCE(_passos, '[]'::jsonb);
  v_ultimo_dia := NULL;

  FOR v_item IN SELECT valor FROM jsonb_array_elements(v_passos) AS valor LOOP
    v_ordem := COALESCE((v_item ->> 'ordem')::integer, (v_ordens ::text)::integer);

    IF (v_item ->> 'ancora') = 'antes_do_vencimento' THEN
      IF v_fecho IS NULL THEN
        v_cortados := v_cortados + 1;
        CONTINUE;
      END IF;
      IF COALESCE((v_item ->> 'dias_uteis')::integer, 0) <= 0 THEN
        v_dia := v_fecho;
      ELSE
        v_dia := public.comercial_somar_dias_uteis(v_fecho, -((v_item ->> 'dias_uteis')::integer));
      END IF;
      v_dia := public.comercial_proximo_dia_util(v_dia, true);
      v_quando := (v_dia + time '10:00') AT TIME ZONE 'America/Sao_Paulo';
    ELSE
      IF (v_item ->> 'horas_uteis') IS NOT NULL
         AND (v_item ->> 'horas_uteis')::numeric > 0 THEN
        v_quando := public.comercial_somar_horas_uteis(_envio, (v_item ->> 'horas_uteis')::numeric);
        v_dia := (v_quando AT TIME ZONE 'America/Sao_Paulo')::date;
      ELSE
        IF COALESCE((v_item ->> 'dias_uteis')::integer, -1) < 0 THEN
          v_dia := public.comercial_somar_dias_uteis(v_dia_envio, 1);
        ELSE
          v_dia := public.comercial_somar_dias_uteis(v_dia_envio, (v_item ->> 'dias_uteis')::integer);
        END IF;
        v_dia := public.comercial_proximo_dia_util(v_dia, true);
        v_quando := (v_dia + time '10:00') AT TIME ZONE 'America/Sao_Paulo';
      END IF;
    END IF;

    -- Um toque por dia útil: o seguinte anda para o próximo dia útil.
    IF v_ultimo_dia IS NOT NULL AND v_dia <= v_ultimo_dia THEN
      v_dia := public.comercial_proximo_dia_util(v_ultimo_dia, false);
      v_quando := (v_dia + time '10:00') AT TIME ZONE 'America/Sao_Paulo';
    END IF;

    -- Nada depois do fecho (a proposta já venceu).
    IF v_fecho IS NOT NULL AND v_dia > v_fecho THEN
      v_cortados := v_cortados + 1;
      CONTINUE;
    END IF;

    v_ultimo_dia := v_dia;
    v_ordens := v_ordens || v_ordem;
    v_toques := v_toques || jsonb_build_array(jsonb_build_object(
      'ordem', v_ordem,
      'canal', COALESCE(v_item ->> 'canal', 'tarefa'),
      'acao', v_item ->> 'acao',
      'titulo', v_item ->> 'titulo',
      'ancora', COALESCE(v_item ->> 'ancora', 'depois_do_envio'),
      'dia', v_dia,
      'quando', v_quando,
      'encerra', COALESCE((v_item ->> 'encerra')::boolean, false)
    ));
  END LOOP;

  -- Validade curta: cabem menos toques do que a régua pede. Ficam o primeiro,
  -- os avisos e o fecho; os toques do meio saem (tabela da seção 4 da análise).
  IF v_fecho IS NOT NULL AND v_dias_disponiveis > 0
     AND jsonb_array_length(v_toques) > v_dias_disponiveis THEN
    WITH ordenados AS (
      SELECT (t ->> 'ordem')::integer AS ordem,
             (t ->> 'ancora') = 'antes_do_vencimento' AS aviso,
             row_number() OVER (ORDER BY (t ->> 'ordem')::integer) AS posicao
        FROM jsonb_array_elements(v_toques) AS t
    )
    SELECT array_agg(ordem ORDER BY aviso DESC, posicao ASC)
      INTO v_prioridade
      FROM ordenados;

    v_ultima_ordem := (v_toques -> -1 ->> 'ordem')::integer;
    v_manter := v_prioridade[1:LEAST(v_dias_disponiveis, array_length(v_prioridade, 1))];
    IF NOT (v_ultima_ordem = ANY (v_manter)) THEN
      v_manter[array_length(v_manter, 1)] := v_ultima_ordem;
    END IF;

    SELECT jsonb_agg(t ORDER BY (t ->> 'quando')::timestamptz)
      INTO v_toques
      FROM jsonb_array_elements(v_toques) AS t
     WHERE (t ->> 'ordem')::integer = ANY (v_manter);

    v_cortados := v_cortados + (array_length(v_ordens, 1) - array_length(v_manter, 1));
  END IF;

  RETURN jsonb_build_object(
    'toques', COALESCE(v_toques, '[]'::jsonb),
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
  'Agenda os toques de uma cadência a partir do envio e da validade, em dias e horas úteis, com um toque por dia útil e encurtamento por validade curta.';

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
    'enviado_em', v_base,
    'validade', v_quote.valid_until
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cadencia_toques_agendados(timestamptz, date, jsonb) FROM public, anon;
REVOKE ALL ON FUNCTION public.cadencia_toques_do_orcamento(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cadencia_toques_agendados(timestamptz, date, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cadencia_toques_do_orcamento(uuid) TO authenticated, service_role;

COMMIT;