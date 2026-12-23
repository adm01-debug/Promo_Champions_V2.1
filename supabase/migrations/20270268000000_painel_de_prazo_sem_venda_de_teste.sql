-- SEM DDL: INTENCIONAL
--
-- So reescreve o corpo de prazo_pontualidade_painel, que ja existe no
-- supabase/schema.sql. O gate confere por corpo; nao ha estrutura nova.

-- Painel de pontualidade sem venda de teste.
--
-- Medido em 23/12/2026: 95 dos 812 pedidos na janela de 180 dias eram massa de
-- teste (12%). O painel conta atraso, pedido em aberto e pedido entregue no
-- prazo; com teste dentro, a taxa de pontualidade do dono esta errada. O resto
-- do corpo e identico ao que ja estava em producao.
CREATE OR REPLACE FUNCTION public.prazo_pontualidade_painel(_dias integer DEFAULT 180)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
       AND o.eh_teste = false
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
