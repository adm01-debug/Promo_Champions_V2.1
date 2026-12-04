-- F3911 - O objecto criado em public nao pode nascer aberto para anon.
--
-- Antes do event trigger, toda tabela nova em public recebia CRUD completo do
-- default ACL do owner supabase_admin: o objeto existia acessivel por anon
-- antes de alguem conseguir escrever a policy. Medido em producao: 389 das 414
-- tabelas de public tinham INSERT para anon.
--
-- Este teste cria uma tabela descartavel, confere que anon nao consegue usar e
-- que service_role (usado pelas edge functions) e authenticated seguem com o
-- que precisam. Depois derruba a tabela.
DO $$
DECLARE
  v_tem_insert boolean;
  v_tem_select boolean;
  v_truncate_auth boolean;
  v_svc_insert boolean;
  v_tem_trigger int;
BEGIN
  SELECT count(*) INTO v_tem_trigger FROM pg_event_trigger
   WHERE evtname = 'revoga_anon_em_ddl_public';
  IF v_tem_trigger = 0 THEN
    RAISE EXCEPTION 'event_trigger_revoga_anon_em_ddl_public_ausente';
  END IF;

  DROP TABLE IF EXISTS public._probe_f3911;
  CREATE TABLE public._probe_f3911 (id int);
  BEGIN
    SELECT has_table_privilege('anon', 'public._probe_f3911', 'INSERT'),
           has_table_privilege('anon', 'public._probe_f3911', 'SELECT'),
           has_table_privilege('authenticated', 'public._probe_f3911', 'TRUNCATE'),
           has_table_privilege('service_role', 'public._probe_f3911', 'INSERT')
      INTO v_tem_insert, v_tem_select, v_truncate_auth, v_svc_insert;

    IF v_tem_insert OR v_tem_select THEN
      RAISE EXCEPTION 'tabela_nova_nasceu_aberta_para_anon (insert=%, select=%)',
        v_tem_insert, v_tem_select;
    END IF;
    IF v_truncate_auth THEN
      RAISE EXCEPTION 'authenticated_recebeu_TRUNCATE_sem_ninguem_pedir';
    END IF;
    IF NOT v_svc_insert THEN
      RAISE EXCEPTION 'service_role_perdeu_insert_e_vai_quebrar_as_edge_functions';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    DROP TABLE IF EXISTS public._probe_f3911;
    RAISE;
  END;

  DROP TABLE IF EXISTS public._probe_f3911;
END $$;