import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { validarRegistroDePerda, type RegistroDePerda } from './motivoDePerda';
import { MotivoDePerdaDialog } from './MotivoDePerdaDialog';

interface MotivoDePerdaUnicoProps {
  perda: {
    id: string;
    nome: string;
    notes?: string | null;
    expectedVersion?: number;
  } | null;
  /** Cartão único: move a venda para Perdido com o motivo (p_loss_reason). */
  moverDeal?: (dealId: string, motivo: string, versao?: number) => void;
  /** Lote: recebe o motivo confirmado para mover as vendas selecionadas. */
  moverEmMassa?: (registro: RegistroDePerda) => void;
  onFechar: () => void;
}

/**
 * Cartão único: pergunta o motivo ANTES de mover e manda o motivo junto com a
 * transição (p_loss_reason). O banco recusa orçamento indo para Perdido sem um
 * dos 7 motivos. As observações vão em seguida no UPDATE, que a RLS do vendedor
 * dono libera.
 */
export const MotivoDePerdaUnico = ({
  perda,
  moverDeal,
  moverEmMassa,
  onFechar,
}: MotivoDePerdaUnicoProps) => {
  return (
    <MotivoDePerdaDialog
      negocio={perda}
      onFechar={onFechar}
      onRegistrado={registro => {
        if (moverEmMassa) {
          moverEmMassa(registro);
          return;
        }
        if (!moverDeal || !perda) return;
        moverDeal(perda.id, registro.motivo, perda.expectedVersion);
        void (async () => {
          if (!validarRegistroDePerda(registro).valido) return;
          const { error } = await supabase
            .from('sales')
            .update({
              competitor_name: registro.concorrente?.trim() || null,
              notes: registro.observacao?.trim() || perda.notes || null,
            })
            .eq('id', perda.id);
          if (error)
            toast.warning('Motivo registrado, mas as observações não foram salvas');
        })();
      }}
    />
  );
};
