import { RoleManagement } from '@/components/settings/RoleManagement';
import { Helmet } from 'react-helmet-async';
import { SoundSettingsTabs } from '@/components/settings/SoundSettingsTabs';
import { AccessDeniedLogs } from '@/components/settings/AccessDeniedLogs';
import { SecurityAlertSettings } from '@/components/settings/SecurityAlertSettings';
import { SecurityAlertHistory } from '@/components/settings/SecurityAlertHistory';
import { CircuitBreakerDashboard } from '@/components/debug/CircuitBreakerDashboard';
import { PortfolioSettings } from '@/components/settings/PortfolioSettings';
import { PermissionMatrix } from '@/components/settings/PermissionMatrix';
import { IPWhitelistManager } from '@/components/security/IPWhitelistManager';
import { GeoBlockingManager } from '@/components/security/GeoBlockingManager';
import { PasswordResetApproval } from '@/components/security/PasswordResetApproval';
import { PasskeySettings } from '@/components/security/PasskeySettings';
import { KnownDevices } from '@/components/security/KnownDevices';
import { Legacy2FACard } from '@/components/security/Legacy2FACard';
import { MinhaAtividadeSeguranca } from '@/components/security/MinhaAtividadeSeguranca';
import { PushNotificationSettings } from '@/components/security/PushNotificationSettings';
import { AIAssistantSettings } from '@/components/settings/AIAssistantSettings';
import { ThemeCustomizer } from '@/components/settings/ThemeCustomizer';
import { ApiIntegrationSettings } from '@/components/settings/ApiIntegrationSettings';
import { CustomFieldsManager } from '@/components/settings/CustomFieldsManager';
import { FeatureFlagsAdmin } from '@/components/settings/FeatureFlagsAdmin';
import { DemonstracaoCard } from '@/components/settings/DemonstracaoCard';
import { ClientesDeTesteCard } from '@/components/settings/ClientesDeTesteCard';
import { ColaboradoresDpCard } from '@/components/settings/ColaboradoresDpCard';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ReauthDialog } from '@/components/security/ReauthDialog';
import { MFAVerification } from '@/components/security/MFAVerification';
import { useMFA } from '@/hooks/useMFA';
import {
  Settings,
  Shield,
  Volume2,
  FileWarning,
  Activity,
  Briefcase,
  Key,
  Globe,
  MapPin,
  KeyRound,
  Bot,
  Palette,
  Plug,
  Settings2,
  Fingerprint,
  Flag,
  FlaskConical,
  RefreshCw,
  Smartphone,
  Lock,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { PageTransition } from '@/components/transitions/PageTransition';
import { useUserRoles } from '@/hooks/useUserRoles';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { FollowUpSettings } from '@/components/settings/FollowUpSettings';
import { MFASetup } from '@/components/security/MFASetup';
import { FollowUpTerritoryRules } from '@/components/settings/FollowUpTerritoryRules';

export default function Configuracoes() {
  const { isAdmin } = useUserRoles();
  const { isMFAEnabled, isLoading: mfaLoading } = useMFA();
  const [searchParams] = useSearchParams();
  // O guard de 2FA obrigatorio (ProtectedRoute) manda para ca com
  // ?mfa=obrigatorio. Sem explicar, o usuario e jogado numa tela de
  // configuracoes sem saber por que saiu de onde estava.
  const mfaObrigatorio = searchParams.get('mfa') === 'obrigatorio';
  // Links profundos (ex.: botão de Campos Personalizados no board do pipeline)
  // chegam com ?tab=custom-fields. Antes o Tabs era não controlado e a aba
  // pedida era ignorada, então o botão levava para a primeira aba.
  const [abaAtiva, setAbaAtiva] = useState(
    mfaObrigatorio ? 'passkeys' : (searchParams.get('tab') ?? 'roles')
  );
  const [mfaVerified, setMfaVerified] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [adminReauthVerified, setAdminReauthVerified] = useState(false);

  return (
    <>
      <Helmet>
        <title>Configurações | Promo Champions</title>
        <meta name="description" content="Preferências e configurações do sistema" />
      </Helmet>
      <PageTransition>
        <div className="space-y-8 p-4 lg:p-8">
          {/* Header with High-Tech Command Style */}
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-border/10">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="p-3 rounded-2xl bg-primary/10 ring-1 ring-primary/20 shadow-[0_0_20px_rgba(var(--primary-rgb),0.1)]">
                  <Settings className="h-7 w-7 text-primary animate-pulse" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-background" />
              </div>
              <div>
                <h1 className="text-page-title uppercase italic">Configurações</h1>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">
                    Settings Engine v5.0
                  </span>
                  <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                  <p className="text-[10px] text-primary font-bold uppercase tracking-wider">
                    CENTRAL COMMAND ACCESS GRANTED
                  </p>
                </div>
              </div>
            </div>
          </div>

          {mfaObrigatorio && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Segundo fator obrigatório nesta organização
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Cadastre o autenticador na aba <strong>Passkeys &amp; 2FA</strong> para
                  voltar a usar o restante do sistema. Sua sessão continua ativa — nada
                  foi perdido.
                </p>
              </div>
            </div>
          )}

          <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className="w-full">
            <div className="bg-muted/20 border border-border/10 p-1.5 rounded-2xl mb-8 overflow-hidden">
              <ScrollArea className="w-full whitespace-nowrap">
                <TabsList className="inline-flex w-max gap-2 bg-transparent h-12">
                  {/* Personalização */}
                  <TabsTrigger
                    value="roles"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Shield className="h-3.5 w-3.5 mr-2" />
                    Roles
                  </TabsTrigger>
                  <TabsTrigger
                    value="sounds"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Volume2 className="h-3.5 w-3.5 mr-2" />
                    Sons
                  </TabsTrigger>
                  <TabsTrigger
                    value="ai-assistant"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Bot className="h-3.5 w-3.5 mr-2" />
                    AI Pilot
                  </TabsTrigger>
                  {/* Portfolio configura REGRA GLOBAL de rotacao de carteira
                      (dias de inatividade, reatribuir cliente automaticamente,
                      estrategia) e a policy do banco so deixa admin escrever
                      ("Admins can manage portfolio_settings", ALL com
                      has_role(admin)). Sem esta guarda o vendedor abria a aba,
                      mexia na regra da empresa e o Salvar falhava. */}
                  {isAdmin && (
                    <TabsTrigger
                      value="portfolio"
                      className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                    >
                      <Briefcase className="h-3.5 w-3.5 mr-2" />
                      Portfolio
                    </TabsTrigger>
                  )}
                  {isAdmin && (
                    <TabsTrigger
                      value="colaboradores-dp"
                      className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                    >
                      <Users className="h-3.5 w-3.5 mr-2" />
                      Pessoas do DP
                    </TabsTrigger>
                  )}
                  {isAdmin && (
                    <TabsTrigger
                      value="demonstracao"
                      className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                    >
                      <FlaskConical className="h-3.5 w-3.5 mr-2" />
                      Demonstração
                    </TabsTrigger>
                  )}
                  <TabsTrigger
                    value="skins"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Palette className="h-3.5 w-3.5 mr-2" />
                    Skins
                  </TabsTrigger>
                  <TabsTrigger
                    value="passkeys"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Fingerprint className="h-3.5 w-3.5 mr-2" />
                    Passkeys
                  </TabsTrigger>
                  <TabsTrigger
                    value="devices"
                    className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                  >
                    <Smartphone className="h-3.5 w-3.5 mr-2" />
                    Dispositivos
                  </TabsTrigger>

                  {isAdmin && (
                    <>
                      {/* Visual separator */}
                      <div
                        className="h-5 w-px bg-border/60 mx-1 self-center"
                        aria-hidden="true"
                      />
                      <TabsTrigger
                        value="api-integration"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Plug className="h-3.5 w-3.5 mr-2" />
                        API
                      </TabsTrigger>
                      <TabsTrigger
                        value="custom-fields"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Settings2 className="h-3.5 w-3.5 mr-2" />
                        Fields
                      </TabsTrigger>
                      <TabsTrigger
                        value="permissions"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Key className="h-3.5 w-3.5 mr-2" />
                        Permissions
                      </TabsTrigger>

                      {/* Visual separator */}
                      <div
                        className="h-5 w-px bg-border/60 mx-1 self-center"
                        aria-hidden="true"
                      />
                      <TabsTrigger
                        value="ip-whitelist"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Globe className="h-3.5 w-3.5 mr-2" />
                        Security IP
                      </TabsTrigger>
                      <TabsTrigger
                        value="geo-blocking"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <MapPin className="h-3.5 w-3.5 mr-2" />
                        Países
                      </TabsTrigger>
                      <TabsTrigger
                        value="password-reset"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <KeyRound className="h-3.5 w-3.5 mr-2" />
                        Pass Reset
                      </TabsTrigger>
                      <TabsTrigger
                        value="audit"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <FileWarning className="h-3.5 w-3.5 mr-2" />
                        Audit Log
                      </TabsTrigger>
                      <TabsTrigger
                        value="circuits"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Activity className="h-3.5 w-3.5 mr-2" />
                        Circuits
                      </TabsTrigger>
                      <TabsTrigger
                        value="feature-flags"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <Flag className="h-3.5 w-3.5 mr-2" />
                        Flags
                      </TabsTrigger>
                      <TabsTrigger
                        value="follow-up"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-2" />
                        Follow-up
                      </TabsTrigger>
                      <TabsTrigger
                        value="follow-up-rules"
                        className="rounded-xl data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-[10px] font-black uppercase tracking-widest px-6 h-full transition-all duration-300"
                      >
                        <MapPin className="h-3.5 w-3.5 mr-2" />
                        Regras Território
                      </TabsTrigger>
                    </>
                  )}
                </TabsList>
                <ScrollBar orientation="horizontal" className="h-1.5" />
              </ScrollArea>
            </div>

            <TabsContent value="roles" className="mt-0">
              <div className="bg-linear-to-br from-card/80 to-card/40 border border-border/20 shadow-2xl backdrop-blur-md rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-border/10">
                  <h3 className="font-display font-black text-lg uppercase tracking-tighter italic flex items-center gap-3">
                    <Shield className="h-5 w-5 text-primary" />
                    Role Management Unit
                  </h3>
                </div>
                <div className="p-6">
                  <RoleManagement />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="sounds" className="mt-6">
              <SoundSettingsTabs />
            </TabsContent>

            <TabsContent value="ai-assistant" className="mt-6">
              <AIAssistantSettings />
            </TabsContent>

            {isAdmin && (
              <TabsContent value="portfolio" className="mt-6">
                <PortfolioSettings />
              </TabsContent>
            )}

            <TabsContent value="skins" className="mt-6">
              <ThemeCustomizer />
            </TabsContent>

            <TabsContent value="passkeys" className="mt-6 space-y-6">
              <PasskeySettings />
              {/* MFA é per-user (auth.uid nas RPCs) — precisa viver numa rota
              acessível a todos, não só no /seguranca admin-only. Quem já tem
              MFA habilitado confirma o segundo fator antes de alterar. */}
              {isMFAEnabled && !mfaVerified && !mfaLoading ? (
                <MFAVerification onSuccess={() => setMfaVerified(true)} />
              ) : (
                <MFASetup />
              )}
              <Legacy2FACard />
              <MinhaAtividadeSeguranca />
            </TabsContent>

            <TabsContent value="devices" className="mt-6 space-y-6">
              <KnownDevices />
              <PushNotificationSettings />
            </TabsContent>

            {isAdmin && (
              <>
                <TabsContent value="api-integration" className="mt-6">
                  <ApiIntegrationSettings />
                </TabsContent>

                <TabsContent value="custom-fields" className="mt-6">
                  <CustomFieldsManager />
                </TabsContent>

                <TabsContent value="permissions" className="mt-6">
                  <PermissionMatrix />
                </TabsContent>

                <TabsContent value="ip-whitelist" className="mt-6">
                  <IPWhitelistManager />
                </TabsContent>

                <TabsContent value="geo-blocking" className="mt-6">
                  <GeoBlockingManager />
                </TabsContent>

                <TabsContent value="password-reset" className="mt-6">
                  {adminReauthVerified ? (
                    <PasswordResetApproval />
                  ) : (
                    <Card className="glass border-border/40">
                      <CardContent className="flex flex-col items-center gap-4 py-10">
                        <div className="p-3 rounded-full bg-primary/10">
                          <Lock className="h-6 w-6 text-primary" />
                        </div>
                        <p className="text-sm text-muted-foreground text-center max-w-md">
                          A aprovação de resets de senha é uma ação administrativa
                          sensível. Confirme sua identidade para continuar.
                        </p>
                        <Button onClick={() => setReauthOpen(true)}>
                          Confirmar identidade
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                  <ReauthDialog
                    open={reauthOpen}
                    onOpenChange={setReauthOpen}
                    onSuccess={() => setAdminReauthVerified(true)}
                    action="admin_action"
                  />
                </TabsContent>

                <TabsContent value="audit" className="mt-6 space-y-6">
                  <SecurityAlertSettings />
                  <SecurityAlertHistory />
                  <AccessDeniedLogs />
                </TabsContent>

                <TabsContent value="circuits" className="mt-6">
                  <CircuitBreakerDashboard />
                </TabsContent>

                <TabsContent value="colaboradores-dp" className="mt-6">
                  <ColaboradoresDpCard />
                </TabsContent>
                <TabsContent value="demonstracao" className="mt-6 space-y-6">
                  <DemonstracaoCard />
                  <ClientesDeTesteCard />
                </TabsContent>

                <TabsContent value="feature-flags" className="mt-6">
                  <FeatureFlagsAdmin />
                </TabsContent>

                <TabsContent value="follow-up" className="mt-6">
                  <FollowUpSettings />
                </TabsContent>

                <TabsContent value="follow-up-rules" className="mt-6">
                  <FollowUpTerritoryRules />
                </TabsContent>
              </>
            )}
          </Tabs>
        </div>
      </PageTransition>
    </>
  );
}
