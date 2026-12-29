CREATE OR REPLACE FUNCTION public.jsonb_pii_tem_alvo(p_valor jsonb, p_alvos text[])
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Cada alvo e testado com position(), nunca com unnest() nem com LIKE
  -- '%'||x||'%': as duas formas medidas em producao custavam 20s+ por coluna
  -- em audit_logs (132k linhas) porque o valor do array era recoletado linha a
  -- linha. Aqui a expressao e constante e so a conversao jsonb->text incide
  -- sobre a linha.
  SELECT p_valor IS NOT NULL AND (
         position(p_alvos[1] IN p_valor::text) > 0
      OR (p_alvos[2] IS NOT NULL AND position(p_alvos[2] IN p_valor::text) > 0)
      OR (p_alvos[3] IS NOT NULL AND position(p_alvos[3] IN p_valor::text) > 0)
      OR (p_alvos[4] IS NOT NULL AND position(p_alvos[4] IN p_valor::text) > 0)
      OR (p_alvos[1] IS NOT NULL AND regexp_replace(p_alvos[1], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[1], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[2] IS NOT NULL AND regexp_replace(p_alvos[2], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[2], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[3] IS NOT NULL AND regexp_replace(p_alvos[3], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[3], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (p_alvos[4] IS NOT NULL AND regexp_replace(p_alvos[4], '\D', '', 'g') <> ''
          AND position(regexp_replace(p_alvos[4], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
  );
$function$
