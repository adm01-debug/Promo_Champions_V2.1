-- Resgatado de volume Docker orfao (esquema f50e4a72dec6); NAO e migration.
-- Itens: TRIGGER:trg_comm
-- Bancos de origem (exemplos): 8e2307f53e98/postgres (+0)

CREATE TRIGGER trg_comm AFTER INSERT OR UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION private.handle_sale_commissions();
