-- 20270408000000_religa_os_giros_da_roleta.sql
--
-- Causa: nada mais credita giro da roleta. `tr_victory_sale` passou a executar a
-- copia `public.auto_victory_post`, criada sem o giro (20260814190000);
-- `maintain_sales_streaks` perdeu o giro da sequencia de 7 dias (20260815110000);
-- e o XP + 2 giros do vencedor de batalha ficaram na `private.auto_victory_post`,
-- que nao tem gatilho. `spin_prize_wheel` so consome.
--
-- O que volta:
--   * venda ganha a partir de R$ 5.000 (venda de teste fora): +1 giro, tanto a
--     que vira ganha quanto a que ja nasce ganha (conversao de orcamento);
--   * cada 7o dia seguido de sequencia: +1 giro;
--   * vencedor de batalha concluida: XP da batalha + 2 giros.
--
-- Cada credito fica registrado em `private.giros_creditados`, unico por venda,
-- por marco da sequencia (vendedor + dia) e por batalha: reabrir e fechar de novo
-- nao credita outra vez. Sem retroativo.
--
-- `fn_notify_victory` (o aviso no mural) nao muda.

BEGIN;

CREATE TABLE IF NOT EXISTS private.giros_creditados (
  id             uuid        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  salesperson_id uuid        NOT NULL REFERENCES public.salespeople(id) ON DELETE CASCADE,
  origem         text        NOT NULL,
  referencia     text        NOT NULL,
  giros          integer     NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT giros_creditados_origem_check CHECK (origem IN ('venda', 'sequencia', 'batalha')),
  CONSTRAINT giros_creditados_giros_check CHECK (giros > 0),
  CONSTRAINT giros_creditados_origem_referencia_key UNIQUE (origem, referencia)
);

COMMENT ON TABLE private.giros_creditados IS 'Cada giro da roleta que o banco ja creditou, unico por venda, marco de sequencia ou batalha. E o que impede creditar de novo. Gravada so por private.creditar_giro.';

