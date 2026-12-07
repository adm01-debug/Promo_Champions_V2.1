-- Retira do papel anônimo (internet) o poder de escrever na cadeia de orçamento
-- e pedido. Mesmo defeito e mesma correção da migration 20261212120000.
--
-- Caso especial: report_embed_tokens. O relatório público NÃO lê esta tabela
-- como `anon` — quem lê é a edge function report-embed-public com service_role.
-- Por isso revogar de `anon` não quebra o embed, e ainda tira da internet o
-- poder de tentar adivinhar/apagar tokens.

revoke all on table public.quotes from anon;
revoke all on table public.quote_items from anon;
revoke all on table public.quotes_inbound from anon;
revoke all on table public.quote_sync_inbound_log from anon;
revoke all on table public.quote_conversion_audit from anon;
revoke all on table public.orders from anon;
revoke all on table public.order_items from anon;
revoke all on table public.order_status_events from anon;
revoke all on table public.report_embed_tokens from anon;
