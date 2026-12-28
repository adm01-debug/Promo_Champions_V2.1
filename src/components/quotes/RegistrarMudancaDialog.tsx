import { useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CANAIS_DA_RESPOSTA,
  useRegistrarMudanca,
} from '@/hooks/quotes/useMudancasPedidas';

interface Props {
  quoteId: string;
  titulo: string;
}

/** "Pediu mudança": a terceira resposta do cliente, ao lado de aprovou e recusou. */
export function RegistrarMudancaDialog({ quoteId, titulo }: Props) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [canal, setCanal] = useState('');
  const registrar = useRegistrarMudanca();
  const pronto = texto.trim().length >= 3 && canal !== '';

  return (
    <Dialog
      open={aberto}
      onOpenChange={a => {
        setAberto(a);
        if (a) {
          setTexto('');
          setCanal('');
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1 text-xs">
          <MessageSquareText className="h-3 w-3" />
          Pediu mudança
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>O cliente pediu mudança</DialogTitle>
          <DialogDescription>
            O que ele quer mudar em "{titulo}"? O vendedor recebe uma tarefa com este
            texto, e os lembretes automáticos param.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="mudanca-texto">O que o cliente pediu</Label>
            <Textarea
              id="mudanca-texto"
              value={texto}
              maxLength={2000}
              rows={4}
              onChange={e => setTexto(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="mudanca-canal">Por onde ele respondeu</Label>
            <Select value={canal} onValueChange={setCanal}>
              <SelectTrigger id="mudanca-canal">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                {CANAIS_DA_RESPOSTA.map(c => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setAberto(false)}>
            Voltar
          </Button>
          <Button
            disabled={!pronto || registrar.isPending}
            onClick={() =>
              registrar.mutate(
                { quoteId, texto, canal },
                { onSuccess: () => setAberto(false) }
              )
            }
          >
            {registrar.isPending ? 'Registrando…' : 'Registrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
