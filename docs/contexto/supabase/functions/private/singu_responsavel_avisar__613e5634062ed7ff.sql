CREATE OR REPLACE FUNCTION private.singu_responsavel_avisar(p_empresa text, p_motivo text, p_responsavel text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_corpo text;
BEGIN
  v_corpo := CASE p_motivo
    WHEN 'vendedor_desconhecido' THEN 'O responsavel do Singu ainda nao tem cadastro de vendedor aqui. A carteira ficou como estava.'
    WHEN 'vendedor_inativo' THEN 'O responsavel do Singu esta inativo aqui. A carteira ficou como estava.'
    WHEN 'cliente_sem_vinculo' THEN 'Nenhum cliente daqui esta ligado a esta empresa do Singu. A carteira ficou como estava.'
    WHEN 'cliente_ambiguo' THEN 'Ha mais de um cliente daqui ligado a esta empresa do Singu. Nenhum foi trocado.'
    ELSE 'O aviso de responsavel do Singu nao pode ser aplicado. A carteira ficou como estava.'
  END;
  INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
  SELECT r.user_id, 'singu_responsavel_pendente', 'sales', 'high',
         'O Singu trocou o responsavel por uma empresa e o Champions nao conseguiu aplicar',
         v_corpo, '/crm/clientes?pendencia=singu',
         jsonb_build_object('singu_empresa_id', p_empresa, 'singu_responsavel_id', p_responsavel, 'motivo', p_motivo)
    FROM public.user_roles r
   WHERE r.role::text = 'admin'
     AND NOT EXISTS (
       SELECT 1 FROM public.notifications n
        WHERE n.user_id = r.user_id AND n.type = 'singu_responsavel_pendente'
          AND n.metadata->>'singu_empresa_id' = p_empresa
          AND n.metadata->>'singu_responsavel_id' = p_responsavel
          AND n.metadata->>'motivo' = p_motivo);
  UPDATE private.singu_responsavel_pendente u
     SET avisado_em = now()
   WHERE u.singu_empresa_id = p_empresa AND u.singu_responsavel_id = p_responsavel
     AND u.motivo = p_motivo AND u.avisado_em IS NULL;
END;
$function$
