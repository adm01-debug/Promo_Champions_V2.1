-- Cadastra a permissão curinga '*' e concede ao papel admin.
--
-- Por que: src/config/role-permissions.json dá admin = ["*"], mas o gerador
-- scripts/generate-role-permissions-seed.mjs ignora '*' de propósito, então o
-- curinga nunca chegou ao banco. Hoje o admin tem apenas as linhas explícitas
-- postas à mão por 20261117020000_role_permissions_admin.sql. Enquanto
-- public.permissions tiver exatamente aquelas linhas isso é equivalente; na
-- primeira permissão nova cadastrada (por migration ou pela própria tela de
-- Permissões) o admin perderia o acesso em silêncio. Esta migration torna o
-- curinga explícito ANTES de src/hooks/usePermissions.ts passar a ler o banco,
-- para que a troca de fonte não possa tirar permissão de ninguém.
--
-- Não concede acesso novo: nenhuma policy do banco consulta role_permissions e
-- o acesso real continua decidido por has_role(auth.uid(),'admin'). Isto apenas
-- alinha o dado à semântica que o JSON já declara.
--
-- Idempotente: o INSERT da permissão é guardado por NOT EXISTS (cobre as duas
-- UNIQUE: permissions(name) e permissions(resource,action)) e a concessão usa
-- ON CONFLICT na UNIQUE role_permissions(role,permission_id). Nenhum DELETE,
-- nenhum DROP, nenhum CREATE TABLE/INDEX/FUNCTION.

INSERT INTO public.permissions (name, description, resource, action)
SELECT
  '*',
  'Curinga: acesso total. Espelha admin=["*"] de src/config/role-permissions.json.',
  '*',
  '*'
WHERE NOT EXISTS (
  SELECT 1
  FROM public.permissions
  WHERE name = '*'
     OR (resource = '*' AND action = '*')
);

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'admin'::public.app_role, p.id
FROM public.permissions p
WHERE p.resource = '*'
  AND p.action = '*'
ON CONFLICT (role, permission_id) DO NOTHING;
