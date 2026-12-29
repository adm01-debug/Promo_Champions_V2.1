CREATE OR REPLACE FUNCTION private.colaborador_dp_acesso(p_dp text, p_acao text, p_motivo text, p_sempre boolean DEFAULT false)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_ultima text;
  v_id     uuid := gen_random_uuid();
BEGIN
  -- So o que o cadastro fez com este login: a retirada do Champions que o DP mandou a parte nao e desfeita por aqui.
  SELECT a.acao INTO v_ultima FROM private.acesso_dp a JOIN private.colaborador_dp c ON c.dp_colaborador_id = a.dp_colaborador_id
   WHERE a.dp_colaborador_id = p_dp AND a.origem = 'cadastro' AND (a.auth_user_id IS NULL OR a.auth_user_id = c.auth_user_id)
     AND NOT (p_acao = 'revogar' AND a.resultado IS NOT DISTINCT FROM 'sem_conta')
   ORDER BY a.ocorrido_em DESC, a.evento_id DESC LIMIT 1;
  -- Ativo e nunca bloqueado, ou ja bloqueado: nada a fazer.
  IF NOT p_sempre AND COALESCE(v_ultima, 'provisionar') = p_acao THEN
    RETURN 'sem_mudanca';
  END IF;
  -- Vale de agora: a ordem dos avisos do DP ja foi conferida ao receber.
  INSERT INTO private.acesso_dp (evento_id, dp_colaborador_id, acao, vale_de, motivo, ocorrido_em, origem) VALUES (v_id, p_dp, p_acao, now(), p_motivo, clock_timestamp(), 'cadastro');
  PERFORM private.acesso_aplicar();
  RETURN (SELECT a.resultado FROM private.acesso_dp a WHERE a.evento_id = v_id);
END;
$function$
