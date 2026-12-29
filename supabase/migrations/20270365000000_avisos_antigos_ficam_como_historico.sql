-- types-drift: pre-migration
-- Aviso antigo fica guardado como historico, e aviso de pedido de teste nunca e entregue.
--
-- Causa: de 22 a 25/12/2026, sem destino ligado, 3.048 avisos de situacao de pedido e 1.922 de pedido formalizado
-- ficaram como falha. Medido em 27/12/2026: todos sao de pedidos do robo de testes, e 1.595 nao tinham o conteudo
-- guardado. Medicao dos avisos presos: Copilot, na PR 1882.
--
-- 1. O conteudo dos que nao tinham e refeito pela propria chave (pedido, situacao e segundo da mudanca), com a data
--    original. Pedido com prazo prometido nao e refeito: a chave nao guarda o prazo.
-- 2. Os de pedido de teste, ou de pedido que nao existe mais, saem da lista do que falta enviar e ficam como
--    historico, com o motivo original. Nada e apagado.
-- 3. A porta de saida (outbox_entregas) confere sempre: aviso de pedido de teste retido, ou de pedido que nao existe,
--    nao ganha entrega por caminho nenhum.
-- 4. Aviso de antes de o destino ser ligado tambem nao sai: chegaria como novidade. Quando o kit 0.23.5 trouxer a marca
--    de historico no envelope, esta parte da lugar a ela. Desligar e ligar de novo conta como ligacao nova.
-- 5. private.champions_outbox_enfileirar_sem_entrega exige a data de inicio.
--
-- Rollback: DROP dos gatilhos trg_outbox_entregas_guarda e trg_evento_destinos_ligado; recriar
-- private.champions_outbox_enfileirar_sem_entrega do schema.sql anterior; tirar 'historico: ' do motivo. Os avisos
-- refeitos ficam na outbox, sem entrega.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ------------------------------------------------------------------ a porta de saida
CREATE OR REPLACE FUNCTION private.aviso_fica_guardado(p_ids jsonb)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN p_ids->>'champions_pedido_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' THEN
           NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = (p_ids->>'champions_pedido_id')::uuid)
           OR private.pedido_de_teste_retido((p_ids->>'champions_pedido_id')::uuid)
         ELSE false END
$$;

CREATE TABLE IF NOT EXISTS private.destino_ligado (
  destino   text PRIMARY KEY,
  ligado_em timestamptz NOT NULL
);
COMMENT ON TABLE private.destino_ligado IS 'Quando cada destino do barramento foi ligado pela ultima vez. Aviso de antes disso nao sai. O kit 0.23.5 trara o seu.';
ALTER TABLE private.destino_ligado ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.destino_ligado FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.tg_evento_destinos_ligado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.ativo AND (TG_OP = 'INSERT' OR NOT OLD.ativo) THEN
    INSERT INTO private.destino_ligado (destino, ligado_em) VALUES (NEW.nome, now()) ON CONFLICT (destino) DO UPDATE SET ligado_em = EXCLUDED.ligado_em;
  END IF;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_evento_destinos_ligado ON public.evento_destinos;
CREATE TRIGGER trg_evento_destinos_ligado AFTER INSERT OR UPDATE OF ativo ON public.evento_destinos
  FOR EACH ROW EXECUTE FUNCTION private.tg_evento_destinos_ligado();
-- Destino que ja estivesse ligado conta de agora.
INSERT INTO private.destino_ligado (destino, ligado_em) SELECT d.nome, now() FROM public.evento_destinos d WHERE d.ativo ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION private.aviso_e_de_antes(p_destino text, p_ocorrido_em timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM private.destino_ligado l WHERE l.destino = p_destino AND p_ocorrido_em < l.ligado_em)
$$;

CREATE OR REPLACE FUNCTION private.tg_outbox_entregas_guarda()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.outbox o WHERE o.evento_id = NEW.evento_id AND (private.aviso_fica_guardado(o.ids) OR private.aviso_e_de_antes(NEW.destino, o.ocorrido_em))) THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_outbox_entregas_guarda ON public.outbox_entregas;
CREATE TRIGGER trg_outbox_entregas_guarda BEFORE INSERT ON public.outbox_entregas
  FOR EACH ROW EXECUTE FUNCTION private.tg_outbox_entregas_guarda();

