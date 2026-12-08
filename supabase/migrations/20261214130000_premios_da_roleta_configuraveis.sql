-- types-drift: pre-migration
-- Premios da Roda da Sorte passam a ser configurados por admin na tela.
--
-- CAUSA (lida no codigo, nao suposta)
-- Os 7 premios e as probabilidades estavam duplicados e fixos em dois lugares:
-- PRIZE_SLICES em src/hooks/gamification/usePrizeWheel.ts e as faixas 0..99 do
-- CASE dentro de public.spin_prize_wheel (20261014000000_gamificacao_server_side.sql).
-- Mudar um premio exigia deploy de front E migration, e nao existia tabela nem
-- tela de premios (auditoria F4845/F0993). Auditoria de 05/12: prize_wheel_spins=0.
--
-- CONSERTO
-- (1) public.prize_wheel_prizes: label, tipo (xp | power_up | badge), valor, cor,
--     peso (probability) e ativo. Leitura para authenticated (a roda precisa
--     desenhar os premios); escrita SO admin — premio mexe no XP da equipe.
--     Limites no banco (CHECK) para erro de digitacao nao virar inflacao de XP:
--     xp 1..5000, power_up multiplicador 2..5, badge fixo em 1, peso 0..100.
-- (2) Seed com os 7 premios e pesos atuais, entao o comportamento nao muda no
--     dia do merge. So insere se a tabela estiver vazia.
-- (3) public.spin_prize_wheel: mesma assinatura e mesmo corpo (idempotencia por
--     request_id, lock do saldo, concessao de XP/power-up/badge); so o sorteio
--     trocou: agora e ponderado pelos premios ATIVOS, e prize_index passa a ser
--     a posicao do premio entre os ativos ordenados (sort_order, created_at, id),
--     a mesma ordem em que a tela desenha a roda. Sem premio ativo o giro falha
--     com 'Roleta sem premios ativos' ANTES de consumir saldo.
-- (4) private.indice_do_premio_da_roleta: acha o indice de um premio ja sorteado
--     (caminho idempotente de um giro repetido). Devolve NULL se o premio foi
--     removido ou desativado depois do giro, como o CASE antigo fazia para
--     rotulos desconhecidos.
--
-- O QUE NAO MUDA: prize_wheel_spins, available_spins, grants e RLS dessas duas
-- tabelas, assinatura e grants de spin_prize_wheel.
--
-- Pesos nao precisam somar 100: a chance real de um premio e peso / soma dos
-- pesos ativos (a tela mostra esse percentual e avisa quando a soma nao e 100).

CREATE TABLE IF NOT EXISTS public.prize_wheel_prizes (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  label       text        NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 40),
  prize_type  text        NOT NULL CHECK (prize_type IN ('xp', 'power_up', 'badge')),
  prize_value integer     NOT NULL,
  color       text        NOT NULL DEFAULT '#3B82F6' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  probability integer     NOT NULL DEFAULT 10 CHECK (probability BETWEEN 0 AND 100),
  is_active   boolean     NOT NULL DEFAULT true,
  sort_order  integer     NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT prize_wheel_prizes_value_range CHECK (
       (prize_type = 'xp'       AND prize_value BETWEEN 1 AND 5000)
    OR (prize_type = 'power_up' AND prize_value BETWEEN 2 AND 5)
    OR (prize_type = 'badge'    AND prize_value = 1)
  )
);

CREATE INDEX IF NOT EXISTS idx_prize_wheel_prizes_ativos
  ON public.prize_wheel_prizes (sort_order, created_at, id)
  WHERE is_active;

ALTER TABLE public.prize_wheel_prizes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Autenticado le premios da roleta" ON public.prize_wheel_prizes;
CREATE POLICY "Autenticado le premios da roleta" ON public.prize_wheel_prizes
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin gerencia premios da roleta" ON public.prize_wheel_prizes;
CREATE POLICY "Admin gerencia premios da roleta" ON public.prize_wheel_prizes
  AS PERMISSIVE FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

REVOKE ALL ON public.prize_wheel_prizes FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prize_wheel_prizes TO authenticated;

