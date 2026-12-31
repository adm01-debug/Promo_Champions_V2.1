-- Desfazer de 20270378000000_create_channel_credential_do_banco.sql
--
-- Nao ha o que desfazer. A funcao `public.create_channel_credential` JA EXISTIA em producao
-- antes desta migration; ela nasceu no banco e nunca passou por migration nenhuma. A
-- migration so trouxe para o repositorio o texto que ja estava rodando, com o corpo
-- identico ao de producao (conferido com compara-funcoes: "IGUAL", nada some).
--
-- Por isso este arquivo NAO derruba a funcao e NAO revoga permissao: ela e o caminho
-- vivo de cadastro de canal multichannel (`/multichannel`, etapa 094). Tirar a funcao
-- daqui seria a primeira regressao do garimpo - a tela de canal quebra e o segredo do
-- canal deixa de ir para `_internal_secrets`.
--
-- O que se desfaz, entao, e nada. Se um dia a funcao for substituida, o desfazer da
-- substituta e que trata disso; esta volta continua sendo um no-op registrado.
BEGIN;
DO $g$
BEGIN
  IF to_regprocedure('public.create_channel_credential(text,text,text,text,jsonb)') IS NULL THEN
    RAISE NOTICE 'nada a desfazer: a funcao ja nao existe (veio de antes da migration)';
  ELSE
    RAISE NOTICE 'nada a desfazer: create_channel_credential e funcao viva de producao, anterior a esta migration';
  END IF;
END;
$g$;
COMMIT;
