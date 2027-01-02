-- Papel da Coordenacao do Financeiro (decisao do dono de 02/01/2027: pedido abaixo do minimo so
-- passa com o Coordenador Comercial ou a Coordenacao do Financeiro).
--
-- Arquivo proprio: valor novo de enum so pode ser usado depois de gravado.
-- Ninguem recebe o papel aqui.
--
-- Desfazer: `supabase/volta/20270430000000_papel_coordenador_financeiro.volta.sql`.

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'coordenador_financeiro';
