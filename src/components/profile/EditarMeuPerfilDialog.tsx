import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  nomeValido,
  urlDeAvatarValida,
  useUpdateOwnProfile,
} from '@/hooks/profile/useUpdateOwnProfile';

interface Props {
  nomeAtual: string;
  avatarAtual: string | null;
}

export function EditarMeuPerfilDialog({ nomeAtual, avatarAtual }: Props) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState(nomeAtual);
  const [avatarUrl, setAvatarUrl] = useState(avatarAtual ?? '');
  const salvar = useUpdateOwnProfile();

  useEffect(() => {
    if (aberto) {
      setNome(nomeAtual);
      setAvatarUrl(avatarAtual ?? '');
    }
  }, [aberto, nomeAtual, avatarAtual]);

  const nomeOk = nomeValido(nome);
  const avatarOk = urlDeAvatarValida(avatarUrl);
  const mudou = nome.trim() !== nomeAtual || avatarUrl.trim() !== (avatarAtual ?? '');
  const podeSalvar = nomeOk && avatarOk && mudou && !salvar.isPending;

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Pencil className="h-4 w-4" /> Editar meu perfil
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar meu perfil</DialogTitle>
          <DialogDescription>
            Nome e foto que o resto do time vê nos rankings e nas negociações.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14">
              <AvatarImage src={avatarOk && avatarUrl ? avatarUrl : undefined} />
              <AvatarFallback>{nome.charAt(0).toUpperCase() || '?'}</AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">Prévia da foto</span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="perfil-nome">Nome</Label>
            <Input
              id="perfil-nome"
              value={nome}
              onChange={e => setNome(e.target.value)}
              placeholder="Como você aparece para o time"
            />
            {!nomeOk && (
              <p className="text-xs text-destructive">
                O nome precisa ter de 2 a 120 caracteres.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="perfil-avatar">Link da foto</Label>
            <Input
              id="perfil-avatar"
              value={avatarUrl}
              onChange={e => setAvatarUrl(e.target.value)}
              placeholder="https://..."
            />
            {!avatarOk && (
              <p className="text-xs text-destructive">
                Use um endereço que comece com http:// ou https://.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Deixe em branco para manter a foto atual.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setAberto(false)}>
            Cancelar
          </Button>
          <Button
            disabled={!podeSalvar}
            onClick={() =>
              salvar.mutate({ nome, avatarUrl }, { onSuccess: () => setAberto(false) })
            }
          >
            {salvar.isPending ? 'Salvando…' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
