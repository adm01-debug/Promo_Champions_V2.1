-- Reaplica a guarda de papel do import de feriado, que ficou só no repositório.
--
-- Causa: a 20270119000000 entrou na main pela PR #1586 em 2026-12-17 14:17:04Z com a
-- guarda de papel no corpo de `calendario_feriado_importar`. O run do apply-migration
-- desse mesmo commit (50073634100, 14:17:22Z → 14:17:54Z) terminou "success" mas com
-- `::warning::versão 20270119000000 já registrada — pulando apply`: a versão já estava
-- em `supabase_migrations.schema_migrations`, então o passo de `psql -f` foi pulado e o
-- corpo da função nunca chegou ao banco. A introspecção do banco oficial feita pelo
-- types-sync 1min57s depois (2026-12-17 14:19:51Z) confirma: a função em produção
-- continua sem a guarda. Como a versão está registrada, reeditar aquele arquivo não
-- adianta — o ledger faz o apply pular de novo. Daí uma versão nova.
--
-- Efeito sem esta correção: `calendario_feriado_importar` é SECURITY DEFINER com
-- GRANT EXECUTE para `authenticated`, logo ignora a policy `calendario_feriado_write`.
-- Qualquer usuário autenticado — vendedor incluído — insere e sobrescreve feriado. A
-- tabela alimenta `eh_dia_util`, `dias_uteis_somar/subtrair/entre`,
-- `prazo_politica_avaliar` e `pedido_prazo_registrar`: mexer nela desloca todo prazo em
-- dias úteis e a métrica de pontualidade do pedido.
--
-- Correção: mesmo corpo, mesma assinatura e mesmos grants da 20270119000000, sob versão
-- nova para o apply executar de fato. É idempotente: se o corpo já estiver correto no
-- banco, o CREATE OR REPLACE não muda nada.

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

COMMENT ON FUNCTION public.calendario_feriado_importar(jsonb, text) IS
  'Upsert em lote de feriados por (data, uf). Exige papel admin ou gestor quando chamada por usuário autenticado.';
