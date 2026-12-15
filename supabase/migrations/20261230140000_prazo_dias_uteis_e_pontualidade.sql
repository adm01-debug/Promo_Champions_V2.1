-- TAREFA do coordenador (14/12/2026): política de prazo de entrega.
-- Complemento da 20261230130000: calendário de dias úteis (dono do dado: Departamento
-- Pessoal, consumido aqui por porta de ingestão), prazo em dias úteis, data prometida
-- no pedido e painel de pontualidade (prometido x realizado).

BEGIN;

-- 1. Calendário -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.calendario_feriado (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data date NOT NULL,
  nome text NOT NULL,
  uf text,
  origem text NOT NULL DEFAULT 'departamento_pessoal',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_calendario_feriado_dia
  ON public.calendario_feriado (data, COALESCE(uf, ''));

ALTER TABLE public.calendario_feriado ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS calendario_feriado_select ON public.calendario_feriado;
CREATE POLICY calendario_feriado_select ON public.calendario_feriado
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS calendario_feriado_write ON public.calendario_feriado;
CREATE POLICY calendario_feriado_write ON public.calendario_feriado
  FOR ALL TO authenticated
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

GRANT SELECT ON public.calendario_feriado TO authenticated;
GRANT ALL ON public.calendario_feriado TO service_role;

-- Porta do dono do calendário (Departamento Pessoal): recebe os feriados e
-- reconcilia por data+UF, sem apagar o que não veio.
CREATE OR REPLACE FUNCTION public.calendario_feriado_importar(
  _feriados jsonb,
  _origem text DEFAULT 'departamento_pessoal'
)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_item jsonb;
  v_total integer := 0;
  v_data date;
  v_uf text;
BEGIN
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(_feriados, '[]'::jsonb)) LOOP
    v_data := NULLIF(v_item->>'data', '')::date;
    v_uf := NULLIF(upper(v_item->>'uf'), '');
    CONTINUE WHEN v_data IS NULL;

    INSERT INTO public.calendario_feriado (data, nome, uf, origem)
    VALUES (v_data, COALESCE(NULLIF(v_item->>'nome', ''), 'Feriado'), v_uf, COALESCE(_origem, 'departamento_pessoal'))
    ON CONFLICT (data, COALESCE(uf, '')) DO UPDATE
      SET nome = EXCLUDED.nome, origem = EXCLUDED.origem;

    v_total := v_total + 1;
  END LOOP;

  RETURN v_total;
