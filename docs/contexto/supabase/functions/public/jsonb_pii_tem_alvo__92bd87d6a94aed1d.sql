CREATE OR REPLACE FUNCTION public.jsonb_pii_tem_alvo(p_valor jsonb, p_alvos text[])
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Pre-filtro de custo baixo para a varredura de PII (F2720): descarta a linha
  -- sem chamar jsonb_folhas quando o alvo nem aparece no texto do jsonb.
  --
  -- MEDIDO em producao (audit_logs, 132.890 linhas, 4 colunas JSONB), custo de
  -- filtrar as 4 colunas de uma vez:
  --   EXISTS + jsonb_folhas por coluna -> >120s (estoura o statement_timeout);
  --   unnest(p_alvos) dentro da funcao  -> 20s+ por coluna;
  --   LIKE '%'||a||'%'                  -> 20s+ por coluna;
  --   posicao fixa com IS NOT NULL      -> 5s. E esta.
  -- O array e indexado por numero fixo e nao e percorrido por unnest: em
  -- funcao IMMUTABLE chamada por linha, o corpo com unnest() e reavaliado
  -- linha a linha, e o custo do filtro passa a dominar a varredura.
  --
  -- GUARDA: position('' IN x) devolve 1 em PostgreSQL -- alvo vazio casaria com
  -- TODA linha. Os alvos 2..4 so entram quando IS NOT NULL (alvo nao informado
  -- e NULL no array), e o filtro por digitos exige ao menos um digito no alvo.
  --
  -- Duas formas, porque o dado pode estar gravado assim ou assado:
  --   (a) substring literal (e-mail, uuid, ip);
  --   (b) substring dos SO digitos (telefone "11 99999-8888" contem 11999998888).
  -- A forma (b) e obrigatoria: o teste completo casa telefone comparando
  -- somente digitos, e sem ela o pre-filtro descartaria telefone formatado --
  -- exatamente o que sucedeu na primeira versao deste conserto.
  SELECT p_valor IS NOT NULL AND (
         position(p_alvos[1] IN p_valor::text) > 0
      OR (p_alvos[2] IS NOT NULL AND position(p_alvos[2] IN p_valor::text) > 0)
      OR (p_alvos[3] IS NOT NULL AND position(p_alvos[3] IN p_valor::text) > 0)
      OR (p_alvos[4] IS NOT NULL AND position(p_alvos[4] IN p_valor::text) > 0)
      OR (coalesce(p_alvos[1], '') ~ '[0-9]'
          AND position(regexp_replace(p_alvos[1], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (coalesce(p_alvos[2], '') ~ '[0-9]'
          AND position(regexp_replace(p_alvos[2], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (coalesce(p_alvos[3], '') ~ '[0-9]'
          AND position(regexp_replace(p_alvos[3], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
      OR (coalesce(p_alvos[4], '') ~ '[0-9]'
          AND position(regexp_replace(p_alvos[4], '\D', '', 'g')
                       IN regexp_replace(p_valor::text, '\D', '', 'g')) > 0)
  );
$function$
