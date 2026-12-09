import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  useMarkEntityForReindex,
  type EntidadeIndexavel,
} from '@/hooks/semantic/useMarkEntityForReindex';
import { useUserRoles } from '@/hooks/useUserRoles';

interface ReindexEntityButtonProps {
  tipo: EntidadeIndexavel;
  entityId: string;
  className?: string;
}

/**
 * "Reindexar busca" de um registro. Só aparece para admin/manager: é o que
 * public.mark_entity_for_reindex autoriza (os demais recebem 'forbidden').
 */
export function ReindexEntityButton({
  tipo,
  entityId,
  className,
}: ReindexEntityButtonProps) {
  const { isAdminOrManager } = useUserRoles();
  const marcar = useMarkEntityForReindex();
  if (!isAdminOrManager) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      className={className}
      disabled={marcar.isPending}
      onClick={() => marcar.mutate({ tipo, id: entityId })}
    >
      <RefreshCw className={`mr-1 h-4 w-4 ${marcar.isPending ? 'animate-spin' : ''}`} />
      {marcar.isPending ? 'Reindexando...' : 'Reindexar busca'}
    </Button>
  );
}
