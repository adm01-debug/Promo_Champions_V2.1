import { useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCompetitorsRegistry } from '@/hooks/conversational/useCompetitorsRegistry';
import {
  useCompetitorPrices,
  useRegistrarPrecoDeConcorrente,
} from '@/hooks/pricing/useCompetitorsPricing';
import { useProducts } from '@/hooks/useProducts';
import { fmtCurrency } from './pricing-ui';

/**
 * Cadastro de preço de concorrente — o produtor que faltava para o Radar de
 * Concorrência sair de "Sem ameaça".
 *
 * Fica aqui, dentro do próprio card do radar, porque é onde o dono vê a falta.
 * As duas pontas do cadastro já existiam: `competitors_registry` (CRUD em
 * src/components/conversational/CompetitorsAdminDialog.tsx) e `products`
 * (useProducts) — esta tela só liga as duas na tabela que já é lida por
 * supabase/functions/pricing-intelligence/index.ts:291.
 */
export function CompetitorPriceEntryDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-1" />
          Registrar preço
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Preço de concorrente
          </DialogTitle>
        </DialogHeader>
        {/* O conteúdo só monta com o diálogo aberto: as três consultas
            (concorrentes, produtos e histórico) não devem rodar a cada abertura
            da tela de pricing, só quando o dono vai de fato cadastrar. */}
        <FormularioDePreco onFechar={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function FormularioDePreco({ onFechar }: { onFechar: () => void }) {
  const [competitorId, setCompetitorId] = useState('');
  const [productId, setProductId] = useState('');
  const [preco, setPreco] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [isPromotion, setIsPromotion] = useState(false);

  const { data: competidores, isLoading: carregandoCompetidores } =
    useCompetitorsRegistry();
  const { data: produtos, isLoading: carregandoProdutos } = useProducts();
  const historico = useCompetitorPrices(10);
  const registrar = useRegistrarPrecoDeConcorrente();

  const competidoresAtivos = (competidores ?? []).filter(c => c.is_active);
  const podeSalvar = Boolean(competitorId && productId && preco.trim());

  const salvar = async () => {
    await registrar.mutateAsync({
      competitorId,
      productId,
      preco,
      sourceUrl,
      isPromotion,
    });
    setPreco('');
    setSourceUrl('');
    setIsPromotion(false);
  };

  return (
    <>
      {carregandoCompetidores || carregandoProdutos ? (
        <Skeleton className="h-40 w-full" />
      ) : competidoresAtivos.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          Nenhum concorrente ativo cadastrado. Cadastre em Inteligência Conversacional →
          Concorrentes e volte aqui para registrar o preço.
        </p>
      ) : (produtos ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          Nenhum produto cadastrado. O radar compara o preço do concorrente com o preço do
          seu produto, então é preciso ter produto no catálogo.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cpd-concorrente">Concorrente *</Label>
              <Select value={competitorId} onValueChange={setCompetitorId}>
                <SelectTrigger id="cpd-concorrente">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {competidoresAtivos.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="cpd-produto">Produto *</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger id="cpd-produto">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {(produtos ?? []).map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} — {fmtCurrency(Number(p.price))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cpd-preco">Preço do concorrente (R$) *</Label>
              <Input
                id="cpd-preco"
                inputMode="decimal"
                value={preco}
                onChange={e => setPreco(e.target.value)}
                placeholder="1.234,56"
              />
            </div>
            <div>
              <Label htmlFor="cpd-fonte">Fonte (link, opcional)</Label>
              <Input
                id="cpd-fonte"
                value={sourceUrl}
                onChange={e => setSourceUrl(e.target.value)}
                placeholder="https://site-do-concorrente/..."
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="cpd-promo">É preço promocional</Label>
            <Switch
              id="cpd-promo"
              checked={isPromotion}
              onCheckedChange={setIsPromotion}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-border/40">
            <p className="text-xs font-semibold text-muted-foreground uppercase">
              Últimos registros
            </p>
            {historico.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : historico.isError ? (
              <div role="alert" className="text-xs space-y-1">
                <p className="text-destructive">
                  Não foi possível carregar os preços já registrados.
                </p>
                <button
                  type="button"
                  className="underline"
                  onClick={() => historico.refetch()}
                >
                  Tentar novamente
                </button>
              </div>
            ) : (historico.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum preço de concorrente registrado ainda.
              </p>
            ) : (
              <ul className="space-y-1 max-h-40 overflow-y-auto">
                {(historico.data ?? []).map(p => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between text-xs border border-border/40 rounded px-2 py-1"
                  >
                    <span className="truncate">
                      {p.competitors_registry?.name ?? 'Concorrente removido'} ·{' '}
                      {p.products?.name ?? 'Produto removido'}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {fmtCurrency(Number(p.price))}
                      {p.is_promotion ? ' (promo)' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onFechar}>
              Fechar
            </Button>
            <Button onClick={salvar} disabled={!podeSalvar} loading={registrar.isPending}>
              Registrar preço
            </Button>
          </DialogFooter>
        </div>
      )}
    </>
  );
}
