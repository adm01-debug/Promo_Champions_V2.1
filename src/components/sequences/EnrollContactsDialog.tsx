import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, UserPlus } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useEnrollContacts } from '@/hooks/sequences/useEnrollContacts';
import {
  useEnrollableContacts,
  type EnrollableContact,
  type EnrollableContactType,
} from '@/hooks/sequences/useEnrollableContacts';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sequenceId: string;
}

const keyOf = (c: Pick<EnrollableContact, 'type' | 'id'>) => `${c.type}:${c.id}`;

export function EnrollContactsDialog({ open, onOpenChange, sequenceId }: Props) {
  const [type, setType] = useState<EnrollableContactType>('client');
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 300);
  const [selected, setSelected] = useState<Map<string, EnrollableContact>>(new Map());
  const { data, isLoading, isError, error } = useEnrollableContacts(type, debounced);
  const enroll = useEnrollContacts();

  const toggle = (c: EnrollableContact) =>
    setSelected(prev => {
      const next = new Map(prev);
      if (next.has(keyOf(c))) next.delete(keyOf(c));
      else next.set(keyOf(c), c);
      return next;
    });

  const close = (v: boolean) => {
    if (!v) {
      setSelected(new Map());
      setSearch('');
    }
    onOpenChange(v);
  };

  const submit = () => {
    if (selected.size === 0) return;
    enroll.mutate(
      {
        sequence_id: sequenceId,
        contacts: [...selected.values()].map(c => ({
          contact_id: c.id,
          contact_type: c.type,
        })),
      },
      { onSuccess: () => close(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4" />
            Inscrever contatos
          </DialogTitle>
          <DialogDescription>
            Os contatos entram no primeiro passo da sequência. Quem já está inscrito é
            ignorado.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={type} onValueChange={v => setType(v as EnrollableContactType)}>
          <TabsList className="w-full">
            <TabsTrigger value="client" className="flex-1">
              Clientes
            </TabsTrigger>
            <TabsTrigger value="lead" className="flex-1">
              Leads em aberto
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              type === 'client' ? 'Nome, empresa ou e-mail' : 'Cliente ou produto'
            }
            className="pl-8"
            aria-label="Buscar contatos"
          />
        </div>

        <ScrollArea className="h-72 rounded-md border">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : isError ? (
            <p className="p-6 text-center text-sm text-destructive">
              Não foi possível carregar os contatos: {(error as Error).message}
            </p>
          ) : (data?.length ?? 0) === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nenhum {type === 'client' ? 'cliente' : 'lead em aberto'} encontrado
            </p>
          ) : (
            <ul className="divide-y">
              {data?.map(c => {
                const checked = selected.has(keyOf(c));
                return (
                  <li key={keyOf(c)}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent/5">
                      <Checkbox checked={checked} onCheckedChange={() => toggle(c)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {c.name}
                        </span>
                        {c.detail && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {c.detail}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>

        <DialogFooter className="items-center gap-2 sm:justify-between">
          <span className="text-sm text-muted-foreground">
            {selected.size} selecionado(s)
          </span>
          <Button
            onClick={submit}
            disabled={selected.size === 0 || enroll.isPending}
            loading={enroll.isPending}
          >
            Inscrever
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
