-- pre-migration: SELECT CASE WHEN EXISTS (
--   SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--   WHERE n.nspname = 'public' AND p.proname = 'origem_de_embed_permitida'
-- ) THEN 1 ELSE 0 END
--
-- EXP-01: a tela "Relatórios Personalizados > Links" promete restringir o link
-- a uma lista de domínios (embedded_report_tokens.allowed_domains) e, até
-- 20270212000000, nada verificava. A regra agora vive em
-- public.origem_de_embed_permitida, chamada por get_embedded_report_by_token.
-- Esta suíte repete, em SQL, a mesma matriz do teste do predicado em
-- TypeScript (src/components/reporting/reportSchedulePure.test.ts:146-150), que
-- é o espelho da mesma regra.
DO $$
DECLARE
  v_assinatura text;
BEGIN
  -- 1. Sem lista: não restringe.
  IF public.origem_de_embed_permitida(ARRAY[]::text[], 'https://x.com', true) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'allowed_domains vazio passou a bloquear — todo link sem restrição pararia de abrir';
  END IF;
  IF public.origem_de_embed_permitida(NULL, 'https://x.com', true) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'allowed_domains NULL passou a bloquear — token antigo pararia de abrir';
  END IF;

  -- 2. Fora de iframe: não restringe (o link interno exige login).
  IF public.origem_de_embed_permitida(ARRAY['a.com'], NULL, false) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'link aberto direto (sem iframe) passou a ser bloqueado pela lista de domínios';
  END IF;

  -- 3. Dentro de iframe: host igual ou subdomínio do permitido entra.
  IF public.origem_de_embed_permitida(ARRAY['a.com'], 'https://app.a.com/p', true) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'subdomínio do domínio permitido foi bloqueado — embed legítimo fora do ar';
  END IF;

  -- 4. Dentro de iframe: origem de fora é recusada. É a regressão que importa.
  IF public.origem_de_embed_permitida(ARRAY['a.com'], 'https://b.com', true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'origem fora da lista foi liberada — a restrição de domínio do link voltou a ser só enfeite de tela';
  END IF;
  IF public.origem_de_embed_permitida(ARRAY['a.com'], NULL, true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'iframe sem origem conhecida foi liberado — basta esconder o Referer para furar a restrição';
  END IF;
  IF public.origem_de_embed_permitida(ARRAY['a.com'], 'https://xa.com', true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'sufixo de domínio sem o ponto (xa.com vs a.com) foi liberado';
  END IF;
  -- '_' é curinga em LIKE: 'a_com' não pode casar com 'a.com'.
  IF public.origem_de_embed_permitida(ARRAY['a_com'], 'https://sub.a.com', true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'domínio com _ virou curinga — qualquer origem parecida entraria';
  END IF;

  -- 5. get_embedded_report_by_token precisa continuar recebendo o contexto, ou
  -- o predicado acima nunca é consultado (a assinatura de 1 argumento ignorava
  -- allowed_domains).
  SELECT pg_get_function_identity_arguments(p.oid) INTO v_assinatura
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'get_embedded_report_by_token';

  IF v_assinatura IS NULL THEN
    RAISE EXCEPTION 'get_embedded_report_by_token não existe — o link interno de relatório não abre';
  END IF;
  IF position('boolean' IN v_assinatura) = 0 OR position('text' IN v_assinatura) = 0 THEN
    RAISE EXCEPTION 'get_embedded_report_by_token voltou à assinatura sem origem/iframe (%) — allowed_domains deixa de ser verificado', v_assinatura;
  END IF;
  IF position('origem_de_embed_permitida' IN pg_get_functiondef(
       (SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'public' AND p.proname = 'get_embedded_report_by_token' LIMIT 1))) = 0 THEN
    RAISE EXCEPTION 'get_embedded_report_by_token não chama mais origem_de_embed_permitida — restrição de domínio sem guarda';
  END IF;

  RAISE NOTICE 'origem_de_embed_permitida OK; get_embedded_report_by_token(%)', v_assinatura;
END $$;
