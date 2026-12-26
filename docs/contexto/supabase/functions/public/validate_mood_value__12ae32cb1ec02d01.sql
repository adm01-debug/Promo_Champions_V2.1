CREATE OR REPLACE FUNCTION public.validate_mood_value()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.mood_value IS NOT NULL AND (NEW.mood_value < 1 OR NEW.mood_value > 5) THEN
    RAISE EXCEPTION 'mood_value must be between 1 and 5';
  END IF;
  RETURN NEW;
END;
$function$
