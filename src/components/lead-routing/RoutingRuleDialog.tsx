import { useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useCreateRoutingRule,
  useUpdateRoutingRule,
  type EntradaDeRegra,
  type RoutingRule,
} from '@/hooks/useLeadRoutingEngine';

/**
 * Criar e editar regra de roteamento de lead.
 *
 * Até aqui a tela `/lead-routing` só listava e ligava/desligava regras — não
 * havia como criar a primeira, e `lead_routing_rules` está vazia em produção.
 * Sem regra, `auto_assign_lead` não tem o que aplicar e o roteamento
 * automático (trigger `trg_auto_assign_lead_on_sale`) não atribui ninguém.
 *
 * As três estratégias são as que a função realmente implementa; qualquer outro
 * valor fá-la-ia levantar "Estratégia de regra não suportada".
 *
 * `filter_state` (UF) não aparece aqui de propósito: nenhuma tabela do banco
 * guarda UF do cliente, então regra com UF preenchida não casa com nada
 * (migration 20261202060000). Oferecer o campo seria oferecer uma regra morta.
 */

const ESTRATEGIAS = [
  {
    valor: 'round_robin',
    titulo: 'Rodízio',
    ajuda: 'Dá o lead a quem está há mais tempo sem receber.',
  },
  {
    valor: 'least_loaded',
    titulo: 'Menos carregado',
    ajuda: 'Dá o lead a quem tem menos venda em aberto.',
  },
  {
    valor: 'top_performer',
    titulo: 'Melhor desempenho',
    ajuda: 'Dá o lead a quem mais fechou em valor.',
  },
] as const;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Quando informada, o diálogo edita esta regra em vez de criar uma nova. */
  regra?: RoutingRule | null;
}

export function RoutingRuleDialog({ open, onOpenChange, regra }: Props) {
  const criar = useCreateRoutingRule();
  const salvar = useUpdateRoutingRule();
  const editando = !!regra;

  const [nome, setNome] = useState('');
  const [estrategia, setEstrategia] = useState<string>('round_robin');
  const [prioridade, setPrioridade] = useState('100');
  const [descricao, setDescricao] = useState('');
  const [valorMinimo, setValorMinimo] = useState('');
  const [origem, setOrigem] = useState('');
  const [papel, setPapel] = useState('');
  const [cargos, setCargos] = useState('');

  useEffect(() => {
    if (!open) return;
    setNome(regra?.name ?? '');
    setEstrategia(regra?.strategy ?? 'round_robin');
    setPrioridade(String(regra?.priority ?? 100));
    setDescricao(regra?.description ?? '');
    setValorMinimo(regra?.filter_min_value != null ? String(regra.filter_min_value) : '');
    setOrigem(regra?.filter_source ?? '');
    setPapel(regra?.filter_role ?? '');
    setCargos((regra?.filter_job_titles ?? []).join(', '));
  }, [open, regra]);

  const numeroOuNulo = (v: string): number | null => {
    const limpo = v.trim().replace(',', '.');
    if (limpo === '') return null;
    const n = Number(limpo);
    return Number.isFinite(n) ? n : null;
  };

  const textoOuNulo = (v: string): string | null => (v.trim() === '' ? null : v.trim());

  const listaOuNulo = (v: string): string[] | null => {
    const itens = v
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);
    return itens.length > 0 ? itens : null;
  };

  const prioridadeValida =
    Number.isInteger(Number(prioridade)) && Number(prioridade) >= 0;
  const podeSalvar = nome.trim().length > 0 && prioridadeValida;
  const salvando = criar.isPending || salvar.isPending;

  const submeter = async () => {
    const entrada: EntradaDeRegra = {
      name: nome.trim(),
      strategy: estrategia,
      priority: Number(prioridade),
      description: textoOuNulo(descricao),
      filter_min_value: numeroOuNulo(valorMinimo),
      filter_source: textoOuNulo(origem),
      filter_role: textoOuNulo(papel),
      filter_job_titles: listaOuNulo(cargos),
    };
    if (regra) await salvar.mutateAsync({ id: regra.id, ...entrada });
    else await criar.mutateAsync(entrada);
    onOpenChange(false);
  };

  const ajudaDaEstrategia = ESTRATEGIAS.find(e => e.valor === estrategia)?.ajuda;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editando ? 'Editar regra' : 'Nova regra de roteamento'}
          </DialogTitle>
          <DialogDescription>
            A regra escolhe quem recebe o lead novo que entrar sem vendedor. Entre várias
            regras, vale a de menor prioridade.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="regra-nome">Nome</Label>
            <Input
              id="regra-nome"
              value={nome}
              onChange={e => setNome(e.target.value)}
              placeholder="Ex.: Leads do site para quem tem menos fila"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="regra-estrategia">Como escolher o vendedor</Label>
              <Select value={estrategia} onValueChange={setEstrategia}>
                <SelectTrigger id="regra-estrategia">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ESTRATEGIAS.map(e => (
                    <SelectItem key={e.valor} value={e.valor}>
                      {e.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {ajudaDaEstrategia && (
                <p className="text-xs text-muted-foreground">{ajudaDaEstrategia}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="regra-prioridade">Prioridade</Label>
              <Input
                id="regra-prioridade"
                type="number"
                min={0}
                value={prioridade}
                onChange={e => setPrioridade(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Menor número vence.</p>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="regra-descricao">Descrição (opcional)</Label>
            <Textarea
              id="regra-descricao"
              rows={2}
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
            />
          </div>

          <p className="text-xs font-medium text-muted-foreground">
            Filtros — deixe vazio para a regra valer para todo lead
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="regra-valor">Valor mínimo (R$)</Label>
              <Input
                id="regra-valor"
                inputMode="decimal"
                value={valorMinimo}
                onChange={e => setValorMinimo(e.target.value)}
                placeholder="Ex.: 5000"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="regra-origem">Origem do lead</Label>
              <Input
                id="regra-origem"
                value={origem}
                onChange={e => setOrigem(e.target.value)}
                placeholder="Ex.: site"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="regra-papel">Papel do contato</Label>
              <Input
                id="regra-papel"
                value={papel}
                onChange={e => setPapel(e.target.value)}
                placeholder="Ex.: decisor"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="regra-cargos">Cargos (separados por vírgula)</Label>
              <Input
                id="regra-cargos"
                value={cargos}
                onChange={e => setCargos(e.target.value)}
                placeholder="Ex.: comprador, gerente de compras"
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Papel e cargo são conferidos nos contatos cadastrados da venda. Filtro por
            estado (UF) não existe aqui porque o cadastro de cliente não guarda UF — regra
            com UF nunca roteia nada.
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button onClick={submeter} disabled={!podeSalvar || salvando}>
            {salvando ? 'Salvando…' : editando ? 'Salvar regra' : 'Criar regra'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
