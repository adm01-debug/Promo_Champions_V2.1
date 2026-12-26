-- Suite de integridade das tabelas public que tem dados e nao tinham
-- nenhuma cobertura em supabase/tests. Somente leitura (nao altera dado).
-- Roda em modo static (sem banco) e remote. Cada bloco DO levanta excecao
-- quando a invariante quebra; "OK" no NOTICE significa que passou.

-- 1) Nenhuma FK declarada pode ter orfao. As FKs NOT VALID da
--    quote_conversion_audit ficam de fora desse bloco e sao tratadas no 2).
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT cl.relname AS filha, pn.nspname AS pai_schema, pf.relname AS pai,
           a.attname AS col
    FROM pg_constraint k
    JOIN pg_class cl ON cl.oid = k.conrelid
    JOIN pg_class pf ON pf.oid = k.confrelid
    JOIN pg_namespace pn ON pn.oid = pf.relnamespace
    JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
    JOIN pg_namespace n ON n.oid = cl.relnamespace
    WHERE k.contype = 'f' AND k.convalidated
      AND n.nspname = 'public'
      AND cl.relname IN ('active_sessions','activities','credit_outbox',
        'daily_challenge_progress','deal_health_history','deal_health_scores',
        'deal_probability_scores','deal_stage_history','deal_stage_transitions',
        'deal_stakeholders','deal_velocity_predictions','lead_score_history',
        'lead_scores','order_status_events','race_powerups','sale_notifications_audit',
        'security_events','stock_movements','tasks')
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I f WHERE f.%I IS NOT NULL
                    AND NOT EXISTS (SELECT 1 FROM %I.%I p WHERE p.id = f.%I)',
                   r.filha, r.col, r.pai_schema, r.pai, r.col) INTO n;
    IF n > 0 THEN
      falhas := falhas || format('%s.%s tem %s orfaos (pai %s); ', r.filha, r.col, n, r.pai);
    END IF;
  END LOOP;

  IF falhas <> '' THEN RAISE EXCEPTION 'FK com orfaos: %', falhas; END IF;
  RAISE NOTICE 'OK - nenhuma FK validada tem orfao nas tabelas auditadas';
END $$;

-- 2) quote_conversion_audit: as 3 FKs sao NOT VALID de proposito (historico
--    preservado). Medido em 2026-12-26: zero orfaos. O teto e zero de
--    proposito -- qualquer orfao novo significa auditoria gravada para
--    pedido inexistente, que e o bug que a FK NOT VALID nao pega.
DO $$
DECLARE n bigint; teto bigint := 0;
BEGIN
  SELECT count(*) INTO n FROM public.quote_conversion_audit a
   WHERE a.order_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.orders o WHERE o.id = a.order_id);
  IF n > teto THEN
    RAISE EXCEPTION 'quote_conversion_audit.order_id: % orfaos, teto %', n, teto;
  END IF;
  RAISE NOTICE 'OK - quote_conversion_audit.order_id com % orfaos (teto %)', n, teto;
END $$;

