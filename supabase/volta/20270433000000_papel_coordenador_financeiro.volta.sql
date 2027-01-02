-- Desfazer de 20270433000000_papel_coordenador_financeiro.sql.
--
-- O Postgres nao remove valor de enum sem recriar o tipo, e sem ninguem com o papel ele nao
-- libera nada. Fica como esta; nenhum dado e apagado.
SELECT 'coordenador_financeiro permanece no enum app_role' AS aviso;
