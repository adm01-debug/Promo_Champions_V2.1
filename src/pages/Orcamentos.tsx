import { Helmet } from 'react-helmet-async';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useQuotes,
  useQuoteSummary,
  useCreateQuote,
  useUpdateQuoteStatus,
  useDeleteQuote,
  QUOTE_STATUSES,
  useDealsForQuotes,
  type Quote,
} from '@/hooks/useQuotes';
import { useAuth } from '@/contexts/AuthContext';
import { useParametroOrcamento } from '@/hooks/comercial/useParametroOrcamento';
import { avisoDePedidoMinimo, validadeMaxima } from '@/lib/quotes/regrasDoOrcamento';
import {
  FileText,
  Plus,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  Trash2,
  Calculator,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { QuoteDetailDialog } from '@/components/quotes/QuoteDetailDialog';
import { useFormDraft } from '@/hooks/useFormDraft';
import { migrateLegacyDraft } from '@/lib/draftMigration';
import { QuoteCard } from '@/components/quotes/QuoteCard';
import { mudancaEmAberto, useMudancasPedidas } from '@/hooks/quotes/useMudancasPedidas';
import { VirtualizedList } from '@/components/ui/virtualized-list';
import { motion } from 'framer-motion';
import { PageTransition } from '@/components/transitions/PageTransition';
import { cn } from '@/lib/utils';
import { avaliarDescontoDoOrcamento } from '@/lib/pricing/regrasDePreco';
import {
  classifyMarkup,
  computeMarginAmount,
  computeMarkupPct,
  formatMarkupPct,
} from '@/lib/markupHelpers';
import {
  buscarProdutoPorNomeOuSku,
  useRegrasDoOrcamento,
} from '@/hooks/pricing/useRegrasDoOrcamento';
import { PageHeader } from '@/components/shared/PageHeader';

const INITIAL_FORM = {
  client_name: '',
  title: '',
  description: '',
  total_value: '0',
  external_reference: '',
  valid_until: '',
  data_evento: '',
  notes: '',
  sale_id: '',
  subtotal: '0',
  discount_amount: '0',
  currency: 'BRL',
  subscription_type: 'one-time',
};

/** Form ainda intocado (igual ao estado inicial em todos os campos). */
const formIsBaseline = (f: Record<string, unknown>): boolean =>
  Object.entries(INITIAL_FORM).every(([k, v]) => f?.[k] === v);

export default function Orcamentos() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const { salesperson, user } = useAuth();

  const { data: mudancasPedidas } = useMudancasPedidas();
  const { data: quotes, isLoading, isError, refetch } = useQuotes(statusFilter);
  const { data: summary } = useQuoteSummary();
  const createQuote = useCreateQuote();
  const updateStatus = useUpdateQuoteStatus();
  const deleteQuote = useDeleteQuote();
  const { data: deals } = useDealsForQuotes();
  const { data: parametro } = useParametroOrcamento();

  // Link externo (ex.: notificação "pode fechar" da edge receive-pode-fechar)
  // chega em /orcamentos?orcamento=<id> e precisa abrir o detalhe direto
  // naquele orçamento — a página não tem rota de detalhe por id.
  // Aplica uma vez por id: fechar o diálogo não o reabre.
  const [searchParams] = useSearchParams();
  const orcamentoDaUrl = searchParams.get('orcamento');
  const orcamentoDaUrlAplicado = useRef<string | null>(null);
  useEffect(() => {
    if (!orcamentoDaUrl || orcamentoDaUrlAplicado.current === orcamentoDaUrl) return;
    const alvo = quotes?.find(q => q.id === orcamentoDaUrl);
    if (!alvo) return;
    orcamentoDaUrlAplicado.current = orcamentoDaUrl;
    setSelectedQuote(alvo);
  }, [orcamentoDaUrl, quotes]);

  const [form, setForm] = useState(INITIAL_FORM);

  interface LocalQuoteItem {
    product_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    product_id?: string;
    /** Custo unitário do catálogo (products.default_cost), usado pela regra de margem. */
    unit_cost?: number | null;
    subtotal?: number;
    personalizations?: Array<{
      technique_name: string;
      colors_count: number;
      positions_count: number;
      total_cost: number;
    }>;
  }

  const [items, setItems] = useState<LocalQuoteItem[]>([]);
  const { data: regrasDePreco } = useRegrasDoOrcamento();
  // Regras de preço (/admin/regras-de-preco): escalonamento por quantidade + margem mínima.
  const avaliacao = useMemo(
    () =>
      avaliarDescontoDoOrcamento({
        linhas: items.map(i => ({
          produtoId: i.product_id ?? null,
          quantidade: i.quantity,
          precoUnitario: i.unit_price,
          custoUnitario: i.unit_cost ?? null,
        })),
        regrasEscalonamento: regrasDePreco?.escalonamento ?? [],
        regrasProtecao: regrasDePreco?.protecao ?? [],
        descontoManual: Number(form.discount_amount) || 0,
      }),
    [items, regrasDePreco, form.discount_amount]
  );
  // Prévia do markup (margem sobre custo) antes de gravar.
  //
  // `sales.markup_pct` é coluna gerada: só existe depois do INSERT, então sem
  // esta prévia o vendedor descobre que a proposta caiu na faixa crítica
  // (< 20%) com o orçamento já gravado. A regra de preço acima avalia margem
  // sobre PREÇO por linha; aqui é markup sobre CUSTO do orçamento inteiro —
  // o mesmo número que a venda vai exibir depois (classifyMarkup).
  //
  // Só com custo de TODAS as linhas: faltando uma, o custo total sairia menor
  // que o real e o markup inflado. Nesse caso a faixa fica "Sem custo", que é
  // o que os dados permitem afirmar.
  const previaDeMarkup = useMemo(() => {
    const todasComCusto =
      items.length > 0 &&
      items.every(i => i.unit_cost != null && Number.isFinite(Number(i.unit_cost)));
    const custoTotal = todasComCusto
      ? items.reduce((acc, i) => acc + Number(i.unit_cost) * i.quantity, 0)
      : null;
    const markupPct =
      custoTotal === null ? null : computeMarkupPct(avaliacao.total, custoTotal);
    return {
      custoTotal,
      markupPct,
      margem:
        custoTotal === null ? null : computeMarginAmount(avaliacao.total, custoTotal),
      faixa: classifyMarkup(markupPct),
    };
  }, [items, avaliacao.total]);

  const avisoMinimo = avisoDePedidoMinimo(avaliacao.total, form.currency, parametro);

  const [newItem, setNewItem] = useState<{
    product_name: string;
    quantity: number;
    unit_price: number;
  }>({ product_name: '', quantity: 1, unit_price: 0 });

  // Rascunho automático: sair da página/fechar a aba não perde o orçamento
  // em edição. Limpo após criação bem-sucedida.
  // Chave pela conta de autenticação (user.id resolve antes da página
  // renderizar na ProtectedRoute): troca de conta no mesmo navegador não
  // restaura o rascunho de outra conta, e usuário sem registro na tabela
  // salespeople também tem rascunho próprio — nunca cai em chave genérica.
  const { clearDraft } = useFormDraft(
    user ? `orcamentos:create:draft:${user.id}` : null,
    { form, items },
    draft => {
      if (draft?.form) setForm(draft.form);
      if (draft?.items) setItems(draft.items);
    }
  );

  // Migração pontual: rascunhos anteriores à chave por user.id viviam em
  // `...:${salesperson.id}` (mesma conta → migra e aplica se o form ainda
  // estiver vazio) ou `...:anon` (compartilhada entre contas → só descarta;
  // importar reabriria o vazamento entre contas).
  const migratedDraftRef = useRef(false);
  useEffect(() => {
    if (migratedDraftRef.current || !user) return;
    try {
      localStorage.removeItem('orcamentos:create:draft:anon');
      // Perfil ainda carregando: tenta de novo quando salesperson resolver.
      if (!salesperson) return;
      migratedDraftRef.current = true;
      const key = `orcamentos:create:draft:${user.id}`;
      const result = migrateLegacyDraft(
        `orcamentos:create:draft:${salesperson.id}`,
        key,
        draft =>
          draft?.form !== undefined &&
          formIsBaseline(draft.form) &&
          (draft?.items?.length ?? 0) === 0
      );
      if (result !== 'migrated') return;
      // A restauração da chave nova já rodou sem achar nada — aplica o
      // rascunho migrado direto, só se ninguém começou a digitar ainda.
      const raw = localStorage.getItem(key);
      if (raw && items.length === 0 && formIsBaseline(form)) {
        const draft = JSON.parse(raw) as {
          form?: typeof form;
          items?: typeof items;
        };
        if (draft.form) setForm(draft.form);
        if (draft.items) setItems(draft.items);
      }
    } catch {
      // best-effort
    }
  }, [user, salesperson, form, items]);

  const addItem = async () => {
    if (!newItem.product_name || newItem.unit_price <= 0) return;
    const total = newItem.quantity * newItem.unit_price;
    // Liga a linha ao catálogo (SKU ou nome exato) para as regras por produto valerem;
    // sem acerto único, a linha segue sem produto e só as regras globais se aplicam.
    const produto = await buscarProdutoPorNomeOuSku(newItem.product_name).catch(
      () => null
    );
    const updatedItems = [
      ...items,
      {
        ...newItem,
        total_price: total,
        ...(produto ? { product_id: produto.id, unit_cost: produto.custoUnitario } : {}),
      },
    ];
    setItems(updatedItems);

    const newSubtotal = updatedItems.reduce((acc, curr) => acc + curr.total_price, 0);
    setForm(f => ({
      ...f,
      subtotal: String(newSubtotal),
      total_value: String(newSubtotal - Number(f.discount_amount)),
    }));
    setNewItem({ product_name: '', quantity: 1, unit_price: 0 });
  };

  const removeItem = (index: number) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
    const newSubtotal = updatedItems.reduce((acc, curr) => acc + curr.total_price, 0);
    setForm(f => ({
      ...f,
      subtotal: String(newSubtotal),
      total_value: String(newSubtotal - Number(f.discount_amount)),
    }));
  };

  const handleCreate = () => {
    if (!form.client_name || !form.title || avaliacao.total <= 0) return;
    createQuote.mutate(
      {
        client_name: form.client_name,
        title: form.title,
        description: form.description || undefined,
        total_value: avaliacao.total,
        external_reference: form.external_reference || undefined,
        valid_until: form.valid_until || undefined,
        data_evento: form.data_evento || undefined,
        notes: form.notes || undefined,
        sale_id: form.sale_id || undefined,
        created_by: salesperson?.id,
        subtotal: Number(form.subtotal),
        // Desconto efetivo: escalonamento + manual, já limitado pela margem mínima (auto_apply).
        discount_amount: avaliacao.descontoTotal,
        discount_percent:
          avaliacao.subtotal > 0
            ? (avaliacao.descontoTotal / avaliacao.subtotal) * 100
            : 0,
        // eslint-disable-next-line no-restricted-syntax
        items: items as unknown as import('@/hooks/useQuotes').QuoteItem[],
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          clearDraft();
          setForm(INITIAL_FORM);
          setItems([]);
        },
      }
    );
  };

  const summaryCards = [
    {
      label: 'Total',
      value: summary?.total || 0,
      icon: FileText,
      iconBg: 'bg-muted',
      iconFg: 'text-foreground',
    },
    {
      label: 'Enviados',
      value: summary?.sent || 0,
      icon: Send,
      iconBg: 'bg-primary/10',
      iconFg: 'text-primary',
    },
    {
      label: 'Aprovados',
      value: summary?.approved || 0,
      icon: CheckCircle2,
      iconBg: 'bg-status-success/10',
      iconFg: 'text-status-success',
    },
    {
      label: 'Expirando',
      value: summary?.expiringSoon || 0,
      icon: AlertTriangle,
      iconBg: 'bg-status-warning/10',
      iconFg: 'text-status-warning',
    },
  ];

  return (
    <>
      <Helmet>
        <title>CPQ Engine & Orçamentos | Promo Champions</title>
        <meta
          name="description"
          content="Configure-Price-Quote (CPQ) avançado com gestão de assinaturas."
        />
      </Helmet>
      <PageTransition>
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <PageHeader
              className="sm:flex-wrap"
              icon={
                <div className="p-3 rounded-xl gradient-primary">
                  <ShoppingBag className="h-6 w-6 text-primary-foreground" />
                </div>
              }
              title="Quote-to-Cash (CPQ)"
              titleClassName="gradient-text"
              subtitle="Motor de orçamentos avançado, bundles e assinaturas"
              actions={
                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      Novo CPQ
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Configurar Proposta (CPQ)</DialogTitle>
                    </DialogHeader>

                    <Tabs defaultValue="general" className="mt-4">
                      <TabsList className="grid grid-cols-2">
                        <TabsTrigger value="general">Geral & Cliente</TabsTrigger>
                        <TabsTrigger value="items">Configuração de Itens</TabsTrigger>
                      </TabsList>

                      <TabsContent value="general" className="space-y-4 pt-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Moeda da Transação</Label>
                            <Select
                              value={form.currency}
                              onValueChange={v => setForm(f => ({ ...f, currency: v }))}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="BRL">BRL (R$)</SelectItem>
                                <SelectItem value="USD">USD ($)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Tipo de Contrato</Label>
                            <Select
                              value={form.subscription_type}
                              onValueChange={v =>
                                setForm(f => ({ ...f, subscription_type: v }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="one-time">
                                  Venda Única (One-time)
                                </SelectItem>
                                <SelectItem value="saas">
                                  SaaS / Recorrente (MRR)
                                </SelectItem>
                                <SelectItem value="service">Serviço Pontual</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Cliente / Empresa *</Label>
                          <Input
                            value={form.client_name}
                            onChange={e =>
                              setForm(f => ({ ...f, client_name: e.target.value }))
                            }
                            placeholder="Nome do cliente"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Título da Proposta *</Label>
                          <Input
                            value={form.title}
                            onChange={e =>
                              setForm(f => ({ ...f, title: e.target.value }))
                            }
                            placeholder="Ex: Upgrade de Infraestrutura 2024"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Vincular a Negociação do Pipeline</Label>
                          <Select
                            value={form.sale_id}
                            onValueChange={val => {
                              const deal = deals?.find(d => d.id === val);
                              setForm(f => ({
                                ...f,
                                sale_id: val,
                                client_name: f.client_name || deal?.client_name || '',
                              }));
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione um deal..." />
                            </SelectTrigger>
                            <SelectContent>
                              {deals?.map(deal => (
                                <SelectItem key={deal.id} value={deal.id}>
                                  {deal.client_name} - {deal.product_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Validade da Proposta</Label>
                            <Input
                              type="date"
                              value={form.valid_until}
                              min={validadeMaxima(0)}
                              max={
                                parametro
                                  ? validadeMaxima(parametro.validade_dias)
                                  : undefined
                              }
                              onChange={e =>
                                setForm(f => ({ ...f, valid_until: e.target.value }))
                              }
                            />
                            {parametro && (
                              <p className="text-xs text-muted-foreground">
                                Em branco, vale {parametro.validade_dias} dias corridos a
                                partir do envio. Você pode reduzir, não aumentar.
                              </p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label>Data do evento do cliente</Label>
                            <Input
                              type="date"
                              value={form.data_evento}
                              onChange={e =>
                                setForm(f => ({ ...f, data_evento: e.target.value }))
                              }
                            />
                            <p className="text-xs text-muted-foreground">
                              Quando o cliente precisa receber. Define a folga de prazo.
                            </p>
                          </div>
                          <div className="space-y-2">
                            <Label>ID Externo (ERP/Ref)</Label>
                            <Input
                              value={form.external_reference}
                              onChange={e =>
                                setForm(f => ({
                                  ...f,
                                  external_reference: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="items" className="space-y-4 pt-4">
                        <div className="border rounded-xl p-4 space-y-3 bg-muted/20">
                          <Label className="text-xs font-black uppercase text-primary tracking-widest">
                            Adicionar Linha de Produto
                          </Label>
                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                            <div className="col-span-2 sm:col-span-6">
                              <Input
                                placeholder="Produto ou SKU"
                                value={newItem.product_name}
                                onChange={e =>
                                  setNewItem({ ...newItem, product_name: e.target.value })
                                }
                              />
                            </div>
                            <div className="col-span-1 sm:col-span-2">
                              <Input
                                type="number"
                                placeholder="Qtd"
                                value={newItem.quantity}
                                onChange={e =>
                                  setNewItem({
                                    ...newItem,
                                    quantity: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                            <div className="col-span-1 sm:col-span-3">
                              <Input
                                type="number"
                                placeholder="Preço"
                                value={newItem.unit_price}
                                onChange={e =>
                                  setNewItem({
                                    ...newItem,
                                    unit_price: Number(e.target.value),
                                  })
                                }
                              />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <Button
                                aria-label="Adicionar item ao orçamento"
                                size="icon"
                                onClick={addItem}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                          {items.length === 0 && (
                            <p className="text-center text-muted-foreground text-sm py-8 border border-dashed rounded-lg">
                              Nenhum item configurado. Adicione produtos acima.
                            </p>
                          )}
                          {items.map((item, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between p-3 rounded-xl border bg-card hover:border-primary/30 transition-all text-sm group"
                            >
                              <div className="flex-1">
                                <p className="font-black text-primary uppercase text-[10px] tracking-tighter">
                                  LINHA #{i + 1}
                                </p>
                                <p className="font-bold">{item.product_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {item.quantity} un. x {form.currency}{' '}
                                  {item.unit_price.toLocaleString('pt-BR')}
                                </p>
                                {avaliacao.linhas[i]?.regraEscalonamento && (
                                  <p className="text-[10px] font-bold text-status-success">
                                    Regra {avaliacao.linhas[i].regraEscalonamento?.nome}:
                                    -{avaliacao.linhas[i].descontoEscalonadoPct}% a partir
                                    de{' '}
                                    {
                                      avaliacao.linhas[i].regraEscalonamento
                                        ?.quantidadeMinima
                                    }{' '}
                                    un.
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-display font-black text-lg">
                                  {form.currency}{' '}
                                  {item.total_price.toLocaleString('pt-BR')}
                                </span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => removeItem(i)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-3 pt-4 border-t border-dashed">
                          <div className="flex justify-between text-sm uppercase font-bold text-muted-foreground">
                            <span>Subtotal Configurador</span>
                            <span>
                              {form.currency}{' '}
                              {Number(form.subtotal).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          {avaliacao.descontoEscalonadoTotal > 0 && (
                            <div className="flex justify-between text-sm font-bold text-status-success">
                              <span>Desconto por quantidade (regra)</span>
                              <span>
                                - {form.currency}{' '}
                                {avaliacao.descontoEscalonadoTotal.toLocaleString(
                                  'pt-BR'
                                )}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                              <Calculator className="h-4 w-4 text-primary" />
                              <Label className="text-xs font-bold">
                                Desconto Estratégico
                              </Label>
                            </div>
                            <div className="relative">
                              <DollarSign className="absolute left-2 top-1.5 h-3 w-3 text-muted-foreground" />
                              <Input
                                type="number"
                                className="w-32 h-8 text-right pl-6"
                                value={form.discount_amount}
                                onChange={e => {
                                  const disc = e.target.value;
                                  setForm(f => ({
                                    ...f,
                                    discount_amount: disc,
                                    total_value: String(
                                      Number(f.subtotal) - Number(disc)
                                    ),
                                  }));
                                }}
                              />
                            </div>
                          </div>
                          {avaliacao.descontoCortado && (
                            <p role="status" className="text-xs text-status-warning">
                              Desconto reduzido para {form.currency}{' '}
                              {avaliacao.descontoManualAplicado.toLocaleString('pt-BR')}{' '}
                              pela proteção de margem mínima.
                            </p>
                          )}
                          {avaliacao.alertas.map(a => (
                            <p
                              key={`${a.indiceLinha}-${a.tipo}`}
                              role="alert"
                              className="text-xs text-destructive"
                            >
                              Linha #{a.indiceLinha + 1}:{' '}
                              {a.tipo === 'sem_custo'
                                ? `produto sem custo cadastrado; a margem mínima de ${a.margemMinimaPct}% não pôde ser conferida.`
                                : a.corrigidoAutomaticamente
                                  ? `desconto limitado para manter a margem mínima de ${a.margemMinimaPct}%.`
                                  : `margem de ${a.margemPct?.toLocaleString('pt-BR')}% abaixo do mínimo de ${a.margemMinimaPct}%.`}
                            </p>
                          ))}
                          <div
                            role="status"
                            data-testid="previa-de-markup"
                            className="flex items-center justify-between gap-3 pt-2"
                          >
                            <div className="space-y-0.5">
                              <p className="text-[10px] font-black uppercase text-muted-foreground">
                                Markup sobre custo (prévia)
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {previaDeMarkup.custoTotal === null
                                  ? 'Cadastre o custo dos produtos para conferir a faixa antes de gravar.'
                                  : `Custo ${form.currency} ${previaDeMarkup.custoTotal.toLocaleString(
                                      'pt-BR',
                                      {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      }
                                    )} · margem ${form.currency} ${(
                                      previaDeMarkup.margem ?? 0
                                    ).toLocaleString('pt-BR', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}`}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className={cn(
                                'h-6 font-black',
                                previaDeMarkup.faixa.className
                              )}
                            >
                              {previaDeMarkup.markupPct === null
                                ? previaDeMarkup.faixa.label
                                : `${previaDeMarkup.faixa.label} · ${formatMarkupPct(
                                    previaDeMarkup.markupPct
                                  )}`}
                            </Badge>
                          </div>
                          {avisoMinimo && (
                            <p role="status" className="text-xs text-status-warning">
                              {avisoMinimo}
                            </p>
                          )}
                          <div className="flex justify-between items-end pt-2">
                            <div className="space-y-0.5">
                              <p className="text-[10px] font-black uppercase text-muted-foreground">
                                Valor Final da Proposta
                              </p>
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-status-success" />
                                <p className="text-3xl font-black text-primary tracking-tighter">
                                  {form.currency}{' '}
                                  {avaliacao.total.toLocaleString('pt-BR')}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className="h-6 bg-status-success/10 text-status-success border-status-success/20 font-black"
                            >
                              CPQ READY
                            </Badge>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>

                    <Button
                      onClick={handleCreate}
                      className="w-full mt-4 h-12 text-lg font-black uppercase tracking-widest shadow-lg shadow-primary/20"
                      disabled={
                        createQuote.isPending ||
                        !form.client_name ||
                        !form.title ||
                        avaliacao.total <= 0
                      }
                    >
                      {createQuote.isPending
                        ? 'Configurando...'
                        : 'Gerar Orçamento Inteligente'}
                    </Button>
                  </DialogContent>
                </Dialog>
              }
            />
          </motion.div>

          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {summaryCards.map(card => (
              <Card
                key={card.label}
                className={cn(
                  'p-4 flex items-center gap-3 transition-all duration-300 hover:shadow-md border-border/40 glass',
                  card.label === 'Expirando' && card.value > 0
                    ? 'border-status-warning/50 bg-status-warning/5 animate-pulse-subtle'
                    : ''
                )}
              >
                <div className={cn('p-2 rounded-lg', card.iconBg)}>
                  <card.icon className={cn('h-5 w-5', card.iconFg)} />
                </div>
                <div>
                  <p className="text-metric font-bold">{card.value}</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                    {card.label}
                  </p>
                </div>
              </Card>
            ))}
          </motion.div>

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Button
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('all')}
              >
                Todos
              </Button>
              {QUOTE_STATUSES.map(s => (
                <Button
                  key={s.value}
                  variant={statusFilter === s.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(s.value)}
                  className="gap-2"
                >
                  <div className={cn('w-2 h-2 rounded-full', s.color.split(' ')[0])} />
                  {s.label}
                </Button>
              ))}
            </div>

            <div className="text-xs font-medium text-muted-foreground flex items-center gap-4 bg-muted/30 px-3 py-1.5 rounded-full">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-status-success" /> Aprovado
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-status-warning" /> Expira em ≤3d
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-destructive" /> Expirado
              </span>
            </div>
          </div>

          <motion.div
            className="space-y-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="p-4 animate-pulse">
                    <div className="h-6 bg-muted rounded w-1/3 mb-2" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                  </Card>
                ))}
              </div>
            ) : isError ? (
              <Card className="p-12 text-center border-dashed border-destructive/40">
                <FileText className="h-12 w-12 mx-auto text-destructive/40 mb-4" />
                <p className="text-destructive font-bold uppercase text-xs tracking-widest mb-2">
                  Não foi possível carregar as propostas
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  A lista não pôde ser lida agora. Isso não significa que você está sem
                  proposta aberta.
                </p>
                <Button variant="outline" onClick={() => refetch()}>
                  Tentar novamente
                </Button>
              </Card>
            ) : !quotes?.length ? (
              <Card className="p-12 text-center border-dashed">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest">
                  Nenhuma Proposta Ativa
                </p>
              </Card>
            ) : (
              <VirtualizedList
                items={quotes}
                height={560}
                itemHeight={132}
                renderItem={quote => (
                  <div className="pb-3">
                    <QuoteCard
                      quote={quote as Quote}
                      onView={setSelectedQuote}
                      onUpdateStatus={updateStatus.mutate}
                      onDelete={deleteQuote.mutate}
                      mudanca={mudancaEmAberto(mudancasPedidas, quote.id)}
                    />
                  </div>
                )}
              />
            )}
          </motion.div>
          <QuoteDetailDialog
            quote={selectedQuote}
            open={!!selectedQuote}
            onOpenChange={open => !open && setSelectedQuote(null)}
          />
        </div>
      </PageTransition>
    </>
  );
}
