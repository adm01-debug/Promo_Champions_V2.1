import { toast } from 'sonner';
import { useRegistrarPerda } from '@/hooks/useRegistrarPerda';
import { MotivoDePerdaDialog } from './MotivoDePerdaDialog';

/**
 * Cartão único: recebe o motivo que o diálogo devolveu e grava na venda.
 *
 * O diálogo não grava sozinho porque o lote do kanban (D026) precisa do motivo
 * para aplicar em várias vendas; a gravação de uma venda só mora aqui.
 */
export const MotivoDePerdaUnico = ({
  perda,
  onFechar,
}: {
  perda: { id: string; nome: string; notes?: string | null } | null;
  onFechar: () => void;
}) => {
  const registrar = useRegistrarPerda();
  return (
    <MotivoDePerdaDialog
      negocio={perda}
      onFechar={onFechar}
      onRegistrado={registro =>
        registrar.mutate(
          { dealId: perda?.id ?? '', notesAtuais: perda?.notes ?? null, ...registro },
          {
            onSuccess: () => toast.success('Motivo da perda registrado'),
            onError: e =>
              toast.error(
                e.message === 'SEM_PERMISSAO'
                  ? 'Sem permissão para registrar a perda desta venda'
                  : 'Não foi possível registrar o motivo'
              ),
          }
        )
      }
    />
  );
};
