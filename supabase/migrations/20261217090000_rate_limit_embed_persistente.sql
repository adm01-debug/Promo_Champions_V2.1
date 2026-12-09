-- Etapa 031: limite do relatório público passa a ser persistente.
--
-- POR QUE ESTA MIGRATION EXISTE
-- O handler de report-embed-public guardava o contador em `new Map()`: memória
-- do isolate. Cada instância tinha o seu e o estado sumia no primeiro arranque
-- frio, então o limite real era N x o configurado. Agora a edge chama
-- check_report_embed_rate(), que conta em tabela e vale para todas as
-- instâncias.
--
-- IDEMPOTENTE: CREATE TABLE/INDEX IF NOT EXISTS, ADD COLUMN IF NOT EXISTS,
-- CREATE OR REPLACE FUNCTION; REVOKE/GRANT podem rodar de novo sem efeito.
-- Reaplicar não zera contadores nem apaga linha.
--
-- DESENHO copiado de check_webhook_rate_limit / webhook_dispatch_rate
-- (20261117050000_webhook_ssrf_e_rate_limit.sql). A chave é o id do token do
-- embed, não o IP: x-forwarded-for é falsificável e compartilhado por NAT
-- (_shared/rate-limit.ts).
--
-- DEPLOY: a edge trata erro da RPC como "libera e registra no log"
-- (fail-open), então não há janela de queda entre o deploy da função e a
-- aplicação desta migration; nesse intervalo o limite fica sem efeito.

-- ---------------------------------------------------------------------------
-- 1. Limite e janela por token (calibráveis por link, sem nova migration)
-- ---------------------------------------------------------------------------
ALTER TABLE public.report_embed_tokens
  ADD COLUMN IF NOT EXISTS rate_limit_per_minute integer NOT NULL DEFAULT 60
    CHECK (rate_limit_per_minute > 0),
  ADD COLUMN IF NOT EXISTS rate_limit_window_seconds integer NOT NULL DEFAULT 60
    CHECK (rate_limit_window_seconds > 0);

-- ---------------------------------------------------------------------------
-- 2. Contador: uma linha por acesso permitido
-- ---------------------------------------------------------------------------
-- Sem updated_at de propósito: tabela append-only (só INSERT e DELETE de
-- limpeza), a linha nunca é alterada.
CREATE TABLE IF NOT EXISTS public.report_embed_rate (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid NOT NULL
           REFERENCES public.report_embed_tokens(id)
           ON DELETE CASCADE,
  hit_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_embed_rate_token_ts
  ON public.report_embed_rate (token_id, hit_at DESC);

ALTER TABLE public.report_embed_rate ENABLE ROW LEVEL SECURITY;
-- Sem policy: estado interno de contagem, acessível só por service_role
-- (que ignora RLS). Não é dado de usuário.
-- Revogação explícita: o schema public concede por default privilege neste
-- projeto, e a tabela não deve nem aparecer para anon/authenticated.
REVOKE ALL ON TABLE public.report_embed_rate FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.report_embed_rate TO service_role;

-- ---------------------------------------------------------------------------
-- 3. RPC: consome uma vaga da janela; true = requisição permitida
-- ---------------------------------------------------------------------------
-- SECURITY DEFINER (exceção justificada à regra de preferir INVOKER): a função
-- trava a linha do token (FOR UPDATE) para serializar acessos concorrentes do
-- mesmo link e grava/apaga na tabela de contagem; fazer isso como INVOKER
-- dependeria do privilégio padrão de service_role em report_embed_tokens, que
-- não foi conferido no banco. Quem pode chamar é só service_role (REVOKE/GRANT
-- abaixo) e search_path está fixado.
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

  -- Limpeza oportunista: o que passou de 10 janelas não serve mais.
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
  'transação. Estado em tabela (não em memória do isolate): o limite vale para '
  'todas as instâncias da edge. Etapa 031.';
