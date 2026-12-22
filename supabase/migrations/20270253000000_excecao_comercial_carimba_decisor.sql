-- Excecao comercial: carimbar quem decidiu.
--
-- A tabela public.comercial_excecao ja nasceu com a coluna decidido_por e com a
-- chave estrangeira para auth.users (migration 20261230130000_politica_frete_e_prazo.sql:57),
-- mas NENHUM caminho de escrita jamais gravou a coluna: o unico UPDATE de decisao
-- (src/hooks/comercial/useComercialPoliticas.ts, useDecidirExcecao) grava so decisao,
-- decidido_em e observacao. Resultado: a linha da excecao diz o QUE foi decidido e
-- QUANDO, mas nunca QUEM — a auditoria so se reconstroi indo no historico.
--
-- O conserto fica no banco, nao no front, para que nenhum caminho futuro (outra tela,
-- edge function, script) esqueca de novo. O gatilho e BEFORE, entao o gatilho de
-- historico (trg_comercial_excecao_historico, AFTER UPDATE) ja grava o valor carimbado.
--
-- O carimbo nunca sobrescreve um valor informado de proposito na mesma escrita:
-- so preenche quando o chamador nao mexeu na coluna.

CREATE OR REPLACE FUNCTION public.carimbar_decisor_excecao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.decisao IS NOT NULL THEN
      IF NEW.decidido_por IS NULL THEN
        NEW.decidido_por := auth.uid();
      END IF;
      IF NEW.decidido_em IS NULL THEN
        NEW.decidido_em := now();
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: so carimba quando a decisao em si mudou.
  IF NEW.decisao IS DISTINCT FROM OLD.decisao AND NEW.decisao IS NOT NULL THEN
    IF NEW.decidido_por IS NOT DISTINCT FROM OLD.decidido_por THEN
      NEW.decidido_por := COALESCE(auth.uid(), NEW.decidido_por);
    END IF;
    IF NEW.decidido_em IS NOT DISTINCT FROM OLD.decidido_em THEN
      NEW.decidido_em := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.carimbar_decisor_excecao() IS
  'Preenche comercial_excecao.decidido_por/decidido_em com auth.uid()/now() quando a decisao e registrada ou alterada, sem sobrescrever valor informado na mesma escrita.';

REVOKE ALL ON FUNCTION public.carimbar_decisor_excecao() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_comercial_excecao_carimba_decisor ON public.comercial_excecao;
CREATE TRIGGER trg_comercial_excecao_carimba_decisor
  BEFORE INSERT OR UPDATE ON public.comercial_excecao
  FOR EACH ROW EXECUTE FUNCTION public.carimbar_decisor_excecao();

-- Prova: o gatilho existe, e BEFORE INSERT OR UPDATE e a funcao tem search_path fixo.
DO $prova$
DECLARE
  v_trigger integer;
  v_search_path boolean;
BEGIN
  SELECT count(*) INTO v_trigger
  FROM pg_trigger t
  JOIN pg_class c ON c.oid = t.tgrelid
  WHERE c.relname = 'comercial_excecao'
    AND t.tgname = 'trg_comercial_excecao_carimba_decisor'
    AND NOT t.tgisinternal;

  IF v_trigger <> 1 THEN
    RAISE EXCEPTION 'prova falhou: gatilho trg_comercial_excecao_carimba_decisor nao foi criado (achei %)', v_trigger;
  END IF;

  SELECT 'search_path=public, pg_temp' = ANY (p.proconfig) INTO v_search_path
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'carimbar_decisor_excecao';

  IF v_search_path IS NOT TRUE THEN
    RAISE EXCEPTION 'prova falhou: carimbar_decisor_excecao sem search_path fixo';
  END IF;

  RAISE NOTICE 'prova do carimbo de decisor da excecao comercial: OK (server_time=%)', now();
END;
$prova$;
