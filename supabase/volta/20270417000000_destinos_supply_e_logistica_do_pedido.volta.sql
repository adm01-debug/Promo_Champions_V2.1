-- Desfazer de 20270417000000_destinos_supply_e_logistica_do_pedido.sql
--
-- A migration so cadastra dois destinos DESLIGADOS. Desfazer = tirar as linhas, e somente
-- enquanto estiverem desligadas e sem nenhuma entrega registrada. Se ja estiver ligado ou com
-- entrega, o desfazer avisa: apagar destino em uso e ato do dono, a mao.
BEGIN;
SET LOCAL lock_timeout = '10s';

DO $g$
DECLARE
  v_nome     text;
  v_destino  public.evento_destinos;
  v_entregas integer;
BEGIN
  FOREACH v_nome IN ARRAY ARRAY['supply', 'logistica']
  LOOP
    SELECT * INTO v_destino FROM public.evento_destinos WHERE nome = v_nome;
    IF NOT FOUND THEN
      RAISE NOTICE 'nada a desfazer: destino % nao existe', v_nome;
      CONTINUE;
    END IF;
    IF v_destino.ativo THEN
      RAISE EXCEPTION '[DESTINO_LIGADO] O destino % esta ligado. Desligue primeiro e decida a mao antes de apaga-lo.', v_nome
        USING ERRCODE = 'check_violation';
    END IF;
    SELECT count(*) INTO v_entregas FROM public.outbox_entregas WHERE destino = v_nome;
    IF v_entregas > 0 THEN
      RAISE EXCEPTION '[COM_HISTORICO] O destino % ja tem % entrega(s) registrada(s); apagar perderia o historico.', v_nome, v_entregas
        USING ERRCODE = 'check_violation';
    END IF;
    DELETE FROM public.evento_destinos WHERE nome = v_nome;
  END LOOP;
END;
$g$;

COMMIT;
