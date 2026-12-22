-- Produtor do evento `champions.pedido.status@1` (evento 42 da matriz, destino Zapp).
--
-- Por que existe: o kit promo-tarefas está instalado (20270101000000) e nenhum
-- produtor chamava `public.eventos_publicar` (ADR-016). Sem produtor, nenhum
-- sistema do ecossistema fica sabendo em que etapa o pedido está.
--
-- O que faz: a cada criação de pedido e a cada troca de `orders.status`,
-- publica a etapa e a situação do prazo.
--
-- Decisões:
--   * `prazo_situacao`: `atrasado` quando o prazo prometido já passou e o pedido
--     não foi entregue nem cancelado; senão `normal`. O valor `risco` do contrato
--     NÃO é emitido: o Champions não tem regra de "prazo em risco" (pendência
--     registrada em docs/integracoes/outbox-kit-champions.md §7.3).
--   * `previsao_entrega`: meia-noite de São Paulo do `prazo_prometido`, quando há.
--   * Chave única: pedido + etapa + instante da transação. Reexecução dentro da
--     mesma transação colapsa; uma volta legítima à mesma etapa gera evento novo.
--   * Barramento nunca derruba a venda: qualquer erro vira WARNING (mesma decisão
--     de tg_sales_outbox_from_order).
--   * SECURITY DEFINER porque `eventos_publicar` só tem EXECUTE para service_role
--     e quem troca o status é o usuário logado.
--   * Sem destino ativo, `eventos_publicar` registra em `evento_publicacao_falha`
--     (motivo `sem_destino`) e devolve NULL: nada se perde em silêncio.

CREATE OR REPLACE FUNCTION public.tg_publica_status_do_pedido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_situacao text;
  v_dados    jsonb;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;
  IF NEW.status IS NULL THEN
    RETURN NEW;
  END IF;

  v_situacao := CASE
    WHEN NEW.prazo_prometido IS NOT NULL
     AND NEW.prazo_prometido < (now() AT TIME ZONE 'America/Sao_Paulo')::date
     AND NEW.status NOT IN ('delivered', 'cancelled') THEN 'atrasado'
    ELSE 'normal'
  END;

  v_dados := jsonb_build_object(
    'etapa', NEW.status,
    'prazo_situacao', v_situacao,
    'atualizado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
  IF NEW.prazo_prometido IS NOT NULL THEN
    v_dados := v_dados || jsonb_build_object(
      'previsao_entrega',
      to_char((NEW.prazo_prometido::timestamp AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'UTC',
              'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );
  END IF;

  PERFORM public.eventos_publicar(
    'champions.pedido.status',
    'promo_champions',
    v_dados,
    jsonb_build_object('champions_pedido_id', NEW.id::text),
    'pedido_status:' || NEW.id::text || ':' || NEW.status || ':' ||
      (extract(epoch FROM now())::bigint)::text,
    1
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'barramento: champions.pedido.status falhou para o pedido %: % (%)',
    NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_publica_status_do_pedido() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_publica_status_do_pedido ON public.orders;
CREATE TRIGGER trg_publica_status_do_pedido
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.tg_publica_status_do_pedido();

-- POS-CHECK (somente leitura, depois do merge):
--   SELECT tgname, tgenabled FROM pg_trigger WHERE tgname = 'trg_publica_status_do_pedido';
--   -- após a próxima troca de status de um pedido real:
--   SELECT tipo, ids, dados FROM public.outbox WHERE tipo = 'champions.pedido.status' ORDER BY ocorrido_em DESC LIMIT 3;
--   SELECT motivo, count(*) FROM public.evento_publicacao_falha WHERE tipo = 'champions.pedido.status' GROUP BY 1;
