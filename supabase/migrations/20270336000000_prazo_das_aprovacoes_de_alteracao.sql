-- types-drift: pre-migration
-- Prazo de cada aprovacao na alteracao de pedido formalizado: 4 horas uteis, em
-- parametro de tela (decisao de 26/12/2026; as quatro aprovacoes sao de 15/12/2026).
--
-- 1. O parametro mora na mesma linha de comercial_parametro_orcamento: mesma tela,
--    mesmo historico. Nulo na funcao de gravar = mantem o que esta em vigor.
-- 2. As quatro areas decidem ao mesmo tempo, entao o prazo de cada uma e o mesmo. Ele e
--    carimbado no pedido de alteracao: mudar o parametro nao mexe no que ja corre.
-- 3. Passou do prazo: uma cobranca para quem ainda nao decidiu e um aviso para a
--    gestao. Nada e aprovado nem recusado sozinho.
--
-- Rollback: SELECT cron.alter_job(jobid, active := false) FROM cron.job
--   WHERE jobname = 'alteracao-pedido-cobrar-30min'; e recriar as tres funcoes como em
--   20270331000000 e 20270333000000. As colunas podem ficar.

BEGIN;

ALTER TABLE public.comercial_parametro_orcamento
  ADD COLUMN IF NOT EXISTS alteracao_aprovacao_horas integer NOT NULL DEFAULT 4;
ALTER TABLE public.comercial_parametro_orcamento
  DROP CONSTRAINT IF EXISTS comercial_parametro_orcamento_aprovacao_horas_check;
ALTER TABLE public.comercial_parametro_orcamento
  ADD CONSTRAINT comercial_parametro_orcamento_aprovacao_horas_check
  CHECK (alteracao_aprovacao_horas BETWEEN 1 AND 40);
COMMENT ON COLUMN public.comercial_parametro_orcamento.alteracao_aprovacao_horas IS
  'Horas uteis (seg a sex, 8h as 18h) para cada area decidir a alteracao de pedido formalizado.';

DROP FUNCTION IF EXISTS public.comercial_parametro_orcamento_vigente();
CREATE FUNCTION public.comercial_parametro_orcamento_vigente()
RETURNS TABLE (
  validade_dias integer, pedido_minimo numeric, pedido_minimo_modo text, alteracao_aprovacao_horas integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.validade_dias, p.pedido_minimo, p.pedido_minimo_modo, p.alteracao_aprovacao_horas
    FROM public.comercial_parametro_orcamento p
   ORDER BY p.id DESC
   LIMIT 1
$$;
COMMENT ON FUNCTION public.comercial_parametro_orcamento_vigente() IS
  'Validade da proposta (dias corridos), pedido minimo e prazo das aprovacoes de alteracao que valem agora.';

DROP FUNCTION IF EXISTS public.comercial_parametro_orcamento_definir(integer, numeric, text, text),
  public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer);
CREATE FUNCTION public.comercial_parametro_orcamento_definir(
  p_validade_dias integer,
  p_pedido_minimo numeric,
  p_pedido_minimo_modo text,
  p_motivo text DEFAULT NULL,
  p_alteracao_aprovacao_horas integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF NOT public.pode_aprovar_comercial() THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.comercial_parametro_orcamento
    (validade_dias, pedido_minimo, pedido_minimo_modo, motivo, criado_por, alteracao_aprovacao_horas)
  VALUES (p_validade_dias, p_pedido_minimo, p_pedido_minimo_modo,
          NULLIF(btrim(COALESCE(p_motivo, '')), ''), auth.uid(),
          COALESCE(p_alteracao_aprovacao_horas,
                   (SELECT v.alteracao_aprovacao_horas FROM public.comercial_parametro_orcamento_vigente() v), 4));
END;
$$;
COMMENT ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer) IS
  'Coordenador Comercial ou gestao grava novo parametro; o anterior fica no historico.';

-- ------------------------------------------------------------------ prazo carimbado
ALTER TABLE public.alteracao_pedido
  ADD COLUMN IF NOT EXISTS prazo_em timestamptz,
  ADD COLUMN IF NOT EXISTS cobrada_em timestamptz;
COMMENT ON COLUMN public.alteracao_pedido.prazo_em IS
  'Ate quando as quatro areas decidem: pedido + horas uteis do parametro em vigor naquele momento.';
COMMENT ON COLUMN public.alteracao_pedido.cobrada_em IS
  'Quando a cobranca de atraso foi enviada (uma por alteracao).';

CREATE OR REPLACE FUNCTION private.tg_alteracao_pedido_prazo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.prazo_em := public.comercial_horas_uteis_somar(
    NEW.solicitado_em,
    COALESCE((SELECT v.alteracao_aprovacao_horas FROM public.comercial_parametro_orcamento_vigente() v), 4));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_alteracao_pedido_prazo ON public.alteracao_pedido;
CREATE TRIGGER trg_alteracao_pedido_prazo
  BEFORE INSERT ON public.alteracao_pedido
  FOR EACH ROW EXECUTE FUNCTION private.tg_alteracao_pedido_prazo();

UPDATE public.alteracao_pedido
   SET prazo_em = public.comercial_horas_uteis_somar(solicitado_em, 4)
 WHERE prazo_em IS NULL;

