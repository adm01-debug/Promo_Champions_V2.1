import { FC, useState } from 'react';
import { Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  useCreatePrize,
  useDeletePrize,
  usePrizeWheelCatalog,
  useUpdatePrize,
  type PrizeCatalogItem,
} from '@/hooks/gamification/useManagePrizeWheel';
import {
  LIMITES,
  NOME_MAX,
  TIPOS_PREMIO,
  chanceReal,
  deixariaRodaSemPremio,
  formularioDoPremio,
  mensagemDeErroDoPremio,
  premioVazio,
  somaDosPesosAtivos,
  validarPremio,
  valorPadraoDoTipo,
  type ErrosPremio,
  type PremioFormValores,
  type TipoPremio,
} from './premioForm';

const rotuloDoTipo = (t: string) => TIPOS_PREMIO.find(x => x.valor === t)?.rotulo ?? t;

/** Configuração dos prêmios da Roda da Sorte (só admin: a RLS e a tela que chama garantem). */
export const GerenciarPremios: FC = () => {
  const catalogo = usePrizeWheelCatalog();
  const criar = useCreatePrize();
  const atualizar = useUpdatePrize();
  const apagar = useDeletePrize();

  const premios = catalogo.data ?? [];
  const [aberto, setAberto] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<PrizeCatalogItem | null>(null);
  const [valores, setValores] = useState<PremioFormValores>(premioVazio());
  const [erros, setErros] = useState<ErrosPremio>({});
  const [aApagar, setAApagar] = useState<PrizeCatalogItem | null>(null);

  const soma = somaDosPesosAtivos(premios);
  const salvando = criar.isPending || atualizar.isPending;

  const abrirNovo = () => {
    setEditando(null);
    setValores(premioVazio());
    setErros({});
    setFormAberto(true);
  };

  const abrirEdicao = (p: PrizeCatalogItem) => {
    setEditando(p);
    setValores(formularioDoPremio(p));
    setErros({});
    setFormAberto(true);
  };

  const salvar = () => {
    const r = validarPremio(valores, premios, editando?.id ?? null);
    if (!r.ok) {
      setErros(r.erros);
      return;
    }
    if (deixariaRodaSemPremio(premios, editando?.id ?? null, r.payload)) {
      setErros({
        probability: 'A roda precisa de ao menos um prêmio ativo com peso maior que 0',
      });
      return;
    }
    setErros({});
    const opcoes = {
      onSuccess: () => {
        toast.success(editando ? 'Prêmio atualizado' : 'Prêmio cadastrado');
        setFormAberto(false);
      },
      onError: (err: unknown) =>
        toast.error('Não foi possível salvar o prêmio', {
          description: mensagemDeErroDoPremio(err),
        }),
    };
    if (editando) atualizar.mutate({ id: editando.id, payload: r.payload }, opcoes);
    else {
      const proximaOrdem = premios.reduce((m, p) => Math.max(m, p.sort_order), -1) + 1;
      criar.mutate({ payload: r.payload, sortOrder: proximaOrdem }, opcoes);
    }
  };

  const confirmarExclusao = () => {
    if (!aApagar) return;
    apagar.mutate(aApagar.id, {
      onSuccess: () => toast.success('Prêmio apagado'),
      onError: err =>
        toast.error('Não foi possível apagar o prêmio', {
          description: mensagemDeErroDoPremio(err),
        }),
      onSettled: () => setAApagar(null),
    });
  };

  const trocarTipo = (tipo: TipoPremio) =>
    setValores(prev => ({
      ...prev,
      prize_type: tipo,
      prize_value: valorPadraoDoTipo(tipo),
    }));

  const campo = (k: 'label' | 'prize_value' | 'color' | 'probability', v: string) =>
    setValores(prev => ({ ...prev, [k]: v }));

  const lim = LIMITES[valores.prize_type];

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-1"
        onClick={() => setAberto(true)}
      >
        <Settings2 className="h-4 w-4" />
        Configurar prêmios
      </Button>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Prêmios da Roda da Sorte</DialogTitle>
            <DialogDescription>
              A chance de cada prêmio é o peso dele dividido pela soma dos pesos dos
              prêmios ativos. Mudanças valem para os próximos giros.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2">
            <Badge variant={soma === 100 ? 'outline' : 'secondary'}>
              Soma dos pesos ativos: {soma}
            </Badge>
            {soma !== 100 && soma > 0 && (
              <span className="text-xs text-muted-foreground">
                Não precisa somar 100: a chance real é calculada proporcionalmente.
              </span>
            )}
            <Button size="sm" className="ml-auto gap-1" onClick={abrirNovo}>
              <Plus className="h-4 w-4" />
              Novo prêmio
            </Button>
          </div>

          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {catalogo.isLoading && (
              <div className="h-12 rounded-xl bg-muted/30 animate-pulse" />
            )}

            {catalogo.isError && (
              <p className="text-sm text-destructive">
                Não foi possível carregar os prêmios.
              </p>
            )}

            {!catalogo.isLoading && !catalogo.isError && premios.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhum prêmio cadastrado. Sem prêmio ativo a roda não gira.
              </p>
            )}

            {premios.map(p => {
              const chance = chanceReal(p, premios);
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/20 border border-border/20"
                >
                  <span
                    className="h-6 w-6 rounded-full shrink-0 border border-border/40"
                    style={{ background: p.color }}
                    aria-hidden
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {rotuloDoTipo(p.prize_type)}
                      {p.prize_type !== 'badge' ? ` · valor ${p.prize_value}` : ''} · peso{' '}
                      {p.probability}
                    </p>
                  </div>
                  <Badge
                    variant={p.is_active ? 'outline' : 'secondary'}
                    className="text-xs"
                  >
                    {p.is_active ? (chance === null ? 'Ativo' : `${chance}%`) : 'Inativo'}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar prêmio ${p.label}`}
                    onClick={() => abrirEdicao(p)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Apagar prêmio ${p.label}`}
                    disabled={deixariaRodaSemPremio(premios, p.id, null)}
                    title={
                      deixariaRodaSemPremio(premios, p.id, null)
                        ? 'A roda precisa de ao menos um prêmio ativo'
                        : undefined
                    }
                    onClick={() => setAApagar(p)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={formAberto} onOpenChange={setFormAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar prêmio' : 'Novo prêmio'}</DialogTitle>
            <DialogDescription>
              Limites: XP de {LIMITES.xp.min} a {LIMITES.xp.max}; multiplicador de{' '}
              {LIMITES.power_up.min}x a {LIMITES.power_up.max}x por 1 hora.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="premio-nome">Nome na roda</Label>
              <Input
                id="premio-nome"
                value={valores.label}
                maxLength={NOME_MAX}
                onChange={e => campo('label', e.target.value)}
              />
              {erros.label && <p className="text-xs text-destructive">{erros.label}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="premio-tipo">Tipo</Label>
                <Select
                  value={valores.prize_type}
                  onValueChange={v => trocarTipo(v as TipoPremio)}
                >
                  <SelectTrigger id="premio-tipo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_PREMIO.map(t => (
                      <SelectItem key={t.valor} value={t.valor}>
                        {t.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="premio-valor">
                  {valores.prize_type === 'xp'
                    ? 'Quantidade de XP'
                    : valores.prize_type === 'power_up'
                      ? 'Multiplicador (x)'
                      : 'Valor'}
                </Label>
                <Input
                  id="premio-valor"
                  inputMode="numeric"
                  value={valores.prize_value}
                  disabled={lim.min === lim.max}
                  onChange={e => campo('prize_value', e.target.value)}
                />
                {erros.prize_value && (
                  <p className="text-xs text-destructive">{erros.prize_value}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="premio-peso">Peso (0 a 100)</Label>
                <Input
                  id="premio-peso"
                  inputMode="numeric"
                  value={valores.probability}
                  onChange={e => campo('probability', e.target.value)}
                />
                {erros.probability && (
                  <p className="text-xs text-destructive">{erros.probability}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="premio-cor">Cor na roda</Label>
                <Input
                  id="premio-cor"
                  type="color"
                  value={valores.color}
                  onChange={e => campo('color', e.target.value)}
                />
                {erros.color && <p className="text-xs text-destructive">{erros.color}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="premio-ativo"
                checked={valores.is_active}
                onCheckedChange={v => setValores(prev => ({ ...prev, is_active: v }))}
              />
              <Label htmlFor="premio-ativo">
                Ativo (aparece na roda e pode ser sorteado)
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFormAberto(false)}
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
            <AlertDialogTitle>Apagar o prêmio {aApagar?.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ele sai da roda. O histórico de quem já ganhou continua igual. Para só tirar
              da roda por um tempo, desative em vez de apagar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarExclusao}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
