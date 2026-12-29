CREATE OR REPLACE FUNCTION private.colaborador_dp_receber(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e        public.evento_inbox%ROWTYPE;
  c        private.colaborador_dp%ROWTYPE;
  v_dp     text;
  v_quando timestamptz;
  v_ativo  boolean;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  v_dp := btrim(e.ids->>'dp_colaborador_id');
  -- O mesmo de private.acesso_aplicar: dois avisos da mesma pessoa, um de cada vez.
  PERFORM pg_advisory_xact_lock(hashtext('private.acesso_aplicar'));
  v_quando := LEAST(COALESCE((e.dados->>'atualizado_em')::timestamptz, e.ocorrido_em, clock_timestamp()), clock_timestamp());
  v_ativo := e.tipo <> 'colaborador.desligado' AND COALESCE((e.dados->>'ativo')::boolean, lower(NULLIF(btrim(COALESCE(e.dados->>'status', '')), '')) <> 'desligado',
               (SELECT x.ativo FROM private.colaborador_dp x WHERE x.dp_colaborador_id = v_dp), true);

  INSERT INTO private.colaborador_dp AS x (dp_colaborador_id, nome, email_corporativo, cargo, ativo, atualizado_em, evento_id)
  VALUES (v_dp, left(NULLIF(btrim(COALESCE(e.dados->>'nome_social', e.dados->>'nome', '')), ''), 200), lower(NULLIF(btrim(COALESCE(e.dados->>'email_corporativo', '')), '')),
          left(NULLIF(btrim(COALESCE(e.dados->>'cargo', '')), ''), 200), v_ativo, v_quando, e.evento_id)
  ON CONFLICT (dp_colaborador_id) DO UPDATE
    SET nome = COALESCE(EXCLUDED.nome, x.nome), email_corporativo = COALESCE(EXCLUDED.email_corporativo, x.email_corporativo), cargo = COALESCE(EXCLUDED.cargo, x.cargo),
        ativo = EXCLUDED.ativo, atualizado_em = EXCLUDED.atualizado_em, evento_id = EXCLUDED.evento_id
    -- Mesma hora: vale o desligamento.
    WHERE EXCLUDED.atualizado_em > x.atualizado_em OR (EXCLUDED.atualizado_em = x.atualizado_em AND x.ativo AND NOT EXCLUDED.ativo)
  RETURNING x.* INTO c;
  IF c.dp_colaborador_id IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'aviso_antigo');
  END IF;

  IF c.confirmado_em IS NOT NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'acesso', private.colaborador_dp_acesso(v_dp, CASE WHEN v_ativo THEN 'provisionar' ELSE 'revogar' END, CASE WHEN v_ativo THEN 'ativo no DP' ELSE 'desligado no DP' END));
  END IF;
  IF NOT v_ativo THEN
    PERFORM private.colaborador_dp_avisar_sem_par(v_dp, 'desligado');
  ELSIF private.acesso_retirada_em_vigor(v_dp, now()) IS NOT NULL THEN
    PERFORM private.colaborador_dp_avisar_sem_par(v_dp, 'retirada');
  END IF;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'par', 'aguardando');
END;
$function$
