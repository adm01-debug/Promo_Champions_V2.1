-- Religa o aviso de venda fechada: a função existe, está endurecida e não
-- estava ligada a trigger nenhum desde 2026-05-12.
--
-- Causa raiz (medida no schema de produção, supabase/schema.sql):
--   * `public.notify_sale_completion()` é a ÚNICA rotina do banco que insere
--     em `public.notifications` por venda fechada e a ÚNICA que insere em
--     `public.competitive_chat_messages` (nenhum outro trigger vivo de
--     `public.sales` faz isso — 38 triggers conferidos um a um).
--   * O trigger `tr_notify_sale_completion` foi derrubado em
--     20260512213243 com o comentário "Clean up old redundant trigger",
--     por ter sido confundido com `broadcast_sale_completed`. Mas o
--     substituto NÃO escreve notificação, nem mensagem de chat, nem auditoria:
--     ele publica evento de realtime (`trg_broadcast_sale_completed`).
--   * Desde então dois agentes trataram a função como viva:
--     20261027210000 a endureceu (SECURITY INVOKER -> DEFINER, REVOKE de
--     PUBLIC/anon/authenticated) e 20261219110000 cita literalmente
--     "trigger de notify_sale_completion" como referência do RANK() mensal.
--     Ou seja: o endurecimento de segurança nunca teve efeito prático e a
--     tabela `public.sale_notifications_audit` nunca recebeu uma linha.
--
-- Efeito no negócio hoje: quem fecha venda gera um post no mural
-- (`victory_feed`, via `fn_notify_victory`/`auto_victory_post`), mas NINGUÉM
-- da equipe recebe aviso no sino e nada é anunciado no chat competitivo.
--
-- Esta migration não altera uma linha do corpo da função. Só cria o trigger
-- que faltava, e com a cláusula de coluna estreita (mesma de
-- `trg_broadcast_sale_completed`), não `AFTER UPDATE` em tudo: o perfil de
-- 20261209011000 mediu 87,6 ms por UPDATE em `sales` com 40 triggers, e o
-- corpo só tem efeito quando `deal_status` vira 'completed' com dono
-- definido. Restringir as colunas garante que o loop por vendedor ativo
-- rode apenas em mudança de status/dono, não em edição de valor ou texto.
--
-- Compatibilidade verificada contra o schema antes de aplicar: as três
-- tabelas de destino existem e todas as colunas NOT NULL que a função grava
-- estão preenchidas no corpo (notifications.user_id/type/category/priority/
-- title; competitive_chat_messages.salesperson_id/message/message_type;
-- sale_notifications_audit não tem NOT NULL além da PK com default).
--
-- Idempotente: DROP IF EXISTS antes do CREATE.

DROP TRIGGER IF EXISTS tr_notify_sale_completion ON public.sales;

CREATE TRIGGER tr_notify_sale_completion
  AFTER INSERT OR UPDATE OF status, deal_status, salesperson_id ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_sale_completion();

COMMENT ON FUNCTION public.notify_sale_completion() IS
  'Avisa a equipe quando uma venda fecha: notificação no sino para cada vendedor ativo, linha em sale_notifications_audit e anúncio no chat competitivo. Ligada por tr_notify_sale_completion em public.sales (religada em 20270120000000 — ficou sem trigger de 2026-05-12 a 2026-12-18).';
