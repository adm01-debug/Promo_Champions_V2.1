-- Resgatado de volume Docker orfao (esquema 1187c3b8a938); NAO e migration.
-- Itens: TRIGGER:tr247
-- Bancos de origem (exemplos): 78230fb69d78/postgres (+0)

CREATE TRIGGER tr247 AFTER UPDATE OF status, total_value ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.sync_quote_to_sale_status();
