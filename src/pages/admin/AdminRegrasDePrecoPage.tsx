/**
 * AdminRegrasDePrecoPage — /admin/regras-de-preco
 *
 * Cadastro das duas regras que o orçamento (CPQ, src/pages/Orcamentos.tsx) aplica no cálculo:
 *  - pricing_rules (rule_type 'quantity_tier'): escalonamento por quantidade — "a partir de N un., X% de desconto".
 *  - price_protection_rules: margem mínima por produto; com auto_apply o desconto que a romperia é cortado sozinho.
 *
 * Escrita só para admin/gestor (policies da migration 20261215143417); leitura é aberta a autenticados.
 */
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Pencil, Plus, ShieldCheck, Trash2, TrendingDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useExcluirRegraEscalonamento,
  useExcluirRegraProtecao,
  useProdutosParaRegras,
  useRegrasEscalonamento,
  useRegrasProtecao,
  useSalvarRegraEscalonamento,
  useSalvarRegraProtecao,
  type PriceProtectionRuleRow,
  type PricingRuleRow,
  type ProdutoOpcao,
} from '@/hooks/pricing/useRegrasDePreco';

const GLOBAL = '__global__';

function nomeDoProduto(row: { products: { name: string; sku: string | null } | null }) {
  if (!row.products) return 'Todos os produtos';
  return row.products.sku
    ? `${row.products.name} (${row.products.sku})`
    : row.products.name;
}

