CREATE OR REPLACE FUNCTION public.colaborador_dp_confirmar(p_dp_colaborador_id text, p_vendedor_id uuid DEFAULT NULL::uuid, p_login_id uuid DEFAULT NULL::uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c       private.colaborador_dp%ROWTYPE;
  v_login uuid := p_login_id;
  v_vale  uuid;
BEGIN
  IF NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION '[SO_ADMINISTRADOR] So o administrador confirma o par.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO c FROM private.colaborador_dp WHERE dp_colaborador_id = p_dp_colaborador_id FOR UPDATE;
  IF c.dp_colaborador_id IS NULL THEN
    RAISE EXCEPTION '[COLABORADOR_NAO_ENCONTRADO] O Departamento Pessoal ainda nao mandou esta pessoa.' USING ERRCODE = 'PT404';
  END IF;
  IF p_vendedor_id IS NOT NULL THEN
    SELECT COALESCE(v_login, s.auth_user_id) INTO v_login FROM public.salespeople s WHERE s.id = p_vendedor_id;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.salespeople s WHERE s.id = p_vendedor_id AND s.auth_user_id IS DISTINCT FROM v_login AND s.auth_user_id IS NOT NULL) THEN
      RAISE EXCEPTION '[VENDEDOR_INVALIDO] O vendedor nao existe, ou tem outro login.' USING ERRCODE = '22023';
    END IF;
  ELSIF v_login IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_login) THEN
    RAISE EXCEPTION '[ESCOLHA_O_LOGIN] Escolha o vendedor ou o login desta pessoa.' USING ERRCODE = '22023';
  END IF;
  -- Um login para uma pessoa, e uma pessoa para um login.
  IF EXISTS (SELECT 1 FROM private.colaborador_dp x WHERE x.auth_user_id = v_login AND x.dp_colaborador_id <> p_dp_colaborador_id)
     OR EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.salesperson_id = p_vendedor_id AND v.dp_colaborador_id <> p_dp_colaborador_id)
     OR (c.auth_user_id IS NOT NULL AND v_login IS NOT NULL AND c.auth_user_id <> v_login) THEN
    RAISE EXCEPTION '[JA_TEM_PAR] Este login ou esta pessoa ja tem par. Desfaca o outro antes, com o motivo.' USING ERRCODE = '22023';
  END IF;

  UPDATE private.colaborador_dp SET auth_user_id = COALESCE(v_login, auth_user_id), confirmado_por = auth.uid(), confirmado_em = COALESCE(confirmado_em, now()) WHERE dp_colaborador_id = p_dp_colaborador_id;
  IF p_vendedor_id IS NOT NULL THEN
    INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em) VALUES (p_vendedor_id, p_dp_colaborador_id, c.evento_id, c.atualizado_em) ON CONFLICT (salesperson_id) DO NOTHING;
  END IF;
  INSERT INTO private.colaborador_dp_trilha (dp_colaborador_id, acao, auth_user_id, salesperson_id, feito_por) VALUES (p_dp_colaborador_id, 'confirmado', v_login, p_vendedor_id, auth.uid());
  -- Quem ja chegou desligado perde o acesso assim que o par e confirmado.
  IF NOT c.ativo THEN
    RETURN private.colaborador_dp_acesso(p_dp_colaborador_id, 'revogar', 'desligado no DP, par confirmado depois', true);
  END IF;
  -- E a retirada do Champions que chegou antes do par passa a valer para este login.
  v_vale := private.acesso_retirada_em_vigor(p_dp_colaborador_id, now());
  IF v_vale IS NOT NULL THEN
    UPDATE private.acesso_dp SET aplicado_em = NULL, resultado = NULL WHERE evento_id = v_vale;
    PERFORM private.acesso_aplicar();
    RETURN (SELECT a.resultado FROM private.acesso_dp a WHERE a.evento_id = v_vale);
  END IF;
  RETURN 'confirmado';
END;
$function$
