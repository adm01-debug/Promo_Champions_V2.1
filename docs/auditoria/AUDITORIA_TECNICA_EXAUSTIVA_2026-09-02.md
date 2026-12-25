# 🔬 Auditoria Técnica Exaustiva: Promo Champions V2.1

**Reauditoria:** 25/12/2026 · **Commit auditado:** `af28268` (`main`, 25/12 03:08 UTC) · **Auditoria anterior:** 02/09/2026, commit `108bb96` (nota 6,0; o texto dela está no histórico Git deste mesmo arquivo)
**Método:** prompt "Rumo ao 10/10" v2.0. O prompt fala em 22 dimensões e descreve 20; foram auditadas as 20 descritas.¹

> ¹ Pesos do próprio prompt: ×3 Segurança, Autenticação, Autorização e Data Integrity; ×2 Banco, Tipagem, Validação, Testes e Arquitetura; ×1 as demais. A soma dos pesos é 33.

## Resumo em uma tela

**Nota geral ponderada: 6,2/10** (era 6,0 em 02/09).

O que mais melhorou desde setembro: proteção da `main` com gate obrigatório, RLS nas 437 tabelas, auditoria automática nas tabelas de dinheiro, backup restaurado todo dia e dez vezes mais arquivos de teste no front. O que segura a nota são controles que existem no código, mas não estão valendo.

**As três lacunas mais graves**

1. **A chave mestra do banco de produção está no histórico público do repositório e não há troca registrada.** Quem tem essa chave lê e altera qualquer tabela, sem passar por nenhuma permissão. Se ela ainda vale não foi testado; na dúvida, deve ser tratada como válida (dimensão 16).
2. **Qualquer pessoa pode chegar aos dados comerciais.** O cadastro público estava aberto na medição de 24/12, toda conta nova nasce como vendedor, e um vendedor consegue ler vendas e clientes de todos pelo relatório público (dimensões 2 e 3).
3. **O segundo fator de login é pulado pelo próprio sistema, e qualquer usuário logado pode apagar os registros de segurança** (dimensões 2 e 3).

**Regras de dinheiro que regrediram:** em produção, o prêmio percentual grava 5,00 onde deveria gravar 100,00 (confirmado ao vivo), e o Coordenador Comercial não consegue aprovar desconto (dimensão 11). As duas já tinham sido corrigidas no repositório.

**Atenção operacional:** o site publicado está parado na versão de 24/12 08:00 UTC. Dez publicações seguidas foram bloqueadas na Vercel, enquanto o banco continuou mudando. Outros sistemas do mesmo time voltaram a publicar em 25/12 às 06:40 UTC; o Champions ainda não teve publicação nova depois disso (dimensões 5 e 13).

**Calibração:** segundo a medição do próprio repositório em 02/12 (`docs/DECISOES_PENDENTES_DO_DONO.md`, bloco 14), o banco de produção só tem dado de teste. O risco de vazamento de cliente real ainda é baixo, e este é o melhor momento para corrigir. O padrão de segurança e integridade não foi reduzido por isso.

### Como ler a evidência

| Marca | Significado |
|---|---|
| `arquivo:linha` | Lido no commit `af28268` |
| **Ao vivo** | Consultado em 25/12 entre 07:00 e 07:35 UTC (API do GitHub, logs do CI, Vercel, Sentry, cabeçalhos do site) |
| "Segundo o `schema.sql`" | Fotografia do banco oficial gerada em 25/12; não é consulta direta |
| NÃO VERIFICADO / NÃO AUDITÁVEL | Não foi possível confirmar; o que falta está dito no próprio item ou na seção "Não auditável" |

Abreviações: `F/` = `supabase/functions/` · `wf/` = `.github/workflows/` · `schema:N` = `supabase/schema.sql:N` · `mig/X` = `supabase/migrations/X…sql` · SECDEF = `SECURITY DEFINER`. As contagens marcadas como heurística vêm de busca textual; os exemplos citados com linha foram lidos.

Nada foi alterado em código, banco ou configuração. Nenhuma dependência do projeto foi instalada: os resultados de testes, tipos, lint e build vêm dos logs do CI.

---

## Fase 0: Inventário do sistema

| Item | Valor |
|---|---|
| Repositório | `adm01-debug/Promo_Champions_V2.1`, branch padrão `main`, **público**, `is_template: false` (ao vivo) |
| Volume do histórico | 13.766 commits, 1.355 PRs mescladas, 15 PRs abertas em 25/12 07:05 UTC (ao vivo) |
| Versão | 1.20.0 (`package.json`, manifesto do release-please e CHANGELOG) |
| Stack | Vite 8, React 19, TypeScript 6 (`strict`), Tailwind 4 com shadcn, TanStack Query, React Router 7, Zod 4; Supabase Cloud (Postgres 17, RLS, Auth, Storage, Realtime, Edge Functions em Deno, pg_cron) |
| Arquivos versionados | 4.973 |
| Código em `src/` | 2.844 arquivos TS/TSX, 442.552 linhas (produção: 2.283 arquivos e 383.616 linhas) |
| Telas | 188 páginas carregadas sob demanda (`src/routes/lazyPages.ts`), 198 elementos `<Route>` (`src/routes/AppRoutes.tsx`) |
| Edge Functions | 190 (155 usam `service_role`; 107 com `verify_jwt = false`, todas com checagem própria, salvo as públicas por desenho) |
| Banco (segundo o `schema.sql` de 25/12) | 437 tabelas, 4.404 colunas, 39 views, 562 funções, 352 gatilhos, 1.083 policies, 932 índices, 455 chaves estrangeiras |
| Migrations | 962 |
| Rotinas agendadas | 68 crons ativos na medição de 07/12 (`inventario/estado/banco.json`) |
| Dados | 957 vendas, 101 clientes e 575 cotações em 02/12, todos de teste menos 1 cotação; a restauração de 25/12 contou 960 vendas e 102 clientes |
| Projeto Supabase | `usyxfpqlsspldubptrdl` (`AGENTS.md:75`) |
| Hospedagem do front | Vercel, projeto `promo-champions-v2-1`, deploy automático da `main`, Node 24 |
| Ambientes | Só produção. A prévia da Vercel usa a mesma URL e chave do banco de produção (ao vivo). Não há staging |
| Último deploy do front | 24/12/2026 08:00 UTC, commit `a57e98a` (ao vivo) |
| Workflows | 35 (anexo A) |
| Testes | 849 arquivos (dimensão 17) |
| ADRs | 27 |
| Integrações no código | Promo Gifts V4 (cotação, catálogo), Promo Finance (crédito, venda), Promo Supply (compra), Promo Design (entrada), Singu, Zapp Web, malha de eventos do ecossistema; Twilio, ElevenLabs, Evolution/WhatsApp, Resend e SendGrid, Slack, DeepSeek e OpenRouter, Freshdesk, Zendesk, Intercom, Google (login, via pacote da Lovable). Bitrix24 já saiu do código executável |
| Segredos do GitHub Actions | 13 nomes cadastrados. **Não existem** os do alerta de CI, do armazenamento externo do backup, do teste de carga nem do Sentry (ao vivo) |

### O que foi conferido ao vivo

| Verificação | Resultado |
|---|---|
| Proteção da `main` | Ruleset ativo (exige PR e o check "CI Gate", 0 aprovações, sem exceção) mais proteção clássica com 4 checks, valendo também para administradores |
| Ambiente `Production` | Sem aprovador humano |
| Qualidade no CI (`af28268`, run 51714617563) | ESLint, tipos, Prettier, build, `npm audit` de produção e testes Deno verdes |
| Testes do front | 3.249 passaram e 2 foram pulados, em 554 arquivos, 6min14s |
| Cobertura real | Linhas **28,17%**, branches 24,01%, funções 23,21% (piso configurado: 4,64%) |
| Duração do CI | Cerca de 28 min (meta do prompt: 5 min) |
| Testes de SQL contra produção | **Vermelho**: prêmio percentual gravou 5,00 onde o esperado era 100,00 |
| Drift de migrations | **Vermelho** às 07:11 UTC: a base tem a versão `20270283000000`, sem arquivo na `main` |
| Backup de 25/12 | Verde. Cópia externa pulada; artifact cifrado de 54,9 MB em repositório público, expira em 01/01/2027 |
| Restauração de teste | 17 s, 437 tabelas, 1.061 policies (o `schema.sql` tem 1.083), **11 erros de restauração** e ainda assim verde |
| Segredos no histórico Git (28.144 arquivos históricos, 16 padrões, sem exibir valor) | 1 chave `service_role` do projeto oficial, 1 webhook do Bitrix24 e 2 chaves públicas `anon` de projetos antigos |
| Alertas de segurança do GitHub | Dependabot 0; segredos expostos 0; CodeQL 42 abertos, 12 de severidade alta, a maioria em testes. Em produção: `CallLibrarySearch.tsx:32,38`, `briefingHelpers.ts:59`, `F/helpdesk-sync/index.ts:80` |
| Vercel | 10 deploys seguidos da `main` com estado `BLOCKED` entre 24/12 23:11 e 25/12 03:08 UTC. O bloqueio atingiu vários projetos do time. A API só informa "Deployment was blocked"; a causa não foi determinada |
| Sentry | Nenhum projeto, evento ou monitor de disponibilidade do Champions; `VITE_SENTRY_DSN` não existe na Vercel |
| Cabeçalhos do site | HSTS, `X-Frame-Options`, `nosniff`, COOP e CORP presentes; `microphone=()`; CSP sem `media-src` |

---

## Fase 1: As 20 dimensões

Cada dimensão traz nota, justificativa, evidências, comparação com 02/09, lacunas e ações com critério de aceite. Quando uma dimensão cruza camadas, há um bloco por camada.

---

### 1. Arquitetura: **7,0/10** (peso ×2; em 02/09: 7,0)

Módulos bem separados, sem ciclos e com 27 decisões registradas. Não sobe porque os dois gates que protegem as camadas não rodam no CI e a regra já regrediu.

**Evidências (+)**
- 0 ciclos de import em runtime entre 2.283 módulos de produção (componentes fortemente conexos); 0 módulo órfão. `deps:check` (dependency-cruiser: ciclos, órfãos, `lib` → UI, componente → página) é executado no CI (`pr-checks.yml:156`).
- Camada de dados documentada (`docs/decisions/ADR-010-service-layer.md`) e predominante: dos 615 arquivos que falam com `supabase.from/.rpc/functions.invoke`, 450 são hooks, 6 services, 8 lib.
- Módulos de regra compartilhados com as edge functions: `src/lib/date.ts:11-19`, `src/lib/winloss/riskSeverity.ts`, `src/components/pipeline/motivoDePerda.ts` importam `supabase/functions/_shared/*`.
- 100% dos nomes literais em `.from('x')`/`.rpc('x')` existem no `types.ts` gerado (437 tabelas, 40 views, 359 funções): nenhum contrato quebrado por nome.
- 27 ADRs (eram 8).

**Evidências (−)**
- **Os dois gates de arquitetura não rodam em lugar nenhum.** `check:data-layer` e `check:domain-boundaries` existem em `package.json:39,44`, mas nenhum workflow os chama (`grep -n "check:data-layer\|check-data-layer" .github/workflows/*.yml` = 0); só há entrada "manual" em `scripts/automation.config.json:164,180`. A ADR-010 afirma o contrário ("todo `supabase.from` novo em componente quebra o ratchet no CI/local").
- **E já regrediram.** Reproduzindo a lógica dos scripts: 135 arquivos com acesso direto fora da camada, contra 131 na baseline, sendo **13 novos** (ex.: `src/components/settings/FollowUpTerritoryRules.tsx:56`, `src/components/admin/AdminSystemStatus.tsx:61`, `src/components/security/BlockedRegionsPanel.tsx:36`) e 9 entradas obsoletas; fronteiras: 97 arestas contra 67, **31 novas**. Os dois scripts sairiam com código 1 se executados.
- O gate de dados não cobre `functions.invoke`: 24 arquivos de componente/página chamam edge function direto.
- 150 arquivos de UI/contexto acessam o Supabase direto (126 componentes, 23 páginas, 1 contexto).
- Inversão de camada: 21 hooks e 1 service importam de `src/components/**` (ex.: `src/hooks/useQuotes.ts` → `src/components/quotes/rejeicaoDeOrcamento.ts`); 1 `lib` importa hook (`src/lib/reports/salesReportPdf.ts`).
- Camada de serviço continua pequena: 6 services contra 450 hooks com acesso direto. A ADR-010 legitima o hook como camada, então é escolha, não acidente.
- Três ADRs com número repetido (018, 019, 022): referência ambígua.
- `docs/ARCHITECTURE.md:11` e `README.md:55` dizem React 18; `package.json` usa React 19.3.
- Peso do domínio: `race`+`gamification`+`competitive` = 172 arquivos; `pipeline`+`clients`+`sales`+`activities` = 97.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| Serviço vestigial, hooks direto no Supabase | Parcial | ADR-010 define a regra; 150 arquivos de UI ainda fora dela e gate desligado |
| Dois design systems (`atoms/card` × `ui/card`) | Corrigido, com resíduo | `atoms/card.tsx` não existe; `atoms/` tem 6 arquivos e 8 importadores contra 1.180 de `ui/`. Resta `atoms/skeleton.tsx` × `ui/skeleton.tsx` |
| Gamificação maior que o CRM | Aberto | 172 × 97 arquivos |
| God components (1.065 / 985 / 929 linhas) | Corrigido nos três, há outros | `LeadScoringDashboard` 281, `RaceArena` 649, `Client360View` 119; hoje os maiores são `RaceCar.tsx` 939 e `Orcamentos.tsx` 870 |
| `index.css` 63 KB | Piorou | 79.306 bytes, 3.379 linhas |

**Gaps para 10/10:** gates bloqueando merge; baseline zerada; helpers fora de `components/`; ADRs com número único.

**Ações**
1. Em `pr-checks.yml`, job `lint-and-typecheck`: `- run: npm run check:data-layer` e `- run: npm run check:domain-boundaries`. Antes, migrar os 13 arquivos e 31 arestas (ou aceitar a baseline atual uma única vez, registrando no PR). *Aceite:* PR com `supabase.from` novo em componente falha.
2. Estender a expressão de `scripts/check-data-layer.mjs` para `functions\s*\.\s*invoke`. *Aceite:* 24 arquivos entram na baseline e o número só desce.
3. Mover os 21 helpers puros para `src/lib/<dominio>/` e subir `hooks-not-to-ui` de `warn` para `error` em `.dependency-cruiser.cjs`.

---

### 2. Autenticação: **5,0/10** (peso ×3; em 02/09: 5,0)

PKCE, inatividade, passkey real e tela de 2FA entraram desde setembro. A nota não sobe porque o 2FA é pulado pelo próprio fluxo, o bloqueio por tentativas só existe no navegador e o cadastro público estava aberto em 24/12.

#### Servidor e configuração

##### Evidências (+)
- PKCE explícito, `autoRefreshToken`: `src/integrations/supabase/client.ts:10-15`.
- `getUserClient` valida o token no servidor de Auth (`getUser(token)` + `role === "authenticated"`), não por decodificação local: `F/_shared/auth-client.ts:51-60`.
- Login pede TOTP quando AAL2 é exigido: `src/hooks/auth/useAuthForm.ts:117-131`. Cadastro via MFA nativo, QR gerado localmente (nenhuma ocorrência de `qrserver` em `src`): `src/hooks/useMFA.ts:113-134`.
- Passkeys com verificação criptográfica real (SimpleWebAuthn), challenge de uso único e RP ID decidido no servidor: `F/webauthn/index.ts:98-118,152-167,342-358`; `F/_shared/webauthn-helpers.ts:72-140`.
- Logout por inatividade de 30 min: `src/contexts/AuthContext.tsx:179-191`. "Encerrar outras" revoga no servidor (`scope: 'others'`): `src/hooks/useSessionManagement.ts:273-279`.
- Portão de IP pré-login no servidor: `F/ip-gate/index.ts`. Convite por admin existe: `F/admin-invite-user/index.ts:69-83`.
- Recuperação por admin amarra `requestId` aprovado ao e-mail e expira: `F/send-password-reset/index.ts:88-118`.

##### Evidências (−)
1. **[ALTO] O desafio de MFA é pulado pelo próprio front.** `signIn` dispara `SIGNED_IN`, `AuthContext.tsx:118-120` faz `setUser`, e o efeito de `useAuthForm.ts:51-53` (`if (user) navigate(redirectTo)`) sai da tela de login com sessão AAL1 antes de `setMfaRequired(true)` (linha 128). `ProtectedRoute.tsx:63-107` não confere AAL. **Não há nenhuma checagem de `aal` em `supabase/migrations`, `supabase/functions` ou RLS** (`grep -E "aal2|->>'aal'"` só acha `useAuthForm.ts:119`). Quem tem a senha entra sem o segundo fator. Não há teste de `useAuthForm`.
2. **[ALTO] Cadastro público.** `docs/qa/05-PROGRESSO.md:351` registra medição de 24/12/2026: `disable_signup: false`. O trigger dá `salesperson` a toda conta nova: `supabase/schema.sql:9708-9718`. É o primeiro elo da cadeia crítica da dimensão 3.
3. **[MÉDIO] Lockout e IP gate são contornáveis.** São consultados pelo navegador antes de `signInWithPassword` (`useAuthForm.ts:95-104`, `AuthContext.tsx:155-157`); chamada direta ao Auth ignora os dois. Não há Auth Hook (`password_verification_attempt`) em `config.toml`/migrations. Ambos falham aberto (`useLoginRateLimiter.ts:48-63`).
4. **[MÉDIO] Bloqueio de terceiros.** `record_failed_login_attempt` é executável por `anon` e aceita qualquer e-mail (`supabase/migrations/20260831130000_harden_public_access_and_privileged_rpcs.sql:229-289,355`); o status conta por e-mail e trava até 1 h (`20270252000000_...sql:128-156`). Um anônimo tranca a tela de login de um colega conhecido.
5. **[MÉDIO] MFA obrigatório desligado e parcial.** `security.mfa_enforced` nasce desligada; quando ligada só exige **ter** fator, não sessão AAL2: `src/hooks/auth/useMfaEnforcement.ts:15-23,47-58`.
6. **[MÉDIO] Passkey.** `requireUserVerification: false` (`F/webauthn/index.ts:249,347`): basta a posse. `login-options` responde diferente conforme o e-mail exista e tenha passkey, e devolve IDs de credencial (`:284-311`): enumeração, sem rate limit. Fora do `config.toml` (padrão `verify_jwt=true`) enquanto o front usa por padrão chave `sb_publishable_` (`src/integrations/supabase/env.ts:9-12`), que não é JWT: o login por passkey antes de haver sessão pode levar 401 no gateway. **NÃO VERIFICADO ao vivo.**
7. **[BAIXO]** Sessão em `localStorage` (`client.ts:11`), decisão registrada na ADR-009. `useUserRoles.ts:44-61` ainda transforma timeout em "sem papel" e `:94-101` ainda fabrica papel `salesperson`.
8. **[BAIXO]** Senha mínima de 8 sem outra regra no código (`src/pages/ResetPassword.tsx:20`); HIBP saiu do front e depende do painel. `supabase/config.toml` não tem seção `[auth]`; `config.staging.toml:15-20` tem `enable_signup = true`.
9. **[BAIXO]** Google via Lovable em app hospedado na Vercel (`src/integrations/lovable/index.ts:14-31`): funcionamento NÃO VERIFICADO.

##### Achado de 02/09 → hoje

| Achado de 02/09 | Estado | Evidência de hoje |
|---|---|---|
| MFA é código morto | **Parcial** | Ligado ao login, mas pulado (item 1). `MFAVerification.tsx` segue sem uso |
| QR TOTP para `api.qrserver.com` | **Corrigido** | `useMFA.ts:113-116`; grep zero |
| Sem PKCE | **Corrigido** | `client.ts:14` |
| Sessão em `localStorage` | **Aberto** (aceito na ADR-009) | `client.ts:11` |
| Logout sem invalidação global | **Corrigido / achado era impreciso** | `signOut()` sem escopo é `global` por padrão no supabase-js 2 (`package.json:115`); "outras" em `useSessionManagement.ts:278` |
| Timeout de papel vira "negado" | **Aberto** | `useUserRoles.ts:44-61,74-80` |
| Papel sintético no cliente | **Aberto** (só visual; RLS decide) | `useUserRoles.ts:94-101` |
| Config do Auth não auditável | **Aberto** | sem `[auth]` em `config.toml`; checklist em `docs/AUTH_CONFIG.md` |

##### Gaps para 10/10
AAL2 cobrado no servidor; cadastro fechado; lockout no Auth Hook; config de Auth versionada; passkey com verificação de usuário; teste do fluxo de login.

##### Ações
1. **Corrigir o MFA** (`useAuthForm.ts`, `ProtectedRoute.tsx`): só navegar quando `currentLevel === nextLevel`; `ProtectedRoute` manda para `/auth` se `nextLevel === 'aal2' && currentLevel === 'aal1'`. No banco, policy restritiva nas tabelas sensíveis:
   ```sql
   CREATE POLICY exige_aal2 ON public.commissions AS RESTRICTIVE TO authenticated
   USING ((auth.jwt()->>'aal') = 'aal2'
          OR NOT EXISTS (SELECT 1 FROM auth.mfa_factors f
                         WHERE f.user_id = auth.uid() AND f.status = 'verified'));
   ```
   (`authenticated` não lê `auth.mfa_factors`: usar função `SECURITY DEFINER`.) *Aceite:* com TOTP ativo, sessão AAL1 não abre rota protegida nem lê a tabela; teste unitário cobre a corrida.
2. **Fechar o cadastro** (`disable_signup: true`) agora que `admin-invite-user` existe. *Aceite:* `/auth/v1/settings` devolve `true`.
3. **Mover lockout e IP para o Auth Hook** de verificação de senha e tirar o `EXECUTE` de `anon` em `record_failed_login_attempt`. *Aceite:* 6ª tentativa direta em `/auth/v1/token` é recusada.
4. Passkey: `requireUserVerification: true`, resposta uniforme em `login-options`, rate limit, e `[functions.webauthn] verify_jwt = false` após testar.

#### Frontend

**Evidências (+)**
- `flowType: 'pkce'`, `autoRefreshToken`, `persistSession` (`src/integrations/supabase/client.ts:10-17`).
- Fluxo de MFA nativo existe e está ligado: cadastro TOTP com QR gerado localmente (`src/components/security/MFATotpTab.tsx:31-43`), rota acessível a todos (`src/pages/Configuracoes.tsx:327-329`), desafio no login (`useAuthForm.ts:117-131`).
- Passkey com verificação no servidor (`src/hooks/useWebAuthn.ts:170-262`).
- Bloqueio por tentativas via RPC, mesmo limiar do banco (`src/hooks/useLoginRateLimiter.ts:44`); logout por 30 min de inatividade com aviso (`AuthContext.tsx:179`); "encerrar outras sessões" revoga de fato (`useSessionManagement.ts:278`).
- `signOut()` sem escopo usa o padrão `global` do supabase-js, que revoga as sessões do usuário (padrão da biblioteca, não conferido em execução).

**Evidências (−)**
- **CONFIRMADO: o segundo fator é contornado pelo próprio fluxo de login.** `signIn` emite a sessão AAL1; `AuthContext.tsx:115-119` publica `user`; o efeito de `useAuthForm.ts:51-53` navega para dentro do app assim que `user` existe. O desafio só é montado depois, em `:118-129`, numa tela que já saiu. Mesmo que a tela ficasse, `ProtectedRoute.tsx:69` só testa `!user`: basta abrir qualquer URL. Nenhum ponto de `src/` além de `useAuthForm.ts:118` consulta o nível de garantia (`rg "aal2|getAuthenticatorAssuranceLevel" src`).
- **Falha aberta no desafio:** se `listFactors()` ou `challenge()` falhar, o código cai em `:133-135`, registra login bem-sucedido e navega.
- `useMfaEnforcement` (flag `security.mfa_enforced`, desligada por padrão) verifica se o usuário **tem** fator, não se o usou nesta sessão (`src/hooks/auth/useMfaEnforcement.ts:65-73`). Ligar a flag não exige o código no login.
- **Qualquer falha de rede ou RPC derruba a sessão.** `validateSession` devolve `{ valid: false, semSessao: false }` no `catch` (`src/hooks/useSessionManagement.ts:217-221`) e o chamador interpreta como expirada e faz `signOut()` (`:308-313`). Roda ao montar cada `ProtectedRoute` e a cada 5 min. O comentário de `SessionIdleGuard.tsx` promete checagem a cada 60 s; o intervalo real é 5 min (`:27`).
- **Três dos quatro caminhos de logout local não limpam dados.** `caches.delete('api-cache')` e o recarregamento só existem em `AuthContext.tsx:163-175`; `useSessionManagement.ts:239,312,324` chamam `supabase.auth.signOut()` direto. Não há `queryClient.clear()` em `src/` (0 ocorrências), e há chaves de cache sem o id do usuário (`['funnel-chart-real']`, `useFunnelStatusCounts.ts:22`). Em máquina compartilhada, o usuário seguinte pode ver dados do anterior na mesma aba.
- Dois controles de inatividade paralelos, com relógios diferentes: `useIdleTimeout` (memória, por aba) e `useSessionManagement` (localStorage). Rotas com guard aninhado montam `SessionIdleGuard` duas vezes.
- O resultado de `signOut()` nunca é verificado (`AuthContext.tsx:164`): sem rede, a sessão pode continuar no `localStorage` (comportamento da biblioteca a conferir).
- Sessão em `localStorage` (risco aceito e registrado na ADR-009).
- `ResetPassword.tsx:122` informa mínimo de 6 caracteres; o esquema exige 8 (`:20`). A tela aceita qualquer sessão válida, não só a de recuperação (`:31-39`).
- Verificação de senha vazada no cliente foi removida (`password-strength.tsx` não existe mais); passou a depender do painel do Supabase Auth (`src/lib/auth/passwordErrorMessages.ts:5`).
- Bloqueio de IP e de tentativas é decidido no cliente e falha aberto (`AuthContext.tsx:153`, `useLoginRateLimiter.ts:60-63`): vale como aviso, não como controle.
- Login Google depende de `@lovable.dev/cloud-auth-js` (`src/integrations/lovable/index.ts:3`), com hospedagem na Vercel: funcionamento não verificável aqui; `docs/estado/08_ADMIN_SEGURANCA.md:104` registra zero logins OAuth.
- Nenhum teste unitário de `useAuthForm` nem de `ProtectedRoute`.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| MFA é código morto | Parcial | Ligado à tela e ao login, mas contornável |
| QR do TOTP iria para site de terceiro | Corrigido | `MFATotpTab.tsx:31-43` |
| Sem PKCE | Corrigido | `client.ts:15` |
| Sessão em `localStorage` | Aberto (aceito) | `client.ts:12`; ADR-009 |
| Logout sem invalidação global | Reavaliado | Padrão da biblioteca é global; faltam limpeza de cache e checagem de erro |
| Timeout de papel vira "acesso negado" | Aberto | `useUserRoles.ts:53-59` |
| Papel `salesperson` sintético | Aberto | `useUserRoles.ts:82-102` |

**Gaps para 10/10:** AAL2 exigido no cliente e no banco; erro de rede distinto de sessão inválida; um único caminho de logout; testes do fluxo.

**Ações**
1. Estado de AAL no `AuthContext` e guard no `ProtectedRoute` (arquivos: `AuthContext.tsx`, `ProtectedRoute.tsx`, `useAuthForm.ts`):
```tsx
// useAuthForm.ts:51 — só navega quando não há segundo fator pendente
useEffect(() => {
  if (user && aal.ready && !aal.needsStepUp) navigate(redirectTo, { replace: true });
}, [user, aal, navigate, redirectTo]);
// ProtectedRoute.tsx, logo após o teste de !user
if (aal.needsStepUp) return <Navigate to="/auth?mfa=1" replace state={{ from: location }} />;
// needsStepUp = currentLevel === 'aal1' && nextLevel === 'aal2'
```
   Trocar a queda silenciosa de `:122-132` por erro visível. A garantia real exige policy no banco com `(auth.jwt()->>'aal') = 'aal2'` para quem tem fator (blocos anterior e da dimensão 3). *Aceite:* E2E com usuário com TOTP: após a senha, abrir `/dashboard` leva ao desafio.