-- Igual a que esta no ar, com a data obrigatoria e sem os que ficam guardados.
CREATE OR REPLACE FUNCTION private.champions_outbox_enfileirar_sem_entrega(p_tipo text DEFAULT NULL::text, p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limite integer DEFAULT 500)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r   record;
  v_n int := 0;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;
  -- Sem data, sairia tudo o que ficou guardado desde sempre.
  if p_desde is null then
    raise exception '[DESDE_OBRIGATORIO] Diga a partir de quando.' using errcode = '22023';
  end if;
  for r in
    select o.evento_id, o.tipo, o.chave_unica
      from public.outbox o
     where o.tipo <> 'kit.rota.teste'
       and (p_tipo is null or o.tipo = p_tipo)
       and o.ocorrido_em >= p_desde
       and not private.aviso_fica_guardado(o.ids)
       and not exists (select 1 from public.outbox_entregas e where e.evento_id = o.evento_id)
       and exists (select 1 from public.evento_destinos d
                    where d.ativo and (o.tipo = any (d.tipos) or '*' = any (d.tipos))
                      and not private.aviso_e_de_antes(d.nome, o.ocorrido_em))
     order by o.ocorrido_em, o.evento_id
     limit p_limite
       for update of o skip locked
  loop
    insert into public.outbox_entregas (evento_id, destino)
    select r.evento_id, d.nome
      from public.evento_destinos d
     where d.ativo and (r.tipo = any (d.tipos) or '*' = any (d.tipos))
    on conflict (evento_id, destino) do nothing;
    update public.evento_publicacao_falha f
       set republicado_em = now(), evento_id = r.evento_id
     where f.motivo = 'sem_destino'
       and f.republicado_em is null
       and f.tipo = r.tipo
       and f.chave_negocio = r.chave_unica;
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$function$;

-- ------------------------------------------------------------------ os antigos
CREATE OR REPLACE FUNCTION private.avisos_antigos_como_historico()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_refeitos integer;
  v_guardados integer;
BEGIN
  INSERT INTO public.outbox (tipo, versao, origem, ocorrido_em, ids, dados, chave_unica)
  SELECT f.tipo, COALESCE(f.versao, 1), f.origem, f.criado_em, jsonb_build_object('champions_pedido_id', p[1]),
         jsonb_build_object('etapa', p[2], 'atualizado_em', to_char(to_timestamp(p[3]::bigint) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'prazo_situacao', 'normal'),
         f.chave_negocio
    FROM public.evento_publicacao_falha f, regexp_match(f.chave_negocio, '^pedido_status:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}):([a-z_]+):([0-9]+)$') p
   WHERE f.tipo = 'champions.pedido.status' AND f.motivo = 'sem_destino' AND f.republicado_em IS NULL AND f.dados IS NULL AND p IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id::text = p[1] AND o.prazo_prometido IS NOT NULL)
   ORDER BY f.id
  ON CONFLICT (tipo, chave_unica) WHERE chave_unica IS NOT NULL DO NOTHING;
  GET DIAGNOSTICS v_refeitos = ROW_COUNT;

  UPDATE public.evento_publicacao_falha f
     SET motivo = 'historico: ' || f.motivo, evento_id = COALESCE(f.evento_id, (SELECT o.evento_id FROM public.outbox o WHERE o.tipo = f.tipo AND o.chave_unica = f.chave_negocio))
   WHERE f.tipo IN ('champions.pedido.status', 'pedido.formalizado') AND f.motivo IN ('sem_destino', 'sem_empresa_do_singu') AND f.republicado_em IS NULL AND f.dados IS NULL
     AND split_part(f.chave_negocio, ':', 1) IN ('pedido_status', 'pedido') AND private.aviso_fica_guardado(jsonb_build_object('champions_pedido_id', split_part(f.chave_negocio, ':', 2)));
  GET DIAGNOSTICS v_guardados = ROW_COUNT;
  RETURN jsonb_build_object('refeitos', v_refeitos, 'guardados', v_guardados);
END;
$$;
DO $$ BEGIN RAISE NOTICE 'avisos antigos: %', private.avisos_antigos_como_historico(); END $$;

REVOKE ALL ON FUNCTION private.avisos_antigos_como_historico() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.aviso_fica_guardado(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.aviso_e_de_antes(text, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_evento_destinos_ligado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.tg_outbox_entregas_guarda() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.champions_outbox_enfileirar_sem_entrega(text, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.aviso_fica_guardado(jsonb), private.aviso_e_de_antes(text, timestamptz),
  private.champions_outbox_enfileirar_sem_entrega(text, timestamptz, integer) TO service_role;

COMMIT;
