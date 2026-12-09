/**
 * AdminSaudeOperacionalPage — painel de saúde operacional (/admin/saude-operacional).
 *
 * Reúne o que antes não tinha tela: falhas de cron, transações do banco,
 * webhooks (entrada, saída e rate limit), auditoria de replay de dead-letter,
 * migrações, allowlist de jobs internos, versões de entidade e manutenção.
 * Limiares e regras de classificação: src/lib/ops/saudeOperacional.ts.
 */
import { Helmet } from 'react-helmet-async';
import { Activity } from 'lucide-react';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AllowlistTab } from '@/components/admin/saude-operacional/AllowlistTab';
import { CronTab } from '@/components/admin/saude-operacional/CronTab';
import { ManutencaoTab } from '@/components/admin/saude-operacional/ManutencaoTab';
import { MigracoesTab } from '@/components/admin/saude-operacional/MigracoesTab';
import { ReplayTab } from '@/components/admin/saude-operacional/ReplayTab';
import { TransacoesTab } from '@/components/admin/saude-operacional/TransacoesTab';
import { VersoesTab } from '@/components/admin/saude-operacional/VersoesTab';
import { WebhooksTab } from '@/components/admin/saude-operacional/WebhooksTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function AdminSaudeOperacionalContent() {
  return (
    <>
      <Helmet>
        <title>Saúde operacional | Admin · Promo Champions</title>
      </Helmet>
      <div className="container mx-auto space-y-6 p-6">
        <header className="space-y-1">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <Activity className="h-7 w-7" aria-hidden />
            Saúde operacional
          </h1>
          <p className="text-sm text-muted-foreground">
            Cron, banco, webhooks, replays, migrações, jobs internos, versões de registros
            e rotinas de manutenção. Exclusivo de administradores.
          </p>
        </header>

        <Tabs defaultValue="cron" className="space-y-4">
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="cron">Falhas de cron</TabsTrigger>
            <TabsTrigger value="transacoes">Transações do banco</TabsTrigger>
            <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
            <TabsTrigger value="replay">Replay de dead-letter</TabsTrigger>
            <TabsTrigger value="migracoes">Migrações</TabsTrigger>
            <TabsTrigger value="allowlist">Jobs internos permitidos</TabsTrigger>
            <TabsTrigger value="versoes">Versões de entidade</TabsTrigger>
            <TabsTrigger value="manutencao">Manutenção</TabsTrigger>
          </TabsList>
          <TabsContent value="cron" className="mt-0">
            <CronTab />
          </TabsContent>
          <TabsContent value="transacoes" className="mt-0">
            <TransacoesTab />
          </TabsContent>
          <TabsContent value="webhooks" className="mt-0">
            <WebhooksTab />
          </TabsContent>
          <TabsContent value="replay" className="mt-0">
            <ReplayTab />
          </TabsContent>
          <TabsContent value="migracoes" className="mt-0">
            <MigracoesTab />
          </TabsContent>
          <TabsContent value="allowlist" className="mt-0">
            <AllowlistTab />
          </TabsContent>
          <TabsContent value="versoes" className="mt-0">
            <VersoesTab />
          </TabsContent>
          <TabsContent value="manutencao" className="mt-0">
            <ManutencaoTab />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

export default function AdminSaudeOperacionalPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <AdminSaudeOperacionalContent />
    </ProtectedRoute>
  );
}
