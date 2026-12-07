import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Users2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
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
import { useRaceTeams } from '@/hooks/race/useRaceTeams';
import {
  useAddRaceTeamMember,
  useCreateRaceTeam,
  useDeleteRaceTeam,
  useRaceCarOptions,
  useRaceSeasonOptions,
  useRemoveRaceTeamMember,
  useUpdateRaceTeam,
  type RaceCarOption,
} from '@/hooks/race/useManageRaceTeams';
import {
  carrosDisponiveis,
  escuderiaVazia,
  mensagemDeErroDaEscuderia,
  validarEscuderia,
  EMOJI_MAX,
  NOME_MAX,
  type ErrosEscuderia,
  type EscuderiaValores,
} from './escuderias';

type Equipe = NonNullable<ReturnType<typeof useRaceTeams>['data']>[number];

const rotuloCarro = (c: RaceCarOption) =>
  `#${c.car_number}${c.nickname ? ` ${c.nickname}` : ''}${
    c.seller_name ? ` — ${c.seller_name}` : ''
  }`;

interface ConsultaLista {
  isLoading: boolean;
  isError: boolean;
  data?: unknown[];
}

/** Carregando / erro / vazio da lista de escuderias. */
function EstadosDaLista({
  temporadas,
  equipesQuery,
  seasonId,
  total,
}: {
  temporadas: ConsultaLista;
  equipesQuery: ConsultaLista;
  seasonId: string | undefined;
  total: number;
}) {
  return (
    <>
      {(temporadas.isLoading || equipesQuery.isLoading) && (
        <div className="space-y-2">
          {[1, 2].map(i => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}

      {(temporadas.isError || equipesQuery.isError) && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as escuderias.
        </p>
      )}

      {!temporadas.isLoading && !temporadas.isError && temporadas.data?.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          Nenhuma temporada cadastrada. Crie uma temporada na aba Temporadas primeiro.
        </p>
      )}

      {seasonId && !equipesQuery.isLoading && !equipesQuery.isError && total === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          Nenhuma escuderia nesta temporada.
        </p>
      )}
    </>
  );
}

interface EscuderiaFormDialogProps {
  aberto: boolean;
  onAbertoChange: (aberto: boolean) => void;
  editando: boolean;
  valores: EscuderiaValores;
  erros: ErrosEscuderia;
  salvando: boolean;
  onCampo: (k: keyof EscuderiaValores, v: string) => void;
  onSalvar: () => void;
}

