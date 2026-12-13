-- Etapa 119 — Tirar o salario e o LTV fixos do painel de ROI.
--
-- Antes: `useROIDashboard` usava `BASE_SALARY_MONTHLY = 3500` e calculava
-- `ltv = ticket medio * 2.5` — os dois literais no codigo, numa tela usada para
-- decidir contratacao. Ninguem conseguia dizer de onde vinham os numeros.
--
-- Agora as duas premissas vivem em `public.app_config` (mesma tabela que ja
-- guarda SLA de leads e niveis de XP). O seed usa EXATAMENTE os valores que
-- estavam no codigo, entao nenhum ROI muda ate alguem editar a configuracao.
--
-- As chaves sao exatamente as que `src/lib/roiPremissas.ts` le
-- (`CHAVE_SALARIO_ROI` e `CHAVE_LTV_ROI`); nome diferente aqui faria a
-- tela cair no padrao sem avisar.
--
-- `ON CONFLICT DO NOTHING` de proposito: se a chave ja existir, o valor vigente
-- e preservado.

INSERT INTO public.app_config (key, value, description) VALUES
  ('roi.base_salary_monthly', '3500'::jsonb,
   'Salario base mensal usado no custo estimado do painel de ROI por vendedor (R$).'),
  ('roi.ltv_multiplier', '2.5'::jsonb,
   'Fator de recompra aplicado ao ticket medio para estimar o LTV no painel de ROI.')
ON CONFLICT (key) DO NOTHING;