DROP TRIGGER IF EXISTS update_prize_wheel_prizes_updated_at ON public.prize_wheel_prizes;
CREATE TRIGGER update_prize_wheel_prizes_updated_at
  BEFORE UPDATE ON public.prize_wheel_prizes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed: os 7 premios e pesos que estavam fixos no codigo (mesma ordem e cores).
INSERT INTO public.prize_wheel_prizes
  (label, prize_type, prize_value, color, probability, sort_order)
SELECT v.label, v.prize_type, v.prize_value, v.color, v.probability, v.sort_order
  FROM (VALUES
    ('+50 XP',   'xp',       50,  '#3B82F6', 25, 0),
    ('+100 XP',  'xp',       100, '#8B5CF6', 20, 1),
    ('+200 XP',  'xp',       200, '#EC4899', 10, 2),
    ('2x XP 1h', 'power_up', 2,   '#F59E0B', 15, 3),
    ('Badge 🔥', 'badge',    1,   '#EF4444', 10, 4),
    ('+500 XP',  'xp',       500, '#10B981', 5,  5),
    ('+25 XP',   'xp',       25,  '#6366F1', 15, 6)
  ) AS v(label, prize_type, prize_value, color, probability, sort_order)
 WHERE NOT EXISTS (SELECT 1 FROM public.prize_wheel_prizes);

