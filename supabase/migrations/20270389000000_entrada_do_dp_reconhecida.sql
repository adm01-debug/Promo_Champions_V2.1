-- types-drift: pre-migration
-- Entrada do Departamento Pessoal reconhecida pelo nome (E264/E270).
--
-- Causa: o DP publica `comissao.percentual.definido` e `colaborador.*` para ca e
-- o tratador (`private.dp_tratar_evento`, `20270341000000`, linha 130) confere
-- `origem = 'dp'` antes de aplicar. O segredo do recebedor
-- (`PROMO_EVENTOS_WEBHOOK_SECRETS`) aceita chave com nome, mas chama-la de `dp`
-- fazia o recebedor tratar o nome como o de um DESTINO deste lado
-- (`{ "champions": {"ativa": "..."} }`), que e o lugar de quem ENVIA.
--
-- 1. Declara o nome `dp` como EMISSOR reconhecido na entrada, em
--    `public.evento_emissores_conhecidos`, para as duas pontas dizerem a mesma
--    coisa sem depender de nome de variavel de ambiente.
-- 2. `segredo_env` guarda so o NOME da variavel (`PROMO_EVENTOS_DP`), no mesmo
--    formato de `public.evento_destinos`. O valor fica no secret da edge.
-- 3. Nao cria destino, nao liga nada, nao publica evento: o lado de receber ja
--    existe e este trabalho so da nome a ele.
-- SEM DDL DE APAGAMENTO: INTENCIONAL (nada e removido nem esvaziado)
-- Desfazer: `supabase/volta/20270389000000_entrada_do_dp_reconhecida.volta.sql`.

BEGIN;
SET LOCAL lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS public.evento_emissores_conhecidos (
  nome        text PRIMARY KEY CHECK (nome ~ '^[a-z][a-z0-9_]*$'),
  segredo_env text NOT NULL CHECK (segredo_env ~ '^PROMO_EVENTOS_[A-Z0-9_]+$'),
  tipos       text[] NOT NULL DEFAULT '{}',
  observacao  text,
  criado_em   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.evento_emissores_conhecidos IS
  'Quem pode mandar evento para ca (entrada). Espelho de public.evento_destinos, que e para onde este sistema envia. Nao guarda segredo: guarda o NOME da variavel de ambiente.';
COMMENT ON COLUMN public.evento_emissores_conhecidos.tipos IS
  'Tipos de evento que este emissor ja mandou ou pode mandar. Vazio = qualquer tipo que o tratador reconheca.';

ALTER TABLE public.evento_emissores_conhecidos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.evento_emissores_conhecidos FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.evento_emissores_conhecidos TO service_role;

DROP POLICY IF EXISTS evento_emissores_conhecidos_service_role ON public.evento_emissores_conhecidos;
CREATE POLICY evento_emissores_conhecidos_service_role ON public.evento_emissores_conhecidos
  FOR ALL TO service_role USING (true) WITH CHECK (true);

INSERT INTO public.evento_emissores_conhecidos (nome, segredo_env, tipos, observacao)
SELECT 'dp', 'PROMO_EVENTOS_DP',
       ARRAY['comissao.percentual.definido', 'colaborador.criado', 'colaborador.atualizado', 'colaborador.desligado'],
       'Departamento Pessoal. Dono dos dados da pessoa e do percentual de comissao; aqui so o tratador aplica.'
 WHERE NOT EXISTS (SELECT 1 FROM public.evento_emissores_conhecidos WHERE nome = 'dp');

COMMIT;

-- DOWN MIGRATION (Rollback): ver supabase/volta/20270389000000_entrada_do_dp_reconhecida.volta.sql