2. `validateSession`: devolver `{ valid: null, erro: true }` no `catch` e não deslogar nesse caso. *Aceite:* teste com RPC rejeitada não chama `signOut`.
3. Função única `encerrarSessao()` (signOut, `queryClient.clear()`, `caches.delete`, redirecionar) usada pelos quatro pontos; proibir `supabase.auth.signOut(` fora dela por regra de lint.
4. Corrigir o texto de `ResetPassword.tsx:122`.

---

### 3. Autorização: **5,5/10** (peso ×3; em 02/09: 5,5)

A base melhorou muito: RLS em 437 de 437 tabelas, zero escrita livre, anônimo quase sem acesso. O que segura a nota é o relatório público ler com `service_role`, qualquer logado poder apagar registros de segurança e permissões revogadas que voltaram.

**Conferido ao vivo (25/12)**

- As consultas 1 a 3 do anexo D confirmariam o banco; não foi possível executá-las (conector com 401).

#### Edge Functions

##### Evidências (+)
- Das 155 com service_role, só `csp-report`, `log-web-vitals` e `ip-gate` não autenticam ninguém, por desenho. As demais exigem usuário, papel, cron, assinatura ou token.
- 82 functions conferem papel no servidor; `external-db-bridge` restrita a admin/gestor com allowlist de tabela, coluna e RPC (`F/external-db-bridge/index.ts:82-171,225-244`).
- Padrão "RLS primeiro, service_role depois" em 12 functions de análise de ligação, ex.: `F/analyze-sentiment-timeline/index.ts:75`, `F/diarize-call-recording/index.ts:184`, `F/calculate-committee-coverage/index.ts:28-39`.
- Gates no CI: `check:service-role` (ratchet de 101 arquivos/112 ocorrências) e `check:superficie-edge` (`.github/workflows/pr-checks.yml:173,203`), além de `edge-surface-drift.yml`.

##### Evidências (−)
1. **[CRÍTICO] `report-embed-public` fura a RLS para qualquer usuário logado.**
   - `custom_reports`: qualquer autenticado cria o próprio relatório com `entity` e `config` livres (`supabase/schema.sql:31422`, grant em `:32755`).
   - `report_embed_tokens`: INSERT só exige `created_by = auth.uid()`; o cliente escolhe `token` e `allowed_origins` (`schema.sql:32105`, grant `:33161`). Não confere se o relatório é do usuário.
   - A function lê a entidade com **service_role e sem escopo do dono**: `F/report-embed-public/index.ts:183-187,267-293`, até 500 linhas por chamada, com filtros e ordenação (paginável por `id`/`created_at`).
   - Só 5 nomes de coluna são ocultos (`:36`). `clients.cnpj`, `company`, `total_value`, `lat/lng` e qualquer coluna de `sales` (margem, custo) passam quando pedidas em `cfg.columns` (`:255-261`).
   - `Origin` é cabeçalho forjável fora do navegador (`:97-100`).
   - A RLS de `clients`/`sales`/`accounts`/`activities` é por dono ou gestor (`schema.sql:31286-31290,32122-32143,31045,31059`), portanto há escalada real. **Com o cadastro público aberto, a cadeia começa em qualquer pessoa da internet.** A function não tem teste.
2. **[ALTO] IDOR em `calculate-deal-health`**: com `sale_id`, só confere se há usuário e roda `processOne` com service_role; devolve score e **sobrescreve** `deal_health_scores` de venda alheia (`:397-420`, escrita `:350`).
3. **[ALTO] IDOR em `email-composer-bulk`**: até 50 `sale_ids` lidos com service_role sem checar dono (`:40-68,185,202-203`); nome e e-mail do cliente voltam nos rascunhos do próprio usuário (`:222-242`).
4. **[MÉDIO] IDOR em `generate-coaching-actions`**: qualquer usuário gera ações para gravação de outro (`:69-79,100-104`).
5. **[MÉDIO] `sequence-enroll`**: valida a sequência, mas não os contatos, nem limita a quantidade (`:39,74-91`). Inscreve cliente de outro vendedor em cadência que dispara mensagens.
6. **[MÉDIO] `ranking-api`**: token vinculado a equipe lista todos os vendedores com e-mail (`:93-107`), enquanto `user/:id` e pontuação respeitam a equipe. `user/create` também não respeita (`:133-161`).
7. **[MÉDIO] Um único segredo para todos os crons** (`coaching_cron_secret`, texto em `_internal_secrets`), aceito por 55 functions. Vazou, todas executam.
8. **[BAIXO] `workflow-executor` / `execute-workflow`**: qualquer usuário executa qualquer workflow ativo com payload livre (`F/workflow-executor/index.ts:53-66`, `F/execute-workflow/index.ts:78-88`). O update da venda usa o cliente do usuário (mitigado).
9. **[BAIXO] `external-db-bridge`**: em `update`/`delete`, filtros que não sejam `eq` são descartados em silêncio (`:418-433`); a operação pode atingir mais linhas do que o pedido.
10. **[BAIXO] `extract-deal-stakeholders:39-43`**: cliente com chave de serviço **e** Authorization do usuário. Na prática vale o JWT do usuário, mas o padrão engana quem mantém.
11. SEC-08: 4 de ~50 migrações em canário (`docs/SEC-08_SERVICE_ROLE_AUDIT.md`).

##### Achado de 02/09 → hoje

| Achado | Estado | Evidência |
|---|---|---|
| 109/170 com service_role sem checar o chamador | **Corrigido na essência**; restam 4 casos de posse não conferida (2 a 5) e o embed | inventário no fim |
| `getUserClient` nas 20 mais sensíveis | **Corrigido** | 124 functions |
| Autorização por coluna inexistente | **Aberto** no embed | `report-embed-public:36` |
| `report-embed-public` com token validado só por tamanho | **Parcial**: header preferido, revogação, expiração, origem e limite persistente; o escopo de dados segue aberto | `:177,198-217` |
| RLS/policies permissivas, 8 tabelas sem RLS | Ver o bloco Banco, abaixo | 437 de 437 com RLS |

##### Ações
1. **Embed (P0, hoje)**: exigir gestor para criar token e escopar os dados pelo dono do relatório.
   ```sql
   DROP POLICY "Owners can create embed tokens" ON public.report_embed_tokens;
   CREATE POLICY "Gestor cria embed do proprio relatorio" ON public.report_embed_tokens
   FOR INSERT TO authenticated WITH CHECK (
     created_by = auth.uid() AND is_admin_or_manager(auth.uid())
     AND EXISTS (SELECT 1 FROM custom_reports r WHERE r.id = report_id));
   -- aplicar o mesmo critério ao WITH CHECK do UPDATE
   ```
   Na function: conferir no acesso se `created_by` ainda é gestor e trocar a lista de colunas ocultas por **allowlist** (`DEFAULT_VISIBLE_FIELDS`). *Aceite:* vendedor recebe 403 ao criar token; pedir `cnpj` devolve 400; teste Deno cobre os dois.
2. Nos IDORs, ler antes com o cliente do usuário:
   ```ts
   const { data: own } = await caller.client.from('sales').select('id').in('id', saleIds);
   if ((own?.length ?? 0) !== new Set(saleIds).size) return json({ error: 'forbidden' }, 403);
   ```
   *Aceite:* teste com dois vendedores devolve 403.
3. `ranking-api`: filtrar por equipe em `users` e bloquear `user/create` para token de equipe.
4. Segredo de cron por job, ou ao menos por grupo (leitura, envio externo, financeiro).

#### Banco

##### Evidências (+)
- **RLS em 437 de 437 tabelas** (`schema:30568-31005`). Só 2 com RLS e zero policy, ambas sem grant a `authenticated` (negação por padrão): `indicadores_360_chaves`, `report_embed_rate`.
- **Zero policy permissiva de escrita em `public`** para quem não é `service_role`. As 97 policies com `true` são: 85 SELECT `TO authenticated`, 11 de `service_role` e 1 ALL em `realtime.messages`.
- **`anon` quase zerado:** 2 grants em relações (INSERT em `error_logs`, `schema:32848`; SELECT em `salespeople_public`, `schema:33193`) e 8 funções. Existe um event trigger que revoga `anon` em toda DDL nova (`_revoga_anon_em_ddl`, `schema:11014`).
- **Ninguém promove o próprio papel:** `user_roles` só aceita escrita de `admin` (`schema:32374-32377`), é auditada por 2 gatilhos (`schema:30225`, `30324`), e `update_own_profile` só altera nome e avatar (`schema:29494`).
- **SECDEF sem `search_path`: 0** (eram 3). As 3 funções sem `search_path` são SECURITY INVOKER.
- Schema `private` com USAGE só para `service_role` (`schema:32499`): 67 funções internas fora do alcance da API.
- `authenticated` sem TRUNCATE, TRIGGER ou REFERENCES em qualquer tabela.
- Storage: as policies de `call-recordings`, `quote-pdfs`, `report-*` e `quote-approval-evidence` exigem dono ou gestão (`schema:32473-32494`).

##### Evidências (−)

**A1. [CRÍTICO] Qualquer usuário logado apaga os logs de segurança.** `fn_cleanup_stale_logs(_days)` (`schema:19388`) é SECDEF, não checa papel, não valida `_days` e tem `GRANT EXECUTE … TO authenticated` (`schema:33876`). Com `_days = 0` ela esvazia as 9 tabelas da lista que têm `created_at`, entre elas `login_attempts` (que alimenta o bloqueio de força bruta), `access_denied_logs`, `mfa_verification_attempts` e `error_logs`. A migration `mig/20260711153757:47` já tinha revogado `authenticated`; o grant voltou.

**A2. [ALTO] 83 funções SECDEF expostas a logados sem guarda detectável no corpo** (de 252 SECDEF públicas executáveis por anon/authenticated/PUBLIC; 24 são de gatilho). A maioria só lê. É um heurístico por regex: `pode_*` e `declare_step_winner`, por exemplo, são falsos positivos. As que escrevem ou expõem dado, lidas uma a uma:

| Função | Onde | Efeito para qualquer logado |
|---|---|---|
| `upsert_client_from_quote` | `schema:29653`, grant `34357` | Sobrescreve nome, telefone e empresa de **qualquer cliente** conhecendo o e-mail; fura a RLS de `clients`. Revogada em `mig/20260706160230:2` |
| `dequeue_call_recording_ingest_jobs` / `complete_…_job` | `schema:17406` / `16426` | Lê e consome a fila de gravações de ligação |
| `record_outbound_message` | `schema:25240` | Registra mensagem "enviada" em nome de qualquer `owner_id` |
| `cadencia_parar_por_motivo` | `schema:14121` | Encerra a cadência de outro vendedor |
| `refresh_session` | `schema:25616` | Renova a sessão de outra pessoa pelo id |
| `comercial_alcada_listar` | `schema:15777` | Lista a alçada de desconto de todos, com nome |
| `fn_commission_rate_for` / `…_for_salespeople` | `schema:19484` / `19495` | Lê o percentual de comissão de qualquer colega |
| `is_mfa_enabled(uuid)` | `schema:22837` | Informa se outra pessoa usa MFA |

**Causa raiz:** o default ACL do `postgres` concede EXECUTE a `authenticated` em toda função nova (`schema:39111`), e várias migrations revogam só de `PUBLIC`. Medido: **8** SECDEF cujo único GRANT declarado é a `service_role` estão vivas para logados; **7** têm como última ação declarada um REVOKE de `authenticated` e continuam executáveis.

**A3. [ALTO] Policies derrubadas por migration e ainda vivas.** Não achei migration que as recrie.

| Policy viva | Onde | Derrubada em | Efeito |
|---|---|---|---|
| INSERT em `client_portfolio` | `schema:31276` | `mig/20260830000002:194` | O vendedor se atribui qualquer `client_id` e passa a ler esse cliente (a RLS de `clients` libera pela carteira, `schema:31286`) |
| UPDATE em `client_portfolio` | `schema:31278` | `mig/20260827000001:18` | Mesmo efeito, trocando o `client_id` da linha |
| INSERT em `prize_wheel_spins` | `schema:31943` | `mig/20260830000001:192` | O vendedor grava giro premiado sem passar pela RPC |
| ALL `true` em `realtime.messages` | `schema:32471` | `mig/20260406194500:5` | Anula a policy "Scoped realtime subscriptions" (`schema:32472`), porque as permissivas se somam |

**A4. [ALTO] Leitura ampla entre colegas: 113 tabelas** abertas a qualquer logado (85 com `true` mais 28 com SELECT equivalente, como `auth.role() = 'authenticated'`). As que doem: `quote_items` (`schema:32020`, preço e desconto de **todos** os orçamentos, enquanto `quotes` é restrita), `external_seller_map` (`31600`, tem e-mail), `comercial_alcada_desconto` (`31322`), `executive_briefings` (`31581`), `webhook_inbound_log` (`32405`), `intent_audit_logs`, `competitors_pricing`, `price_protection_rules`. O próprio time já marcou `external_seller_map` como "corrigir" (`docs/qa/INVENTARIO-RLS-PERMISSIVAS.md`).

**A5. [ALTO] `race_leaderboard_view` provavelmente perdeu o `security_invoker`.** `mig/20261201103000:67` faz `CREATE OR REPLACE VIEW` sem a opção, o que zera `reloptions`; nada depois a repõe. Se confirmado, a view roda como dono e ignora a RLS de `sales`. É o mesmo tipo de regressão corrigido em `mig/20261220231500`. `hardening_catalogo_assertions.sql` só vigia 9 das 39 views. NÃO VERIFICADO no banco vivo: consulta 3 do anexo D.

**A6. [MÉDIO] Autorização por coluna: inexistente no que foi medido.** O vendedor tem UPDATE em todas as colunas da própria venda (`schema:32133`, grant `33175`), inclusive `amount`, `closer_id`, `unit_cost`. Gestor altera `salespeople.commission_rate` e `auth_user_id` (`schema:32160`), inclusive na própria linha.

**A7. [MÉDIO] Sem segregação em comissão.** `transition_commission_status` (`schema:28665`) aceita qualquer admin/gestor, sem impedir que aprove e pague a **própria** comissão.

**A8. [MÉDIO]** Default ACL de `supabase_admin` ainda concede tudo, com TRUNCATE, a `anon` e `authenticated` em tabela futura (`schema:39126-39127`). Aberto desde 02/09; depende do suporte Supabase. O event trigger mitiga.

**A9. [BAIXO]** 9 policies comparam `salesperson_id` com `auth.uid()`, que são ids de entidades diferentes (ex.: `schema:32141`, `31117`, `32420`): nunca liberam o que o nome promete. 112 das 149 policies de UPDATE não têm `WITH CHECK` explícito (o Postgres reaproveita o USING). 379 policies não têm `TO` (valem para `public`), mas todas dependem de `auth.*` ou de helper.

##### Achados de 02/09 → hoje

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| 431 permissivas históricas, 222 de escrita, vigência desconhecida | **Corrigido** (escrita); **parcial** (leitura) | 0 de escrita fora de `service_role`; 113 tabelas com leitura livre |
| 8 tabelas sem RLS, com `security_events` | **Corrigido** | 437/437 |
| Sem autorização por coluna | **Aberto** | A6 |
| Default ACL do `supabase_admin` com TRUNCATE | **Aberto**, mitigado | `schema:39126-39127`, `11014` |
| 3 SECDEF sem `search_path` | **Corrigido** | 0 |
| 109 edges com `service_role` sem checar quem chama | **Corrigido na essência** | ver o bloco Edge Functions, acima |

##### Gaps para 10/10
Fechar A1 a A3; trocar o default ACL; matriz de papéis testada para as 4 funções de `app_role`; decidir tabela a tabela a leitura livre; coluna sensível restrita; `security_invoker` conferido nas 39 views.

##### Ações corretivas

```sql
-- <versao>_fecha_execute_e_policies_ressuscitadas.sql
-- 1. RPCs de sistema: só service_role
REVOKE EXECUTE ON FUNCTION
  public.fn_cleanup_stale_logs(integer),
  public.upsert_client_from_quote(text,text,text,text),
  public.dequeue_call_recording_ingest_jobs(integer,text),
  public.complete_call_recording_ingest_job(uuid,boolean,text),
  public.fn_gc_call_recording_ingest_jobs(),
  public.backfill_orders_conversion_seq(),
  public.fn_marcar_dados_de_teste_existentes()
FROM PUBLIC, anon, authenticated;

-- 2. Causa raiz: função nova nasce fechada
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM authenticated;

-- 3. Policies que já tinham sido derrubadas
DROP POLICY IF EXISTS "Users can insert own client_portfolio" ON public.client_portfolio;
DROP POLICY IF EXISTS "Insert own spins" ON public.prize_wheel_spins;
DROP POLICY IF EXISTS "Authenticated users can use realtime" ON realtime.messages;

-- 4. View volta a obedecer a RLS de quem consulta
ALTER VIEW public.race_leaderboard_view SET (security_invoker = true);
```

- **Cuidado 1:** `useClientPortfolio.ts:93` faz UPDATE direto (soft delete). Migre-o para RPC antes de derrubar a policy de UPDATE, ou trave a troca de `client_id`/`salesperson_id` por gatilho.
- **Cuidado 2:** com `security_invoker`, o vendedor só verá as próprias vendas no placar da corrida. Se o placar deve ser público ao time, exponha uma RPC que devolva só os agregados.
- **Cuidado 3:** depois do item 2, toda RPC nova precisa de `GRANT … TO authenticated` explícito. Acrescente essa regra a `scripts/check-migrations.mjs`.
- `quote_items`: SELECT com o mesmo `EXISTS` já usado no INSERT (`schema:32012`).
- Arquivos: a migration, `scripts/check-migrations.mjs`, `supabase/tests/hardening_catalogo_assertions.sql`.
- **Aceite:** consulta 1 do anexo D vazia para as listadas; chamada como vendedor devolve `42501`; o teste de hardening cobre as 39 views e falha se uma policy derrubada reaparecer.

#### Frontend

**Evidências (+)**
- Rota curinga `/*` inteira sob `ProtectedRoute` (`AppRoutes.tsx:267-271`). Contagem por guard: 26 rotas só admin, 68 admin/gestor, 2 regra comercial, 1 aprovador comercial, demais autenticadas. Todas as rotas `/admin*` têm guard de papel.
- Públicas apenas `/auth`, `/reset-password`, `/embed/report/:token` e `/race-arena/spectator/:seasonId` (esta sem permissão para anônimo no banco, segundo `src/lib/raceSpectator.ts:12-20`).
- Precedência de papéis explícita e fechada para papel desconhecido (`useUserRoles.ts:23-42`), com teste. Negações gravadas em `access_denied_logs` (`ProtectedRoute.tsx:43-61`).
- `VendedorDashboard` compara o id da URL com o cadastro próprio (`src/lib/vendedorAcesso.ts`).

**Evidências (−)**
- **A matriz de permissões configurável não controla nada no front.** `hasPermission`, `hasAnyPermission`, `hasAllPermissions` e `canAccess` (`src/hooks/usePermissions.ts:73-89`) não têm nenhum consumidor; os três usos do hook leem só `isAdmin`/`isManager` (`RegistrarAprovacaoDialog.tsx:185`, `BriefingHub.tsx:22`, `DominiosLiberadosPanel.tsx:71`). O admin marca e desmarca em Configurações > Permissões sem efeito na interface. No banco, a tabela `role_permissions` só é lida por `get_user_permissions()` (`supabase/schema.sql:21965-21973`).
- **Falha transitória fica gravada por 30 min.** `useUserRoles.ts:105-110` engole o erro e devolve `null`; o timeout de 8 s também (`:53-59`). Como não lança, não há nova tentativa, e o `null` é servido com `staleTime` de 30 min (`src/config/queryOptions.ts:11-15`). Um gestor com rede lenta recebe "acesso negado" até recarregar, e o log registra negação falsa.
- `usePermissions.ts:35-41` ainda escolhe papel com `.order('role').limit(1)`, o defeito já corrigido em `useUserRoles`. O enum está na ordem admin, manager, salesperson, coordenador_comercial (`types.ts:28830`): quem é vendedor **e** coordenador recebe `salesperson`.
- `coordenador_comercial` não existe em `src/config/role-permissions.json` nem no tipo `Role` (`usePermissions.ts:8`).
- Papel em dois eixos: `user_roles.role` e `salespeople.role` (`useUserRoles.ts:166-170`).
- Privilégio por e-mail fixo no código (`src/components/auth/DevOnly.tsx:9`); alcança só um painel de diagnóstico.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| Guards de rota (17 admin, 64 gestor) | Ampliado | 26 e 68, mais 3 do papel comercial |
| Sem autorização por campo | Parcial no front | Há `salespeople_public`, mas `useTeams.ts:169`, `biService.ts:40` e `useGoalsDashboard.ts:64` ainda leem `email`/`commission_rate` de `salespeople`; a barreira é a RLS |

**Gaps para 10/10:** uma só fonte de papel; matriz com efeito ou fora da tela; erro distinto de negação; teste de guard por papel.

**Ações**
1. `useUserRoles`: lançar erro em falha/timeout, expor `roleError`, e o `ProtectedRoute` mostrar "não foi possível verificar seu acesso" com botão de tentar de novo, sem gravar negação. Papel nulo com `staleTime: 0`.
2. `usePermissions` passar a usar `pickHighestRole`. *Aceite:* teste com duas linhas de papel.
3. Decidir a matriz: ligar `canAccess` às ações de clientes, vendas e relatórios **e** às policies, ou tirar a aba. *Aceite:* desmarcar "clients:delete" esconde o botão e o banco recusa.

---

### 4. Banco de dados: **7,0/10** (peso ×2; em 02/09: 7,0)

Modelagem, nomes, chaves e tipos estão bons, e há restauração diária. Não sobe porque a restauração perde privilégios, a migration não é atômica e a deriva de conteúdo entre repositório e produção passa sem alarme.

**Conferido ao vivo (25/12)**

