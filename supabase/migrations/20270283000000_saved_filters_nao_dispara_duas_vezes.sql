-- Etapa 205 do QA (docs/qa/05-PROGRESSO.md): "remover indices/gatilhos exatamente
-- duplicados". A 20261220001900 zerou os pares da epoca; sobrou um par que ela nao
-- viu porque os gatilhos tem NOMES diferentes, mas executam a MESMA funcao:
--
--   trigger_single_default_filter       BEFORE INSERT OR UPDATE OF is_default ... WHEN (new.is_default = true)
--   ensure_single_default_filter_trigger BEFORE INSERT OR UPDATE                 (sem WHEN)
--
-- Medido em producao em 24/12/2026: `saved_filters` era a UNICA relacao de public
-- com o mesmo par (tabela, funcao) repetido. O efeito nao e corrupcao - a funcao
-- e idempotente -, e sim um UPDATE inutil em public.saved_filters para cada
-- INSERT/UPDATE do usuario, rodando duas vezes.
--
-- O gatilho com recorte (`UPDATE OF is_default ... WHEN new.is_default`) e
-- estritamente mais barato e cobre o mesmo caso. Ele fica; o gatilho amplo sai.
-- DROP IF EXISTS mantem a migration segura se o catalogo de producao divergir
-- do que foi medido.

DROP TRIGGER IF EXISTS ensure_single_default_filter_trigger ON public.saved_filters;

COMMENT ON TRIGGER trigger_single_default_filter ON public.saved_filters IS
  'Unico gatilho de filtro padrao por usuario+entidade. O gatilho amplo de mesmo efeito foi removido na 20270283000000 (disparava a mesma funcao duas vezes por escrita).';
