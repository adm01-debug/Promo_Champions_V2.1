CREATE OR REPLACE FUNCTION private.tg_alteracao_pedido_prazo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  NEW.prazo_em := public.comercial_horas_uteis_somar(
    NEW.solicitado_em,
    COALESCE((SELECT v.alteracao_aprovacao_horas FROM public.comercial_parametro_orcamento_vigente() v), 4));
  RETURN NEW;
END;
$function$
