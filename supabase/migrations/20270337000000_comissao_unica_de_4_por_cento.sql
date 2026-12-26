-- Comissão de 4% para todos (decisão do dono, 25/12/2026).
--
-- Causa: o Champions decidia o percentual sozinho (taxa do mês em
-- `salesperson_commission_configs`, `commission_rules` e
-- `salespeople.commission_rate`), e pagava de 8% a 12%. Quem passa a gerir o
-- percentual, por pessoa e por cargo, é o Departamento Pessoal (DP).
--
-- Ainda não há canal que entregue o percentual do DP a este banco (contrato em
-- docs/contratos/comissao-do-dp.md). Até lá o percentual é o padrão de 4%, lido de
-- app_config ('comissao.percentual_padrao'): muda sem migration nova.
-- `private.fn_commission_rule_for` é a fonte única usada pelos gatilhos de
-- comissão e pelas RPCs das telas: é só ela que muda, e é nela que o
-- percentual do DP entra depois.
--
-- Não apaga nem reescreve nada: as tabelas locais ficam como histórico e
-- nenhuma linha de `commissions` é recalculada aqui.
--
-- Reverter: recriar a função com o corpo de 20270216000000 ou anterior (ver
-- git) e remover o gatilho trg_trava_percentual_comissao_fechada.

INSERT INTO public.app_config (key, value, description)
VALUES ('comissao.percentual_padrao', '4.00'::jsonb,
        'Percentual de comissao usado ate o Departamento Pessoal enviar o de cada pessoa.')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION private.fn_commission_rule_for(
  p_salesperson_id uuid,
  p_category text DEFAULT NULL::text,
  p_amount numeric DEFAULT 0,
  p_month date DEFAULT NULL::date
)
RETURNS TABLE(rule_id uuid, percentage numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  -- DEFINER: app_config tem RLS, e a mesma conta roda na tela do vendedor. Sem a chave
  -- (ou com valor que nao e percentual), 4%.
  SELECT NULL::uuid, COALESCE(
    (SELECT (c.value #>> '{}')::numeric FROM public.app_config c
      WHERE c.key = 'comissao.percentual_padrao'
        AND (c.value #>> '{}') ~ '^[0-9]{1,2}([.][0-9]{1,2})?$'), 4.00);
$function$;

ALTER TABLE public.salespeople ALTER COLUMN commission_rate SET DEFAULT 4.00;

-- Refechar uma venda recalcula comissão `pending` ou `approved`. A aprovada já
-- está fechada: mantém o percentual com que foi aprovada (o valor continua
-- acompanhando a base). A paga nunca é tocada pelos gatilhos; fica coberta igual.
CREATE OR REPLACE FUNCTION private.fn_trava_percentual_comissao_fechada()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  NEW.percentage := OLD.percentage;
  NEW.rule_id := OLD.rule_id;
  NEW.commission_amount := CASE WHEN OLD.status = 'paid' THEN OLD.commission_amount
                                ELSE round(NEW.base_amount * OLD.percentage / 100, 2) END;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION private.fn_trava_percentual_comissao_fechada() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_trava_percentual_comissao_fechada ON public.commissions;
CREATE TRIGGER trg_trava_percentual_comissao_fechada
  BEFORE UPDATE ON public.commissions
  FOR EACH ROW
  WHEN (OLD.status IN ('approved', 'paid') AND NEW.percentage IS DISTINCT FROM OLD.percentage)
  EXECUTE FUNCTION private.fn_trava_percentual_comissao_fechada();
