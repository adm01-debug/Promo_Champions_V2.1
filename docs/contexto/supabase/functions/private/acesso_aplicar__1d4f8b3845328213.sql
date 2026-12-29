CREATE OR REPLACE FUNCTION private.acesso_aplicar(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  a       private.acesso_dp%ROWTYPE;
  v_sp    uuid;
  v_uid   uuid;
  v_fez   text;
  v_nome  text;
  v_vale  uuid;
  v_n     integer := 0;
BEGIN
  -- Dois avisos da mesma pessoa ao mesmo tempo, ou dois administradores no mesmo instante, um de cada vez.
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));
  FOR a IN SELECT * FROM private.acesso_dp WHERE aplicado_em IS NULL AND vale_de <= p_agora ORDER BY ocorrido_em, vale_de, evento_id FOR UPDATE LOOP
    v_sp := NULL; v_uid := NULL; v_nome := NULL;
    SELECT s.id, s.auth_user_id, s.name INTO v_sp, v_uid, v_nome
      FROM private.vendedor_dp v JOIN public.salespeople s ON s.id = v.salesperson_id WHERE v.dp_colaborador_id = a.dp_colaborador_id;
    -- quem nao e vendedor traz o vinculo no proprio login
    IF v_uid IS NULL THEN
      SELECT u.id INTO v_uid FROM auth.users u WHERE u.raw_app_meta_data->>'dp_colaborador_id' = a.dp_colaborador_id ORDER BY u.created_at LIMIT 1;
    END IF;

    v_vale := private.acesso_retirada_em_vigor(a.dp_colaborador_id, p_agora);
    IF a.acao = 'revogar' AND v_vale IS DISTINCT FROM a.evento_id THEN
      v_fez := 'superado';
    ELSIF a.acao = 'provisionar' AND v_vale IS NOT NULL THEN
      -- Mais velha que a retirada: superada. Senao e duvida, e o administrador e avisado.
      v_fez := CASE WHEN a.ocorrido_em < (SELECT r.ocorrido_em FROM private.acesso_dp r WHERE r.evento_id = v_vale) THEN 'superado' ELSE 'retirada_vale' END;
    ELSIF a.acao = 'provisionar' AND EXISTS (SELECT 1 FROM private.acesso_dp n WHERE n.dp_colaborador_id = a.dp_colaborador_id AND n.acao = 'provisionar' AND n.origem = a.origem
                AND n.vale_de <= p_agora AND (n.ocorrido_em, n.evento_id) > (a.ocorrido_em, a.evento_id)) THEN
      v_fez := 'superado';
    ELSIF v_sp IS NULL AND v_uid IS NULL THEN
      v_fez := 'sem_conta';
    ELSIF a.acao = 'revogar' AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v_uid AND r.role::text = 'admin')
          AND NOT private.ha_outro_administrador(v_uid, p_agora) THEN
      v_fez := 'unico_administrador';
    ELSIF a.acao = 'revogar' THEN
      v_fez := 'bloqueado';
      UPDATE public.salespeople SET is_active = false WHERE id = v_sp AND is_active;
      UPDATE auth.users SET banned_until = p_agora + interval '100 years', updated_at = p_agora WHERE id = v_uid;
      DELETE FROM auth.sessions WHERE user_id = v_uid;
    ELSE
      v_fez := 'liberado';
      UPDATE public.salespeople SET is_active = true WHERE id = v_sp AND NOT is_active;
      UPDATE auth.users SET banned_until = NULL, updated_at = p_agora WHERE id = v_uid AND banned_until IS NOT NULL;
    END IF;

    -- O do unico administrador continua a aplicar, e so avisa na primeira vez.
    UPDATE private.acesso_dp SET aplicado_em = CASE WHEN v_fez <> 'unico_administrador' THEN p_agora END, salesperson_id = v_sp, auth_user_id = v_uid, resultado = v_fez
     WHERE evento_id = a.evento_id;
    CONTINUE WHEN v_fez = 'unico_administrador' AND a.resultado = v_fez;
    IF v_fez IN ('bloqueado', 'liberado', 'unico_administrador', 'retirada_vale') OR (v_fez = 'sem_conta' AND a.acao = 'provisionar') THEN
      INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
      SELECT r.user_id, 'acesso_dp', 'security', CASE v_fez WHEN 'unico_administrador' THEN 'critical' WHEN 'retirada_vale' THEN 'high' ELSE 'medium' END,
             CASE v_fez WHEN 'bloqueado' THEN 'Acesso retirado pelo Departamento Pessoal' WHEN 'liberado' THEN 'Acesso devolvido pelo Departamento Pessoal'
                        WHEN 'sem_conta' THEN 'Departamento Pessoal pediu acesso para quem ainda nao tem conta'
                        WHEN 'retirada_vale' THEN 'O acesso nao foi devolvido: ha uma retirada que continua valendo'
                        ELSE 'O Departamento Pessoal pediu para retirar o acesso do unico administrador' END,
             CASE v_fez WHEN 'sem_conta' THEN 'Crie a conta no login do ecossistema. Colaborador ' || a.dp_colaborador_id
                        WHEN 'unico_administrador' THEN 'Nada foi feito: sem ele, ninguem administra o sistema. Quando houver outro administrador, o acesso sai sozinho.'
                        WHEN 'retirada_vale' THEN COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id) || ' continua sem acesso. Confirme com o Departamento Pessoal: se for para entrar, ele libera o Champions de novo.'
                        ELSE COALESCE(v_nome, 'Colaborador ' || a.dp_colaborador_id) END
               || CASE WHEN v_fez = 'bloqueado' AND EXISTS (SELECT 1 FROM private.acesso_dp p WHERE p.dp_colaborador_id = a.dp_colaborador_id AND p.origem = 'acesso' AND p.acao = 'provisionar' AND p.ocorrido_em >= a.ocorrido_em)
                       THEN '. Ha uma devolucao mais nova, dada antes de esta retirada comecar: confirme com o Departamento Pessoal.' ELSE '' END,
             '/configuracoes', jsonb_build_object('evento_id', a.evento_id, 'dp_colaborador_id', a.dp_colaborador_id, 'resultado', v_fez)
        FROM public.user_roles r WHERE r.role::text = 'admin';
    END IF;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$function$