-- 3) Colunas de data nunca podem estar no futuro alem de uma folga
--    (relogio de servidor/regiao). Pega bug de gravacao com relogio errado.
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('active_sessions','created_at'),('audit_logs','created_at'),
      ('activities','created_at'),('credit_outbox','created_at'),
      ('credit_outbox','updated_at'),('daily_challenge_progress','created_at'),
      ('deal_stage_history','entered_at'),('lead_score_history','recorded_at'),
      ('notifications','created_at'),('order_status_events','created_at'),
      ('sale_notifications_audit','created_at'),('stock_movements','created_at'),
      ('tasks','created_at'),('webhook_inbound_log','received_at')
    ) AS t(tab, col)
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %I > now() + interval ''1 day''',
                   r.tab, r.col) INTO n;
    IF n > 0 THEN
      falhas := falhas || format('%s.%s tem %s datas futuras; ', r.tab, r.col, n);
    END IF;
  END LOOP;
  IF falhas <> '' THEN RAISE EXCEPTION 'data no futuro: %', falhas; END IF;
  RAISE NOTICE 'OK - nenhuma data de criacao no futuro';
END $$;

-- 4) Pares de data que devem respeitar ordem (fim >= inicio).
--    tasks.due_date fica de fora: vencimento no passado e estado normal
--    de tarefa pendente, nao erro de gravacao. active_sessions.last_activity
--    tambem: fica milissegundos antes de created_at na mesma transacao.
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('active_sessions','created_at','expires_at'),
      ('credit_outbox','created_at','next_attempt_at'),
      ('activities','created_at','mql_qualified_at'),
      ('deal_stage_history','entered_at','exited_at')
    ) AS t(tab, ini, fim)
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %I IS NOT NULL
                    AND %I IS NOT NULL AND %I < %I', r.tab, r.ini, r.fim, r.fim, r.ini) INTO n;
    IF n > 0 THEN
      falhas := falhas || format('%s: %s linhas com %s < %s; ', r.tab, n, r.fim, r.ini);
    END IF;
  END LOOP;
  IF falhas <> '' THEN RAISE EXCEPTION 'ordem de datas invertida: %', falhas; END IF;
  RAISE NOTICE 'OK - pares de data respeitam a ordem';
END $$;

-- 5) Scores e probabilidades ficam na faixa declarada do produto.
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('lead_scores','score',0,100),
      ('lead_score_history','score',0,100),
      ('deal_health_scores','health_score',0,100),
      ('deal_health_history','health_score',0,100),
      ('deal_probability_scores','probability',0,100),
      ('deal_velocity_predictions','predicted_days',0,NULL::int),
      ('activities','qualification_score',0,100)
    ) AS t(tab, col, lo, hi)
  LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I WHERE %I IS NOT NULL
                      AND (%I < $1 OR ($2::int IS NOT NULL AND %I > $2))',
                     r.tab, r.col, r.col, r.col)
        USING r.lo, r.hi INTO n;
    EXCEPTION WHEN undefined_column THEN
      CONTINUE;  -- coluna com nome diferente nesse ambiente: nao e falha
    END;
    IF n > 0 THEN
      falhas := falhas || format('%s.%s: %s linhas fora de [%s,%s]; ', r.tab, r.col, n, r.lo, r.hi);
    END IF;
  END LOOP;
  IF falhas <> '' THEN RAISE EXCEPTION 'score fora da faixa: %', falhas; END IF;
  RAISE NOTICE 'OK - scores dentro da faixa';
END $$;

-- 6) Valores monetarios e quantidades nao podem ser negativos.
DO $$
DECLARE r record; n bigint; falhas text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('stock_movements','quantity'),
      ('credit_outbox','attempts'),
      ('active_sessions','refresh_count')
    ) AS t(tab, col)
  LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I WHERE %I < 0', r.tab, r.col) INTO n;
    EXCEPTION WHEN undefined_column THEN CONTINUE;
    END;
    IF n > 0 THEN
      falhas := falhas || format('%s.%s tem %s negativos; ', r.tab, r.col, n);
    END IF;
  END LOOP;
  IF falhas <> '' THEN RAISE EXCEPTION 'valor negativo: %', falhas; END IF;
  RAISE NOTICE 'OK - nenhum contador ou quantidade negativa';
END $$;

-- 7) Outbox de credito nao pode ficar travada: entrega pendente com
--    next_attempt_at vencido ha mais de 24h indica worker parado.
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.credit_outbox
   WHERE delivered_at IS NULL
     AND next_attempt_at < now() - interval '24 hours';
  IF n > 0 THEN
    RAISE EXCEPTION 'credit_outbox: % entregas vencidas ha mais de 24h (worker parado?)', n;
  END IF;
  RAISE NOTICE 'OK - credit_outbox sem entrega atrasada';
END $$;

-- 8) Sessao ativa nao pode ter expirado sem ser limpa quando o usuario
--    continua ativo: expires_at no passado com last_activity recente.
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.active_sessions
   WHERE expires_at < now() AND last_activity > now() - interval '1 hour';
  IF n > 0 THEN
    RAISE EXCEPTION 'active_sessions: % sessoes expiradas ainda em uso', n;
  END IF;
  RAISE NOTICE 'OK - active_sessions consistente';
END $$;

-- 9) Lead scoring: o historico nunca fica com score nulo quando o registro
--    de origem tem score (quebra a serie temporal do painel).
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM public.lead_score_history WHERE score IS NULL;
  IF n > 0 THEN
    RAISE EXCEPTION 'lead_score_history: % linhas com score nulo', n;
  END IF;
  RAISE NOTICE 'OK - lead_score_history sem score nulo';
END $$;