CREATE OR REPLACE FUNCTION private.indice_do_premio_da_roleta(
  p_label text, p_type text, p_value integer
)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT x.idx
    FROM (
      SELECT p.label, p.prize_type, p.prize_value,
             (row_number() OVER (ORDER BY p.sort_order, p.created_at, p.id) - 1)::integer AS idx
        FROM public.prize_wheel_prizes p
       WHERE p.is_active
    ) x
   WHERE x.label = p_label AND x.prize_type = p_type AND x.prize_value = p_value
   ORDER BY x.idx
   LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.indice_do_premio_da_roleta(text, text, integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.spin_prize_wheel(p_request_id uuid)
RETURNS TABLE (
  id uuid,
  prize_type text,
  prize_value integer,
  prize_label text,
  trigger_type text,
  spun_at timestamptz,
  prize_index integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_salesperson_id uuid;
  v_spins_count integer;
  v_roll integer;
  v_total integer;
  v_prize_type text;
  v_prize_value integer;
  v_prize_label text;
  v_prize_index integer;
  v_existing public.prize_wheel_spins%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória para girar a roda'
      USING ERRCODE = '28000';
  END IF;

  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'Identificador idempotente obrigatório'
      USING ERRCODE = '22004';
  END IF;

  v_salesperson_id := public.get_current_salesperson_id();
  IF v_salesperson_id IS NULL THEN
    RAISE EXCEPTION 'Perfil comercial não encontrado para o usuário autenticado'
      USING ERRCODE = 'P0001';
  END IF;

  -- Retorna a tentativa já concluída sem consumir outro giro.
  SELECT *
    INTO v_existing
    FROM public.prize_wheel_spins
   WHERE salesperson_id = v_salesperson_id
     AND request_id = p_request_id;

  IF FOUND THEN
    v_prize_index := private.indice_do_premio_da_roleta(
      v_existing.prize_label, v_existing.prize_type, v_existing.prize_value
    );
    RETURN QUERY
    SELECT
      v_existing.id,
      v_existing.prize_type,
      v_existing.prize_value,
      v_existing.prize_label,
      v_existing.trigger_type,
      v_existing.spun_at,
      v_prize_index;
    RETURN;
  END IF;

  -- Serializa somente os giros do vendedor atual. Uma chamada concorrente
  -- aguarda o lock, relê a requisição idempotente e não pode gerar prêmio
  -- adicional para o mesmo request_id.
  SELECT spins_count
    INTO v_spins_count
    FROM public.available_spins
   WHERE salesperson_id = v_salesperson_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nenhum giro disponível'
      USING ERRCODE = 'P0001';
  END IF;

  -- A segunda leitura ocorre depois do lock. Em READ COMMITTED, isso permite
  -- que uma chamada concorrente enxergue a gravação concluída pela primeira
  -- transação antes de decidir se ainda há saldo a consumir.
  SELECT *
    INTO v_existing
    FROM public.prize_wheel_spins
   WHERE salesperson_id = v_salesperson_id
     AND request_id = p_request_id;

  IF FOUND THEN
    v_prize_index := private.indice_do_premio_da_roleta(
      v_existing.prize_label, v_existing.prize_type, v_existing.prize_value
    );
    RETURN QUERY
    SELECT
      v_existing.id,
      v_existing.prize_type,
      v_existing.prize_value,
      v_existing.prize_label,
      v_existing.trigger_type,
      v_existing.spun_at,
      v_prize_index;
    RETURN;
  END IF;

  IF v_spins_count <= 0 THEN
    RAISE EXCEPTION 'Nenhum giro disponível'
      USING ERRCODE = 'P0001';
  END IF;

  -- Sorteio ponderado pelos premios ATIVOS configurados em
  -- public.prize_wheel_prizes (antes: faixas fixas de 0..99 no codigo).
  SELECT COALESCE(sum(probability), 0)
    INTO v_total
    FROM public.prize_wheel_prizes
   WHERE is_active;

  IF v_total <= 0 THEN
    RAISE EXCEPTION 'Roleta sem premios ativos'
      USING ERRCODE = 'P0001';
  END IF;

  v_roll := floor(random() * v_total)::integer;

  SELECT x.prize_type, x.prize_value, x.label, x.idx
    INTO v_prize_type, v_prize_value, v_prize_label, v_prize_index
    FROM (
      SELECT p.prize_type, p.prize_value, p.label,
             (row_number() OVER w - 1)::integer AS idx,
             sum(p.probability) OVER (w ROWS UNBOUNDED PRECEDING) AS acumulado
        FROM public.prize_wheel_prizes p
       WHERE p.is_active
      WINDOW w AS (ORDER BY p.sort_order, p.created_at, p.id)
    ) x
   WHERE v_roll < x.acumulado
   ORDER BY x.idx
   LIMIT 1;

  UPDATE public.available_spins
     SET spins_count = spins_count - 1,
         updated_at = now()
   WHERE salesperson_id = v_salesperson_id;

  INSERT INTO public.prize_wheel_spins (
    salesperson_id,
    request_id,
    prize_type,
    prize_value,
    prize_label,
    trigger_type
  )
  VALUES (
    v_salesperson_id,
    p_request_id,
    v_prize_type,
    v_prize_value,
    v_prize_label,
    'mission'
  )
  RETURNING * INTO v_existing;

  -- Concede o prêmio anunciado. O giro só alcança este ponto uma vez por
  -- request_id (o caminho idempotente retorna antes), então a concessão é
  -- exatamente-uma-vez por spin registrado.
  IF v_prize_type = 'xp' THEN
    INSERT INTO public.xp_history (
      salesperson_id, xp_amount, source_type, source_id, description
    ) VALUES (
      v_salesperson_id, v_prize_value, 'prize_wheel', v_existing.id::text,
      'Roleta da Sorte: ' || v_prize_label
    );
  ELSIF v_prize_type = 'power_up' THEN
    INSERT INTO public.active_power_ups (
      salesperson_id, power_up_type, multiplier, expires_at, source
    ) VALUES (
      v_salesperson_id, 'xp_boost', v_prize_value,
      now() + interval '1 hour', 'prize_wheel'
    );
  ELSIF v_prize_type = 'badge' THEN
    PERFORM private.award_achievement_if_not_exists(
      v_salesperson_id, 'prize_wheel_fire'
    );
  END IF;

  RETURN QUERY
  SELECT
    v_existing.id,
    v_existing.prize_type,
    v_existing.prize_value,
    v_existing.prize_label,
    v_existing.trigger_type,
    v_existing.spun_at,
    v_prize_index;
END;
$$;

REVOKE ALL ON FUNCTION public.spin_prize_wheel(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.spin_prize_wheel(uuid) TO authenticated;
