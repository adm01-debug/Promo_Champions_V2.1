-- Etapa 031: limite do relatorio publico passa a ser persistente.
--
-- O handler de report-embed-public guardava o contador em `new Map()`: memoria
-- do isolate. Cada instancia tinha o seu e o estado sumia no primeiro arranque
-- frio, entao o limite real era N x o configurado.
--
-- Desenho copiado de check_webhook_rate_limit /
-- webhook_dispatch_rate (20261117050000_webhook_ssrf_e_rate_limit.sql): a chave
-- aqui e o id do token do embed, nao o IP -- x-forwarded-for e falsificavel e
-- compartilhado por NAT (_shared/rate-limit.ts).

CREATE TABLE IF NOT EXISTS public.report_embed_rate (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id   uuid NOT NULL
             REFERENCES public.report_embed_tokens(id)
             ON DELETE CASCADE,
  hit_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_embed_rate_token_ts
  ON public.report_embed_rate (token_id, hit_at DESC);

ALTER TABLE public.report_embed_rate ENABLE ROW LEVEL SECURITY;
-- Sem policy: estado interno de contagem, acessivel so por service_role
-- (que bypassa RLS). Nao e dado de usuario.
-- Revogacao explicita: o schema public concede por default privilege neste
-- projeto, e a tabela nao deve nem aparecer para anon/authenticated.
REVOKE ALL ON TABLE public.report_embed_rate FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.report_embed_rate TO service_role;

-- Consome uma vaga da janela e devolve true quando a requisicao e permitida.
-- Limite e janela vem da propria linha do token, para poder calibrar por link.
ALTER TABLE public.report_embed_tokens
  ADD COLUMN IF NOT EXISTS rate_limit_per_minute integer NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS rate_limit_window_seconds integer NOT NULL DEFAULT 60;

CREATE OR REPLACE FUNCTION public.check_report_embed_rate(_token_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit  integer;
  v_window integer;
  v_usado  integer;
BEGIN
  SELECT t.rate_limit_per_minute, t.rate_limit_window_seconds
    INTO v_limit, v_window
  FROM public.report_embed_tokens t
  WHERE t.id = _token_id
  FOR UPDATE;

  IF NOT FOUND THEN RETURN false; END IF;

  -- Limpeza oportunista: o que passou de 10 janelas nao serve mais.
  DELETE FROM public.report_embed_rate r
  WHERE r.token_id = _token_id
    AND r.hit_at < now() - make_interval(secs => v_window * 10);

  SELECT count(*) INTO v_usado
  FROM public.report_embed_rate r
  WHERE r.token_id = _token_id
    AND r.hit_at > now() - make_interval(secs => v_window);

  IF v_usado >= v_limit THEN
    RETURN false;
  END IF;

  INSERT INTO public.report_embed_rate (token_id) VALUES (_token_id);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.check_report_embed_rate(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_report_embed_rate(uuid) TO service_role;

COMMENT ON FUNCTION public.check_report_embed_rate(uuid) IS
  'Consome uma vaga da janela do token de embed e registra o acesso na mesma '
  'transacao. Estado em tabela (nao em memoria do isolate): o limite vale para '
  'todas as instancias da edge. Etapa 031.';