function EscuderiaFormDialog({
  aberto,
  onAbertoChange,
  editando,
  valores,
  erros,
  salvando,
  onCampo,
  onSalvar,
}: EscuderiaFormDialogProps) {
  return (
    <Dialog open={aberto} onOpenChange={onAbertoChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editando ? 'Editar escuderia' : 'Nova escuderia'}</DialogTitle>
          <DialogDescription>
            A escuderia soma as vendas dos carros que fizerem parte dela na temporada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="esc-nome">Nome</Label>
            <Input
              id="esc-nome"
              value={valores.name}
              maxLength={NOME_MAX}
              onChange={e => onCampo('name', e.target.value)}
            />
            {erros.name && <p className="text-xs text-destructive">{erros.name}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="esc-emoji">Emoji</Label>
              <Input
                id="esc-emoji"
                value={valores.emoji}
                maxLength={EMOJI_MAX}
                onChange={e => onCampo('emoji', e.target.value)}
              />
              {erros.emoji && <p className="text-xs text-destructive">{erros.emoji}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="esc-cor1">Cor principal</Label>
              <Input
                id="esc-cor1"
                type="color"
                value={valores.color_primary}
                onChange={e => onCampo('color_primary', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="esc-cor2">Cor secundária</Label>
              <Input
                id="esc-cor2"
                type="color"
                value={valores.color_secondary}
                onChange={e => onCampo('color_secondary', e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onAbertoChange(false)}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button onClick={onSalvar} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EscuderiaCarrosDialogProps {
  equipe: Equipe | null;
  todosCarros: RaceCarOption[];
  disponiveis: RaceCarOption[];
  carroEscolhido: string | undefined;
  onEscolher: (carId: string) => void;
  onFechar: () => void;
  onAdicionar: () => void;
  onRemover: (carId: string) => void;
  removendo: boolean;
  adicionando: boolean;
  erroGaragem: boolean;
}

function EscuderiaCarrosDialog({
  equipe,
  todosCarros,
  disponiveis,
  carroEscolhido,
  onEscolher,
  onFechar,
  onAdicionar,
  onRemover,
  removendo,
  adicionando,
  erroGaragem,
}: EscuderiaCarrosDialogProps) {
  return (
    <Dialog open={!!equipe} onOpenChange={o => !o && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Carros da escuderia {equipe?.name}</DialogTitle>
          <DialogDescription>
            Um carro só pode estar em uma escuderia por temporada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {equipe?.member_car_ids.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum carro nesta escuderia.</p>
          )}
          {equipe?.member_car_ids.map(carId => {
            const c = todosCarros.find(x => x.id === carId);
            return (
              <div
                key={carId}
                className="flex items-center gap-2 p-2 rounded-lg bg-muted/30"
              >
                <span className="flex-1 text-sm truncate">
                  {c ? rotuloCarro(c) : 'Carro removido da garagem'}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remover ${c ? rotuloCarro(c) : 'carro'}`}
                  disabled={removendo}
                  onClick={() => onRemover(carId)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Select value={carroEscolhido ?? ''} onValueChange={onEscolher}>
            <SelectTrigger className="flex-1" aria-label="Carro">
              <SelectValue
                placeholder={
                  disponiveis.length ? 'Escolha um carro' : 'Nenhum carro disponível'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {disponiveis.map(c => (
                <SelectItem key={c.id} value={c.id}>
                  {rotuloCarro(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={onAdicionar} disabled={!carroEscolhido || adicionando}>
            Adicionar
          </Button>
        </div>
        {erroGaragem && (
          <Badge variant="destructive">Não foi possível carregar a garagem</Badge>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Cadastro de escuderias e dos carros de cada uma, por temporada (RLS: só admin escreve). */
export function EscuderiasAdmin() {
  const temporadas = useRaceSeasonOptions();
  const carros = useRaceCarOptions();
  const [seasonId, setSeasonId] = useState<string | undefined>();
  const equipesQuery = useRaceTeams(seasonId);

  const criar = useCreateRaceTeam();
  const atualizar = useUpdateRaceTeam();
  const apagar = useDeleteRaceTeam();
  const adicionar = useAddRaceTeamMember();
  const remover = useRemoveRaceTeamMember();

  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<Equipe | null>(null);
  const [valores, setValores] = useState<EscuderiaValores>(escuderiaVazia());
  const [erros, setErros] = useState<ErrosEscuderia>({});
  const [aApagar, setAApagar] = useState<Equipe | null>(null);
  const [membrosDeId, setMembrosDeId] = useState<string | null>(null);
  const [carroEscolhido, setCarroEscolhido] = useState<string | undefined>();

  // Seleciona a temporada ativa (ou a mais recente) quando a lista chega.
  useEffect(() => {
    if (seasonId || !temporadas.data?.length) return;
    const ativa = temporadas.data.find(t => t.status === 'active') ?? temporadas.data[0];
    setSeasonId(ativa?.id);
  }, [seasonId, temporadas.data]);

  const equipes = equipesQuery.data ?? [];
  const todosCarros = carros.data ?? [];
  const disponiveis = carrosDisponiveis(todosCarros, equipes);
  const equipeDosMembros = equipes.find(e => e.id === membrosDeId) ?? null;
  const salvando = criar.isPending || atualizar.isPending;

  const abrirNova = () => {
    setEditando(null);
    setValores(escuderiaVazia());
    setErros({});
    setFormAberto(true);
  };

  const abrirEdicao = (e: Equipe) => {
    setEditando(e);
    setValores({
      name: e.name,
      emoji: e.emoji ?? '',
      color_primary: e.color_primary,
      color_secondary: e.color_secondary,
    });
    setErros({});
    setFormAberto(true);
  };

  const salvar = () => {
    if (!seasonId) return;
    const r = validarEscuderia(valores, equipes, editando?.id ?? null);
    if (!r.ok) {
      setErros(r.erros);
      return;
    }
    setErros({});
    const opcoes = {
      onSuccess: () => {
        toast.success(editando ? 'Escuderia atualizada' : 'Escuderia criada');
        setFormAberto(false);
      },
      onError: (err: unknown) =>
        toast.error('Não foi possível salvar a escuderia', {
          description: mensagemDeErroDaEscuderia(err),
        }),
    };
    if (editando) atualizar.mutate({ id: editando.id, valores: r.payload }, opcoes);
    else criar.mutate({ seasonId, valores: r.payload }, opcoes);
  };

  const confirmarExclusao = () => {
    if (!aApagar) return;
    apagar.mutate(aApagar.id, {
      onSuccess: () => toast.success('Escuderia apagada'),
      onError: err =>
        toast.error('Não foi possível apagar a escuderia', {
          description: mensagemDeErroDaEscuderia(err),
        }),
      onSettled: () => setAApagar(null),
    });
  };

  const adicionarCarro = () => {
    if (!equipeDosMembros || !carroEscolhido) return;
    adicionar.mutate(
      { teamId: equipeDosMembros.id, carId: carroEscolhido },
      {
        onSuccess: () => {
          toast.success('Carro adicionado à escuderia');
          setCarroEscolhido(undefined);
        },
        onError: err =>
          toast.error('Não foi possível adicionar o carro', {
            description: mensagemDeErroDaEscuderia(err),
          }),
      }
    );
  };

  const removerCarro = (carId: string) => {
    if (!equipeDosMembros) return;
    remover.mutate(
      { teamId: equipeDosMembros.id, carId },
      {
        onSuccess: () => toast.success('Carro removido da escuderia'),
        onError: err =>
          toast.error('Não foi possível remover o carro', {
            description: mensagemDeErroDaEscuderia(err),
          }),
      }
    );
  };

  const campo = (k: keyof EscuderiaValores, v: string) =>
    setValores(prev => ({ ...prev, [k]: v }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title flex flex-wrap items-center gap-2">
          <Users2 className="w-5 h-5" /> Escuderias
          <div className="ml-auto flex items-center gap-2">
            <Select value={seasonId ?? ''} onValueChange={setSeasonId}>
              <SelectTrigger className="w-56" aria-label="Temporada">
                <SelectValue placeholder="Temporada" />
              </SelectTrigger>
              <SelectContent>
                {(temporadas.data ?? []).map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" className="gap-1" onClick={abrirNova} disabled={!seasonId}>
              <Plus className="w-4 h-4" /> Nova escuderia
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-2">
        <EstadosDaLista
          temporadas={temporadas}
          equipesQuery={equipesQuery}
          seasonId={seasonId}
          total={equipes.length}
        />

        {equipes.map(e => (
          <div
            key={e.id}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/20 border border-border/20"
          >
            <span
              className="h-8 w-8 rounded-lg flex items-center justify-center text-lg"
              style={{
                background: e.color_primary,
                outline: `2px solid ${e.color_secondary}`,
              }}
              aria-hidden
            >
              {e.emoji}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{e.name}</p>
              <p className="text-xs text-muted-foreground">
                {e.member_count} {e.member_count === 1 ? 'carro' : 'carros'} ·{' '}
                {e.total_points} pts
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setMembrosDeId(e.id)}>
              Carros
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Editar escuderia ${e.name}`}
              onClick={() => abrirEdicao(e)}
            >
              <Pencil className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Apagar escuderia ${e.name}`}
              onClick={() => setAApagar(e)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </CardContent>

      <EscuderiaFormDialog
        aberto={formAberto}
        onAbertoChange={setFormAberto}
        editando={!!editando}
        valores={valores}
        erros={erros}
        salvando={salvando}
        onCampo={campo}
        onSalvar={salvar}
      />

      <EscuderiaCarrosDialog
        equipe={equipeDosMembros}
        todosCarros={todosCarros}
        disponiveis={disponiveis}
        carroEscolhido={carroEscolhido}
        onEscolher={setCarroEscolhido}
        onFechar={() => {
          setMembrosDeId(null);
          setCarroEscolhido(undefined);
        }}
        onAdicionar={adicionarCarro}
        onRemover={removerCarro}
        removendo={remover.isPending}
        adicionando={adicionar.isPending}
        erroGaragem={carros.isError}
      />

      <AlertDialog open={!!aApagar} onOpenChange={o => !o && setAApagar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a escuderia {aApagar?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Os {aApagar?.member_count ?? 0} carros ligados a ela deixam de ter escuderia
              nesta temporada (os carros em si não são apagados). Esta ação não pode ser
              desfeita.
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
}
