CREATE OR REPLACE FUNCTION private.tg_quotes_validade_da_proposta()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  c_fuso  constant text := 'America/Sao_Paulo';
  v_hoje  date := (now() AT TIME ZONE c_fuso)::date;
  v_dias  integer;
  v_base  date := v_hoje;
  v_teto  date;
BEGIN
  IF NEW.status IS NULL OR NEW.status NOT IN ('draft', 'sent') THEN
    RETURN NEW;
  END IF;
  -- Editar outro campo de orcamento antigo nao mexe na validade dele.
  IF TG_OP = 'UPDATE'
     AND NEW.valid_until IS NOT DISTINCT FROM OLD.valid_until
     AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT p.validade_dias INTO v_dias FROM public.comercial_parametro_orcamento_vigente() p;
  v_dias := COALESCE(v_dias, 7);

  -- O prazo corre do envio. Ja enviado: vale a data de envio que estava gravada,
  -- para que reenviar ou sincronizar de novo nao empurre o prazo.
  IF NEW.status = 'sent' THEN
    IF TG_OP = 'UPDATE' AND OLD.status = 'sent' THEN
      v_base := COALESCE((OLD.sent_at AT TIME ZONE c_fuso)::date, v_hoje);
    END IF;
    v_base := LEAST(v_base, v_hoje);
  END IF;
  v_teto := v_base + v_dias;

  IF NEW.valid_until IS NULL THEN
    -- Rascunho fica sem data: os dias so comecam a contar no envio.
    IF NEW.status = 'sent' THEN
      NEW.valid_until := v_teto;
    END IF;
  ELSIF NEW.valid_until > v_teto THEN
    IF auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION '[VALIDADE_ACIMA_DO_MAXIMO] A proposta vale no maximo % dias corridos (ate %).',
        v_dias, to_char(v_teto, 'DD/MM/YYYY')
        USING ERRCODE = 'check_violation';
    END IF;
    NEW.valid_until := v_teto;
  END IF;
  RETURN NEW;
END;
$function$
