-- Ultima estrutura do Bitrix24 no banco: o valor 'bitrix24' do enum public.
-- integration_kind, usado so pela coluna integration_connections.kind.
--
-- Medido em producao em 2026-12-24, antes de mudar:
--   integration_connections = 0 linhas
--   nenhuma funcao (pg_proc.prosrc ILIKE '%bitrix%') em schema de negocio
--   nenhuma view (pg_views.definition ILIKE '%bitrix%')
--   pg_depend do tipo: 1 dependencia interna (a propria tabela)
-- Ou seja, nenhum dado e nenhum objeto depende do valor. O ALTER TYPE abaixo
-- nao pode falhar por uso: se alguma linha usasse 'bitrix24', o proprio
-- Postgres recusaria a remocao, e ai nada seria apagado.
--
-- O equivalente funcional ja existe no ecossistema: as integracoes entram por
-- webhook (valores promogifts, gift_store, multichannel, promo_design,
-- promo_finance, v4) e a conexao generica e 'webhook'/'other'. Nenhuma
-- funcionalidade deixa de existir com a saida deste valor.

BEGIN;

DO $$
DECLARE
  v_linhas bigint;
BEGIN
  SELECT count(*) INTO v_linhas
  FROM public.integration_connections
  WHERE kind::text = 'bitrix24';

  IF v_linhas > 0 THEN
    RAISE EXCEPTION
      'integration_connections tem % linha(s) com kind = bitrix24: migrar antes de remover o valor do enum', v_linhas;
  END IF;
END $$;

ALTER TYPE public.integration_kind DROP VALUE IF EXISTS 'bitrix24';

COMMIT;
