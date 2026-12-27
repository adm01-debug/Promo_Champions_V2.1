/**
 * AdminSegurancaPage — painel admin de segurança e autenticação.
 *
 *  - Login e redefinição: falhas por e-mail (política de bloqueio), consulta de
 *    um e-mail (falhas + pedidos de redefinição) e simulador de rate limit
 *  - Países: consulta do cadastro (somente leitura; não bloqueia acesso)
 *  - Visitantes: visitantes identificados do site (LGPD, somente leitura)
 *  - Eventos: registro manual de evento de segurança + lista de eventos
 *  - MFA: status de segundo fator por usuário
 *
 * Rota admin-only: login_attempts, password_reset_requests e security_events
 * só são legíveis por admin (RLS).
 */
import { Helmet } from 'react-helmet-async';

import { ConsultaEmailCard } from '@/components/admin/seguranca/ConsultaEmailCard';
import { BloqueioPaisPanel } from '@/components/admin/seguranca/BloqueioPaisPanel';
import { EventoSegurancaPanel } from '@/components/admin/seguranca/EventoSegurancaPanel';
import { FalhasDeLoginPanel } from '@/components/admin/seguranca/FalhasDeLoginPanel';
import { MfaUsuariosPanel } from '@/components/admin/seguranca/MfaUsuariosPanel';
import { SimuladorRateLimitCard } from '@/components/admin/seguranca/SimuladorRateLimitCard';
import { VisitantesPanel } from '@/components/admin/seguranca/VisitantesPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function AdminSegurancaPage() {
  return (
    <>
      <Helmet>
        <title>Segurança | Promo Champions</title>
        <meta
          name="description"
          content="Falhas de login, bloqueio por país, visitantes, eventos de segurança e 2FA"
        />
      </Helmet>
      <div className="space-y-6 p-4 lg:p-8">
        <div>
          <h1 className="text-page-title">Segurança</h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe tentativas de acesso, bloqueios, visitantes identificados e a adesão
            ao segundo fator.
          </p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="login">Login e redefinição</TabsTrigger>
            <TabsTrigger value="pais">Cadastro de países</TabsTrigger>
            <TabsTrigger value="visitantes">Visitantes</TabsTrigger>
            <TabsTrigger value="eventos">Eventos</TabsTrigger>
            <TabsTrigger value="mfa">Segundo fator</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-6 space-y-6">
            <FalhasDeLoginPanel />
            <ConsultaEmailCard />
            <SimuladorRateLimitCard />
          </TabsContent>
          <TabsContent value="pais" className="mt-6">
            <BloqueioPaisPanel />
          </TabsContent>
          <TabsContent value="visitantes" className="mt-6">
            <VisitantesPanel />
          </TabsContent>
          <TabsContent value="eventos" className="mt-6">
            <EventoSegurancaPanel />
          </TabsContent>
          <TabsContent value="mfa" className="mt-6">
            <MfaUsuariosPanel />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