END;
$$;
REVOKE ALL ON FUNCTION public.calendario_feriado_importar(jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calendario_feriado_importar(jsonb, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.eh_dia_util(_data date, _uf text DEFAULT NULL)
RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'public', 'pg_temp' AS $$
  SELECT _data IS NOT NULL
     AND EXTRACT(isodow FROM _data) < 6
     AND NOT EXISTS (
       SELECT 1 FROM public.calendario_feriado f
        WHERE f.data = _data
          AND (f.uf IS NULL OR (_uf IS NOT NULL AND f.uf = upper(_uf)))
     );
$$;

CREATE OR REPLACE FUNCTION public.dias_uteis_somar(_inicio date, _dias integer, _uf text DEFAULT NULL)
RETURNS date LANGUAGE plpgsql STABLE SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_data date := _inicio;
  v_falta integer := GREATEST(COALESCE(_dias, 0), 0);
BEGIN
  IF _inicio IS NULL THEN RETURN NULL; END IF;
  WHILE v_falta > 0 LOOP
    v_data := v_data + 1;
    IF public.eh_dia_util(v_data, _uf) THEN v_falta := v_falta - 1; END IF;
  END LOOP;
  RETURN v_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.dias_uteis_subtrair(_fim date, _dias integer, _uf text DEFAULT NULL)
RETURNS date LANGUAGE plpgsql STABLE SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_data date := _fim;
  v_falta integer := GREATEST(COALESCE(_dias, 0), 0);
BEGIN
  IF _fim IS NULL THEN RETURN NULL; END IF;
  WHILE v_falta > 0 LOOP
    v_data := v_data - 1;
    IF public.eh_dia_util(v_data, _uf) THEN v_falta := v_falta - 1; END IF;
  END LOOP;
  RETURN v_data;
END;
$$;

CREATE OR REPLACE FUNCTION public.dias_uteis_entre(_de date, _ate date, _uf text DEFAULT NULL)
RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public', 'pg_temp' AS $$
  SELECT CASE
    WHEN _de IS NULL OR _ate IS NULL THEN NULL
    ELSE (
      SELECT count(*)::integer
        FROM generate_series(
               LEAST(_de, _ate) + 1,
               GREATEST(_de, _ate),
               interval '1 day') AS d
       WHERE public.eh_dia_util(d::date, _uf)
    ) * CASE WHEN _ate >= _de THEN 1 ELSE -1 END
  END;
$$;

REVOKE ALL ON FUNCTION public.eh_dia_util(date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dias_uteis_somar(date, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dias_uteis_subtrair(date, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dias_uteis_entre(date, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.eh_dia_util(date, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dias_uteis_somar(date, integer, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dias_uteis_subtrair(date, integer, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dias_uteis_entre(date, date, text) TO authenticated, service_role;

-- Feriados nacionais (calendário base; o Departamento Pessoal é o dono e
-- complementa por UF pela porta acima).
INSERT INTO public.calendario_feriado (data, nome, uf, origem) VALUES
  ('2025-01-01','Confraternização Universal',NULL,'calendario_base'),
  ('2025-03-03','Carnaval (segunda)',NULL,'calendario_base'),
  ('2025-03-04','Carnaval (terça)',NULL,'calendario_base'),
  ('2025-04-18','Sexta-feira Santa',NULL,'calendario_base'),
  ('2025-04-21','Tiradentes',NULL,'calendario_base'),
  ('2025-05-01','Dia do Trabalho',NULL,'calendario_base'),
  ('2025-06-19','Corpus Christi',NULL,'calendario_base'),
  ('2025-09-07','Independência',NULL,'calendario_base'),
  ('2025-10-12','Nossa Senhora Aparecida',NULL,'calendario_base'),
  ('2025-11-02','Finados',NULL,'calendario_base'),
  ('2025-11-15','Proclamação da República',NULL,'calendario_base'),
  ('2025-11-20','Consciência Negra',NULL,'calendario_base'),
  ('2025-12-25','Natal',NULL,'calendario_base'),
  ('2026-01-01','Confraternização Universal',NULL,'calendario_base'),
  ('2026-02-16','Carnaval (segunda)',NULL,'calendario_base'),
  ('2026-02-17','Carnaval (terça)',NULL,'calendario_base'),
  ('2026-04-03','Sexta-feira Santa',NULL,'calendario_base'),
  ('2026-04-21','Tiradentes',NULL,'calendario_base'),
  ('2026-05-01','Dia do Trabalho',NULL,'calendario_base'),
  ('2026-06-04','Corpus Christi',NULL,'calendario_base'),
  ('2026-09-07','Independência',NULL,'calendario_base'),
  ('2026-10-12','Nossa Senhora Aparecida',NULL,'calendario_base'),
  ('2026-11-02','Finados',NULL,'calendario_base'),
  ('2026-11-15','Proclamação da República',NULL,'calendario_base'),
  ('2026-11-20','Consciência Negra',NULL,'calendario_base'),
  ('2026-12-25','Natal',NULL,'calendario_base'),
  ('2027-01-01','Confraternização Universal',NULL,'calendario_base'),
  ('2027-02-08','Carnaval (segunda)',NULL,'calendario_base'),
  ('2027-02-09','Carnaval (terça)',NULL,'calendario_base'),
  ('2027-03-26','Sexta-feira Santa',NULL,'calendario_base'),
  ('2027-04-21','Tiradentes',NULL,'calendario_base'),
  ('2027-05-01','Dia do Trabalho',NULL,'calendario_base'),
  ('2027-05-27','Corpus Christi',NULL,'calendario_base'),
  ('2027-09-07','Independência',NULL,'calendario_base'),
  ('2027-10-12','Nossa Senhora Aparecida',NULL,'calendario_base'),
  ('2027-11-02','Finados',NULL,'calendario_base'),
  ('2027-11-15','Proclamação da República',NULL,'calendario_base'),
  ('2027-11-20','Consciência Negra',NULL,'calendario_base'),
  ('2027-12-25','Natal',NULL,'calendario_base')
ON CONFLICT (data, COALESCE(uf, '')) DO NOTHING;

-- 2. Avaliação sem política/vínculo ----------------------------------------
-- A avaliação também precisa registrar o caso "sem versão publicada" e o caso
-- "falta dado" — ambos sem vínculo com versão.
ALTER TABLE public.comercial_politica_avaliacao
  ALTER COLUMN versao_id DROP NOT NULL;

-- 3. Prazo em dias úteis ---------------------------------------------------
CREATE OR REPLACE FUNCTION public.prazo_politica_avaliar(
  _fatos jsonb,
  _referencia_id uuid DEFAULT NULL,
  _gravar boolean DEFAULT true
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_versao public.comercial_politica_versao;
  v_regra integer;
  v_saidas jsonb;
  v_etapas jsonb := COALESCE(_fatos->'etapas', '[]'::jsonb);
  v_soma integer := 0;
  v_folga integer := 0;
  v_pico integer := 0;
  v_total integer;
  v_minimo integer;
  v_uf text := NULLIF(upper(_fatos->>'uf'), '');
  v_data_evento date := NULLIF(_fatos->>'data_evento', '')::date;
  v_transporte integer := COALESCE(NULLIF(_fatos->>'transporte_dias', '')::integer, 0);
  v_limite date;
  v_folga_evento integer;
  v_viabilidade text;
  v_resultado jsonb;
  v_faltando boolean := COALESCE((_fatos->>'faltando_dado')::boolean, false);
BEGIN
  SELECT COALESCE(sum((e->>'dias')::numeric), 0)::integer INTO v_soma
    FROM jsonb_array_elements(v_etapas) AS e;

  IF v_faltando THEN
    v_resultado := jsonb_build_object(
      'situacao', 'a_confirmar', 'dias_uteis', v_soma, 'folga', 0,
      'texto', 'Prazo a confirmar — falta cadastro de tempo em alguma etapa.',
      'etapas', v_etapas, 'versao_id', NULL, 'regra_indice', NULL);
    IF _gravar THEN
      INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
      VALUES ('prazo', NULL, _referencia_id, NULL, _fatos, v_resultado, auth.uid());
    END IF;
    RETURN v_resultado;
  END IF;

  SELECT * INTO v_versao
    FROM public.comercial_politica_versao
   WHERE tipo = 'prazo' AND situacao = 'publicada'
     AND (vigencia_inicio IS NULL OR vigencia_inicio <= current_date)
     AND (vigencia_fim IS NULL OR vigencia_fim >= current_date)
   ORDER BY publicada_em DESC NULLS LAST, numero DESC
   LIMIT 1;

  IF v_versao.id IS NOT NULL THEN
    SELECT r.regra_indice, r.saidas INTO v_regra, v_saidas
      FROM public.comercial_politica_escolher_regra(v_versao.regras, _fatos) r;
  END IF;

  IF v_saidas IS NOT NULL THEN
    v_folga := COALESCE((v_saidas->>'folga_dias')::integer, 0)
             + round(v_soma * COALESCE((v_saidas->>'folga_pct')::numeric, 0) / 100);
  END IF;

  SELECT COALESCE(sum(folga_dias), 0)::integer INTO v_pico
    FROM public.comercial_periodo_pico
   WHERE ativo AND current_date BETWEEN inicio AND fim;

  v_total := v_soma + v_folga + v_pico;
  v_minimo := COALESCE((v_saidas->>'prazo_minimo_dias')::integer, 0);
  v_limite := public.dias_uteis_somar(current_date, v_total, v_uf);
  v_folga_evento := public.dias_uteis_entre(v_limite, v_data_evento, v_uf);

  v_viabilidade := CASE
    WHEN v_data_evento IS NULL THEN 'sem_data'
    WHEN v_limite <= v_data_evento THEN 'viavel'
    WHEN COALESCE(v_folga_evento, -999) >= -3 THEN 'apertado'
    ELSE 'inviavel' END;

  v_resultado := jsonb_build_object(
    'situacao', CASE WHEN v_versao.id IS NULL THEN 'sem_politica' ELSE 'calculado' END,
    'dias_uteis', v_soma,
    'folga', v_folga + v_pico,
    'total_dias', v_total,
    'data_limite', v_limite,
    'data_evento', v_data_evento,
    'dias_uteis_folga_evento', v_folga_evento,
    'data_limite_aprovacao',
      CASE WHEN v_data_evento IS NULL THEN NULL
           ELSE public.dias_uteis_subtrair(v_data_evento, v_total, v_uf) END,
    'data_limite_despacho',
      CASE WHEN v_data_evento IS NULL OR v_transporte = 0 THEN NULL
           ELSE public.dias_uteis_subtrair(v_data_evento, v_transporte, v_uf) END,
    'viabilidade', v_viabilidade,
    'prazo_minimo', v_minimo,
    'exige_aprovacao', v_viabilidade = 'inviavel'
      OR (v_minimo > 0 AND v_total < v_minimo)
      OR COALESCE((v_saidas->>'exige_aprovacao')::boolean, false),
    'prioridade', COALESCE(v_saidas->>'prioridade', 'normal'),
    'texto', COALESCE(NULLIF(v_saidas->>'texto', ''),
      CASE WHEN v_versao.id IS NULL
        THEN 'Prazo a confirmar a partir da aprovação do pedido e da arte.'
        ELSE 'Prazo calculado a partir da aprovação do pedido e da arte.' END),
    'etapas', v_etapas,
    'versao_id', v_versao.id,
    'regra_indice', v_regra);

  IF _gravar THEN
    INSERT INTO public.comercial_politica_avaliacao (tipo, versao_id, referencia_id, regra_indice, fatos, resultado, solicitado_por)
    VALUES ('prazo', v_versao.id, _referencia_id, v_regra, _fatos, v_resultado, auth.uid());
  END IF;

  RETURN v_resultado;
END;
$$;
REVOKE ALL ON FUNCTION public.prazo_politica_avaliar(jsonb, uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prazo_politica_avaliar(jsonb, uuid, boolean) TO authenticated, service_role;

-- 4. Data prometida no pedido ---------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS prazo_prometido date,
  ADD COLUMN IF NOT EXISTS inicio_contagem date,
  ADD COLUMN IF NOT EXISTS prioridade_producao text,
  ADD COLUMN IF NOT EXISTS prazo_avaliacao_id uuid
    REFERENCES public.comercial_politica_avaliacao(id) ON DELETE SET NULL;

-- A contagem do prazo só começa na formalização (pedido + arte aprovada).
CREATE OR REPLACE FUNCTION public.pedido_prazo_registrar(
  _order_id uuid,
  _avaliacao_id uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_aval public.comercial_politica_avaliacao;
  v_order public.orders;
BEGIN
  SELECT * INTO v_aval FROM public.comercial_politica_avaliacao WHERE id = _avaliacao_id;
  IF v_aval.id IS NULL THEN RAISE EXCEPTION 'avaliacao_inexistente'; END IF;
  IF v_aval.tipo <> 'prazo' THEN RAISE EXCEPTION 'avaliacao_nao_e_de_prazo'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = _order_id;
  IF v_order.id IS NULL THEN RAISE EXCEPTION 'pedido_inexistente'; END IF;

  IF NOT (public.is_admin_or_manager(auth.uid())
          OR v_order.salesperson_id = public.get_current_salesperson_id()) THEN
    RAISE EXCEPTION 'sem_permissao_no_pedido';
  END IF;

  UPDATE public.orders
     SET prazo_prometido = NULLIF(v_aval.resultado->>'data_limite', '')::date,
         inicio_contagem = COALESCE(inicio_contagem, current_date),
         prioridade_producao = COALESCE(v_aval.resultado->>'prioridade', 'normal'),
         prazo_avaliacao_id = v_aval.id,
         updated_at = now()
   WHERE id = _order_id;

  RETURN jsonb_build_object(
    'order_id', _order_id,
    'prazo_prometido', NULLIF(v_aval.resultado->>'data_limite', '')::date,
    'inicio_contagem', current_date,
    'prioridade', COALESCE(v_aval.resultado->>'prioridade', 'normal'));
END;
$$;
REVOKE ALL ON FUNCTION public.pedido_prazo_registrar(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pedido_prazo_registrar(uuid, uuid) TO authenticated, service_role;

-- 5. Painel de pontualidade (prometido x realizado) -----------------------
CREATE OR REPLACE FUNCTION public.prazo_pontualidade_painel(_dias integer DEFAULT 180)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_resumo jsonb;
BEGIN
  IF NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'sem_permissao';
  END IF;

  WITH base AS (
    SELECT o.id,
           o.prazo_prometido,
           (SELECT min(e.created_at)::date
              FROM public.order_status_events e
             WHERE e.order_id = o.id AND e.status = 'delivered') AS entregue_em
      FROM public.orders o
     WHERE o.created_at >= (current_date - GREATEST(COALESCE(_dias, 180), 1))
       AND o.status <> 'cancelled'
  ), clas AS (
    SELECT *,
           CASE WHEN prazo_prometido IS NULL THEN 'a_confirmar'
                WHEN entregue_em IS NULL THEN 'em_aberto'
                WHEN entregue_em <= prazo_prometido THEN 'no_prazo'
                ELSE 'atrasado' END AS situacao,
           CASE WHEN prazo_prometido IS NOT NULL AND entregue_em IS NOT NULL
                THEN public.dias_uteis_entre(prazo_prometido, entregue_em) END AS atraso_uteis
      FROM base
  )
  SELECT jsonb_build_object(
    'periodo_dias', GREATEST(COALESCE(_dias, 180), 1),
    'pedidos', count(*),
    'no_prazo', count(*) FILTER (WHERE situacao = 'no_prazo'),
    'atrasados', count(*) FILTER (WHERE situacao = 'atrasado'),
    'em_aberto', count(*) FILTER (WHERE situacao = 'em_aberto'),
    'a_confirmar', count(*) FILTER (WHERE situacao = 'a_confirmar'),
    'pct_no_prazo', round(
      100.0 * count(*) FILTER (WHERE situacao = 'no_prazo')
      / NULLIF(count(*) FILTER (WHERE situacao IN ('no_prazo', 'atrasado')), 0), 1),
    'atraso_medio_uteis', round(avg(atraso_uteis) FILTER (WHERE atraso_uteis > 0), 1)
  ) INTO v_resumo
  FROM clas;

  RETURN v_resumo || jsonb_build_object(
    'fornecedores', COALESCE((
      SELECT jsonb_agg(x)
        FROM (
          SELECT s.name AS fornecedor,
                 count(*)::integer AS pedidos,
                 count(*) FILTER (WHERE so.actual_delivery <= so.expected_delivery)::integer AS no_prazo,
                 round(avg(so.actual_delivery - so.expected_delivery)::numeric, 1) AS atraso_medio
            FROM public.supplier_orders so
            JOIN public.suppliers s ON s.id = so.supplier_id
           WHERE so.expected_delivery IS NOT NULL
             AND so.actual_delivery IS NOT NULL
             AND so.order_date >= (current_date - GREATEST(COALESCE(_dias, 180), 1))
           GROUP BY s.name
           ORDER BY count(*) DESC
           LIMIT 20
        ) x), '[]'::jsonb),
    'excecoes', COALESCE((
      SELECT jsonb_object_agg(COALESCE(decisao, 'pendente'), n)
        FROM (
          SELECT decisao, count(*)::integer AS n
            FROM public.comercial_excecao
           WHERE tipo = 'prazo'
             AND created_at >= (now() - make_interval(days => GREATEST(COALESCE(_dias, 180), 1)))
           GROUP BY decisao
        ) y), '{}'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION public.prazo_pontualidade_painel(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prazo_pontualidade_painel(integer) TO authenticated, service_role;

COMMIT;