-- ------------------------------------------------------------------ cobranca
CREATE OR REPLACE FUNCTION private.alteracao_pedido_cobrar_atraso(p_agora timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  r     record;
  v_n   integer := 0;
  v_falta text;
BEGIN
  FOR r IN
    SELECT a.id, a.order_id, a.solicitado_por
      FROM public.alteracao_pedido a
     WHERE a.status = 'em_aprovacao' AND a.cobrada_em IS NULL AND a.prazo_em < p_agora
     ORDER BY a.prazo_em
       FOR UPDATE SKIP LOCKED
  LOOP
    SELECT string_agg(CASE x.area WHEN 'arte_final' THEN 'arte-final' ELSE x.area END, ', ')
      INTO v_falta
      FROM unnest(ARRAY['comercial', 'compras', 'financeiro', 'arte_final']) AS x(area)
     WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                        WHERE d.alteracao_id = r.id AND d.area = x.area);

    PERFORM private.alteracao_pedido_avisar(
      ARRAY(
        SELECT p.user_id FROM public.alteracao_pedido_aprovador p
         WHERE p.ativo
           AND p.user_id IS DISTINCT FROM r.solicitado_por
           AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                            WHERE d.alteracao_id = r.id
                              AND (d.area = p.area OR d.aprovador = p.user_id))
        UNION
        SELECT u.user_id FROM public.user_roles u
         WHERE u.role::text = 'admin'
            OR (u.role::text = 'coordenador_comercial'
                AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                 WHERE d.alteracao_id = r.id AND d.area = 'comercial'))
      ),
      r.order_id, 'Alteracao de pedido fora do prazo', 'falta decidir: ' || v_falta);

    UPDATE public.alteracao_pedido SET cobrada_em = p_agora WHERE id = r.id;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- ------------------------------------------------------------------ leitura com o prazo
DROP FUNCTION IF EXISTS public.alteracao_pedido_listar(uuid);
CREATE FUNCTION public.alteracao_pedido_listar(p_order_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid, order_id uuid, quote_id uuid, numero text, cliente text, vendedor text, itens jsonb,
  prazo_anterior date, prazo_novo date, outras_mudancas text, valor_anterior numeric, valor_novo numeric,
  motivo text, status text, solicitado_em timestamptz, aprovada_em timestamptz, encerrada_em timestamptz,
  pedi_eu boolean, posso_confirmar boolean, posso_cancelar boolean, areas_para_decidir text[], decisoes jsonb,
  prazo_em timestamptz, atrasada boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_areas   text[] := private.alteracao_pedido_areas_de(auth.uid());
  v_gestao  boolean := public.pode_aprovar_comercial();
  v_vend    uuid := public.get_current_salesperson_id();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  RETURN QUERY
  SELECT a.id, a.order_id, o.quote_id, o.order_number, COALESCE(q.client_name, c.name), s.name, a.itens,
         a.prazo_anterior, a.prazo_novo, a.outras_mudancas, a.valor_anterior, a.valor_novo,
         a.motivo, a.status, a.solicitado_em, a.aprovada_em, a.encerrada_em,
         COALESCE(a.solicitado_por = v_uid, false),
         a.status = 'aguardando_cliente' AND (v_gestao OR COALESCE(o.salesperson_id = v_vend, false)),
         a.status IN ('em_aprovacao', 'aguardando_cliente') AND (v_gestao OR COALESCE(a.solicitado_por = v_uid, false)),
         CASE WHEN a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM v_uid
                   AND NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                    WHERE d.alteracao_id = a.id AND d.aprovador = v_uid)
              THEN ARRAY(SELECT x FROM unnest(v_areas) x
                          WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d
                                             WHERE d.alteracao_id = a.id AND d.area = x))
              ELSE '{}'::text[] END,
         COALESCE((SELECT jsonb_agg(jsonb_build_object('area', d.area, 'aprovou', d.aprovou,
                                                       'observacao', d.observacao, 'decidido_em', d.decidido_em)
                                    ORDER BY d.decidido_em)
                     FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id), '[]'::jsonb),
         a.prazo_em, a.status = 'em_aprovacao' AND now() > a.prazo_em
    FROM public.alteracao_pedido a
    JOIN public.orders o ON o.id = a.order_id
    LEFT JOIN public.quotes q ON q.id = o.quote_id
    LEFT JOIN public.clients c ON c.id = o.client_id
    LEFT JOIN public.salespeople s ON s.id = o.salesperson_id
   WHERE (p_order_id IS NULL OR a.order_id = p_order_id)
     AND (v_gestao OR cardinality(v_areas) > 0 OR a.solicitado_por = v_uid OR o.salesperson_id = v_vend)
   ORDER BY (a.status IN ('em_aprovacao', 'aguardando_cliente')) DESC, a.solicitado_em DESC
   LIMIT 100;
END;
$$;

REVOKE ALL ON FUNCTION public.comercial_parametro_orcamento_vigente() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_listar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.tg_alteracao_pedido_prazo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.alteracao_pedido_cobrar_atraso(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.comercial_parametro_orcamento_vigente() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comercial_parametro_orcamento_definir(integer, numeric, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_listar(uuid) TO authenticated;

-- Horario comercial, de segunda a sexta (UTC 11-21 = 8h-18h em Brasilia).
DO $cron$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'alteracao-pedido-cobrar-30min') THEN
    PERFORM cron.schedule('alteracao-pedido-cobrar-30min', '*/30 11-21 * * 1-5',
                          'SELECT private.alteracao_pedido_cobrar_atraso();');
  END IF;
END
$cron$;

COMMIT;
