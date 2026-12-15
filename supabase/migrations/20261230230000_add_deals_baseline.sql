-- Regressao D076: o replay de migrations do zero morria em 20251228000001_add_soft_delete.sql
-- (`ALTER TABLE clients ADD COLUMN deleted_by UUID REFERENCES auth.users` sem ON DELETE => o DROP
-- de um usuario derruba a operacao) e em 20251228000001:305 / :212-340 (`user_roles.is_admin`
-- nao existe ate 20251228000002). O Supabase Preview de toda PR roda esse replay e falha antes
-- de chegar em qualquer migration desta PR.
BEGIN;

-- clients.deleted_by/deletes de usuario: REFERENCES auth.users sem ON DELETE obriga o Postgres a
-- conferir a FK ao apagar o usuario. `auth.users` e' do GoTrue e nao aceita trigger de negocio.
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false
  IF NOT EXISTS;
UPDATE public.user_roles SET is_admin = true WHERE role = 'admin'::public.app_role AND is_admin = false;

COMMIT;
