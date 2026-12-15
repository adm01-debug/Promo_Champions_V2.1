-- Decisao do Joaquim (14/12/2026), TAREFA da alcada de desconto:
-- acima da alcada do vendedor quem aprova e o COORDENADOR COMERCIAL. Ate hoje
-- `decide_approval_request` so aceitava `is_admin_or_manager`, entao o papel
-- responsavel pela alcaada nao conseguia tirar a solicitacao da fila.
--
-- Migration propria por uma razao tecnica: PostgreSQL nao deixa USAR um valor
-- recem-criado de enum na mesma transacao que o criou ("unsafe use of new value").
-- O uso (is_coordenador_comercial) esta em 20261230151000.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'coordenador_comercial';
