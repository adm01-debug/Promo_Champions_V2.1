import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCsAccountOptions } from '@/hooks/customer-success/useRenewalsQbr';
import { useSalespeopleMin } from '@/hooks/sales/useSalespeopleMin';

/** Valor do item "Sem responsável": o Radix Select não aceita item com valor vazio. */
const SEM_RESPONSAVEL = 'nenhum';

interface CsAccountOwnerFieldsProps {
  accountId: string;
  ownerId: string;
  onAccountChange: (id: string) => void;
  onOwnerChange: (id: string) => void;
}

/** Campos de conta e responsável usados nos cadastros de renovação e de QBR. */
export function CsAccountOwnerFields({
  accountId,
  ownerId,
  onAccountChange,
  onOwnerChange,
}: CsAccountOwnerFieldsProps) {
  const contas = useCsAccountOptions();
  const vendedores = useSalespeopleMin();

  return (
    <>
      <div className="space-y-1">
        <Label>Conta</Label>
        <Select value={accountId} onValueChange={onAccountChange}>
          <SelectTrigger aria-label="Conta" disabled={contas.isLoading}>
            <SelectValue
              placeholder={contas.isLoading ? 'Carregando contas…' : 'Escolha a conta'}
            />
          </SelectTrigger>
          <SelectContent>
            {(contas.data ?? []).map(c => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {contas.error ? (
          <p className="text-xs text-destructive">Não foi possível carregar as contas.</p>
        ) : contas.data?.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nenhuma conta cadastrada. Cadastre a conta em ABM antes.
          </p>
        ) : null}
      </div>

      <div className="space-y-1">
        <Label>Responsável</Label>
        <Select
          value={ownerId || SEM_RESPONSAVEL}
          onValueChange={valor => onOwnerChange(valor === SEM_RESPONSAVEL ? '' : valor)}
        >
          <SelectTrigger aria-label="Responsável" disabled={vendedores.isLoading}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEM_RESPONSAVEL}>Sem responsável</SelectItem>
            {(vendedores.data ?? []).map(v => (
              <SelectItem key={v.id} value={v.id}>
                {v.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {vendedores.error ? (
          <p className="text-xs text-destructive">
            Não foi possível carregar os vendedores.
          </p>
        ) : !ownerId ? (
          <p className="text-xs text-muted-foreground">
            Sem responsável, a automação não cria tarefa nem evento para ninguém.
          </p>
        ) : null}
      </div>
    </>
  );
}
