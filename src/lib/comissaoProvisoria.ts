import { formatDate } from '@/lib/orderTracking/stages';
import type { Commission } from '@/hooks/useCommissions';

/**
 * Provisória até `fica_firme_em`; firme quando `firme_em` está preenchido.
 * O status textual continua sendo os 4 de sempre — isto é só o rótulo de
 * "provisória/firme" que o servidor calcula.
 */
export const rotuloProvisao = (
  c: Pick<Commission, 'status' | 'fica_firme_em' | 'firme_em'>
): { label: string; provisoria: boolean; firme: boolean } => {
  if (c.status === 'paid') return { label: 'Paga', provisoria: false, firme: true };
  if (c.status === 'cancelled')
    return { label: 'Cancelada', provisoria: false, firme: false };
  if (c.firme_em) return { label: 'Firme', provisoria: false, firme: true };
  if (c.fica_firme_em) {
    return {
      label: `Provisória até ${formatDate(c.fica_firme_em)}`,
      provisoria: true,
      firme: false,
    };
  }
  return { label: 'Pendente', provisoria: false, firme: false };
};
