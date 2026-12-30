-- Desfazer de 20270389000000_entrada_do_dp_reconhecida.sql
--
-- A migration so declara o nome do emissor `dp` numa tabela de referencia.
-- Desfazer = tirar a linha, e so enquanto ela continuar sendo a unica: se
-- qualquer evento do DP ja tiver sido recebido, o historico em `evento_inbox`
-- aponta para este nome e a linha fica (avisa [COM_HISTORICO]).
-- A tabela em si fica: e referencia, nao dado de pessoa.
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $g$
DECLARE
  v_eventos bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.evento_emissores_conhecidos WHERE nome = 'dp') THEN
    RAISE NOTICE 'nada a desfazer: emissor dp nao esta declarado';
    RETURN;
  END IF;
  SELECT count(*) INTO v_eventos FROM public.evento_inbox WHERE origem = 'dp';
  IF v_eventos > 0 THEN
    RAISE EXCEPTION '[COM_HISTORICO] % evento(s) do DP ja recebidos; o nome do emissor fica declarado para o historico continuar explicavel.', v_eventos
      USING ERRCODE = 'check_violation';
  END IF;
  DELETE FROM public.evento_emissores_conhecidos WHERE nome = 'dp';
END;
$g$;

COMMIT;
