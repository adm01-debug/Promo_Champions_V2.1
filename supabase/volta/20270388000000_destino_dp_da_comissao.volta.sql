-- Desfazer de 20270388000000_destino_dp_da_comissao.sql
--
-- A migration so cadastra um destino DESLIGADO. Desfazer = tirar a linha, e sempre que ela
-- ainda estiver desligada e sem nenhuma entrega registrada. Se ja estiver ligada ou com
-- entrega, o DELETE para o desfazer e avisa: apagar destino em uso e ato do dono, a mao.
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $g$
DECLARE
  v_ativo    boolean;
  v_entregas integer;
BEGIN
  SELECT ativo INTO v_ativo FROM public.evento_destinos WHERE nome = 'dp';
  IF NOT FOUND THEN
    RAISE NOTICE 'nada a desfazer: destino dp nao existe';
    RETURN;
  END IF;
  IF v_ativo THEN
    RAISE EXCEPTION '[DESTINO_LIGADO] O destino dp esta ligado. Desligue primeiro (eventos_destino_ativar(''dp'', false)) e decida a mao antes de apaga-lo.'
      USING ERRCODE = 'check_violation';
  END IF;
  SELECT count(*) INTO v_entregas FROM public.outbox_entregas WHERE destino = 'dp';
  IF v_entregas > 0 THEN
    RAISE EXCEPTION '[COM_HISTORICO] O destino dp ja tem % entrega(s) registrada(s); apagar perderia o historico.', v_entregas
      USING ERRCODE = 'check_violation';
  END IF;
  DELETE FROM public.evento_destinos WHERE nome = 'dp';
END;
$g$;

COMMIT;