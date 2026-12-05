# Security Guidelines

## Authentication & Authorization

### Password Policy

- Minimum 8 characters
- Must contain uppercase, lowercase, numbers, and special characters
- Password strength indicator provided
- Password history tracking (prevents reuse of last 5 passwords)

### 2FA (Two-Factor Authentication)

- TOTP-based (Time-based One-Time Password)
- QR code generation for easy setup
- Backup codes available
- **Pode ser exigido para toda a organização** pela feature flag
  `security.mfa_enforced` (cadastrada desligada em
  `supabase/migrations/20261202013500_flag_mfa_obrigatorio.sql`; liga-se na tela
  de Feature Flags, sem deploy). Com a flag ligada, quem não tem fator
  verificado é levado para `/configuracoes?mfa=obrigatorio` para cadastrar —
  o guard **não** derruba sessão nem bloqueia login, e as rotas
  `/configuracoes`, `/auth`, `/seguranca` e `/acesso-negado` ficam isentas para
  o cadastro continuar possível (`src/hooks/auth/useMfaEnforcement.ts`).

### Session Management

- 30-minute idle timeout (verificado a cada minuto; sem aviso previo — a sessao e encerrada)
- Automatic refresh on activity (clique, tecla, toque, scroll, troca de aba)
- Vale em toda rota protegida, nao so no painel de seguranca (src/components/auth/SessionIdleGuard.tsx)
- Secure session storage

## Data Protection

### Encryption

- All sensitive data encrypted at rest
- TLS 1.3 for data in transit
- Client-side encryption for PII
- Secure key management

### Access Control

- Role-Based Access Control (RBAC)
- Row-Level Security (RLS)
- Fine-grained permissions
- Audit trail for all data access

## Security Features

### CSRF Protection

Esta aplicação **não usa token CSRF** — e não precisa. O mecanismo clássico de CSRF depende
de credencial enviada automaticamente pelo navegador (cookie de sessão) em requisições
cross-site. Aqui:

- A sessão é um **JWT no `localStorage`**, enviado no header `Authorization: Bearer ...`.
  Headers customizados **não** são anexados automaticamente pelo navegador em requisições
  forjadas por outro site — é exatamente a defesa que o token CSRF daria.
- As mutações de dados vão para o **Supabase** (PostgREST/RPC e Edge Functions), que validam
  o JWT e aplicam **RLS** por usuário. Não há endpoint que confie em cookie de sessão.
- O único ponto que aceita POST sem JWT são **webhooks** (`supabase/functions/*-webhook`,
  `twilio-*`), protegidos por **assinatura HMAC / verificação de provedor**
  (ex.: `verifyTwilioSignatureAny` em `twilio-call-twiml`).

Consequências operacionais:

- **Nunca** mover a sessão para cookie sem reabrir esta decisão: cookie `SameSite=None`
  ou `Lax` reintroduz a superfície de CSRF e exige token dedicado.
- Se um endpoint novo aceitar cookie de sessão, ele **precisa** de verificação de `Origin`
  ou token CSRF antes de entrar em produção.
- Houve uma implementação de `src/lib/csrfProtection.ts` (token em `sessionStorage`) que foi
  removida por não ter validação server-side — um token que nunca é conferido no servidor
  não protege nada e dá falsa sensação de segurança.

### Input Validation

- Sanitization of all user inputs
- XSS prevention
- SQL injection protection
- Content Security Policy (CSP)

### Rate Limiting

- API rate limiting
- Login attempt throttling
- Brute force protection
- DDoS mitigation

## Monitoring & Logging

### Audit Trail

- Complete activity log
- Data access tracking
- User action history
- Exportable reports

### Security Alerts

- Failed login attempts
- Unusual activity patterns
- Permission changes
- Data export events

## Compliance

### Data Privacy

- GDPR compliant
- LGPD compliant
- Data minimization
- Right to erasure

### Security Standards

- OWASP Top 10 addressed
- Regular security audits
- Penetration testing
- Vulnerability scanning

## Best Practices

### For Developers

1. Always use parameterized queries
2. Validate and sanitize all inputs
3. Use Content Security Policy
4. Implement proper error handling
5. Keep dependencies updated

### For Users

1. Use strong, unique passwords
2. Enable 2FA
3. Review account activity regularly
4. Don't share credentials
5. Report suspicious activity

## Incident Response

### Process

1. Detection and reporting
2. Containment
3. Investigation
4. Remediation
5. Post-incident review

### Contact

For security issues: adm01@promobrindes.com.br
For emergency: +1 (555) 123-4567
