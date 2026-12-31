import { useState, type JSX } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Building2,
  Users,
  Plus,
  RefreshCw,
  Crown,
  Target,
  Heart,
  AlertTriangle,
  FileText,
  TrendingUp,
  Shield,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  useAccounts,
  useAccountContacts,
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount,
  useCreateContact,
  useUpdateContact,
  useDeleteContact,
  useRecalculateAccountScore,
  useAccountPlan,
  useUpdateAccountPlan,
  type Account,
  type AccountContact,
  type AccountTier,
  type BuyingRole,
  type AccountPlan,
} from '@/hooks/abm/useAccounts';
import { useUserRoles } from '@/hooks/useUserRoles';
import { PageHeader } from '@/components/shared/PageHeader';

const tierLabel: Record<AccountTier, string> = {
  strategic: 'Estratégica',
  enterprise: 'Enterprise',
  mid_market: 'Mid-Market',
  smb: 'SMB',
};

const roleLabel: Record<BuyingRole, string> = {
  decision_maker: 'Decisor',
  champion: 'Champion',
  influencer: 'Influenciador',
  blocker: 'Bloqueador',
  user: 'Usuário',
  technical: 'Técnico',
};

const roleIcon: Record<BuyingRole, JSX.Element> = {
  decision_maker: <Crown className="h-4 w-4 text-amber-500" />,
  champion: <Heart className="h-4 w-4 text-rose-500" />,
  influencer: <Target className="h-4 w-4 text-blue-500" />,
  blocker: <AlertTriangle className="h-4 w-4 text-destructive" />,
  user: <Users className="h-4 w-4 text-muted-foreground" />,
  technical: <Users className="h-4 w-4 text-muted-foreground" />,
};

const healthVariant = (status: string) => {
  if (status === 'healthy') return 'default';
  if (status === 'at_risk') return 'secondary';
  if (status === 'critical') return 'destructive';
  return 'outline';
};

