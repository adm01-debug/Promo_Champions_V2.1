CREATE OR REPLACE FUNCTION public.registrar_versao_cadencia()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_kind text;
  v_snapshot jsonb;
  v_nome text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_kind := CASE WHEN NEW.origem_id IS NOT NULL THEN 'duplicacao' ELSE 'criacao' END;
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    v_kind := CASE WHEN NEW.is_active THEN 'ativacao' ELSE 'desativacao' END;
  ELSE
    v_kind := 'edicao';
  END IF;

  SELECT jsonb_build_object(
    'cadencia', to_jsonb(NEW),
    'passos', COALESCE((
      SELECT jsonb_agg(to_jsonb(s) - 'singu_variables' ORDER BY s.step_order, s.id)
      FROM public.cadence_steps s WHERE s.cadence_id = NEW.id
    ), '[]'::jsonb)
  ) INTO v_snapshot;

  v_nome := COALESCE(
    nullif(auth.jwt() ->> 'email', ''),
    nullif(auth.jwt() ->> 'sub', '')
  );

  INSERT INTO public.cadence_versions
    (cadence_id, version, change_kind, snapshot, changed_by, changed_by_name)
  VALUES (NEW.id, NEW.version, v_kind, v_snapshot, auth.uid(), v_nome);

  RETURN NULL;
END;
$function$
