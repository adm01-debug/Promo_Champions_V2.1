CREATE OR REPLACE FUNCTION public.colaborador_dp_desfazer(p_dp_colaborador_id text, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c private.colaborador_dp%ROWTYPE;
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador desfaz o par.' USING ERRCODE = '42501';
  ELSIF length(btrim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION '[MOTIVO_OBRIGATORIO] Diga por que o par esta errado.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO c FROM private.colaborador_dp WHERE dp_colaborador_id = p_dp_colaborador_id AND confirmado_em IS NOT NULL FOR UPDATE;
  IF c.dp_colaborador_id IS NULL THEN
    RAISE EXCEPTION '[SEM_PAR] Esta pessoa nao tem par confirmado.' USING ERRCODE = 'PT404';
  END IF;
  INSERT INTO private.colaborador_dp_trilha (dp_colaborador_id, acao, auth_user_id, salesperson_id, motivo, feito_por)
  SELECT c.dp_colaborador_id, 'desfeito', c.auth_user_id, v.salesperson_id, btrim(p_motivo), auth.uid() FROM (SELECT 1) um LEFT JOIN private.vendedor_dp v ON v.dp_colaborador_id = c.dp_colaborador_id;
  -- Par errado bloqueou o login de outra pessoa: o acesso que este par tirou volta antes de soltar. Os avisos do DP sobre a
  -- pessoa continuam valendo, e pegam o login certo quando o par certo for confirmado.
  IF (SELECT a.resultado = 'bloqueado' FROM private.acesso_dp a WHERE a.dp_colaborador_id = c.dp_colaborador_id AND a.auth_user_id IS NOT DISTINCT FROM c.auth_user_id
         AND a.resultado IN ('bloqueado', 'liberado') ORDER BY a.aplicado_em DESC, a.ocorrido_em DESC LIMIT 1) THEN
    UPDATE public.salespeople SET is_active = true WHERE NOT is_active AND id IN (SELECT v.salesperson_id FROM private.vendedor_dp v WHERE v.dp_colaborador_id = c.dp_colaborador_id);
    UPDATE auth.users SET banned_until = NULL, updated_at = now() WHERE id = c.auth_user_id AND banned_until IS NOT NULL;
    INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em, aplicado_em, auth_user_id, resultado, origem)
    VALUES (gen_random_uuid(), c.dp_colaborador_id, 'provisionar', now(), 'par desfeito', clock_timestamp(), clock_timestamp(), c.auth_user_id, 'liberado', 'par');
  END IF;
  DELETE FROM private.vendedor_dp WHERE dp_colaborador_id = c.dp_colaborador_id;
  UPDATE private.colaborador_dp SET auth_user_id = NULL, confirmado_por = NULL, confirmado_em = NULL WHERE dp_colaborador_id = c.dp_colaborador_id;
END;
$function$