export default function AccountBasedSelling() {
  const { data: accounts, isLoading, isError, refetch } = useAccounts();
  const [selected, setSelected] = useState<Account | null>(null);
  const { data: contacts } = useAccountContacts(selected?.id ?? null);
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();
  // Excluir apaga em cascata dados de CS de outras equipes: só admin/gestor.
  const { isAdminOrManager } = useUserRoles();
  const createContact = useCreateContact();
  const updateContact = useUpdateContact();
  const deleteContact = useDeleteContact();
  const recalc = useRecalculateAccountScore();

  const [newAccountOpen, setNewAccountOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [newContactOpen, setNewContactOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [contactToDelete, setContactToDelete] = useState<AccountContact | null>(null);

  const [accForm, setAccForm] = useState({
    name: '',
    tier: 'smb' as AccountTier,
    industry: '',
    annual_revenue: '',
    employee_count: '',
  });
  const [ctForm, setCtForm] = useState({
    name: '',
    email: '',
    job_title: '',
    buying_role: 'user' as BuyingRole,
    influence_level: 3,
  });

  const resetAccForm = () =>
    setAccForm({
      name: '',
      tier: 'smb',
      industry: '',
      annual_revenue: '',
      employee_count: '',
    });

  const handleAccountDialogChange = (open: boolean) => {
    setNewAccountOpen(open);
    if (!open) {
      setEditingAccountId(null);
      resetAccForm();
    }
  };

  const openEditAccount = (account: Account) => {
    setEditingAccountId(account.id);
    setAccForm({
      name: account.name,
      tier: account.tier,
      industry: account.industry ?? '',
      annual_revenue:
        account.annual_revenue != null ? String(account.annual_revenue) : '',
      employee_count:
        account.employee_count != null ? String(account.employee_count) : '',
    });
    setNewAccountOpen(true);
  };

  const handleSaveAccount = () => {
    const payload = {
      name: accForm.name,
      tier: accForm.tier,
      industry: accForm.industry || null,
      annual_revenue: accForm.annual_revenue ? Number(accForm.annual_revenue) : null,
      employee_count: accForm.employee_count ? Number(accForm.employee_count) : null,
    };
    if (editingAccountId) {
      updateAccount.mutate(
        { id: editingAccountId, ...payload },
        {
          onSuccess: updated => {
            setSelected(prev => (prev?.id === updated.id ? updated : prev));
            handleAccountDialogChange(false);
          },
        }
      );
      return;
    }
    createAccount.mutate(payload, {
      onSuccess: () => handleAccountDialogChange(false),
    });
  };

  const handleDeleteAccount = () => {
    if (!selected) return;
    deleteAccount.mutate(selected.id, {
      onSuccess: () => {
        setDeleteAccountOpen(false);
        setSelected(null);
      },
    });
  };

  const resetContactForm = () => {
    setEditingContactId(null);
    setCtForm({
      name: '',
      email: '',
      job_title: '',
      buying_role: 'user',
      influence_level: 3,
    });
  };

  const handleContactDialogChange = (open: boolean) => {
    setNewContactOpen(open);
    if (!open) resetContactForm();
  };

  const handleEditContact = (contact: AccountContact) => {
    setEditingContactId(contact.id);
    setCtForm({
      name: contact.name,
      email: contact.email ?? '',
      job_title: contact.job_title ?? '',
      buying_role: contact.buying_role,
      influence_level: contact.influence_level,
    });
    setNewContactOpen(true);
  };

  const handleSaveContact = () => {
    if (!selected) return;
    const fields = {
      name: ctForm.name,
      email: ctForm.email || null,
      job_title: ctForm.job_title || null,
      buying_role: ctForm.buying_role,
      influence_level: ctForm.influence_level,
    };
    const options = {
      onSuccess: () => {
        setNewContactOpen(false);
        resetContactForm();
      },
    };
    if (editingContactId) {
      updateContact.mutate(
        { id: editingContactId, account_id: selected.id, ...fields },
        options
      );
    } else {
      createContact.mutate({ account_id: selected.id, ...fields }, options);
    }
  };

  const handleConfirmDeleteContact = () => {
    if (!contactToDelete) return;
    deleteContact.mutate(
      {
        id: contactToDelete.id,
        account_id: contactToDelete.account_id,
      },
      { onSuccess: () => setContactToDelete(null) }
    );
  };

  return (
    <>
      <Helmet>
        <title>Account-Based Selling | Promo Champions</title>
        <meta
          name="description"
          content="Gestão estratégica de contas com hierarquia, buying committee e account scoring."
        />
      </Helmet>

      <div className="container mx-auto p-6 space-y-6">
        <PageHeader
          title={
            <>
              <Building2 className="h-7 w-7 text-primary" />
              Account-Based Selling
            </>
          }
          titleClassName="flex items-center gap-2"
          subtitle="Estratégia de venda em contas-chave com multi-threading e buying committee."
          actions={
            <Dialog open={newAccountOpen} onOpenChange={handleAccountDialogChange}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingAccountId ? 'Editar Conta' : 'Nova Conta Estratégica'}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>Nome *</Label>
                    <Input
                      value={accForm.name}
                      onChange={e => setAccForm({ ...accForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Tier</Label>
                    <Select
                      value={accForm.tier}
                      onValueChange={v =>
                        setAccForm({ ...accForm, tier: v as AccountTier })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(tierLabel) as AccountTier[]).map(t => (
                          <SelectItem key={t} value={t}>
                            {tierLabel[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Indústria</Label>
                    <Input
                      value={accForm.industry}
                      onChange={e => setAccForm({ ...accForm, industry: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Receita Anual (R$)</Label>
                      <Input
                        type="number"
                        value={accForm.annual_revenue}
                        onChange={e =>
                          setAccForm({ ...accForm, annual_revenue: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>Funcionários</Label>
                      <Input
                        type="number"
                        value={accForm.employee_count}
                        onChange={e =>
                          setAccForm({ ...accForm, employee_count: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleSaveAccount}
                    disabled={
                      !accForm.name || createAccount.isPending || updateAccount.isPending
                    }
                  >
                    {editingAccountId ? 'Salvar' : 'Criar'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Contas ({accounts?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
              {isLoading && (
                <p className="text-sm text-muted-foreground">Carregando...</p>
              )}
              {!isLoading && isError && (
                <div className="space-y-2">
                  <p className="text-sm text-destructive">
                    Não foi possível carregar as contas.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    A leitura falhou agora. Isso não significa que a base está vazia — não
                    recadastre antes de recarregar.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => refetch()}>
                    Tentar novamente
                  </Button>
                </div>
              )}
              {!isLoading && !isError && (!accounts || accounts.length === 0) && (
                <p className="text-sm text-muted-foreground">
                  Nenhuma conta cadastrada ainda.
                </p>
              )}
              {accounts?.map(a => (
                <button
                  key={a.id}
                  onClick={() => setSelected(a)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${selected?.id === a.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{a.name}</span>
                    <Badge variant={healthVariant(a.health_status)}>
                      {a.account_score}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {tierLabel[a.tier]}
                    </Badge>
                    {a.industry && (
                      <span className="text-xs text-muted-foreground">{a.industry}</span>
                    )}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            {!selected ? (
              <CardContent className="p-12 text-center text-muted-foreground">
                Selecione uma conta para ver detalhes e o Plano Estratégico.
              </CardContent>
            ) : (
              <>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle>{selected.name}</CardTitle>
                        {selected.parent_account_id && (
                          <Badge variant="outline" className="text-[10px] h-4">
                            Subsidiária
                          </Badge>
                        )}
                      </div>
                      <CardDescription>
                        {tierLabel[selected.tier]}{' '}
                        {selected.industry && `· ${selected.industry}`}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => recalc.mutate(selected.id)}
                        disabled={recalc.isPending}
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${recalc.isPending ? 'animate-spin' : ''} mr-2`}
                        />{' '}
                        Score
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditAccount(selected)}
                      >
                        <Pencil className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                      {isAdminOrManager && (
                        <AlertDialog
                          open={deleteAccountOpen}
                          onOpenChange={setDeleteAccountOpen}
                        >
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Excluir
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir conta?</AlertDialogTitle>
                              <AlertDialogDescription>
                                A conta "{selected.name}" será excluída permanentemente e
                                apagará junto, inclusive o que foi registrado por outras
                                equipes (Customer Success): stakeholders, plano de conta,
                                atividades, renovações, tickets de suporte, QBRs,
                                pesquisas CSAT/CES, jornadas de onboarding, oportunidades
                                de expansão e dados de uso do produto. Vendas e subcontas
                                serão mantidas, mas desvinculadas. Esta ação não pode ser
                                desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={deleteAccount.isPending}>
                                Cancelar
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={e => {
                                  e.preventDefault();
                                  handleDeleteAccount();
                                }}
                                disabled={deleteAccount.isPending}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                {deleteAccount.isPending ? 'Excluindo...' : 'Excluir'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList className="grid grid-cols-3 w-full max-w-[400px]">
                      <TabsTrigger value="overview">Visão Geral</TabsTrigger>
                      <TabsTrigger value="committee">Buying Committee</TabsTrigger>
                      <TabsTrigger value="plan">Account Plan</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <Card variant="outlined">
                          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                            <Label className="text-xs text-muted-foreground mb-1">
                              Health Status
                            </Label>
                            <Badge
                              variant={healthVariant(selected.health_status)}
                              className="capitalize"
                            >
                              {selected.health_status.replace('_', ' ')}
                            </Badge>
                          </CardContent>
                        </Card>
                        <Card variant="outlined">
                          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                            <Label className="text-xs text-muted-foreground mb-1">
                              Account Score
                            </Label>
                            <span className="text-2xl font-bold text-primary">
                              {selected.account_score}
                            </span>
                          </CardContent>
                        </Card>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Progresso do Engajamento
                          </span>
                          <span className="font-medium">{selected.account_score}%</span>
                        </div>
                        <Progress value={selected.account_score} className="h-2" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            Indústria
                          </Label>
                          <p className="text-sm font-medium">
                            {selected.industry || 'Não informado'}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Website</Label>
                          <p className="text-sm font-medium">
                            {selected.website ? (
                              <a
                                href={selected.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-1"
                              >
                                {selected.website} <Search className="h-3 w-3" />
                              </a>
                            ) : (
                              '—'
                            )}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            Receita Estimada
                          </Label>
                          <p className="text-sm font-medium">
                            {selected.annual_revenue
                              ? `R$ ${selected.annual_revenue.toLocaleString('pt-BR')}`
                              : '—'}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            Colaboradores
                          </Label>
                          <p className="text-sm font-medium">
                            {selected.employee_count || '—'}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="committee" className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Users className="h-4 w-4 text-primary" />
                          Stakeholders ({contacts?.length ?? 0})
                        </h3>
                        <Dialog
                          open={newContactOpen}
                          onOpenChange={handleContactDialogChange}
                        >
                          <DialogTrigger asChild>
                            <Button size="sm">
                              <Plus className="h-4 w-4 mr-1" /> Stakeholder
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>
                                {editingContactId
                                  ? 'Editar Stakeholder'
                                  : 'Adicionar Stakeholder'}
                              </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-3">
                              <div>
                                <Label>Nome *</Label>
                                <Input
                                  value={ctForm.name}
                                  onChange={e =>
                                    setCtForm({ ...ctForm, name: e.target.value })
                                  }
                                />
                              </div>
                              <div>
                                <Label>E-mail</Label>
                                <Input
                                  type="email"
                                  value={ctForm.email}
                                  onChange={e =>
                                    setCtForm({ ...ctForm, email: e.target.value })
                                  }
                                />
                              </div>
                              <div>
                                <Label>Cargo</Label>
                                <Input
                                  value={ctForm.job_title}
                                  onChange={e =>
                                    setCtForm({ ...ctForm, job_title: e.target.value })
                                  }
                                />
                              </div>
                              <div>
                                <Label>Papel</Label>
                                <Select
                                  value={ctForm.buying_role}
                                  onValueChange={v =>
                                    setCtForm({ ...ctForm, buying_role: v as BuyingRole })
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(Object.keys(roleLabel) as BuyingRole[]).map(r => (
                                      <SelectItem key={r} value={r}>
                                        {roleLabel[r]}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            <DialogFooter>
                              <Button
                                onClick={handleSaveContact}
                                disabled={
                                  !ctForm.name ||
                                  createContact.isPending ||
                                  updateContact.isPending
                                }
                              >
                                {editingContactId ? 'Salvar' : 'Mapear'}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                      <div className="grid gap-3">
                        {contacts?.map(c => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between p-4 rounded-xl border bg-card"
                          >
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                                {roleIcon[c.buying_role]}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{c.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {c.job_title || 'Sem cargo'} ·{' '}
                                  {roleLabel[c.buying_role]}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge variant="outline">
                                {c.influence_level}/5 Influência
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Editar ${c.name}`}
                                onClick={() => handleEditContact(c)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Excluir ${c.name}`}
                                onClick={() => setContactToDelete(c)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="plan" className="space-y-4">
                      <AccountPlanSection accountId={selected.id} />
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>

      <AlertDialog
        open={!!contactToDelete}
        onOpenChange={open => !open && setContactToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir stakeholder?</AlertDialogTitle>
            <AlertDialogDescription>
              {contactToDelete?.name} será removido do buying committee desta conta. Esta
              ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                // Mantém o diálogo aberto até a exclusão terminar (loading/erro visíveis).
                e.preventDefault();
                handleConfirmDeleteContact();
              }}
              disabled={deleteContact.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AccountPlanSection({ accountId }: { accountId: string }) {
  const { data: plan, isLoading } = useAccountPlan(accountId);
  const updatePlan = useUpdateAccountPlan();
  const [form, setForm] = useState<Partial<AccountPlan>>({});

  const handleSave = () => updatePlan.mutate({ account_id: accountId, ...form });

  if (isLoading) return <p>Carregando plano...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4" /> Account Plan
        </h3>
        <Button size="sm" onClick={handleSave} disabled={updatePlan.isPending}>
          Salvar
        </Button>
      </div>
      <div className="space-y-4">
        <div>
          <Label>Sumário Executivo</Label>
          <Textarea
            defaultValue={plan?.executive_summary || ''}
            onBlur={e => setForm({ ...form, executive_summary: e.target.value })}
            className="min-h-[100px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Card className="p-4 bg-green-500/5" variant="outlined">
            <Label className="text-green-700 flex items-center gap-2">
              <TrendingUp className="h-3 w-3" /> Forças
            </Label>
            <Textarea
              defaultValue={plan?.swot_strengths?.[0] || ''}
              onBlur={e => setForm({ ...form, swot_strengths: [e.target.value] })}
              className="mt-2 text-xs h-20 bg-transparent border-none focus-visible:ring-0 shadow-none"
            />
          </Card>
          <Card className="p-4 bg-red-500/5" variant="outlined">
            <Label className="text-red-700 flex items-center gap-2">
              <Shield className="h-3 w-3" /> Fraquezas
            </Label>
            <Textarea
              defaultValue={plan?.swot_weaknesses?.[0] || ''}
              onBlur={e => setForm({ ...form, swot_weaknesses: [e.target.value] })}
              className="mt-2 text-xs h-20 bg-transparent border-none focus-visible:ring-0 shadow-none"
            />
          </Card>
        </div>
        <div>
          <Label>Estratégia</Label>
          <Textarea
            defaultValue={plan?.account_strategy || ''}
            onBlur={e => setForm({ ...form, account_strategy: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
