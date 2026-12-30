-- Desfazer de 20270369000000_par_com_o_dp_confirmado_pelo_administrador.sql
--
-- A migration cria o cadastro do colaborador que o DP manda, a trilha de
-- confirmacao e as RPCs que o administrador usa para ligar a pessoa do DP ao
-- login e ao vendedor daqui.
--
-- AS TABELAS FICAM. `private.colaborador_dp` e `private.colaborador_dp_trilha`
-- ja guardam quem foi confirmado, por quem e quando; `private.acesso_dp` e
-- `private.vendedor_dp` sao do kit do barramento e tem historico. A regra do
-- dono (30/12, mural 8350) proibe remover historico: desfazer aqui = tirar o
-- comportamento, nao o que ja foi gravado.
--
-- Fica de pe tambem `private.colaborador_dp_receber(uuid)`: e o tratador que o
-- roteamento do barramento (`public.eventos_tratador_do_sistema`) escolhe
-- quando o evento chega. Tirar um tratador vivo derrubaria a entrada do DP.
BEGIN;
SET LOCAL lock_timeout = '10s';

DROP FUNCTION IF EXISTS public.colaborador_dp_desfazer(text, text);
DROP FUNCTION IF EXISTS public.colaborador_dp_confirmar(text, uuid, uuid);
DROP FUNCTION IF EXISTS public.colaborador_dp_sem_par();
DROP FUNCTION IF EXISTS public.colaborador_dp_listar();
DROP FUNCTION IF EXISTS private.colaborador_dp_avisar_sem_par(text, text);
DROP FUNCTION IF EXISTS private.colaborador_dp_acesso(text, text, text, boolean);
DROP FUNCTION IF EXISTS private.colaborador_dp_sugestao(text);

COMMIT;
