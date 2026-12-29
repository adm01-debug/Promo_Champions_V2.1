CREATE OR REPLACE FUNCTION private.colaborador_dp_avisar_sem_par(p_dp text, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  s record;
BEGIN
  SELECT * INTO s FROM private.colaborador_dp_sugestao(p_dp);
  IF s.forca IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.notifications n WHERE n.type = 'dp_desligado_sem_par' AND n.metadata->>'dp_colaborador_id' = p_dp AND n.metadata->>'motivo' = p_motivo) THEN
    INSERT INTO public.notifications (user_id, type, category, priority, title, message, action_url, metadata)
    SELECT r.user_id, 'dp_desligado_sem_par', 'security', 'critical',
           CASE p_motivo WHEN 'desligado' THEN 'Pessoa desligada no Departamento Pessoal ainda sem par aqui' ELSE 'O Departamento Pessoal retirou o acesso de quem ainda esta sem par aqui' END,
           'O login sugerido e ' || COALESCE(s.nome, s.email) || '. Confirme o par para o acesso ser retirado.', '/configuracoes?tab=colaboradores-dp',
           jsonb_build_object('dp_colaborador_id', p_dp, 'motivo', p_motivo) FROM public.user_roles r WHERE r.role::text = 'admin';
  END IF;
END;
$function$
