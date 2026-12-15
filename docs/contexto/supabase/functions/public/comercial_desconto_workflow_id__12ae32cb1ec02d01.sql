CREATE OR REPLACE FUNCTION public.comercial_desconto_workflow_id()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_id uuid;
BEGIN
  SELECT id INTO v_id
  FROM public.approval_workflows
  WHERE workflow_type = 'discount' AND is_active = true
  ORDER BY created_at
  LIMIT 1;

  IF v_id IS NULL THEN
    INSERT INTO public.approval_workflows (
      name, workflow_type, description, required_approvers, is_active, created_by
    ) VALUES (
      'Desconto acima da alcada do vendedor',
      'discount',
      'Decisao 14/12/2026: aprovacao do Coordenador Comercial, sem teto e sem segundo nivel, prazo de 2h uteis.',
      1,
      true,
      auth.uid()
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$function$
