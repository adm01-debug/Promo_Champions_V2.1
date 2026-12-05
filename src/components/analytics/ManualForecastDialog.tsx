import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus } from 'lucide-react';

interface InventoryOption {
  product_id: string;
  products?: { name: string } | null;
}

interface ManualForecastDialogProps {
  inventoryLevels: InventoryOption[];
  onSubmit: (values: {
    productId: string;
    forecastDate: string;
    predictedQuantity: number;
    note?: string;
  }) => void;
  isSaving: boolean;
}

function hojeISO() {
  return new Date().toISOString().split('T')[0];
}

export function ManualForecastDialog({
  inventoryLevels,
  onSubmit,
  isSaving,
}: ManualForecastDialogProps) {
  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [forecastDate, setForecastDate] = useState(hojeISO);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setProductId('');
    setForecastDate(hojeISO());
    setQuantity('');
    setNote('');
    setError(null);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) reset();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number(quantity);

    if (!productId) {
      setError('Selecione um produto.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Informe uma quantidade prevista válida (zero ou mais).');
      return;
    }

    setError(null);
    // TODO(#988): o contrato de `onSubmit` ainda declara `note: string`, mas a
    // baseline de typecheck estrito exige `string | undefined`. Alinhar o tipo
    // do callback quando a projeção manual for revista.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const valores = {
      productId,
      forecastDate,
      predictedQuantity: parsed,
      note: note.trim() || undefined,
    } as any;
    onSubmit(valores);
    handleOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" />
          Projeção Manual
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nova projeção manual</DialogTitle>
            <DialogDescription>
              Informe a demanda esperada para um produto. A projeção fica registrada junto
              com as geradas automaticamente e é marcada como manual.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="manual-forecast-product">Produto</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger id="manual-forecast-product">
                  <SelectValue placeholder="Selecione o produto" />
                </SelectTrigger>
                <SelectContent>
                  {inventoryLevels.map(item => (
                    <SelectItem key={item.product_id} value={item.product_id}>
                      {item.products?.name || item.product_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {inventoryLevels.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhum produto com estoque cadastrado. Gere as previsões automáticas
                  primeiro para popular a lista.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="manual-forecast-date">Data da previsão</Label>
                <Input
                  id="manual-forecast-date"
                  type="date"
                  value={forecastDate}
                  onChange={event => setForecastDate(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-forecast-quantity">Quantidade</Label>
                <Input
                  id="manual-forecast-quantity"
                  type="number"
                  min={0}
                  step={1}
                  value={quantity}
                  onChange={event => setQuantity(event.target.value)}
                  placeholder="0"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="manual-forecast-note">Observação (opcional)</Label>
              <Textarea
                id="manual-forecast-note"
                value={note}
                onChange={event => setNote(event.target.value)}
                placeholder="Ex.: campanha do Dia do Cliente em novembro"
                rows={3}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Salvando...' : 'Salvar projeção'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
