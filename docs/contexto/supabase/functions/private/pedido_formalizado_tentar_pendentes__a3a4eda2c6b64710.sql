CREATE OR REPLACE FUNCTION private.pedido_formalizado_tentar_pendentes(p_limite integer DEFAULT 2000)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  r record;
  v_n integer := 0;
BEGIN
  FOR r IN
    SELECT o.id
      FROM public.evento_publicacao_falha f
      JOIN public.orders o ON o.id::text = f.ids->>'champions_pedido_id'
       AND o.status IN ('confirmed', 'preparing', 'shipped', 'delivered')
     WHERE f.tipo = 'pedido.formalizado' AND f.versao = 2
       AND f.motivo LIKE 'dados_incompletos%' AND f.republicado_em IS NULL
     ORDER BY f.criado_em DESC
     LIMIT p_limite
  LOOP
    BEGIN
      IF (private.pedido_formalizado_publicar(r.id)->>'publicado')::boolean THEN
        v_n := v_n + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'pedido.formalizado do pedido % nao saiu: % (%)', r.id, SQLERRM, SQLSTATE;
    END;
  END LOOP;
  RETURN v_n;
END;
$function$
