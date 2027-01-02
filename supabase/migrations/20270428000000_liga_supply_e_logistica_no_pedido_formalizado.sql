-- SEM DDL: INTENCIONAL
-- Liga os destinos `supply` e `logistica` ao `pedido.formalizado`.
--
-- So dado em `public.evento_destinos`, pela funcao do kit (`eventos_destino_salvar`). Os dois so
-- recebem `pedido.formalizado`; nenhum outro destino muda. Pedido formalizado antes desta migration
-- nao e reenviado.
--
-- O endereco vem do cofre (vault), como em 20270300000000: migration nao carrega URL de projeto.
-- Antes de aplicar, o cofre precisa de `promo_url_inbox_supply` e `promo_url_inbox_logistica`, e as
-- chaves de assinatura precisam estar publicadas nas funcoes dos dois lados.
--
-- Rodar de novo, ja ligado, nao muda nada.
--
-- Desfazer: `supabase/volta/20270428000000_liga_supply_e_logistica_no_pedido_formalizado.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

DO $$
DECLARE
  v_antes    jsonb;
  v_supply   text;
  v_logist   text;
  v_ligados  integer;
BEGIN
  -- Ninguem mexe nos destinos entre a foto de antes e a conferencia de depois.
  LOCK TABLE public.evento_destinos IN SHARE ROW EXCLUSIVE MODE;

  IF (SELECT count(*) FROM public.evento_destinos WHERE nome IN ('supply', 'logistica')) <> 2 THEN
    RAISE EXCEPTION 'os destinos supply e logistica precisam existir';
  END IF;

  SELECT decrypted_secret INTO v_supply FROM vault.decrypted_secrets WHERE name = 'promo_url_inbox_supply';
  SELECT decrypted_secret INTO v_logist FROM vault.decrypted_secrets WHERE name = 'promo_url_inbox_logistica';
  IF v_supply IS NULL OR v_supply NOT LIKE 'https://%/functions/v1/eventos-inbox' THEN
    RAISE EXCEPTION 'cofre sem endereco valido para o destino supply';
  END IF;
  IF v_logist IS NULL OR v_logist NOT LIKE 'https://%/functions/v1/eventos-inbox' OR v_logist = v_supply THEN
    RAISE EXCEPTION 'cofre sem endereco valido para o destino logistica';
  END IF;

  SELECT count(*) INTO v_ligados FROM public.evento_destinos WHERE nome IN ('supply', 'logistica') AND ativo;
  IF v_ligados = 2 AND (SELECT count(*) FROM public.evento_destinos d
                         WHERE d.tipos = ARRAY['pedido.formalizado']
                           AND ((d.nome = 'supply' AND d.url = v_supply AND d.segredo_env = 'PROMO_EVENTOS_SUPPLY')
                             OR (d.nome = 'logistica' AND d.url = v_logist AND d.segredo_env = 'PROMO_EVENTOS_LOGISTICA'))) = 2 THEN
    RAISE NOTICE 'supply e logistica ja estavam ligados; nada a fazer';
    RETURN;
  END IF;
  IF v_ligados <> 0 THEN
    RAISE EXCEPTION 'esperava supply e logistica desligados; confira antes de ligar';
  END IF;

  SELECT COALESCE(jsonb_object_agg(d.nome, to_jsonb(d)), '{}') INTO v_antes
    FROM public.evento_destinos d WHERE d.nome NOT IN ('supply', 'logistica');

  PERFORM public.eventos_destino_salvar('supply', v_supply, ARRAY['pedido.formalizado'], 'PROMO_EVENTOS_SUPPLY', true, 7);
  PERFORM public.eventos_destino_salvar('logistica', v_logist, ARRAY['pedido.formalizado'], 'PROMO_EVENTOS_LOGISTICA', true, 7);

  IF v_antes IS DISTINCT FROM (SELECT COALESCE(jsonb_object_agg(d.nome, to_jsonb(d)), '{}')
                                 FROM public.evento_destinos d WHERE d.nome NOT IN ('supply', 'logistica')) THEN
    RAISE EXCEPTION 'outro destino mudou junto; nada foi aplicado';
  END IF;
  IF (SELECT count(*) FROM public.evento_destinos
       WHERE nome IN ('supply', 'logistica') AND ativo AND tipos = ARRAY['pedido.formalizado']) <> 2 THEN
    RAISE EXCEPTION 'supply e logistica nao ficaram ligados como esperado';
  END IF;
END $$;

COMMIT;