ALTER TABLE private.giros_creditados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.giros_creditados FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS update_giros_creditados_updated_at ON private.giros_creditados;
CREATE TRIGGER update_giros_creditados_updated_at
  BEFORE UPDATE ON private.giros_creditados
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Unico caminho de credito: registra e soma no saldo so na primeira vez.
-- Devolve true quando creditou.
CREATE OR REPLACE FUNCTION private.creditar_giro(p_salesperson_id uuid, p_origem text, p_referencia text, p_giros integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_salesperson_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO private.giros_creditados (salesperson_id, origem, referencia, giros)
  VALUES (p_salesperson_id, p_origem, p_referencia, p_giros)
  ON CONFLICT (origem, referencia) DO NOTHING;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.available_spins (salesperson_id, spins_count, updated_at)
  VALUES (p_salesperson_id, p_giros, now())
  ON CONFLICT (salesperson_id)
  DO UPDATE SET spins_count = available_spins.spins_count + EXCLUDED.spins_count, updated_at = now();

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION private.creditar_giro(uuid, text, text, integer) FROM PUBLIC, anon, authenticated, service_role;

-- Venda: definicao viva (20260814190000) + o giro no ramo de venda. A venda de
-- teste ja fica fora pelo WHEN de tr_victory_sale, que nao muda.
CREATE OR REPLACE FUNCTION public.auto_victory_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    IF TG_TABLE_NAME = 'sales' THEN
        IF NEW.deal_status = 'completed' AND NEW.amount >= 5000 THEN
            INSERT INTO public.victory_feed (salesperson_id, title, description, value, event_type)
            VALUES (
                NEW.salesperson_id,
                'Fechamento Épico! 🚀',
                'Selou um deal de ' || NEW.product_name || ' para ' || NEW.client_name,
                NEW.amount,
                'sale'
            );
            PERFORM private.creditar_giro(NEW.salesperson_id, 'venda', NEW.id::text, 1);
        END IF;
    ELSIF TG_TABLE_NAME = 'sales_battles' THEN
        IF NEW.status = 'completed' AND NEW.winner_id IS NOT NULL THEN
            INSERT INTO public.victory_feed (salesperson_id, title, description, event_type)
            VALUES (
                NEW.winner_id,
                'Campeão da Arena! 🏆',
                'Venceu a batalha: ' || NEW.title,
                'achievement'
            );
            -- XP e giros de batalha: private.premiar_vencedor_da_batalha.
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

-- Venda que ja nasce ganha: `fn_convert_quote_to_sale` insere a venda com
-- status 'won', e tr_victory_sale so dispara em UPDATE. Mesma chave 'venda' do
-- caminho de UPDATE: reabrir e fechar depois nao credita de novo.
CREATE OR REPLACE FUNCTION private.premiar_venda_criada_como_ganha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM private.creditar_giro(NEW.salesperson_id, 'venda', NEW.id::text, 1);
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.premiar_venda_criada_como_ganha() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS tr_premia_venda_criada_como_ganha ON public.sales;
CREATE TRIGGER tr_premia_venda_criada_como_ganha
  AFTER INSERT ON public.sales
  FOR EACH ROW
  WHEN (NOT NEW.eh_teste AND NEW.deal_status = 'completed' AND NEW.amount >= 5000)
  EXECUTE FUNCTION private.premiar_venda_criada_como_ganha();

-- Sequencia: definicao viva (20260815110000) + o giro a cada 7 dias. O UPDATE
-- confere a data de novo: sem isso, atividades gravadas ao mesmo tempo somavam
-- um dia cada na sequencia (e agora pagariam giro fora do marco).
CREATE OR REPLACE FUNCTION public.maintain_sales_streaks()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_last_date DATE;
    v_current_streak INTEGER;
BEGIN
    SELECT last_sale_date, current_streak INTO v_last_date, v_current_streak
    FROM public.sales_streaks
    WHERE salesperson_id = NEW.salesperson_id;

    IF NOT FOUND THEN
        INSERT INTO public.sales_streaks (salesperson_id, current_streak, longest_streak, last_sale_date)
        VALUES (NEW.salesperson_id, 1, 1, CURRENT_DATE);
    ELSE
        IF v_last_date = CURRENT_DATE - 1 THEN
            UPDATE public.sales_streaks
            SET current_streak = current_streak + 1,
                last_sale_date = CURRENT_DATE,
                longest_streak = GREATEST(longest_streak, current_streak + 1)
            WHERE salesperson_id = NEW.salesperson_id
              AND last_sale_date = CURRENT_DATE - 1
            RETURNING current_streak INTO v_current_streak;

            IF v_current_streak % 7 = 0 THEN
                PERFORM private.creditar_giro(
                    NEW.salesperson_id,
                    'sequencia',
                    NEW.salesperson_id::text || ':' || to_char(CURRENT_DATE, 'YYYY-MM-DD'),
                    1
                );
            END IF;
        ELSIF v_last_date = CURRENT_DATE THEN
            NULL; -- already logged today, nothing to change
        ELSE
            UPDATE public.sales_streaks
            SET current_streak = 1,
                last_sale_date = CURRENT_DATE
            WHERE salesperson_id = NEW.salesperson_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

-- Batalha: XP anunciado no cartao + 2 giros, uma vez por batalha.
CREATE OR REPLACE FUNCTION private.premiar_vencedor_da_batalha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF private.creditar_giro(NEW.winner_id, 'batalha', NEW.id::text, 2) AND NEW.xp_reward > 0 THEN
    INSERT INTO public.xp_history (salesperson_id, xp_amount, source_type, source_id, description)
    VALUES (NEW.winner_id, NEW.xp_reward, 'battle', NEW.id::text, 'Vitória na Batalha: ' || NEW.title);
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.premiar_vencedor_da_batalha() FROM PUBLIC, anon, authenticated, service_role;

-- Dispara quando a batalha vira concluida com vencedor, ou quando o vencedor e
-- apontado depois da conclusao. Editar uma batalha ja decidida nao dispara.
DROP TRIGGER IF EXISTS tr_premia_vencedor_batalha ON public.sales_battles;
CREATE TRIGGER tr_premia_vencedor_batalha
  AFTER UPDATE ON public.sales_battles
  FOR EACH ROW
  WHEN (NEW.status = 'completed' AND NEW.winner_id IS NOT NULL
        AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.winner_id IS NULL))
  EXECUTE FUNCTION private.premiar_vencedor_da_batalha();

COMMIT;
