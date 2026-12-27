CREATE OR REPLACE FUNCTION private.dp_tratar_evento(p_evento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  e      public.evento_inbox%ROWTYPE;
  v_dp   text;
  v_regra text;
  v_completo boolean;
  v_abertura boolean;
  v_mail text;
  v_ids  uuid[];
  v_n    integer;
BEGIN
  SELECT * INTO e FROM public.evento_inbox WHERE evento_id = p_evento_id;
  -- A assinatura ja prova quem mandou; percentual e vinculo so valem vindos do DP.
  IF e.origem IS DISTINCT FROM 'dp' THEN
    RAISE EXCEPTION 'origem_nao_e_dono: % nao publica %', COALESCE(e.origem, 'vazio'), e.tipo;
  END IF;
  v_dp := NULLIF(btrim(COALESCE(e.ids->>'dp_colaborador_id', '')), '');
  IF v_dp IS NULL THEN
    RAISE EXCEPTION 'evento_sem_colaborador: ids.dp_colaborador_id ausente';
  END IF;

  IF e.tipo = 'comissao.percentual.definido' THEN
    v_regra := COALESCE(NULLIF(btrim(e.dados->>'regra_id'), ''), NULLIF(btrim(e.ids->>'dp_comissao_regra_id'), ''),
                        NULLIF(btrim(e.dados->>'origem'), ''), 'sem_regra');
    v_completo := e.dados->>'percentual' IS NOT NULL AND e.dados->>'vigencia_inicio' IS NOT NULL;
    IF NOT v_completo AND e.dados->>'vigencia_fim' IS NULL THEN
      RAISE EXCEPTION 'percentual_incompleto: faltam percentual e vigencia_inicio, ou a data do fim';
    END IF;
    v_abertura := EXISTS (SELECT 1 FROM private.comissao_percentual_dp c
                           WHERE c.dp_colaborador_id = v_dp AND c.regra = v_regra AND c.percentual IS NOT NULL);
    -- Sem identificar a regra nao ha abertura futura a esperar: fica registrado como erro.
    IF NOT v_completo AND NOT v_abertura AND v_regra = 'sem_regra' THEN
      RAISE EXCEPTION 'encerramento_sem_regra: o aviso nao diz qual regra termina';
    END IF;
    INSERT INTO private.comissao_percentual_dp
      (evento_id, dp_colaborador_id, regra, percentual, vigencia_inicio, vigencia_fim, origem, ocorrido_em)
    VALUES (e.evento_id, v_dp, v_regra,
            CASE WHEN v_completo THEN (e.dados->>'percentual')::numeric END,
            CASE WHEN v_completo THEN (e.dados->>'vigencia_inicio')::date END,
            (e.dados->>'vigencia_fim')::date, e.dados->>'origem',
            COALESCE((e.dados->>'definido_em')::timestamptz, e.ocorrido_em, now()))
    ON CONFLICT (evento_id) DO NOTHING;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo,
      'percentual', CASE WHEN v_n = 1 THEN 'gravado' ELSE 'ja_existia' END,
      'aguarda_abertura', NOT v_completo AND NOT v_abertura,
      'vendedor_ligado', EXISTS (SELECT 1 FROM private.vendedor_dp v WHERE v.dp_colaborador_id = v_dp));
  END IF;

  -- colaborador.criado / colaborador.atualizado: liga pelo e-mail corporativo.
  v_mail := lower(NULLIF(btrim(COALESCE(e.dados->>'email_corporativo', '')), ''));
  SELECT array_agg(DISTINCT s.id) INTO v_ids
    FROM public.salespeople s
    LEFT JOIN auth.users u ON u.id = s.auth_user_id
   WHERE v_mail IS NOT NULL AND (lower(s.email) = v_mail OR lower(u.email) = v_mail);
  IF v_ids IS NULL THEN
    RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'ignorado', 'nao_e_vendedor');
  END IF;
  IF cardinality(v_ids) > 1 THEN
    RAISE EXCEPTION 'vendedor_ambiguo: % cadastros com o mesmo e-mail', cardinality(v_ids);
  END IF;
  INSERT INTO private.vendedor_dp (salesperson_id, dp_colaborador_id, evento_id, ocorrido_em)
  VALUES (v_ids[1], v_dp, e.evento_id, COALESCE(e.ocorrido_em, now()))
  ON CONFLICT (salesperson_id) DO UPDATE
    SET dp_colaborador_id = EXCLUDED.dp_colaborador_id, evento_id = EXCLUDED.evento_id,
        ocorrido_em = EXCLUDED.ocorrido_em, vinculado_em = now()
    WHERE EXCLUDED.ocorrido_em > private.vendedor_dp.ocorrido_em;
  RETURN jsonb_build_object('tratador', 'champions', 'tipo', e.tipo, 'vendedor_id', v_ids[1]);
END;
$function$
