-- types-drift: pre-migration
-- Restrição de domínio do link interno de relatório passa a valer no servidor.
--
-- Causa: a tela "Relatórios Personalizados > Links" coleta os domínios
-- ("Domínios permitidos (iframe)", src/components/reporting/ReportLinksPanel.tsx:264),
-- grava em embedded_report_tokens.allowed_domains (ReportLinksPanel.tsx:115;
-- coluna criada em 20260416234424, linha 107) e exibe a lista como restrição
-- vigente (ReportLinksPanel.tsx:188-190). Nada verificava: a RPC que resolve o
-- link, get_embedded_report_by_token (20260416234424, linha 173), nunca leu a
-- coluna, e a página que abre o link (src/pages/EmbeddedReportByTokenPage.tsx)
-- também não. O predicado existia só em TypeScript e sem chamador em src/
-- (src/components/reporting/reportSchedulePure.ts:194, origemPermitida).
-- Resultado: link "restrito a app.empresa.com" abria embutido em qualquer site.
--
-- Correção: a mesma regra de origemPermitida vira função SQL
-- (origem_de_embed_permitida) e get_embedded_report_by_token recusa o token
-- antes de devolver qualquer dado do relatório — e sem contar a visualização.
--
-- Por que a origem chega como argumento, e não por cabeçalho: o Origin/Referer
-- que chega à RPC é o do próprio app (a requisição parte da página do
-- relatório), nunca o do site que embute o iframe. Só o código da página
-- embutida enxerga o ancestral (location.ancestorOrigins / document.referrer), e
-- esse código é isolado de quem embute pela same-origin policy — portanto quem
-- embute não consegue forjá-lo. A página mede, o banco decide: assim o dado do
-- relatório nem sai do servidor quando a origem não é autorizada.
--
-- A assinatura de 1 argumento é removida porque CREATE OR REPLACE não
-- acrescenta parâmetro, e manter as duas sobrecargas deixaria a chamada com um
-- argumento só ambígua ("function is not unique").

-- Mesma regra de src/components/reporting/reportSchedulePure.ts:194-208:
-- lista vazia não restringe; fora de iframe não restringe; dentro de iframe o
-- host da origem precisa ser igual ao permitido ou subdomínio dele.
CREATE OR REPLACE FUNCTION public.origem_de_embed_permitida(
  _permitidos text[],
  _origem text,
  _em_iframe boolean
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
  WITH ctx AS (
    -- Equivale a new URL(origem).hostname: sem esquema não há host (o
    -- TypeScript devolve false porque new URL lança), e a porta fica de fora.
    SELECT substring(lower(COALESCE(_origem, '')) FROM '^[a-z][a-z0-9+.-]*://([^/?#:]+)') AS host
  )
  SELECT CASE
    WHEN _permitidos IS NULL OR array_length(_permitidos, 1) IS NULL THEN true
    WHEN NOT COALESCE(_em_iframe, false) THEN true
    ELSE EXISTS (
      SELECT 1
        FROM ctx, unnest(_permitidos) AS d(dominio)
       WHERE ctx.host IS NOT NULL
         AND ctx.host <> ''
         AND NULLIF(lower(d.dominio), '') IS NOT NULL
         AND (
           ctx.host = lower(d.dominio)
           -- right()/length() em vez de LIKE: domínio com '_' ou '%' não pode
           -- virar curinga e liberar origem alheia.
           OR right(ctx.host, length(d.dominio) + 1) = '.' || lower(d.dominio)
         )
    )
  END
$$;

REVOKE ALL ON FUNCTION public.origem_de_embed_permitida(text[], text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.origem_de_embed_permitida(text[], text, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION public.origem_de_embed_permitida(text[], text, boolean) TO authenticated, service_role;

COMMENT ON FUNCTION public.origem_de_embed_permitida(text[], text, boolean) IS
  'Origem permitida para embedded_report_tokens.allowed_domains. Lista vazia ou fora de iframe não restringe; dentro de iframe exige host igual ao permitido ou subdomínio dele. Espelha origemPermitida (src/components/reporting/reportSchedulePure.ts).';

DROP FUNCTION IF EXISTS public.get_embedded_report_by_token(uuid);

CREATE OR REPLACE FUNCTION public.get_embedded_report_by_token(
  _token uuid,
  _origem text DEFAULT NULL,
  _em_iframe boolean DEFAULT false
)
RETURNS TABLE(report_id uuid, report_name text, report_entity text, report_config jsonb, is_valid boolean, reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _t RECORD;
  _r RECORD;
BEGIN
  SELECT * INTO _t FROM public.embedded_report_tokens WHERE public_token = _token AND is_active = true;
  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::JSONB, false, 'Token inválido';
    RETURN;
  END IF;
  IF _t.expires_at IS NOT NULL AND _t.expires_at < now() THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::JSONB, false, 'Token expirado';
    RETURN;
  END IF;
  -- Antes de qualquer dado do relatório e antes de contar a visualização: token
  -- aberto em origem não autorizada não devolve nem o nome do relatório.
  IF NOT public.origem_de_embed_permitida(_t.allowed_domains, _origem, _em_iframe) THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::JSONB, false, 'Domínio de origem não autorizado';
    RETURN;
  END IF;
  SELECT * INTO _r FROM public.custom_reports WHERE id = _t.report_id;
  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::JSONB, false, 'Relatório removido';
    RETURN;
  END IF;
  -- Track view
  UPDATE public.embedded_report_tokens
    SET view_count = view_count + 1, last_viewed_at = now()
    WHERE id = _t.id;
  RETURN QUERY SELECT _r.id, _r.name, _r.entity, _r.config, true, NULL::TEXT;
END;
$function$;

-- Mesmos grants de antes do DROP (anon continua de fora: o link interno exige
-- login, e o compartilhamento sem login é o embed público).
REVOKE ALL ON FUNCTION public.get_embedded_report_by_token(uuid, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_embedded_report_by_token(uuid, text, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_embedded_report_by_token(uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_embedded_report_by_token(uuid, text, boolean) TO service_role;

COMMENT ON FUNCTION public.get_embedded_report_by_token(uuid, text, boolean) IS
  'Resolve o link interno de relatório. Recusa com "Domínio de origem não autorizado" quando o token tem allowed_domains e a página está embutida em origem fora da lista; nesse caso não conta visualização.';
