import { FC, useState } from 'react';
import { Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useLeagueCatalog,
  type LeagueCatalogItem,
} from '@/hooks/gamification/useLeagues';
import {
  useCreateLeague,
  useDeleteLeague,
  useUpdateLeague,
} from '@/hooks/gamification/useManageLeagues';
import {
  formularioDaLiga,
  formularioVazio,
  mensagemDeErroDaLiga,
  tiersLivres,
  validarLiga,
  ICONE_MAX,
  NOME_MAX,
  type ErrosLiga,
  type LigaFormValores,
} from './ligaForm';

/** Cadastro de ligas (admin/gestor). Quem decide o acesso é a RLS; a tela só é montada para esse perfil. */
export const GerenciarLigas: FC = () => {
  const catalogo = useLeagueCatalog();
  const criar = useCreateLeague();
  const atualizar = useUpdateLeague();
  const apagar = useDeleteLeague();

  const ligas = catalogo.data ?? [];
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<LeagueCatalogItem | null>(null);
  const [valores, setValores] = useState<LigaFormValores>(formularioVazio());
  const [erros, setErros] = useState<ErrosLiga>({});
  const [aApagar, setAApagar] = useState<LeagueCatalogItem | null>(null);

  const editandoId = editando?.id ?? null;
  const livres = tiersLivres(ligas, editandoId);
  const salvando = criar.isPending || atualizar.isPending;

  const abrirNova = () => {
    setEditando(null);
    setValores({ ...formularioVazio(), tier: livres[0] ?? null });
    setErros({});
    setAberto(true);
  };

  const abrirEdicao = (liga: LeagueCatalogItem) => {
    setEditando(liga);
    setValores(formularioDaLiga(liga));
    setErros({});
    setAberto(true);
  };

  const salvar = () => {
    const r = validarLiga(valores, ligas, editandoId);
    if (!r.ok) {
      setErros(r.erros);
      return;
    }
    setErros({});
    const opcoes = {
      onSuccess: () => {
        toast.success(editando ? 'Liga atualizada' : 'Liga cadastrada');
        setAberto(false);
      },
      onError: (err: unknown) =>
        toast.error('Não foi possível salvar a liga', {
          description: mensagemDeErroDaLiga(err),
        }),
    };
    if (editando) atualizar.mutate({ id: editando.id, payload: r.payload }, opcoes);
    else criar.mutate(r.payload, opcoes);
  };

  const confirmarExclusao = () => {
    if (!aApagar) return;
    apagar.mutate(aApagar.id, {
      onSuccess: () => toast.success('Liga apagada'),
      onError: err =>
        toast.error('Não foi possível apagar a liga', {
          description: mensagemDeErroDaLiga(err),
        }),
      onSettled: () => setAApagar(null),
    });
  };

  const campo = (k: keyof LigaFormValores, v: string) =>
    setValores(prev => ({ ...prev, [k]: v }));

  return (
    <Card className="border-none shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title flex items-center gap-2">
          <Settings2 className="h-4 w-4" />
          Gerenciar ligas
          <Button
            size="sm"
            className="ml-auto gap-1"
            onClick={abrirNova}
            disabled={livres.length === 0 || catalogo.isLoading}
          >
            <Plus className="h-4 w-4" />
            Nova liga
          </Button>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-2">
        {catalogo.isLoading && (
          <div className="h-12 rounded-xl bg-muted/30 animate-pulse" />
        )}

        {catalogo.isError && (
          <p className="text-sm text-destructive">Não foi possível carregar as ligas.</p>
        )}

        {!catalogo.isLoading && !catalogo.isError && ligas.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhuma liga cadastrada. Cadastre as ligas para os vendedores poderem entrar.
          </p>
        )}

        {ligas.map(liga => (
          <div
            key={liga.id}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/20 border border-border/20"
          >
            <span className="text-lg">{liga.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{liga.name}</p>
              <p className="text-xs text-muted-foreground">
                Nível {liga.tier} · sobem {liga.promotion_slots} · descem{' '}
                {liga.demotion_slots}
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {liga.member_count} {liga.member_count === 1 ? 'vendedor' : 'vendedores'}
            </Badge>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Editar liga ${liga.name}`}
              onClick={() => abrirEdicao(liga)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Apagar liga ${liga.name}`}
              disabled={liga.member_count > 0}
              title={
                liga.member_count > 0
                  ? 'Só é possível apagar uma liga sem vendedores inscritos'
                  : undefined
              }
              onClick={() => setAApagar(liga)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </CardContent>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar liga' : 'Nova liga'}</DialogTitle>
            <DialogDescription>
              O nível define a ordem de promoção: a rotina de segunda-feira sobe o
              vendedor para o nível seguinte.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="liga-nome">Nome</Label>
              <Input
                id="liga-nome"
                value={valores.name}
                maxLength={NOME_MAX}
                onChange={e => campo('name', e.target.value)}
              />
              {erros.name && <p className="text-xs text-destructive">{erros.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="liga-icone">Ícone</Label>
                <Input
                  id="liga-icone"
                  value={valores.icon}
                  maxLength={ICONE_MAX}
                  onChange={e => campo('icon', e.target.value)}
                />
                {erros.icon && <p className="text-xs text-destructive">{erros.icon}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="liga-nivel">Nível</Label>
                <Select
                  value={valores.tier === null ? undefined : String(valores.tier)}
                  onValueChange={v => setValores(prev => ({ ...prev, tier: Number(v) }))}
                >
                  <SelectTrigger id="liga-nivel">
                    <SelectValue placeholder="Escolha" />
                  </SelectTrigger>
                  <SelectContent>
                    {livres.map(t => (
                      <SelectItem key={t} value={String(t)}>
                        Nível {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {erros.tier && <p className="text-xs text-destructive">{erros.tier}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="liga-sobem">Vagas de promoção</Label>
                <Input
                  id="liga-sobem"
                  inputMode="numeric"
                  value={valores.promotion_slots}
                  onChange={e => campo('promotion_slots', e.target.value)}
                />
                {erros.promotion_slots && (
                  <p className="text-xs text-destructive">{erros.promotion_slots}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="liga-descem">Vagas de rebaixamento</Label>
                <Input
                  id="liga-descem"
                  inputMode="numeric"
                  value={valores.demotion_slots}
                  onChange={e => campo('demotion_slots', e.target.value)}
                />
                {erros.demotion_slots && (
                  <p className="text-xs text-destructive">{erros.demotion_slots}</p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAberto(false)}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!aApagar} onOpenChange={o => !o && setAApagar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a liga {aApagar?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              A liga não tem vendedores inscritos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarExclusao}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
