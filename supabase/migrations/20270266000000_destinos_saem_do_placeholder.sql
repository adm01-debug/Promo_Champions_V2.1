-- Tira os dois destinos do barramento do Champions do endereco de rascunho.
--
-- O QUE FOI MEDIDO NO BANCO OFICIAL EM 2026-12-23 (so leitura):
--   * `outbox` do Champions: **359 eventos** `champions.pedido.status`, todos de
--     23/12, e **ZERO entregas** em `outbox_entregas`.
--   * `evento_destinos`: as duas linhas apontam para
--     `https://placeholder.invalid/eventos-inbox` — endereco de rascunho, nunca
--     preenchido. Criadas em 15/12 (`zapp`) e 21/12 (`singu`), ambas `ativo=false`.
--   Ou seja: o lado publicador do Champions FUNCIONA (359 fatos gerados hoje) e o
--   lado da entrega nunca foi terminado. Nada se perdeu: a outbox segurou tudo.
--
-- PARA ONDE VAI, E POR QUE:
--   * `zapp`  -> entrada `eventos-inbox` do Zapp Web V2. A matriz de integracoes
--     (evento 42) diz: `champions.pedido.status` -> "Zapp Web V2 (aba de vendas da
--     conversa: onde esta meu pedido?)". A funcao `eventos-inbox` existe e esta
--     publicada no repo do Zapp.
--   * `singu` -> entrada `eventos-inbox` do Singu V2 (existe e esta publicada),
--     assinando `pedido.formalizado`.
--
-- O QUE ESTA MIGRATION **NAO** FAZ: nao liga nenhum dos dois (`ativo` fica como
-- esta, `false`). Ligar manda 359 eventos de uma vez para o sistema do outro lado;
-- isso tem de ser combinado com o chat dono daquele sistema antes (regra §11), e e
-- um UPDATE de uma linha quando ele confirmar. Corrigir o endereco agora e o que
-- tira a pendencia do caminho critico sem efeito em producao.
--
-- IDEMPOTENTE e SEGURA: so troca a linha que ainda esta com o rascunho. Se alguem
-- ja tiver corrigido, nao sobrescreve.
--
-- Para reverter: devolver `url` para 'https://placeholder.invalid/eventos-inbox'
-- nas linhas `zapp` e `singu`.

UPDATE public.evento_destinos
   SET url = 'https://tnnnlkbymytvtqngbbqh.supabase.co/functions/v1/eventos-inbox'
 WHERE nome = 'zapp'
   AND url = 'https://placeholder.invalid/eventos-inbox';

UPDATE public.evento_destinos
   SET url = 'https://pgxfvjmuubtbowutlide.supabase.co/functions/v1/eventos-inbox'
 WHERE nome = 'singu'
   AND url = 'https://placeholder.invalid/eventos-inbox';

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.evento_destinos
   WHERE url = 'https://placeholder.invalid/eventos-inbox';
  IF n > 0 THEN
    RAISE EXCEPTION 'ainda restam % destino(s) no endereco de rascunho', n;
  END IF;
END $$;