function SeletorDeProduto({
  value,
  onChange,
  produtos,
  id,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  produtos: ProdutoOpcao[];
  id: string;
}) {
  return (
    <Select
      value={value ?? GLOBAL}
      onValueChange={v => onChange(v === GLOBAL ? null : v)}
    >
      <SelectTrigger id={id}>
        <SelectValue placeholder="Produto" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={GLOBAL}>Todos os produtos (regra global)</SelectItem>
        {produtos.map(p => (
          <SelectItem key={p.id} value={p.id}>
            {p.sku ? `${p.name} (${p.sku})` : p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EstadoDaLista({
  isLoading,
  isError,
  vazio,
  textoVazio,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  vazio: boolean;
  textoVazio: string;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (isError) {
    return (
      <div role="alert" className="text-center py-8 space-y-2">
        <p className="text-sm text-destructive">Não foi possível carregar as regras.</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (vazio) {
    return <p className="text-sm text-muted-foreground text-center py-8">{textoVazio}</p>;
  }
  return <>{children}</>;
}

/* ---------------------------- Escalonamento ---------------------------- */

interface FormEscalonamento {
  id?: string;
  name: string;
  product_id: string | null;
  min_quantity: string;
  discount_percentage: string;
  active: boolean;
}

const ESCALONAMENTO_VAZIO: FormEscalonamento = {
  name: '',
  product_id: null,
  min_quantity: '',
  discount_percentage: '',
  active: true,
};

function PainelEscalonamento({ produtos }: { produtos: ProdutoOpcao[] }) {
  const lista = useRegrasEscalonamento();
  const salvar = useSalvarRegraEscalonamento();
  const excluir = useExcluirRegraEscalonamento();
  const [form, setForm] = useState<FormEscalonamento | null>(null);

  const quantidade = Number(form?.min_quantity);
  const desconto = Number(form?.discount_percentage);
  const valido =
    !!form &&
    form.name.trim().length > 0 &&
    Number.isInteger(quantidade) &&
    quantidade >= 1 &&
    Number.isFinite(desconto) &&
    desconto > 0 &&
    desconto <= 100;

  const editar = (r: PricingRuleRow) =>
    setForm({
      id: r.id,
      name: r.name,
      product_id: r.product_id,
      min_quantity: String(r.min_quantity ?? ''),
      discount_percentage: String(r.discount_percentage ?? ''),
      active: r.active !== false,
    });

  const confirmar = () => {
    if (!form || !valido) return;
    salvar.mutate(
      {
        id: form.id,
        name: form.name.trim(),
        product_id: form.product_id,
        min_quantity: quantidade,
        discount_percentage: desconto,
        active: form.active,
      },
      { onSuccess: () => setForm(null) }
    );
  };

  const regras = (lista.data ?? []).filter(r => r.rule_type === 'quantity_tier');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-primary" />
          Escalonamento por quantidade
        </CardTitle>
        <Button size="sm" onClick={() => setForm(ESCALONAMENTO_VAZIO)}>
          <Plus className="h-4 w-4 mr-1" /> Nova regra
        </Button>
      </CardHeader>
      <CardContent>
        <EstadoDaLista
          isLoading={lista.isLoading}
          isError={lista.isError}
          vazio={regras.length === 0}
          textoVazio="Nenhuma regra de escalonamento cadastrada. O orçamento não aplica desconto por quantidade."
          onRetry={() => lista.refetch()}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">A partir de</TableHead>
                <TableHead className="text-right">Desconto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regras.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{nomeDoProduto(r)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.min_quantity} un.
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(r.discount_percentage).toLocaleString('pt-BR')}%
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.active !== false ? 'default' : 'secondary'}>
                      {r.active !== false ? 'Ativa' : 'Inativa'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${r.name}`}
                      onClick={() => editar(r)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Excluir ${r.name}`}
                      disabled={excluir.isPending}
                      onClick={() => excluir.mutate(r.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </EstadoDaLista>
      </CardContent>

      <Dialog open={!!form} onOpenChange={open => !open && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form?.id ? 'Editar regra de escalonamento' : 'Nova regra de escalonamento'}
            </DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="esc-nome">Nome</Label>
                <Input
                  id="esc-nome"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex.: Volume 500+"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="esc-produto">Produto</Label>
                <SeletorDeProduto
                  id="esc-produto"
                  value={form.product_id}
                  onChange={v => setForm({ ...form, product_id: v })}
                  produtos={produtos}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="esc-qtd">Quantidade mínima</Label>
                  <Input
                    id="esc-qtd"
                    type="number"
                    min={1}
                    step={1}
                    value={form.min_quantity}
                    onChange={e => setForm({ ...form, min_quantity: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="esc-desc">Desconto (%)</Label>
                  <Input
                    id="esc-desc"
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={form.discount_percentage}
                    onChange={e =>
                      setForm({ ...form, discount_percentage: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="esc-ativa"
                  checked={form.active}
                  onCheckedChange={v => setForm({ ...form, active: v })}
                />
                <Label htmlFor="esc-ativa">Regra ativa</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmar} disabled={!valido || salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar regra'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/* ---------------------------- Margem mínima ---------------------------- */

interface FormProtecao {
  id?: string;
  product_id: string | null;
  min_margin_pct: string;
  auto_apply: boolean;
  is_active: boolean;
}

const PROTECAO_VAZIA: FormProtecao = {
  product_id: null,
  min_margin_pct: '',
  auto_apply: false,
  is_active: true,
};

function PainelProtecao({ produtos }: { produtos: ProdutoOpcao[] }) {
  const lista = useRegrasProtecao();
  const salvar = useSalvarRegraProtecao();
  const excluir = useExcluirRegraProtecao();
  const [form, setForm] = useState<FormProtecao | null>(null);

  const margem = Number(form?.min_margin_pct);
  const valido =
    !!form &&
    form.min_margin_pct !== '' &&
    Number.isFinite(margem) &&
    margem >= 0 &&
    margem < 100;

  const editar = (r: PriceProtectionRuleRow) =>
    setForm({
      id: r.id,
      product_id: r.product_id,
      min_margin_pct: String(r.min_margin_pct ?? ''),
      auto_apply: r.auto_apply === true,
      is_active: r.is_active !== false,
    });

  const confirmar = () => {
    if (!form || !valido) return;
    salvar.mutate(
      {
        id: form.id,
        product_id: form.product_id,
        min_margin_pct: margem,
        auto_apply: form.auto_apply,
        is_active: form.is_active,
      },
      { onSuccess: () => setForm(null) }
    );
  };

  const regras = lista.data ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Margem mínima por produto
        </CardTitle>
        <Button size="sm" onClick={() => setForm(PROTECAO_VAZIA)}>
          <Plus className="h-4 w-4 mr-1" /> Nova proteção
        </Button>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">
          A margem é calculada sobre o custo do produto (custo padrão do catálogo). Com
          &quot;aplicar automaticamente&quot;, o orçamento corta o desconto que romperia o
          mínimo; sem isso, só avisa o vendedor.
        </p>
        <EstadoDaLista
          isLoading={lista.isLoading}
          isError={lista.isError}
          vazio={regras.length === 0}
          textoVazio="Nenhuma proteção de margem cadastrada. O orçamento não confere margem."
          onRetry={() => lista.refetch()}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Margem mínima</TableHead>
                <TableHead>Corte automático</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regras.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{nomeDoProduto(r)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(r.min_margin_pct).toLocaleString('pt-BR')}%
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.auto_apply ? 'default' : 'outline'}>
                      {r.auto_apply ? 'Sim' : 'Só avisa'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.is_active !== false ? 'default' : 'secondary'}>
                      {r.is_active !== false ? 'Ativa' : 'Inativa'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar proteção de ${nomeDoProduto(r)}`}
                      onClick={() => editar(r)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Excluir proteção de ${nomeDoProduto(r)}`}
                      disabled={excluir.isPending}
                      onClick={() => excluir.mutate(r.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </EstadoDaLista>
      </CardContent>

      <Dialog open={!!form} onOpenChange={open => !open && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form?.id ? 'Editar proteção de margem' : 'Nova proteção de margem'}
            </DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="prot-produto">Produto</Label>
                <SeletorDeProduto
                  id="prot-produto"
                  value={form.product_id}
                  onChange={v => setForm({ ...form, product_id: v })}
                  produtos={produtos}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prot-margem">Margem mínima (%)</Label>
                <Input
                  id="prot-margem"
                  type="number"
                  min={0}
                  max={99.99}
                  step={0.5}
                  value={form.min_margin_pct}
                  onChange={e => setForm({ ...form, min_margin_pct: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="prot-auto"
                  checked={form.auto_apply}
                  onCheckedChange={v => setForm({ ...form, auto_apply: v })}
                />
                <Label htmlFor="prot-auto">
                  Aplicar automaticamente (cortar o desconto)
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="prot-ativa"
                  checked={form.is_active}
                  onCheckedChange={v => setForm({ ...form, is_active: v })}
                />
                <Label htmlFor="prot-ativa">Regra ativa</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmar} disabled={!valido || salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar proteção'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function AdminRegrasDePrecoPage() {
  const produtos = useProdutosParaRegras();

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <Helmet>
        <title>Regras de preço | Promo Champions</title>
      </Helmet>
      <div>
        <h1 className="text-2xl font-bold">Regras de preço</h1>
        <p className="text-sm text-muted-foreground">
          Desconto por quantidade e margem mínima aplicados no cálculo do orçamento.
        </p>
      </div>
      {produtos.isError && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar o catálogo de produtos; só regras globais podem ser
          criadas agora.
        </p>
      )}
      <Tabs defaultValue="escalonamento">
        <TabsList>
          <TabsTrigger value="escalonamento">Escalonamento por quantidade</TabsTrigger>
          <TabsTrigger value="margem">Margem mínima</TabsTrigger>
        </TabsList>
        <TabsContent value="escalonamento" className="mt-4">
          <PainelEscalonamento produtos={produtos.data ?? []} />
        </TabsContent>
        <TabsContent value="margem" className="mt-4">
          <PainelProtecao produtos={produtos.data ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