- Há versões de migration repetidas entre PRs abertas: `20270281000000` (#1796 e #1751) e `20270279000000` (#1796 e #1781). Quem entrar depois precisa renumerar, senão a segunda será tratada como já aplicada.

##### Inventário (estado final)

| Item | Total |
|---|---|
| Tabelas em `public` / colunas | 437 / 4.404 |
| Views / materialized views | 39 / 1 (`mv_competitive_ranking`) |
| Funções | 562 (495 em `public`, 67 em `private`); 443 SECDEF |
| Gatilhos | 352, em 219 tabelas |
| Enums / extensões / sequences | 25 / 8 / 4 |
| Índices avulsos | 932 (919 btree, 10 gin, 2 brin, 1 hnsw), 42 únicos |
| Constraints | 357 CHECK, 137 UNIQUE; 7 CHECK e 3 FK `NOT VALID` |
| FKs | 455: 276 CASCADE, 151 SET NULL, 18 RESTRICT, 10 sem ON DELETE |
| Crons | 68 ativos em 07/12 (`banco.json`); migrations posteriores mudam a lista |
| Buckets criados em migration | 7 |

##### Evidências (+)
- Toda tabela tem chave primária. Nomes em `snake_case`.
- **Dinheiro em NUMERIC**, sem exceção encontrada; os 12 `double precision` são coordenada, score e telemetria. **Nenhum `timestamp without time zone`** em coluna.
- FKs quase todas com ON DELETE explícito, e 18 RESTRICT onde antes havia zero.
- As 962 migrations seguem 14 dígitos, sem versão repetida. O gate `check-migrations.mjs` cobra versão crescente, RLS em tabela nova, ausência de JWT/URL literal, DELETE/TRUNCATE sem escopo e colisão com PR aberta.
- **Backup diário com restauração real todo dia** num Postgres descartável (`db-backup.yml`), dump cifrado (AES-256) e falha em voz alta.
- 4.670 comentários SQL; 421 tabelas comentadas.
- `seed.sql` com dados sintéticos: domínios `.test`, nenhum dado de pessoa real identificado.

##### Evidências (−)

**B1. [CRÍTICO] Restaurar pelo `schema.sql` abre as funções ao público.** O gerador lista em "REVOKE EXECUTE DE PUBLIC" as funções que **têm** PUBLIC em produção (`generate-schema-sql.py`, seção 13), ou seja, ao contrário. Numa base nova, toda função nasce com EXECUTE para PUBLIC, e o arquivo só revoga 29. Resultado: **533 funções executáveis por PUBLIC, 377 delas SECDEF em `public`**, alcançáveis por `anon`. Somem também o `security_invoker` das views e o event trigger. O arquivo se declara "a rede de segurança do schema" (`schema:11-12`).

**B2. [ALTO] O dump diário também não traz os privilégios.** `pg_dump … --no-privileges` descarta todos os GRANT/REVOKE. O drill mede tabelas, policies e funções, não grants, e com pisos frouxos (≥50 tabelas, ≥1 policy). Um retorno real exigiria reconstruir 1.883 grants, a partir de um arquivo com o defeito B1. Retenção: 7 dias em artifact; S3 só se os 4 valores AWS existirem, e eles não existem (ao vivo). PITR não contratado (`docs/DR_PLAN.md §1`).

**B3. [ALTO] `apply-migration.yml` não aplica em transação.** O `psql -v ON_ERROR_STOP=1 -f` não usa `--single-transaction`, e só 17 das 962 migrations abrem `BEGIN`. Falha no meio deixa DDL pela metade, sem registro no ledger.

**B4. [ALTO] Deriva entre migrations e produção em funções críticas.** Detalhe na dimensão 11 (L1, L2).

**B5. [MÉDIO] Versões no futuro: 67 migrations acima de `20261225235959`, até `20270292`.** O gate exige versão maior que todas as da base (`check-migrations.mjs`, regra 4); quando uma data futura entrou, todas as seguintes tiveram de ir além. A inferência é minha, a partir da regra. Efeito: o número deixou de ser data, e `20270292` nem é data válida.

**B6. [MÉDIO] As migrations não reconstroem o banco.** Declarado no próprio cabeçalho (`schema:8-12`). O ledger tem 325 versões legadas aceitas sem arquivo correspondente (`legacy-ledger-versions.txt`), das quais 9 têm arquivo. `migrations-drift.yml` compara só **números de versão**, nunca conteúdo: por isso B4 passa verde. Sem `SUPABASE_ACCESS_TOKEN` ele sai com sucesso.

**B7. [MÉDIO] Sem reversão.** Zero migrations "down"; 64 mencionam rollback em comentário. `docs/ROLLBACK.md` trata do frontend.

**B8. [MÉDIO] `sales` tem 40 gatilhos** (37 em UPDATE, 31 em INSERT). Todo UPDATE dispara 16 sem filtro de coluna. Um deles faz `REFRESH MATERIALIZED VIEW CONCURRENTLY` a cada comando de escrita, dentro da transação da venda (`schema:30438` → `10244` → `10195`). Dois recalculam as mesmas apostas; `update_product_stock` é casca vazia (`schema:29579`).

**B9. [MÉDIO] CASCADE perigoso.** `commissions` some junto com a venda (`schema:6100`) e com o vendedor (`schema:6101`). São 69 CASCADE a partir de `salespeople` e 41 a partir de `sales`. A policy "Users can delete own salesperson record" (`schema:32162`) deixa o vendedor apagar o próprio cadastro, levando as comissões, se nenhuma das 4 FKs RESTRICT (`achievements`, `activity_goals`, `comercial_alcada_desconto`, `sales_goals`) segurar.

**B10. [MÉDIO] RLS sem initplan:** 876 policies chamam `auth.uid()` direto e 6 usam `(select auth.uid())`. Custo por linha em tabela grande.

**B11. [BAIXO]** 24 FKs sem índice pleno, entre elas `commissions.pedido_id` (`6098`) e `commission_rules.salesperson_id` (`6097`); `orders.quote_id` tem índice único parcial (`8426`). 141 de 257 colunas tipo status/tipo/papel em `text` não têm CHECK. 272 das 416 tabelas estavam vazias em 07/12 e 30 eram órfãs. 9 tabelas de auditoria. 2.835 dos 4.116 comentários de coluna são gerados por molde e não dizem nada além do tipo; 443 das 562 funções não têm comentário. `docs/DATA_DICTIONARY.md` fala em 393 tabelas (são 437).

**B12. [MÉDIO] Retenção.** Partição: nenhuma, por decisão registrada em `docs/DATA_RETENTION.md`; aceitável no volume atual (maior tabela: `audit_logs`, 251 MB em 07/12). Porém, a regra do dono ("nada é apagado") desagendou 3 rotinas (`mig/20261230160000`), e `audit_logs` já é metade do banco. E **`purge_old_telemetry` em produção não é a versão dessa migration**: apaga 8 tabelas, aceita 1 dia e não grava em `maintenance_log` (`schema:24761`).

**B13. [BAIXO] Segredos.** Cinco migrations têm JWT literal, todos com papel `anon`, de projetos **não oficiais**, validade 2035/2036: `mig/20260418124334:56`, `20260512213243:74`, `20260512214007:37`, `20260726202421:15`, `20260726202545:12`. Nenhum em `schema.sql` nem no seed. `seed.sql:13` traz senha de teste local em comentário. Dado pessoal em migration: sim, 3 linhas com e-mail do domínio da empresa (`mig/20260522130044:6`, `:18`, `:32`). Em texto puro no banco: `api_tokens.token` (`schema:408`), `webhooks.secret` (`5146`), `_internal_secrets.value`.

Pooling: não há seção `[db]` em `config.toml`; o staging declara Postgres 15 (`config.staging.toml`) e a produção é 17. Pooler efetivo: NÃO AUDITÁVEL estaticamente.

##### Achados de 02/09 → hoje

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| 15 migrations fora do padrão | **Corrigido** | 962/962 com 14 dígitos |
| Forward-only, sem down | **Aberto** | B7 |
| 223 FKs sem ON DELETE; 0 RESTRICT | **Corrigido** em quase tudo | 10 sem; 18 RESTRICT |
| `audit_log` com 4 definições, 11 tabelas | **Parcial** | 1 definição viva; ainda 9 tabelas, com `audit_log` e `audit_logs` |
| 8 funções órfãs sobre `deals`/`public.users` | **Corrigido** | parser: nenhuma função cita relação inexistente |
| 2 `.ts` dentro de `migrations/` | **Corrigido** | estão em `tests/migrations/` |
| Backup sem teste de restore | **Corrigido com ressalva** | drill diário; ver B2 |
| JWTs em migrations | **Aberto** no histórico | B13 |

##### Ações corretivas
1. **Consertar o gerador (B1).** Emitir, antes dos GRANT:
```python
A("REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public, private FROM PUBLIC, anon, authenticated;\n")
A("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;\n")
```
   depois `GRANT … TO PUBLIC` só para as 29 que o têm; incluir `WITH (security_invoker=…)` a partir de `c.reloptions`, `attacl`, event triggers, `cron.job` (sem o comando, se houver segredo) e buckets. **Aceite:** aplicar num Postgres vazio e comparar `proacl`, `relacl` e `reloptions` com a produção: diferença zero.
2. **Backup (B2):** tirar `--no-privileges`; o drill mede grants e exige ≥95% da referência. **Aceite:** o drill falha quando os grants faltam.
3. **`apply-migration.yml` (B3):** `--single-transaction` e gravação no ledger no mesmo comando, com exceção marcada para `CONCURRENTLY`. **Aceite:** migration com erro na última linha não deixa objeto.
4. **Drift de conteúdo (B4, B6):** job diário que compara o corpo das funções e as policies do vivo com a última migration (como feito nesta auditoria). **Aceite:** as divergências de L1/L2 reprovam o job.
5. **FKs financeiras (B9):**
```sql
ALTER TABLE public.commissions
  DROP CONSTRAINT commissions_sale_id_fkey,
  ADD CONSTRAINT commissions_sale_id_fkey FOREIGN KEY (sale_id)
    REFERENCES public.sales(id) ON DELETE RESTRICT NOT VALID,
  DROP CONSTRAINT commissions_salesperson_id_fkey,
  ADD CONSTRAINT commissions_salesperson_id_fkey FOREIGN KEY (salesperson_id)
    REFERENCES public.salespeople(id) ON DELETE RESTRICT NOT VALID;
DROP POLICY IF EXISTS "Users can delete own salesperson record" ON public.salespeople;
CREATE INDEX IF NOT EXISTS idx_commissions_pedido_id ON public.commissions (pedido_id);
```
   Depois `VALIDATE CONSTRAINT` em migration própria.
6. **Gatilhos de `sales` (B8):** remover `tr_update_product_stock`; restringir por coluna; trocar o refresh síncrono por fila ou cron.

---

### 5. CI/CD: **6,5/10** (peso ×1; em 02/09: 5,5)

Gate forte, actions 100% fixadas por SHA e `main` protegida de fato. Pesam DDL sem transação nem aprovação, testes de SQL e E2E fora do gate, alerta sem destino e publicação bloqueada por horas sem aviso.

**Conferido ao vivo (25/12)**

- Proteção da `main` confirmada pela API: ruleset ativo, "CI Gate" obrigatório, 0 aprovações, sem exceções, e proteção clássica com `enforce_admins: true` (o documento `docs/agentes/github-ci.md` diz `false`).
- O ambiente `Production` não tem aprovador.
- Os segredos `N8N_ALERT_WEBHOOK_URL` e `SLACK_CI_WEBHOOK_URL` **não existem**: o alerta de falha está mudo.
- Na `main`, "SQL Suites" e "Migrations Drift" estão vermelhos e não impedem merge.
- O PR Checks inteiro leva cerca de 28 minutos.

##### Evidências (+)
- **Um gate canônico.** `wf/pr-checks.yml` tem 17 jobs. O `CI Gate` (`:862-917`) exige `detect-changes`, `lint-and-typecheck`, `test`, `build`, `instrucoes-agentes`, `migrations-gate` e `deno-tests`, e reprova `cancelled` (só `success` e `skipped` passam).
- **`lint-and-typecheck` é denso** (`:103-211`): ESLint sem warnings, ratchet de complexidade, `tsc`, Prettier, ratchet estrito, scan de segredo, dependency-cruiser, pins, ratchet de `service_role`, superfície das edges e inventário de rotas.
- **100% das actions fixadas por SHA**: contagem por script em todos os 35 arquivos, e `scripts/ci/check-workflow-pins-resolvem.mjs` confere se o SHA corresponde à tag (`wf/pr-checks.yml:164-165`).
- **Nenhum `pull_request_target`** em uso. A remoção está documentada em `wf/dependabot-fix-lockfile.yml:6-20`.
- **Todos os 35 declaram `permissions:`** (34 no topo, 1 no job: `dependabot-fix-lockfile.yml:39`) e todos os jobs têm `timeout-minutes`.
- **Segurança**: CodeQL em push, PR e agenda com `security-extended` (`wf/codeql.yml:45-55`), `dependency-review` com `fail-on-severity: high` (`wf/dependency-review.yml:30-33`), `npm audit` em produção (`wf/pr-checks.yml:270-293`) e scan próprio de chaves no HEAD.
- **Dependabot maduro**: cooldown de 5 dias (`.github/dependabot.yml:6-9, 50-52`), grupos por família e automerge só com o Security Audit verde (`wf/dependabot-automerge.yml:44-74`).
- **Release semântica viva**: `release-please` com `1.20.0` em `package.json`, manifesto e CHANGELOG, e disparo explícito do deploy por tag (`wf/release-please.yml:44-59`).
- **Migrations passam por caminho único**: só arquivo mergeado na `main`, nome validado, ledger conferido e execução serializada e ordenada (`wf/apply-migration.yml:39-119`, `wf/auto-apply-migrations.yml:69-112`).
- **O deploy falha de verdade**: sem token ele reprova (`wf/deploy.yml:158-162`), e o health check pós-deploy reprova após 3 tentativas (`:226-242`).

##### Evidências (−)
1. **DDL em produção sem transação.** `wf/apply-migration.yml:107-109` e `:194-196` rodam `psql -v ON_ERROR_STOP=1 -f arquivo` sem `--single-transaction`. Se o 3º comando falhar, os 2 primeiros já ficaram gravados e a versão não entra no ledger (`:113-119`, passo separado), então a reexecução encontra o banco pela metade. Medição: das 293 migrations com versão ≥ 20261101, **243 têm mais de um comando e nenhum `BEGIN;`**. Nenhuma delas usa `CREATE INDEX CONCURRENTLY` nem `VACUUM`, portanto `--single-transaction` caberia.
2. **DDL em produção sem aprovação de ambiente.** `apply-migration.yml` não declara `environment:` e é disparado pelo merge (`wf/auto-apply-migrations.yml:86-87`). `AGENTS.md:59` diz que DDL espera o dono, mas isso depende só de disciplina. Já `deploy.yml:124` usa `environment: Production`.
3. **A lista de migrations bloqueadas não vale no caminho automático.** `scripts/db-audit/migrations-bloqueadas.txt` só é lida no job `apply-pending` (`wf/apply-migration.yml:167-189`). O job `apply` (`:44-125`), que é o usado no merge, a ignora. A lista está vazia hoje, então o risco é futuro (o próximo DROP).
4. **`dry_run` não testa SQL**: imprime `head -20` (`wf/apply-migration.yml:121-125`).
5. **Credenciais de produção em jobs de PR.**
   - `sql-tests` recebe `SUPABASE_DB_URL` no `env` do job (`wf/pr-checks.yml:484-486`) e executa scripts da própria branch (`:511-512`) contra o banco oficial, a cada PR com código.
   - A `service_role` vai ao tier live do Deno (`:468-472`).
   - `cron-monitoring.yml:41-44` põe a `service_role` no `env` do job inteiro em `pull_request`, o que inclui `deno install`. O próprio `pr-checks.yml:437-439` registra a correção desse mesmo erro.
   - PR de fork não recebe segredo (regra do GitHub), mas qualquer branch interna recebe, e quem escreve nelas são agentes de IA.
6. **E2E não roda em PR.** `wf/pr-checks.yml:577-597` restringe a `workflow_dispatch` desde 06/11/2026, com 12 falhas reais conhecidas (`:586-591`). `quote-to-sale-e2e.yml` também virou só manual em 24/12 (`:3-10`), porque gravava na base oficial (13.323 vendas de teste criadas e apagadas, `:52-56`). Desligar foi correto; falta o ambiente descartável.
7. **`sql-tests` e `gen-types-drift` fora do gate** (`:876-884`). As asserções de RLS e de dinheiro podem ficar vermelhas sem impedir o merge.
8. **k6 é um falso verde armado para falhar.** Sem `K6_TARGET_BASE_URL` sai com `exit 0` (`:557-568`). Com a variável definida **sempre falha**: `scripts/load/k6-smoke.js:27-30` exige `K6_ANON_KEY`, que o job não fornece (`:534-536`).
9. **Superfície pública só avisa, em 3 lugares**: `wf/pr-checks.yml:417-421` (`continue-on-error`), `wf/public-surface.yml:56-57` (`--warn`) e `wf/edge-surface-drift.yml:60-62` (padrão `warn`). Os três comentam que a promoção a bloqueio viria depois de uma semana.
10. **Alerta de falha incompleto e possivelmente mudo.**
    - `ci-failure-alert.yml:10-27` cobre 17 dos 35. Faltam, entre outros, `Auto Apply Migrations`, `Public Surface`, `Edge Surface Drift`, `types-sync`, o inventário semanal e o contexto.
    - Só reage a `failure` (`:77`), e job morto por timeout sai como `cancelled`.
    - Sem o webhook do N8N sai verde (`:93-96`). O do Slack consta como "ainda não criado" (`docs/SECRETS_ROTATION.md:68`). Ao vivo: nenhum dos dois secrets existe.
11. **Gates escritos que nenhum workflow chama** (grep em `wf/` e `.husky/`): `check:api-docs`, `check:data-layer`, `check:domain-boundaries`, `test:maintenance`, `scripts/deno-test-suite.test.mjs`, `scripts/maintenance/maintenance.unit.mjs`, e os 3 testes de `tests/migrations/` (só existe a task `test:migrations` em `deno.json:4`).
12. **Redundância.** Um PR de UI faz até 4 builds (`build`, `lighthouse`, `bundle-size`, `a11y-sweep`) e 7 `npm ci`. Em push na `main`, `wf/main.yml` repete lint, typecheck e build que `pr-checks.yml` já roda no mesmo commit.
13. **Edge functions só sobem em release ou disparo manual** (`wf/deploy.yml:33-43`), enquanto front e migration sobem no merge. Entre releases, a `main` e as functions publicadas podem divergir. O deploy percorre 190 functions em série (`:167-170`): a primeira falha interrompe e deixa a publicação pela metade.
14. **O passo que publica `APP_VERSION` está duplicado** (`wf/deploy.yml:136-150` e `:176-186`).
15. **Dependabot travado por desenho.** `dependabot-fix-lockfile.yml:49, 97` empurra com `GITHUB_TOKEN`, que não dispara workflow; o `CI Gate` não roda no novo head (`PENDENCIAS.md`, rodada 2026-12-01, item 5).
16. **PRs de robô liberam os próprios checks e entram por auto-merge** (`wf/types-sync.yml:267-313`, `wf/graphify-diario.yml:118-150`, `wf/inventario-estado-semanal.yml:116-168`). O escopo é restrito a arquivos gerados, mas não há olho humano.

##### Workflows `provisionar-*`
Os 6 são manuais, com `contents: read` e máscara de valor, e listam só nomes. Usam `SUPABASE_ACCESS_TOKEN`, um token de **conta**, não de projeto: `provisionar-secret-finance-credito.yml:54-57, 143-144` grava segredo também no projeto do Promo Finance. A única trava é digitar `APLICAR` (ou escolher na lista, em `provisionar-chaves-ligacao-pedido.yml`). Nenhum usa `environment` com aprovador. Se o segundo POST falhar, um lado fica com chave nova e o outro com a antiga (`:143-144`, sem reversão).

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| `main` sem proteção nem ruleset | **Corrigido** (ao vivo) | Ruleset ativo com `CI Gate`, mais 4 checks clássicos; vale para administradores; 0 aprovações |
| Falso verde em `cron-monitoring` | **Corrigido** | `wf/cron-monitoring.yml:61-73, 91-96` falha fora de PR |
| Falso verde em `quote-to-sale-e2e` | **Parcial** | Credencial parcial ou inválida reprova (`:131-133, 157-160`), mas só roda manualmente |
| `bun.lock` dessincronizado e 3 lockfiles | **Corrigido** | `bun.lock` e `bun.lockb` não existem mais |
| `tsgo` não declarado | **Corrigido** | `wf/qa-exhaustive.yml:41-42` usa `tsc` |
| `check-no-committed-service-role` sem workflow | **Corrigido** | `wf/pr-checks.yml:149-150` |
| `format:check` sem workflow | **Corrigido** | `wf/pr-checks.yml:141-142` |
| Sem `deno lint` no CI | **Corrigido** | `wf/pr-checks.yml:398-406`, com ratchet de tipos |
| 3 pipelines redundantes | **Parcial** | Consolidado em `pr-checks`; `main.yml` ainda repete |
| Sem notificação de falha | **Parcial** | `ci-failure-alert.yml` existe, cobre 17 de 35 e depende de secret |
| `generate-audit-pdf.yml` morto | **Corrigido** | Removido |
| Deploy sem gate, rollback não documentado | **Parcial** | `deploy.yml` com `environment`; `docs/DEPLOYMENT.md:97-104`. O front ainda vai direto pela Vercel |

##### Gaps para 10/10
Migration atômica e aprovada; testes contra banco descartável; E2E de volta ao PR; `sql-tests` no gate; edges publicadas no merge; alerta que comprovadamente chega.

##### Ações corretivas

**AC1. Migration atômica, com aprovação e respeitando a lista de bloqueio.** Arquivo: `wf/apply-migration.yml`.
```yaml
  apply:
    environment: Production          # exige "Required reviewers" em Settings
    steps:
      # ... após "Validar input"
      - name: Recusar versão bloqueada por procedimento
        run: |
          if grep -vE '^[[:space:]]*(#|$)' scripts/db-audit/migrations-bloqueadas.txt \
             | awk '{print $1}' | grep -qx "$version"; then
            echo "::error::$version está em migrations-bloqueadas.txt"; exit 1
          fi
      - name: Aplicar e registrar na mesma transação
        if: steps.check.outputs.applied == '0' && inputs.dry_run == false
        run: |
          psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 --single-transaction \
            -c "SELECT set_config('app.project_ref', current_database(), false)" \
            -f "$file" \
            -c "INSERT INTO supabase_migrations.schema_migrations (version, name)
                VALUES ('$version', '$(basename "$file" .sql)') ON CONFLICT (version) DO NOTHING"
```
Repetir no job `apply-pending`. As 17 migrations com `BEGIN;` próprio precisam de tratamento à parte, porque o `COMMIT` interno encerraria a transação externa.
Aceite: uma migration de teste com erro no 2º comando não deixa objeto criado nem linha no ledger.

**AC2. Trocar produção por Postgres descartável em `sql-tests`.** Arquivo: `wf/pr-checks.yml:478-521`. O próprio repo já usou esse método (`supabase/tests/sync_quote_status_oficial_assertions.sql:2-3`).
```yaml
  sql-tests:
    env:
      SUPABASE_DB_URL: postgresql://postgres:postgres@localhost:5432/postgres   # descartável
    steps:
      # checkout + node + psql
      - run: |
          docker run -d --name pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 supabase/postgres:17.6.1.171
          for _ in $(seq 1 45); do docker exec pg pg_isready -q && break; sleep 2; done
          psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/schema.sql
          for f in $(git diff --name-only --diff-filter=A "origin/$GITHUB_BASE_REF"...HEAD -- 'supabase/migrations/*.sql' | sort); do
            psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f "$f"
          done
      - run: scripts/run-sql-tests.sh all
```
Atenção: o `schema.sql` versionado já pode conter o efeito da migration da PR (`wf/pr-checks.yml:259-265` exige regenerá-lo), então use a versão da base. As sondas de estado real (`*_diagnostics.sql`) ficam em workflow manual.
Aceite: nenhum job disparado por `pull_request` referencia `secrets.SUPABASE_DB_URL` nem `SUPABASE_SERVICE_ROLE_KEY`, e `sql-tests` entra em `ci-gate.needs`.

**AC3. Corrigir ou remover o k6.** `wf/pr-checks.yml:534-536`: acrescentar `K6_ANON_KEY: ${{ secrets.VITE_SUPABASE_PUBLISHABLE_KEY }}`. Se não houver alvo, remover o job do PR em vez de deixá-lo verde.

**AC4. Publicar edges alteradas no merge.** Novo gatilho com `paths: supabase/functions/**`: publicar as pastas alteradas e, se `_shared/` mudar, todas. Continuar após falha individual e reprovar no fim com a lista.
Aceite: uma function alterada responde com o código novo sem esperar release.

**AC5. Alerta que chega.** Incluir os agendados e os que tocam produção que faltam (`Auto Apply Migrations`, `types-sync`, inventário, superfícies, contexto), tratar `timed_out` e `cancelled` em `main`, e trocar o `exit 0` sem webhook por `exit 1` em execução agendada.

**AC6.** Ligar `check:api-docs` em `lint-and-typecheck`; rodar `deno task test:migrations`; remover a duplicação de `main.yml`; reutilizar o `dist` do job `build` por artifact.

---

### 6. Data Integrity: **7,0/10** (peso ×3; em 02/09: 6,5)

Auditoria automática nas tabelas de dinheiro, dedupe persistente nos webhooks e conversão orçamento → venda atômica são ganhos reais. Pesam a venda excluída que continua nos números, o envio em massa sem reserva e falhas de comissão sem alarme.

#### Banco

##### Evidências (+)
- **Auditoria por gatilho nas tabelas de dinheiro:** `audit_log_row_change` cobre 14 tabelas, com `sales`, `quotes`, `orders`, `commissions`, `clients` e `user_roles`; 17 tabelas têm algum gatilho com "audit" no nome. Remove segredo e CPF do que grava (`audit_scrub`, `schema:12599`).
- **Conversão orçamento → venda atômica e idempotente:** `FOR UPDATE`, reuso do pedido, conferência de soma dos itens com tolerância de 0,02 e falha de auditoria registrada (`schema:19506`).
- **Idempotência por chave:** UNIQUE em `sales_outbox`, `credit_outbox`, `supply_outbox`, `winloss_webhook_outbox`; `outbox (tipo, chave_unica)`; `webhook_inbound_dedupe (correlation_key)`; `commissions (sale_id, salesperson_id)`; `orders (quote_id)`.
- `SKIP LOCKED` nas filas; 35 funções usam bloqueio explícito e 52 usam `ON CONFLICT`.
- Versão de linha com gatilho em `quotes` e `sales`, usada na edição de orçamento (`useQuotes.ts:262-263`).

##### Evidências (−)
- **I1. [ALTO] Soft delete furado nos números.** 9 tabelas têm `deleted_at`; **nenhuma policy** o filtra e **45 das 56 funções que leem `sales` não citam `deleted_at`**, além de 8 views (`bi_abc_vendas`, `bi_abc_janelas`, `revenue_forecast_view` e outras). Venda excluída pode seguir em indicador, ranking e previsão. A própria `mv_competitive_ranking` não filtra (`schema:7471`).
- **I2. [MÉDIO] Falha de dinheiro vira WARNING.** `tg_estorno_comissao_no_cancelamento` (`schema:27565`) e `tg_provisao_comissao_na_formalizacao` (`27849`) engolem qualquer erro: o pedido é cancelado e a comissão fica de pé, sem alerta. São 38 funções com `WHEN OTHERS`; 5 descartam o erro em silêncio (`auto_pause_enrollment` em dois schemas, `notify_critical_winloss_pattern`, `merge_clients`, `trigger_auto_coaching_on_recording`).
- **I3. [MÉDIO] Estoque só baixa em `won`/`closed`** (`schema:23264`), não em `completed`, que o sistema também trata como venda ganha. Sempre 1 unidade, sem olhar quantidade, e `GREATEST(0, …)` esconde venda sem estoque.
- **I4. [MÉDIO] `merge_clients`** (`schema:23529`) move 11 tabelas, mas não `quotes`, `orders`, `client_renewals`, `cs_tickets`. No DELETE do duplicado, `quotes`/`orders` ficam sem cliente (SET NULL) e as outras duas somem (CASCADE). Quebra também se o vendedor já tem os dois clientes na carteira (UNIQUE `schema:5575`).
- **I5. [MÉDIO] Versão otimista pela metade:** a coluna existe em `sales`, mas não achei escrita que a confira.
- **I6. [BAIXO] UTF-8 corrompido** em 7 mensagens de erro de `fn_convert_quote_to_sale` (`schema:19528-19574`), vindo de `mig/20261214100000`: o usuário lê "SessÃ£o invÃ¡lida".
- **I7. [BAIXO]** `clients.phone` é único sobre texto cru (`schema:8425`): "(41) 9…" e "419…" passam como diferentes. `clients.cnpj` não tem UNIQUE nem CHECK.
- **I8. [BAIXO]** 34 divisões por variável sem `NULLIF`; as que li têm guarda por `CASE` ou `IF`. Não achei divisão por zero certa.

##### Achados de 02/09 → hoje

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| Sem audit automático em `sales/quotes/orders/commissions` | **Corrigido** | `schema:30217-30226` |
| Webhooks sem dedupe persistente | **Corrigido no banco** (tabela e chave) e em uso nas edges | `schema:8434` |
| `entity_versions` sem uso | **Parcial** | versão usada só em `quotes` |
| Auditoria fragmentada | **Parcial** | 9 tabelas |

##### Ações corretivas
1. Definir a fonte única e usá-la em toda leitura de negócio:
```sql
CREATE OR REPLACE VIEW public.vendas_validas WITH (security_invoker = true) AS
SELECT * FROM public.sales WHERE deleted_at IS NULL AND deal_status = 'completed';
```
   Trocar primeiro ranking, `bi_*`, `revenue_forecast_view` e `award_bonus_if_eligible`. **Aceite:** excluir uma venda de teste muda todos os totais.
2. Nos dois gatilhos de comissão, gravar em `edge_call_failures` e notificar o admin em vez de só `RAISE WARNING`.
3. `merge_clients`: gerar a lista de tabelas a partir de `pg_constraint` e tratar conflito de carteira.
4. Recriar `fn_convert_quote_to_sale` com os textos em UTF-8 e recusar `Ã` seguido de símbolo em `check-migrations.mjs`.

#### Edge Functions

##### Evidências (+)
- Dedupe persistente com reserva única **antes** do efeito e liberação em falha: `twilio-call-status:149-203`, `multichannel-status-webhook:190-230`, `receive-design-sync:131-177`, `receive-credit-decision:101-146`, `receive-quote-sync:215-234,382-411`, `receive-quote-webhook:149-167,419-422`.
- E-mail e WhatsApp: UNIQUE `(provider, message_id)` (`inbound-email-webhook:319-342`, `whatsapp-inbound-webhook:462-481`). Catálogo: upsert por `sku`.
- Escrita atômica de cotação por RPC `sync_quote_from_webhook` (`receive-quote-webhook:258-291`); compare-and-swap de status (`multichannel-status-webhook:236-250`).
- Outbox com reserva, backoff e estado morto: `claim_supply_outbox`, `claim_credit_outbox`, `claim_webhook_outbox`, `eventos_reservar_lote`; lease no `sequence-runner:91` e em `process-scheduled-sends:36-48`.

##### Evidências (−)
1. **[ALTO] `email-bulk-send` pode enviar em dobro**: lê o job sem checar `status` e marca `sending` sem condição (`:42-55`); duas chamadas simultâneas (duplo clique, retry de rede) processam os mesmos rascunhos (`:57-63,114-137`). O retry (`claim_email_bulk_drafts_for_retry`) já tem reserva; o envio principal não.
2. **[MÉDIO] `sales-dispatch` não reserva o lote** (`:93-99`), ao contrário dos irmãos. Dois ciclos sobrepostos entregam a mesma venda duas vezes ao Financeiro; depende da dedupe do receptor (NÃO VERIFICADO).
3. **[MÉDIO] `receive-pode-fechar`**: dedupe por consulta em `notifications` (`:127-144`), não atômica; sem vendedor resolvido não há notificação, logo **não há dedupe** e cada retry cria atividade e tarefa novas (`:234-259`). Falha parcial devolve 500 e o retry duplica o que já gravou (`:297-300`).
4. **[MÉDIO] Sem frescor de carimbo**: `receive-quote-sync`, `receive-design-sync`, `receive-catalog-sync`, `receive-credit-decision` e `whatsapp-inbound-webhook` assinam só o corpo. A dedupe segura repetição idêntica, mas a retenção é de 30 dias (`docs/LGPD.md`): evento capturado volta a valer depois da limpeza. Em catálogo não há dedupe: replay antigo **reverte preço e estoque** (`receive-catalog-sync:201-206`).
5. **[BAIXO]** Falha não-duplicata na dedupe segue em frente (`receive-quote-webhook:165-167`). Pontuação da `ranking-api` é leitura-soma-gravação (`:292-307`), perde atualizações concorrentes.
6. `Idempotency-Key` de cliente: continua inexistente nas functions chamadas pelo app.

##### Achado de 02/09 → hoje

| Achado | Estado | Evidência |
|---|---|---|
| `inbound-email-webhook` sem dedupe | **Corrigido** | `:319-342` |
| `twilio-call-*` vulneráveis a replay | **Corrigido** | `twilio-call-status:149-176`; `twiml` é leitura assinada |
| Sem `Idempotency-Key` de cliente | **Aberto** | grep zero |
| `req.json()` sem schema em 109/170 | **Parcial** | 89/136 (dim. 19) |

##### Ações
1. Reserva condicional:
   ```ts
   const { data: job } = await admin.from('email_bulk_jobs')
     .update({ status: 'sending' }).eq('id', job_id).eq('owner_id', user.id)
     .in('status', ['ready','failed']).select('id').maybeSingle();
   if (!job) return json({ error: 'job_em_andamento_ou_inexistente' }, 409);
   ```
   *Aceite:* duas chamadas paralelas, uma recebe 409 e cada destinatário recebe um e-mail.
2. `claim_sales_outbox` no molde de `claim_supply_outbox`.
3. `receive-pode-fechar`: reservar em `webhook_inbound_dedupe` por `externalId` antes de gravar.
4. Assinar `${x-timestamp}.${corpo}` nos webhooks entre sistemas; o verificador já existe (`F/_shared/promo-tarefas/assinatura.ts:52-79`). No catálogo, recusar item mais antigo que o gravado.

---

### 7. Documentação: **6,5/10** (peso ×1; em 02/09: 7,0)

Mais cobertura (ER, dicionário, 27 ADRs, 21 runbooks), porém os guias de deploy, hotfix e plantão descrevem um processo que não existe mais. Em incidente, documento errado é pior que documento ausente.

##### Evidências (+)
- 285 arquivos em `docs/`, 261 em Markdown, 106.065 linhas. Links relativos: **166 verificados, 3 quebrados** (falsos positivos em tabelas de auditoria).
- **27 ADRs** em `docs/decisions/`, com decisões reais e recentes. Eram 8.
- ER (`docs/ER.md`, mermaid, 40 tabelas mais conectadas), dicionário (`docs/DATA_DICTIONARY.md`) e catálogo de API (`docs/API.md`), todos gerados por script.
- 21 runbooks em `docs/runbooks/`, FAQ, hotfix, staging, DR e migrations sem parada.
- `AGENTS.md` é curto, medido e protegido contra encolhimento (job GA02).
- CHANGELOG vivo até 24/12 (1.20.0).
- `docs/estado/ESTADO_ATUAL.md:3-15` se declara obsoleto e aponta a fonte viva. É o padrão que falta aos outros.
- `supabase/schema.sql` (25/12) e `types.ts` batem: 437 tabelas nos dois.

##### Evidências (−)
1. **O guia oficial de deploy descreve um processo que não existe mais.** `docs/DEPLOYMENT.md:14, 34-44` diz que migrations são manuais e "não são aplicadas por nenhum pipeline". `wf/auto-apply-migrations.yml:19-23` aplica no merge. Quem seguir o guia aplica duas vezes ou no banco errado, incidente que `AGENTS.md:76-78` registra. O `README.md:31-34` repete o erro.
2. **Hotfix e plantão mandam usar a Lovable.** `docs/HOTFIX.md:10, 34-35`, `docs/runbooks/on-call.md:28-33, 46`, `docs/ROLLBACK.md:5-7, 29`, `RELEASE_NOTES.md:73-76`. O domínio que o plantão manda testar é o legado, que serve bundle antigo (`docs/DEPLOYMENT.md:6-7`). **Num incidente, o runbook leva ao sistema errado.**
3. **Relatórios sem lastro continuam versionados**: `docs/reports/STRESS_TEST_REPORT.md:22` ("100% blindado... 10/10"), `QA_EXHAUSTIVE_2026-07-15.md:5` ("Enterprise Perfection Reached"), `QA_ONDA_L_FINAL.md:83-91`, `AUDIT_REPORT.md:56`, `BACKEND_DEEP_AUDIT_V2_2026-07-11.md:3, 74` (nota 9,7, com base nos 97,6% que `TEST_QUALITY_REPORT.md:6` desmente). Nenhum desses cinco tem aviso de histórico.
4. **`TEST_QUALITY_REPORT.md` é honesto, mas venceu**: medição de 02/09, 52 suítes, 16 arquivos instrumentados. Hoje são 555 arquivos vitest e `coverage.include` é `src/**`.
5. **Dicionário defasado**: 393 tabelas contra 437. **49 ausentes** (`consent_records`, `data_subject_requests`, `supply_outbox`, `credit_outbox`, todo o bloco `comercial_*`) e 5 que não existem mais. O gerador não é chamado por workflow.
6. **API.md sem gate no CI**: lista 188 functions, o repo tem 190 (faltam `registrar-dispositivo-login` e `run-integration-autotests`). `docs/API.md:5` diz que `npm run ci` reprova, mas nenhum workflow executa `npm run ci`.
7. **Numeração de ADR repetida**: dois 018, dois 019 e dois 022. Não há índice.
8. **Volume.** `docs/auditoria/` tem 17 MB dos 23 MB; quatro levantamentos sucessivos de pendências. Um agente que busca "deploy" encontra versões conflitantes.
9. O template de PR aponta para `docs/estado/AFIRMACOES_NAO_VERIFICADAS.md` (`.github/pull_request_template.md:41`), que não existe.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| `AGENTS.md` diz repo privado | **Corrigido** | `AGENTS.md:67` diz público. Mas `CHANGELOG.md:606` afirma que virou privado |
| `CLAUDE.md` com projeto errado | **Corrigido** | `CLAUDE.md` só aponta para `AGENTS.md` (`AGENTS.md:75`) |
| README com repo antigo e sem deploy | **Parcial** | URL certa (`README.md:16`); deploy citado com processo errado (`:31-34`) |
| Thresholds errados no CONTRIBUTING | **Aberto** | `CONTRIBUTING.md:49` diz 85/75; real é 2,5/2,5 (`vitest.config.ts:69-74`) |
| Thresholds errados no CHANGELOG | Superado pelo release-please | entradas antigas preservadas como histórico |
| `SECURITY.md` recomenda env que o código não usa | **Aberto** | `SECURITY.md:133` cita `VITE_SUPABASE_ANON_KEY`; é alias legado (`.env.example:26-27`) |
| CHANGELOG abandonado | **Corrigido** | 28 versões entre 07/11 e 24/12 |
| Relatório fabricado de testes e gerador | **Parcial** | `docs/reports/TEST_QUALITY_REPORT.md`, `generate-quality-report.ts` e `quality-gate.sh` removidos; 5 relatórios do mesmo gênero permanecem |
| Sem ER | **Corrigido** | `docs/ER.md` |

##### Contradições: ver tabela no fim deste arquivo (32 itens).

##### Ações corretivas
- **AC7.** Reescrever `docs/DEPLOYMENT.md` §1, §3 e §6, `HOTFIX.md` §1 e §3, `ROLLBACK.md` §1 e §4, `runbooks/on-call.md` §§ contatos, fluxo e links. Aceite: `rg -i lovable docs/HOTFIX.md docs/ROLLBACK.md docs/runbooks/on-call.md RELEASE_NOTES.md` só retorna menção ao domínio legado.
- **AC8.** Mover os 5 relatórios para `docs/arquivo/` com cabeçalho "histórico, números sem lastro", ou apagá-los.
- **AC9.** Regenerar dicionário, ER e API no `types-sync.yml`, que já abre PR a cada mudança de schema. Aceite: dicionário com 437 tabelas e diff zero.
- **AC10.** Um guarda simples de drift: script que reprova `lovable.app`, `rapjswienfhkobhlamxb` ou "Publish no Lovable" em uma lista curta de documentos vivos.
- **AC11.** Renumerar ADRs e criar `docs/decisions/README.md` com status de cada um.

---

### 8. Infraestrutura e DevOps: **5,0/10** (peso ×1; em 02/09: 4,5)

O backup agora é restaurado de verdade todo dia. A nota fica em 5,0 porque foi confirmado ao vivo que a cópia externa não existe, o dump fica em artifact de repositório público e a prévia usa o banco de produção.

**Conferido ao vivo (25/12)**

- `AWS_*` não existe nos segredos: **não há cópia externa do backup**.
- Artifact `db-backup-51713899984`, 54,9 MB, cifrado, em repositório público, expira em 01/01/2027.
- A restauração de 25/12 levou 17 s e terminou verde com 11 erros e 22 policies a menos que o `schema.sql`.
- `VITE_SUPABASE_URL` e a chave publicável são as mesmas em Production e Preview.
- O segredo `SUPABASE_SERVICE_ROLE_KEY` do Actions foi atualizado em 05/10, mas nenhuma rotação está registrada no documento.

##### Evidências (+)
- **Backup diário restaurado de verdade.** `wf/db-backup.yml:148-236` descriptografa, sobe Postgres descartável, restaura e mede RTO. Aborta se não houver chave (`:99-103`) e confere o projeto alvo (`:65-69`). `docs/DR_PLAN.md:119-121` traz RPO de 24h.
- **O que é declarativo**: `vercel.json` (rewrites e headers), `supabase/config.toml` (107 functions com `verify_jwt = false` declarado), 962 migrations e `supabase/schema.sql` regenerado do banco.
- **Headers de segurança na Vercel**: HSTS, `X-Frame-Options`, `Permissions-Policy`, COOP e CORP (`vercel.json:13-56`).
- Geocoding saiu do navegador para a edge `geocode-proxy`; os ícones do mapa não dependem mais do GitHub.
- PII de funcionários removida de `scripts/seed-real-people.ts:13-26` (nomes fictícios, domínio `example.test`).

##### Evidências (−)
1. **Dump completo de produção publicado como artifact em repositório público.** `wf/db-backup.yml:111-117` sobe o arquivo cifrado com 7 dias de retenção. Artifacts de repo público podem ser baixados por qualquer conta logada no GitHub. A única barreira é uma senha em AES-256-CBC com PBKDF2 de iterações padrão (`:104-105`), sem autenticação de integridade. Com 7 cópias sempre disponíveis, o ataque é offline e sem limite de tentativas. **É o achado mais sério desta dimensão**: a proteção do banco inteiro depende da força de uma senha.
2. **A cópia externa é opcional e não existe.** O envio ao S3 só roda se 4 valores existirem (`:125-139`); sem eles o backup vive apenas no GitHub, na mesma conta do código. Ao vivo: os valores AWS não existem e o passo foi pulado em 25/12.
3. **Pisos do teste de restauração são baixos demais.** O job aprova com 50 de 414 tabelas e **1 de 1.021 policies** (`:232-235`). O comentário promete subir os pisos após o primeiro run (`:226-231`), e isso não foi feito. Uma restauração que perca quase toda a RLS sai verde, exatamente o risco que `docs/DR_PLAN.md:110-117` descreve.
4. **Não há staging.** `docs/STAGING.md:3` admite um projeto único. `supabase/config.staging.toml` tem Postgres 15 (produção é 17.12, em `inventario/estado/banco.json`) e um domínio de outro produto. O guia manda `supabase db push` com "600+ migrations" (`docs/STAGING.md:21`), que `AGENTS.md:78` proíbe e que `supabase/schema.sql:7-10` diz não funcionar em sequência.
5. **Previews da Vercel usam o banco de produção**: `docs/DECISOES_PENDENTES_DO_DONO.md` §5, e o fallback de `src/integrations/supabase/env.ts` aponta para o projeto oficial.
6. **Nenhuma rotação de chave registrada.** `docs/SECRETS_ROTATION.md:175-183` tem só a linha "Nenhuma rotação registrada", embora a política exija rotação trimestral e imediata pós-incidente (`:74-79`). `docs/DECISOES_PENDENTES_DO_DONO.md` §1 registra que uma `service_role` esteve no histórico público do git, e a revisão de 14/12 mantém o item aberto (`docs/auditoria/atualizacao-2026-12-14/decisoes-do-dono.md:912-916`). `PENDENCIAS.md` (rodada 01/12, item 6) lista ainda a rotação de uma senha de administrador exposta. A exposição foi confirmada no histórico nesta sessão (dimensão 16). Se a chave ainda vale: NÃO VERIFICADO.
7. **PITR não contratado** (`docs/DR_PLAN.md:15-18`).
8. **Sessão de E2E pode ir para o repo público.** `tests/e2e/global-setup.ts:62-73` grava access e refresh token em `tests/e2e/.auth/session.json`, e esse caminho **não está no `.gitignore`** (`git check-ignore` retorna 1). Além disso, `wf/qa-exhaustive.yml:289-298` publica traces do Playwright de uma sessão real como artifact.
9. **Detentores de recovery codes citados com 2 e-mails institucionais** em `docs/DR_PLAN.md:49-53`, num repo público, o que facilita golpe dirigido. O teste semestral de acesso emergencial nunca foi feito (`:71-73`).
10. **Dependência de runtime em terceiro**: avatares do DiceBear (`src/config/external.ts:21`).

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Repo público e template, com PII em seed | **Parcial** | Seed anonimizado; repo segue público (`AGENTS.md:67`). `is_template: false` (ao vivo) |
| Sem `X-Frame-Options` e `Permissions-Policy` | **Corrigido** no código | `vercel.json:18, 38-39`. CSP por header é só Report-Only (`:21-24`); a que vale é a do `<meta>` |
| Ícones por `raw.githubusercontent.com` | **Corrigido** | `src/components/map/ClientsMap.tsx:38` |
| Endereço de cliente para o Nominatim pelo browser | **Parcial** | Migrou para `geocode-proxy`, mas o provedor é o mesmo (`supabase/functions/geocode-proxy/index.ts:26`) |
| DiceBear | **Aberto** | `src/config/external.ts:21` |
| Ambientes isolados | **Aberto** | `docs/STAGING.md:3` |
| DR sem teste de restore | **Corrigido**, com pisos fracos | `wf/db-backup.yml:148-236` |
| `preconnect` para projeto morto | **Corrigido** | `index.html:54-55` |

##### Ações corretivas
- **AC12 (urgente).** Parar de publicar o dump em artifact. Opções: bucket privado com versionamento e bloqueio de exclusão (o passo S3 já existe, falta criar os 4 valores) ou repositório privado dedicado. Cifrar com `age` e chave pública, para o CI não guardar a chave de leitura:
```yaml
      - run: |
          pg_dump ... | age -r "$BACKUP_AGE_PUBLIC_KEY" -o "$FILE.age"
      - name: Exigir destino privado
        run: test -n "$AWS_BACKUP_BUCKET" || { echo "::error::sem destino off-site privado"; exit 1; }
      # remover o upload-artifact do dump
```
  Apagar os artifacts existentes e trocar `BACKUP_ENCRYPTION_KEY`. O drill de restauração passa a rodar onde a chave privada vive.
  Aceite: nenhum artifact `db-backup-*` listado e um objeto novo por dia no bucket.
- **AC13.** Subir os pisos para 95% da referência: tabelas ≥ 400, policies ≥ 970, functions ≥ 340 (reavaliar contra o último run, já que hoje são 437 tabelas e 1.083 policies no snapshot).
- **AC14.** Rotacionar `service_role` e a senha exposta e preencher `SECRETS_ROTATION.md` §4. A migração para `sb_secret_` já está roteirizada (`:129-173`).
- **AC15.** Adicionar `tests/e2e/.auth/` ao `.gitignore`. Uma linha.
- **AC16.** Criar projeto de staging e apontar `VITE_SUPABASE_*` do ambiente **Preview** da Vercel para ele. Custo e decisão são do dono. Aceite: preview com `*.supabase.co` diferente do de produção.

---

### 9. Logging e Monitoring: **7,0/10** (peso ×1; em 02/09: 7,0)

Logs estruturados com identificador nas 190 functions, máscara de dados pessoais e alerta de erros no banco. Não sobe porque não há monitor externo ativo e a maioria das functions perde o identificador justamente no log de erro.

**Conferido ao vivo (25/12)**

- O único monitor de disponibilidade no Sentry é de outro sistema.

#### Edge Functions

**(+)** `withRequestId` em 190/190 com JSON `{ts, level, fn, requestId, userId, status, duration_ms}` e validação do ID recebido (`F/_shared/request-id.ts:11-17,55-76,104`). `userId` vem do JWT só para correlação, sem decisão de acesso (`:19-40`). Entrada de webhook gravada em `webhook_inbound_log` sem payload (`F/_shared/webhook-inbound-log.ts:286-318`). Máscaras em `F/_shared/pii.ts`. Só 4 `console.log(` em `index.ts`. `traceparent` para chamadas externas (`F/_shared/trace.ts`). Nenhum token ou senha em log foi encontrado.

**(−)**
- 122 functions só usam `console.*` cru no handler (345 chamadas contra 361 estruturadas): o detalhe do erro sai **sem requestId**. Ex.: `email-composer-bulk:254`, `sequence-enroll:104`.
- Correlação front → edge parcial: `fetchWithUserToken` envia `X-Request-Id` (`src/lib/edgeFetch.ts:20`), mas as chamadas `functions.invoke` não (161 ocorrências textuais em `src` fora de testes, incluindo comentários).
- `notify-quote-conversion:116,169` loga até 500 caracteres da resposta de terceiro.
- `receive-pode-fechar:168-170` loga os 8 dígitos finais do telefone.

| Achado de 02/09 | Estado | Evidência |
|---|---|---|
| Correlação front→edge inexistente | **Parcial** | `edgeFetch.ts:20` |
| Uptime externo não evidenciado | **Parcial**: endpoint existe, monitor externo não comprovado | `F/health/index.ts`, `docs/RUNBOOK.md:150-156` |

**Ações:** lint proibindo `console.*` em `index.ts` com baseline decrescente (`ctx.log` já existe). `global.fetch` do cliente Supabase injetando `X-Request-Id`. *Aceite:* erro de qualquer function é achado pelo requestId mostrado ao usuário.

#### Frontend, banco e alertas

##### Evidências (+)
- `withRequestId` está em todas as functions (busca em `supabase/functions/*/index.ts` não achou ausência).
- **PII mascarada no front**: `src/lib/log/pii.ts` e `src/lib/log/logger.ts:36-70` mascaram e-mail, telefone, CPF e CNPJ.
- **Erro de leitura deixou de ser silencioso**: `QueryCache.onError` global (`src/App.tsx:38-58`).
- **`error_logs` com alerta**: edge `error-log-alerter` a cada 10 min, agrupamento e escalação (`docs/runbooks/error-logs.md:1-15`).
- **Cron parado tem detecção**: `detect-stalled-cron-15min`, mais execução externa diária pelo GitHub (`wf/cron-monitoring.yml:20`). A causa "alarme circular" do post-mortem foi atacada.
- 68 jobs de cron ativos no inventário de 07/12, com alertas de WAL, retry, vitals, campanha e webhook.
- Edge `health` pública responde versão (`supabase/functions/health/index.ts:8-24`).

##### Evidências (−)
1. **O Sentry não consegue enviar nada.** O código existe (`src/lib/errorTracking.ts:39-63`), mas a CSP em vigor é a do `<meta>` em `index.html:65`, e o `connect-src` não inclui domínio do Sentry. Não há `tunnel` no `init`. O navegador bloqueia a ingestão mesmo com DSN configurado, e o erro é engolido. O mesmo vale para o header Report-Only (`vercel.json:22-23`). Ao vivo: o DSN não existe na Vercel e não há projeto do Champions no Sentry.
2. **Sem `release`, sem amostragem e sem `beforeSend`** (`:46-50`). A máscara de PII só atua em quem usa `logger` (6 arquivos), enquanto 68 arquivos chamam `console.error` direto, que é interceptado e enviado sem máscara (`:221-238`). Os metadados levam `window.location.href` completo.
3. **Erro contado em dobro.** `logger.error` chama `console.error` (já interceptado, gera `captureError`) e depois `captureError` de novo (`logger.ts:62, 67-69`). Isso infla o alerta, que dispara com 5 ocorrências.
4. **Breadcrumbs nunca são preenchidos.** `BREADCRUMBS` só é lido (`errorTracking.ts:23, 52, 142`); nenhum ponto do código grava nele. A auditoria de 02/09 creditou o recurso.
5. **Perda em falha**: buffer em memória com flush a cada 30 s e `insert` assíncrono no `beforeunload` (`:198-201`), sem `keepalive`. Erro de chunk recarrega a página antes do flush (`:164-173`).
6. **Uptime externo segue como lista de tarefas**: "Monitores a cadastrar" e status page "_pendente_" (`docs/RUNBOOK.md:145-159`).
7. **O `health` não testa o banco** (`supabase/functions/health/index.ts:4-7`). Não há `/ready`.
8. **Logs públicos com dado operacional.** O `db-probe.yml:76` imprime 180 caracteres do corpo das últimas 10 respostas HTTP do banco, e `:75` imprime `last_error` da fila, em logs de repo público. O conteúdo pode trazer dado de parceiro ou cliente. `run-sql-tests.sh:299-321` também imprime sondas de estado a cada PR.
9. Escalação crítica depende de `ALERT_FROM_EMAIL` e `SLACK_WEBHOOK_URL`, listados como ausentes em 01/12 (`PENDENCIAS.md`, itens 2 e 3). Hoje: NÃO VERIFICADO.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Front não propaga `X-Request-Id` | **Parcial** | `src/lib/edgeFetch.ts:20` e `useQuotes.ts:421`; as demais não (ver dimensão 10) |
| Uptime externo | **Aberto** no repo | `docs/RUNBOOK.md:145-159` |
| Buffer perde erro em crash | **Aberto** | `errorTracking.ts:198-201` |
| Severidade inflada | **Parcial** | classificação melhor, mas `console.error` segue `high` (`:233`) |
| Sem sourcemaps | **Parcial** | `vite.config.ts:195` gera `hidden`; só servem se houver upload com token |
| CI não notifica | **Parcial** | ver dimensão 5 |

##### Ações corretivas
- **AC17.** Liberar a ingestão: `connect-src ... https://*.ingest.sentry.io https://*.ingest.us.sentry.io` no `index.html:65` e em `vercel.json:23, 72`. Aceite: evento de teste visível no Sentry a partir de produção.
- **AC18.** Endurecer o `init`:
```ts
sdk.init({
  dsn, environment: import.meta.env.MODE,
  release: `promo-champions-v2@${__APP_VERSION__}`,
  tracesSampleRate: 0.1,
  dataCollection: { userInfo: false },
  beforeSend: ev => maskEvent(ev),   // aplica maskFreeText em message, extra e request.url
});
```
  e remover o `captureError` duplicado de `logger.ts:67-69`. Mascarar também em `captureError`, que é o ponto único.
- **AC19.** Criar 3 monitores externos (front, Auth, `health`) e registrar os links no `RUNBOOK.md`. O Sentry já oferece uptime, sem ferramenta nova.
- **AC20.** Tirar o `content` de `db-probe.yml:76`: `status_code` e tamanho bastam.

---

### 10. Observabilidade: **5,5/10** (peso ×1; em 02/09: 5,5)

Metas de serviço no banco e alerta de consumo agendado são avanços. Ao vivo, porém, não há projeto, evento nem monitor do Champions no Sentry, e a CSP barraria o envio.

**Conferido ao vivo (25/12)**

- Nenhum projeto ou evento do Champions nas duas organizações do Sentry; `VITE_SENTRY_DSN` não existe na Vercel.

##### Evidências (+)
- SLO com alvo numérico no banco: 99% para webhooks e callbacks V4 (`supabase/schema.sql:7222, 7229`), com página `/admin/platform-slo`.
- **Burn-rate agendado** a cada 15 min (`supabase/migrations/20261208300000_agenda_crons_orfaos.sql:100-102`; ativo no inventário de 07/12), com runbook.
- Trace W3C nas chamadas externas das edges (`docs/runbooks/alertas-operacionais.md:34-42`) e exportador de métricas opcional.
- Web Vitals de campo em lote, com p75 e alerta de regressão diário (`src/lib/webVitals.ts:70-140`).
- Feature flags no banco com semântica de kill-switch (`src/hooks/useFeatureFlags.ts:86-119`).

##### Evidências (−)
1. **Correlação front→edge é exceção.** 146 chamadas a `functions.invoke(` em 113 arquivos, contra 5 usos externos de `fetchWithUserToken` e 1 `invoke` com header. O cliente Supabase não tem `global.fetch` (`src/integrations/supabase/client.ts:9-16`).
2. **O alerta de SLO é frouxo para o alvo.** Alvo de 99%, mas dispara só acima de 20% em 1h ou 10% em 24h (`alertas-operacionais.md:64-68`). Um dia inteiro a 10% de falha consome um terço do orçamento do mês; 9% por dia nunca alerta.
3. **SLOs só cobrem entregas.** Disponibilidade, latência e quote→sale, os três definidos em `docs/PROCESSOS.md:72-77`, seguem "pendentes".
4. **Só 3 flags têm consumidor real**: `ai_copilot`, `race_smart_notifications` e `security.mfa_enforced`. A restrição por papel não é aplicada: com `allowed_roles`, qualquer usuário logado passa (`useFeatureFlags.ts:76-81`).
5. Métricas de infra: delegadas ao painel do Supabase.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Sem tracing | **Parcial** | W3C na saída das edges; sem front→edge nem SQL |
| Sentry nunca usado | **Parcial** | código pronto, bloqueado pela CSP |
| SLO sem definição | **Parcial** | alvo no SQL e burn-rate; sem documento de SLO |
| USE de infra | **Aberto** | igual |

##### Ações corretivas
- **AC21.** Um ponto único: `createClient(..., { global: { fetch: fetchComRequestId } })`, que injeta `X-Request-Id` só para URLs `/functions/v1/`. Aceite: 100% das invocações com o id do front no log. Conferir antes se o CORS das functions aceita o header.
- **AC22.** Burn-rate em duas janelas proporcionais ao alvo: 14,4× (14,4% em 1h) e 3× (3% em 24h).
- **AC23.** `docs/SLO.md` de uma página: indicador, alvo, consulta, alerta e runbook.
- **AC24.** Aplicar `allowed_roles` ou remover o campo da tela.

---

### 11. Lógica de negócio: **5,5/10** (peso ×1; em 02/09: 6,5)

O desenho melhorou (estados em tabela, comissão com fonte única, 74 módulos testados). A nota cai porque duas regras de dinheiro regrediram em produção, uma delas confirmada ao vivo, e porque alçada, aposta e estado são contornáveis pela API.

**Conferido ao vivo (25/12)**

- A suíte `award_bonus_if_eligible_assertions.sql:268` falhou contra a produção em 25/12: prêmio percentual gravou 5,00 onde o esperado era 100,00 (5% de 2.000,00). A PR #1796 está aberta para isso e registra que não há prêmio gravado desde 01/10, ou seja, nenhum valor errado foi pago.
- A mesma PR #1796 mediu em produção, em 24/12, que `decide_approval_request` ainda exige administrador ou gestor. Causa apontada por ela: as versões corrigidas constam como aplicadas no controle de migrations, mas o corpo que roda é o anterior.

#### Banco

##### Evidências (+)
- Máquina de estados em tabela (`status_transitions`) com gatilho em `sales` e `commissions`; `deal_status` é coluna gerada a partir de `status` (`schema:4063`).
- Percentual de comissão resolvido por uma função só, com override mensal (`private.fn_commission_rule_for`, `schema:9349`), usada pelos 3 pontos que criam comissão.
- Aprovação com quórum por pessoa, prazo e bloqueio de voto repetido (`schema:17175`); aprovação do cliente exige prova anexada (`schema:28030`).
- Desafio e sequência resgatados uma vez só, com o valor vindo do banco.
- Data de negócio em `America/Sao_Paulo` em 18 funções.

##### Evidências (−)

**L1. [CRÍTICO] O Coordenador Comercial não consegue aprovar desconto.** Produção tem `decide_approval_request` com a guarda antiga, `is_admin_or_manager` (`schema:17175`), **idêntica à de `mig/20261219210000`**. A versão posterior, `mig/20261230170000:57`, foi escrita só para trocar a guarda por `pode_aprovar_comercial()`. O resto dela está em produção (as funções `comercial_desconto_*` existem), então a função **regrediu**. Como `comercial_desconto_decidir` (`schema:15953`) chama essa função, o papel passa na primeira guarda e recebe `not_authorized` na segunda. O único teste SQL de `decide_approval_request` (`quorum_aprovacao_assertions.sql`) não exercita esse papel.

**L2. [CRÍTICO] Bônus calculado pela regra antiga.** `award_bonus_if_eligible` em produção (`schema:13227`) é **idêntica à de `mig/20261219110000`**; as correções `20261220002300` e `20261221130000` não estão no corpo, embora as colunas que a primeira cria existam (`schema:1393`). Consequências:
- meta mensal e ranking somam venda de **qualquer status**, inclusive lead, perdida, cancelada e excluída. O vendedor cria leads de valor alto na própria carteira (permitido em `schema:32130`) e atinge a meta;
- bônus percentual grava o **percentual como se fosse reais**;
- o prêmio nasce `pending`, então ainda há aprovação humana.

O teste que pegaria o ranking (`premio_rank_top_mesma_regra_assertions.sql`) **não é chamado** pelo runner.

Causa da regressão, segundo a medição da PR #1796 em 24/12: as versões constam como aplicadas no ledger, mas o corpo em produção é o anterior. A origem exata não foi verificada nesta auditoria.

**L3. [ALTO] A alçada de desconto é contornável pela API.** `quotes_trava_desconto_acima_da_alcada` (`schema:24843`) só olha `discount_percent`: baixar `total_value` ou `discount_amount` passa, e o gatilho nem dispara nessas colunas (`schema:30242`). Em vendas, `update_own_sale` (`schema:29510`) limita a queda, mas a policy de UPDATE direto não (`schema:32133`), e várias quedas pequenas em sequência também passam.

**L4. [ALTO] Aposta com prêmio livre.** O vendedor insere e **atualiza** a própria linha de `performance_bets` (`schema:31839`, `31844`), sem CHECK em `target_value`, `xp_wagered`, `xp_multiplier` ou `current_value` (`schema:5751-5752`). Meta 0 e multiplicador alto viram XP na próxima atividade (`schema:9721`). A regra de liquidação existe em 3 funções (`9721`, `10324`, `10709`).

**L5. [ALTO] Máquina de estados aberta por padrão.** `is_valid_status_transition` devolve `true` quando a origem não tem linha cadastrada (`schema:22888`). Não achei linha com origem `cancelled` para `sales`: venda cancelada pode ir direto a `won`. Nesse caso a comissão segue `cancelled` (o recálculo só toca `pending`/`approved`, `schema:9808`) e o vendedor **não recebe**. `quotes` tem transições cadastradas, mas nenhum gatilho as aplica; `orders` não tem gatilho de transição.

**L6. [MÉDIO] Definições diferentes de "venda ganha":** `won/closed` (estoque), `won/completed` (apostas), `won/completed/closed` (ranking, `deal_status`). Venda `closed`, status que a aprovação de orçamento grava (`schema:27406`), não conta em aposta.

**L7. [BAIXO]** `unlock_race_item` fixa a liga do usuário em bronze e confia na liga exigida **enviada pelo cliente** (`schema:29216`). Venda acima de R$ 5.000 publica duas vitórias no feed (`fn_notify_victory` e `auto_victory_post`). 5% de comissão é constante no código, em 3 funções. 12 funções existem em `public` e `private` com o mesmo nome.

##### Testes de SQL
- 51 arquivos `.sql`, 6.002 linhas. Rodam em `pr-checks.yml:512` por `scripts/run-sql-tests.sh`, **contra a produção**, dentro de transação desfeita.
- **15 arquivos não são chamados pelo runner**, entre eles `comissao_regras_resolucao`, `premio_rank_top_mesma_regra`, `sync_quote_status_oficial`, `revoga_anon_em_ddl` e `aprovacao_orcamento_email_rn24`.
- `premio_rank_top_mesma_regra_assertions.sql` traz `GRANT … ON ALL TABLES … TO authenticated` **antes do `BEGIN`**: rodado contra a produção, concederia escrita em todas as tabelas de verdade. Corrigir antes de ligar.
- Sem segredo ou sem conexão, o modo remoto sai verde com aviso. Suíte marcada `pre-migration` é pulada se a produção não tem a mudança: no caso L2, a regressão faria o teste ser **pulado**, não reprovado.
- Cobertura declarada: 112 de 445 tabelas (`sql-coverage-matrix.md`, 17/12).

##### Achados de 02/09 → hoje

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| 8 procedures órfãs | **Corrigido** | parser: 0 |
| `STAGE_PROBABILITY` duplicada no front | **Parcial**: existe a tabela `stage_probabilities` (`schema:4605`) | o front já lê a tabela; restam reservas divergentes |
| Dois eixos de papel | **Aberto** | `salespeople.role` e `user_roles.role` |

##### Ações corretivas
1. **Reaplicar as duas funções em migration nova** (as versões antigas estão no ledger e serão puladas): copiar o corpo de `mig/20261230170000:57-150` e de `mig/20261221130000`. **Aceite:** consulta 5 do anexo D devolve `true` nas duas colunas; teste novo aprova desconto como `coordenador_comercial`.
2. Fechar a máquina de estados: `ELSE false` quando a entidade tem linhas cadastradas e a origem não; cadastrar `cancelled → lead/qualified` em `sales`; criar `trg_enforce_status_transition` em `quotes` e `orders`. Recriar a comissão ao reganhar.
3. Alçada pelo valor efetivo: gatilho em `quotes` também `OF total_value, discount_amount, subtotal`, calculando `1 - total/subtotal`; gatilho em `sales` que aplique o mesmo limite de `update_own_sale` sobre o valor original.
4. Apostas:
```sql
ALTER TABLE public.performance_bets
  ADD CONSTRAINT bets_alvo_chk  CHECK (target_value > 0) NOT VALID,
  ADD CONSTRAINT bets_xp_chk    CHECK (xp_wagered BETWEEN 1 AND 1000) NOT VALID,
  ADD CONSTRAINT bets_mult_chk  CHECK (xp_multiplier BETWEEN 1 AND 3) NOT VALID;
REVOKE UPDATE ON public.performance_bets FROM authenticated;
```
   Os limites são proposta; o dono define.
5. Runner: executar todo `supabase/tests/*_assertions.sql` por lista automática e reprovar suíte `pre-migration` cuja migration já consta no ledger.

#### Frontend

**Evidências (+)**
- Regras puras extraídas e testadas: 74 arquivos de teste em `src/lib/` (markup, taxa de ganho, comissões, preço, cadência em horas úteis, feriados, calibração, risco).
- Probabilidade por estágio lida do banco, com valor de reserva único (`src/lib/stageProbabilities.ts:39`). Taxa de ganho com fonte única (`src/lib/winRate.ts`). Vocabulário de status centralizado (75 usos dos helpers).
- Total de comissão usa o valor gravado pelo banco (`src/lib/comissoesTotais.ts`). Transição pelo quadro usa RPC com trava otimista (`useMultiplePipelines.ts:153-170`).
- Data de negócio em fuso de São Paulo, mesma implementação das edge functions (`src/lib/date.ts`).

**Evidências (−)**
- **Vendas excluídas entram nos indicadores.** A exclusão é lógica (`src/services/salesService.ts:261-278`), e nenhuma policy de SELECT de `sales` filtra `deleted_at` (`supabase/schema.sql:32120-32144`, todas permissivas). Só `biService` e poucos hooks filtram: 35 leituras com o filtro, 13 por id e **101 leituras de lista/agregado sem ele, em 77 arquivos** (heurística). Conferidos à mão: funil (`useFunnelStatusCounts.ts:24`), relatório mensal (`src/lib/generateMonthlyReport.ts:20-29`), painel do vendedor (`VendedorDashboard.tsx:84-95`), relatório por período (`useReportData.ts:46-49`), painel de TV (`EnhancedTVMode.tsx:75`). O próprio `biService.ts:43` documenta o efeito.
- **Gravações que falham são anunciadas como sucesso.** O supabase-js devolve `error`, não lança. Há 41 escritas sem capturar o resultado (parte é telemetria, onde é aceitável) e 113 leituras que só pegam `data`. As mais graves:
  - `src/components/pipeline/QuickActionsMenu.tsx:156-162`: a macro chama `transition_sale_status`, ignora o erro e mostra "executada com sucesso" (`:203`) mesmo com a transição recusada.
  - `src/hooks/useTeams.ts:142-151`: apaga todos os closers da equipe e reinsere, sem transação e sem checar erro. Se a inserção falhar, a equipe fica vazia e a tela confirma.
  - `src/hooks/useInventory.ts:81-97`: lê o estoque, soma no navegador e grava. Dois lançamentos simultâneos perdem um; erro ignorado; produto sem linha em `inventory_levels` registra o movimento e não altera o saldo.
  - `src/components/competitive/TournamentBrackets.tsx:163-172` e `src/pages/FollowUpInteligente.tsx:320-336`.
- `status` de venda gravado direto, fora da RPC canônica: `QuickActionsMenu.tsx:112-119` e `MQLQualificationForm.tsx:76-88`. O gatilho `trg_enforce_status_transition` ainda valida, mas perde-se a trava de versão.
- `archived` conta como negócio aberto: `isOpenSaleStatus` é "nem ganho nem perdido" (`src/constants/index.ts:112-113`), contra o comentário e a lista `OPEN_SALE_STATUSES`, que o excluem. Afeta `useNextBestAction.ts:105,270` (sugere follow-up de arquivado), `RelatoriosExecutivos.tsx:131-141` (valor do pipeline), `useDealAnalyticsVelocity.ts:62`, `useCalibracaoPorEtapa.ts:110`.
- Comissão com reserva de **10%** no front (`useBICloser.ts:191`, `BICloser.tsx:49,497`) contra 5% no banco (comentário em `useBICloser.ts:181`). O `|| 10` também transforma taxa 0% em 10%.
- Competência misturada na mesma tela: a receita do closer usa `closed_at` (`useBICloser.ts:126-128`) e o ranking dele usa `created_at` (`:292-304`); em `RankingCompetitivo.tsx:53-62` o critério é `closed_at`. Posição e valor podem não bater.
- Probabilidade para status desconhecido varia: 0,1 (`bi-helpers.ts:139`, `useWeightedForecast.ts:114`), 0,2 (`useDealProbability.ts:141`), 0,3 (`useBICloser.ts:235`).
- Data em UTC onde deveria ser a de negócio (após 21h grava o dia seguinte): `AlcadaDesconto.tsx:197,333`, `ManualForecastDialog.tsx:41`, `SupplierOrdersCard.tsx:78`.
- Dinheiro somado em ponto flutuante, com `Math.round(x*100)/100` repetido em 12 arquivos. Risco baixo, por ser exibição.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| `STAGE_PROBABILITY` fixa no front | Corrigido em grande parte | Tabela lida; restam reservas divergentes |
| Dois eixos de papel | Aberto | `useUserRoles.ts:166-170` |
| Regras espalhadas em hooks | Parcial | `src/lib/` com 74 testes; cálculos ainda em `useBICloser.ts:210-245` |

**Ações**
1. View `sales_ativas` (`security_invoker`, `WHERE deleted_at IS NULL`) e troca nas 101 leituras; teste-guarda no modelo de `pagination-guard.test.ts`. *Aceite:* excluir uma venda ganha reduz funil, relatório mensal e TV.
2. Helper que lança:
```ts
export async function ok<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
```
   Aplicar nas 41 escritas e criar regra de lint para `await supabase…` como expressão solta.
3. RPCs atômicas `definir_closers_da_equipe` e `registrar_movimento_estoque` (`current_stock = current_stock + delta`).
4. `isOpenSaleStatus` passar a testar a lista positiva; reservas de comissão e probabilidade em constante única (ou mostrar "—").
5. Trocar os quatro `toISOString().slice(0,10)` de negócio por `toBusinessDate`.

---

### 12. Manutenibilidade: **7,0/10** (peso ×1; em 02/09: 6,0)

Dependências atualizadas, um só lockfile e quase nenhum código morto. Faltam baixar a complexidade tolerada e os arquivos grandes.

**Evidências (+)**
- Defasagem de majors resolvida: React 19.3.1, react-router 7.18.7, Vite 8.4.2, Vitest 5.1.2, TypeScript 6.0.3, ESLint 10.16.0, Tailwind 4.3.5, Zod 4.6.7 (`package-lock.json`).
- Um só lockfile (`package-lock.json`, v3, 1.191 pacotes, todos de `registry.npmjs.org`).
- Código morto quase zerado: 0 módulo órfão, 7 exports sem uso e 9 usados só em teste.
- Débito registrado e com teto: `docs/TECH_DEBT.md`, `docs/TYPE_DEBT.md`.

**Evidências (−)**
- Tamanho (2.283 arquivos de produção, 383.616 linhas): acima de 200 linhas **579 (25%)**; acima de 400, 120; acima de 600, 27; acima de 1.000, 4 (um é o `types.ts` gerado). Mediana 118.
- Funções/componentes de topo com mais de 200 linhas: cerca de 333; mais de 400: cerca de 54 (aproximação textual). Maiores: `RaceCarInner` 838, `Orcamentos` 783, `AdminComercial` 769, `Estoque` 729.
- **`lint:complexity --max-warnings 131`** permite 131 avisos já existentes de complexidade acima de 20 ou arquivo acima de 600 linhas. `docs/TECH_DEBT.md` detalha: 112 de complexidade em 24/11, sendo 18 acima de 40, com pico de 92 em `BICloser.tsx:44`. O critério do prompt é 15; o teto não desce desde novembro.
- `legacy-peer-deps=true` (`.npmrc:1`) continua, e hoje a única incompatibilidade que encontrei entre os pares principais é `eslint-plugin-react-hooks@5.2.0`, que aceita ESLint até 9 com o 10 instalado.
- 11 dependências sem nenhum import em `src/`: `embla-carousel-react`, `input-otp`, `next-themes`, `react-resizable-panels`, `@simplewebauthn/server` (pacote de servidor, em `dependencies` do front) e 6 pacotes `@radix-ui` não usados (accordion, aspect-ratio, context-menu, hover-card, menubar, navigation-menu). Conferir uso em `scripts/` e nas edge functions antes de remover.
- Duplicação de exportação CSV: 3 módulos (`src/lib/csv.ts`, `src/lib/csvExporter.ts`, `src/utils/csvExport.ts`) e `text/csv` montado em 19 arquivos.
- `html2canvas` 1.4.1 e `exceljs` 4.4.0: bibliotecas sem major novo há tempo; situação de manutenção não conferida.
- Documentação: `ARCHITECTURE.md`, `README.md` e `AGENTS.md:68` ainda dizem React 18; `docs/TYPE_DEBT.md` cita 882 erros de baseline contra 777 no JSON.

**Os 30 maiores arquivos de produção (sem `types.ts`)**

| Linhas | Arquivo | Linhas | Arquivo |
|---|---|---|---|
| 1397 | components/race/track/TrackScenery.tsx | 647 | lib/ops/saudeOperacional.ts |
| 1307 | routes/AppRoutes.tsx | 634 | pages/FollowUpInteligente.tsx |
| 1214 | lib/winloss/atRiskFixtures.ts | 622 | pages/MetasAtividades.tsx |
| 939 | components/race/RaceCar.tsx | 622 | components/conversational/ConversationalIntelligenceHub.tsx |
| 870 | pages/Orcamentos.tsx | 621 | pages/ClientHealthScore.tsx |
| 856 | pages/AccountBasedSelling.tsx | 618 | pages/Cadencias.tsx |
| 850 | pages/AutomationBuilder.tsx | 617 | pages/AdminAuditoriaPremiacoes.tsx |
| 840 | pages/Estoque.tsx | 615 | components/win-loss/AtRiskDealsFromPatterns.tsx |
| 824 | pages/admin/AdminComercial.tsx | 609 | components/command/CommandPalette.tsx |
| 804 | components/dashboard/Speedometer.tsx | 602 | pages/SDRDashboard.tsx |
| 786 | components/activities/ActivityLogForm.tsx | 582 | pages/AssinaturaDigital.tsx |
| 785 | pages/ApprovalWorkflowsPage.tsx | 580 | components/dashboard/FuturisticSpeedometerDashboard.tsx |
| 755 | components/win-loss/ScenarioForecastChart.tsx | 577 | components/pipeline/DealCard.tsx |
| 730 | components/ui/sidebar.tsx | 573 | pages/AdminAlertasChurn.tsx |
| 662 | pages/admin/AdminV4CallbacksPage.tsx | 572 | pages/admin/AdminRegrasDePrecoPage.tsx |

(`RaceArena.tsx`, 649, fica entre as posições 15 e 16.)

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| Blocos mortos (MFA, `remove-demos*`, `migrate-helper`, `.eslintrc.json`, `deployed.txt`, `bundle-stats`) | Corrigido | Nenhum existe mais; MFA está em uso |
| Quatro ErrorBoundaries sem uso | Corrigido | Restam 5 classes, 0 módulo órfão |
| Majors defasados | Corrigido | Versões acima |
| `legacy-peer-deps` mascarando | Aberto, com causa única | `.npmrc:1` |
| Três lockfiles | Corrigido | Só `package-lock.json` |
| 219 `as unknown as` | Parcial | 151; ver dimensão 18 |

**Ações**
1. Subir `eslint-plugin-react-hooks` para versão compatível com ESLint 10 (a conferir) e apagar `legacy-peer-deps`. *Aceite:* `npm ci` sem a flag.
2. Baixar o teto de `lint:complexity` 10 por mês, começando por `BICloser.tsx`, `Index.tsx`, `BISDR.tsx`.
3. Unificar CSV em `src/lib/csv.ts` (com a neutralização de fórmula, ver dimensão 19).
4. Remover as dependências não usadas e corrigir os documentos.

---

### 13. Operacionalidade: **5,5/10** (peso ×1; em 02/09: 5,0)

Proteção contra falha de provedor, 21 runbooks e rollback documentado. Pesam o site parado desde 24/12 sem aviso, os guias de emergência errados e o plantão sem ninguém.

**Conferido ao vivo (25/12)**

- Dez publicações da `main` com estado `BLOCKED` entre 24/12 23:11 e 25/12 03:08 UTC. O site serve `a57e98a`, de 24/12 08:00 UTC, enquanto as migrations continuaram sendo aplicadas: front e banco estão em versões diferentes.
- O bloqueio atingiu vários projetos do time; outros voltaram a publicar às 06:40 UTC. O único deploy do Champions depois disso (`921c52d`, só arquivos do grafo) foi pulado.

#### Operação

##### Evidências (+)
- **Breaker e retry no caminho de IA**, em um ponto só (`supabase/functions/_shared/ai-gateway.ts:6-7, 45-46, 89-92`), usado por 22 das 47 functions de IA.
- Rollback do front pela Vercel em menos de 2 min, documentado (`docs/DEPLOYMENT.md:99`, `docs/RUNBOOK.md:102-106`). Rollback de edges possível por `deploy.yml` com `ref` de tag antiga.
- Migrations sem parada com disciplina expand-contract (`docs/ZERO_DOWNTIME_MIGRATIONS.md`).
- Reconciliação repo × banco automática: `migrations-drift`, `types-sync`, `schema.sql` e snapshot de policies.
- 21 runbooks por cenário.

##### Evidências (−)
1. **Runbooks de emergência errados** (dim. 7, item 2).
2. **Plantão sem ninguém**: `docs/runbooks/on-call.md:15-23` tem todos os contatos como `{{ ... }}`; `docs/HOTFIX.md:45` também; `docs/RUNBOOK.md:301` diz "Configurar no README".
3. **Rollback sem prova.** Nenhum registro de ensaio. O tempo "< 2 min" é estimativa.
4. **Migrations só para frente**, sem script de volta. 62 das 962 mencionam reversão no texto.
5. **Severidades conflitantes**: P1 a P4 com 30 min (`RUNBOOK.md:118-125`), S1 a S3 com 15 min (`on-call.md:10`), P0/P1 (`PROCESSOS.md:16`).
6. **Inventário semanal parado em 07/12.** `inventario/estado/banco.json` tem `medido_em` 2026-12-07, e o workflow roda toda segunda (`wf/inventario-estado-semanal.yml:24`). As rodadas de 14/12 e 21/12 não chegaram à `main`. Não está na lista do alerta de CI.
7. **Dois runbooks de erro no front se contradizem**: `erro-no-front.md:5, 17-18` ("não há alerta", "só roda com DSN") contra `error-logs.md:3-6` e `errorTracking.ts:192-201`.
8. **Sem smoke do front após deploy**: a Vercel publica no merge e nada versionado confere se o app abre. `scripts/prod-health-check.ts` e `smoke:target` não são chamados por workflow. O incidente de 12/10 (env vazia, app morto no boot, `docs/DEPLOYMENT.md:28-32`) voltaria a passar.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Deploy das edges indeterminado | **Parcial** | `AGENTS.md:79`: 176 = 176 em 02/12. Hoje são 190 no repo; a paridade só a API confirma |
| `deployed.txt` sem procedência | **Corrigido** | removido |
| Rollback de schema inexistente | **Aberto** por escolha | `docs/DEPLOYMENT.md:100-101` |
| 46 functions de IA sem breaker | **Parcial** | 22 usam `_shared/ai-gateway.ts:89-92`; 25 ainda não |
| Processo de incidente | **Parcial** | `RUNBOOK.md:116-135`, com severidades divergentes e sem contatos |

##### Ações corretivas
- **AC25.** Preencher o plantão (2 papéis bastam: dono e agente) e unificar em S1 a S3. Contato pessoal deve ficar fora do repo público.
- **AC26.** Smoke pós-deploy com `on: deployment_status` (evento que a Vercel emite): `curl` em `/`, checagem de `<meta name="app-version">` e um teste Playwright anônimo de `/auth`. Falha dispara alerta.
- **AC27.** Ensaiar rollback uma vez (front e uma edge), cronometrar e registrar em `docs/ROLLBACK.md`.
- **AC28.** Incluir o inventário semanal no alerta e investigar por que as PRs de 14/12 e 21/12 não entraram.

#### Integrações

**(+)** `callAi` único com retry, 30 s de teto e circuit breaker (`F/_shared/ai-gateway.ts:80-137`), usado por 22 functions. Breaker também em ElevenLabs, Twilio, Slack e webhooks (10 functions). Timeout em praticamente todo fetch externo. Retry com teto, `Retry-After` e esgotamento (`F/dispatch-webhook-retry/index.ts:106-201`). Degradação da busca visual para texto (`visual-search:238-300`). Diagnóstico de segredos sem expor valor (`secrets-health`). Comparador repo x produção no CI (`edge-surface-drift.yml`).

**(−)**
- **25 de 47** functions de IA ainda chamam o provedor direto, sem breaker nem retry: `ai-email-composer`, `analyze-sentiment-timeline`, `analyze-skill-gaps`, `analyze-win-loss`, `behavioral-analysis`, `detect-at-risk-deals`, `detect-coaching-opportunities`, `extract-coaching-actions`, `generate-executive-briefing`, `generate-loss-coaching`, `mine-win-loss-patterns`, `next-best-action`, `personal-assistant-stream`, `predict-deal-velocity`, `predict-quota-attainment`, `predictive-intelligence`, `race-commentary`, `revenue-forecast-ai`, `salesperson-coaching`, `semantic-index-entity`, `semantic-reindex-batch`, `semantic-search`, `semantic-search-universal`, `transcribe-call-recording`, `visual-search`.
- Breaker por isolate (`F/_shared/circuit-breaker.ts:3-6`) e o timeout **não aborta** a chamada em curso (`:85-93`).
- Provedor único de chat, sem alternativa (`ai-gateway.ts:14,36`).
- `send-multichannel-message` (WhatsApp/SMS) sem breaker; `sendTransactionalEmail` sem timeout (`F/_shared/transactional-email-sender.ts:16`).
- `email-bulk-send` processa até 10.000 rascunhos em uma requisição síncrona com pausas (`:63,113`): risco de corte pelo tempo máximo da function.
- **Pendências declaradas no próprio repo** (`PENDENCIAS.md`, rodada 01/12): remetente de e-mail, webhook do Slack e `OPENROUTER_API_KEY` ausentes. Se ainda valer, nenhum e-mail sai e o alerta de banco está cego. **NÃO VERIFICADO ao vivo.**

**Bitrix24, estado real:** já saiu do código executável. Não há `F/bitrix24-*`, entrada em `config.toml` nem variável em `.env.example`. Restam referências em 11 arquivos de functions (rótulos, comentários, testes, ex.: `F/_shared/sale-statuses.ts`), 12 de `src` e valores aceitos no schema. `PENDENCIAS.md` diz removido em 21/12. `SECURITY.md:148-149` ainda o cita.

| Achado de 02/09 | Estado | Evidência |
|---|---|---|
| 46 functions de IA sem breaker | **Parcial** (25) | lista acima |
| `twilio-call-*` fora do `config.toml` | **Corrigido** | `config.toml`, bloco "Callbacks de voz da Twilio" |
| Estado de deploy indeterminado | **Corrigido no processo** | `edge-surface-drift.yml` |
| `migrate-helper/` residual | **Corrigido** | diretório inexistente |

**Ações:** migrar as 25 para `callAi` (streaming com `timeoutMs` maior); lint proibindo `LOVABLE_AI_*_URL` fora de `_shared`. `AbortController` no breaker. `email-bulk-send` só enfileira e um cron drena. *Aceite:* com o provedor fora do ar, a 6ª chamada falha em menos de 100 ms.

---

### 14. Performance: **6,0/10** (peso ×1; em 02/09: 5,5)

Telas sob demanda, paginação em 26 arquivos e Web Vitals de campo. Pesam a carga inicial acima da meta e consultas que o banco corta em 1.000 linhas sem avisar.

**Conferido ao vivo (25/12)**

- Lighthouse e orçamento de pacote não rodaram na `main` (jobs pulados).

**Evidências (+)**
- 188 páginas carregadas sob demanda (`src/routes/lazyPages.ts`); Sentry, ExcelJS, QR e html2canvas por import dinâmico.
- PDF e markdown fora do pré-carregamento (`vite.config.ts:202-204` e regra do preload-helper).
- Paginação: `.range(` foi de 4 para 33 ocorrências em 26 arquivos; helper `src/lib/supabase/fetchAllRows.ts` em 18 consumidores; teste-guarda `pagination-guard.test.ts`; `chunkedIn` contra URL longa.
- TanStack Query: `staleTime` 60 s, sem refetch no foco, sem retentar 401/403 (`App.tsx:59-76`). Web Vitals enviados (`src/lib/webVitals.ts`).
- Orçamento por chunk bloqueia PR (`pr-checks.yml:794`).

**Evidências (−)**
- **Uma linha arrasta a arena de corrida para o carregamento inicial.** `src/routes/AppRoutes.tsx:9` importa `RaceTransitionWrapper` do barrel `@/components/race`. O grafo estático a partir de `main.tsx`/`App.tsx` tem 253 módulos e 33.011 linhas; importando o arquivo direto cai para 119 módulos e 16.785 linhas: **134 módulos, 16.226 linhas e 512 KB de fonte** só por causa do barrel. O empacotador pode descartar parte; `package.json` não declara `sideEffects`, então o ganho real precisa de medição no build.
- **Carga inicial acima da meta.** `vendor` (284,4 KB gzip na medição registrada em `check-bundle-budget.mjs:41-43`) mais `vendor-data` (54) já somam 338 KB, contra 250 KB do critério, sem contar motion, ícones, datas e entrada. O orçamento é por chunk: não há teto para a soma inicial, e chunk sem nome conhecido só aparece como "untracked".
- **Truncamento silencioso em 1.000 linhas.** 582 leituras sem `limit`/`range`/`single` (de 1.031), 355 com `select('*')`. `sales` tinha 957 linhas em 12/11 (`docs/PERFORMANCE_CONSULTAS_SEM_LIMITE.md`), a 4% do corte, e **não está** na lista do teste-guarda, que só cobre `activities`, `tasks` e `deal_stage_history` (`pagination-guard.test.ts:23`). Leem `sales` inteira: `useFunnelStatusCounts.ts:24`, `useProspectingFunnel.ts:20`, `useClientPredictions.ts:22`, `useLeadScoring.ts:87`, `ClientHealthScore.tsx:88`; quase inteira: `usePipeline.ts:119`, `useMultiplePipelines.ts:94`. Também `commissions` (`useCommissions.ts:76`) e `lead_score_history` (`useLeadScoring.ts:66`, 1.221 linhas em agosto, **já acima do corte**).
- **Paginação sem ordenação.** 13 de 21 usos de `fetchAllRows` não têm `.order()` (ex.: `useBISDR.ts:149`, `useBICloser.ts:201,292`, `RankingCompetitivo.tsx:53`, `salesService` está correto). Sem ordem estável, o Postgres pode repetir ou pular linhas entre páginas.
- **Service worker guarda respostas autenticadas.** `vite.config.ts:54-63`: `NetworkFirst` para todo `*.supabase.co`, 5 min, 50 entradas, chave só pela URL. Se a rede passar de 5 s, entrega a cópia guardada, inclusive de outro usuário quando o logout foi por expiração (dimensão 2). Alcança também `/auth/v1`.
- Atualização periódica em 53 arquivos (63 ocorrências de `refetchInterval`), várias de 10 a 30 s, além de 62 canais de tempo real.
- Virtualização em 5 telas; debounce em 6 usos do hook comum. Quadros do funil renderizam todos os cartões.
- `framer-motion` em 377 arquivos e 860 `useMemo`/`React.memo`; `index.css` com 79 KB.
- Lighthouse só na rotina semanal, com limites frouxos (LCP 9,5 s, nota 0,45) e falha convertida em aviso (`qa-exhaustive.yml:128`).
- `icon-192.png` tem 140 KB, maior que o de 512 (100 KB); `public/avatars` tem 260 KB.
- `esbuild: { drop, pure }` em `vite.config.ts:183-189` com Vite 8: conferir no pacote final se a remoção de `console.*` ainda ocorre.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| 4 `.range` para 1.022 `.select` | Parcial | 33 para 1.208 |
| PDF e markdown na entrada | Corrigido no pré-carregamento | `vite.config.ts:202-204`; meta de 250 KB ainda estourada |
| Virtualização em 3 locais | Parcial | 5 |
| Debounce em 4 buscas, com duplicata | Parcial | 1 definição, 6 usos |
| Cache do service worker sem limpeza no logout | Parcial | Limpa só em `AuthContext.tsx:170` |

**Ações**
1. `AppRoutes.tsx:9`: `import { RaceTransitionWrapper } from '@/components/race/RaceTransitionWrapper';`. *Aceite:* `bundle-stats` sem `RaceArena`/`TrackScenery` no chunk de entrada.
2. Funis e contagens por RPC de agregação (a lista R1 já está em `PERFORMANCE_CONSULTAS_SEM_LIMITE.md`); incluir `sales`, `commissions`, `lead_scores` e `lead_score_history` no teste-guarda.
3. `fetchAllRows` exigir ordenação: teste-guarda que reprova uso sem `.order(`.
4. Service worker: remover a regra de `supabase.co` ou restringir a rotas públicas:
```ts
urlPattern: ({ url, request }) =>
  url.hostname.endsWith('.supabase.co') &&
  url.pathname.startsWith('/storage/v1/object/public/') &&
  !request.headers.has('authorization'),
```
5. Orçamento da soma inicial (chunks de `modulepreload` + entrada) em `check-bundle-budget.mjs`, com teto no valor atual.

---

### 15. Qualidade de código: **7,5/10** (peso ×1; em 02/09: 7,5)

Lint sem avisos, formatação, tipos e ganchos de commit obrigatórios, sem pendência solta no código. Não sobe porque a falha de gravação raramente chega ao rastreamento e há 189 exceções de lint.

**Evidências (+)**
- 0 `console.log` fora do logger; `no-console` como erro (exceto `warn`/`error`); logger estruturado com mascaramento de dados pessoais (`src/lib/log/logger.ts`, `pii.ts`).
- 0 TODO/FIXME/HACK reais (10 ocorrências textuais, todas falso positivo). Só 1 `catch` vazio sem comentário (`useWebhookReplayPersistence.ts:81`), de 315.
- `lint` com `--max-warnings 0`, `format:check`, `typecheck`, complexidade e dependências no CI (`pr-checks.yml:127-156`).
- `lint-staged` declarado; husky com pre-commit e commit-msg; commitlint com tipos e escopos fechados.
- Erros de leitura vão para rastreamento por um `QueryCache` global (`App.tsx:48-55`).

**Evidências (−)**
- **Falha de gravação quase nunca chega ao rastreamento.** O registro está em `defaultOptions.mutations.onError` (`App.tsx:93-107`), que o TanStack Query substitui quando a mutation define o seu. 427 das 532 mutations definem `onError` próprio e nenhuma chama o rastreamento; não há `MutationCache`. O usuário vê um aviso e o time não fica sabendo.
- **189 diretivas `eslint-disable`** em 138 arquivos: 147 de `no-restricted-syntax` (o cast duplo), 36 de `react-hooks/exhaustive-deps`, 5 de `no-explicit-any`, 1 de `no-console`. Com `--max-warnings 0`, cada exceção foi silenciada em vez de corrigida.
- `eslint-plugin-react-hooks` só com 2 regras; `tseslint.configs.recommended` sem as regras com tipos. `no-floating-promises` e `no-misused-promises` pegariam parte das gravações ignoradas da dimensão 11.
- 154 `console.warn/error` em produção fora do logger, contra 6 arquivos que usam o logger. Vão para o console do usuário sem mascaramento.
- 83 `catch` só com comentário e 14 que registram apenas em desenvolvimento (ex.: `useSessionManagement.ts:98-102`): em produção a falha some.
- ESLint ignora `**/*.config.*` e parte de `scripts/`.
- Aviso de erro global mostra `err.message` cru do Postgres (`App.tsx:102-106`), apesar de existir `src/lib/mensagemDeErro.ts`.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| `--no-verify` institucionalizado em `AGENTS.md` | Corrigido | `AGENTS.md:56`: "Nunca `--no-verify`" |
| `lint-staged` não declarado | Corrigido | `package.json`, `^17.7.0` |
| `.eslintrc.json` morto, relatórios fabricados | Corrigido em parte | `.eslintrc.json` e `quality-gate.sh` removidos; `TEST_QUALITY_REPORT.md` existe na raiz (dimensão 17) |
| Functions sem lint | Corrigido | `deno lint` com ratchet (`wf/pr-checks.yml:398-406`) |

**Ações**
1. `tseslint.configs.recommendedTypeCheckedOnly` limitado a `no-floating-promises` e `no-misused-promises`, com baseline.
2. Trocar `console.*` por `logger.for()`; depois tirar o `allow` da regra.
3. Mover o registro para `new MutationCache({ onError: e => captureException(e, 'GlobalMutationError') })` no `QueryClient`, como já se faz com `QueryCache`, e deixar no `defaultOptions` só o aviso, com `mensagemDeErro`. *Aceite:* mutation com `onError` próprio gera registro em `error_logs`.

---

### 16. Segurança: **5,0/10** (peso ×3; em 02/09: 4,5)

Assinatura de webhooks, CORS, cabeçalhos e XSS foram corrigidos desde setembro. A nota só chega a 5,0 porque a chave mestra do banco oficial segue no histórico público sem troca registrada, e seguem abertos o relatório público e o detalhe interno em respostas de erro.

**Conferido ao vivo (25/12)**

- **[CRÍTICO] Chave `service_role` do projeto oficial no histórico Git público.** Confirmado nesta sessão por varredura do histórico completo, sem exibir o valor: chave emitida em 04/08/2026, válida até 2036, versionada entre 24/08 e 03/09/2026 em cinco scripts já removidos. O commit está identificado em `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:106,467`. `docs/SECRETS_ROTATION.md` §4 não registra nenhuma troca. Se ainda funciona: NÃO VERIFICADO (a credencial não foi testada).
- **[ALTO] Webhook de entrada do Bitrix24 no histórico**, em código de janeiro de 2026 já removido. Não consta nos documentos de rotação. O caminho exato foi passado ao dono fora deste arquivo, para não facilitar o uso antes da revogação.
- CodeQL: 42 alertas abertos, 12 altos. Em produção: `CallLibrarySearch.tsx:32,38`, `briefingHelpers.ts:59` e `F/helpdesk-sync/index.ts:80`; entre os médios, `public/sw.js:53` e `F/_shared/http-envelope.ts:66`.
- Dependabot sem alertas abertos, `npm audit` de produção verde, varredura de segredos com 0 alertas e proteção de push ativa.
- O HTML responde com `access-control-allow-origin: *`; impacto baixo, porque não há cookie de sessão.

##### Evidências (+)
- **Assinaturas de webhook sólidas**: HMAC em tempo constante, anti-downgrade de esquema, falha fechada, janela de 5 min em Resend, SendGrid e malha de eventos (`F/_shared/webhook-auth.ts:103-169,378-440`). Twilio verificada nas duas functions, por tenant (`twilio-call-status:121-134`, `twilio-call-twiml:118-131`).
- **Wrapper 500 corrigido**: `{requestId, error: "internal_error"}` (`request-id.ts:106-119`).
- **CORS por allowlist** com padrão seguro sem env (`F/_shared/cors.ts:24-34,96-116`).
- **Headers HTTP na Vercel**: X-Frame-Options, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, CORP (`vercel.json`). CSP aplicada por `<meta>` com `script-src 'self'`, sem `unsafe-inline` nem `unsafe-eval` (`index.html:65`), e coletor de violações.
- **XSS**: os 3 `dangerouslySetInnerHTML` são CSS estático ou de configuração (`chart.tsx:80`, `DailyActivityRanking.tsx:373`, `MetasAtividades.tsx:159`); Markdown sem HTML cru.
- **Injeção**: nenhum SQL montado em function; filtros PostgREST interpolados só com ID resolvido no servidor (`personal-assistant-stream:78`, `generate-urgent-client-tasks:158`).
- **SSRF** tratado em webhooks (https, bloqueio de rede privada e allowlist no banco: `dispatch-webhook:25-42,173-193`), `winloss-webhook-dispatcher:306` e `simulate-load:73`.
- **Toll fraud**: E.164, allowlist de DDI e limite por usuário (`twilio-click-to-call:20-120`).
- **CSRF**: autenticação por header Bearer, sem cookie de sessão; risco baixo.
- Upload com assinatura de bytes em PDF, STT e transcrição (`receive-quote-webhook:331`, `elevenlabs-stt:84`, `transcribe-call-recording:118`).

##### Segredos no repositório inteiro
Varredura própria (24 padrões; ignora binários, `graphify-out` e arquivos acima de 6 MB). **Nenhum segredo real ativo encontrado nos arquivos atuais**; o que está no histórico aparece no bloco acima.

| Local | Tipo | Classificação |
|---|---|---|
| `src/integrations/supabase/env.ts:12` | chave `sb_publishable_` | Pública por desenho |
| `supabase/migrations/20260418124334_…sql:56`, `20260512213243_…sql:74` | JWT `role=anon`, projeto `saejqkojleeaxzrslzfg`, exp. 2035 | Publicável, de projeto antigo |
| `20260512214007_…sql:37`, `20260726202421_…sql:15`, `20260726202545_…sql:12` | JWT `role=anon`, projeto `rapjswienfhkobhlamxb`, exp. 2036; os dois últimos dentro de comando de cron | Idem |
| `supabase/migrations/20260522130044_…sql:21` | senha de conta admin substituída por marcador | Senha original esteve versionada; `PENDENCIAS.md` lista a rotação como **pendente**. Rodar a migration em ambiente novo cria admin com o marcador, que é público |
| `supabase/seed.sql:28` | senha de admin de teste local | Domínio `.test`; nunca rodar em produção |
| `docs/estado/10_EDGE_FUNCTIONS.md:181` | trecho truncado de JWT | Inócuo |
| ocorrências em `*.test.mjs`, `docs/**/vercel*`, `*.yml` | placeholders e IDs de projeto | Falso positivo |

Histórico do Git: varrido por completo depois desta tabela; resultado no bloco "Conferido ao vivo". O secret scanning do GitHub mostra 0 alertas, ou seja, não detectou a chave.

##### Evidências (−)
1. **[CRÍTICO]** Escalada pelo embed público (dim. 3, item 1).
2. **[ALTO] Mensagem interna em ≈126 functions.** O `try/catch` local devolve `e.message` antes de o wrapper agir; 38 devolvem erro do banco direto. Públicas ou expostas a parceiro: `receive-quote-sync:227,256,277,287`, `receive-quote-webhook:425,433`, `receive-catalog-sync:213`, `receive-pode-fechar:299`, `webauthn:436`. A contagem é heurística.
3. **[ALTO] Repositório público com `supabase/schema.sql` completo**, policies, relatórios de falhas e dados de contas: `docs/estado/08_ADMIN_SEGURANCA.md:91-92` traz 2 e-mails de contas com papel; `docs/DR_PLAN.md:49-53`, `DevOnly.tsx:9` e a migration de admin trazem outros. A PII do seed foi anonimizada. Visibilidade confirmada ao vivo: público.
4. **[ALTO] Nenhuma rotação registrada** (`docs/SECRETS_ROTATION.md:175-184`: tabela vazia desde 01/10/2026, com a dos secrets de CI pendente). Os 5 JWTs anon seguem nas migrations.
5. **[MÉDIO] A CSP em vigor bloqueia áudio do próprio sistema.** Sem `media-src`, vale `default-src 'self'` (`index.html:65`): ficam barrados a gravação por URL assinada do Supabase (`CallRecordingPlayer.tsx:82-85`), a voz sintetizada em `blob:` (`useElevenLabsVoice.ts:156-164`) e em `data:` (`AIAssistantSettings.tsx:97-99`). `connect-src` também não inclui o Sentry (`errorTracking.ts:42-49`): ligar o DSN não enviará nada.
6. **[MÉDIO] `microphone=()` desliga o microfone do próprio site** (`vercel.json:39,76`) enquanto o app usa (`useElevenLabsVoice.ts:218`, `useVoiceNavigation.ts:50`). Já registrado internamente em 14/12 (D050) e segue igual; o doc recomenda `microphone=(self)`.
7. **[MÉDIO] CORS `*` residual**: `http-envelope.ts:12,27,69` e `rate-limit.ts:15,217` usam o objeto estático (`cors.ts:122-125`). O padrão `promo-champions-v2-1*.vercel.app` (`cors.ts:29`) aceita projeto de terceiro com esse prefixo. Impacto baixo porque não há cookie.
8. **[MÉDIO] Rate limit em memória** e, em 20 functions, por `X-Forwarded-For` forjável (`rate-limit.ts:10-13,55-61`). Com chave tirada do JWT **sem verificar** antes do `getUser`, nas functions com `verify_jwt=false` um token forjado com o `sub` de outra pessoa esgota a cota dela (`:63-87`; com `verify_jwt=true` o gateway barra antes). Públicas **sem limite algum**: `csp-report` (grava com service_role e lê o corpo inteiro antes de medir, `:29-30`), `ip-gate`, `inbound-email-webhook`, `receive-catalog-sync`, `receive-pode-fechar`, `eventos-inbox`, `webauthn`.
9. **[MÉDIO] LGPD e IA**: 47 functions enviam conteúdo a DeepSeek/OpenRouter; **nenhuma** usa as máscaras de `pii.ts` (transcrições, nomes e notas de clientes). Nem `docs/LGPD.md` nem os docs de segurança citam esses operadores ou transferência internacional.
10. **[MÉDIO] Tokens em texto puro**: `api_tokens.token` (`schema.sql:29784`) e `report_embed_tokens.token`. Leitura do banco dá os tokens prontos para uso.
11. **[BAIXO] SSRF cego no push**: `push-subscribe` aceita qualquer `endpoint` (`:96-118`) e `send-push-notification:300` faz POST nele. A resposta não volta ao usuário.
12. **[BAIXO]** `dispatch-webhook` segue redirecionamentos (`:229`): host liberado pode redirecionar para fora da allowlist.
13. **[BAIXO]** Nomes sem `escapeHtml` em e-mails: `send-churn-alert-email:47`, `send-alert-notifications:55`, `sdr-consecutive-alerts:168,267`, `access-denied-alerts:63`.
14. **[BAIXO]** Comparação de segredo não constante: `generate-coaching-actions:59`. Descadastro usa a service_role como chave HMAC se faltar `UNSUBSCRIBE_SECRET` (`F/_shared/unsubscribe.ts:18-24`).
15. **[BAIXO]** Upload de gravação sem limite no cliente e com extensão do nome do arquivo (`useUploadCallRecording.ts:36-46`); depende do bucket (NÃO VERIFICADO). Sem antivírus.
16. Pen test externo: sem evidência. `docs/SECURITY_HEADERS.md` ainda descreve hospedagem no Lovable.

##### LGPD, o que existe
Consentimento (`consent_records`) checado em execução para gravação (`twilio-click-to-call:224-231`, `twilio-call-twiml:133-155`); opt-out em todos os canais com falha fechada (`send-multichannel-message:288-306`); fila do titular com tela admin; anonimização, varredura de JSONB e retenção (`docs/LGPD.md`, `schema.sql:11361,12074`). Geocodificação só envia CEP ou cidade e recusa endereço, CPF e CNPJ (`F/geocode-proxy/index.ts:56-84`). Faltam: operadores de IA, exportação automática (portabilidade) e nome do encarregado.

##### Achado de 02/09 → hoje

| Achado de 02/09 | Estado | Evidência |
|---|---|---|
| Repo público com PII | **Parcial** | `AGENTS.md:32,67` assume público; seed anonimizado; e-mails restantes no item 3 |
| Twilio sem assinatura; click-to-call sem E.164 e sem limite | **Corrigido** | acima |
| `err.message` no wrapper (170) + 31 arquivos | **Parcial**: wrapper corrigido, ≈126 catches locais abertos | item 2 |
| 5 JWTs anon em migrations, 1 em script, 1 em doc | **Parcial**: script limpo; 5 continuam; rotação não registrada | tabela |
| CORS `*` em 154/170 | **Corrigido na essência** | item 7 |
| `log-web-vitals` sem auth, limite contornável | **Parcial**: validação estrita, corpo limitado, limite ainda em memória | `:69-76` |
| `report-embed-public` com token na query | **Parcial** | `:177` |
| Clickjacking; CSP com `unsafe-*`; `connect-src` amplo | **Corrigido** os dois primeiros; `connect-src https://*.supabase.co` **aberto** | `vercel.json:18`, `index.html:65` |
| Endereços de clientes no Nominatim | **Corrigido** | `geocode-proxy:56-84` |
| Preconnect para projeto morto | **Corrigido** | `index.html:54-55` |
| `npm audit` crítico/alto | **Corrigido** em produção | job verde na `main` e 0 alertas do Dependabot (ao vivo) |
| Sem pen test | **Aberto** | sem evidência |

##### Ações
1. **P0:** embed, cadastro, MFA (dims. 2 e 3).
2. **P0:** repo privado, ou remover `docs/estado/08`, e-mails e relatórios de falha abertos.
3. **P1, mensagens internas:** helper único e codemod.
   ```ts
   // _shared/http-envelope.ts
   export function respostaDeErro(req: Request, ctx: RequestIdContext, e: unknown, status = 500) {
     ctx.log('error', 'handler_failed', { error: e instanceof Error ? e.message : String(e) });
     return new Response(JSON.stringify({ error: 'internal_error', requestId: ctx.requestId }),
       { status, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
   }
   ```
   Mais lint com baseline. *Aceite:* a contagem de respostas com mensagem interna cai a zero, fora as de validação.
4. **P1, headers** (`vercel.json` e `index.html`): `media-src 'self' blob: data: https://usyxfpqlsspldubptrdl.supabase.co`; `connect-src` com o projeto exato e o host do Sentry; `microphone=(self)`. Depois promover a CSP de Report-Only para aplicada. *Aceite:* tocar gravação e ditar por voz sem violação no console.
5. **P1:** `http-envelope` e `rate-limit` recebendo `req` e usando `getCorsHeaders(req)`.
6. **P1:** rotacionar senha do admin exposta, chaves legadas (roteiro pronto em `SECRETS_ROTATION.md` §3.5) e segredo do cron; registrar a data. Trocar o marcador da migration de admin por `gen_random_uuid()::text` em ambiente novo.
7. **P2:** rate limit persistente no molde de `check_report_embed_rate` para os públicos e os de custo; mascarar PII antes da IA (`maskFreeText`) e registrar DeepSeek/OpenRouter no `LGPD.md`; guardar hash SHA-256 dos tokens; validar host do endpoint push; `redirect: 'manual'` em webhooks.

---

### 17. Testes: **6,5/10** (peso ×2; em 02/09: 6,5)

De 185 para 849 arquivos de teste, com 3.249 testes do front verdes e cobertura real de 28,17%. Não sobe porque nenhum fluxo de ponta a ponta protege uma PR, 15 suítes de SQL não rodam e o piso configurado é de 4,64%.

**Conferido ao vivo (25/12)**

- Unit Tests: 554 arquivos e 3.249 testes verdes, 2 pulados, 6min14s.
- Cobertura real: linhas 28,17%, branches 24,01%, funções 23,21%. O piso de 4,64% permite perder 23 pontos sem reprovar.

##### Contagem

| Tipo | Arquivos | Casos (aprox., por regex) | 02/09 |
|---|---:|---:|---:|
| Vitest `.test.ts` (unidade) | 219 | 1.653 | 54 no total |
| Vitest `.test.tsx` (componentes e hooks) | 336 | 1.407 | incluído acima |
| E2E Playwright | 50 | 510 (inclui ganchos) | 46 |
| Acessibilidade (axe) | 1 | 10 rotas, 2 medidas | 1 |
| Deno nas edges | 156 | 1.162 | 82 |
| Deno de contrato em migrations | 3 | 26 | 2 |
| SQL | 51 | cerca de 404 asserções | 4 suítes |
| Node (scripts) | 30 | 361 | não contado |
| Python (scripts) | 2 | não contado | não contado |
| Carga k6 | 1 | 1 cenário | 1 |
| **Total** | **849** | | **185** |

Os casos são estimados por padrão de texto e não expandem `it.each`. O comentário de `wf/qa-exhaustive.yml:219-220` cita 206 testes em `page-smoke` e 85 em `chromium-desktop`.

##### Evidências (+)
- **Vitest cresceu 10 vezes em arquivos**: 54 → 555. Há 24 arquivos que tratam de comissão, premiação ou bônus.
- **Dinheiro tem prova no banco**: transições de comissão, reabertura de venda, quórum, concessão de prêmio e escopo por papel na cadeia de dinheiro (`supabase/tests/rls_cadeia_de_dinheiro_assertions.sql`, com `SET LOCAL ROLE`).
- **Deno unitário bloqueia merge** (`deno-tests` no gate). As suítes live são 9 e estão nomeadas com motivo (`tests/deno-live-tests.json`).
- **Flaky tratado com honestidade**: `--retry=2` com relatório, quarentena com prazo que vence, e **0 specs em quarentena** (`tests/flaky-quarantine.json`).
- **O denominador da cobertura ficou honesto**: `src/**` em vez de 16 arquivos (`vitest.config.ts:36-42`).
- Fábricas e mocks compartilhados (`src/test/factories.ts`, `g3SupabaseFake.ts`, `supabaseTabelasMock.ts`), usados em 28 arquivos.
- Guarda contra spec órfão (`scripts/check-test-spec-patterns.ts`, `wf/pr-checks.yml:319-320`).

##### Evidências (−)
1. **Piso global de 4,64% de linhas** (`coverage-baseline.json`), 3,72% de branches. Longe dos 70% pedidos em lógica crítica. O universo tem 2.289 arquivos e cerca de 384 mil linhas.
2. **O piso está velho.** O `_comment` diz "medido em 28/09" e os 4,64% já constavam no inventário de QA de dezembro (`docs/qa/01-INVENTARIO.md:229`). Em 27/10 havia 67 arquivos de teste (`RELATORIO_CI.md`); hoje são 555. A cobertura real é 28,17% (ao vivo) e o piso segue 4,64%: o ratchet deixa cair todo o ganho sem reprovar.
3. **A escada desce, embora diga que só sobe.** `src/services/`: 18,7% → 16,5% (`docs/estado/15_PLANO_COBERTURA_MODULOS.md`, histórico) → **13,5%** hoje (`coverage-ladder-baseline.json`), e a última queda não está no histórico. A meta era 40%. `src/lib/race/` tem piso 0. `useCommissionRate.ts` tem 37,5% e `useMoverDeal.ts`, 42,8%.
4. **Nenhum fluxo de ponta a ponta protege um PR.** Ver dimensão 5, item 6. Os specs de RLS do vendedor, de mascaramento de custo e de acesso anônimo ficam de fora (`wf/pr-checks.yml:582-585`). A alternativa semanal nunca terminou até 14/12 (`wf/qa-exhaustive.yml:210-214`).
5. **15 das 51 suítes SQL não são executadas por nenhum caminho de CI** (14 sem runner algum; `anon-grant-estado` só no `db-probe` manual). Entre as 14: `comissao_regras_resolucao`, `premio_rank_top_mesma_regra`, `aprovacao_orcamento_email_rn24`, `sync_quote_status_oficial`, `revoga_anon_em_ddl`, `desfecho_da_venda`, `v4_callback_contrato_gifts`. É o mesmo defeito que `run-sql-tests.sh:160-165` diz ter corrigido em outras suítes.
6. **As suítes SQL rodam contra produção.** Mesmo com `ROLLBACK`, tomam locks e avançam sequences. Sem conexão, são puladas em verde (`run-sql-tests.sh:88-106`).
7. **Edges**: 57 de 190 functions têm teste próprio (30%; era 16%). Sem teste: `sales-dispatch`, `credit-dispatch`, `snapshot-forecast`, `check-quote-expiration`, `pricing-intelligence`, `whatsapp-inbound-webhook`, `multichannel-status-webhook`. Não há cobertura instrumentada em Deno.
8. **Testes que leem código em vez de executá-lo**: 42 de 156 arquivos Deno e 34 de 555 vitest. Exemplo: `supabase/functions/receive-quote-sync/security_test.ts:8, 28`. Provam que um texto existe, não que a regra funciona.
9. **Acessibilidade mede 2 de 10 rotas.** As 8 autenticadas dependem de `LOVABLE_BROWSER_AUTH_STATUS`, que nenhum workflow define (`tests/a11y/axe-sweep.spec.ts:5, 88`). As duas medidas são o login e a página 404.
10. **333 dos 555 arquivos vitest usam `vi.mock`.** Sem integração real com o banco, o erro de contrato entre front e SQL só aparece em produção.
11. RLS: 112 de 445 tabelas são tocadas por alguma suíte (`sql-coverage-matrix.md`, 17/12).

##### `TEST_QUALITY_REPORT.md` é honesto?
Sim, e está vencido. Declara o que não sabe e desmente a versão fabricada. Os números são de 02/09.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Cobertura de 16 arquivos | **Corrigido** no escopo | `vitest.config.ts:42`; o valor real é 28,17% de linhas |
| Edges com 16% testadas | **Parcial** | 30% (57 de 190) |
| Financeiras sem teste | **Parcial** | comissão e prêmio cobertos em SQL e front; despacho e forecast não |
| E2E se desarma sem secret | **Trocado por outro problema** | credencial inválida reprova, mas o job não roda em PR |
| Spec órfão | **Corrigido** | guarda no CI |
| Carga no projeto errado, engolindo falha | **Parcial** | reescrita com thresholds; não executa (dim. 5, item 8) |

##### Ações corretivas
- **AC29.** Com o banco descartável de AC2, ligar as 14 suítes. Trocar a lista manual por varredura de `supabase/tests/*_assertions.sql`, com lista explícita de exceções.
  Aceite: arquivo novo entra no CI sem editar o runner.
- **AC30.** Religar E2E em PR em duas fatias: `page-smoke` anônimo (34 testes verdes, `wf/pr-checks.yml:589-591`) já; o restante contra o banco descartável.
- **AC31.** Regenerar o piso com a medição do último run e reprovar quando o real superar o piso em mais de 1 pp sem atualização.
- **AC32.** Metas por módulo de dinheiro: `src/services/` e `src/hooks/sales/` a 70%.
- **AC33.** Trocar os testes que leem fonte, nas functions de dinheiro e webhook, por chamadas ao handler com requisição real.
- **AC34.** Definir a sessão do sweep de acessibilidade a partir de `E2E_*` no ambiente de teste.

---

### 18. Tipagem: **7,5/10** (peso ×2; em 02/09: 7,0)

`strict`, quatro `any` no projeto inteiro e tipos gerados do banco a cada migration. Faltam validar resposta de servidor e eliminar as conversões forçadas.

**Evidências (+)**
- `strict: true`, `noImplicitReturns`, `noFallthroughCasesInSwitch` (`tsconfig.app.json`); 4 `any` explícitos em 2 arquivos, 0 `as any`, 0 `@ts-ignore`, 1 `@ts-expect-error` justificado.
- `types.ts` (28.895 linhas) gerado do banco oficial por `types-sync.yml` (a cada migração na main e às segundas), com verificação de divergência no PR (`pr-checks.yml:831-856`).
- Catraca estrita: `tsconfig.strict.json` liga `noUncheckedIndexedAccess`, `noUnusedLocals` e `noUnusedParameters`; baseline de **777** erros em 296 pares arquivo+código; erro novo reprova o PR.

**Evidências (−)**
- `as unknown as`: 151 em 117 arquivos (110 em hooks). Ao lado, **148 `as never` em 80 arquivos**, que nenhuma regra vigia. Somados são 299 fugas de tipo, contra 219 contadas em 02/09 só pelo primeiro padrão.
- **64 desses `as never` já são inúteis:** estão em `.from('x' as never)`/`.rpc('x' as never)` cujo nome existe no `types.ts` atual (20 tabelas, 44 funções), inclusive em `transition_sale_status` e `transition_commission_status`. Desligam a checagem de parâmetros justamente na mudança de etapa e no pagamento de comissão.
- `parseRows<T>`/`parseRow<T>` são cast genérico com outro nome (`src/lib/supabase/parseRows.ts:22-28`). O comentário do arquivo e `TYPE_DEBT.md` recomendam `rowsWith(schema, …)`, que **não existe**: ficou só o comentário (`:30-33`).
- **Nenhuma resposta de servidor validada em execução:** 167 `functions.invoke`, 0 em arquivo que use zod. Zod aparece em 21 arquivos, só para formulários e entrada.
- `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes` desligados no build; 97 `!.`.
- `tsconfig.strict.json` cita `check-typecheck-strict.mjs` e `typecheck-strict-baseline.json`, que não existem (os nomes reais são `check-typecheck-baseline.mjs` e `typecheck-baseline.json`).

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| 219 `as unknown as` sem regra | Parcial | 151, com regra e 147 exceções; `as never` cresceu fora da regra |
| `noUncheckedIndexedAccess` desligado | Parcial | Só na catraca, 777 erros |
| Tipos gerados à mão | Corrigido | `types-sync.yml` |
| Sem validação de resposta | Aberto | 0 de 167 |

**Ações**
1. Remover os 64 `as never` obsoletos (mudança mecânica) e proibir novos:
```js
{ selector: 'TSAsExpression[typeAnnotation.type="TSNeverKeyword"]',
  message: 'Regenere types.ts em vez de usar `as never`.' }
```
2. `invocar(nome, schema, body)` com `schema.parse(data)`, começando por webauthn, IA, cotações e saúde operacional.
3. Implementar `rowsWith` ou corrigir os textos que a citam.
4. Zerar `noUnusedLocals`/`noUnusedParameters` (cerca de 10 erros) e promovê-las ao `tsconfig.app.json`.

---

### 19. Validação: **6,0/10** (peso ×2; em 02/09: 5,5)

Validadores brasileiros completos e gate que impede function nova sem validação. A maior parte do legado segue sem schema, nos dois lados.

#### Servidor

**(+)** 13 functions com zod/contrato versionado (`F/_shared/webhook-validator.ts`), 34 com `_shared/validation.ts`; gate no CI (`scripts/lint-input-validation.ts`, em `edge-functions-guards.yml:130`) impede function nova sem validador. Bons exemplos: `receive-catalog-sync:159-190`, `twilio-click-to-call:102-131`, `external-db-bridge:178-192` (allowlist de colunas), `receive-quote-sync:185-213` (URL do PDF).

**(−)**
- **89 de 136** leem corpo sem schema; a allowlist do lint tem **122** isenções (`scripts/input-validation-lint-allowlist.txt`).
- Tipo só por `as`: `sequence-enroll:39`, `email-composer-bulk:174`, `collect-race-powerup:30`, `calculate-committee-coverage:19`.
- Só 11 limitam o tamanho do corpo. `receive-quote-webhook:115` lê tudo antes do teto de 10 MB do PDF (`:323`).
- Três implementações de HMAC/comparação além do módulo (`receive-catalog-sync:55-74`, `receive-design-sync`, `receive-quote-sync`), e zod em duas versões (`npm:zod@3` e `deno.land/x/zod@v3.22.4`).
- `receive-quote-sync` V4 grava colunas externas em `quotes` sem checar tipo ou faixa (`:236-249`).
- `ranking-api` aceita pontuação sem limite de faixa (`:270-303`).

| Achado de 02/09 | Estado | Evidência |
|---|---|---|
| 109/170 sem schema | **Parcial**: 89/136 | medição |
| `ranking-api` sem validar e-mail | **Corrigido** | `:142-144` |
| `click-to-call` sem E.164 | **Corrigido** | `:36-66` |
| Schema compartilhado front/back só em webhooks | **Aberto** | sem pacote comum em functions |

**Ações:** `parseBody(req, schema, maxBytes)` em `_shared` (limite + JSON + zod + 422 padrão); aplicar primeiro em `email-bulk-send`, `email-composer-bulk`, `sequence-enroll`, `workflow-executor`, `ranking-api`, `send-multichannel-message`, `external-db-bridge`. *Aceite:* allowlist cai de 122 para menos de 60 e corpo inválido devolve 422 com o campo.

#### Frontend

**Evidências (+)**
- 16 formulários com react-hook-form, os 16 com `zodResolver`.
- Validadores BR completos e testados: CPF, CNPJ (inclusive alfanumérico), CEP e telefone com DDD real (`src/lib/validators/brDocuments.ts`) e invólucros zod (`brSchemas.ts`).
- Markdown só por `react-markdown` sem HTML bruto. Os 3 usos de `dangerouslySetInnerHTML` são CSS estático ou de configuração (`MetasAtividades.tsx:159`, `ui/chart.tsx:80`, `DailyActivityRanking.tsx:373`).
- Importação de clientes com triagem de e-mail e telefone (`src/lib/clientImport.ts`) e leitor CSV próprio com testes. Prova de aprovação com sha256 e caminho por orçamento (`useQuoteApprovalEvidence.ts:77-91`).
- Neutralização de fórmula em `src/utils/csvExport.ts:6-11`, `excelExporter.ts:18` e `reportDownload.ts:74,137`.

**Evidências (−)**
- **Injeção de HTML armazenada no mapa de clientes.** `src/components/map/ClientsMap.tsx:157-169` monta o balão com `${client.name}`, `company`, `email` e `phone` sem escapar e entrega a `bindPopup`, que interpreta HTML. O dado chega por cadastro, importação CSV ou integração, sem restrição de `<`. A CSP (`script-src 'self'`) impede script, mas não formulário falso, link ou imagem externa (`img-src https:`).
- **Só 17 arquivos usam `FormField`, contra 327 com campos de entrada** (`<Input`, `<Textarea`, `<Select`; inclui filtros e buscas). O padrão segue `useState` com `if`: ex. `Fornecedores.tsx:46-61` valida CNPJ e telefone, mas não o e-mail; `MQLQualificationForm.tsx:60`.
- `brCpfOrCnpjField` e `brCnpjField` só são usados em teste. Validação de documento em 1 tela (fornecedores); cliente não tem campo de documento.
- Limites ausentes: `CreateSaleDialog.tsx:48-65` (nome, produto e valor sem máximo; `source` é texto livre), `CreateProductDialog.tsx:38-47` (`stock_quantity: z.string()` aceita qualquer texto), meta sem teto em `SalespersonForm.tsx`. `maxLength` aparece em 21 arquivos.
- `src/lib/csv.ts:19-25` não neutraliza fórmula; usado em `MinhasPremiacoes`, `SalesReportPage` e `markupOverviewHelpers`.
- Upload conferido só por extensão ou tipo informado: `CallRecordingUploader.tsx:36-42` (50 MB, tipo **ou** extensão). Nenhuma checagem de assinatura de bytes.
- Sem esquema compartilhado com o servidor: `src/lib/schemas/` não existe, apesar de citado em `TYPE_DEBT.md`.

| Achado de 02/09 | Hoje | Evidência |
|---|---|---|
| RHF em 15 diálogos, resto manual | Aberto | 16 |
| CPF/CNPJ em 1 local | Aberto | `Fornecedores.tsx:29` |
| Sem validador de CEP e telefone | Corrigido | `brDocuments.ts:76,98`; CEP em `PoliticaFrete`, telefone em 2 diálogos de cliente e em fornecedores |
| Zod sem reaproveitar validadores BR | Corrigido | `brSchemas.ts` |
| Sem esquema compartilhado | Aberto | — |

**Ações**
1. Balão do mapa com nós de DOM e `textContent`:
```ts
const el = document.createElement('div');
const nome = document.createElement('p');
nome.textContent = client.name;
el.append(nome);
marker.bindPopup(el);
```
   *Aceite:* cliente de nome `<b>x</b>` aparece literal.
2. Aplicar `sanitizeCsvCell` (`src/utils/csvExport.ts:10`) dentro de `escape` em `src/lib/csv.ts:19`.
3. Esquemas de cliente, produto, venda e fornecedor em `supabase/functions/_shared/schemas/`, importados pelos dois lados (o padrão já existe em `src/lib/date.ts`).
4. Checar os primeiros bytes de áudio, PDF e e-mail antes do envio e repetir no servidor.

---

### 20. Operações e processos: **6,5/10** (peso ×1; em 02/09: 6,0)

Fluxo Git claro, rituais escritos, versão e changelog automáticos. Faltam revisão independente, post-mortems que o próprio processo exige e uma fonte única de pendências.

##### Evidências (+)
- Fluxo Git claro em `AGENTS.md` §5; rituais com gatilho e artefato em `docs/PROCESSOS.md`.
- Post-mortem de qualidade (`docs/postmortems/2026-08-30_cron_outage.md`), sem culpados e com causa-raiz.
- Decisões do dono reunidas em um arquivo por impacto (`docs/DECISOES_PENDENTES_DO_DONO.md`), com autocorreção pública de erro.
- Quadro de débito com teto que só desce (`docs/TECH_DEBT.md`).
- SLA de revisão automatizado (`wf/pr-review-sla.yml`) e changelog automático.

##### Evidências (−)
1. **Ninguém revisa de fato.** `AGENTS.md:58` manda o agente mergear sem aprovação, o ruleset exige 0 (`docs/agentes/github-ci.md:24`) e o dono não é dev. O segundo dono de `CODEOWNERS` não existe como conta (`:39-40`). O único revisor real é o CI, e ele não roda E2E nem reprova por SQL.
2. **O ritual de post-mortem não pegou.** Quatro incidentes documentados sem post-mortem: app morto no boot (12/10, `docs/DEPLOYMENT.md:30`), DDL no banco errado (02/12, `docs/agentes/banco-e-mcp.md:19-29`), 5 crons derrubados por migration fora de ordem (05/12, `wf/auto-apply-migrations.yml:71-76`) e E2E gravando em produção (24/12, `wf/quote-to-sale-e2e.yml:50-56`). `docs/PROCESSOS.md:16-18` exige rascunho em 5 dias úteis.
3. **Ações do post-mortem de agosto nunca foram atualizadas**: seguem "pendente" itens que já existem (`2026-08-30_cron_outage.md:89-99`).
4. **`docs/PROCESSOS.md` está atrás da realidade**: diz que o SLA e o release-please ainda serão feitos (`:47-49, 79-88`).
5. **Backlog espalhado** em `PENDENCIAS.md`, `docs/pendencias/`, `docs/qa/04-PLANO.md`, `docs/TECH_DEBT.md`, `docs/DECISOES_PENDENTES_DO_DONO.md` e nos CSVs de `docs/auditoria/`. `docs/pendencias/_ordem.md` ainda lista backup off-site como não feito. Não há fonte única.
6. **CONTRIBUTING descreve outro projeto**: fork, `supabase start`, "solicite review dos maintainers" (`:7-17, 54-59`), contra branch, sem banco local e merge direto em `AGENTS.md` e `README.md`.
7. **Revisão trimestral de segurança** pede issue com artefato (`PROCESSOS.md:30-41`). Execução: NÃO VERIFICADO.
8. `SECURITY.md:7-10` diz suportar a versão 0.1.x; o produto está na 1.20.0. Templates de issue em inglês, contra `AGENTS.md:3`.

##### 02/09 → hoje

| Achado de 02/09 | Estado | Evidência nova |
|---|---|---|
| Bus factor 1 | **Aberto** | segundo dono previsto, conta inexistente |
| Nada obrigatório sem proteção | **Corrigido** segundo a doc | ruleset e proteção clássica |
| Hotfix e incidente não documentados | **Parcial** | existem, com instruções vencidas e sem contatos |
| CHANGELOG morto | **Corrigido** | release-please |
| `--no-verify` institucionalizado | **Corrigido** | `AGENTS.md:56` proíbe |
| Idioma misto nos templates | **Aberto** | `.github/ISSUE_TEMPLATE/bug_report.md` |

##### Ações corretivas
- **AC35.** Revisão por agente independente como check obrigatório para `supabase/migrations/**`, `supabase/functions/**` e `.github/**`. Para esses caminhos, 1 aprovação do dono, com resumo em linguagem de negócio.
- **AC36.** Escrever os 4 post-mortems curtos (1 página) e atualizar a tabela de ações do primeiro.
- **AC37.** Uma fonte de backlog: GitHub Issues com rótulos, e os demais arquivos viram histórico.
- **AC38.** Alinhar `CONTRIBUTING.md` e `PROCESSOS.md` ao fluxo real.

---

## Fase 2: Scorecard consolidado

```
╔══════════════════════════╦═══════╦═══════╦════════╦═══════╦══════════════════════════════════════════════╗
║ Dimensão                 ║ 02/09 ║ 25/12 ║ Delta  ║ Peso  ║ Principal lacuna                             ║
╠══════════════════════════╬═══════╬═══════╬════════╬═══════╬══════════════════════════════════════════════╣
║  1. Arquitetura          ║  7,0  ║  7,0  ║   =    ║  ×2   ║ Gates de camada não rodam e já regrediram    ║
║  2. Autenticação         ║  5,0  ║  5,0  ║   =    ║  ×3   ║ 2FA pulado no login; cadastro público aberto ║
║  3. Autorização          ║  5,5  ║  5,5  ║   =    ║  ×3   ║ Embed público lê dados de todos              ║
║  4. Banco de dados       ║  7,0  ║  7,0  ║   =    ║  ×2   ║ Restauração perde privilégios                ║
║  5. CI/CD                ║  5,5  ║  6,5  ║  +1,0  ║  ×1   ║ DDL sem transação; E2E e SQL fora do gate    ║
║  6. Data Integrity       ║  6,5  ║  7,0  ║  +0,5  ║  ×3   ║ Venda excluída continua nos números          ║
║  7. Documentação         ║  7,0  ║  6,5  ║  -0,5  ║  ×1   ║ Guias de emergência apontam para a Lovable   ║
║  8. Infra/DevOps         ║  4,5  ║  5,0  ║  +0,5  ║  ×1   ║ Sem staging e sem backup externo             ║
║  9. Logging/Monitoring   ║  7,0  ║  7,0  ║   =    ║  ×1   ║ Nenhum monitor externo ativo                 ║
║ 10. Observabilidade      ║  5,5  ║  5,5  ║   =    ║  ×1   ║ Sentry inexistente e bloqueado pela CSP      ║
║ 11. Lógica de negócio    ║  6,5  ║  5,5  ║  -1,0  ║  ×1   ║ Prêmio e aprovação regrediram em produção    ║
║ 12. Manutenibilidade     ║  6,0  ║  7,0  ║  +1,0  ║  ×1   ║ 131 avisos de complexidade tolerados         ║
║ 13. Operacionalidade     ║  5,0  ║  5,5  ║  +0,5  ║  ×1   ║ Site parado sem ninguém ser avisado          ║
║ 14. Performance          ║  5,5  ║  6,0  ║  +0,5  ║  ×1   ║ Consultas cortadas em 1.000 linhas           ║
║ 15. Qualidade de código  ║  7,5  ║  7,5  ║   =    ║  ×1   ║ Falha de gravação não chega ao rastreamento  ║
║ 16. Segurança            ║  4,5  ║  5,0  ║  +0,5  ║  ×3   ║ Chave mestra exposta sem troca registrada    ║
║ 17. Testes               ║  6,5  ║  6,5  ║   =    ║  ×2   ║ Nenhum fluxo de ponta a ponta protege PR     ║
║ 18. Tipagem              ║  7,0  ║  7,5  ║  +0,5  ║  ×2   ║ Resposta de servidor nunca é validada        ║
║ 19. Validação            ║  5,5  ║  6,0  ║  +0,5  ║  ×2   ║ 89 de 136 functions sem schema de entrada    ║
║ 20. Processos            ║  6,0  ║  6,5  ║  +0,5  ║  ×1   ║ Revisão humana inexistente; plantão vazio    ║
╠══════════════════════════╬═══════╬═══════╬════════╬═══════╬══════════════════════════════════════════════╣
║ NOTA GERAL PONDERADA     ║  6,0  ║  6,2  ║  +0,2  ║  33   ║ 204,0 ÷ 33 = 6,18                            ║
╚══════════════════════════╩═══════╩═══════╩════════╩═══════╩══════════════════════════════════════════════╝
```

Conta: ×3 (5,0 + 5,5 + 7,0 + 5,0 = 22,5) = 67,5 · ×2 (7,0 + 7,0 + 7,5 + 6,0 + 6,5 = 34,0) = 68,0 · ×1 (soma das 11 restantes) = 68,5.

---

## Top 10 ações por retorno sobre esforço

Prioridade: 🔴 crítica, 🟠 alta. Esforço em tamanho relativo (P, M, G). Toda ação de banco é migration nova e espera o dono, conforme `AGENTS.md`.

```
[🔴 1] [SEGURANÇA] — Trocar as chaves que já estiveram expostas
├── Impacto: elimina o acesso total ao banco por quem copiou a chave do histórico público
├── Esforço: P (roteiro pronto; exige o dono no painel do Supabase)
├── Tipo: Configuração / procedimento
├── Arquivos afetados: docs/SECRETS_ROTATION.md §3.5 e §4; segredos do GitHub e das functions
├── Descrição técnica: migrar para sb_secret_, desligar as chaves legadas, trocar a senha do banco,
│   o segredo dos crons e a senha de administrador pendente; revogar o webhook antigo do Bitrix24
└── Critério de aceite: chave antiga devolve 401; data registrada na tabela da §4

[🔴 2] [AUTENTICAÇÃO] — Fechar o cadastro público
├── Impacto: tira a internet inteira da cadeia de acesso aos dados
├── Esforço: P (configuração do Supabase Auth)
├── Tipo: Configuração
├── Arquivos afetados: painel do Auth; docs/AUTH_CONFIG.md
├── Descrição técnica: disable_signup = true. O convite por administrador já existe
│   (supabase/functions/admin-invite-user)
└── Critério de aceite: GET /auth/v1/settings devolve "disable_signup": true e um convite funciona

[🔴 3] [AUTORIZAÇÃO] — Fechar o relatório público e retirar poderes de quem só está logado
├── Impacto: vendedor deixa de ler dados de todos, de alterar cliente alheio e de apagar registros
├── Esforço: P
├── Tipo: Migration + edge function
├── Arquivos afetados: policies de report_embed_tokens, client_portfolio, prize_wheel_spins e
│   realtime; GRANT/REVOKE de 7 funções; default ACL; F/report-embed-public/index.ts
├── Descrição técnica: só gestor cria token, do próprio relatório; allowlist de colunas; SQL das
│   permissões pronto na dimensão 3 (bloco Banco), com os três cuidados descritos lá
└── Critério de aceite: vendedor recebe 403 ao criar token e 42501 nas 7 funções; consulta 1 do
    anexo D volta vazia

[🔴 4] [LÓGICA DE NEGÓCIO] — Devolver as regras corretas de prêmio e de aprovação
├── Impacto: prêmio percentual sai certo e o Coordenador Comercial volta a aprovar desconto
├── Esforço: P (a PR #1796, aberta, já corrige as duas e espera o dono)
├── Tipo: Migration
├── Arquivos afetados: award_bonus_if_eligible; decide_approval_request
├── Descrição técnica: revisar e mesclar a PR #1796, conferindo antes o número da versão
│   20270281000000, repetido na PR #1751; depois, criar o alarme de deriva de conteúdo
└── Critério de aceite: SQL Suites verde na main; teste novo aprova desconto como coordenador

[🔴 5] [AUTENTICAÇÃO] — Fazer o segundo fator valer
├── Impacto: senha vazada deixa de bastar para entrar
├── Esforço: M
├── Tipo: Código + Migration
├── Arquivos afetados: useAuthForm.ts, AuthContext.tsx, ProtectedRoute.tsx; policies sensíveis
├── Descrição técnica: navegar só com AAL resolvido; guard no ProtectedRoute; aal2 no banco
└── Critério de aceite: com 2FA ativo, após a senha, /dashboard leva ao desafio

[🔴 6] [INFRA/DEVOPS] — Tirar o backup do repositório público e criar a cópia externa
├── Impacto: o banco inteiro deixa de depender da força de uma senha
├── Esforço: M (bucket privado tem custo baixo e precisa do dono)
├── Tipo: CI + Infraestrutura
├── Arquivos afetados: .github/workflows/db-backup.yml; segredos AWS_*
├── Descrição técnica: remover o upload-artifact, enviar a bucket privado, cifrar com chave
│   pública, manter privilégios no dump e subir os pisos da restauração para 95%
└── Critério de aceite: nenhum artifact db-backup-*; objeto novo por dia; restauração reprova
    quando faltam policies ou grants

[🟠 7] [OPERACIONALIDADE] — Publicar o que está parado e ser avisado quando parar
├── Impacto: as correções mescladas desde 24/12 chegam ao usuário
├── Esforço: P
├── Tipo: Deploy + CI
├── Arquivos afetados: Vercel; workflow novo em deployment_status; ci-failure-alert.yml
├── Descrição técnica: novo deploy da main, smoke pós-deploy e webhook de alerta cadastrado
└── Critério de aceite: versão publicada = main; deploy bloqueado gera aviso

[🟠 8] [CI/CD] — Migration atômica e testes fora da produção
├── Impacto: acaba o risco de banco pela metade e de teste gravando na base oficial
├── Esforço: M
├── Tipo: CI
├── Arquivos afetados: apply-migration.yml; pr-checks.yml (sql-tests, deno-tests); cron-monitoring.yml
├── Descrição técnica: --single-transaction com registro no ledger junto; Postgres descartável
│   no CI; sql-tests dentro do CI Gate; aprovador no ambiente Production
└── Critério de aceite: migration com erro na última linha não deixa objeto; nenhum job de PR
    usa credencial de produção

[🟠 9] [DATA INTEGRITY] — Venda excluída some dos números, e falha deixa de parecer sucesso
├── Impacto: ranking, previsão e relatórios confiáveis
├── Esforço: M
├── Tipo: Migration + código
├── Arquivos afetados: view vendas_validas; 45 funções SQL; 77 arquivos de src; 41 gravações
├── Descrição técnica: uma view única de vendas válidas e um helper que lança o erro do Supabase
└── Critério de aceite: excluir uma venda de teste muda todos os totais; macro recusada mostra erro

[🟠 10] [SEGURANÇA] — Parar de expor erro interno e liberar áudio e microfone
├── Impacto: menos informação para atacante; gravações e comando de voz voltam a funcionar
├── Esforço: M
├── Tipo: Código + configuração
├── Arquivos afetados: F/_shared/http-envelope.ts e ≈126 functions; index.html:65; vercel.json:39,76
├── Descrição técnica: respostaDeErro() única com lint; media-src e microphone=(self)
└── Critério de aceite: nenhuma resposta traz mensagem do banco; gravação toca sem violação de CSP
```

---

## Roadmap em 3 ondas

| Onda | Prazo | Ações | Resultado esperado |
|---|---|---|---|
| 🔴 **Quick wins** | 1 a 3 dias | Troca das chaves expostas (1) · Fechar cadastro (2) · Embed, permissões e policies ressuscitadas (3) · Regras de prêmio e aprovação, pela PR #1796 (4) · Novo deploy e alerta (7) · `tests/e2e/.auth/` no `.gitignore` · mapa de clientes sem HTML injetável · CSP e microfone · correção de uma linha no import da corrida (`AppRoutes.tsx:9`) · guias de hotfix, plantão e rollback sem Lovable | As duas primeiras lacunas e parte da terceira fechadas. Autorização e Lógica sobem primeiro |
| 🟠 **Sprint 1** | 1 a 2 semanas | 2FA de verdade (5) · Backup privado e restauração fiel (6) · Gerador do `schema.sql` · Migration atômica e Postgres descartável no CI (8) · Posse conferida em 4 functions · Reserva no envio de e-mail em massa · Alçada, apostas e máquina de estados · Falha de rede sem deslogar | Autenticação, Segurança, Infra e CI/CD na faixa de 7 |
| 🟡 **Sprint 2** | 2 a 4 semanas | Venda excluída fora dos números (9) · Erro interno padronizado (10) · E2E de volta às PRs · 14 suítes SQL ligadas · Piso de cobertura no valor real · Funis por agregação no banco · Sentry e monitores externos · Schemas compartilhados de cliente, produto e venda · Máscara de dados pessoais antes da IA | Data Integrity, Testes, Observabilidade e Validação sobem |
| 🟢 **Backlog** | contínuo | Staging próprio · Reduzir complexidade e arquivos grandes · 25 functions de IA no caminho com proteção · `as never` obsoletos · Remover dependências sem uso · ADRs sem número repetido · Partição e retenção de `audit_logs` · Teste de invasão externo · Post-mortems pendentes | Caminho para 8 e acima |

### Decisões que são só do dono

| Decisão | Por que não é técnica |
|---|---|
| Fechar o cadastro público e exigir 2FA | Muda como as pessoas entram |
| Repositório público ou privado | Hoje expõe a estrutura do banco e este relatório |
| Onde guardar o backup e ter um ambiente de teste | Tem custo |
| Aprovar as migrations das ações 3, 4 e 5 | DDL em produção espera o dono |
| **Trocar as chaves expostas (primeira da fila)** | Exige o painel do Supabase e pode interromper integrações durante a troca |
| Exigir aprovador no ambiente `Production` | Coloca uma pessoa no caminho de cada deploy |
| Limites de aposta, de alçada e quem vê preço de quem | Regra comercial |

---

## Não auditável nesta sessão

| Item | Por quê | O que faltaria |
|---|---|---|
| Banco vivo: privilégios, `security_invoker`, crons, buckets, prêmios já gravados | O conector do Champions devolveu 401 (token inválido) e a API do Supabase não é alcançável daqui | Renovar o token do conector e rodar as consultas do anexo D |
| Configuração do Supabase Auth (cadastro, 2FA, senha vazada, validade do token) | Só existe no painel. O cadastro aberto vem da medição de 24/12 registrada no repositório | Leitura de `/auth/v1/settings` ou do painel |
| Paridade das 190 Edge Functions publicadas e segredos cadastrados nelas | Mesma falta de acesso | Lista de functions do projeto |
| PITR e backup gerenciado | Só no painel; `docs/DR_PLAN.md:15-18` diz que não foi contratado | Painel do plano |
| Causa do bloqueio da Vercel | A API não informa | Painel da Vercel |
| LCP e INP reais, tamanho exato dos pacotes | Lighthouse e orçamento de pacote não rodam na `main` | Tabela de Web Vitals no banco e `bundle-stats` |
| Segundo fator, áudio e microfone em navegador real | Conclusão por leitura do código e dos cabeçalhos servidos | Conta de teste com 2FA |
| Se a `service_role` e o webhook do Bitrix24 expostos ainda funcionam | Testar uma credencial encontrada não cabe a esta auditoria | Conferir no painel do Supabase e no Bitrix24 |
| Execuções do inventário semanal de 14/12 e 21/12 | Não conferidas; o último arquivo na `main` é de 07/12 | Histórico do workflow |

---

## Nota final: 6,2/10

O Promo Champions V2.1 está no nível **intermediário de maturidade**: engenharia disciplinada, com controles que ainda não fecham o ciclo. O código é limpo para o tamanho que tem, os tipos vêm do banco, a `main` é protegida e as tabelas de dinheiro têm trilha de auditoria. O padrão que se repete nos problemas é outro: a proteção existe no papel, mas não está em vigor. O 2FA está na tela e é pulado, a chave exposta foi documentada e não trocada, permissões revogadas voltaram, regras corrigidas regrediram, o alerta existe e não tem para onde avisar, a restauração passa mesmo com erros. Por isso o ganho desde setembro foi de só 0,2 ponto, apesar do volume de trabalho. Como o banco ainda não tem operação real, os quick wins podem ser feitos agora, sem risco para cliente, e devem vir antes de qualquer funcionalidade nova. Só com eles e a Sprint 1, uma nota próxima de 7 é realista; passar de 8 depende de ambiente de teste separado, fluxos de ponta a ponta no CI e observabilidade funcionando.

---

## Anexo A: Os 35 workflows

Legenda de bloqueio: **Sim** = entra no `CI Gate`; **Clássico** = exigido pela proteção clássica segundo `docs/agentes/github-ci.md:23`; **Não** = informativo. A lista viva precisa da API.

| Workflow | Gatilho | O que faz | Bloqueia merge? | Observação |
|---|---|---|---|---|
| `pr-checks` | PR, push main, manual | Gate canônico, 17 jobs | **Sim** (7 jobs) | `edge-functions-lint` é Clássico. Fora: SQL, tipos, k6, lighthouse, bundle, audit. E2E só manual |
| `automation-local` | PR, push, manual | Testes da automação local | Não | Node 24, resto do repo usa 22 |
| `a11y-sweep` | PR de UI, manual | axe + ratchet | Não | 2 de 10 rotas |
| `codeql` | PR, push, segunda, manual | SAST | Não | Ignora `tests/e2e` |
| `dependency-review` | PR | CVE alta em dependência nova | Não | Pula Dependabot e fork |
| `edge-functions-guards` | PR e push com paths | Bundle, validação, request-id | Não | |
| `public-surface` | PR, push, diário, manual | `config.toml` × gateway | Não | Só avisa. Node 20 |
| `edge-surface-drift` | PR, diário, manual | Mesma comparação pela API | Não | Só avisa; duplica o anterior |
| `migrations-drift` | PR, push, diário, manual | Ledger × repo | Não | Verde sem token (`:63-66`) |
| `contexto-testes` | PR e push com paths | Testes dos geradores | Não | |
| `graphify` | PR e push com paths | Testes do grafo | Não | |
| `cron-monitoring` | PR, push, diário, manual | Testes live do alerta de cron | Não | `service_role` no env do job |
| `main` | push main | Lint, tipos, build | n/a | Redundante com `pr-checks` |
| `auto-apply-migrations` | push main com migration | Dispara `apply-migration` em ordem | n/a | Fora do alerta de falha |
| `apply-migration` | manual ou encadeado | DDL em produção | n/a | Sem transação nem aprovação |
| `deploy` | tag ou manual | Valida e publica todas as edges | n/a | `environment: Production` |
| `release-please` | push main | Versão, changelog, tag, deploy | n/a | |
| `types-sync` | push com migration, segunda | Regenera `types.ts` e `schema.sql` | n/a | PR com auto-merge |
| `inventario-estado-semanal` | segunda | Inventário do banco e do código | n/a | Último na main: 07/12 |
| `contexto` | push, de hora em hora | Contexto para agentes na branch `contexto` | n/a | Nome diz 10 min |
| `graphify-diario` | diário | Grafo do código | n/a | PR com auto-merge |
| `db-backup` | diário | Dump, artifact, S3 opcional, drill | n/a | Artifact em repo público |
| `db-probe` | manual | Sondas read-only | n/a | Log público com corpo de resposta |
| `qa-exhaustive` | segunda | Bateria completa + E2E semanal | n/a | Lighthouse tolerante (`:128`) |
| `quote-to-sale-e2e` | manual | E2E e invariantes de venda | n/a | Grava na base oficial |
| `ci-failure-alert` | fim de 17 workflows | Avisa o N8N | n/a | Mudo sem secret |
| `pr-review-sla` | dias úteis | Comenta PR parada 48h | n/a | |
| `dependabot-automerge` | PR, diário | Auto-merge com audit verde | n/a | |
| `dependabot-fix-lockfile` | a cada 2h | Corrige `deno.lock` | n/a | Push não dispara CI |
| `provisionar-secret-resend` | manual | Grava segredo no Supabase | n/a | Trava: `APLICAR` |
| `provisionar-secret-design-sync` | manual | idem, Promo Design | n/a | idem |
| `provisionar-secret-eventos-inbox` | manual | idem, barramento | n/a | idem |
| `provisionar-secret-supply-webhook` | manual | idem, Promo Supply | n/a | idem |
| `provisionar-secret-finance-credito` | manual | Gera e grava em 2 projetos | n/a | Escreve no projeto do Finance |
| `provisionar-chaves-ligacao-pedido` | manual | Ligações entre os sistemas | n/a | Modo `conferir` por padrão |

---

## Anexo B: As 190 Edge Functions por tipo de acesso

`*` = `verify_jwt = false`

| Categoria | Total | `*` | service_role | Observação |
|---|---|---|---|---|
| Pública sem credencial | 5 | 4 | 3 | `csp-report*`, `ip-gate*`, `log-web-vitals*`, `health*`, `get-client-ip` |
| Webhook com assinatura | 10 | 10 | 10 | `eventos-inbox`, `inbound-email-webhook`, `multichannel-status-webhook`, `receive-catalog-sync`, `receive-credit-decision`, `receive-design-sync`, `receive-quote-sync`, `twilio-call-status`, `twilio-call-twiml`, `whatsapp-inbound-webhook` (aceita também segredo bruto) |
| Webhook com segredo estático | 2 | 2 | 2 | `receive-quote-webhook` (`x-api-key`), `receive-pode-fechar` (`x-zapp-secret`) |
| Token próprio | 3 | 3 | 3 | **`report-embed-public`**, **`ranking-api`**, `email-unsubscribe` |
| Usuário + papel | 46 | 21 | 43 | ex.: `external-db-bridge`, `admin-invite-user`, `send-password-reset` |
| Usuário + papel, ou cron/interno | 36 | 19 | 35 | ex.: `dispatch-webhook`, `send-multichannel-message` |
| Usuário sem papel | 58 | 31 | 34 | posse conferida, exceto **`calculate-deal-health`**, **`email-composer-bulk`**, **`sequence-enroll`** |
| Usuário sem papel, ou cron/interno | 5 | 2 | 5 | **`generate-coaching-actions`**, `qbr-generator`, `semantic-index-entity`, `sequence-runner`, `snapshot-forecast` |
| Só cron/interno | 21 | 14 | 20 | ex.: `sales-dispatch`, `supply-dispatch`, `credit-dispatch` |
| Só repassa Bearer (RLS decide) | 4 | 1 | 0 | `coaching-session-prep*`, `coaching-impact-summary`, `admin-conversion-trail`, `winloss-webhook-replay-batch` |
| **service_role sem nenhuma checagem** | **0** | | | fora as 3 públicas por desenho |
| **Total** | **190** | **107** | **155** | |

Anti-replay e dedupe dos webhooks de entrada:

| Webhook | Autenticação | Carimbo | Dedupe |
|---|---|---|---|
| Twilio status / twiml | HMAC-SHA1 por tenant | não (limite da Twilio) | persistente / n.a. |
| E-mail (Resend, SendGrid) | Svix / ECDSA | 5 min | UNIQUE |
| E-mail genérico | HMAC do corpo | não | UNIQUE |
| Status multicanal | Twilio, Meta, Z-API (token na URL), genérico | não | persistente |
| WhatsApp (Evolution) | HMAC ou segredo bruto | não | UNIQUE |
| Cotação V4 / PromoGifts | HMAC do corpo | não | persistente |
| Cotação gift_store | chave estática | não | persistente |
| Design, crédito | HMAC do corpo | não | persistente |
| Catálogo | HMAC do corpo | não | **nenhuma** (upsert) |
| Pode fechar | segredo estático | não | **não atômica** |
| Malha de eventos | HMAC com carimbo (modo estrito) | 5 min | por `evento_id` |

Webhooks sem nenhum teste próprio: `twilio-call-status`, `twilio-call-twiml`, `whatsapp-inbound-webhook`, `multichannel-status-webhook`, `eventos-inbox`. Também sem teste: `report-embed-public`, `webauthn`, `admin-invite-user`. No total, 57 das 190 functions têm teste na própria pasta.

### Medições centrais

| Medida | Valor | Como |
|---|---|---|
| `verify_jwt = false` em `supabase/config.toml` | **107** (2 `true` explícitas, 81 sem entrada = padrão `true`) | leitura do arquivo |
| Usam service_role | **155** (87 leem a env direto, 71 via `getServiceClient`, com sobreposição) | regex sem comentários |
| Usam `getUserClient` | 124 | idem |
| Conferem papel (`is_admin_or_manager`/`has_role`/`requireAdmin`) | 82 (categorias 4 e 5 do inventário final) | idem |
| Aceitam cron/chamada interna | 62 (categorias 5, 7 e 8) | idem |
| Leem corpo | 136: **13** com zod/contrato, **34** com `_shared/validation.ts`, **89 sem schema** (várias com `if` manual) | idem |
| Limitam tamanho do corpo antes do parse | 11 (`readUtf8BodyWithinLimit`) | `grep readUtf8BodyWithinLimit` |
| CORS por allowlist (`getCorsHeaders(req)`) | **185**. As outras 5: `check-quote-expiration`, `eventos-inbox`, `report-embed-public` (CORS próprio), `twilio-call-status`, `twilio-call-twiml` | `grep -rlE "getCorsHeaders\("` |
| Ainda emitem `*` em parte das respostas | **28** functions que usam `_shared/http-envelope.ts` + todo 429 de `_shared/rate-limit.ts` | ver 16 |
| Rate limit (`enforceRateLimit`) | 63 (43 com chave por usuário, 20 só por IP), **em memória do isolate**; persistente só em `report-embed-public` | `grep enforceRateLimit(` |
| `withRequestId` | 190/190 | `grep withRequestId(` |
| Envelope de erro padronizado | **28/190** | `grep http-envelope` |
| Resposta com mensagem interna (`err.message` / erro PostgREST) | **≈126** (heurística; não pega `analyze-stage-conversion:355` nem `receive-pode-fechar:299`) | script da sessão |

Das 107 com `verify_jwt=false`: 10 webhooks com assinatura, 2 webhooks com segredo estático, 3 com token próprio, 4 públicas sem credencial, 71 com `getUser` (21 usuário+papel, 19 usuário+papel ou cron, 31 usuário sem papel), 2 usuário-ou-cron sem papel, 14 só cron/interno, 1 só repassa o Bearer (`coaching-session-prep`). **Nenhuma aberta por esquecimento foi encontrada.**

---

## Anexo C: Contradições de documentação (32)

| # | O documento diz | A realidade diz |
|---:|---|---|
| 1 | `docs/DEPLOYMENT.md:14, 34-44`: migrations manuais, nenhum pipeline | `wf/auto-apply-migrations.yml:19-23`; `AGENTS.md:78` |
| 2 | `README.md:33`: migrations aplicadas manualmente | idem |
| 3 | `docs/DEPLOYMENT.md:90`: checklist "aplicadas manualmente" | idem |
| 4 | `docs/agentes/vercel-deploy.md:16`: migrations por CLI manual | idem |
| 5 | `docs/HOTFIX.md:10, 35`: produção é o Publish na Lovable | `docs/DEPLOYMENT.md:4-7`: Vercel |
| 6 | `docs/runbooks/on-call.md:28, 30, 33, 46`: testar e reverter na Lovable | idem |
| 7 | `docs/ROLLBACK.md:5-7, 29`: painel Lovable | idem |
| 8 | `RELEASE_NOTES.md:73`: "não existe tag" | `wf/release-please.yml`; 28 versões no CHANGELOG |
| 9 | `RELEASE_NOTES.md:1`: v2.1.0 | `package.json`: 1.20.0 |
| 10 | `docs/SECURITY_HEADERS.md:5, 12-14`: hosting Lovable não aceita headers | `vercel.json:13-90` os define |
| 11 | `docs/SECURITY_HEADERS.md` (tabela): `microphone=(self)` | `vercel.json:39`: `microphone=()`, que deve bloquear o reconhecimento de voz de `src/hooks/useVoiceNavigation.ts:50-58` (testar em produção) |
| 12 | `docs/agentes/vercel-deploy.md:35-40`: `deploy.yml` fala em Lovable e tenta `db push` | `wf/deploy.yml:22-31, 188-219` já foi corrigido |
| 13 | `docs/SIZING.md:24-25` e `docs/agentes/github-ci.md:62-66`: idem | idem |
| 14 | `docs/DEPLOYMENT.md:5`: conta `juca1` | `docs/agentes/vercel-deploy.md:8`: team `promo-brindes-2027` |
| 15 | `CONTRIBUTING.md:49`: cobertura 85/75 | `vitest.config.ts:69-74`: 2,5/2,5 |
| 16 | `CONTRIBUTING.md:11`: `supabase start` | `README.md:32`: não há banco local |
| 17 | `CONTRIBUTING.md:7, 57`: fork e review | `AGENTS.md:55, 58`: branch e merge sem aprovação |
| 18 | `vitest.config.ts:65-66` e `docs/TECH_DEBT.md`: 3,59% | `coverage-baseline.json`: 4,64% |
| 19 | `docs/agentes/mapa-do-sistema.md:5, 40`: plano limita a 100 functions | `AGENTS.md:79`: 500, "o 100 é falso" |
| 20 | Functions: `DEPLOYMENT.md:15` diz 169 e `:53` diz 172; `AGENTS.md:79`, 176; `API.md:67`, 188 | 190 no repo |
| 21 | `docs/RUNBOOK.md:83`: há functions não publicadas (`elevenlabs-stt` 404) | `AGENTS.md:79`: zero sem deploy |
| 22 | `docs/SIZING.md:10`: backup inoperante | `docs/DR_PLAN.md:8-14`: operante |
| 23 | `docs/DECISOES_PENDENTES_DO_DONO.md` §3: nunca restaurado; `supabase/schema.sql:9-10`: sem backup restaurável | `wf/db-backup.yml:148-236` |
| 24 | `docs/SECRETS_ROTATION.md:64`: chaves de CI inválidas | `PENDENCIAS.md` (01/12): runs verdes com elas |
| 25 | `docs/STAGING.md:21`: `supabase db push` | `AGENTS.md:78`: proibido; `schema.sql:7-8`: não funciona em sequência |
| 26 | `CHANGELOG.md:606`: repositório tornado privado | `AGENTS.md:67`: público |
| 27 | `.github/ENVIRONMENTS.md:19-23, 47`: jobs com trava de fork, rodam em PR | `wf/pr-checks.yml:597` e `quote-to-sale-e2e.yml:102`: só manual |
| 28 | `.github/ENVIRONMENTS.md:5`: `pr-preview` nunca tem segredo | `wf/qa-exhaustive.yml:269` manda corrigir segredos "do ambiente pr-preview" |
| 29 | `wf/README.md:33`: `quote-to-sale` em PR; `:56`: contexto a cada 10 min; documenta 11 | só manual; `wf/contexto.yml:45`: de hora em hora; são 35 |
| 30 | `docs/PROCESSOS.md:4, 26, 47, 79`: um dono, sem post-mortem, sem SLA, sem release-please | todos já existem |
| 31 | `docs/runbooks/erro-no-front.md:5, 17`: sem alerta, depende de DSN | `docs/runbooks/error-logs.md:3-6`; `errorTracking.ts:192-201` |
| 32 | `docs/testes/suites-ci.md`: executa "4 suites", k6 em 4 functions específicas | 36 suítes no runner; k6 usa outra lista e exige `K6_ANON_KEY` |

Menores: `README.md:81` e `tests/e2e/README.md:22-23` citam `tests/load/`, que não existe; `docs/RUNBOOK.md:443` usa `bun run`; `docs/PROCESSOS.md:40` fala em 13 functions com `verify_jwt=false` e são 107; `SECURITY.md:7-10`, versão 0.1.x.

---

## Anexo D: Consultas para o banco vivo

Somente leitura. Confirmam o que esta auditoria só pôde ler no `schema.sql`.

```sql
-- 1. Confirma A1/A2: quem executa SECDEF em public
SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prosecdef AND has_function_privilege('authenticated',p.oid,'EXECUTE')
  AND p.proname IN ('fn_cleanup_stale_logs','upsert_client_from_quote',
    'dequeue_call_recording_ingest_jobs','complete_call_recording_ingest_job',
    'record_outbound_message','cadencia_parar_por_motivo','refresh_session');

-- 2. Confirma A3: policies derrubadas e vivas
SELECT schemaname, tablename, policyname, cmd FROM pg_policies
WHERE policyname IN ('Insert own spins','Users can insert own client_portfolio',
  'Users can update own client_portfolio','Authenticated users can use realtime');

-- 3. Confirma A5: views que ignoram a RLS
SELECT c.relname, c.reloptions FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='v'
  AND COALESCE(array_to_string(c.reloptions,','),'') !~ 'security_invoker=(true|on)';

-- 4. Grants por coluna (A6), que o schema.sql não mostra
SELECT attrelid::regclass, attname, attacl FROM pg_attribute WHERE attacl IS NOT NULL;

-- 5. Confirma L1/L2: o corpo certo está em produção?
SELECT pg_get_functiondef('public.decide_approval_request(uuid,text,text)'::regprocedure)
         LIKE '%pode_aprovar_comercial%' AS coordenador_aprova,
       pg_get_functiondef('public.award_bonus_if_eligible(uuid,numeric,text)'::regprocedure)
         LIKE '%COALESCE(closed_at, updated_at)%' AS bonus_corrigido;

-- 6. Ajuda a datar a regressão: o que o ledger diz ter aplicado
SELECT version, name FROM supabase_migrations.schema_migrations
WHERE version IN ('20261219110000','20261219210000','20261220002300','20261221130000','20261230160000','20261230170000');

-- 7. Algum prêmio já saiu errado?
SELECT bonus_kind, status, count(*), sum(computed_amount) FROM public.commission_bonus_awards GROUP BY 1,2;

-- 8. Exposição de L4 e L5
SELECT count(*) FROM public.performance_bets WHERE target_value<=0 OR xp_multiplier>3 OR xp_wagered>1000;
SELECT entity, status_origem, count(*) FROM public.status_transitions GROUP BY 1,2 ORDER BY 1,2;

-- 9. Crons atuais e comando com credencial literal (devolve só sim/não)
SELECT jobname, schedule, active, command ~* 'bearer\s+ey' AS tem_token FROM cron.job ORDER BY 1;

-- 10. Buckets públicos
SELECT id, public, file_size_limit, allowed_mime_types FROM storage.buckets;

-- 11. Índices sem uso e consultas mais caras
SELECT relname, indexrelname, pg_size_pretty(pg_relation_size(indexrelid)) FROM pg_stat_user_indexes
WHERE idx_scan=0 ORDER BY pg_relation_size(indexrelid) DESC LIMIT 40;
SELECT calls, round(mean_exec_time) ms, left(query,120) FROM extensions.pg_stat_statements
ORDER BY total_exec_time DESC LIMIT 20;
```

Fora do SQL: se o cadastro por e-mail está aberto no projeto (define se "qualquer logado" significa equipe ou qualquer pessoa da internet), e se há PITR ou backup gerenciado no plano. Ambos no painel do Supabase.

---

## Anexo E: Quanto o `schema.sql` representa a produção

- Não é `pg_dump`. É introspecção do catálogo do projeto oficial pela Management API, gerada por `scripts/db/generate-schema-sql.py`; o cabeçalho diz "em 2026-12-25" (`schema:1-6`).
- Quem regenera: `types-sync.yml:95` (push na `main` que toque migrations, segunda 05:49 UTC e manual) ou o autor, por `npm run schema:regen`. A guarda `check-schema-sql-fresh.mjs` só roda em PR (`pr-checks.yml:259-265`) e cobra que a PR com migration toque o arquivo.
- Sinais de que está íntegro: os totais dos cabeçalhos batem com o parser (437 tabelas, 562 funções, 352 gatilhos, 932 índices, 1.083 policies, 1.883 grants) e `docs/estado/policies-snapshot.json` também tem 1.083 policies.
- Das 527 funções não sobrecarregadas, 516 têm corpo idêntico à última migration que as define. As divergências estão na dimensão 11 (L1, L2).
- **O que ele NÃO mostra:** `security_invoker` das views (`reloptions`), grants por coluna (`attacl`), `FORCE RLS`, event triggers, `cron.job`, buckets, publicações de realtime, linhas de tabela e config de Auth. Medido: `grep -c security_invoker supabase/schema.sql` = 0, e o gerador não consulta nenhum desses catálogos.
- Conclusão: é a melhor fotografia disponível, com data de hoje, mas continua sendo um arquivo. Toda afirmação "em produção" abaixo significa "segundo o `schema.sql` de 25/12"; as consultas do anexo D confirmam.
- Segunda fonte viva: `inventario/estado/banco.json`, medido em **07/12/2026** (68 crons, 416 tabelas, 500 MB, Postgres 17.12). Está 18 dias atrás.

---

## Anexo F: Métricas do frontend e destinos externos

Filtro `$P` = `-g'*.ts' -g'*.tsx' -g'!*.test.*' -g'!src/test/**' -g'!src/integrations/supabase/types.ts'`.

| Métrica | Valor | Comando |
|---|---|---|
| Arquivos / linhas em `src` | 2.844 / 442.552 | script da sessão |
| Produção / testes | 2.283 (383.616) / 561 (58.936) | script da sessão |
| > 200 / 400 / 600 / 1000 linhas (produção) | 579 / 120 / 27 / 4 | script da sessão |
| Arquivos com `from`/`rpc`/`invoke` | 615: hooks 450, componentes 126, páginas 23, lib 8, services 6, contexto 1, utils 1 | script da sessão |
| Ocorrências `supabase.from` / `.rpc` / `invoke` | 1.499 / 221 / 152 (167 contando quebras de linha e casts) | script da sessão; `rg "functions\s*\.\s*invoke"` |
| `.select` / `.range` / `.limit` / `.single` | 1.208 / 33 / 287 / 261 | script da sessão |
| Leituras sem limite / com `*` | 582 / 355 de 1.031 | script da sessão |
| Ciclos de runtime / órfãos | 0 / 0 | script da sessão |
| Gate de dados | 135 × baseline 131, 13 novos | script da sessão |
| Gate de fronteiras | 97 × baseline 67, 31 novas | script da sessão |
| `: any` / `as any` / `@ts-ignore` / `@ts-expect-error` | 4 / 0 / 0 / 1 | `rg -o … $P` |
| `as unknown as` / `as never` | 151 (117 arq.) / 148 (80 arq.) | `rg -o … $P` |
| Baseline estrita | 777 em 296 pares | `scripts/typecheck-baseline.json` |
| `eslint-disable` | 189 em 138 arquivos | `rg -o "eslint-disable" $P` |
| `console.warn/error` fora do logger | 154 | `rg "console\.(warn\|error)" $P -g'!src/lib/log/**'` |
| `catch` total / vazio / só comentário | 315 / 1 / 83 | script da sessão |
| Escritas sem capturar resultado / leituras sem `error` | 41 / 113 | script da sessão |
| Leituras de `sales` com / sem filtro de excluídas | 35 / 101 (77 arq.) | script da sessão |
| Módulos na carga inicial | 253; 119 sem o barrel | script da sessão |
| `useForm` / `zodResolver` | 16 / 16 | `rg "useForm[<(]" $P` |
| Mutations / com `onError` próprio / queries | 532 / 427 / 757 | varredura por parênteses balanceados, `rg` |

As contagens de escritas, leituras sem limite, vendas excluídas e complexidade são heurísticas textuais; os exemplos citados com linha foram lidos.

### Destinos de terceiros e política do navegador

| Destino | Origem | Dado enviado | Observação |
|---|---|---|---|
| `api.dicebear.com` | `DealCard.tsx:520` | **UUID do vendedor** na URL | Pseudônimo estável; gerar iniciais localmente |
| `*.basemaps.cartocdn.com` | `ClientsMap.tsx:418` | Área do mapa vista, IP | Revela regiões de clientes |
| `www.transparenttextures.com` | `SalespersonGoalCard.tsx:201` | IP | Trocar por arquivo local |
| `fonts.googleapis.com` / `gstatic` | `index.html` | IP | Hospedar junto do app |
| `wa.me` | links | Telefone, por clique | Esperado |

Não há `fetch` direto a terceiros: tudo passa por edge function, inclusive a geocodificação (`geocode-proxy`).

**Confirmado: a política do navegador desliga áudio e microfone.**
- **Microfone:** `vercel.json:39,76` envia `Permissions-Policy: microphone=()`, que bloqueia também o próprio site. Afeta: ditado no assistente (`SalesAssistantChat.tsx` → `useElevenLabsVoice.ts:218` com `getUserMedia`/`MediaRecorder`, e `:246` com reconhecimento de voz) e comando por voz em todas as telas (`MainLayout.tsx:76` → `useVoiceNavigation.ts:55-62`, Ctrl+Shift+V). Já registrado como D050 em `docs/auditoria/atualizacao-2026-12-14/regressoes.md:298`; **continua aberto**.
- **Áudio:** a CSP do `<meta>` (`index.html:65`) é aplicada e não tem `media-src`; vale `default-src 'self'`. Ficam bloqueados `blob:`, `data:` e as URLs assinadas do Supabase: o player de gravações (`CallRecordingPlayer.tsx:82-90`, telas ConversationalIntelligence e RecordingSummaryDrawer), a leitura da duração no envio (`CallRecordingUploader.tsx:48-54`), a voz da ElevenLabs (`useElevenLabsVoice.ts:157-164`, cai na voz do navegador) e o teste de voz (`AIAssistantSettings.tsx:97-99`). Não achei registro anterior deste ponto.
- **Sentry:** `connect-src` não inclui `*.sentry.io`. Hoje sem efeito, porque `VITE_SENTRY_DSN` não estava definido na Vercel (`docs/prod-readiness.md:872`); ao ligar, os envios serão barrados.

Correção em `index.html:65` e nos dois blocos de `vercel.json`:
```
media-src 'self' blob: data: https://*.supabase.co; connect-src … https://*.ingest.sentry.io
Permissions-Policy: camera=(), microphone=(self), geolocation=(), payment=()
```
*Aceite:* no domínio de produção, tocar uma gravação e ditar no assistente sem erro no console. Confirmar o host do Sentry pelo DSN. Falta ainda: `manifest.json` e o manifesto do plugin PWA divergem em nome e cores.
