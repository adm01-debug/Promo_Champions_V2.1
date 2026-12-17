-- Fecha a escrita do calendário de feriados pela RPC de importação.
--
-- Causa: `calendario_feriado_importar` nasceu em 20261230140000 como SECURITY DEFINER
-- com GRANT EXECUTE para `authenticated` e NENHUMA checagem de papel no corpo. Por ser
-- DEFINER ela ignora a policy `calendario_feriado_write` (que exige admin/gestor), então
-- qualquer usuário autenticado — inclusive vendedor — podia inserir e sobrescrever
-- feriado. A tabela alimenta `eh_dia_util`, `dias_uteis_somar/subtrair/entre`,
-- `prazo_politica_avaliar` e `pedido_prazo_registrar`: mexer nela desloca todo prazo em
-- dias úteis e a métrica de pontualidade do pedido.
--
-- Correção: mesma assinatura e mesmos grants, com guarda de papel no corpo. Vendedor
-- passa a receber FORBIDDEN; admin/gestor e service_role seguem importando.

CREATE OR REPLACE FUNCTION public.calendario_feriado_importar(
  _feriados jsonb,
  _origem text DEFAULT 'departamento_pessoal'
)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_item jsonb;
  v_total integer := 0;
  v_data date;
  v_uf text;
BEGIN
  -- Guarda de papel: a função é DEFINER e por isso não é filtrada pela policy
  -- `calendario_feriado_write`. service_role (jobs do Departamento Pessoal) entra sem
  -- usuário no JWT e continua autorizado.
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_manager(auth.uid()) THEN
    RAISE EXCEPTION 'FORBIDDEN: importar feriado exige papel admin ou gestor'
      USING ERRCODE = '42501';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(_feriados, '[]'::jsonb)) LOOP
    v_data := NULLIF(v_item->>'data', '')::date;
    v_uf := NULLIF(upper(v_item->>'uf'), '');
    CONTINUE WHEN v_data IS NULL;

    INSERT INTO public.calendario_feriado (data, nome, uf, origem)
    VALUES (v_data, COALESCE(NULLIF(v_item->>'nome', ''), 'Feriado'), v_uf, COALESCE(_origem, 'departamento_pessoal'))
    ON CONFLICT (data, COALESCE(uf, '')) DO UPDATE
      SET nome = EXCLUDED.nome, origem = EXCLUDED.origem;

    v_total := v_total + 1;
  END LOOP;

  RETURN v_total;
END;
$$;

REVOKE ALL ON FUNCTION public.calendario_feriado_importar(jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.calendario_feriado_importar(jsonb, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.calendario_feriado_importar(jsonb, text) TO authenticated, service_role;

-- A tela /admin/calendario-feriados cadastra e remove feriado avulso direto na tabela.
-- Esses grants já existem no banco oficial; registrá-los aqui mantém o schema
-- reproduzível a partir das migrations. Quem filtra continua sendo a policy
-- `calendario_feriado_write` (admin/gestor), não o grant.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendario_feriado TO authenticated;

COMMENT ON FUNCTION public.calendario_feriado_importar(jsonb, text) IS
  'Upsert em lote de feriados por (data, uf). Exige papel admin ou gestor quando chamada por usuário autenticado.';
