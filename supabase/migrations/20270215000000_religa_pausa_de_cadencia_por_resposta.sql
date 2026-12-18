-- Religa a pausa de cadencia por resposta na versao que respeita o flag.
--
-- Causa: 20261230120400_cadencias_motor_regras_e_exclusao.sql:153-155 escreveu
-- a regra nova ("O gatilho de resposta pausava sempre, mesmo com stop_on_reply
-- = false") criando public.auto_pause_cadence_on_response(), mas nao refez o
-- gatilho. O gatilho vivo continuou apontando para a copia anterior,
-- private.auto_pause_cadence_on_response() (supabase/schema.sql:29055), que
-- pausa sempre. A MESMA migration, nas linhas 13-18, fez exatamente este
-- repoint para o gatilho irmao (trg_auto_enroll_quote_cadence, hoje em
-- supabase/schema.sql:29051) -- o item 6 ganhou a funcao e nao ganhou o
-- repoint. Nenhuma migration posterior religou: a unica outra citacao de
-- trg_auto_pause_cadence_on_response no repo e a criacao original
-- (20260416194617_15964d76-f47d-46e4-8278-553b2a12f680.sql:37-41, anterior ao
-- Lote A que moveu as funcoes para private em 20260619143950:11).
--
-- Efeito: a cadencia com cadences.stop_on_reply = false volta a NAO parar
-- quando o cliente responde. Hoje nenhum objeto vivo le stop_on_reply para
-- decidir parada por resposta (as outras paradas ficam em
-- public.cadencia_motivo_de_parada, que trata ganhou/perdeu/descadastrou).
--
-- Nao altera o corpo de nenhuma funcao, nao cria tabela, nao mexe em RLS e nao
-- concede grant novo (os de public.auto_pause_cadence_on_response ja existem:
-- supabase/schema.sql:32299-32300, fixados em 20270104000100).
--
-- Custo medido em Postgres 16 local (200 INSERT inbound por cenario, porta
-- 5501): 0,022 ms/INSERT sem gatilho, 0,039 ms com o gatilho de hoje (private)
-- e 0,058 ms depois (public) -- +0,019 ms por INSERT, o EXISTS em cadences. O
-- gatilho e AFTER INSERT em tabela de log e continua sendo o unico de
-- public.channel_interactions, entao nao incide no custo por UPDATE medido em
-- 20261209011000.

BEGIN;

DROP TRIGGER IF EXISTS trg_auto_pause_cadence_on_response ON public.channel_interactions;
CREATE TRIGGER trg_auto_pause_cadence_on_response
  AFTER INSERT ON public.channel_interactions
  FOR EACH ROW EXECUTE FUNCTION public.auto_pause_cadence_on_response();

COMMENT ON FUNCTION public.auto_pause_cadence_on_response() IS
  'Regra viva de parada por resposta: pausa a inscricao e descarta as tarefas pendentes SO quando cadences.stop_on_reply e true. Ligada em trg_auto_pause_cadence_on_response (public.channel_interactions).';

COMMENT ON FUNCTION private.auto_pause_cadence_on_response() IS
  'Versao anterior, sem gatilho: pausava a cadencia em toda resposta, ignorando cadences.stop_on_reply. Superada por public.auto_pause_cadence_on_response desde 20270215000000. Mantida sem DROP por ser DDL de remocao (AGENTS 5.8).';

COMMIT;
