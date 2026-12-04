import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CONFIG_QUERY_OPTIONS } from '@/config/queryOptions';
import rolePermissionsConfig from '@/config/role-permissions.json';

type Permission = string;
type Role = 'admin' | 'manager' | 'salesperson';

interface UserPermissions {
  role: Role | null;
  permissions: Permission[];
}

// Fallback de indisponibilidade — NÃO é a fonte. A lista de permissões vem de
// public.role_permissions (lida por get_user_permissions()), que é exatamente o
// que a tela Configurações > Permissões grava. Este mapa só entra em cena se a
// RPC falhar (rede fora, grant removido), para que indisponibilidade não vire
// lockout em massa.
const ROLE_PERMISSIONS = rolePermissionsConfig.roles as Record<Role, Permission[]>;

export const usePermissions = () => {
  const { user } = useAuth();

  const { data: permissions, isLoading } = useQuery<UserPermissions>({
    // A chave carrega o id do usuário: sem ele o cache de uma conta servia a
    // próxima na mesma aba (troca de conta sem reload), e com permissões vindas
    // do banco isso passaria a decidir acesso.
    queryKey: ['user-permissions', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const userId = user?.id;
      if (!userId) return { role: null, permissions: [] };

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .order('role')
        .limit(1)
        .maybeSingle();

      // Fail-closed: users with no assigned role get zero permissions.
      // Never default to 'salesperson' — that silently grants access to users
      // whose role has not been provisioned yet.
      if (!roleData?.role) {
        return { role: null, permissions: [] };
      }

      const role = roleData.role as Role;

      // get_user_permissions() é SECURITY DEFINER de propósito: a policy de
      // role_permissions só deixa admin e gerente lerem a tabela, então um
      // vendedor lendo direto receberia zero linhas (RLS filtra linha, não dá
      // erro) e perderia todo o acesso.
      const { data: rpcRows, error: rpcError } =
        await supabase.rpc('get_user_permissions');

      if (rpcError) {
        return { role, permissions: ROLE_PERMISSIONS[role] ?? [] };
      }

      // Zero linhas com papel existente é resposta legítima — é o caso do admin
      // ter desmarcado tudo na matriz. Honrar o zero é o que faz a tela valer.
      return {
        role,
        permissions: (rpcRows ?? []).map(row => row.permission_name),
      };
    },
    ...CONFIG_QUERY_OPTIONS,
  });

  const hasPermission = (permission: Permission): boolean => {
    if (!permissions) return false;
    if (permissions.permissions.includes('*')) return true;
    return permissions.permissions.includes(permission);
  };

  const hasAnyPermission = (perms: Permission[]): boolean => {
    return perms.some(hasPermission);
  };

  const hasAllPermissions = (perms: Permission[]): boolean => {
    return perms.every(hasPermission);
  };

  const canAccess = (resource: string, action: 'read' | 'write' | 'delete'): boolean => {
    return hasPermission(`${resource}:${action}`);
  };

  return {
    role: permissions?.role ?? null,
    permissions: permissions?.permissions ?? [],
    isLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccess,
    isAdmin: permissions?.role === 'admin',
    isManager: permissions?.role === 'manager',
  };
};
