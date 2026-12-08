-- Território parava de contar em dobro cada venda ganha.
--
-- CAUSA (lida no codigo, nao suposta)
-- public.sales tem DOIS triggers vivos que escrevem o mesmo territorio:
--
--   tr_sync_territory      AFTER INSERT OR UPDATE OR DELETE  (schema.sql:25205)
--     -> public.sync_territory_ownership
--     -> private.sincronizar_territorio  = RECOMPUTO
--        (20261208541000_territorio_fonte_unica.sql:83-92:
--         total_revenue = COALESCE((SELECT SUM(amount) ...), 0))
--
--   tr_territory_conquest  AFTER INSERT ... WHEN deal_status='completed'
--     (20261209050000_conquista_e_conversao_usam_deal_status.sql:87-92)
--     -> private.handle_territory_conquest = ACUMULADOR
--        (mesma migration, :118-123: total_revenue = total_revenue + NEW.amount,
--         total_deals = total_deals + 1)
--
-- Trigger AFTER de linha dispara em ordem alfabetica de nome, e
-- `tr_sync_territory` < `tr_territory_conquest`. Logo, a cada INSERT de venda
-- ganha com territorio: o primeiro recomputa o total correto (ja incluindo a
-- venda nova) e o segundo soma NEW.amount DE NOVO em cima. O faturamento e a
-- contagem de negocios do territorio saem com o DOBRO da venda recem-gravada.
--
-- Isto e o mesmo defeito de acumulador que 20261208541000 removeu
-- (cabecalho, :33-35: "A contagem vira RECOMPUTO ... em vez de acumulador"),
-- reintroduzido pela migration seguinte.
--
-- POR QUE AINDA NAO DOEU
-- Hoje as 957 vendas de producao tem territory_id NULL, e as duas funcoes
-- retornam cedo quando ele e NULL — o defeito esta dormente. Ele acorda na
-- primeira venda gravada com territorio.
--
-- CONSERTO
-- handle_territory_conquest para de mexer nos totais e delega ao MESMO nucleo
-- que o outro trigger usa (private.sincronizar_territorio), que ja faz os
-- totais por recomputo, a troca de dono e o INSERT em territory_history. E o
-- principio declarado em 20261208541000:31 ("os dois triggers passam a chamar
-- UMA funcao so ... com isso nao ha mais como divergirem"). Rodar o recomputo
-- duas vezes no mesmo INSERT e inofensivo e esta previsto no comentario
-- :137-139 da mesma migration ("como o nucleo recomputa (nao acumula),
-- disparar a mais e inofensivo").
--
-- O que NAO muda: nenhuma tabela, coluna, grant, policy ou trigger. So o corpo
-- de uma funcao (CREATE OR REPLACE preserva privilegios). Nenhuma alteracao de
-- dado: os totais ja gravados nao sao corrigidos retroativamente — backfill e
-- escrita de dado em producao e decisao do dono (AGENTS §5.8).

CREATE OR REPLACE FUNCTION private.handle_territory_conquest()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    -- Venda sem território não conquista nada; o núcleo também retorna cedo
    -- com NULL, mas sair aqui evita a chamada.
    IF NEW.territory_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Núcleo único: recomputa totais, decide o dono e grava territory_history.
    PERFORM private.sincronizar_territorio(NEW.territory_id);

    RETURN NEW;
END;
$function$;
