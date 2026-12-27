-- types-drift: pre-migration
-- Quem aprova alteracao de pedido pode ser cadastrado antes de ter conta no Champions.
--
-- Causa: o cadastro so aceitava e-mail de quem ja tem conta. As pessoas de Compras, Financeiro e
-- Arte-final ainda nao tem: a conta vem do cadastro de pessoas, e ate la toda alteracao parava.
--
-- 1. private.alteracao_pedido_aprovador_previsto guarda a area e o e-mail de quem vai aprovar.
-- 2. public.alteracao_pedido_aprovador_definir: e-mail sem conta confirmada entra como previsto, em vez
--    de ser recusado. Tirar vale para os dois casos.
-- 3. Quando a conta com aquele e-mail existe e o e-mail esta confirmado, a pessoa passa a aprovar
--    sozinha, e e avisada das alteracoes abertas. Conta com e-mail nao confirmado nao recebe nada.
-- 4. public.alteracao_pedido_aprovadores devolve tambem os previstos, sem user_id.
--
-- Nenhuma conta e criada, e ninguem e cadastrado aqui: quem cadastra e o administrador, na tela.
--
-- Rollback: DROP do gatilho trg_aprovador_previsto_chegou em auth.users e da funcao dele; recriar as duas
-- funcoes publicas do schema.sql anterior. A tabela pode ficar.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS private.alteracao_pedido_aprovador_previsto (
  area           text NOT NULL CHECK (area IN ('comercial', 'compras', 'financeiro', 'arte_final')),
  email          text NOT NULL CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%._%'),
  registrado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  registrado_em  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (area, email)
);
COMMENT ON TABLE private.alteracao_pedido_aprovador_previsto IS
  'Quem vai aprovar alteracao de pedido e ainda nao tem conta. Sai daqui sozinho quando a conta chega com o e-mail confirmado.';
ALTER TABLE private.alteracao_pedido_aprovador_previsto ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.alteracao_pedido_aprovador_previsto FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovador_definir(p_area text, p_email text, p_ativo boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(btrim(COALESCE(p_email, '')));
  v_user  uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  IF p_ativo IS NULL OR p_area IS NULL OR p_area NOT IN ('comercial', 'compras', 'financeiro', 'arte_final') THEN
    RAISE EXCEPTION '[AREA_INVALIDA] Escolha a area de quem aprova.' USING ERRCODE = '22023';
  END IF;
  IF v_email NOT LIKE '%_@_%._%' OR v_email ~ '\s' THEN
    RAISE EXCEPTION '[EMAIL_INVALIDO] Confira o e-mail.' USING ERRCODE = '22023';
  END IF;

  -- Sem e-mail confirmado ninguem provou que a conta e daquela pessoa.
  SELECT u.id INTO v_user FROM auth.users u
   WHERE lower(u.email) = v_email AND (u.email_confirmed_at IS NOT NULL OR NOT p_ativo)
   LIMIT 1;

  IF v_user IS NOT NULL THEN
    INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
    SELECT p_area, v_user, p_ativo, auth.uid()
     WHERE p_ativo OR EXISTS (SELECT 1 FROM public.alteracao_pedido_aprovador a WHERE a.area = p_area AND a.user_id = v_user)
    ON CONFLICT (area, user_id) DO UPDATE
      SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  END IF;
  IF p_ativo AND v_user IS NULL THEN
    INSERT INTO private.alteracao_pedido_aprovador_previsto (area, email, registrado_por)
    VALUES (p_area, v_email, auth.uid())
    ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM private.alteracao_pedido_aprovador_previsto WHERE area = p_area AND email = v_email;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
  VALUES (auth.uid(), 'alteracao_pedido_aprovador', 'user', COALESCE(v_user::text, v_email),
          jsonb_build_object('area', p_area, 'ativo', p_ativo, 'previsto', v_user IS NULL));
END;
$$;

-- Os previstos vem com user_id vazio.
CREATE OR REPLACE FUNCTION public.alteracao_pedido_aprovadores()
RETURNS TABLE(area text, user_id uuid, email text, nome text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT a.area, a.user_id, u.email::text, s.name
    FROM public.alteracao_pedido_aprovador a
    JOIN auth.users u ON u.id = a.user_id
    LEFT JOIN public.salespeople s ON s.auth_user_id = a.user_id
   WHERE a.ativo
  UNION ALL
  SELECT p.area, NULL::uuid, p.email, NULL::text
    FROM private.alteracao_pedido_aprovador_previsto p
   ORDER BY 1, 3;
END;
$$;

CREATE OR REPLACE FUNCTION private.tg_aprovador_previsto_chegou()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  r       record;
  v_areas text[] := '{}';
BEGIN
  IF NEW.email IS NULL OR NEW.email_confirmed_at IS NULL THEN
    RETURN NULL;
  END IF;
  FOR r IN
    DELETE FROM private.alteracao_pedido_aprovador_previsto p WHERE p.email = lower(NEW.email::text) RETURNING p.*
  LOOP
    INSERT INTO public.alteracao_pedido_aprovador (area, user_id, ativo, alterado_por)
    VALUES (r.area, NEW.id, true, r.registrado_por)
    ON CONFLICT (area, user_id) DO UPDATE
      SET ativo = true, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, changes)
    VALUES (r.registrado_por, 'alteracao_pedido_aprovador', 'user', NEW.id::text,
            jsonb_build_object('area', r.area, 'ativo', true, 'previsto_desde', r.registrado_em));
    v_areas := v_areas || r.area;
  END LOOP;
  -- As que ja estao abertas esperavam por estas areas: quem chega fica sabendo, uma vez por alteracao.
  PERFORM private.alteracao_pedido_avisar(ARRAY[NEW.id], a.order_id, 'Alteracao de pedido aguardando sua aprovacao', a.motivo)
     FROM public.alteracao_pedido a
    WHERE a.status = 'em_aprovacao' AND a.solicitado_por IS DISTINCT FROM NEW.id
      AND EXISTS (SELECT 1 FROM unnest(v_areas) x
                   WHERE NOT EXISTS (SELECT 1 FROM public.alteracao_pedido_decisao d WHERE d.alteracao_id = a.id AND d.area = x));
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Criar conta e entrar no sistema valem mais que este cadastro: o previsto continua na lista.
  RAISE WARNING 'aprovador previsto nao foi ligado a conta %: % (%)', NEW.id, SQLERRM, SQLSTATE;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_aprovador_previsto_chegou ON auth.users;
CREATE TRIGGER trg_aprovador_previsto_chegou
  AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.tg_aprovador_previsto_chegou();

REVOKE ALL ON FUNCTION private.tg_aprovador_previsto_chegou() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.alteracao_pedido_aprovador_definir(text, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.alteracao_pedido_aprovadores() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_aprovador_definir(text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.alteracao_pedido_aprovadores() TO authenticated;

COMMIT;
