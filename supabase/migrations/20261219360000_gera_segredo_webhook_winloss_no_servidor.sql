-- types-drift: pre-migration
-- Etapa 093 do plano de QA (docs/qa/04-PLANO.md) — achado A-102.
--
-- Problema: a criação de assinatura de webhook (src/hooks/win-loss/
-- useWebhookSubscriptions.ts) fazia INSERT direto na tabela sem gravar
-- `secret`, e a listagem fazia `select('*')`, devolvendo o segredo (quando
-- existia) a qualquer admin que abrisse a tela. Resultado: toda assinatura
-- criada pela tela disparava entregas sem assinatura HMAC (retry.ts só
-- assina quando `sub.secret` existe — ver migration da Etapa 092).
--
-- Correção: o segredo passa a nascer no servidor, nesta função, e é
-- devolvido uma única vez (no retorno do INSERT) para o admin copiar. O
-- cliente nunca mais envia nem lê `secret` — a leitura da tabela usa lista
-- explícita de colunas (padrão em src/hooks/dialer/useClickToCall.ts).
--
-- Assinaturas criadas antes desta migration continuam com secret NULL;
-- ficam sem assinatura nas entregas até o admin gerar um segredo novo para
-- elas (recriar a assinatura — não há UI de "gerar depois" neste escopo).

CREATE OR REPLACE FUNCTION public.create_winloss_webhook_subscription(
  p_url text,
  p_events text[]
)
RETURNS TABLE(id uuid, secret text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_secret text;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF NOT has_role(v_uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem criar webhooks.' USING ERRCODE = '42501';
  END IF;

  IF p_url IS NULL OR p_url !~ '^https?://' THEN
    RAISE EXCEPTION 'URL inválida.' USING ERRCODE = '22023';
  END IF;

  -- segredo CSPRNG (gen_random_bytes via pgcrypto), 32 bytes em hex = 64 chars
  v_secret := encode(gen_random_bytes(32), 'hex');

  INSERT INTO public.winloss_webhook_subscriptions (url, events, secret, created_by)
  VALUES (
    p_url,
    coalesce(p_events, ARRAY['critical_pattern', 'anomaly', 'perf_drop']),
    v_secret,
    v_uid
  )
  RETURNING winloss_webhook_subscriptions.id INTO v_id;

  RETURN QUERY SELECT v_id, v_secret;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_winloss_webhook_subscription(text, text[])
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_winloss_webhook_subscription(text, text[])
  TO authenticated;

COMMENT ON FUNCTION public.create_winloss_webhook_subscription(text, text[]) IS
  'Etapa 093 (04-PLANO.md, A-102): cria assinatura de webhook winloss com segredo gerado no servidor, devolvido uma única vez. Checa admin no corpo (SECURITY DEFINER).';
