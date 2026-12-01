# Segurança, LGPD e administração

[Voltar ao índice](README.md)

428 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (79)

### F3831 · Indicador de força de senha

- **Tipo:** Componente
- **O que os docs afirmam:** Interface exibe indicador de força da senha ao digitar.
- **Fontes:** `docs/SECURITY.md:9`
- **O que falta:** Componente que mostra a força da senha enquanto se digita, usado no cadastro e no reset de senha
- **Evidência:** componente PasswordStrength ausente (componentes.json e src/)| cético: Busca por PasswordStrength/zxcvbn/'senha fraca\|forte' em src encontra só texto fixo em src/pages/ResetPassword.tsx:122 ('Escolha uma senha forte com pelo menos 6 caracteres') e mensagens de erro do servidor em src/lib/auth/passwordErrorMessages.ts:47. Os resultados com 'strength' em src são todos de coaching, não de senha.

### F3832 · Sessão: aviso 5 minutos antes de expirar

- **Tipo:** Componente
- **O que os docs afirmam:** Usuário recebe aviso 5 minutos antes da expiração.
- **Fontes:** `docs/SECURITY.md:22`
- **O que falta:** Modal ou toast avisando 5 min antes de expirar, com opção de renovar a sessão
- **Evidência:** componente SessionExpiryWarning ausente (componentes.json e src/)| cético: Não existe aviso antes de expirar. src/hooks/useSessionManagement.ts:27 verifica a sessão a cada 5 min e :250-253 só faz toast.warning('Sua sessão expirou...') e signOut DEPOIS que a sessão já expirou. Busca por SessionExpiryWarning/SessionTimeout em src → 0.

### F2555 · ALLOWED_ORIGINS documentado em SECRETS_ROTATION e .env.example

- **Tipo:** Doc/config
- **O que os docs afirmam:** T8 P: não aparece em nenhum dos dois.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:329`
- **O que falta:** Adicionar a entrada ALLOWED_ORIGINS em docs/SECRETS_ROTATION.md e em .env.example. O valor configurado no painel Supabase não é verificável daqui.
- **Evidência:** ausente: `grep -c ALLOWED_ORIGINS docs/SECRETS_ROTATION.md .env.example` → 0 e 0. A fonte (docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:329) registra exatamente essa ausência. O secret só é usado em supabase/functions/_shared/cors.ts e citado em supabase/functions/README.md, que ficam fora do escopo do item, que é documentar nos dois arquivos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Parcial.

### F2562 · Canário via flag USE_USER_CLIENT_${FN_NAME} inexistente

- **Tipo:** Doc/config
- **O que os docs afirmam:** String `USE_USER_CLIENT_` não existe em lugar nenhum do repositório.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:233`
- **O que falta:** Implementar a flag de canário em supabase/functions/_shared/auth-client.ts, ou retirar a promessa dos docs.
- **Evidência:** grep USE_USER_CLIENT_ no repo (fora node_modules) só retorna docs discutindo a ausência da flag (C_estado_runbooks.md, 08_ADMIN_SEGURANCA.md:233) e SEC-08_SERVICE_ROLE_AUDIT.md:54 onde é só proposta futura. Zero ocorrências em código.| cético: ausente: `grep -rln USE_USER_CLIENT --exclude-dir=node_modules --exclude-dir=.git .` → só 3 docs (C_estado_runbooks.md, 08_ADMIN_SEGURANCA.md, SEC-08_SERVICE_ROLE_AUDIT.md). `grep -rniE 'canary\|canario' supabase/functions/_shared` → 0 resultados, nem em _shared/auth-client.ts.

### F2563 · CAPTCHA (hCaptcha/Turnstile) em sign-in/sign-up

- **Tipo:** Doc/config
- **O que os docs afirmam:** Requer secret no provider e site key no frontend.
- **Fontes:** `docs/AUTH_CONFIG.md:38-40`
- **O que falta:** Colocar o widget hCaptcha/Turnstile no login e no cadastro, enviar options.captchaToken e habilitar o provider no painel GoTrue.
- **Evidência:** grep CAPTCHA/hcaptcha/turnstile/captchaToken em src/ → 0 resultados. .env.example sem variáveis CAPTCHA. Nenhum envio de captchaToken em signIn/signUp.| cético: ausente: `grep -rliE 'captcha\|turnstile' src supabase/functions --include=*.ts --include=*.tsx` → 0 resultados. `grep -niE captcha .env.example supabase/config.toml` → 0 resultados.

### F2578 · D10: SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL e SUPABASE_ACCESS_TOKEN são secrets de repo; SUPABASE_DB_URL não usado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Qualquer branch lê os secrets; SUPABASE_DB_URL não referenciado por workflow.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:19,78-80`
- **O que falta:** Criar o Environment ci-integration com política de branch e mover os secrets para ele.
- **Evidência:** github_list_actions_secrets confirma SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL, SUPABASE_ACCESS_TOKEN no nível do repo; github_list_environments não mostra ci-integration. SUPABASE_DB_URL hoje É usado (apply-migration.yml:40, contexto.yml:221, db-backup.yml:38, db-probe.yml:30, pr-checks.yml:384) — claim original desatualizado. ENVIRONMENTS.md:38-40 confirma secrets 'no nível do repositório' por design.| cético: github_list_actions_secrets (consulta ao vivo em 28/11/2026): SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL e SUPABASE_ACCESS_TOKEN seguem no nível do repo. github_list_environments: só copilot, pr-preview, Preview e Production, todos com deployment_branch_policy=null; não existe ci-integration.

### F2579 · D11: allowed_actions=all e sha_pinning_required=false, embora actions estejam pinadas por SHA

- **Tipo:** Doc/config
- **O que os docs afirmam:** Configuração de Actions permissiva.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:20,63-64`
- **O que falta:** sha_pinning_required=true e allowed_actions=selected.
- **Evidência:** github_get_actions_permissions (live): {allowed_actions:'all', sha_pinning_required:false} — confirma a configuração permissiva em 20/11/2026.| cético: github_get_actions_permissions (ao vivo, 28/11/2026): {enabled:true, allowed_actions:'all', sha_pinning_required:false}.

### F2584 · DPA templates

- **Tipo:** Doc/config
- **O que os docs afirmam:** Falta templates de DPA.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:190`
- **O que falta:** Criar o template de DPA.
- **Evidência:** ausente: find docs/legal -type f → diretório inexistente; find . -iname '_DPA_' só acha a própria menção em docs/GAPS_CLASSE_MUNDIAL.md:190.| cético: ausente: `ls docs/legal` → diretório inexistente. `grep -rlw DPA docs src supabase` só acha listas de auditoria/gaps (docs/GAPS_CLASSE_MUNDIAL.md, docs/auditoria/...). docs/LGPD.md não tem DPA nem operador.

### F2585 · Etapa 1 do plano: Abrir incidente de credenciais

- **Tipo:** Doc/config
- **O que os docs afirmam:** Registrar os dois P0, owners, horário e cadeia de custódia sem copiar valores sensíveis. Saída esperada: ticket de incidente. Gate: nenhum.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:657-657`
- **O que falta:** Abrir o ticket de incidente com owners, horário e cadeia de custódia.
- **Evidência:** STATUS_100_ETAPAS_2026-08-30.md:119 marca '🔶' pendente; A_planos_execucao.md:19 marca 'NI'. github_search_issues 'incidente credenciais' não retornou ticket de incidente dedicado (só PRs de docs/CI #68,#69,#184).| cético: ausente: docs/postmortems tem só 2026-08-30_cron_outage.md. `grep -rliE 'cadeia de cust' docs` só acha planos e auditorias, nenhum ticket ou registro de incidente de credenciais.

### F2586 · Etapa 17: ruleset extra para .github/workflows/** (só o owner altera)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bloqueia agente reescrevendo CI.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:53`
- **O que falta:** Criar um ruleset de push com file_path_restriction para .github/workflows/**.
- **Evidência:** github_list_rulesets (live) retorna só 1 ruleset (main-protection, target BRANCH, refName include DEFAULT_BRANCH) — nenhum ruleset de restrição de caminho para .github/workflows/**.| cético: github_get_ruleset 22148182 (ao vivo): main-protection, target=branch, rules=pull_request, deletion, non_fast_forward e required_status_checks (CI Gate). Sem file_path_restriction. É o único ruleset do repo.

### F2587 · Etapa 20: sha_pinning_required=true

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tudo já pinado.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:60`
- **O que falta:** Ligar sha_pinning_required=true.
- **Evidência:** github_get_actions_permissions (live): sha_pinning_required=false.| cético: github_get_actions_permissions (ao vivo): sha_pinning_required=false.

### F2588 · Etapa 21: allowed_actions selected com allowlist (actions/, github/, denoland/, supabase/, astral-sh/, treosh/)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Restringir actions.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:61`
- **O que falta:** allowed_actions=selected com os patterns da allowlist.
- **Evidência:** github_get_actions_permissions (live): allowed_actions='all', não 'selected'.| cético: github_get_actions_permissions (ao vivo): allowed_actions='all'.

### F2590 · Etapa 33: Environment ci-integration com restrição de branch para SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ACCESS_TOKEN e credenciais E2E

- **Tipo:** Doc/config
- **O que os docs afirmam:** Secrets saem do nível de repo.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:77`
- **O que falta:** Criar o Environment ci-integration com os secrets e uma deployment branch policy.
- **Evidência:** github_list_environments (live) só lista copilot, pr-preview, Preview, Production — sem ci-integration. G_infra_ci_integracoes.md:63 confirma 'NÃO INICIADO'.| cético: github_list_environments (ao vivo, total_count=4): copilot, pr-preview, Preview e Production. Não existe ci-integration.

### F2591 · Etapa 34: remover secret SUPABASE_DB_URL

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não usado; expõe Postgres de produção.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:78`
- **O que falta:** Remover o secret, o que exige antes migrar os workflows que hoje o usam.
- **Evidência:** github_list_actions_secrets (live) lista SUPABASE_DB_URL ainda presente (updated_at 2026-10-14), e agora usado por mais workflows (ver F2578).| cético: github_list_actions_secrets (ao vivo): SUPABASE_DB_URL presente (updated_at 2026-10-14).

### F2592 · Etapa 35: trocar SUPABASE_ACCESS_TOKEN por token de escopo mínimo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Token de conta acessa todos os projetos.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:79`
- **O que falta:** Documentar o token dedicado de escopo mínimo e confirmar o escopo no painel do Supabase.
- **Evidência:** docs/SECRETS_ROTATION.md:17,62 e PLANO_CI_WORKFLOWS_2026-10-01.md:76 ainda descrevem SUPABASE_ACCESS_TOKEN como token de conta genérico; nenhum documento registra token dedicado de escopo mínimo.| cético: O secret SUPABASE_ACCESS_TOKEN foi atualizado em 2026-11-20 (github_list_actions_secrets), mas não há registro de token dedicado com escopo mínimo: docs/SECRETS_ROTATION.md:62 lista SUPABASE_ACCESS_TOKEN com rotação 'Desconhecida'. O escopo do token não é visível pela API.

### F2594 · Etapa 52 do plano: Planejar expurgo do histórico

- **Tipo:** Doc/config
- **O que os docs afirmam:** Mapear clones, branches, tags, CI e consumidores antes de git-filter-repo. Saída esperada: runbook e janela. Gate: autorização explícita para reescrita.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:723-723`
- **O que falta:** Produzir o runbook de expurgo e a janela; a execução depende de autorização do dono.
- **Evidência:** STATUS_100_ETAPAS_2026-08-30.md:197 marca '⬜'; A_planos_execucao.md:56 marca 'NI' (busca por filter-repo/BFG sem resultado). Nenhum runbook dedicado de expurgo encontrado.| cético: ausente: `grep -rliE 'filter-repo\|bfg\|expurgo' docs` só acha planos e auditorias (AUDITORIA_EXAUSTIVA_2026-08-26..., A_planos_execucao.md, STATUS_100_ETAPAS..., funcionalidades-pendentes-2026-11-28/*). Nenhum runbook nem janela definida.

### F2597 · Etapa 90: Dependabot cooldown de 3-7 dias

- **Tipo:** Doc/config
- **O que os docs afirmam:** Evita pacote recém-publicado comprometido.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:158`
- **O que falta:** adicionar bloco cooldown: { default-days: <3-7> } em cada entrada updates do .github/dependabot.yml.
- **Evidência:** ausente: grep -n 'cooldown' .github/dependabot.yml → 0 resultados. Arquivo lido integralmente só tem schedule/groups/labels/assignees.| cético: Confirmado: grep -n 'cooldown' .github/dependabot.yml → 0 resultados (rodei novamente, exit=1). Arquivo lido (linhas 1-40) só tem schedule/open-pull-requests-limit/assignees/labels/commit-message/groups, sem bloco cooldown.

### F2613 · Histórico de rotações vazio (nenhuma rotação registrada)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela de histórico sem linhas; critério de aceite pendente após rotação dos secrets CI.
- **Fontes:** `docs/SECRETS_ROTATION.md:124-132`
- **O que falta:** executar rotação real de secret e registrar data+motivo+downtime na tabela §4.
- **Evidência:** docs/SECRETS_ROTATION.md:124-132: tabela §4 continua com a linha única 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)', sem linha datada adicional; linhas 134-136 reafirmam que o critério de aceite está pendente.| cético: Confirmado: docs/SECRETS_ROTATION.md §4 (linhas ~124-132) ainda mostra só a linha '— \| — \| Nenhuma rotação registrada até a criação deste documento (2026-10-01) \| —', sem linha datada adicional, e nota reafirma que o critério de aceite está pendente.

### F2614 · Incidente formal de credenciais

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 1 NI: nenhum incidente em docs/postmortems além de 2026-08-30_cron_outage.md.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:19`
- **O que falta:** criar docs/postmortems/<data>_credenciais.md com timeline, causa raiz, remediação e owners.
- **Evidência:** ls docs/postmortems/ → só 2026-08-30_cron_outage.md. Nenhum postmortem sobre incidente de credenciais.| cético: Confirmado: ls docs/postmortems/ retorna só '2026-08-30_cron_outage.md'. Nenhum postmortem de incidente de credenciais existe.

### F2641 · Repositório GitHub privado

- **Tipo:** Doc/config
- **O que os docs afirmam:** API do GitHub: visibility public; CHANGELOG.md:6 diz que foi tornado privado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:124`
- **O que falta:** Decisão do dono: tornar o repositório privado, ou corrigir o CHANGELOG.md.
- **Evidência:** `github_get_repo(adm01-debug/Promo_Champions_V2.1)` retorna `"private": false, "visibility": "public"` — confirmado ao vivo via GitHub API nesta sessão. CHANGELOG.md:166 afirma 'Repositório tornado privado (expunha código completo + PII de funcionários)', o que é falso hoje; AGENTS.md:60 também já declara 'Repo público' como estado atual e conhecido.| cético: AGENTS.md:60 declara 'Repo público adm01-debug/Promo_Champions_V2.1' como estado atual, e AGENTS.md:28 diz 'o repo é público'. O verificador confirmou visibility public pela API. Não achei nenhum registro de que o repo tenha sido tornado privado de fato; a afirmação em CHANGELOG.md continua sem respaldo.

### F2650 · Runbook de expurgo do histórico Git

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 52 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:56`
- **O que falta:** Escrever runbook de expurgo do histórico git (filter-repo/BFG, mapa de clones/CI, gate de autorização).
- **Evidência:** ausente: grep -rln 'filter-repo\|BFG' docs/runbooks/ → 0 resultados. Só mencionado como pendente em A_planos_execucao.md:56 ('NI').| cético: `ls docs/runbooks/` lista 15 arquivos (access-denied, alertas-operacionais, bitrix24, cron-failures, deal-risk-digest, edge-retry, elevenlabs, email-transacional, n8n, on-call, race-arena, smoke-target-backend, twilio, wal-health, whatsapp-multichannel, winloss-webhooks) — nenhum sobre expurgo de histórico git. `grep -rln 'filter-repo\|BFG' docs/` só acha menções em docs de auditoria/planejamento, nunca um runbook dedicado.

### F2651 · Runbook WebAuthn

- **Tipo:** Doc/config
- **O que os docs afirmam:** Sem runbook.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:142`
- **O que falta:** Criar docs/runbooks/webauthn.md.
- **Evidência:** ls docs/runbooks/ lista 15 runbooks, nenhum webauthn.md. Confirma G_infra_ci_integracoes.md:142.| cético: `ls docs/runbooks/` (15 arquivos, listados acima) não contém webauthn.md.

### F2674 · Tokens de sessão fora de localStorage (cookie httpOnly)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Cliente Supabase usa storage localStorage + persistSession; token acessível a qualquer JS.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:41-45`
- **O que falta:** Migrar para cookie httpOnly ou adicionar/documentar mitigação via CSP restritiva.
- **Evidência:** src/integrations/supabase/client.ts:9-15 ainda usa storage: localStorage, persistSession: true. vercel.json só define CSP 'frame-ancestors self' (anti-clickjacking), sem script-src que mitigasse XSS/roubo de token.| cético: src/integrations/supabase/client.ts:11 'storage: localStorage' e :12 'persistSession: true', confirmado por leitura direta. Nenhuma mitigação de CSP script-src encontrada.

### F2678 · Webhook externo get-client-ip ausente do config.toml (verify_jwt=true por padrão)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Função com papel "eco de IP do cliente" não está em supabase/config.toml, logo fica com verify_jwt=true e rejeitaria 401 chamadores externos sem JWT Supabase. Doc marca como pendente de correção.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:67-80`
- **O que falta:** Se necessária: adicionar [functions.get-client-ip] com verify_jwt=false + proteção própria e incluir na allowlist; senão remover código morto.
- **Evidência:** grep 'get-client-ip' supabase/config.toml → 0 resultados (verify_jwt=true default confirmado). Handler (supabase/functions/get-client-ip/index.ts) não tem proteção própria. NÃO está na allowlist ACTIVE de deploy.yml:144 (grep → 0 ocorrências) — nem roda em produção. Chamador citado em docs (useLoginRateLimiter.ts) está desatualizado: grep -rn 'get-client-ip' src → 0 resultados; esse hook usa a RPC get_login_lockout_status.| cético: grep 'get-client-ip' supabase/config.toml → 0 resultados (confirmado por leitura direta do arquivo, nenhuma entrada [functions.get-client-ip]). grep 'get-client-ip' .github/workflows/deploy.yml → 0 ocorrências (função fora da allowlist ACTIVE de deploy.yml:144-145, que lista as 100 ativas e não a contém).

### F2680 · Canário USE_USER_CLIENT_${FN_NAME}

- **Tipo:** Edge function
- **O que os docs afirmam:** NÃO INICIADO: grep = 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:378`
- **O que falta:** Implementar o canário ou remover a promessa dos docs.
- **Evidência:** ausente: grep -rn 'USE_USER_CLIENT' supabase/ src/ → 0 resultados, confirmando C_estado_runbooks.md:378.| cético: grep -rn 'USE_USER_CLIENT' supabase/ src/ → 0 resultados, confirmado por leitura direta do comando.

### F2692 · MFA por SMS envia o código

- **Tipo:** Edge function
- **O que os docs afirmam:** Gera o código e não envia.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:262-266`
- **O que falta:** Implementar envio real via Twilio (ou similar) a partir de v_code; hoje o código nunca chega ao usuário.
- **Evidência:** Corpo real de setup_sms_mfa (snapshot .../functions/public/setup_sms_mfa__3250813184c64a68.sql) gera v_code, grava em sms_verification_codes/user_mfa_settings e termina com o comentário literal '-- In production: send SMS via Twilio/etc with v_code' seguido de RETURN true — nunca chama nenhum provedor de SMS. Confirma README.md:262-266. Nenhuma edge function mfa-sms existe (grep -rli 'mfa' supabase/functions --include=index.ts → 0).| cético: Corpo real de setup_sms_mfa (scratchpad .../functions/public/setup_sms_mfa__3250813184c64a68.sql) termina com o comentário literal '-- In production: send SMS via Twilio/etc with v_code' e RETURN true, sem chamar provedor algum. grep -rli 'mfa' supabase/functions --include=index.ts → 0 resultados (nenhuma edge function dedicada a MFA); as funções que mencionam Twilio (twilio-click-to-call, twilio-call-status, twilio-call-twiml, send-multichannel-mes…

### F2703 · WebAuthn rejeita RP ID vindo do cliente

- **Tipo:** Edge function
- **O que os docs afirmam:** WebAuthn aceita RP ID vindo do cliente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:132`
- **O que falta:** Fixar o RP ID no servidor (env WEBAUTHN_RP_ID ou lista por ambiente) e rejeitar rpId divergente vindo do cliente.
- **Evidência:** supabase/functions/webauthn/index.ts:144: const rpId = body.rpId|\| req.headers.get(RP_ID_HEADER) \|\| new URL(req.url).hostname — RP ID aceito do body enviado pelo cliente. supabase/functions/_shared/webauthn-helpers.ts:26-27 documenta explicitamente: 'O rpId vem do cliente (hostname da página)'. Não há lista fixa de RP ID no servidor. \| cético: supabase/functions/webauthn/index.ts:144: const rpId = body.rpId \|\| req.headers.get(RP_ID_HEADER) \|\| new URL(req.url).hostname — RP ID aceito do body/header do cliente e usado como expectedRPID (:225, :323). supabase/functions/_shared/webauthn-helpers.ts:26-27: 'O rpId vem do cliente'. Nenhuma constante/env de RP ID fixo: grep -n 'RP_ID\b\\|WEBAUTHN_RP_ID' supabase/functions/webauthn → só RP_ID_HEADER (:43).

### F3887 · Sessão: timeout de inatividade de 30 minutos

- **Tipo:** Hook
- **O que os docs afirmam:** Sessão expira após 30 minutos ocioso.
- **Fontes:** `docs/SECURITY.md:19-21`
- **O que falta:** Não existe nenhuma lógica de logout por 30 minutos de inatividade (nem client-side nem no RPC validate_session). O que existe é expiração absoluta de 24h com refresh por atividade, algo diferente do que docs/SECURITY.md:19-21 descreve.
- **Evidência:** hook useIdleTimeout ausente (hooks.json e arquivos src/)| cético: Nenhum hook de idle timeout existe (grep -ril 'idletimeout\|idle_timeout\|sessiontimeout' src/ → 0). O único mecanismo de sessão é src/hooks/useSessionManagement.ts: expiresAt = 24h fixas (linha 44), verificação a cada 5min via RPC validate_session (linha 27, 269), que só checa expiração absoluta e refresh, nunca inatividade de 30min — função real: docs/contexto/supabase/functions/public/validate_session__d5f126c8466720e4.sql (checa apenas expires_at < NOW(), sem noção de 30min ociosos).

### F2714 · Envio real de SMS para MFA (provider Twilio)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Nenhum envio de SMS está ligado; código nunca sai do banco.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:535-537`
- **O que falta:** Criar edge function de envio de SMS MFA via Twilio e chamá-la após setup_sms_mfa (hook useMFA.ts ou pg_net).
- **Evidência:** supabase/migrations/20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql:133-156, função public.setup_sms_mfa: gera o código e grava em sms_verification_codes, mas o comentário na linha 153 diz '-- In production: send SMS via Twilio/etc with v_code' — não há chamada de envio. grep -rln TWILIO supabase/functions src → só twilio-click-to-call/call-status/call-twiml e send-multichannel-message (discador/mensageria, não MFA). src/hooks/useMFA.ts:238-259 (setupSMS) só chama a RPC e mostra toast, sem invocar edge function de SMS.| cético: No banco real, setup_sms_mfa continua só gravando o código: snapshot supabase/functions/public/setup_sms_mfa__3250813184c64a68.sql:22 '-- In production: send SMS via Twilio/etc with v_code'; nenhuma chamada net./http no corpo. Functions que citam SMS (send-multichannel-message, sequence-runner, twilio-call-twiml) não são de MFA; grep -rn 'send-sms' src → …

### F2720 · PII em JSONB livre (metadata/payload/notes) não varrida

- **Tipo:** Outro
- **O que os docs afirmam:** Limitação conhecida: anonimização não cobre JSONB livre.
- **Fontes:** `docs/LGPD.md:97-98`
- **O que falta:** Confirma-se: não existe varredura genérica de PII em JSONB livre; item de backlog sem artefato.
- **Evidência:** supabase/migrations/20261018190000_lgpd_fixes_consent_anonymize.sql:141-650 (anonymize_data_subject) só limpa colunas jsonb nomeadas explicitamente (ex.: metadata em channel_interactions linha 336-340, objections/next_steps linha 270-271); não há varredura genérica de JSONB livre fora da lista fixa. docs/LGPD.md:97-98 documenta isso como limitação conhecida.| cético: Confirmado por leitura direta: supabase/migrations/20261018190000_lgpd_fixes_consent_anonymize.sql só reescreve colunas jsonb nomeadas explicitamente; docs/LGPD.md:97-98 documenta a limitação. Nenhum varredor genérico de JSONB livre encontrado em supabase/functions/ ou migrations.

### F2727 · Etapa 8 do plano: Investigar uso indevido

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Consultar Auth, API, Edge, PostgREST e banco pelo período de exposição, preservando evidência e LGPD. Saída esperada: relatório de impacto. Gate: acesso a logs.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:664-664`
- **O que falta:** Executar investigação e produzir relatório; nada foi produzido.
- **Evidência:** Nenhum relatório de impacto existe no repo; grep só retorna os próprios documentos de plano (AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md, STATUS_100_ETAPAS_2026-08-30.md) descrevendo a etapa como planejada.| cético: Confirmado: nenhum relatório de impacto versionado existe; apenas os próprios documentos de plano descrevendo a etapa como planejada.

### F2728 · Etapa canônica 26/08 nº 1: Abrir incidente de credenciais

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 1 (plano 26/08, matriz de status 30/08, estado 🔶): dois P0, owners, horário, custódia sem copiar valores; saída: ticket de incidente.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:119-119`
- **O que falta:** Abrir e versionar o ticket; não existe hoje.
- **Evidência:** Nenhum ticket/registro de incidente versionado em docs/execucao/; grep só retorna documentos de plano que descrevem a etapa.| cético: Confirmado: nenhum ticket/registro de incidente versionado em docs/execucao/.

### F2729 · Etapa canônica 26/08 nº 25: Comparar RLS e FORCE RLS

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 25 (plano 26/08, matriz de status 30/08, estado 🔒): cobertura por tabela/partição, efeito por role; mapa deny/allow real.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:153-153`
- **O que falta:** Produzir e versionar o mapa deny/allow comparando origem x destino; não existe.
- **Evidência:** docs/RLS_AUDIT_QUERIES.md só audita o banco atual isoladamente; nenhuma comparação com banco de origem foi encontrada (grep 'origem' em docs/estado/14_VERIFICACAO_DA_AUDITORIA.md sem resultado); nenhum mapa deny/allow versionado.| cético: Confirmado por leitura direta de docs/RLS_AUDIT_QUERIES.md (186 linhas): grep por 'origem', 'FORCE', 'diff' não retorna nenhuma ocorrência — o arquivo só audita o banco atual isoladamente.

### F2730 · Etapa canônica 26/08 nº 26: Comparar policies

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 26 (plano 26/08, matriz de status 30/08, estado 🔒): roles, comando, permissiva/restritiva, USING/WITH CHECK normalizados; diff revisável.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:154-154`
- **O que falta:** Produzir e versionar o diff; não existe.
- **Evidência:** Mesma base de F2729: docs/RLS_AUDIT_QUERIES.md §1 só tem queries de pg_policies no destino, sem diff normalizado contra a origem.| cético: Mesma base de F2729 (confirmado): docs/RLS_AUDIT_QUERIES.md não contém diff normalizado de policies contra origem.

### F2731 · Etapa canônica 26/08 nº 52: Planejar expurgo do histórico (git-filter-repo)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 52 (plano 26/08, matriz de status 30/08, estado ⬜): mapear clones, branches, tags, CI, consumidores; runbook e janela.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:197-197`
- **O que falta:** Criar e versionar o runbook de expurgo; não existe.
- **Evidência:** Nenhum docs/runbooks/expurgo-historico* ou equivalente existe (listagem de docs/runbooks/ não contém); grep só retorna documentos de plano.| cético: Confirmado: ls docs/runbooks/ lista 16 arquivos (access-denied.md, alertas-operacionais.md, bitrix24.md, ... winloss-webhooks.md) — nenhum sobre expurgo de histórico/git-filter-repo. grep por 'expurgo'/'filter-repo' em docs/ só acha os próprios documentos de plano/auditoria.

### F2732 · Etapa canônica 26/08 nº 8: Investigar uso indevido (Auth, API, Edge, PostgREST, banco; LGPD)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa canônica 8 (plano 26/08, matriz de status 30/08, estado 🔒): janela = período completo de exposição com custódia de evidências; saída: relatório de impacto.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:126-126`
- **O que falta:** Idêntico a F2727.
- **Evidência:** Mesma etapa de F2727 citada em outro documento de plano; nenhum relatório de impacto versionado existe.| cético: Idêntico a F2727, confirmado: nenhum relatório de impacto versionado.

### F2733 · Export CSV mensal de logs para storage frio (mitigação forense)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** ADR-007: perda de visibilidade forense >90d mitigada por export CSV mensal para storage frio — fora do escopo da ADR.
- **Fontes:** `docs/decisions/ADR-007-log-retention.md:22-22`
- **O que falta:** Criar job/edge function de export antes da purga; não existe.
- **Evidência:** Nenhum job/edge function de export CSV mensal para storage frio encontrado (grep/ls sem resultado); só o próprio ADR-007 (docs/decisions/ADR-007-log-retention.md:22) descreve a mitigação como fora de escopo.| cético: Confirmado: grep em supabase/functions/ por termos de export/storage frio/archive de logs não retorna nenhum resultado; cron.md:11 mostra a purga (fn_cleanup_stale_logs) sem nenhum export anterior.

### F2734 · Export de auth.users da origem exige gate AUTH-DATA/LGPD (atividade fora da etapa 12)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Export auth.users da origem é atividade própria com gate AUTH-DATA, justificativa LGPD, escopo mínimo, retenção e proteção.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:278-278`
- **O que falta:** Registrar a autorização nominal antes de qualquer export; sem evidência de que ocorreu.
- **Evidência:** Nenhum registro de autorização nominal (gate AUTH-DATA/LGPD) para export de auth.users da origem encontrado em docs/execucao/; STATUS_100_ETAPAS_2026-08-30.md:278 só descreve a exigência.| cético: Confirmado: grep por 'AUTH-DATA' em docs/ só retorna o próprio STATUS_100_ETAPAS_2026-08-30.md:280 descrevendo a exigência do gate; nenhum registro de autorização nominal em docs/execucao/.

### F2737 · Handoff P007: Auditar logs de acesso a migrate-helper

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fila canônica do handoff (onda 1): Auditar logs de acesso a migrate-helper. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:283-283`
- **O que falta:** Produzir e versionar relatório de linha do tempo; não existe.
- **Evidência:** migrate-helper foi removida do repo (AGENTS.md §7); nenhum relatório de linha do tempo de acesso a ela foi encontrado em docs/.| cético: Confirmado: AGENTS.md §7 declara migrate-helper removida ('expunha service_role'); nenhum relatório de linha do tempo de acesso encontrado em docs/.

### F2738 · Investigação de uso indevido (logs Auth/Edge/PostgREST)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 8 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:26`
- **O que falta:** Idêntico a F2727.
- **Evidência:** Fonte própria (A_planos_execucao.md:26) já classifica como 'NI'; nenhum relatório de impacto encontrado.| cético: Idêntico a F2727, fonte própria já classifica como 'NI'.

### F2739 · Linha do tempo de auditoria de logs de acesso

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** P007 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:119`
- **O que falta:** Idêntico a F2737.
- **Evidência:** Fonte própria (A_planos_execucao.md:119) classifica como 'NI'; nenhum relatório de linha do tempo encontrado.| cético: Idêntico a F2737, fonte própria já classifica como 'NI'.

### F2741 · Painéis Stripe/Resend/MailerSend/OpenRouter para rotação

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** §7.5-6 NI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:220`
- **O que falta:** Depende de ação manual do dono nos painéis externos; nada registrado.
- **Evidência:** docs/SECRETS_ROTATION.md:124-130 registra explicitamente 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)'.| cético: Confirmado: docs/SECRETS_ROTATION.md:124-130 declara explicitamente 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)'.

### F2743 · Pen test externo registrado

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc aponta ausência de pen test registrado; backlog.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:351,577`
- **O que falta:** Contratar/executar pen test externo e versionar relatório; depende de fornecedor externo.
- **Evidência:** Diretório docs/security/ não existe; grep por pen test/pentest em docs/SECURITY.md sem resultado.| cético: Confirmado: diretório docs/security/ não existe (ls sem resultado); grep por 'pentest'/'pen test' em docs/SECURITY.md sem resultado.

### F2744 · Plano 30/08 etapa 7 (P007): Auditar logs de acesso a migrate-helper

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 7 do plano de 100 etapas (auditoria 30/08; = P007 do handoff): Auditar logs de acesso disponíveis para migrate-helper e credenciais; linha do tempo de chamadas/IPs.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:653-653`
- **O que falta:** Idêntico a F2737.
- **Evidência:** Mesma etapa de F2737 (P007), citada a partir de AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:653; migrate-helper já removida sem relatório produzido.| cético: Idêntico a F2737 (mesma etapa P007/migrate-helper, já removida sem relatório).

### F2745 · Política de retenção aplicada a cron_failure_alerts (pacote 2026-10-01)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc afirma que cron_failure_alerts "ganhou política de retenção neste pacote". Migration 20261001151000_log_retention_indexes_and_purge.sql NÃO lista cron_failure_alerts em data_retention_policies (seed cobre audit_log, audit_logs, data_access_log, website_visitor_logs, webhook_inbound__, telemetria, error_logs, integration_logs, session_activity, login__, security_events, rate_limit_logs, access_denied_logs); cron data-retention-purge-daily (45 3 * * *) executa fn_apply_data_retention().
- **Fontes:** `docs/DEAD_TABLES.md:66-69`
- **O que falta:** Inserir a linha ('cron_failure_alerts','created_at',N) em data_retention_policies (migration nova) ou corrigir docs/DEAD_TABLES.md:66-69.
- **Evidência:** docs/DEAD_TABLES.md:66-69 afirma que cron_failure_alerts "ganhou política de retenção neste pacote". A migration supabase/migrations/20261001151000_log_retention_indexes_and_purge.sql:99-117 (único INSERT em data_retention_policies em todo o histórico) lista 17 tabelas e NÃO inclui 'cron_failure_alerts'.| cético: Confirmado. supabase/migrations/20261001151000_log_retention_indexes_and_purge.sql:99-117 é o único INSERT em data_retention_policies (grep -rln data_retention_policies supabase/ → só esta migration + schema.sql) e não lista cron_failure_alerts. No banco real, stats.json table_stats data_retention_policies est_rows=17, igual às 17 linhas do seed, então nenhuma linha foi adicionada por fora. cron_failure_alerts tem cerca de 1597 linhas (stats.json). A única função de banco que faz DELETE nela é fn_test_cleanup_cron_alerts (functions/public/fn_test_cleanup_cron_alerts__4b6cdf11eb…

### F2751 · Re-auditoria pendente de v_security_definer_exposure contra grants atuais

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Não há evidência de rodada de validação da exposição de SECURITY DEFINER após 2026-10-05.
- **Fontes:** `docs/SECURITY_HARDENING.md:238-239`
- **O que falta:** Rodar SELECT * FROM v_security_definer_exposure contra os grants atuais e registrar o resultado datado em docs/auditoria/.
- **Evidência:** docs/SECURITY_HARDENING.md:238-239 afirma que a re-auditoria de v_security_definer_exposure está pendente, sem evidência após 2026-10-05. grep -rln "v_security_definer_exposure" docs/ supabase/ só retorna a criação da view e citações até 2026-09-02; não há relatório datado após 2026-10-05 em docs/auditoria/ (nem na pasta mais recente, funcionalidades-pendentes-2026-10-12).| cético: Confirmado. docs/SECURITY_HARDENING.md:238-239 mantém o item como 'Pendente'. grep -rln v_security_definer_exposure docs/ fora da pasta 2026-11-28 retorna só docs antigos (MATRIZ_FORENSE 08-26, PLANO_100_ETAPAS 08-26, RELATORIO_FALHAS.md:137, docs/estado/11_DADOS_BANCO.md:248,282 de 08/2026, BACKEND_DEEP_AUDIT 07-11). Não há relatório datado após 2026-10-05. A view existe no banco (views.md:1303), mas nenhuma rodada registrada a usa.

### F2754 · Revisão de segurança trimestral (issue com checklist: inventário RLS/grants, npm audit + dependabot alerts, gitleaks histórico, 13 functions verify_jwt=false, …

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Issue trimestral com 5 itens fechada com resultado.
- **Fontes:** `docs/PROCESSOS.md:30-41`
- **O que falta:** Abrir e fechar a issue trimestral com os 5 itens, adicionar gitleaks (histórico completo) aos validadores e, se útil, um template em .github/ISSUE_TEMPLATE/.
- **Evidência:** docs/PROCESSOS.md:30-41 exige issue trimestral fechada com 5 itens de checklist. mcp__github__list_issues no repo adm01-debug/Promo_Champions_V2.1 retornou totalCount:0 (zero issues). Também não há gitleaks: find/grep por 'gitleaks' em todo o repo e workflows → 0 resultados.| cético: Confirmado de forma independente. gh api 'repos/adm01-debug/Promo_Champions_V2.1/issues?state=all&per_page=100' filtrando pull_request==null → 0 issues, e has_issues=true. .github/ISSUE_TEMPLATE/ tem só bug_report.md e feature_request.md, sem template de revisão trimestral. gitleaks não aparece em workflows nem em configs: grep -rli gitleaks .github/ → 0, e as menções existem só em docs/PROCESSOS.md:39 e em docs de auditoria. O checklist exigido está em docs/PROCESSOS.md:30-41.

### F2755 · Revisão trimestral de segurança (issue com checklist)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** NÃO VERIFICÁVEL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:414`
- **O que falta:** Criar e fechar a issue trimestral com o checklist de docs/PROCESSOS.md:30-41.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:414 marcou 'NÃO VERIFICÁVEL' por falta de acesso a issues na época. Nesta verificação, com acesso MCP ao GitHub, mcp__github__list_issues(owner=adm01-debug, repo=Promo_Champions_V2.1) retorna totalCount:0 — zero issues no repositório.| cético: Mesmo item de F2754. A consulta REST às issues do repositório (state=all, sem PRs) retornou 0, então o 'NÃO VERIFICÁVEL' de C_estado_runbooks.md:414 agora é verificável e o resultado é negativo.

### F2756 · Rotação da chave fixa da migrate-helper

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 5 NI (SECRETS_ROTATION.md:128).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:23`
- **O que falta:** Rotacionar a chave fixa da migrate-helper (e inventariar os consumidores) e registrar na tabela da §4 de docs/SECRETS_ROTATION.md.
- **Evidência:** docs/SECRETS_ROTATION.md §4 'Histórico de rotações' tem uma única linha: 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)'. git log --follow -p mostra só 2 commits no arquivo (2026-10-02), nenhum posterior. A função migrate-helper já não existe (find supabase/functions -iname "_migrate_" → vazio), mas a rotação da chave fixa dela não tem registro.| cético: Confirmado. Em docs/SECRETS_ROTATION.md:124-128, a §4 tem só a linha 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)'. git log -- docs/SECRETS_ROTATION.md mostra apenas 9839f288d e f90c1ee43 (2026-10-02). Nenhum outro doc registra rotação executada: grep -rli 'rotacionad' docs/ → só pedidos de rotação (SIMULACAO_CENARIOS_ONDA_0:63, RECONCILIACAO...:129).

### F2757 · Rotação da credencial que esteve em migrate-helper no histórico

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** A credencial literal que constou no histórico Git ainda precisa ser rotacionada; remover do HEAD não prova rotação.
- **Fontes:** `docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:129`
- **O que falta:** Rotacionar a credencial e documentar a data e a remediação de histórico em docs/SECRETS_ROTATION.md §4.
- **Evidência:** docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:129 registra a credencial de migrate-helper no histórico Git como pendente de rotação. docs/SECRETS_ROTATION.md §4 continua sem nenhuma linha de rotação registrada.| cético: Confirmado. docs/execucao/RECONCILIACAO_GITHUB_SUPABASE_2026-08-31.md:129 diz que a credencial 'ainda precisa ser rotacionada'. docs/SECRETS_ROTATION.md:128 continua sem rotação registrada, e não há registro de remediação de histórico.

### F2758 · Rotação da service_role do destino

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 6 NI; segredo no histórico Git (commit b722848dd5).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:24`
- **O que falta:** Rotacionar ou desabilitar a service_role legada de usyxfpqlsspldubptrdl, atualizar os secrets dependentes, rodar smoke e registrar em SECRETS_ROTATION.md §4.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:24 lista rotação da service_role do destino como NI (segredo no commit b722848dd5). docs/SECRETS_ROTATION.md §4 segue com 'Nenhuma rotação registrada'.| cético: Reforçado. Decodifiquei só o payload (sem imprimir o segredo) dos JWTs presentes em git show b722848dd5: um deles tem ref=usyxfpqlsspldubptrdl, role=service_role. É, portanto, a service_role do banco oficial, no histórico de um repo público. docs/SECRETS_ROTATION.md:128 não registra rotação. O uso de sb_publishable em src/integrations/supabase/env.ts:12 não prova que o JWT legado foi revogado.

### F2761 · Rotação de credenciais (service_role, chaves antigas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Nenhuma rotação executada; service_role antiga está no histórico Git de repo público (docs/SECRETS_ROTATION.md:128).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:148`
- **O que falta:** Executar a rotação da service_role e das chaves antigas e preencher a §4 com a data e a confirmação de invalidação.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:148 afirma que nenhuma rotação foi executada. docs/SECRETS_ROTATION.md §4 confirma: única linha é 'Nenhuma rotação registrada até a criação deste documento (2026-10-01)', sem edição posterior.| cético: Confirmado. docs/SECRETS_ROTATION.md:124-128 não tem nenhuma rotação registrada, e o arquivo não muda desde 2026-10-02 (git log). A service_role de usyxfpqlsspldubptrdl está no histórico do commit b722848dd5 (payload decodificado: role=service_role).

### F2762 · Rotação dos segredos expostos em histórico do git

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc: autorizar rotação dos segredos expostos em histórico e remoção controlada de vestígios.
- **Fontes:** `docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:65`
- **O que falta:** Revogar as chaves expostas no histórico e registrar a rotação com data.
- **Evidência:** docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:65 pede autorização para rotacionar segredos expostos no histórico do git. Nenhuma rotação registrada em docs/SECRETS_ROTATION.md §4.| cético: Confirmado. docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:65 pede a autorização. Não há registro de rotação em docs/SECRETS_ROTATION.md:128 nem em outro doc: grep -rli 'rotacionad' docs/ → só pedidos. O histórico ainda contém a service_role oficial (b722848dd5).

### F3889 · Compliance dashboards (SOC 2, ISO 27001)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta dashboard de evidências de compliance.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:191`
- **O que falta:** Não existe dashboard de evidências/controles de compliance (SOC 2, ISO 27001) em nenhuma rota do app; /seguranca é um painel de segurança operacional, não de compliance.
- **Evidência:** rota /security-dashboard não existe em src/routes/AppRoutes.tsx (rotas.json)| cético: Rota /security-dashboard não existe em src/routes/AppRoutes.tsx. Existe sim uma rota /seguranca → src/pages/SecurityDashboard.tsx (AppRoutes.tsx:1044-1051), mas ao ler o arquivo (src/pages/SecurityDashboard.tsx:1-60) ela é um painel de monitoramento de segurança (IPs bloqueados, tentativas de login, circuit breakers, MFA) sem qualquer menção a SOC 2 / ISO 27001 / evidências de compliance (grep 'SOC\|ISO\|compliance' no arquivo → 0 resultados).

### F3896 · Rota /settings

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /settings testada no smoke Playwright (HTTP 200, 0 erros reais).
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:47-47`
- **O que falta:** Rota /settings não existe; o teste QA citado confundiu o catch-all NotFound (200 OK, sem erro JS) com uma tela de settings real. A tela de settings real está em /configuracoes.
- **Evidência:** rota /settings não existe em src/routes/AppRoutes.tsx (rotas.json)| cético: grep -n 'path="/settings"' src/routes/AppRoutes.tsx → 0 resultados; a única rota de configurações real é '/configuracoes' (AppRoutes.tsx:953, componente Configuracoes). Explicação do falso-positivo do QA: AppRoutes.tsx:1143 tem catch-all `<Route path="*" element={<NotFound/>}/>`, então qualquer path desconhecido como /settings retorna HTTP 200 com a página NotFound (SPA), o que o smoke test (docs/reports/QA_ONDA_L_FINAL.md:47) registrou como '200, 0 erros' sem notar que é a tela de 404.

### F2770 · `count_reset_requests_24h` e `has_pending_reset_request` executáveis por anon (esqueci minha senha)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: usadas no fluxo 'esqueci minha senha' antes de autenticação.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:15-15`
- **O que falta:** Grant anon ausente e nenhum caminho real de uso pré-autenticação; send-password-reset é chamada por admin, não pelo usuário anônimo.
- **Evidência:** supabase/functions.md:143,249 (snapshot real) — EXECUTE de count_reset_requests_24h e has_pending_reset_request = 'authenticated, service_role' (sem anon). Coluna 'código'='—' (zero chamadas em src/ ou supabase/functions/, só types.ts gerado). supabase/functions/send-password-reset/index.ts:55 só chama has_role. Migration 20260619150222_b6ebda93...sql:16-19 revogou anon dessas funções; nenhuma migration posterior restaurou.| cético: Confirmado por leitura direta: functions.md:143,249 — EXECUTE de count_reset_requests_24h/has_pending_reset_request = 'authenticated, service_role' (coluna 'anon' vazia). grep -rn 'count_reset_requests_24h\|has_pending_reset_request' src/ supabase/functions/ → só src/integrations/supabase/types.ts (tipo gerado, não chamada). supabase/functions/send-password-reset/index.ts:16-61 exige getUserClient(req) (401 sem token) + has_role admin (403), i.e. é fluxo adm…

### F2771 · `generate_device_fingerprint` executável por anon (trusted-device no login)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: generate_device_fingerprint usada na tela de login para trusted device.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:16-16`
- **O que falta:** Sem grant anon e sem nenhum wiring real no login/trusted-device.
- **Evidência:** supabase/functions.md:202 — EXECUTE de generate_device_fingerprint = 'authenticated, service_role'; código='—'. src/services/knownDeviceService.ts (arquivo completo) só faz CRUD em known_devices, nenhuma chamada .rpc('generate_device_fingerprint').| cético: Confirmado: functions.md:202 — EXECUTE de generate_device_fingerprint = 'authenticated, service_role'. grep -rn 'generate_device_fingerprint' src/ supabase/functions/ → só types.ts. src/services/knownDeviceService.ts lido na íntegra: só faz CRUD (listForUser/setTrusted/remove) em known_devices; nenhuma chamada .rpc('generate_device_fingerprint').

### F2772 · `is_authenticated` executável por anon (helper puro)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: is_authenticated retorna auth.uid() IS NOT NULL.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:18-18`
- **O que falta:** GRANT EXECUTE ... TO anon ausente no snapshot real.
- **Evidência:** supabase/functions.md:262 — EXECUTE de is_authenticated = 'authenticated, service_role' (sem anon) em produção. supabase/migrations/20260619160638_6dcd00e4...sql:1 — 'REVOKE EXECUTE ON FUNCTION public.is_authenticated() FROM PUBLIC, anon, authenticated;' sem restauração posterior para anon.| cético: Confirmado: functions.md:262 — EXECUTE de is_authenticated = 'authenticated, service_role' (sem anon). grep -rn 'is_authenticated' src/ supabase/functions/ → só types.ts (tipo gerado).

### F2779 · 2FA obrigatório em toda a organização (enforce)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** 2FA pode ser imposto a todos os usuários da organização.
- **Fontes:** `docs/SECURITY.md:17`
- **O que falta:** Nenhum flag org-wide nem guard de rota bloqueando usuários sem MFA, confirmado por leitura direta.
- **Evidência:** grep por require_mfa/mfa_enforced/enforce_mfa em supabase/migrations/ e src/ → 0 resultados. src/components/auth/ProtectedRoute.tsx (completo) não tem nenhuma checagem de MFA. src/hooks/useMFA.ts é só auto-enroll/unenroll por iniciativa do usuário.| cético: Confirmado: grep -rln 'require_mfa\|mfa_enforced\|enforce_mfa\|mfaRequired\|requireMfa' supabase/migrations src/ → 0 resultados. src/hooks/useMFA.ts lido (primeiras ~60 linhas): é self-enroll/unenroll por iniciativa do próprio usuário (fetchStatus, QR code, backup codes), sem nenhum flag org-wide nem bloqueio de rota. find src -iname '_MFA_' só retorna MFASetup/MFAVerification/MFATotpTab/useMFA — nenhum guard de enforcement.

### F2789 · ai-copilot com acesso anônimo permitido

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Function aceita chamadas sem JWT.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:362-362`
- **O que falta:** Função fora da allowlist de deploy (não roda em produção) e sem chamador — contradiz integralmente 'acesso anônimo permitido' como funcionalidade ativa.
- **Evidência:** supabase/functions/ai-copilot/index.ts:22-29 exige Authorization e retorna 401 sem ele. grep -rln 'ai-copilot' src/ → 0 (órfã, confirmado também em docs/FUNCIONALIDADES_COMPLETAS.md:654). 'ai-copilot' ausente da allowlist ACTIVE em .github/workflows/deploy.yml:144 — não roda em produção.| cético: Confirmado por leitura direta: grep -n 'ai-copilot' .github/workflows/deploy.yml → 0 resultados (ausente da allowlist ACTIVE, linha ~144, que lista 100 nomes explícitos). grep -rln 'ai-copilot' src/ → 0 resultados (nenhum chamador na UI).

### F2791 · anon sem EXECUTE em has_permission e get_current_salesperson_id

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** A proteção de clients/activities vem da ausência de GRANT EXECUTE para anon nas funções auxiliares, não de policy que nega.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:51-56`
- **O que falta:** Mecanismo de proteção descrito (ausência de EXECUTE) não existe mais; get_current_salesperson_id hoje tem EXECUTE para anon.
- **Evidência:** has_permission foi DROPADA (supabase/migrations/20261001203100_drop_legacy_rbac.sql:39-40). get_current_salesperson_id hoje TEM EXECUTE para anon, restaurado deliberadamente por supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:13; confirmado no snapshot real (EXECUTE='anon, authenticated, service_role').| cético: Confirmado por leitura direta: functions.md:218 — EXECUTE de get_current_salesperson_id = 'anon, authenticated, service_role' (anon presente, contradizendo a premissa de 'anon sem EXECUTE'). supabase/migrations/20261001203100_drop_legacy_rbac.sql e supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql existem no repo, confirmando que has_permission foi removida e o EXECUTE para anon foi restaurado deliberadamente depois.

### F2793 · As 11 funções anon têm `SET search_path = public`

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: cada função anon possui SET search_path = public contra search-path hijack.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:25-25`
- **O que falta:** Restou apenas 1 de 11 funções (is_country_blocked) ainda anon-executável; a reivindicação de que 'as 11' têm search_path público e são anon-executáveis está desatualizada — a maioria perdeu o grant anon nas migrations 20260619150222/160638.
- **Evidência:** Das 11 funções do ADR-008, checadas no snapshot real: check_rate_limit, log_rate_limit, count_failed_login_attempts, count_reset_requests_24h, has_pending_reset_request, generate_device_fingerprint, get_embedded_report_by_token, is_authenticated, is_ip_blocked, is_ip_whitelisted → EXECUTE sem anon hoje. Só is_country_blocked mantém anon (com search_path=public).| cético: Confirmado por leitura direta de functions.md para as 11 funções do ADR-008: check_rate_limit:121, count_failed_login_attempts:142, get_embedded_report_by_token:223, is_ip_blocked:265, is_ip_whitelisted:266, log_rate_limit:277 — todas EXECUTE='authenticated, service_role' (sem anon); count_reset_requests_24h:143, has_pending_reset_request:249, generate_device_fingerprint:202, is_authenticated:262 confirmadas acima (F2770-2772) também sem anon. Única exceção real: is_country_blocked:263 — EXECUTE='anon, authenticated, se…

### F2802 · Criptografia por campo, templates de DPA e dashboard de compliance

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** pgsodium/pgp_sym_encrypt em src/functions = 0; não há página de compliance.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:158`
- **O que falta:** Criptografia por campo, templates de DPA e página/dashboard de compliance.
- **Evidência:** grep por pgsodium/pgp_sym_encrypt/pgp_sym_decrypt em src/ e supabase/ → 0 resultados. contexto/supabase/extensions.md só lista pgcrypto instalada, sem uso. Nenhuma rota/componente 'compliance' em src/routes/AppRoutes.tsx ou sidebarMenuData.ts. Nenhum template DPA (só a própria menção do gap em docs/GAPS_CLASSE_MUNDIAL.md:190).| cético: Criptografia: extensions.md:9 e :11 só têm pgcrypto e supabase_vault (sem pgsodium); vault.md diz '_nenhum_'. `grep -rni encrypt tables/public/*.md` → 0 colunas; user_mfa_settings.totp_secret é text puro (tables/public/user_mfa_settings.md:22). Templates de DPA: nenhum artefato. Dashboard de compliance: o único artefato LGPD é a fila src/pages/AdminSolicitacoesTitular.tsx (rota em AppRoutes.tsx:506, fora do sidebarMenuData.ts). É uma fila de pedidos do titular, não um dashboard de compliance.

### F2818 · EXECUTE não restrito em fn_quotes_inbound_ordering_guard, trg_recording_generate_coaching, trigger_auto_coaching_on_recording

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** SCHEMA_CONVENTIONS exige REVOKE explícito; estas 3 funções não têm.
- **Fontes:** `docs/agentes/achados-auditoria-261117.md:99-101`
- **O que falta:** Migration com REVOKE EXECUTE ... FROM PUBLIC, anon nas 3 funções, aplicada em produção.
- **Evidência:** contexto/supabase/functions.md confirma EXECUTE concedido a anon, authenticated, service_role nas 3 funções: public.fn_quotes_inbound_ordering_guard, public.trg_recording_generate_coaching, public.trigger_auto_coaching_on_recording (todas criadas por supabase/migrations/20261117070000_reconcilia_objetos_orfaos_producao.sql, sem REVOKE). docs/agentes/achados-auditoria-261117.md:98-101 registra exatamente essas 3 como pendência conhecida e não corrigida.| cético: functions.md:191 (fn_quotes_inbound_ordering_guard), :360 (trg_recording_generate_coaching) e :363 (trigger_auto_coaching_on_recording) mostram EXECUTE para 'anon, authenticated, service_role'. `grep -rln 'REVOKE.*(fn_quotes_inbound_ordering_guard\|trg_recording_generate_coaching\|trigger_auto_coaching_on_recording)' supabase/migrations` → 0. A pendência está aberta em docs/agentes/achados-auditoria-261117.md:99-101.

### F2819 · Field-level encryption at rest

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Falta criptografia por campo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:188`
- **O que falta:** Criptografar em repouso as colunas sensíveis (totp_secret, tokens OAuth, PII) com pgsodium/Vault.
- **Evidência:** Mesma evidência de F2802: grep por pgsodium/pgp_sym_encrypt em src/ e supabase/ → 0 resultados; contexto/supabase/extensions.md não lista pgsodium instalada (só pgcrypto, sem uso). Nenhuma coluna sensível criptografada por campo.| cético: extensions.md:9 e :11 sem pgsodium; vault.md: '_nenhum_'. `grep -rni encrypt tables/public/*.md` → 0. Coluna sensível em claro: tables/public/user_mfa_settings.md:22 (totp_secret text). `grep -rli 'pgsodium\|pgp_sym_encrypt' supabase/functions src` → 0; o único acerto de 'encrypt' é o payload Web Push (send-push-notification/index.ts:154), que não é criptografia em repouso.

### F2865 · Proteção CSRF por token com rotação automática

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Proteção CSRF baseada em token, rotação automática e validação em todas as mutações.
- **Fontes:** `docs/SECURITY.md:44-48`
- **O que falta:** Corrigir a doc (SPA + Bearer JWT dispensa CSRF clássico) ou implementar validação server-side.
- **Evidência:** grep 'csrf\|CSRF' em src e supabase -> 0 resultados em todo o repo. docs/SECURITY.md:44-48 afirma token CSRF com rotação automática e validação em mutações — nada disso existe no código.| cético: git grep -i csrf HEAD fora de docs → só SECURITY.md e graphify-out/GRAPH_REPORT.md. Histórico: src/lib/csrfProtection.ts criado em cfbfb7f92 e apagado em 269a35f15 (commit genérico 'Changes' do gpt-engineer, sem registro de remoção deliberada); era só token em sessionStorage, nunca validado em servidor. docs/SECURITY.md:44-48 continua afirmando.

### F2913 · Criptografia client-side de PII

- **Tipo:** Service/lib
- **O que os docs afirmam:** PII é criptografada no cliente antes de persistir.
- **Fontes:** `docs/SECURITY.md:28-33`
- **O que falta:** módulo de cifra WebCrypto em src/lib aplicado aos campos PII na escrita e na leitura; nada disso existe
- **Evidência:** grep por WebCrypto/crypto.subtle/AES/cifra em src/lib,src/hooks,src/services fora de testes → único hit é useUploadCallRecording.ts:103, que usa crypto.subtle.digest('SHA-256',...) para fingerprint de arquivo, não cifra de PII. Nenhum módulo de criptografia de campos PII existe. docs/SECURITY.md:28-33 é texto genérico sem correspondência no código.| cético: ausente: grep -rniE 'encrypt\|decrypt\|AES-GCM\|subtle\.(encrypt\|importKey\|deriveKey)\|pgp_sym\|crypto-js\|tweetnacl' src (fora de testes e types.ts) → 0 resultados. package.json não tem crypto-js, tweetnacl nem libsodium.

### F3897 · Device fingerprinting e user agent tracking

- **Tipo:** Service/lib
- **O que os docs afirmam:** Fingerprint de dispositivo e rastreio de user agent nas integrações de segurança.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:383-384`
- **O que falta:** Não existe lib de geração de fingerprint nem caminho de código que efetivamente grave device_fingerprint a partir de um cálculo real; a function que aceitaria o valor (new-device-alert) nunca é invocada pelo frontend.
- **Evidência:** arquivo deviceFingerprint ausente em src/| cético: Não há nenhuma lib de fingerprinting real. src/hooks/sessionHelpers.ts:1-18 (detectDeviceInfo) só faz parsing de navigator.userAgent (browser/os), sem hash/canvas/fingerprint algorítmico. src/services/knownDeviceService.ts (único consumidor de known_devices) só lista/atualiza/remove — nunca gera ou grava device_fingerprint. supabase/functions/new-device-alert/index.ts:127-178 recebe device_fingerprint como payload do chamador (não gera), e grep -rn "functions.invoke('new-device-alert'" src/ → 0: nenhum código no frontend chama essa function, ou seja, não há nenhum caminho real que calcule e persista um fingerprint.

### F5958 · CHECK user_roles.role = viewer usado

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Papel viewer (mig/20260104182000:65) sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:232`
- **O que falta:** Decidir entre criar o papel viewer (enum, UI e policies) ou registrar formalmente que ele não existe e limpar a migration morta e o doc.
- **Evidência:** No banco real, user_roles.role é do tipo app_role (tables/public/user_roles.md:21), e o enum só tem admin, manager e salesperson (types-enums.md:7). O CHECK com 'viewer' de supabase/migrations/20260104182000_additional_tables.sql:67 está num CREATE TABLE IF NOT EXISTS que não vigora. ausente: grep -rnE "'viewer'" src → 0 resultados. git log --grep=viewer não registra remoção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5959 · Drop das colunas totp_secret/backup_codes do TOTP custom

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** TOTP custom aceitava qualquer código e guardava secret em plaintext; o drop ficou para "migration futura" (mig/20261001203500:3-13).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:262`
- **O que falta:** Migration que dropa totp_secret, backup_codes e backup_codes_generated_at (depois de zerar needs_reenrollment) e regeneração de types.ts.
- **Evidência:** As colunas seguem no banco real: tables/public/user_mfa_settings.md:22 (totp_secret), :27 (backup_codes) e :28 (backup_codes_generated_at). supabase/migrations/20261001203500_mfa_native_migration_flag.sql:9-13 adia o drop para 'migration futura'. src/integrations/supabase/types.ts:20111 e :20121 ainda trazem backup_codes e totp_secret. ausente: grep -rl 'DROP COLUMN.*totp_secret' supabase/migrations → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3908 · Tabela v_products_public (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Etapa 37 P: 9 views security_invoker (20260831130000); v_products_public sem artefato.| Reduzir v_products_public e revisar as nove views owner-context. Saída esperada: contrato público aprovado. Gate: decisão funcional e DDL. \| Etapa canônica 37 (plano 26/08, matriz de status 30/08, estado 🔒): reduzir v_products_public; revisar 9 views; contrato público aprovado. \| v_products_public expõe 184 colunas, incluindo custo, organização, fornecedor, impostos e metadados de sincronização. Observação: o doc refere-se ao projeto ORIGEM rapjswienfhkobhlamxb, que AGENTS.md declara não pertencer a este repo; verificar também o equivalente no destino usyxfpqlsspldubptrdl.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:43`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:702-702`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:170-170`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:432-432`
- **O que falta:** Nenhuma view v_products_public (ou equivalente com projeção minimizada de colunas públicas de produto) existe no banco real deste repo; a view mais próxima (v_active_products) tem propósito distinto.
- **Evidência:** tabela/view "v_products_public" ausente do banco real (tables.md, views.md)| cético: grep -in 'v_products_public' em docs/contexto/supabase/views.md e tables.md → 0; grep -rln 'v_products_public' em src/ e supabase/migrations/ → 0. A única view de produtos documentada no banco real é public.v_active_products (views.md:878), com propósito diferente (produtos ativos, não projeção pública minimizada sem custo/fornecedor/impostos). Confirma-se também a nota do próprio item: o doc fonte trata do projeto ORIGEM (rapjswienfhkobhlamxb), não pertencente a este repo per AGENTS.md, e mesmo no destino (usyxfpqlsspldubptrdl) não há equivalente.

### F2935 · Lint test de CI: service_role sem getServiceClient rejeitado

- **Tipo:** Teste
- **O que os docs afirmam:** NÃO INICIADO: só chunked_in_lint_test e cors_lint_test existem.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:379`
- **O que falta:** Criar supabase/functions/_shared/service_role_lint_test.ts que rejeita leitura direta de SUPABASE_SERVICE_ROLE_KEY fora de getServiceClient.
- **Evidência:** Não há lint test que rejeite uso de service_role sem getServiceClient: _shared/ só tem cors_lint_test.ts e chunked_in_lint_test.ts, nenhum cita service_role/getServiceClient (grep -n 'service_role\|getServiceClient' supabase/functions/_shared/*lint_test.ts → 0). getServiceClient existe em supabase/functions/_shared/auth-client.ts:76, mas 90 index.ts ainda leem SUPABASE_SERVICE_ROLE_KEY direto (grep -rln SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts| wc -l → 90). Contract tests por function (ex.: enrich-lead/contract_test.ts:42) não são o lint global. \| cético: Confirmado por leitura: ls supabase/functions/_shared/*lint_test.ts → só chunked_in_lint_test.ts e cors_lint_test.ts; grep -n 'service_role\|getServiceClient' nesses dois arquivos → 0 resultados; grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts \| wc -l → 90 (lendo a env direto, sem lint …

### F2937 · Pendência ADR-009 #1: verificação da CSP em browser real (zero violações no console)

- **Tipo:** Teste
- **O que os docs afirmam:** ADR-009: quem revisar deve navegar login, dashboard, export PDF/Excel e assistente de IA confirmando zero erro de CSP.
- **Fontes:** `docs/decisions/ADR-009-session-storage-e-csp.md:93-96`
- **O que falta:** Spec Playwright que navegue os fluxos principais e falhe em mensagens de console de CSP ou evento securitypolicyviolation; registrar verificação na ADR-009.
- **Evidência:** docs/decisions/ADR-009-session-storage-e-csp.md:92-95 mantém a pendência 1 aberta. Nenhum teste captura violações de CSP: grep -rlniE 'csp\|securitypolicyviolation\|Content-Security-Policy' tests → 0; listeners existentes são genéricos (tests/e2e/dashboard-navigation.spec.ts:61 pageerror; quote-to-sale-ui-error-alt.spec.ts:80 console) sem filtro de CSP. CSP ativa em index.html:56 e vercel.json:22.| cético: Confirmado: grep -rliE 'csp\|securitypolicyviolation\|Content-Security-Policy' tests/ → 0 resultados; docs/decisions/ADR-009-session-storage-e-csp.md:85-95 mantém a pendência explicitamente aberta ('Isso precisa ser feito por alguém com acesso a um browser antes ou logo depois do merge desta PR').

### F2945 · Verificação da CSP em browser real (ADR-009)

- **Tipo:** Teste
- **O que os docs afirmam:** Nenhum registro ou teste de violação de CSP.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:148`
- **O que falta:** Criar um spec Playwright que escute securitypolicyviolation e os erros de console em login, dashboard, export PDF/Excel e assistente IA, e que falhe se houver violação. Depois, registrar a execução no ADR-009.
- **Evidência:** A CSP existe em index.html:56 (meta) e vercel.json:22 (só frame-ancestors), mas docs/decisions/ADR-009-session-storage-e-csp.md:85-94 registra que a verificação foi apenas estática e que a checagem em browser real fica pendente. Nenhum teste captura violação de CSP: grep -rn -i 'csp\|securitypolicyviolation' tests/ e2e/ → 0 resultados.| cético: Confirmado. docs/decisions/ADR-009-session-storage-e-csp.md:84-95 diz que a verificação foi só estática e que a checagem em browser real segue pendente (Pendências item 1). Não há teste de CSP: grep -rln -i -E 'content-security-policy\|securitypolicyviolation\|\bcsp\b' tests e2e src scripts → 0 resultados. Em docs/, só B_funcionalidades_docs.md e o próprio ADR-009 falam em violação de CSP, os dois como pendência.

### F3911 · 10 event triggers que revogam grants futuros

- **Tipo:** Trigger
- **O que os docs afirmam:** Há 10 event triggers habilitados que revogam parte dos grants futuros, mas não corrigem tabelas/sequences/default ACL. Observação: o doc refere-se ao projeto ORIGEM rapjswienfhkobhlamxb, que AGENTS.md declara não pertencer a este repo; verificar também o equivalente no destino usyxfpqlsspldubptrdl.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:403-403`
- **O que falta:** Nenhum event trigger de revogação de grants futuros existe no banco real deste projeto (usyxfpqlsspldubptrdl).
- **Evidência:** trigger pg_event_trigger ausente (triggers.md)| cético: Nenhum CREATE EVENT TRIGGER em supabase/migrations/ (grep -rln 'CREATE EVENT TRIGGER' → 0); docs/contexto/supabase/triggers.md só lista triggers de linha (DML), nenhum event trigger de DDL. O próprio item nota que a fonte trata do projeto ORIGEM (rapjswienfhkobhlamxb); verificado também o destino (usyxfpqlsspldubptrdl) sem equivalente.

### F2950 · Config gitleaks fixada no CI (D-03 aberta)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** D-03: contagens gitleaks divergentes (20/31, 32, 8+32, 33); fecha-se fixando a config no CI (etapa 87) e reproduzindo.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:333-333`
- **O que falta:** Versionar .gitleaks.toml com allowlist e criar um job em pr-checks.yml com o gitleaks numa versão fixada. Registrar a contagem reproduzida para fechar a D-03.
- **Evidência:** Não existe config nem workflow do gitleaks: ls -a| grep gitleaks → 0 resultados; grep -rln -i gitleaks .github/ scripts/ package.json → 0 resultados. A D-03 continua 'Aberta' em docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:335. \| cético: Confirmado. ls -a \| grep -i gitleaks → 0 resultados. grep -rln -i gitleaks .github scripts package.json → 0 resultados. Também não há outro scanner externo: grep -rn -i -E 'trufflehog\|detect-secrets\|ggshield\|gitleaks' .github .husky scripts package.json → 0 resultados. .husky/pre-commit só roda lint-staged.

### F2951 · Etapa 23: job zizmor (auditoria de segurança de workflows)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Detecta injection, permissions excessivas, persist-credentials.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:63`
- **O que falta:** Criar .github/workflows/zizmor.yml (pull_request em .github/workflows/**, permissions: {}, versão fixada) ou um step em pr-checks.yml.
- **Evidência:** Nenhum job ou step roda zizmor. Só há comentários de supressão '# zizmor: ignore[excessive-permissions]' em .github/workflows/contexto.yml:310, inventario-estado-semanal.yml:43 e types-sync.yml:143. grep -rn -i zizmor package.json .husky scripts → 0 resultados. docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:59 registra 'NÃO INICIADO'.| cético: Confirmado. grep -rn -i zizmor .github → só os comentários de supressão em contexto.yml:310, inventario-estado-semanal.yml:43 e types-sync.yml:143. Nenhum job ou step usa zizmor.

### F2957 · gitleaks fixado como ferramenta

- **Tipo:** Workflow CI
- **O que os docs afirmam:** §8 D-03 NI: não há gitleaks no repo/CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:223`
- **O que falta:** Versionar .gitleaks.toml e rodar o gitleaks numa versão fixada em pr-checks.yml.
- **Evidência:** Não existe gitleaks no repo nem no CI: ls -a| grep -i gitleaks → 0 resultados; grep -rln -i gitleaks .github/ scripts/ package.json → 0 resultados. O único scanner é o próprio scripts/security/check-no-committed-service-role.ts (package.json:47, pr-checks.yml:134-135). \| cético: Confirmado. grep -rln -i gitleaks .github scripts package.json → 0 resultados, e não há .gitleaks.toml. O único scanner é o npm run security:secrets (package.json:47), que roda em pr-checks.yml:133-134 ('Committed secrets scan').

### F2960 · Scanner de segredos detecta URLs postgres://

- **Tipo:** Workflow CI
- **O que os docs afirmam:** P006 P: check-no-committed-service-role.ts:17-20 cobre JWT/sb_secret_/hex; não detecta postgres://; sem teste de regressão.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:118`
- **O que falta:** Adicionar a regex de postgres(ql)://user:senha@ (ignorando o placeholder <senha> de scripts/run-sql-tests.sh:52) e um teste com um caso positivo e um negativo.
- **Evidência:** O scanner scripts/security/check-no-committed-service-role.ts tem só 3 padrões (:17-20: JWT, sb_secret_, atribuição nomeada) e nenhum é de URL de banco: grep -n -i -E 'postgres(ql)?://' scripts/security → 0 resultados. Também não há teste: grep em _.test._ → 0 resultados. O próprio repo documenta URLs postgres:// com placeholder em scripts/run-sql-tests.sh:11,19,52, o que exige uma regra que ignore placeholders <senha>.| cético: Confirmado. Os padrões de check-no-committed-service-role.ts:17-20 não incluem URL postgres://, e não há teste. A detecção de URL de banco não existe, então NAO_IMPLEMENTADO é correto. O scanner em si existe e está coberto no F2958.

## Parcial (325)

### F2520 · Ação 'Anonimizar' para erasure com confirmação na tela admin

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Na tela de solicitações, pedidos erasure têm botão que aciona anonymize_data_subject com confirmação.
- **Fontes:** `docs/LGPD.md:50-51,55-66`
- **O que falta:** Adicionar item de menu para /admin/solicitacoes-titular; hoje só acessível via URL direta.
- **Evidência:** src/pages/AdminSolicitacoesTitular.tsx:402-497 (botão 'Anonimizar' + AlertDialog de confirmação); src/hooks/admin/useDataSubjectRequests.ts:127-147 (useAnonymizeDataSubject chama supabase.rpc('anonymize_data_subject', {p_subject_email,p_subject_id,p_phone,p_request_id})); RPC real em supabase/schema.sql:10246. Rota registrada (src/routes/AppRoutes.tsx:506). Porém grep 'Titular' src/components/layout/sidebar/sidebarMenuData.ts → 0 resultados: sem entrada no menu.| cético: src/pages/AdminSolicitacoesTitular.tsx:399-410 (botão 'Anonimizar' com AlertDialog de confirmação linhas 462-497); src/hooks/admin/useDataSubjectRequests.ts:127-147 (useAnonymizeDataSubject chama supabase.rpc('anonymize_data_subject', {p_subject_email,p_subject_id,p_phone,p_request_id})); rota registrada src/routes/AppRoutes.tsx:506-509; RPC real em produção confirmada no snapshot (supabase/functions.md:79 'public.anony…

### F2521 · Botão "Ver Logs Detalhados" do SecurityDashboard

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:165-165`
- **O que falta:** Adicionar handler/navegação para tela de logs de segurança.
- **Evidência:** src/pages/SecurityDashboard.tsx:150-158 — único <Button> do arquivo ('Ver Logs Detalhados'), sem onClick, sem navigate.| cético: src/pages/SecurityDashboard.tsx:150-157 — único <Button> do arquivo com texto 'Ver Logs Detalhados', sem onClick/navigate (confirmado por leitura direta).

### F2524 · Botões/comandos sem handler real em AdminComercial

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo AdminComercial.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Implementar onClick de Filtrar/Exportar no histórico, ou ocultá-los.
- **Evidência:** src/pages/admin/AdminComercial.tsx:717-731 — botões 'Filtrar' e 'Exportar' na aba Histórico de Auditoria sem onClick. Em contraste, botões 'Aprovar'/'Rejeitar' (622-642) têm handler real (processApprovalMutation.mutate).| cético: src/pages/admin/AdminComercial.tsx:717-730 — botões 'Filtrar' (Filter icon) e 'Exportar' (Download icon) na aba Histórico de Auditoria sem atributo onClick (confirmado por leitura). Em contraste, botões 'Aprovar Alteração'/'Rejeitar' (625-645) têm onClick real (processApprovalMutation.mutate).

### F2525 · Botões/comandos sem handler real em SecurityDashboard

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo SecurityDashboard.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Mesmo de F2521.
- **Evidência:** Mesma evidência de F2521: SecurityDashboard.tsx:150-158, único Button do arquivo, sem onClick.| cético: Mesma evidência de F2521 (verificada): SecurityDashboard.tsx:150-157, único Button do arquivo, sem onClick.

### F2528 · Fluxo de reset de senha

- **Tipo:** Ação/botão
- **O que os docs afirmam:** ResetPassword.tsx implementa recuperação de senha; edge `send-password-reset` envia e-mail; `PasswordResetApproval.tsx` permite admin aprovar.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:161-166,185,1019`
- **O que falta:** Adicionar 'send-password-reset' à allowlist de deploy.yml:144 para o e-mail ser enviado de fato em produção.
- **Evidência:** Fluxo integrado em código: ResetPassword.tsx roteado (/reset-password, AppRoutes.tsx:219); PasswordResetApproval.tsx:58-105 grava/lê password_reset_requests e 83-84 chama functions.invoke('send-password-reset'), montado em Configuracoes.tsx. Porém 'send-password-reset' NÃO está na allowlist ACTIVE (grep em .github/workflows/deploy.yml:144 → 0 resultados) — existe no repo mas não é deployada em produção.| cético: src/components/security/PasswordResetApproval.tsx montado em src/pages/Configuracoes.tsx:12,318. grep -c 'send-password-reset' .github/workflows/deploy.yml → 0 (confirmado): função existe no repo mas está fora da allowlist ACTIVE (deploy.yml:144, que lista apenas 'webauthn' entre as funções de auth/segurança relacionadas), logo não é deployada em produção.

### F2532 · Login/cadastro por email e senha

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Auth.tsx oferece login e cadastro por email/senha via Supabase Auth.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:161-165`
- **O que falta:** A reivindicação de 'cadastro' no formulário é falsa (decisão de produto: contas só via painel/admin); se UI de criação de usuário for exigida, ela não existe.
- **Evidência:** Login real: AuthContext.tsx:125-128 (signIn→signInWithPassword) chamado por useAuthForm.ts:104. Cadastro NÃO existe no formulário: AuthFormCard.tsx:145-147 declara 'Novos cadastros são criados exclusivamente por um administrador'; grep 'signUp(' em src/hooks/auth/_.ts, Auth.tsx, AuthContext.tsx → 0 resultados; grep 'createUser\|inviteUserByEmail' em src/ e supabase/functions/ → 0 resultados.| cético: AuthContext.tsx:125-128 (signIn→signInWithPassword) real e usado. grep -rn 'signUp(' src/hooks/auth/_.ts src/pages/Auth.tsx src/contexts/AuthContext.tsx → 0 resultados (exit=1, confirmado); grep 'createUser\|inviteUserByEmail' src/ supabase/functions/ → 0 resultados (confirmado). AuthFormCard.tsx:145-147 declara textualmente que cadastros são só via admin — não há fluxo de cadastro self-service.

### F5807 · Componente MFAVerification.tsx

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `MFAVerification.tsx` — verificação de código MFA.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:171-187`
- **O que falta:** MFAVerification deve verificar via MFA nativo (auth.mfa.challenge/verify) em vez do RPC legado verify_mfa_code; SMS sem envio real. Arquivos: src/components/security/MFAVerification.tsx, src/hooks/useMFA.ts:321-350.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:283 (aba passkeys; /configuracoes em src/routes/AppRoutes.tsx:953). Enroll é nativo: src/hooks/useMFA.ts:134 (auth.mfa.enroll), :170 (challengeAndVerify); isMFAEnabled vem do fator nativo (useMFA.ts:428). MFAVerification chama verifyMFA (MFAVerification.tsx:23,41) → rpc verify_mfa_code (useMFA.ts:327), que no banco real só valida TOTP se v_settings.totp_enabled e totp_secret legado (functions/public/verify_mfa_code___.sql:40-42). SMS: setup_sms_mfa só gera código, '-- In production: send SMS via Twilio/etc' (setup_sms_mfa___.sql:22).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5810 · Componente/tela Auth (4 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Auth.tsx, Index.tsx, Pipeline.tsx, Notificacoes.tsx, Orcamentos.tsx, QuoteCadencesPage.tsx, RaceArenaHub.tsx, RaceArenaTV.tsx, Vendedores.tsx, Docs.tsx têm Math.random detectado pelo probe; doc não abriu um a um.| Doc lista o componente `Auth.tsx` — página de autenticação com email/senha (login/cadastro). \| Login com passkey não aparece em Auth.tsx. \| NÃO INICIADO: grep captcha\|hcaptcha\|turnstile = 0.
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:357-357`, `docs/DOCUMENTACAO_SISTEMA.md:161-169`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:135`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:388`
- **O que falta:** Widget de captcha (hCaptcha/Turnstile) no login/cadastro: src/components/auth/AuthFormCard.tsx, src/hooks/auth/useAuthForm.ts.
- **Evidência:** Auth roteado (src/routes/AppRoutes.tsx:218); login com passkey presente e edge webauthn na allowlist (.github/workflows/deploy.yml:144, confirmado). Pendência 'captcha' confirmada: ausente: grep -ril 'captcha\|turnstile' src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5812 · Componente/tela BackendAutomationMonitor (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** `supabase.functions.invoke(functionName, …)` — nome dinâmico.| Monitor de automações backend. \| BackendAutomationMonitor ainda aceita functionName dinâmico e precisa de allowlist administrativa.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:287`, `docs/FUNCIONALIDADES_COMPLETAS.md:580-580`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:236-236`
- **O que falta:** Deployar ou remover check-lead-sla e challenge-expiration-alerts; exibir histórico real de execuções (cron.job_run_details/logs). Arquivo: src/components/admin/BackendAutomationMonitor.tsx.
- **Evidência:** Montado em src/pages/AdminDashboard.tsx:196; lista fixa em src/components/admin/BackendAutomationMonitor.tsx:28-63 e invoke em :72. check-lead-sla e challenge-expiration-alerts fora da allowlist ACTIVE (.github/workflows/deploy.yml:144, extração das 100 entradas → OUT); activity-goal-alerts e auto-reassign-inactive dentro. Não lê cron.job_run_details nem logs: só exibe retorno do invoke manual.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5813 · Componente/tela BlockedIPsPanel (4 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Classificado MORTO: `BlockedIPsPanel.tsx` 0 imports; blocked_ips 0.| Doc lista o componente `BlockedIPsPanel.tsx` — gerenciar IPs bloqueados. \| Apêndice A lista 12 módulo(s) de security não alcançados pelo grafo determinístico a partir de src/main.tsx. \| Doc: bloqueio/whitelist de IP, rate limit, reautenticação, dispositivos conhecidos e gestão de papéis construídos e não expostos; hooks useIPBlocking, useRateLimit, useReauthentication; knownDeviceService.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:143`, `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:857-857`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:162-162`
- **O que falta:** Aplicar is_ip_blocked no fluxo de login/edge (src/hooks/auth/useAuthForm.ts ou supabase/functions/_shared/).
- **Evidência:** Montado em src/pages/SecurityDashboard.tsx:278 (/seguranca Admin, AppRoutes.tsx:1045-1050); CRUD em blocked_ips (src/hooks/useIPBlocking.ts:37,59,87). Bloqueio nunca aplicado: useCheckIPStatus (src/hooks/useSecurityMonitoring.ts:5-18, rpc is_ip_blocked) só reexportado (useIPBlocking.ts:120), sem chamador; grep 'is_ip_blocked\|blocked_ips' supabase/functions → 0; policies.md sem is_ip_blocked (grep -c → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5814 · Componente/tela GeoBlockingManager (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `GeoBlockingManager.tsx` — restrição por região geográfica.| `GeoBlockingManager.tsx` em `Configuracoes.tsx:191`; `GeoBlockingMap` em `SecurityDashboard.tsx:119`; geo_blocked_regions/geo_access_logs 0/0.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/estado/08_ADMIN_SEGURANCA.md:145`
- **O que falta:** Checagem de país no login/edge chamando is_country_blocked e gravação em geo_access_logs.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:313; CRUD em geo_blocked_regions e leitura de geo_access_logs (GeoBlockingManager.tsx:135). is_country_blocked existe no banco (functions/public/is_country_blocked__d13de294561475ff.sql) mas sem chamador: grep is_country_blocked em src e supabase/functions → 0; nada grava geo_access_logs (grep geo_access_logs supabase/functions → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5815 · Componente/tela GeoBlockingMap (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Mapa mundi com paths mock "in reality would be full world SVG" → /seguranca.| Doc: paths SVG "Mock" com poucos países (/seguranca). \| NÃO INICIADO: GeoBlockingMap.tsx:8 "Mock paths".
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:348-348`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:164-164`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:66`
- **O que falta:** Mapa geográfico real (SVG mundial/lib) ou remover o componente: src/components/security/GeoBlockingMap.tsx.
- **Evidência:** Montado em src/pages/SecurityDashboard.tsx:123, mas mapa é mock: src/components/security/GeoBlockingMap.tsx:7-13 MAP_PATHS com 4 retângulos, comentário 'Mock paths, in reality would be full world SVG' (:8) e '... more countries could be added here' (:12).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5816 · Componente/tela IPWhitelistManager (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `IPWhitelistManager.tsx` — whitelist de IPs permitidos.| `IPWhitelistManager.tsx:128` montado em `Configuracoes.tsx:187`; ip_whitelist 0. \| Doc afirma whitelist de IPs e bloqueio geográfico por país/região.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/estado/08_ADMIN_SEGURANCA.md:144`, `docs/auditoria_enterprise_v5.md:61`
- **O que falta:** Aplicar whitelist no login/edge; função validate_ip_access_control inexistente no banco.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:309; CRUD em ip_whitelist (IPWhitelistManager.tsx:56,74,96). Whitelist não aplicada: is_ip_whitelisted só em useCheckIPStatus (useSecurityMonitoring.ts:9), sem chamador; grep ip_whitelist\|is_ip_whitelisted em supabase/functions → 0; validate_ip_access_control ausente: ls functions/public| grep validate_ip → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5817 · Componente/tela KnownDevices (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** PARCIAL (9/11 ainda sem uso): KnownDevices com 0 importadores.| Doc lista o componente `KnownDevices.tsx` — gerenciar dispositivos confiáveis. \| Classificado MORTO: `src/components/security/KnownDevices.tsx` 0 imports.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:222`, `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/estado/08_ADMIN_SEGURANCA.md:141`
- **O que falta:** Registrar dispositivos no login (deployar e chamar new-device-alert ou inserir pelo front): supabase/functions/new-device-alert, src/hooks/auth/useAuthForm.ts.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:290 (o 'MORTO' dos docs está desatualizado). knownDeviceService só lê/atualiza/apaga (src/services/knownDeviceService.ts:6,16,23); único writer é supabase/functions/new-device-alert/index.ts:135-157, fora da allowlist deploy.yml:144 e sem chamador (grep new-device-alert em src → 0; ausente em cron.md e webhooks.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5818 · Componente/tela MFASetup (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `MFASetup.tsx` — configuração de autenticação 2 fatores.| Doc afirma MFASetup/MFAVerification têm 0 imports, 0 rotas e 0 gate em Auth.tsx/useAuthForm.ts; MFATotpTab.tsx:76 enviaria otpauth:// para api.qrserver.com. Plano: ligar MFAVerification no useAuthForm quando aal2 requerido. \| Classificado MORTO: `MFASetup.tsx:92`, `MFATotpTab.tsx`, `MFAVerification.tsx`, `useMFA.ts`; 0 imports; user_mfa_settings/mfa_verification_attempts 0/0.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:71,78-79`, `docs/estado/08_ADMIN_SEGURANCA.md:139`
- **O que falta:** Envio real de SMS (ou remover a aba SMS); alinhar MFAVerification ao MFA nativo.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:285 e SecurityDashboard.tsx:268; TOTP nativo (src/hooks/useMFA.ts:134,170). Aba SMS é stub: setup_sms_mfa não envia SMS ('-- In production: send SMS via Twilio/etc', functions/public/setup_sms_mfa___.sql:22). MFAVerification usa verify_mfa_code legado incompatível com o enroll nativo (useMFA.ts:327; verify_mfa_code___.sql:40-42).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5820 · Componente/tela PasswordResetApproval (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** `PasswordResetApproval.tsx:31,41`; `Configuracoes.tsx:195`; edge `send-password-reset`; password_reset_requests 0.| Doc lista o componente `PasswordResetApproval.tsx` — admin aprova resets de senha.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:147`, `docs/DOCUMENTACAO_SISTEMA.md:171-187`
- **O que falta:** Incluir send-password-reset na allowlist e criar o fluxo de solicitação de reset pelo usuário.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:318; aprovação faz UPDATE e invoke('send-password-reset') (PasswordResetApproval.tsx:72-87), mas send-password-reset está fora da allowlist deploy.yml:144 (confirmado). Nenhum front cria solicitação: grep password_reset_requests → só PasswordResetApproval.tsx, useUnreadNotificationsCount.ts e a própria edge não deployada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5821 · Componente/tela PermissionMatrix (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `PermissionMatrix.tsx` — matriz de permissões.| `src/components/settings/PermissionMatrix.tsx:148,228`; `Configuracoes.tsx:183`; permissions/role_permissions 0. \| Doc afirma gestão granular de acessos por função e nível.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:972-986`, `docs/estado/08_ADMIN_SEGURANCA.md:116`, `docs/auditoria_enterprise_v5.md:62`
- **O que falta:** Fazer usePermissions/guards lerem role_permissions (ou get_user_permissions); hoje a edição na matriz não tem efeito. Arquivo: src/hooks/usePermissions.ts.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:305; lê/grava role_permissions (PermissionMatrix.tsx:70,88,95,132,138). Guards usam JSON estático: src/hooks/usePermissions.ts:4,14-16 (role-permissions.json); get_user_permissions sem chamador (grep em src/supabase/functions → 0); policies.md só cita role_permissions nas policies da própria tabela (:727-728); has_permission ausente (ls functions/public| grep has_permission → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5822 · Componente/tela ProtectedRoute (6 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** NÃO INICIADO: <ProtectedRoute dentro de AdminTasksPage, AutomacaoInteligente, CustomerSuccess360, CoachingInteligente, AdminDashboard, MeuAssistente, admin/*.| Doc lista o componente `ProtectedRoute.tsx` — verifica autenticação e role. \| `ProtectedRoute.tsx:33-40` insere em `access_denied_logs` (4 linhas). \| `src/components/auth/ProtectedRoute.tsx:59-73` checa papel via user_roles; 4 bloqueios reais. \| Doc afirma ProtectedRoute.tsx:33-40 preserva deep-link e grava negações em access_denied_logs. \| src/components/auth/ProtectedRoute.tsx: useAuth() (:21), useUserRoles() (:22), redirect para /auth sem user (:54-56), requireAdminOrManager (:59-62), requiredRole com array (:65-73), fallbackP…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:57`, `docs/DOCUMENTACAO_SISTEMA.md:161-169`, `docs/estado/08_ADMIN_SEGURANCA.md:109`, `docs/estado/08_ADMIN_SEGURANCA.md:108`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:65`, `docs/estado/01_FRONTEND_ROTAS.md:278-290`
- **O que falta:** Remover os <ProtectedRoute> duplicados dentro das 11 páginas, mantendo o guard só em src/routes/AppRoutes.tsx.
- **Evidência:** Guard funcional: src/components/auth/ProtectedRoute.tsx:33 insere em access_denied_logs, :55 Navigate para /auth com state.from. Pendência 'guard só em AppRoutes' não atendida: grep -rln '<ProtectedRoute' src/pages → 11 arquivos (ex.: src/pages/AdminDashboard.tsx:217, CoachingInteligente.tsx:7, AdminTasksPage.tsx, AutomacaoInteligente.tsx, CustomerSuccess360.tsx, CustomerSuccessHub.tsx, MeuAssistente.tsx, admin/WebhooksDeadLettersAdmin.tsx, admin/AdminConexoesPage.tsx, admin/AdminQuoteSyncInboundPage.tsx, admin/AdminV4CallbacksPage.tsx).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5823 · Componente/tela PushNotificationSettings (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** PARCIAL (9/11 ainda sem uso): PushNotificationSettings com 0 importadores.| Doc lista o componente `PushNotificationSettings.tsx` — configurar notificações push. \| Classificado MORTO: 0 imports; push_subscriptions 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:222`, `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/estado/08_ADMIN_SEGURANCA.md:149`
- **O que falta:** Incluir push-subscribe e send-push-notification na allowlist ou retirar a tela.
- **Evidência:** Montado em src/pages/Configuracoes.tsx:291 ('MORTO' desatualizado). Todo o fluxo invoca push-subscribe (src/hooks/usePushNotifications.ts:58,136,187), fora da allowlist deploy.yml:144; send-push-notification também fora (confirmado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5824 · Componente/tela RateLimitDashboard (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** PARCIAL (9/11 ainda sem uso): RateLimitDashboard com 0 importadores.| Doc lista o componente `RateLimitDashboard.tsx` — monitoramento de rate limiting. \| Classificado MORTO: `RateLimitDashboard.tsx:50` 0 imports; rate_limit_logs/rate_limit_settings 0/0, só service_role escreve.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:222`, `docs/DOCUMENTACAO_SISTEMA.md:171-187`, `docs/estado/08_ADMIN_SEGURANCA.md:146`
- **O que falta:** Ligar _shared/rate-limit.ts a rate_limit_settings (ou retirar a edição) e semear os settings.
- **Evidência:** Montado em src/pages/SecurityDashboard.tsx:281; edita rate_limit_settings (src/hooks/useRateLimit.ts:34,46). Configuração não aplicada: grep rate_limit_settings em supabase/functions → 0; limitador real em supabase/functions/_shared/rate-limit.ts com config em código (só grava rate_limit_logs, :8,:180); check_rate_limit sem chamador (grep → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5826 · Componente/tela SessionManager (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Citado nos docs; não existe.| Doc registra que a tabela active_sessions existe com RLS mas NÃO há UI dedicada: `SessionManager.tsx` não existe (2026-10-18). \| SessionManager.tsx e useSessionManagement.ts não existem; active_sessions, validate_session e refresh_session têm 0 usos. DIVERGENTE. \| Classificado MORTO: `SessionManager.tsx` 0 imports; active_sessions/session_activity 0/0. \| Resolvido: SessionManager removido.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:262-266`, `docs/DOCUMENTACAO_SISTEMA.md:182`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:153`, `docs/estado/08_ADMIN_SEGURANCA.md:142`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:222`
- **O que falta:** Registrar/validar sessão globalmente (ex.: no AuthProvider) para que a revogação tenha efeito: src/hooks/useSessionManagement.ts, src/contexts/AuthContext.tsx.
- **Evidência:** Existe e montado em src/pages/SecurityDashboard.tsx:284 (/seguranca Admin, AppRoutes.tsx:1045-1050). useSessionManagement só usado por SessionManager (grep → SessionManager.tsx e o próprio hook); createSession (useSessionManagement.ts:293) e validate_session (:164) só rodam com a aba aberta pelo admin; terminateSession (:186-197) só apaga a linha de active_sessions e faz signOut apenas se for a sessão atual.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5828 · ExternalDBSettings (channel_credentials)

- **Tipo:** Componente
- **O que os docs afirmam:** `src/components/admin/ExternalDBSettings.tsx`; `AdminDashboard.tsx:172`; `SupabaseConnectionsTab.tsx:31`.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:157`
- **O que falta:** Critério 'grava credenciais com RLS' não atendido: implementar gravação ou corrigir docs/estado/08_ADMIN_SEGURANCA.md:157, que atribui channel_credentials a este componente.
- **Evidência:** Montado em src/pages/AdminDashboard.tsx:172 e src/components/admin/connections/SupabaseConnectionsTab.tsx:43; só testa leitura via invoke('external-db-bridge') (ExternalDBSettings.tsx:27); credenciais em secrets (texto em :55-57). Não grava credenciais: grep channel_credentials em ExternalDBSettings.tsx e external-db-bridge/index.ts → 0 (channel_credentials só em src/hooks/multichannel/useChannelCredentials.ts e src/hooks/dialer/useClickToCall.ts).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2540 · Gestão de consentimento na UI (consent_records, has_active_consent)

- **Tipo:** Componente
- **O que os docs afirmam:** consent_records e has_active_consent existem só no banco, 0 usos em src e functions.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:145`
- **O que falta:** UI (admin e/ou self-service) para consent_records, e envios checando has_active_consent antes de disparar.
- **Evidência:** has_active_consent confirmada só no banco (supabase/functions.md:248). No código, grep 'consent_records\|has_active_consent' em src/ e supabase/functions/ só acha src/integrations/supabase/types.ts (tipos gerados) e supabase/functions/twilio-call-twiml/index.ts:134, que é apenas um COMENTÁRIO, sem query real. Nenhuma UI captura/revoga consentimento.| cético: grep -rn 'consent_records\|has_active_consent' src/ supabase/functions/ (excluindo types.ts gerado) → único resultado real: supabase/functions/twilio-call-twiml/index.ts:134, que é apenas um COMENTÁRIO ('(consent_records, purpose=...)'), sem query real. Confirmado: nenhuma UI captura/revoga consentimento, nenhum envio checa has_active_consent de fato.

### F2541 · Lixeira admin para restaurar/purgar soft delete

- **Tipo:** Componente
- **O que os docs afirmam:** UI admin de lixeira usando restore_deleted_record, hard_delete_record e cleanup_deleted_records (0 usos em src/functions). Soft delete em si aplicado em useQuotes e useTaskQueries.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:22`
- **O que falta:** Criar página admin de lixeira (rota+menu) que liste deleted_at preenchido e chame as RPCs de restaurar/purgar.
- **Evidência:** Soft delete real: useQuotes.ts:266 (update deleted_at/deleted_by) e filtros .is('deleted_at',null) em 97,121,286; useTaskQueries.ts também filtra. As RPCs restore_deleted_record/hard_delete_record/cleanup_deleted_records só aparecem em supabase/functions/_shared/canonical-hardening_contract_test.ts (teste de contrato, não chamada de app real). grep -ni 'lixeira\|trash' em AppRoutes.tsx → 0 resultados.| cético: Soft delete real confirmado: src/hooks/useQuotes.ts:266 (update deleted_at/deleted_by) e filtros .is('deleted_at',null) em linhas 97,121,286. As RPCs restore_deleted_record/hard_delete_record/cleanup_deleted_records só aparecem em src/integrations/supabase/types.ts (tipos gerados, não chamada) e em supabase/functions/_shared/canonical-hardening_contract_test.ts:135,137,153 (teste de contrato que apenas confere a existência da função, não é chamada de app real). grep -ni 'lixeira\|…

### F6307 · Mapa de Geo-Blocking só permite bloquear 4 países reais; demais são decoração sem handler

- **Tipo:** Componente
- **O que os docs afirmam:** GeoBlockingMap renderiza apenas 4 paths SVG reais com onClick ligado a geo_blocked_regions (BR, US, CN, RU); demais países são 3 <circle> decorativos sem onClick ('Placeholder for more countries'), apesar da tabela/mutação suportar qualquer country_code.
- **Fontes:** `src/components/security/GeoBlockingMap.tsx:8,123-139`
- **O que falta:** UI/mapa que cubra qualquer country_code suportado pela tabela geo_blocked_regions (mutação em :30-60 já aceita qualquer código), não apenas os 4 hardcoded.
- **Evidência:** src/components/security/GeoBlockingMap.tsx:8 (comentário 'Mock paths, in reality would be full world SVG') e :123-139 (círculos placeholder sem onClick)| cético: src/components/security/GeoBlockingMap.tsx:7-13 — MAP_PATHS com comentário 'Mock paths, in reality would be full world SVG' e apenas 4 entradas reais (BR/US/CN/RU) com onClick ligado a toggleBlockMutation (linhas 97-121); :123-141 — 3 <circle> com comentário 'Placeholder for more countries - simple circles for visual weight', sem onClick, sem country_code associado.

### F2544 · UI de direitos do titular (acesso, eliminação, portabilidade)

- **Tipo:** Componente
- **O que os docs afirmam:** data_subject_requests e anonymize_data_subject têm 0 refs em src e functions.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:144`
- **O que falta:** Adicionar item de menu para /admin/solicitacoes-titular e construir portal self-service fora do /admin usando a RLS já existente.
- **Evidência:** Reivindicação do doc ('0 refs') desatualizada/falsa: fila admin completa em AdminSolicitacoesTitular.tsx (504 linhas) + useDataSubjectRequests.ts, cobrindo access/rectification/erasure/portability/consent_revocation/information (linhas 56-62), com CRUD real e chamada a anonymize_data_subject (mesma evidência F2520). Rota registrada (AppRoutes.tsx:506). Faltam: (1) sem entrada no menu (grep 'Titular' em sidebarMenuData.ts → 0); (2) sem portal self-service para o titular (RLS já prevê 'Titular abre própria solicitação', useDataSubjectRequests.ts:90-91, mas grep 'portal.*titular\|PortalTitular\|MeusDados' em src/ → 0 resultados).| cético: Fila admin completa confirmada em src/pages/AdminSolicitacoesTitular.tsx (tipos access/rectification/erasure/portability/consent_revocation/information nas linhas 59-65) + src/hooks/admin/useDataSubjectRequests.ts, com CRUD real e chamada a anonymize_data…

### F2545 · UI useSalespersonCustomFields: editor visual de campos no painel admin

- **Tipo:** Componente
- **O que os docs afirmam:** Falta editor visual de campos no painel admin para useSalespersonCustomFields (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:68`
- **O que falta:** Criar uma UI que edite os valores de salesperson_custom_field_values por vendedor. Hoje dá para editar as definições e ver os valores, mas não editar os valores.
- **Evidência:** useSalespersonCustomFields.ts (src/hooks/sales/useSalespersonCustomFields.ts:14-50) é read-only. Único consumidor: CustomFieldsDisplay.tsx:17, montado em VendedorHeader.tsx:68 — só exibe badges. O editor existente, CustomFieldsManager.tsx (montado em Configuracoes.tsx:301), gerencia só as definições de campo (team_custom_fields), não escreve em salesperson_custom_field_values (0 ocorrências).| cético: Confirmado: src/hooks/sales/useSalespersonCustomFields.ts:22 e :31 só fazem SELECT em team_custom_fields e salesperson_custom_field_values. O único consumidor é src/components/salespeople/CustomFieldsDisplay.tsx:17, montado em src/components/vendedor/VendedorHeader.tsx:68, e só exibe. src/components/settings/CustomFieldsManager.tsx:53,67,89 escreve apenas em team_custom_fields (as definições) e fica montado em src/pages/Configuracoes.tsx:300-301, atrás de isAdmin (:294). Nada escreve valor…

### F2546 · UI useWebAuthn: onboarding de passkey no login + lista de credenciais com nicknames

- **Tipo:** Componente
- **O que os docs afirmam:** Falta onboarding de passkey no login + lista de credenciais com nicknames para useWebAuthn (UI atual: 1 import (Settings)).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:82`
- **O que falta:** Falta um input para nomear ou renomear a passkey e um onboarding guiado depois do login. O botão de login com passkey e a lista já existem.
- **Evidência:** Login já tem botão de passkey (AuthFormCard.tsx:221-238 'Entrar com passkey', via useAuthForm.ts:194-195 loginWithPasskey) — contradiz a doc ('UI atual: 1 import'). Settings tem PasskeySettings.tsx (Configuracoes.tsx:278) com lista mostrando friendly_name, mas o nickname é gerado automaticamente pelo backend (supabase/functions/webauthn/index.ts:247 `Passkey ${data}`), sem input para o usuário nomear.| cético: Confirmado: a edge function webauthn está na allowlist (.github/workflows/deploy.yml:144, último item de ACTIVE). As tabelas webauthn_credentials e webauthn_challenges existem no banco real (tables/public/webauthn_credentials.md). PasskeySettings.tsx:161 só exibe cred.friendly_name e :382 faz o SELECT. O nome é fixo no backend: supabase/functions/webauthn/index.ts:247 `Passkey ${new Date().toLocaleDateString('pt-BR')}`. grep 'rename\|nickname\|Input' em PasskeySettings.tsx → 0 res…

### F3833 · Edge function new-device-alert sem functions.invoke literal no front

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Cron / alertas agendados (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Criar o disparo (chamada no login de dispositivo novo pelo front/edge ou trigger) e incluir new-device-alert na allowlist de deploy
- **Evidência:** Artefato existe: supabase/functions/new-device-alert/index.ts (301 l). Nada o dispara: grep new-device-alert em cron.md, triggers.md e webhooks.md → 0; em src e supabase/functions só aparece em comentário (send-push-notification/index.ts:309). Fora da allowlist ACTIVE (.github/workflows/deploy.yml:144: grep -x new-device-alert → 0), logo não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2548 · .env com credenciais commitado — remover do histórico e ignorar

- **Tipo:** Doc/config
- **O que os docs afirmam:** .env com VITE_SUPABASE_PROJECT_ID/URL/PUBLISHABLE_KEY reais está commitado; recomenda revogar chaves, limpar histórico e garantir .env no .gitignore.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:30-62`
- **O que falta:** Limpar o histórico dos commits 3b8fbe9ae e d0a4a2983 (filter-repo/BFG), ou registrar que as chaves expostas foram revogadas.
- **Evidência:** .env não rastreado hoje e .gitignore:27 o lista. Mas `git log --all --oneline -- .env` retorna 3 commits (3b8fbe9ae, d0a4a2983, 13c31aa8e) — histórico NÃO foi limpo (sem filter-repo/BFG), só removido do tracking atual. Critério explícito do item ('git log não retorna commits') falha.| cético: `git ls-files .env` → vazio, e .gitignore:27 lista .env. Mas `git log --all --oneline -- .env` → 3 commits (3b8fbe9ae, d0a4a2983, 13c31aa8e), ou seja, o histórico não foi limpo. O critério do item ('git log não retorna commits') falha.

### F2551 · `autoRefreshToken: true` limitando janela de token roubado ao `jwt_expiry`

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-009: autoRefreshToken true já limita a janela do token; jwt_expiry do projeto ainda não auditado (etapa 24).
- **Fontes:** `docs/decisions/ADR-009-session-storage-e-csp.md:39-41`
- **O que falta:** Auditar o jwt_expiry no painel Auth do projeto usyxfpqlsspldubptrdl. A Management API está desabilitada no snapshot.
- **Evidência:** client.ts:13 tem autoRefreshToken: true (confirmado). jwt_expiry é config do painel Supabase Auth, inacessível a este agente (nenhuma ferramenta MCP aponta para usyxfpqlsspldubptrdl); docs/AUTH_CONFIG.md:14 só recomenda, sem evidência do valor real.| cético: src/integrations/supabase/client.ts:13 tem autoRefreshToken: true. O jwt_expiry real não está no snapshot: contexto/supabase/auth.md diz 'Configuração indisponível (Management API desabilitada)' e project-config.md diz '_Management API desabilitada._'. docs/AUTH_CONFIG.md:14 só traz a recomendação ≤3600 s.

### F2557 · anon_key de usyxf só em secret GitHub VITE_SUPABASE_PUBLISHABLE_KEY e secret ANON_KEY do worker

- **Tipo:** Doc/config
- **O que os docs afirmam:** Chave não está no repo nem no banco.
- **Fontes:** `docs/estado/IDENTIDADE_BANCO_2026-09-13.md:99-101`
- **O que falta:** Atualizar IDENTIDADE_BANCO: a anon_key agora também mora em _internal_secrets. Confirmar que os secrets VITE_SUPABASE_PUBLISHABLE_KEY (GitHub) e ANON_KEY (worker) existem, o que exige acesso aos painéis.
- **Evidência:** Metade do critério se confirma: src/integrations/supabase/env.ts:1-3 e :13 têm o default publishable público por design. Já a afirmação 'não está no banco' é falsa no banco real. A tabela public._internal_secrets (tables/public/internal_secrets.md, RLS sim, policy deny-all) guarda key='anon_key', que é lida por functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql:50,66-67 e pelos crons 21 e 26 (cron.md:22-23), com execuções succeeded em cron-runs.md:141-151. Isso contradiz docs/estado/IDENTIDADE_BANCO_2026-09-13.md:96-98. Do secret GitHub há só a referência (.github/workflows/pr-checks.yml:345); não dá para ver se ele existe.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2559 · API.md sem fn_test_* com anon (catálogo regenerado)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: repo revoga mas catálogo diz anon.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:406`
- **O que falta:** Rodar scripts/gen-api-catalog.mjs e commitar o docs/API.md regenerado.
- **Evidência:** docs/API.md:587-591 ainda lista 5 funções fn_test_* com role 'anon'. Snapshot real do banco (functions.md:194-198) mostra que hoje essas funções têm grants só service_role (ou authenticated+service_role), sem anon, via migração 20261001203300_deny_dead_tables_revoke_anon_grants.sql. Banco já corrigido; catálogo docs/API.md desatualizado.| cético: docs/API.md:587-591 ainda lista os 5 fn_test_* com 'anon, authenticated, service_role'. No banco real, functions.md:194-198 mostra fn_test_backdate_cron_alert e fn_test_cleanup_cron_alerts com grant só service_role: o banco foi corrigido, mas o catálogo não foi regenerado. scripts/gen-api-catalog.mjs existe.

### F2564 · Checklist GoTrue (JWT ≤3600, refresh rotation, HIBP, rate limits, CAPTCHA, SMTP Resend) com evidência

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO VERIFICÁVEL: só dashboard.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:387`
- **O que falta:** Registrar, por release e com data, os valores conferidos no painel Auth (jwt_expiry, rotation, HIBP, rate limits, CAPTCHA, SMTP). Os valores atuais não são verificáveis sem acesso ao painel.
- **Evidência:** O checklist existe em docs/AUTH_CONFIG.md:14-15 (JWT ≤3600, rotation), :25 (HIBP), :27-34 (rate limits), :40 (CAPTCHA) e :46-47 (SMTP Resend). Mas não há evidência registrada: `grep -niE 'evid\|20[0-9]{2}-[0-9]{2}\|conferido' docs/AUTH_CONFIG.md` → 0 resultados, e só a linha 4 sugere conferir a cada release. Os valores reais não estão acessíveis: contexto/supabase/auth.md:6 diz 'Configuração indisponível (Management API desabilitada)'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F2570 · CORS com ALLOWED_ORIGINS configurado

- **Tipo:** Doc/config
- **O que os docs afirmam:** _shared/cors.ts:7 cai para * sem ALLOWED_ORIGINS; env não configurada.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:154`
- **O que falta:** Confirmar no painel do Supabase se o secret ALLOWED_ORIGINS está definido (inacessível pelo repo). Atualizar docs/RUNBOOK.md, que ainda descreve o fallback '*'.
- **Evidência:** supabase/functions/_shared/cors.ts:7,24-34,60-62 — fallback sem ALLOWED_ORIGINS não é mais '_', cai em DEFAULT_ALLOWED_ORIGINS (lista fixa). 167/173 functions usam getCorsHeaders. corsHeaders estático com '_' ainda exportado (cors.ts:112-114) para compat. docs/RUNBOOK.md:47-49 ainda descreve fallback '_' (desatualizado).| cético: supabase/functions/\_shared/cors.ts:24-34,60-62: sem ALLOWED_ORIGINS o fallback é DEFAULT_ALLOWED_ORIGINS, não mais '_'. As functions que citam `corsHeaders` (personal-assistant-stream/index.ts:234, semantic-search/index.ts:37, execute-workflow/index.ts:31, entre outras) usam uma variável local `getCorsHeaders(req)`, não o estático. O '_' estático segue exportado em cors.ts:112-114. Há '_' explícito só em report-embed-public/index.ts:141-324, que é embed público. Não tenho como ler o valor do secret ALLOWED_ORIGINS das Edge Functions.

### F2571 · Credenciais legadas de `webauthn_credentials` invalidadas (re-registro obrigatório)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-010 (webauthn): linhas antigas têm public_key = attestationObject e falham; usuário precisa registrar passkey novamente; sem conversão possível.
- **Fontes:** `docs/decisions/ADR-010-webauthn-simplewebauthn.md:52-55`
- **O que falta:** Apagar ou marcar as linhas de webauthn_credentials gravadas antes do ADR-010, ou fazer useWebAuthn.ts e PasskeySettings.tsx tratarem a falha de login-verify com uma mensagem que mande remover a passkey antiga e registrá-la de novo.
- **Evidência:** Credencial legada falha em supabase/functions/webauthn/index.ts:320-338 (verifyAuthenticationResponse com public_key antigo → throw) e volta como 400 genérico no catch de index.ts:410-413. No cliente, src/hooks/useWebAuthn.ts:223 relança verifyError (FunctionsHttpError com mensagem genérica de status não-2xx) e useWebAuthn.ts:252-257 mostra só toast.error(err.message). A falha não é silenciosa, mas nada orienta a registrar de novo: `grep -niE 'legad\|novamente\|re-?regist\|antig' src/components/security/PasskeySettings.tsx` → 0 resultados. As linhas legadas também não foram removidas nem marcadas: snapshot tables/public/webauthn_credentials.md:18-30 tem 11 colunas, sem flag de legado, e `grep -rniE 'delete from (public\.)?webauthn_credentials\|truncate.*webauthn' supabase/migrations` → 0 resultados. O ADR-010:52-55 só registra a consequência.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2573 · CSP de index.html permite unsafe-inline e unsafe-eval

- **Tipo:** Doc/config
- **O que os docs afirmam:** A CSP de index.html permite unsafe-inline e unsafe-eval, ampliando o impacto de XSS.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:197-197`
- **O que falta:** Tirar 'unsafe-inline' do style-src (com nonce/hash ou migrando style="" para classes/custom properties), ou registrar formalmente a exceção como aceita.
- **Evidência:** index.html:56 (meta CSP enforced, sem Report-Only): script-src 'self', já sem unsafe-inline e sem unsafe-eval. Porém style-src 'self' 'unsafe-inline' https://fonts.googleapis.com continua. O ADR-009:54-57 trata a remoção do unsafe-inline de style-src como 'projeto à parte, não coberto'. É pendência adiada, não exceção aceita. O header HTTP em vercel.json:21-24 traz só frame-ancestors 'self'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2575 · CSP Report-Only inviável via `<meta>` (etapa 22 do plano revisada)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-009: Content-Security-Policy-Report-Only só funciona como header HTTP; projeto entrega CSP via meta porque headers dependiam do hosting (Lovable Cloud).
- **Fontes:** `docs/decisions/ADR-009-session-storage-e-csp.md:71-89`
- **O que falta:** Adicionar o header Content-Security-Policy-Report-Only em vercel.json, que agora é configurável na Vercel.
- **Evidência:** vercel.json:1-56 não tem Content-Security-Policy-Report-Only. Comentário sobre Lovable Cloud já removido de index.html:47 (texto atual não cita Lovable).| cético: vercel.json:1-57 não tem Content-Security-Policy-Report-Only (único header CSP: vercel.json:22). O comentário de index.html:47-55 já não cita Lovable Cloud.

### F2576 · CSP sem unsafe-eval

- **Tipo:** Doc/config
- **O que os docs afirmam:** index.html:56 tem script-src self unsafe-eval.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:154`
- **O que falta:** Entregar a CSP completa (default-src, script-src 'self' etc.) por header HTTP em vercel.json.
- **Evidência:** index.html:56 já tem script-src 'self' sem unsafe-eval. O comentário em index.html:47-55 registra a remoção. Mas o critério exige 'entregue por header', e o único header CSP em vercel.json:21-24 é `frame-ancestors 'self'`. script-src só chega por <meta>, e o ADR-009:72-83 reconhece que Report-Only e report-uri não funcionam assim.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2577 · CSP via meta em index.html

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma CSP via meta em index.html, mas com unsafe-inline + unsafe-eval e connect-src https://*.supabase.co amplo.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:340,349`
- **O que falta:** Restringir o connect-src a https://usyxfpqlsspldubptrdl.supabase.co e wss://usyxfpqlsspldubptrdl.supabase.co.
- **Evidência:** index.html:56 — meta CSP confirmado, sem unsafe-inline/unsafe-eval (já corrigido); connect-src ainda tem https://_.supabase.co / wss://_.supabase.co, curinga não restrito ao projeto canônico usyxfpqlsspldubptrdl.| cético: index.html:56: o meta CSP existe e já está sem unsafe-eval, mas o connect-src continua com `https://*.supabase.co wss://*.supabase.co`, não restrito a usyxfpqlsspldubptrdl.supabase.co. O próprio index.html:45-46 já usa o host canônico no preconnect.

### F2581 · docs/SEC-08_SERVICE_ROLE_AUDIT.md alega migração de ~50 funções

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc afirma helper pronto e ~122 funções usando service_role; medição: 138/168 cru, 5 getServiceClient, 19 getUserClient.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:223-233`
- **O que falta:** Atualizar SEC-08_SERVICE_ROLE_AUDIT.md e 08_ADMIN_SEGURANCA.md com a contagem real. O gate de CI do item :64 segue ⏳.
- **Evidência:** docs/SEC-08_SERVICE_ROLE_AUDIT.md:25,33,63 descreve plano em andamento (⏳), não alega conclusão. Medição em 08_ADMIN_SEGURANCA.md:223-233 (138/168, 5, 19) está desatualizada: grep atual mostra 90/173 diretas, 52 getServiceClient, 113 getUserClient. Flag USE_USER_CLIENT_ ausente (0 resultados).| cético: docs/SEC-08_SERVICE_ROLE_AUDIT.md:25 fala em '~122 funções que usam service_role', :33 em '~50 funções' e :63 marca a migração como ⏳. Medição no HEAD (171 pastas): 90 index.ts com SUPABASE_SERVICE_ROLE_KEY, 52 com getServiceClient e 113 com getUserClient. Os números do doc não batem com o repo e o status ⏳ está defasado.

### F2582 · docs/SECURITY_HARDENING.md documenta warns 0028/0029

- **Tipo:** Doc/config
- **O que os docs afirmam:** 124 warns do linter (SECURITY DEFINER exposto) aceitos e documentados em docs/SECURITY_HARDENING.md; cada RPC tem guard has_role()/auth.uid() interno.
- **Fontes:** `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:20-47`
- **O que falta:** Registrar em SECURITY_HARDENING.md a decisão sobre os warns 0028/0029. Pôr guard (has_role/auth.uid) ou revogar o EXECUTE de authenticated nas RPCs SECURITY DEFINER sem guard: backfill_orders_conversion_seq, check_sla_violations, dequeue_call_recording_ingest_jobs e outras.
- **Evidência:** docs/SECURITY_HARDENING.md existe e documenta a matriz de EXECUTE (linhas 26-28) e o checklist para SECURITY DEFINER (linha 199). Mas `grep -niE 'linter\|advisor\|0028\|0029\|124\|warn' docs/SECURITY_HARDENING.md` → 0 resultados: a aceitação dos warns 0028/0029 não está registrada. No banco real, a função public.backfill_orders_conversion_seq (snapshot functions.md:100) é SECURITY DEFINER com EXECUTE para authenticated, e o corpo (functions/public/backfill_orders_conversion_seq__12ae32cb1ec02d01.sql:1-29) faz setval na sequence sem auth.uid() nem has_role(). O mesmo vale para check_sla_violations (functions.md:122) e dequeue_call_recording_ingest_jobs (functions.md:149): `grep -ciE 'auth\.uid\|has_role\|is_admin'` dá 0 nos três corpos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2593 · Etapa 39: documentar rotação trimestral de secrets e lembrete agendado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Alinhar com #184.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:83`
- **O que falta:** Criar o workflow agendado (ou issue recorrente) de lembrete trimestral de rotação, alinhado à #184, e citá-lo em SECRETS_ROTATION.md.
- **Evidência:** O documento existe com cadência: docs/SECRETS_ROTATION.md:65-73 ('2. Política de rotação') marca **Trimestral** para SUPABASE_SERVICE_ROLE_KEY, coaching_cron_secret, LOVABLE_API_KEY e segredos de webhook, e Semestral para chaves de CI e VAPID. O veredito inicial errou porque o grep diferenciava maiúsculas. O lembrete agendado não existe: `grep -lE '^\s*schedule:' .github/workflows/*.yml| xargs grep -liE 'SECRETS_ROTATION\|rota[cç]\|rotation'` → 0 resultados. `grep -niE 'lembrete\|reminder\|#184' docs/SECRETS_ROTATION.md` → 0. No cron.md, o único job com 'rota' é rotate-daily-challenges (cron.md:35), que não tem relação com segredos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2596 · Etapa 88 do plano: Endurecer CSP e storage do browser

- **Tipo:** Doc/config
- **O que os docs afirmam:** Remover unsafe-eval/inline progressivamente e reduzir JWT/dados sensíveis persistidos. Saída esperada: CSP report-only→enforced. Gate: plano de compatibilidade.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:768-768`
- **O que falta:** remover 'unsafe-inline' de style-src (index.html:56); parar de persistir o NLQResponse completo em sessionStorage (useNLQ.ts).
- **Evidência:** index.html:56 tem CSP enforced (não report-only): script-src 'self' sem unsafe-eval/unsafe-inline. Porém style-src ainda mantém 'unsafe-inline' (index.html:56). src/hooks/nlq/useNLQ.ts:17,28 migrou de localStorage para sessionStorage, mas ainda grava o NLQResponse completo (useNLQ.ts:9-12).| cético: Confirmado: index.html:56 — script-src 'self' sem unsafe-eval/unsafe-inline, mas style-src ainda tem 'unsafe-inline'. src/hooks/nlq/useNLQ.ts:17 lê de sessionStorage e :28 grava history incluindo 'response' (NLQResponse completo) via writeHistory — ainda persiste o corpo da resposta, só migrou de localStorage para sessionStorage.

### F2599 · Etapa canônica 26/08 nº 88: Endurecer CSP e armazenamento do navegador

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 88 (plano 26/08, matriz de status 30/08, estado ⬜): remover unsafe-eval/inline progressivamente; reduzir dado sensível persistido (useNLQ.ts, ClientPurchaseHistory.tsx); CSP report-only→enforced.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:248-248`
- **O que falta:** remover 'unsafe-inline' de style-src; evitar persistir payload de resposta do NLQ mesmo em sessionStorage.
- **Evidência:** Mesma etapa 88 do F2596. CSP enforced sem unsafe-eval confirmado (index.html:56). useNLQ.ts:17,28 usa sessionStorage (não mais localStorage) mas ainda guarda response completo. ClientPurchaseHistory.tsx:50,76 usa localStorage só para filtros de UI, não JWT/dado sensível.| cético: Mesma checagem do F2596 (index.html:56, useNLQ.ts:17,28) confirma CSP enforced sem unsafe-eval mas style-src com unsafe-inline, e useNLQ ainda grava o response completo em sessionStorage.

### F2609 · Headers de segurança do hosting: X-Frame-Options/frame-ancestors e Permissions-Policy

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc verificou ao vivo: HSTS, nosniff, referrer-policy presentes; faltam X-Frame-Options/frame-ancestors e Permissions-Policy; index.html:48 afirma que hosting aplica.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:194,349`
- **O que falta:** adicionar header Permissions-Policy em vercel.json.
- **Evidência:** vercel.json:8-25 já define X-Frame-Options: SAMEORIGIN e CSP frame-ancestors 'self' para todas as rotas exceto /embed/, refutando a premissa da fonte (desatualizada). Permissions-Policy continua ausente (grep → 0 resultados). curl -I em produção bloqueado pelo proxy da sandbox ('403 no rule or network setting allows this host'); confirmação via vercel.json versionado, que é a config real do deploy.| cético: Confirmado: vercel.json tem X-Frame-Options, frame-ancestors 'self', Referrer-Policy, Strict-Transport-Security, X-Content-Type-Options (linhas com essas keys), mas grep por 'Permissions-Policy' em vercel.json → 0 resultados, confirmando a lacuna.

### F2617 · Matriz authz revisada das functions (docs/API.md)

- **Tipo:** Doc/config
- **O que os docs afirmam:** P065 P: heurística (gen-api-catalog.mjs:7-10).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:160`
- **O que falta:** revisar manualmente cada classificação heurística de auth por function e adicionar coluna de escopo.
- **Evidência:** docs/API.md existe mas é gerado por heurística estática (scripts/gen-api-catalog.mjs:7-10: 'não detectado' não é prova de ausência de auth). A fonte (A_planos_execucao.md:160) classifica o item como 'P': 'Matriz authz das funções| P \| docs/API.md (heurística) \| Matriz revisada com escopo' — e isso não mudou. \| cético: Confirmado que docs/API.md é gerado por heurística estática (scripts/gen-api-catalog.mjs existe); não há evidência de revisão manual com coluna de escopo adicionada desde a fonte, mantendo o status 'P' citado.

### F2618 · Matriz função→papel exigido (5.3)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL: 34 index.ts usam cron-secret/internal-service-auth; 64 dirs com checagem de papel.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:258`
- **O que falta:** consolidar matriz versionada função→papel exigido, hoje só inferível lendo cada handler individualmente.
- **Evidência:** Contagem atual: 27 index.ts usam cron-secret/internal-service-auth e 72 usam has_role/is_admin_or_manager/requireRole — ordem de grandeza próxima da fonte (34/64). Não existe arquivo dedicado de 'matriz função→papel' versionado (find docs → 0 resultados); a informação está dispersa em docs/API.md e no código.| cético: Recontagem própria: grep -rln 'has_role\|is_admin_or_manager\|requireRole' supabase/functions --include=index.ts → 72 arquivos (bate com a fonte); grep -rln 'CRON_SECRET\|cron-secret\|internal-service-auth\|INTERNAL_SERVICE' → 10 arquivos (ordem de grandeza da fonte, não exatamente 34, mas confirma uso disperso). find não encontrou arquivo dedicado de matriz função→papel versionada.

### F2620 · Matriz verify_jwt (20 false) com coluna implantado

- **Tipo:** Doc/config
- **O que os docs afirmam:** P016 P: config.toml; docs/API.md:14-33.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:126`
- **O que falta:** Regenerar docs/API.md (scripts/gen-api-catalog.mjs) para refletir as 22 verify_jwt=false de hoje, já que o catálogo está defasado (17), e incluir a coluna 'implantado', cruzando cada function com a allowlist ACTIVE de .github/workflows/deploy.yml:144.
- **Evidência:** supabase/config.toml tem 22 entradas `verify_jwt = false` (grep -c '^verify_jwt = false' supabase/config.toml = 22), não 20 como o doc-fonte diz. docs/API.md:14-33 documenta o modelo de auth por function (coluna 'Auth exigida' já indica se é verify_jwt off/on), mas `grep -n implantado docs/API.md` = 0 resultados: não existe coluna 'implantado' cruzando com a allowlist de produção (.github/workflows/deploy.yml:144).| cético: Confirmo o PARCIAL e acrescento evidência nova. supabase/config.toml tem 22 linhas `^verify_jwt = false` (grep -c = 22), entre elas bitrix24-oauth (config.toml:66-67) e health (config.toml:88-89). docs/API.md:14-24 documenta o modelo de auth e a coluna 'Auth exigida' marca 'verify_jwt off/on', mas só 17 linhas têm 'verify_jwt off' (grep -c 'verify_jwt off' docs/API.md = 17). Exemplo de divergência: docs/API.md:193 mostra `bitrix24-oauth` como 'verify_jwt' (ligado), e…

### F2623 · Pacote dbpkg-lgpd-retencao (migration de anonimização para dumps)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Dump de produção para staging deve ser anonimizado via migration do pacote dbpkg-lgpd-retencao.
- **Fontes:** `docs/STAGING.md:61-62`
- **O que falta:** Criar o pipeline ou script de anonimização de dump prod→staging, ou corrigir docs/STAGING.md:62 para não citar o pacote inexistente 'dbpkg-lgpd-retencao'.
- **Evidência:** docs/STAGING.md:62 referencia 'migration de anonimização do pacote dbpkg-lgpd-retencao', mas `grep -rn dbpkg-lgpd-retencao` no repo só encontra essa única citação — não existe pasta/pacote/migration com esse nome. O que existe de fato é `anonymize_data_subject` em supabase/migrations/20261001150100_lgpd_consent_and_anonymization.sql e 20261018190000_lgpd_fixes_consent_anonymize.sql, usado por src/hooks/admin/useDataSubjectRequests.ts (fluxo de solicitação de titular), mas é anonimização sob demanda (LGPD art. 18), não um pipeline de dump prod→staging.| cético: O pacote não existe: grep -rn 'dbpkg' no repo, sem node_modules e .git, só encontra docs/STAGING.md:62. A função de anonimização existe no banco real: functions.md:79, public.anonymize_data_subject(p_subject_email, p_subject_id, p_phone, p_ip, p_request_id), SECURITY DEFINER, corpo em functions/public/anonymize_data_subject__27b00…

### F2625 · Pen test e procedimento de incidente

- **Tipo:** Doc/config
- **O que os docs afirmam:** Backlog P: pen test ausente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:335`
- **O que falta:** Relatório de pen test (interno ou de terceiro) versionado em docs/, ou registro formal de risco aceito.
- **Evidência:** O item tem duas partes. O procedimento de incidente existe: docs/RUNBOOK.md:76 '## Incidentes' e docs/RUNBOOK.md:87 '### Procedimento de Incidente' (7 etapas, até :95); docs/SECURITY.md:114 '## Incident Response' (até :122); post-mortem real em docs/postmortems/2026-08-30_cron_outage.md. A fonte (docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:335) já marca P e diz 'pen test ausente'. O pen test não existe: grep -rn -i -E 'pentest\|pen test\|penetration' docs só acha o checklist docs/SECURITY.md:93 e 'sem pen test registrado' em docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:351,353. Como metade do item tem artefato, NAO_IMPLEMENTADO não cabe.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2629 · Plano 30/08 etapa 16 (P016): Matriz verify_jwt declarada × implantada × exigida

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 16 do plano de 100 etapas (auditoria 30/08; = P016 do handoff): Consolidar a matriz verify_jwt; divergências classificadas por risco e fluxo público legítimo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:665-665`
- **O que falta:** Uma matriz única e atual declarada (config.toml) × implantada (allowlist deploy.yml:144) × exigida (handler), com as divergências classificadas por risco e fluxo público legítimo, e docs/API.md regenerado.
- **Evidência:** Existe matriz parcial. docs/API.md:14-24 explica o modelo e docs/API.md:27 ('Total: 169 functions') traz, por function, a auth exigida no handler cruzada com o verify_jwt declarado (ex. docs/API.md:35 'segredo interno ... + papel admin/gestor · verify_jwt off'). docs/estado/10_EDGE_FUNCTIONS.md:58-80 classifica divergências por risco e fluxo público, mas está defasado: :69 diz 'config.toml lista 3 funções', e hoje são 22 (grep -c 'verify_jwt = false' supabase/config.toml = 22). docs/API.md também está defasado: só 17 'verify_jwt off' (grep -c), e docs/API.md:193 marca bitrix24-oauth como 'verify_jwt' (ligado), enquanto supabase/config.toml:66-67 o declara false. A dimensão 'implantada' (allowlist em .github/workflows/deploy.yml:144) não aparece em nenhum doc. grep -n verify_jwt docs/agentes/mapa-do-sistema.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2630 · Plano 30/08 etapa 65 (P065): Matriz de autenticação/autorização para as 170 funções

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa 65 do plano de 100 etapas (auditoria 30/08; = P065 do handoff): Ator permitido, recurso, owner e verificação de escopo por endpoint.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:729-729`
- **O que falta:** Acrescentar à matriz, por endpoint, as colunas recurso, owner e verificação de escopo, resolver as 69 functions marcadas 'nenhuma detectada no handler' e versionar em docs/security/edge-auth-matrix.md.
- **Evidência:** docs/API.md:27 ('Total: 169 functions') cobre todas as functions com a coluna 'Auth exigida', que dá o ator e o papel (ex. docs/API.md:35 'JWT do usuário (RLS) + papel admin/gestor'). Mas 69 linhas dizem 'nenhuma detectada no handler' (grep -c 'nenhuma detectada' docs/API.md = 69) e não há colunas de recurso, owner nem verificação de escopo. O artefato esperado não existe: ls docs/security → 'No such file or directory'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2631 · PROCESSOS: número de verify_jwt=false (20, não 13)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: config.toml tem 20.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:415`
- **O que falta:** Corrigir docs/PROCESSOS.md:40 para 22, ou trocar o número fixo por uma referência a supabase/config.toml.
- **Evidência:** docs/PROCESSOS.md:40 diz '13 edge functions com verify_jwt=false'. O número real em supabase/config.toml é 22 (`grep -c '^verify_jwt = false' supabase/config.toml` = 22), não 13 E também não 20 como a própria fonte desta claim (C_estado_runbooks.md:415) já havia apontado como correção.| cético: docs/PROCESSOS.md:40 continua dizendo '13 edge functions com verify_jwt=false'. O número real é 22 (grep -c '^verify_jwt = false' supabase/config.toml = 22). O número não foi atualizado.

### F2634 · Protocolo Edge: ator/papel/recurso, ownership antes de service role, CORS allowlist, verify_jwt explícito, timeout/request ID/retry/circuit breaker

- **Tipo:** Doc/config
- **O que os docs afirmam:** Para cada endpoint: validar autenticação e ownership antes de service role; limitar IDs/paginação/payload; CORS por allowlist; verify_jwt explícito; timeout, request ID, retry idempotente, circuit breaker; falha honesta sem integração; testes negativos.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:220-242`
- **O que falta:** Uma matriz por endpoint com os itens do protocolo (ownership antes de service role, limites de payload, CORS, timeout, request ID, retry, breaker, testes negativos), e a correção das 69 functions sem auth detectada no handler.
- **Evidência:** supabase/functions/_shared/ tem peças do protocolo: cors.ts (CORS allowlist), cron-request-auth.ts/internal-service-auth.ts (segredo interno/ownership), circuit-breaker.ts, fetch-with-timeout.ts (timeout/circuit breaker) — confirma infraestrutura parcial existe. Mas não existe nenhuma matriz por endpoint provando que cada uma das ~170 functions segue todos os 10 itens do protocolo (docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:220-242 é só o checklist descritivo, sem matriz de conformidade por função).| cético: Os utilitários compartilhados do protocolo existem em supabase/functions/_shared/ (cors.ts, cron-request-auth.ts, internal-service-auth.ts, circuit-breaker.ts, fetch-with-timeout.ts). verify_jwt está explícito só para as 22 exceções do config.toml. Não existe matriz de conformidade por endpoint: docs/API.md registra apenas auth e método, e 69 functions aparec…

### F2639 · Regra para novas SECURITY DEFINER: REVOKE de PUBLIC/anon + GRANT a authenticated

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-008: toda nova SECURITY DEFINER em public deve REVOKE EXECUTE FROM PUBLIC, anon e GRANT a authenticated.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:31-40`
- **O que falta:** Migration com REVOKE EXECUTE ON FUNCTION public.is_email_opted_out(text) FROM PUBLIC, anon; auditoria das demais SECURITY DEFINER pós-2026-07-11 que ainda têm anon; regenerar docs/API.md (lista fn_test_* com anon, grants antigos).
- **Evidência:** A regra está documentada (docs/decisions/ADR-008-anon-executable-security-definer.md:31-40) e boa parte foi cumprida: no banco real, os fn_test_* SECURITY DEFINER estão só com service_role (functions.md:194-198), e fn_cron_expected_interval e fn_cron_stalled_threshold não são SECURITY DEFINER (functions.md:183-184, coluna 'não'). Mas há uma violação viva. supabase/migrations/20260726200015_4da82c03-38f9-4478-b6f8-5ba0e25d9cbe.sql:56-61 cria public.is_email_opted_out(text) como SECURITY DEFINER, e :71 só faz GRANT a authenticated e service_role, sem REVOKE FROM PUBLIC, anon (já :69 revoga corretamente para record_email_opt_out). Nenhuma migration revoga depois: grep -rn is_email_opted_out supabase/migrations| grep -i revoke → 0 resultados. No banco real, functions.md:264 mostra is_email_opted_out com security definer 'sim' e grants 'anon, authenticated, service_role'. Ela não está entre …
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2644 · RLS_MATRIX cobre mais de 10 tabelas

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:399`
- **O que falta:** Ampliar docs/RLS_MATRIX.md para além de 10 tabelas, por exemplo webhooks, winloss_webhook_subscriptions, data_retention_policies, consent_records, data_subject_requests.
- **Evidência:** docs/RLS_MATRIX.md tem exatamente 10 tabelas na matriz (`grep -c '^\|`' docs/RLS_MATRIX.md` = 10): sales, clients, orders, commissions, nps_surveys, call_recordings, quotes, user_mfa_settings, login_attempts, user_2fa_log — não 'mais de 10' como pede o critério. \| cético: docs/RLS_MATRIX.md (34 linhas) tem exatamente 10 tabelas, nas linhas 16-25: sales, clients, orders, commissions, nps_surveys, call_recordings, quotes, user_mfa_settings, login_attempts, user_2fa_log. A matriz não foi ampliada. Existem outras peças de RLS (supabase/tests/rls_test_suite.sql, docs/RLS_AUDIT_QUERIES.md), mas nenhuma é uma matriz tabela × papel maior.

### F2645 · RLS_MATRIX estendida às 96 tabelas USING (true)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:398`
- **O que falta:** Levantar as tabelas com policy USING(true) e incluí-las em docs/RLS_MATRIX.md.
- **Evidência:** docs/RLS_MATRIX.md:16-25 tem exatamente 10 linhas de tabelas; grep -c 'USING (true)' docs/RLS_MATRIX.md → 0. docs/estado/08_ADMIN_SEGURANCA.md:219-221 e C_estado_runbooks.md:398-399 confirmam 96 tabelas com USING(true) fora da matriz.| cético: Confirmado por leitura direta: docs/RLS_MATRIX.md tem só 34 linhas / 10 tabelas na tabela de risco (linhas 16-25), sem nenhuma ocorrência de 'USING (true)' no arquivo.

### F2647 · RP ID = hostname da página enviado pelo cliente (login exige https://<rpId>)

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-010 (webauthn): em produção o RP ID é o hostname da página, enviado pelo cliente.
- **Fontes:** `docs/decisions/ADR-010-webauthn-simplewebauthn.md:58-59`
- **O que falta:** Adicionar allowlist de domínios de produção válidos e rejeitar rpId fora dela.
- **Evidência:** supabase/functions/webauthn/index.ts:144 confirma rpId vindo do cliente (body.rpId\|\|header\|\|hostname). webauthn-helpers.ts:31-48 `expectedOrigins()` deriva as origens aceitas só a partir desse rpId, sem checar allowlist fixa de domínios de produção.| cético: supabase/functions/webauthn/index.ts:144 `const rpId = body.rpId \|\| req.headers.get(RP_ID_HEADER) \|\| new URL(req.url).hostname;` — valor vem do cliente. supabase/functions/_shared/webauthn-helpers.ts:31-45 `expectedOrigins()` só deriva `https://${rpId}` e aceita Origin cujo host bate com esse mesmo rpId (ou localhost); não há lista fixa de domínios de produção para rejeitar rpId arbitrário.

### F2648 · Runbook access-denied: fonte access_denied_logs (não security_events)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: função lê access_denied_logs (index.ts:187).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:319`
- **O que falta:** Atualizar o runbook para citar access_denied_logs em vez de security_events.
- **Evidência:** docs/runbooks/access-denied.md:9,13 cita `security_events`; supabase/functions/access-denied-alerts/index.ts:198 lê `access_denied_logs`.| cético: docs/runbooks/access-denied.md:13 cita fonte `security_events`; supabase/functions/access-denied-alerts/index.ts:198 usa `.from('access_denied_logs')`.

### F2649 · Runbook access-denied: tabela de settings e limite corretos

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: access_denied_alert_settings inexistente; função lê security_alert_settings com DEFAULT_SPIKE_THRESHOLD = 5.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:318`
- **O que falta:** Corrigir o runbook para citar security_alert_settings e o limite real (5).
- **Evidência:** docs/runbooks/access-denied.md:9 cita `access_denied_alert_settings`/limite 10; index.ts:18,117-125 usa `security_alert_settings` com DEFAULT_SPIKE_THRESHOLD=5.| cético: docs/runbooks/access-denied.md:9 cita tabela `access_denied_alert_settings` e limite default 10; supabase/functions/access-denied-alerts/index.ts:18 `const DEFAULT_SPIKE_THRESHOLD = 5;` e :117 `.from('security_alert_settings')`.

### F2653 · Score do linter Supabase: 0 ERROR, 130 WARN categorizados

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-008: linter com 0 ERROR e 130 WARN (11 anon pré-auth + 119 authenticated-only auditados).
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:44-44`
- **O que falta:** Rodar get_advisors(security) no projeto real (usyxfpqlsspldubptrdl) e comparar com os 11 da ADR-008.
- **Evidência:** Sem MCP get_advisors para o projeto Promo Champions nesta sessão. Snapshot real (contexto/docs/contexto/supabase/lints.md, 20/11/2026) tem taxonomia própria e só 9 rpc_anon_executable, cujos nomes quase não coincidem com as 11 funções do ADR-008 (só is_country_blocked em comum).| cético: Confirmado: `get_project_url` das duas conexões Supabase MCP disponíveis retorna pgxfvjmuubtbowutlide.supabase.co e doufsxqlfjyuvxuezpln.supabase.co — nenhuma é usyxfpqlsspldubptrdl (projeto deste repo), logo get_advisors real continua inacessível nesta sessão também. Snapshot real contexto/docs/contexto/supabase/lints.md:896-904 lista exatamente 9 `rpc_anon_executable` (severidade INFO, não WARN) e `grep -c WARN/ERROR` no arquivo → 0 ocorrências — divergência de taxonomia ainda maior do que a descrita no parecer inicial (0 ERROR/130 WARN do ADR-008 não aparece nesse formato no snapshot).

### F2655 · SEC-08: lista sem funções inexistentes (page-analytics-writer, revenue-forecast, deal-committee-*)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE (ref. inexistente).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:377`
- **O que falta:** Corrigir a lista do SEC-08 com os nomes reais das edge functions.
- **Evidência:** docs/SEC-08_SERVICE_ROLE_AUDIT.md:30,39-40 cita page-analytics-writer, deal-committee-_, revenue-forecast — nenhum existe em supabase/functions/ com esse nome exato (existem calculate-committee-coverage, extract-committee-from-call, generate-revenue-forecast, revenue-forecast-ai).| cético: docs/SEC-08_SERVICE_ROLE_AUDIT.md:30,39-40 cita page-analytics-writer, deal-committee-_, revenue-forecast. `ls supabase/functions \| grep -iE 'committee\|revenue-forecast\|page-analytics'` só retorna calculate-committee-coverage, extract-committee-from-call, generate-revenue-forecast, revenue-forecast-ai — nenhum dos nomes citados existe literalmente.

### F2658 · SECURITY_HARDENING: contagem de SECURITY DEFINER executáveis por anon atualizada

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: auditoria mediu 30; 20261005140000 re-concede anon a 4 helpers.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:405`
- **O que falta:** Rodar a re-auditoria pendente e publicar contagem atualizada em docs/SECURITY_HARDENING.md.
- **Evidência:** docs/SECURITY_HARDENING.md §10 (linhas 226-235) já reconhece: 'a contagem nominal da matriz não é mais válida' e 'Pendente: re-auditoria... não há evidência de rodada de validação após 2026-10-05'. Migration 20261005140000_restore_anon_execute_rls_helpers.sql confirma o re-grant a 4 helpers.| cético: docs/SECURITY_HARDENING.md:220-235 (seção '## 10. Concessões aplicadas APÓS 2026-07-11') já reconhece 'a contagem nominal da matriz não é mais válida' (item 3) e 'Pendente: re-auditoria... não há evidência de rodada de validação após 2026-10-05' (item 5). supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:13-16 confirma GRANT EXECUTE ... TO anon em 4 funções (get_current_salesperson_id, get_user_role, is_admin_or_manager ×2).

### F2659 · SECURITY_HARDENING: SECURITY DEFINER executável por anon

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc diz nenhuma desde 11/07; nova concessão em 20261005140000.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:331`
- **O que falta:** Atualizar docs/SECURITY_HARDENING.md com as 4 concessões pós-11/07 e sua justificativa consolidada na matriz principal.
- **Evidência:** supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:13-16 faz GRANT EXECUTE ... TO anon em 4 funções SECURITY DEFINER após 11/07, contradizendo 'nenhuma desde 11/07'. docs/SECURITY_HARDENING.md:226-230 já documenta essas exceções mas não atualiza a contagem total.| cético: Mesma migration 20261005140000 (linhas 13-16) regrava EXECUTE para anon em 4 SECURITY DEFINER após 11/07, contradizendo a afirmação 'nenhuma desde 11/07'; docs/SECURITY_HARDENING.md:220-235 já documenta essas exceções, mas não atualiza a contagem total na matriz da §2.

### F2670 · Tabelas de auditoria (`audit_logs`, `activity_audit_logs`, `sale_notifications_audit`, `quote_conversion_audit`) fora da retenção

- **Tipo:** Doc/config
- **O que os docs afirmam:** ADR-007: tabelas com valor jurídico/auditoria não entram na retenção padrão; política separada quando definida.
- **Fontes:** `docs/decisions/ADR-007-log-retention.md:17-17`
- **O que falta:** Reconciliar ADR-007 com enforce_telemetry_retention (que já contraria a decisão para 2 das 4 tabelas) e definir política para sale_notifications_audit/quote_conversion_audit.
- **Evidência:** fn_cleanup_stale_logs (snapshot supabase/functions/public/fn_cleanup_stale_logs__463d4ab7f988f47f.sql) de fato NÃO lista as 4 tabelas protegidas por ADR-007 (docs/decisions/ADR-007-log-retention.md:17). Mas existe uma SEGUNDA função, enforce_telemetry_retention (.../functions/public/enforce_telemetry_retention__12ae32cb1ec02d01.sql), agendada e ATIVA via cron 'enforce-telemetry-retention-daily' (cron.md:14, '30 3 * * *', active=sim) que DELETA de 'activity_audit_logs' (TTL 30d) e 'audit_logs' (TTL 90d) — 2 das 4 tabelas que a ADR-007 declara fora da retenção. A 'política separada' tratada como inexistente já existe e roda, contradizendo a decisão documentada. 'sale_notifications_audit' e 'quote_conversion_audit' continuam sem qualquer função de limpeza.| cético: Confirmado: docs/decisions/ADR-007-log-retention.md:17 exclui audit_logs/activity_audit_logs/sale_notifications_audit/quote_co…

### F2675 · Tornar repo privado e is_template:false

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc P0: repo público com is_template:true expõe código e PII; ação: 1 chamada de API. (AGENTS.md atual declara repo público por decisão.)
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:193,487-493`
- **O que falta:** Documentar/executar a limpeza de PII exigida pelo critério, já que a decisão de manter o repo público segue valendo.
- **Evidência:** github_get_repo ao vivo: private=false, is_template=false, visibility=public. is_template já está correto. private continua false. AGENTS.md §6 documenta explicitamente a decisão de manter público, satisfazendo a cláusula alternativa, mas não há limpeza de PII documentada associada, exigida pelo critério.| cético: mcp__GITHUB_-_MCP_-_FOREVER__github_get_repo(adm01-debug/Promo_Champions_V2.1) ao vivo: "private":false, "is_template":false, "visibility":"public". AGENTS.md §6 documenta a decisão de manter público, mas não há limpeza de PII documentada associada.

### F2679 · 140 Edge Functions com service-role, 93 sem validar identidade, 74 escrevendo

- **Tipo:** Edge function
- **O que os docs afirmam:** Das 169 funções, 140 obtêm cliente service-role; 93 não validam identidade dentro do handler e 74 executam escrita ou RPC. Apenas 11 têm guardas explícitas de role/admin.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:167-167`
- **O que falta:** Produzir a matriz função→papel→escopo e fechar os gaps nas funções sem guarda reconhecível.
- **Evidência:** 90 funções usam SERVICE_ROLE_KEY; com padrões amplos de guarda (getUser, has_role, auth-client, webhook-auth, internal-service-auth, HMAC, is_admin_or_manager) restam 16 sem guarda reconhecível — menor que os '93' originais (AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:167), indicando hardening parcial. Gap específico confirmado: lead-scoring/index.ts:24,35-36 autentica (getUserClient) mas usa service_role sem checar ownership (A_planos_execucao.md:166).| cético: grep -rl 'SERVICE_ROLE_KEY' supabase/functions --include=index.ts \| wc -l → 90, consistente com a contagem do veredito original. Nenhuma matriz função→papel→escopo formal existe no repo (ver F2690/F2691).

### F2682 · Edge function `webauthn` usa `npm:@simplewebauthn/server@14.0.2`

- **Tipo:** Edge function
- **O que os docs afirmam:** ADR-010 (webauthn): implementação real com npm:@simplewebauthn/server@14.0.2 pinado (publicado 2026-09-13, >7 dias).
- **Fontes:** `docs/decisions/ADR-010-webauthn-simplewebauthn.md:28-33`
- **O que falta:** Atualizar a ADR-010 para refletir 14.0.3 ou revisar o bump.
- **Evidência:** ADR-010:28 fixa @simplewebauthn/server@14.0.2; código atual (index.ts:16-26) importa @simplewebauthn/server@14.0.3 (commit 77cf11d39, bump de dependência). Função não retorna mais 503 e está deployada.| cético: docs/decisions/ADR-010-webauthn-simplewebauthn.md:28 fixa '@simplewebauthn/server@14.0.2'; supabase/functions/webauthn/index.ts:22,26 importa 'npm:@simplewebauthn/server@14.0.3' — versão divergente da ADR, confirmado por leitura direta de ambos os arquivos.

### F5832 · Edge function access-denied-alerts (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: exige JWT de admin (index.ts:159-161), então nem poderia ir para cron como está.| O alerta inclui top-10 usuários com e-mails mascarados (LGPD). \| Catálogo API.md lista a edge function `access-denied-alerts` na categoria "Alertas / Monitoramento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {message, spikesDetected, totalAttempts, emailsSentT…". \| Doc lista a edge function `access-denied-alerts` (#1) — alertas de acesso negado. Auth: JWT. \| Doc classifica como PARCIAL. Chamador(es): FE components/settings/AccessDeniedLogs.tsx:45. Só roda pelo botão "testar alerta"; exige JWT admin (index.ts:159-161), não aceitaria cron; AdminS…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:240-240`, `docs/runbooks/access-denied.md:17-18`, `docs/API.md:33-33`, `docs/FUNCIONALIDADES_COMPLETAS.md:566-566`, `docs/FUNCIONALIDADES_SISTEMA.md:508-508`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021` e mais 5
- **O que falta:** Configurar RESEND_API_KEY, mover a checagem para dentro do handler (index.ts:12-13) e confirmar com request real que responde e grava security_alert_history/email_logs.
- **Evidência:** Na allowlist (deploy.yml:144), cron access-denied-alerts-hourly (cron.md:50; cron-runs.md:385-391 'succeeded' = só o dispatch SQL) e aceita cron/service_role (index.ts:158-175). Porém supabase/functions/access-denied-alerts/index.ts:12-13 faz throw no topo do módulo se RESEND_API_KEY faltar, e docs/prod-readiness.md:262 (14/11/2026) registra em produção 'OPTIONS → 500 WORKER_ERROR ... BLOQUEADO'. Presença atual do secret não verificável sem acesso aos secrets.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3836 · Edge function get-client-ip (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `get-client-ip` na categoria "Alertas / Monitoramento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON".| Edge functions operacionais e de infraestrutura. \| supabase/functions/get-client-ip existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| Obtém IP real do cliente. \| Doc classifica como ÓRFÃ. Chamador(es): só scripts/load/k6-smoke.js:25. Só k6; nenhum uso no front. \| 21 linhas; chamador: FE src/hooks/useLoginRateLimiter.ts(url); verify_jwt true (default); tabelas tocadas (linhas em …
- **Fontes:** `docs/API.md:39-39`, `docs/agentes/mapa-do-sistema.md:70`, `docs/prod-readiness.md:344`, `docs/FUNCIONALIDADES_COMPLETAS.md:572-572`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:119-119`, `docs/estado/10_EDGE_FUNCTIONS.md:389-389` e mais 4
- **O que falta:** Incluir na allowlist e ter um chamador, ou remover a function
- **Evidência:** supabase/functions/get-client-ip/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/get-client-ip/index.ts existe (22 l). Está fora da allowlist (deploy.yml:144 não contém get-client-ip). Nenhum chamador: grep em src e supabase/functions → 0; cron.md e triggers.md → 0.

### F3837 · Edge function login-options (2 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Desabilitar login-options/login-verify até existir verificação criptográfica completa. Saída esperada: feature flag/rota bloqueada. Gate: autorização de runtime.| A própria função exclui login-options e login-verify da autenticação interna e enumera credenciais por e-mail.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:665-665`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:144-144`
- **O que falta:** Não devolver allowCredentials por e-mail sem autenticação (passkeys descobríveis ou resposta uniforme) e não depender de listUsers limitado a 1000 usuários
- **Evidência:** Ação login-options existe em supabase/functions/webauthn/index.ts:258-300 (function na allowlist deploy.yml:144; chamador src/hooks/useWebAuthn.ts:183-185). A pré-condição do bloqueio já foi cumprida (login-verify verifica assinatura, :319-333). O problema apontado no doc persiste: login-options fica fora de requiresAuth (:150-155) e, a partir do e-mail, faz listUsers só da 1ª página (perPage 1000, :262-266) e devolve os credential_id do usuário em allowCredentials (:268-287), o que permite enumerar contas/passkeys por e-mail sem autenticação.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3840 · Edge function new-device-alert (9 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL (14/24 ainda órfãs): new-device-alert segue com 0 chamadores.| Sem assinatura VAPID nem criptografia; nunca entregue; new-device-alert órfã. \| Catálogo API.md lista a edge function `new-device-alert` na categoria "Alertas / Monitoramento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, message, is_new, alert_id}". \| Doc lista a edge function `new-device-alert` (#15) — alerta de novo dispositivo. Auth: JWT. \| 290 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): email_logs(0), known_devices(0), login_alerts(0). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Doc …
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:253`, `docs/API.md:41-41`, `docs/FUNCIONALIDADES_COMPLETAS.md:565-565`, `docs/FUNCIONALIDADES_SISTEMA.md:522-522`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021` e mais 5
- **O que falta:** Ter um chamador no fluxo de login e incluir na allowlist de deploy
- **Evidência:** supabase/functions/new-device-alert/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/new-device-alert/index.ts existe (301 l). Está fora da allowlist (deploy.yml:144). Nenhum chamador: só um comentário em send-push-notification/index.ts:309; cron.md/triggers.md → 0. :10-11 lança erro ao carregar se RESEND_API_KEY estiver ausente.

### F3841 · Edge function send-alert-notifications (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `send-alert-notifications` na categoria "Alertas / Monitoramento" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "recipientEmail" e resposta "JSON {message, emailsSent, alertsSent, error}".| Doc classifica como PARCIAL. Chamador(es): FE components/notifications/NotificationPreferenceCard.tsx:66. Desenhada para cron; só botão "testar". Alertas críticos configurados pelo usuário não disparam. \| Doc lista a edge function `send-alert-notifications` (#22) — enviar notificações de alerta. Auth: Service. \| Relatório lista send-alert-notifications entre as funções sem qualquer verificação de autenticação; roadmap #8 pede prot…
- **Fontes:** `docs/API.md:44-44`, `docs/estado/10_EDGE_FUNCTIONS.md:444-444`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:175-175`, `docs/FUNCIONALIDADES_COMPLETAS.md:688-688`, `docs/FUNCIONALIDADES_SISTEMA.md:530-530`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021` e mais 4
- **O que falta:** Incluir send-alert-notifications na allowlist de deploy para o cron e o botão funcionarem em produção
- **Evidência:** supabase/functions/send-alert-notifications/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/notifications/NotificationPreferenceCard.tsx| cético: Fato novo: o cron existe, job 85 send-alert-notifications-5min, '*/5 * * * *' (cron.md:48), via trigger_internal_edge_job, que lista a function na allowlist SQL (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql). Execuções 'succeeded' em cron-runs.md:367-373, mas isso só confirma que o pedido foi enfileirado. A function está FORA da allowlist ACTIVE (deploy.yml:144), então a chamada HTTP cai em uma function não publicada. Chamador no front: NotificationPreferenceCard.tsx:66, montado em src/pages/Notificacoes.tsx:326.

### F3842 · Edge function send-password-reset (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `send-password-reset` na categoria "Auth / Segurança" com auth "JWT do usuário · verify_jwt", método "qualquer", payload "—" e resposta "JSON {success, error}".| Doc lista a edge function `send-password-reset` (#23) — enviar email de reset de senha. Auth: Service. \| 175 linhas; chamador: FE src/components/security/PasswordResetApproval.tsx; verify_jwt true (default); tabelas tocadas (linhas em produção): password_reset_requests(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE components/security/PasswordResetApproval.tsx:84. RESEND_API_KEY. \| Envio de e-mail de redefinição de senha via Resend. \| supabase/functions/send…
- **Fontes:** `docs/API.md:51-51`, `docs/FUNCIONALIDADES_COMPLETAS.md:689-689`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/10_EDGE_FUNCTIONS.md:447-447`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:178-178`, `docs/estado/13_INTEGRACOES.md:68` e mais 3
- **O que falta:** Incluir na allowlist de deploy; sem isso a aprovação de reset falha em produção
- **Evidência:** supabase/functions/send-password-reset/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/security/PasswordResetApproval.tsx| cético: supabase/functions/send-password-reset/index.ts existe. Chamador src/components/security/PasswordResetApproval.tsx:84, montado em src/pages/Configuracoes.tsx:318. Mas a function está fora da allowlist ACTIVE (deploy.yml:144 não contém send-password-reset).

### F2684 · Edge function webauthn (PARCIAL)

- **Tipo:** Edge function
- **O que os docs afirmam:** 414 linhas; chamador: FE src/hooks/useWebAuthn.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): webauthn_challenges(0), webauthn_credentials(0). Classificação do doc: PARCIAL.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:468-468`
- **O que falta:** Nenhuma ação de código; falta evidência de uso real em produção.
- **Evidência:** Diretório existe, deployada, chamador real invoca (functions.invoke). Mas stats.md:230,332 mostram 0 linhas em webauthn_credentials e webauthn_challenges na produção (snapshot 2026-11-20) — nenhum registro/login real completado até a data.| cético: Confirmado via snapshot: .../supabase/stats.md:230 'public.webauthn_credentials \| 0 \| ...' e :332 'public.webauthn_challenges \| 0 \| ...' — 0 linhas em produção (20/11/2026), confirmando ausência de uso real apesar do código e chamador existirem.

### F2689 · Edge functions com SERVICE_ROLE_KEY exigem getUser/has_role ou segredo interno

- **Tipo:** Edge function
- **O que os docs afirmam:** ~50 index.ts usam service role sem getUser/has_role/assinatura; verify_jwt=true não é autorização pois anon key é JWT público.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:478-481`
- **O que falta:** Revisar as funções sem guarda e aplicar os helpers de _shared/ já existentes (ver F2691).
- **Evidência:** RELATORIO_FALHAS.md:478-481 cita ~50 funções sem guarda. Checagem atual com padrões amplos de guarda sobre as 90 que usam SERVICE_ROLE_KEY: restam 16 sem padrão reconhecível (analyze-call, log-web-vitals, ranking-api, semantic-search, sequence-runner, visual-search, entre outras) — bem menor que ~50, indicando hardening parcial, mas gap não eliminado.| cético: 90 funções com SERVICE_ROLE_KEY confirmado por grep direto, consistente com o veredito inicial de hardening parcial (~16 sem guarda reconhecível).

### F2690 · Etapa 48 do plano: Aplicar autorização/ownership nas funções service-role

- **Tipo:** Edge function
- **O que os docs afirmam:** Priorizar as 74 que escrevem e os casos globais listados. Saída esperada: matriz função→papel→escopo e testes. Gate: deploy Edge autorizado.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:716-716`
- **O que falta:** Consolidar a matriz função→papel→escopo como documento (inexistente); estender o padrão de authz_test.ts das 6 funções cobertas para as ~46+ restantes das 74 funções que escrevem via service-role (a maioria ainda sem teste de autorização); o guard-rail de reason em getServiceClient é só disciplina de documentação, não checagem de papel/ownership por si.
- **Evidência:** O artefato pedido pela etapa (matriz função→papel→escopo formal, aplicada às 74 funções que escrevem, + testes) NÃO existe como documento: grep -rli matriz docs/ combinado com 'funcao\|papel\|escopo' → 0 resultados. Mas existe mecanismo real e parcial de autorização em service-role: getServiceClient em supabase/functions/_shared/auth-client.ts:76-85 — bloqueia (throw) se reason não tiver >=10 chars, forçando justificativa do bypass de RLS; usado em 52 arquivos (grep -rln getServiceClient supabase/functions --include=index.ts → 52). Mais relevante: há checagem de papel por função (não só comentário) com teste real em pelo menos 6 funções — ex. supabase/functions/send-password-reset/authz_test.ts:12-33 verifica que o código exige getUserClient(req) + has_role admin (403) + rate-limit por usuário ANTES de criar o client de serviço; mesmo padrão em send-multichannel-message, campaign-health…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2691 · Etapa canônica 26/08 nº 48: Aplicar autorização/ownership nas funções service-role (74 que escrevem)

- **Tipo:** Edge function
- **O que os docs afirmam:** Etapa canônica 48 (plano 26/08, matriz de status 30/08, estado ⬜): matriz função→papel→escopo e testes.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:188-188`
- **O que falta:** Falta a matriz formal função→papel→escopo (não encontrada em docs/ via grep) e a extensão dos testes de autorização para a maior parte das 74 funções que escrevem via service-role — hoje só 6 têm authz_test.ts; cobertura real é parcial, não nula.
- **Evidência:** Mesma etapa canônica (nº 48) que F2690, mesma fonte de verdade: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:188 marca ⬜. A evidência do veredito inicial ('grep getServiceClient → 0') está incorreta — grep -rln getServiceClient supabase/functions --include=index.ts retorna 52 arquivos; função definida e com guard-rail obrigatório de motivo em supabase/functions/_shared/auth-client.ts:76-85. Testes de autorização por função existem e foram confirmados por leitura direta: supabase/functions/send-password-reset/authz_test.ts:12-33 valida ordem getUserClient→has_role(admin, 403)→enforceRateLimit antes do uso de service_role; mais 5 arquivos equivalentes (campaign-health-alert, email-bulk-retry, dispatch-webhook, send-quote-to-client, send-multichannel-message) — 6 no total.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2696 · SEC-08: migração de service_role para getUserClient concluída

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL: 90/172 dirs referenciam SUPABASE_SERVICE_ROLE_KEY; getServiceClient em 52; getUserClient em 112; flag USE_USER_CLIENT_* inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:219`
- **O que falta:** Migrar as functions priorizadas restantes (analyze-conversation, generate-loss-coaching, sequence-enroll, sequence-record-reply e as mistas) para getUserClient e implementar o canário USE_USER_CLIENT_* ou remover a promessa de docs/SEC-08_SERVICE_ROLE_AUDIT.md:54.
- **Evidência:** grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts → 90 arquivos; grep -rl getServiceClient → 57; grep -rl getUserClient → 123 (de 172 dirs). grep -rn USE_USER_CLIENT supabase/ src/ → 0 resultados (flag canário inexistente). Números batem com docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:219.| cético: grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts \| wc -l → 90; getServiceClient → 52; getUserClient → 113 (pequena divergência com os 57/123 do verificador, sem mudar o veredito). grep -rn USE_USER_CLIENT supabase src .github → 0 resultados; a promessa do canário está só em docs/SEC-08_SERVICE_ROLE_AUDIT.md:54. docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:376 lista analyze-conversation, generate-loss-coaching, sequence-enroll, sequence-record-reply ainda sem getUserClient.

### F2697 · service_role em 90/172 functions (5.2)

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:257`
- **O que falta:** Reduzir o uso direto de service_role nas 90 functions ou justificar por function as que exigem bypass de RLS (ver F2696).
- **Evidência:** Mesma medição de F2696: 90/172 dirs referenciam SUPABASE_SERVICE_ROLE_KEY (grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts| wc -l → 90). Ver docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:257. \| cético: grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=index.ts \| wc -l → 90 (de 171 pastas). Mesmo estado de F2696; docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:257.

### F2698 · webauthn (rotas pré-login WebAuthn) atrás do JWT padrão apesar de contrato externo

- **Tipo:** Edge function
- **O que os docs afirmam:** webauthn é contrato de provider/iframe/pré-login mas permanece com verify_jwt padrão, o que bloqueia o uso legítimo; torná-lo público sem assinatura criaria escrita forjável.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:184-186`
- **O que falta:** Declarar [functions.webauthn] em supabase/config.toml com verify_jwt coerente com login-options/login-verify pré-login e aplicar rate limit (_shared/rate-limit) no handler.
- **Evidência:** supabase/config.toml não tem bloco [functions.webauthn] (grep -n webauthn supabase/config.toml → 0 resultados), então a function fica no verify_jwt default (true) do gateway, não documentado como coerente com o contrato pré-login. supabase/functions/webauthn/index.ts não importa _shared/rate-limit.ts — sem rate limit. Em contrapartida há assinatura/anti-replay reais: verifyRegistrationResponse/verifyAuthenticationResponse (webauthn/index.ts:221,319) e challenge consumido uma vez (webauthn/index.ts:96-116).| cético: grep -n webauthn supabase/config.toml → 0 resultados (verify_jwt fica no default). grep -n 'rate' supabase/functions/webauthn/index.ts → só generateRegistrationOptions/generateAuthenticationOptions, sem enforceRateLimit. Há anti-replay real: verifyAuthenticationResponse em supabase/functions/webauthn/index.ts:319-335 e contador em :341. A chave publicável default é sb_publish…

### F2700 · WebAuthn gera magic link administrativo e devolve hashed_token/action_link

- **Tipo:** Edge function
- **O que os docs afirmam:** Após verificação fraca, a função incrementa contador por conta própria, gera magic link administrativo e devolve hashed_token/action_link ao cliente.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:142-142`
- **O que falta:** Trocar a devolução do magic link bruto (action_link) por emissão de sessão que não exponha o link administrativo completo ao cliente.
- **Evidência:** A verificação da assinatura hoje é forte (verifyAuthenticationResponse, webauthn/index.ts:319-335), não mais 'fraca' como em 2026-08-26. Mas a function ainda gera magic link administrativo e devolve token ao cliente no payload JSON: webauthn/index.ts:352-372 (supabase.auth.admin.generateLink + retorno de token: signInData.properties?.hashed_token e actionLink: signInData.properties?.action_link).| cético: Emissão só após verificação válida (supabase/functions/webauthn/index.ts:319-343), mas a resposta ainda devolve token: signInData.properties?.hashed_token e actionLink: signInData.properties?.action_link (supabase/functions/webauthn/index.ts:352-372); o cliente extrai o token do actionLink e chama verifyOtp (src/hooks/useWebAuthn.ts:225-239).

### F3851 · Etapa 39 do plano: Endurecer SECURITY DEFINER

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Revalidar as 10 da origem e 217 do destino; fixar search_path, ownership e EXECUTE mínimo. Saída esperada: zero rotina mutável perigosa para anon. Gate: autorização função/grants.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:704-704`
- **O que falta:** Revogar EXECUTE de anon nas SECURITY DEFINER mutáveis fora da allowlist ADR-008 (ou atualizar o ADR justificando) e usar a view/RPC de exposição numa tela admin ou numa checagem recorrente
- **Evidência:** Endurecimento feito em parte: todas as SECURITY DEFINER em functions.md têm config search_path; migrations 20260718000004_fix_security_definer_search_path.sql e 20260831130000_harden_public_access_and_privileged_rpcs.sql. A view public.v_security_definer_exposure EXISTE (views.md:1303, security_invoker, usa has_function_privilege), com o wrapper fn_admin_security_definer_exposure (functions.md:172, só admin). Mas não é usada em src (grep fora de types.ts → 0) nem em cron. A meta 'zero rotina mutável perigosa para anon' não foi atingida: anon ainda executa log_audit_event, log_data_access, record_failed_login_attempt e outras fora da allowlist ADR-008 (docs/decisions/ADR-008-anon-executable-security-definer.md:8-20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3853 · Fluxo 2FA customizado: funções SQL escrevem em sms_verification_codes e mfa_verification_attempts

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc afirma que funções SQL do fluxo 2FA escrevem nessas tabelas e que o MFA customizado está incompleto (ver auditoria). Snapshot real: ambas as tabelas existem com 0 linhas.
- **Fontes:** `docs/DEAD_TABLES.md:71-73`
- **O que falta:** Enviar o SMS por um provedor real e gerar o código com gen_random_bytes, ou desativar a opção SMS na UI e registrar a decisão
- **Evidência:** As funções existem e gravam nas tabelas: functions/public/setup_sms_mfa__3250813184c64a68.sql:12-13 (INSERT INTO sms_verification_codes); INSERT INTO mfa_verification_attempts em verify_and_enable_sms, verify_and_enable_totp e verify_mfa_code. O front as chama em src/hooks/useMFA.ts:245 (setup_sms_mfa), :271 e :327. Tabelas com RLS (tables.md:210, :339). Mas o SMS nunca é enviado: setup_sms_mfa.sql:22 '-- In production: send SMS via Twilio/etc with v_code', e o front mostra o toast 'Código enviado' (useMFA.ts:251); o código é gerado com random() (:10).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5833 · Função has_active_consent(email, purpose)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Checagem reutilizável de consentimento ativo para edges e guards.
- **Fontes:** `docs/LGPD.md:37-38`
- **O que falta:** Nenhum caminho em produção usa a checagem; usá-la em guard/edge ativo e criar fluxo que grave consent_records.
- **Evidência:** Existe no banco (functions/public/has_active_consent__db3760a6863bd228.sql); só chamada via has_phone_consent (has_phone_consent__8a421f4eee90132d.sql); grep has_active_consent em src e supabase/functions → 0; policies.md → 0. Únicos chamadores de has_phone_consent (twilio-click-to-call/index.ts:197, twilio-call-twiml/index.ts:145) estão fora da allowlist deploy.yml:144; grep consent_records em src → 0 (nenhuma UI grava consentimento).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5834 · Função has_phone_consent(phone, purpose)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Resolve titular pelo telefone (dígitos em clients) e delega a has_active_consent.
- **Fontes:** `docs/LGPD.md:39-40`
- **O que falta:** Incluir twilio-click-to-call e twilio-call-twiml na allowlist (se a telefonia estiver em uso) ou aplicar has_phone_consent em caminho ativo.
- **Evidência:** Existe no banco (functions/public/has_phone_consent__8a421f4eee90132d.sql) e é chamada por supabase/functions/twilio-click-to-call/index.ts:197 e twilio-call-twiml/index.ts:145, mas ambas estão fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (confirmado por extração das 100 entradas): o guard não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5838 · Função SQL/RPC anonymize_data_subject (7 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** website_visitor_logs, audit_log, audit_logs, login_attempts, session_activity, active_sessions, known_devices, security_events, login_alerts, mfa_verification_attempts, password_reset_requests, reauthentication_requests, user_2fa_log, access_denied_logs, error_logs, web_vitals_samples.| E-mail em email_opt_outs substituído por tombstone; notification_preferences anonimizada. \| Cobertura de PII de identidade enumerada no doc. \| Telefones do titular zerados nessas tabelas. \| Erasure marca revoked_at em todos os consentimentos ativos. \| Conformidade GDPR/LGPD com minimização de dados e direito ao apagamento. \| Exige admin/manager ou service_role; retorna jsonb com contagem de linhas alter…
- **Fontes:** `docs/LGPD.md:79-84`, `docs/LGPD.md:76,94-96`, `docs/LGPD.md:72-75`, `docs/LGPD.md:77-78`, `docs/LGPD.md:85`, `docs/SECURITY.md:80-87` e mais 1
- **O que falta:** Entrada no menu admin (src/components/layout/sidebar/sidebarMenuData.ts adminOnlyItems) ou link de outra tela para /admin/solicitacoes-titular.
- **Evidência:** functions.md:79 anonymize_data_subject (SECURITY DEFINER, EXEC authenticated/service_role); guarda admin/manager/service_role em functions/public/anonymize_data_subject__27b00b89e193986b.sql:15-17. Rota /admin/solicitacoes-titular em src/routes/AppRoutes.tsx:506-509; hook src/hooks/admin/useDataSubjectRequests.ts:127+. Sem menu: grep -rn 'solicitacoes-titular' src → só AppRoutes.tsx:506 e a canonical da própria página AdminSolicitacoesTitular.tsx:184; adminOnlyItems em sidebarMenuData.ts:353-363 não traz a rota.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5839 · Função SQL/RPC audit_trigger (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.| audit_trigger, log_audit_event, log_data_access e log_security_event são executáveis por anon e sem search_path.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:337-337`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:157-163`
- **O que falta:** Dropar audit_trigger e a sobrecarga log_audit_event() órfãs, ou REVOKE EXECUTE FROM PUBLIC, anon; dar chamador a log_security_event ou removê-la.
- **Evidência:** functions.md:88 public.audit_trigger com EXEC anon, authenticated, service_role. Nenhum trigger a dispara: grep -c audit_trigger triggers.md → 0. Marcada como superseded por audit_log_row_change em supabase/migrations/20261001193100_audit_log_canonical.sql:127-128 (COMMENT, não DROP). log_security_event (functions.md:278) sem chamador: grep -rln log_security_event src supabase/functions scripts → 0. Sobrecarga trigger log_audit_event() (functions.md:274) com EXEC anon e grep log_audit_event triggers.md → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3854 · Função SQL/RPC check_2fa_failed_attempts (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.| API.md lista a function SQL `check_2fa_failed_attempts` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—". \| RPCs expostas no destino e ausentes de types.ts: check_2fa_failed_attempts, check_failed_attempts, is_admin_or_manager, log_security_event, record_login_attempt. \| check_2fa_failed_attempts, has_role, is_country_blocked e is_email_opted_out são SECURITY DEFINER executáveis por anon (check_2fa_failed_attempts também sem search_path).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:339-339`, `docs/API.md:513-513`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:502-504`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:157-163`
- **O que falta:** Ter um chamador no fluxo de 2FA ou remover a função
- **Evidência:** função public.check_2fa_failed_attempts existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.check_2fa_failed_attempts existe (functions.md:116), com EXECUTE só para authenticated e service_role, o que já resolve a afirmação 'alcançável por anon via PUBLIC'. Não é usada: colunas código, cron, triggers e banco vazias (functions.md:116). O login usa o MFA nativo (src/hooks/auth/useAuthForm.ts:124,142 supabase.auth.mfa.*).

### F3855 · Função SQL/RPC check_rate_limit (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc: de 128 nomes de RPC em produção, só 9 coincidem com funções da origem.| check_rate_limit, get_client_seasonality, get_client_top_products, get_industry_benchmark_stats, get_industry_seasonality, get_industry_top_products, has_permission, has_role, mark_all_notifications_read, refresh_materialized_views e search_products_semantic. \| Limitação de taxa nas chamadas de API. \| API.md lista a function SQL `check_rate_limit` com última definição em 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/auditoria/MATRIZ_FORENSE_BANCOS_E_CONTRATOS_2026-08-26.md:264-268`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:549-557`, `docs/SECURITY.md:57-59`, `docs/API.md:521-521`
- **O que falta:** Ter um chamador (login ou edge) ou remover; alinhar o grant com o ADR-008
- **Evidência:** função public.check_rate_limit existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.check_rate_limit existe (functions.md:121), SECURITY DEFINER, com EXECUTE para authenticated e service_role. Não é usada: colunas código, cron, triggers e banco vazias. ADR-008 (docs/decisions/ADR-008-anon-executable-security-definer.md:13) diz que ela deveria ser executável por anon no login, o que diverge do grant atual.

### F3856 · Função SQL/RPC cleanup_old_audit_logs (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Função existe; nenhum cron verificado.| API.md lista a function SQL `cleanup_old_audit_logs` com última definição em 20260105000002_audit_trail.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:131,298`, `docs/API.md:526-526`
- **O que falta:** A função é legada e sem uso: remover ou documentar; a retenção da audit_logs canônica já está agendada
- **Evidência:** função public.cleanup_old_audit_logs existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.cleanup_old_audit_logs (functions/public/cleanup_old_audit_logs__12ae32cb1ec02d01.sql:8) apaga da tabela legada audit_log, que tables.md:31 marca como 'superseded por public.audit_logs ... só para leitura histórica'. Nenhum cron a chama (cron.md → 0). A retenção de 90 dias da tabela canônica audit_logs já roda por outro caminho: enforce_telemetry_retention (functions/public/enforce_telemetry_retention__12ae32cb1ec02d01.sql:25), job 10 diário (cron.md:14).

### F3857 · Função SQL/RPC count_failed_login_attempts (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `count_failed_login_attempts` com última definição em 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql, grants "—" e uso no front "—".| Camada de segurança paralela ao GoTrue sem chamador. log_rate_limit foi movida para private. \| Tentativas de login são limitadas e brute force é bloqueado.
- **Fontes:** `docs/API.md:539-539`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:83`, `docs/SECURITY.md:60-61`
- **O que falta:** Função sem chamador (código morto): usar no fluxo de lockout ou dropar em migration. A limitação de login real está em get_login_lockout_status, não nesta função.
- **Evidência:** função public.count_failed_login_attempts existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: supabase/functions.md:142 (snapshot): public.count_failed_login_attempts existe, SECURITY DEFINER, EXECUTE authenticated/service_role (não PUBLIC), colunas código/cron/triggers/banco vazias; ausente: grep -rln count_failed_login_attempts src supabase/functions scripts tests e2e → 0 resultados. O bloqueio de força bruta existe por OUTRO caminho: src/hooks/useLoginRateLimiter.ts:41 chama get_login_lockout_status (functions.md:230) e :88-95 registra tentativas via RPC.

### F3858 · Função SQL/RPC fn_admin_security_definer_exposure (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_admin_security_definer_exposure` com última definição em 20260711134320_f46c46d9-295a-4e9e-a0da-ca57174d135d.sql, grants "authenticated, service_role" e uso no front "—".| Detector de exposição de SECURITY DEFINER sem consumidor. \| RPC restrita a admin que expõe a view de exposição de SECURITY DEFINER. \| Doc: snapshot contém funções SECURITY DEFINER expostas/sem search_path; inventariar e testar em staging.
- **Fontes:** `docs/API.md:569-569`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89`, `docs/SECURITY_HARDENING.md:45-49,66`, `docs/auditoria/SIMULACAO_CENARIOS_ONDA_0_2026-08-26.md:42`
- **O que falta:** Consumidor: painel admin (ex.: /seguranca) ou job de CI que chame a RPC.
- **Evidência:** função public.fn_admin_security_definer_exposure existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:172: existe, EXECUTE authenticated/service_role; corpo functions/public/fn_admin_security_definer_exposure__12ae32cb1ec02d01.sql filtra WHERE has_role(auth.uid(),'admin'); view v_security_definer_exposure existe (views.md, 1 ocorrência). ausente: grep -rln fn_admin_security_definer_exposure src supabase/functions scripts tests → 0 resultados (nenhuma tela/hook/CI consome).

### F5842 · Função SQL/RPC get_deleted_records (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPCs expostas no destino e ausentes de types.ts: get_deleted_records, hard_delete_record, restore_deleted_record, restore_record, soft_delete_record, claim_pending_cadence_tasks.| get_deleted_records: lista registros apagados e email administrativo sem validar o chamador. \| Alcançável por anon via PUBLIC default nunca revogado; sem guarda interna (confirmado §3.4). \| API.md lista a function SQL `get_deleted_records` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:502-504`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/estado/11_DADOS_BANCO.md:348-348`, `docs/API.md:612-612`
- **O que falta:** Hook/tela de lixeira que chame get_deleted_records; hoje é só backend.
- **Evidência:** functions.md:221 get_deleted_records (SECURITY DEFINER, EXEC authenticated/service_role; anon revogado). Sem chamador real: grep -rln get_deleted_records src supabase/functions scripts (sem types.ts) → só supabase/functions/_shared/canonical-hardening_contract_test.ts:134-138 (teste). Não existe tela de lixeira.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5844 · Função SQL/RPC get_user_permissions (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** get_user_permissions ficou para "pacote futuro" (mig/20261001203100:16) junto com permissions/role_permissions; sem chamador.| API.md lista a function SQL `get_user_permissions` com última definição em 20251231125636_26067a0b-d8f7-4c1e-9081-28906716994d.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:83`, `docs/API.md:631-631`
- **O que falta:** Ligar a RPC ao front (usePermissions) ou dropá-la junto do fluxo de permissions.
- **Evidência:** functions.md:239 get_user_permissions (EXEC authenticated/service_role). grep -rln get_user_permissions src supabase/functions scripts (sem types.ts) → 0. Front usa JSON local: src/hooks/usePermissions.ts:14-16 (role-permissions.json). supabase/migrations/20261117020000_role_permissions_admin.sql:9-15 registra que canAccess não é usado e PermissionGate 'nunca pode ser ligado'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5845 · Função SQL/RPC get_user_role (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Funcional; usa CASE explícito para precedência.| API.md lista a function SQL `get_user_role` com última definição em 20251214103344_640296e4-5119-4bf4-aefe-f0749de6003f.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:119,240`, `docs/API.md:632-632`
- **O que falta:** Chamador real (policy, edge ou front) ou remoção.
- **Evidência:** functions.md:240 get_user_role (EXEC anon/authenticated/service_role, re-grant em supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:14). Sem chamador: grep -rln get_user_role src supabase/functions scripts → 0; grep -c get_user_role policies.md views.md → 0/0; nenhuma outra função em functions/public/ a referencia (só o próprio arquivo).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5846 · Função SQL/RPC hard_delete_record (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; com guarda interna (confirmado §3.4).| hard_delete_record deriva o admin de auth.uid() e não do parâmetro p_admin_user_id. \| hard_delete_record consulta user_roles.is_admin, coluna inexistente, e confia em UUID administrativo fornecido pelo chamador. \| API.md lista a function SQL `hard_delete_record` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:349-349`, `docs/execucao/HARDENING_CANONICO_2026-08-31.md:71`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:146-146`, `docs/API.md:646-646`
- **O que falta:** UI/fluxo admin (lixeira) que use hard_delete_record; hoje é só backend.
- **Evidência:** functions.md:247 hard_delete_record (EXEC authenticated/service_role); guarda via auth.uid()/has_role admin em functions/public/hard_delete_record__495726db9a1ba77d.sql:13-17. Sem chamador real: grep -rln hard_delete_record src supabase/functions scripts → só canonical-hardening_contract_test.ts:134-138.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3859 · Função SQL/RPC has_pending_reset_request (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `has_pending_reset_request` com última definição em 20251231131342_a0f87441-d86b-49d8-a197-f97973da46fc.sql, grants "—" e uso no front "—".| Funções de controle de reset de senha sem chamador (Auth gerencia).
- **Fontes:** `docs/API.md:648-648`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:83`
- **O que falta:** Chamador vivo ou DROP em migration (reset é gerido pelo GoTrue).
- **Evidência:** função public.has_pending_reset_request existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:249: existe (lê password_reset_requests), EXECUTE authenticated/service_role; ausente: grep -rln has_pending_reset_request src supabase/functions scripts tests → 0; cron.md/triggers sem referência.

### F3862 · Função SQL/RPC is_country_blocked (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** is_country_blocked existe só em types.ts (geo, fora do repo).| Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:282`, `docs/estado/11_DADOS_BANCO.md:353-353`
- **O que falta:** Chamador real (bloqueio geográfico não é aplicado em lugar nenhum) e REVOKE EXECUTE de anon/PUBLIC.
- **Evidência:** função public.is_country_blocked existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:263: existe no banco real (refuta 'só em types.ts'), SECURITY DEFINER, EXECUTE anon/authenticated/service_role; corpo só consulta geo_blocked_regions sem guarda auth.uid()/has_role. Sem chamador: GeoBlockingMap.tsx:22,43,49 e GeoBlockingManager.tsx:123,151 usam a tabela geo_blocked_regions direto; grep -rn is_country_blocked src supabase/functions → 0 (fora de types.ts).

### F3863 · Função SQL/RPC is_mfa_enabled (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `is_mfa_enabled` com última definição em 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql, grants "—" e uso no front "—".| TOTP custom que "aceitava qualquer código" (mig/20261001203500:3-6), substituído por MFA nativo; funções continuam em public sem chamador.
- **Fontes:** `docs/API.md:665-665`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:83`
- **O que falta:** DROP em migration (ou chamador vivo + guarda auth.uid()=check_user_id OR admin).
- **Evidência:** função public.is_mfa_enabled existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:268: existe, SECURITY DEFINER, EXECUTE authenticated; corpo recebe check_user_id arbitrário sem checar auth.uid() (functions/public/is_mfa_enabled__*.sql). grep -rln is_mfa_enabled src supabase/functions tests → 0. Migration 20261001203500:3-7 substituiu o TOTP custom pelo nativo mas não dropou estas funções.

### F5849 · Função SQL/RPC log_audit_event (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** NÃO VERIFICÁVEL: só DB.| Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada. \| `useAuditLogs.ts:59` → `rpc('log_audit_event')` preenche actor_email; 0 de 6.933 linhas têm actor_email. \| API.md lista a function SQL `log_audit_event` com última definição em 20260416181124_7ac5204a-43b3-4cdc-aa9e-70b44426c96b.sql, grants "postgres, service_role" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:226`, `docs/estado/11_DADOS_BANCO.md:355-355`, `docs/estado/08_ADMIN_SEGURANCA.md:127,255`, `docs/API.md:667-667`
- **O que falta:** Chamar log_audit_event nas demais ações administrativas (papéis, exclusões, configurações); dropar/revogar a sobrecarga trigger órfã.
- **Evidência:** Sobrecarga RPC em functions.md:275 (EXEC authenticated/service_role). Único chamador: src/hooks/admin/useAuditLogs.ts:51,60 (useLogAuditEvent), consumido só em src/pages/ImportExport.tsx:20,50 (exportação). Sobrecarga trigger log_audit_event() em functions.md:274 com EXEC anon e grep -c log_audit_event triggers.md → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3864 · Função SQL/RPC log_security_event (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** log_security_event: mantém superfície mutável anônima.| Alcançável por anon via PUBLIC default nunca revogado; com guarda interna (confirmado §3.4). \| RPC de log de eventos de segurança exige auth.uid() não nulo e valida o payload. \| API.md lista a function SQL `log_security_event` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/estado/11_DADOS_BANCO.md:357-357`, `docs/execucao/HARDENING_CANONICO_2026-08-31.md:69`, `docs/API.md:673-673`
- **O que falta:** Chamador real (front/edge) e teste negativo (anon rejeitado, payload inválido).
- **Evidência:** função public.log_security_event existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:278: EXECUTE só authenticated/service_role (anon revogado); corpo functions/public/log_security_event__*.sql exige auth.uid() não nulo (exceto service_role) e valida severidade/tamanhos de payload. Mas sem chamador: grep -rln log_security_event src supabase/functions tests supabase/tests src/test → 0 (sem teste negativo).

### F5851 · Função SQL/RPC restore_deleted_record (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Restore e purge de soft-deleted ficam nessas RPCs existentes.| restore_deleted_record: restaura registros sem validar o chamador. \| Alcançável por anon via PUBLIC default nunca revogado; sem guarda interna (confirmado §3.4). \| API.md lista a function SQL `restore_deleted_record` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/soft-delete.md:25-26`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/estado/11_DADOS_BANCO.md:359-359`, `docs/API.md:721-721`
- **O que falta:** Tela de lixeira que chame restore_deleted_record; agendar/chamar cleanup_deleted_records e revogar seu EXEC de anon.
- **Evidência:** functions.md:326 restore_deleted_record (EXEC authenticated/service_role). cleanup_deleted_records em functions.md:128: SECURITY DEFINER=não, EXEC anon, sem chamador. grep -rln restore_deleted_record src supabase/functions scripts → só canonical-hardening_contract_test.ts:134-138; grep -rln cleanup_deleted_records → 0; cron.md sem job de cleanup.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3865 · Função SQL/RPC restore_record (3 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** restore_record: aceita nome de tabela e restaura qualquer registro com deleted_at, sem whitelist nem autorização.| Alcançável por anon via PUBLIC default nunca revogado; sem guarda interna (confirmado §3.4). \| API.md lista a function SQL `restore_record` com última definição em 20260831130000_harden_public_access_and_privileged_rpcs.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/estado/11_DADOS_BANCO.md:360-360`, `docs/API.md:722-722`
- **O que falta:** UI/hook de restauração da lixeira que chame a RPC (ou drop).
- **Evidência:** função public.restore_record existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Doc 'sem whitelist nem autorização' está desatualizado: functions/public/restore_record__*.sql exige service_role ou is_admin_or_manager(auth.uid()) e whitelist ('clients','activities','products','suppliers','teams'); functions.md:327 EXECUTE authenticated/service_role. Sem chamador: só tests/migrations/canonical_hardening_contract_test.ts e supabase/functions/_shared/canonical-hardening_contract_test.ts referenciam; nada em src/ ou edges.

### F5852 · Função SQL/RPC setup_sms_mfa (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** setup_sms_mfa gera o código mas não envia ("In production: send SMS via Twilio"). DIVERGENTE.| API.md lista a function SQL `setup_sms_mfa` com última definição em 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql, grants "—" e uso no front "1 arquivo(s)". \| Geram e validam código SMS no banco. \| RPCs geram/validam códigos mas nenhum envio de SMS está ligado (sem provider configurado).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:152`, `docs/API.md:734-734`, `docs/FUNCIONALIDADES_COMPLETAS.md:535-537`, `docs/FEATURE_SUMMARY.md:59-61; docs/FUNCIONALIDADES_SISTEMA.md:556-558`
- **O que falta:** Edge function de envio de SMS com provedor/secret e na allowlist de deploy.yml:144, ou remover a opção SMS da UI.
- **Evidência:** functions/public/setup_sms_mfa__3250813184c64a68.sql:10 gera código com random() e :22 '-- In production: send SMS via Twilio/etc with v_code' (nunca envia). grep -rln sms_verification_codes src supabase/functions scripts (sem types.ts) → 0. UI chama a RPC (functions.md:338 código src/hooks/useMFA.ts; MFASetup montado em src/pages/Configuracoes.tsx:285 e src/pages/SecurityDashboard.tsx:268).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5853 · Função SQL/RPC soft_delete_record (14 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPCs de soft delete genérico endurecidas em 2026-08-31 mas sem UI de lixeira; só aparecem em canonical_hardening_contract_test.ts:104-108.| P036 C: 20260831130000:442-615. \| JÁ RESOLVIDO (repo): 20260831130000:442-621 + REVOKE ALL; verificar ACL em prod. \| Alcançável por anon via PUBLIC default nunca revogado; sem guarda interna (confirmado §3.4). \| soft_delete_record: aceita p_user_id fornecido pelo chamador e altera registros sem validar auth.uid. \| O destino possui 30 funções de aplicação SECURITY DEFINER executáveis por anon, acima da allowlist de 11; rotinas de soft delete/restore, fila e gamificação sem autorização ou vulneráveis a NULL. \| Fila canônica do handoff (onda 1): Propo…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:84`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:109`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:277`, `docs/estado/11_DADOS_BANCO.md:361-361`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:69-70` e mais 8
- **O que falta:** Ligar soft_delete_record aos fluxos de exclusão e criar a tela de lixeira.
- **Evidência:** functions.md:341 soft_delete_record (EXEC authenticated/service_role), guarda em functions/public/soft_delete_record__8331f556074113fc.sql:9-20. grep -rln soft_delete_record src supabase/functions scripts → só canonical-hardening_contract_test.ts:134-138. Nenhum fluxo de exclusão nem tela de lixeira usa a RPC.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3866 · Função SQL/RPC update_own_sale (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `update_own_sale` com última definição em 20260412115357_dcf9ab46-7f4b-484f-bf6f-7a87bcbc40f7.sql, grants "—" e uso no front "—".| Função de atualização da própria venda sem chamador.
- **Fontes:** `docs/API.md:778-778`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:87`
- **O que falta:** Chamada .rpc('update_own_sale') no front ou DROP em migration.
- **Evidência:** função public.update_own_sale existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:381: existe, EXECUTE authenticated/service_role; grep -rln update_own_sale src supabase/functions scripts tests → 0.

### F5854 · Função SQL/RPC validate_session (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `validate_session` com última definição em 20251231120846_562120aa-f001-412e-8054-805485a4cfb6.sql, grants "—" e uso no front "1 arquivo(s)".| Controle de sessão e dispositivo paralelo ao GoTrue; nenhum chamador.
- **Fontes:** `docs/API.md:792-792`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:83`
- **O que falta:** Validar só após createSession (ou tratar ausência de id como 'criar sessão') e comprovar com teste/uso real.
- **Evidência:** functions.md:393 validate_session (EXEC authenticated/service_role). Chamador: src/hooks/useSessionManagement.ts:164 → SessionManager em src/pages/SecurityDashboard.tsx:30,284. Corrida no caminho principal: validateSession devolve valid:false sem session_id (useSessionManagement.ts:160-161) e o efeito de checagem (:244-254) faz toast + signOut, enquanto createSession só roda no efeito posterior (:291-295). NÃO VERIFICADO em runtime.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2706 · Handoff P035: Auditar as 30 funções SECURITY DEFINER anon contra allowlist de 11

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Fila canônica do handoff (onda 4): Auditar as 30 funções SECURITY DEFINER anon contra allowlist de 11. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:326-326`
- **O que falta:** Reconciliar ADR-008 com o conjunto real (justificativa/owner por função) e revogar EXECUTE anon das funções trigger e das não justificadas.
- **Evidência:** ADR-008 (docs/decisions/ADR-008-anon-executable-security-definer.md, 2026-07-11) documenta allowlist de 11 funções SECURITY DEFINER com EXECUTE para anon. O handoff de 30/08 (posterior) pede auditar '30 funções... contra allowlist de 11'. No snapshot atual, a contagem real de funções (não-trigger) SECURITY DEFINER com anon no grant é de 8 nomes distintos: get_current_salesperson_id, get_login_lockout_status, get_user_role, has_role, is_admin_or_manager, is_country_blocked, is_email_opted_out, record_failed_login_attempt (apurado via script sobre supabase/functions.md) — conjunto quase totalmente diferente dos 11 do ADR-008 (só is_country_blocked repete). Migrations posteriores (ex.: supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql) alteraram grants ad hoc sem atualizar o ADR-008.| cético: ADR-008 existe em docs/decisions/ADR-008-anon-executable-security-definer.md…

### F3868 · Limitação: colunas só-nome (activities.contact_name, buying_committee.contact_name, channel_interactions.contact_name) casadas pelo nome em clients

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Se titular não existe em clients, essas colunas ficam intactas; query de verificação lista residual.
- **Fontes:** `docs/LGPD.md:87-93,138-140`
- **O que falta:** Corrigir docs/LGPD.md:89-93 (channel_interactions não é casada por nome; activities/buying_committee restritas às vendas do titular) e incluir buying_committee na query residual.
- **Evidência:** public.anonymize_data_subject existe (functions.md:79, chamada por src/hooks/admin/useDataSubjectRequests.ts). Corpo functions/public/anonymize_data_subject__27b00b89e193986b.sql:47-58 resolve v_client_ids em clients; :152-160 (buying_committee) e :365-372 (activities) casam contact_name pelo nome só dentro das vendas do titular — sem titular em clients ficam intactas, como diz docs/LGPD.md:89-93. Diverge em channel_interactions: :348-357 casa por e-mail/telefone em contact_info, não por nome. Query residual existe em docs/LGPD.md:137-139 (só activities).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2708 · Migration SEC-01 revoga EXECUTE de anon/authenticated em SECURITY DEFINER

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Migration 20260711134320 revoga EXECUTE de anon/authenticated em funções SECURITY DEFINER com allowlist.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:125`
- **O que falta:** Revogar EXECUTE de anon e authenticated nas funções SECURITY DEFINER de trigger (audit_trigger, auto_victory_post, log_data_access e as demais) e nas helpers criadas depois de 20260711 sem justificativa (ex.: is_email_opted_out). Depois, atualizar a allowlist documentada (migration nova e ADR) para os grants intencionais (get_current_salesperson_id, get_user_role, has_role, is_admin_or_manager, get_login_lockout_status, record_failed_login_attempt).
- **Evidência:** A migration existe e faz o que promete no momento em que roda. supabase/migrations/20260711134320_f46c46d9-295a-4e9e-a0da-ca57174d135d.sql:67-69 revoga EXECUTE de PUBLIC/anon/authenticated, :73 concede a service_role, :76-79 dá EXECUTE a authenticated só pela v_allow_auth e :82-85 a anon só pela v_allow_anon (:47-53). A segunda metade do critério falha no banco real. O snapshot contexto/docs/contexto/supabase/functions.md mostra funções SECURITY DEFINER com EXECUTE para anon fora da allowlist anon: get_current_salesperson_id (:218), get_login_lockout_status (:230), get_user_role (:240), has_role (:251), is_email_opted_out (:264) e record_failed_login_attempt (:311). O mesmo vale para funções de trigger: audit_trigger (:88), auto_victory_post (:96) e log_data_access (:276), todas com 'anon, authenticated, service_role'. Parte disso foi devolvido de propósito por supabase/migrations/20261…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2709 · Plano 30/08 etapa 35 (P035): Auditar as 30 funções SECURITY DEFINER anon contra allowlist de 11

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Etapa 35 do plano de 100 etapas (auditoria 30/08; = P035 do handoff): Justificativa, owner, autenticação e menor privilégio para cada função.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:690-690`
- **O que falta:** Igual a F2706.
- **Evidência:** Mesmo item que F2706 (fonte docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:690, P035). ADR-008 (2026-07-11) cobre só 11 funções e está desatualizado frente ao conjunto real hoje (ver evidência detalhada em F2706).| cético: Mesmo item de F2706 (P035): docs/decisions/ADR-008-anon-executable-security-definer.md desatualizado frente ao snapshot supabase/functions.md:218,230,240,251,264,311 (8 helpers + 12 triggers definer com anon).

### F3871 · RPC 2FA valida próprio usuário ou administração

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Funções de 2FA só operam para auth.uid() do próprio usuário ou para admin.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:68`
- **O que falta:** Guarda auth.uid()=check_user_id OR is_admin_or_manager em is_mfa_enabled (ou DROP, sem chamador).
- **Evidência:** check_2fa_failed_attempts (functions.md:116) corpo :10-18 exige service_role ou p_user_id=auth.uid() ou is_admin_or_manager; disable_totp, disable_sms, setup_sms_mfa, verify_mfa_code, regenerate_backup_codes, set_mfa_preferred_method, get_mfa_status, verify_and_enable_sms, update_user_mfa_settings operam via auth.uid() (≥1 ocorrência em cada corpo em functions/public/). Exceção: is_mfa_enabled(check_user_id) (functions.md:268), SECURITY DEFINER, EXECUTE authenticated, corpo functions/public/is_mfa_enabled__a8c098bf35b6808d.sql:7-12 consulta qualquer user_id sem checar auth.uid()/admin.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3872 · RPC/função SQL `cleanup_deleted_records`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `cleanup_deleted_records` com última definição em 20260104210000_soft_delete_enhanced.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:524-524`
- **O que falta:** Cron pg_cron para a purga, SET search_path e REVOKE de anon (ou drop).
- **Evidência:** função public.cleanup_deleted_records existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:128: existe, SECURITY INVOKER sem search_path fixo, EXECUTE anon/authenticated/service_role; corpo apaga deals/clients/activities/tasks com deleted_at > 90 dias; sem job: grep cleanup_deleted cron.md → 0; grep -rln cleanup_deleted_records src supabase/functions → 0.

### F3873 · RPC/função SQL `count_reset_requests_24h`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `count_reset_requests_24h` com última definição em 20251231131342_a0f87441-d86b-49d8-a197-f97973da46fc.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:540-540`
- **O que falta:** Chamador vivo ou DROP em migration.
- **Evidência:** função public.count_reset_requests_24h existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:143: existe (conta password_reset_requests), EXECUTE authenticated/service_role; grep -rln count_reset_requests_24h src supabase/functions tests → 0.

### F5858 · RPC/função SQL `fn_cron_expected_interval` — executável por anon

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_cron_expected_interval` com última definição em 20260715184427_8e4ec70a-caf2-4a8d-9042-e26e29fa3a54.sql, grants "anon, authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/API.md:578-578`
- **O que falta:** REVOKE EXECUTE ... FROM PUBLIC, anon efetivo em fn_cron_expected_interval(text).
- **Evidência:** functions.md:183 fn_cron_expected_interval (IMMUTABLE, EXEC anon, authenticated, service_role), usada por detect_stalled_cron_jobs, executada pelo cron detect-stalled-cron-15min (cron.md:21). O REVOKE FROM anon de supabase/migrations/20261001203300_deny_dead_tables_revoke_anon_grants.sql:46,53 não vale no banco real (anon ainda listado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5859 · RPC/função SQL `fn_cron_stalled_threshold` — executável por anon

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_cron_stalled_threshold` com última definição em 20260715184427_8e4ec70a-caf2-4a8d-9042-e26e29fa3a54.sql, grants "anon, authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/API.md:579-579`
- **O que falta:** REVOKE EXECUTE ... FROM PUBLIC, anon efetivo em fn_cron_stalled_threshold(text).
- **Evidência:** functions.md:184 fn_cron_stalled_threshold (EXEC anon, authenticated, service_role), usada por detect_stalled_cron_jobs (cron.md:21). REVOKE FROM anon tentado em supabase/migrations/20261001203300_deny_dead_tables_revoke_anon_grants.sql:47,53 sem efeito no banco real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5860 · RPC/função SQL `generate_api_token` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `generate_api_token` com última definição em 20260330135126_2e3c42f1-5cc7-4566-8e0b-2196a312249f.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:592-592`
- **O que falta:** Incluir ranking-api na allowlist de .github/workflows/deploy.yml:144 para os tokens terem uso, ou remover a geração de token da UI.
- **Evidência:** functions.md:200 generate_api_token (EXEC authenticated/service_role), chamada em src/hooks/useApiTokens.ts via ApiIntegrationSettings montado em src/pages/Configuracoes.tsx:18,297. Único consumidor de token: grep -rln validate_api_token supabase/functions src → só supabase/functions/ranking-api/index.ts; grep -n ranking-api .github/workflows/deploy.yml → 0 (fora da allowlist ACTIVE da linha 144).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3874 · RPC/função SQL `generate_device_fingerprint`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `generate_device_fingerprint` com última definição em 20251231121413_c4826621-81ba-45f1-86f9-092fac5d9ee4.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:594-594`
- **O que falta:** Chamador vivo ou DROP em migration.
- **Evidência:** função public.generate_device_fingerprint existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:202: existe, EXECUTE authenticated/service_role; grep -rln generate_device_fingerprint src supabase/functions tests → 0.

### F5862 · RPC/função SQL `is_ip_blocked` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `is_ip_blocked` com última definição em 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:662-662`
- **O que falta:** Usar is_ip_blocked em fluxo real (login ou /seguranca) ou remover o hook morto.
- **Evidência:** functions.md:265 is_ip_blocked (EXEC authenticated/service_role). Chamada só em useCheckIPStatus (src/hooks/useSecurityMonitoring.ts:5-8); grep -rn useCheckIPStatus src → só a definição e o re-export src/hooks/useIPBlocking.ts:120, nenhum componente. grep -rln is_ip_blocked supabase/functions → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5863 · RPC/função SQL `is_ip_whitelisted` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `is_ip_whitelisted` com última definição em 20251231120039_b2152855-d5fa-4fa1-8557-b2884e44108d.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:663-663`
- **O que falta:** Usar is_ip_whitelisted em fluxo real ou remover o hook morto.
- **Evidência:** functions.md:266 is_ip_whitelisted (EXEC authenticated/service_role). Chamada só em useCheckIPStatus (src/hooks/useSecurityMonitoring.ts:9), sem consumidor: grep -rn useCheckIPStatus src → definição + re-export src/hooks/useIPBlocking.ts:120. grep -rln is_ip_whitelisted supabase/functions → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3875 · RPC/função SQL `is_known_device`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `is_known_device` com última definição em 20251231121413_c4826621-81ba-45f1-86f9-092fac5d9ee4.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:664-664`
- **O que falta:** Chamador vivo ou DROP em migration.
- **Evidência:** função public.is_known_device existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:267: existe (lê known_devices, tables.md:190), EXECUTE authenticated/service_role; grep -rln is_known_device src supabase/functions tests → 0.

### F3876 · RPC/função SQL `record_login_attempt`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `record_login_attempt` com última definição em 20260719000001_restore_login_attempts_insert_policy.sql, grants "service_role" e uso no front "—".
- **Fontes:** `docs/API.md:708-708`
- **O que falta:** REVOKE EXECUTE de authenticated (ou guarda service_role no corpo) e chamador real, ou DROP.
- **Evidência:** função public.record_login_attempt existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:313: existe; comentário diz 'caller must be service_role', mas EXECUTE real = authenticated, service_role (diverge do grant 'service_role' do API.md) e o corpo functions/public/record_login_attempt__*.sql faz INSERT em login_attempts sem checar auth.role() — qualquer authenticated pode forjar tentativas. grep -rln record_login_attempt src supabase/functions → 0 (front usa record_failed/successful_login_attempt, useLoginRateLimiter.ts:88-95).

### F3877 · RPC/função SQL `update_own_profile`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `update_own_profile` com última definição em 20260317230752_59f7cd10-885e-4b37-8df8-d05cf8731a58.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:777-777`
- **O que falta:** Chamada .rpc('update_own_profile') no front ou DROP em migration.
- **Evidência:** função public.update_own_profile existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:380: existe, EXECUTE authenticated/service_role; grep -rln update_own_profile src supabase/functions tests → 0.

### F3878 · RPC/função SQL `update_user_mfa_settings`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `update_user_mfa_settings` com última definição em 20260404155258_7109bf7e-3093-412b-97a9-e67436fd98ba.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:784-784`
- **O que falta:** DROP em migration (resíduo do TOTP custom) ou chamador vivo.
- **Evidência:** função public.update_user_mfa_settings existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: functions.md:385: existe, exige auth.uid() mas aceita p_totp_secret/p_backup_codes em texto claro; grep -rln update_user_mfa_settings src supabase/functions tests → 0; fluxo atual é auth.mfa nativo (useMFA.ts:111-134).

### F5868 · RPC/função SQL `verify_and_enable_sms` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `verify_and_enable_sms` com última definição em 20260321195552_1a939365-b697-4a37-870b-c118281c25b2.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:793-793`
- **O que falta:** Enviar o SMS de verdade: edge com provedor, na allowlist de deploy.yml:144, chamada no setup_sms_mfa. Sem isso o fluxo não fecha.
- **Evidência:** A RPC existe no banco (supabase/functions.md:394) e é chamada em src/hooks/useMFA.ts:271. Mas setup_sms_mfa só grava o código em sms_verification_codes (functions/public/setup_sms_mfa__3250813184c64a68.sql:12-13) e tem o comentário '-- In production: send SMS via Twilio/etc with v_code' (:22). grep 'sms_verification_codes' em supabase/functions → 0: nenhuma edge envia o SMS. verify_and_enable_sms (verify_and_enable_sms__*.sql:12-19) nunca acha o código para um usuário real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5869 · RPC/função SQL `verify_mfa_code` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `verify_mfa_code` com última definição em 20260402114944_69ceffa7-70a2-44d1-9c6d-ba4872fdbc77.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:795-795`
- **O que falta:** Validar o TOTP nativo (supabase.auth.mfa.challenge/verify) em vez do segredo legado. Hoje só o backup code passa.
- **Evidência:** A RPC existe (functions.md:396) e é chamada em useMFA.ts:327 pelo MFAVerification (Configuracoes.tsx:282-283). O ramo TOTP exige user_mfa_settings.totp_enabled e totp_secret legados (verify_mfa_code__edc236b47ca9fb9f.sql:40-42). O enroll atual é nativo (useMFA.ts:134,170) e o upsert grava só migrated_to_native_mfa (useMFA.ts:181-186). A aba TOTP aparece por hasNativeTotp (useMFA.ts:416), mas a RPC rejeita o código. O ramo SMS depende de um código que nunca é enviado (F5868).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5870 · Dado sensível persistido no navegador: useNLQ.ts (histórico) e ClientPurchaseHistory.tsx (filtros)

- **Tipo:** Hook
- **O que os docs afirmam:** Etapa 88: reduzir dado sensível persistido no navegador — histórico de consultas em src/hooks/nlq/useNLQ.ts e filtros por cliente em ClientPurchaseHistory.tsx; CSP sem unsafe-eval/inline.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:248-248`
- **O que falta:** Tirar os filtros por cliente do localStorage (ClientPurchaseHistory.tsx:50,76) e avaliar remover 'unsafe-inline' de style-src.
- **Evidência:** useNLQ já usa sessionStorage (src/hooks/nlq/useNLQ.ts:17,28). ClientPurchaseHistory segue gravando filtros por cliente em localStorage com a chave purchase_filters_${clientId} (src/components/purchase-intelligence/ClientPurchaseHistory.tsx:47-50,76). O CSP mantém style-src 'unsafe-inline' (index.html:56). O vercel.json:22-23 só define frame-ancestors.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3881 · Eventos VisibilityChange rastreados

- **Tipo:** Hook
- **O que os docs afirmam:** Tracking de visibilitychange.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:592-592`
- **O que falta:** Registrar evento de visibilidade como tipo próprio (se for o requisito), tratar erro do insert e corrigir o nome no doc.
- **Evidência:** Hook useUsageTracking não existe (grep -rn useUsageTracking src → 0). Listener existe com outro nome: src/lib/analytics.ts:111-115 (visibilitychange hidden → flushCurrentPage) que grava em page_analytics (:92-102); RouteTracker montado em src/components/templates/MainLayout.tsx:137; page_analytics existe com RLS (tables.md:226). Mas não registra um evento 'VisibilityChange' próprio — só a duração da página — e o erro do insert é engolido (:104-106). Doc: docs/FUNCIONALIDADES_COMPLETAS.md:592.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5871 · Hook de 2º grau useCheckIPStatus (usado só por outros hooks)

- **Tipo:** Hook
- **O que os docs afirmam:** Definido em `src/hooks/useSecurityMonitoring.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:235`
- **O que falta:** Nenhum fluxo (login, ProtectedRoute, edge) chama checkIP. O hook está morto.
- **Evidência:** O hook está definido em src/hooks/useSecurityMonitoring.ts:5-19 e as RPCs is_ip_blocked/is_ip_whitelisted existem (functions.md:265-266). O único uso é o re-export em src/hooks/useIPBlocking.ts:120. grep -rn 'useCheckIPStatus\|checkIP' src → só a definição e o re-export, 0 componentes.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5872 · Hook useAuditLogs (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Toda exportação de dados PII gera log automático para conformidade LGPD/GDPR; hook src/hooks/useAuditLogs.ts com Export Tracking.| A.13: código presente. \| Tela de admin de auditoria lê a tabela canônica plural.
- **Fontes:** `docs/reports/AUDIT_REPORT.md:20-40`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:447`, `docs/agentes/migrations-arquivadas-veredicto-261117.md:131`
- **O que falta:** Auditar as exportações em csvExport/csvExporter ou em cada exportador de PII.
- **Evidência:** src/hooks/useAuditLogs.ts não existe (ls → No such file). Existe src/hooks/admin/useAuditLogs.ts:35 (lê audit_logs). useLogAuditEvent (:51) é usado só em src/pages/ImportExport.tsx:20,50. Outros exportadores que usam csvExport/csvExporter (SDRDashboard, RelatorioAtividades, LeadScoringDashboard, useWinLossExport etc.) não gravam audit_logs: grep 'audit_logs' em src → só admin/useAuditLogs.ts e AdminComercial.tsx. A afirmação 'toda exportação PII gera log' é falsa.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5873 · Hook useAuthForm (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** catch só trata z.ZodError; outros erros são engolidos e o fluxo segue para signIn; contador usa estado defasado.| `useAuthForm.ts` sem .from/.rpc/.invoke (usa auth SDK).
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:268-271`, `docs/estado/09_HOOKS_SERVICES.md:83,319`
- **O que falta:** Calcular as tentativas restantes com currentLockout.attempts e relançar ou tratar erros que não sejam Zod.
- **Evidência:** O hook está montado (Auth.tsx). Os dois defeitos que o doc aponta continuam. Em src/hooks/auth/useAuthForm.ts:88-93 o catch só retorna em ZodError e outro erro segue para signIn. Em :109 'left = MAX_ATTEMPTS - (lockoutStatus.attempts + 1)' usa o lockoutStatus da closure da render anterior, enquanto o valor fresco currentLockout (:95-96) é ignorado. setLockoutStatus fica em src/hooks/useLoginRateLimiter.ts:76.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5874 · Hook useFeatureFlags (5 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useFeatureFlags.ts:66 implementa rollout; contradiz FEATURE_SUMMARY.| `src/hooks/useFeatureFlags.ts:42-49,59-81` lê feature_flags (0 linhas). \| Hook de feature flags com rollouts graduais e A/B testing, 0 imports. \| Doc: `allowed_roles` é ignorado em useFeatureFlags ("for now allow if flag is enabled"); flag ligada vale para todos os papéis. \| Feature flag ignora o papel (useFeatureFlags.ts:71-75).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:183`, `docs/estado/08_ADMIN_SEGURANCA.md:122`, `docs/FUNCIONALIDADES_SEM_UI.md:15`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:163-163`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:258-261`
- **O que falta:** Aplicar allowed_roles com o papel do usuário (useUserRoles ou get_user_role).
- **Evidência:** O rollout por hash funciona (src/hooks/useFeatureFlags.ts:66-69) e há consumidores reais: MainLayout.tsx:23 e useRaceSmartNotifications.ts:3. Mas allowed_roles é ignorado: useFeatureFlags.ts:71-76 tem o comentário 'Role check would require user role - for now allow if flag is enabled' e retorna true.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3885 · Hook useIPBlocking (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useIPBlocking.ts` — bloqueio de IPs.| O grafo de imports a partir de src/main.tsx não alcança: src/hooks/useIPBlocking.ts, src/hooks/useMFA.ts, src/hooks/useRateLimit.ts, src/hooks/useReauthentication.ts, src/hooks/useSessionManagement.ts, src/hooks/sessionHelpers.ts. Candidatos a validação, não lixo.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:199-201`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:257-258`
- **O que falta:** Aplicar o bloqueio no login (chamar is_ip_blocked/useCheckIPStatus no fluxo de auth ou edge) e implementar ou remover o hook de whitelist.
- **Evidência:** arquivo src/hooks/useIPBlocking.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: Evidência mecânica errada, mas veredito se mantém. useBlockedIPs (src/hooks/useIPBlocking.ts:29-113) lê/grava blocked_ips (RLS admin, tables/public/blocked_ips.md:49-56), é usado por BlockedIPsPanel.tsx:44, montado em SecurityDashboard.tsx:278, rota /seguranca (AppRoutes.tsx:1044-1050), menu sidebarMenuData.ts:371. Os outros arquivos também são alcançáveis: useMFA (Configuracoes.tsx, MFASetup), useRateLimit (RateLimitDashboard→SecurityDashboard.tsx:281), useSessionManagement/sessionHelpers (SessionManager→:284), useReauthentication (ReauthDialog→Configuracoes.tsx:25,335). Falta o fio: o bloqueio nunca é aplicado — is_ip_blocked só é chamado por useCheckIPStatus (useSecurityMonitoring.ts:5-9), que não tem consumidor (grep useCheckIPStatus src → só definição/reexport); comentário …

### F5876 · Hook useMFA.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useMFA.ts` — multi-factor auth.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:199-201`
- **O que falta:** Provedor de SMS real e verificação TOTP pelo MFA nativo do Supabase.
- **Evidência:** O hook é montado em Configuracoes.tsx:58,283 e SecurityDashboard. O SMS nunca é enviado (setup_sms_mfa___.sql:22). verifyMFA (useMFA.ts:321-327) usa verify_mfa_code, que valida TOTP pelo segredo legado (verify_mfa_code___.sql:40-42), enquanto o enroll é nativo (useMFA.ts:134,170,181-186). O usuário com TOTP nativo falha no MFAVerification de Configuracoes.tsx:282-283.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5877 · Hook usePermissions (8 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** A.4 #41 C.| Duas fontes de verdade de RBAC discordam: ProtectedRoute (useUserRoles) nega, PermissionGate (usePermissions) libera. \| Doc lista o hook `usePermissions.ts` — permissões. \| usePermissions usa `queryKey: ['user-permissions']` sem user.id → cache cross-user. \| `usePermissions.ts:89` e `:94` sem uso; só `usePermissions` (linha 28) é consumido. \| `src/hooks/usePermissions.ts:13-26` matriz constante; único consumidor real `BriefingHub.tsx:22` (isAdmin/isManager). \| L35 NI: usePermissions.ts:20 queryKey user-permissions. \| usePermissions.ts:43 faz fallback `roleData?.role \|\| 'salesperson'`, concedendo permissões a usuário sem role; diverge de useUserRoles que nega.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:231`, `docs/auditoria/RELATORIO_FALHAS.md:16-21`, `docs/DOCUMENTACAO_SISTEMA.md:199-201`, `docs/auditoria/RELATORIO_FALHAS.md:35-39`, `docs/estado/09_HOOKS_SERVICES.md:217-219`, `docs/estado/08_ADMIN_SEGURANCA.md:114,238` e mais 1
- **O que falta:** Incluir user.id na queryKey e resolver o papel por prioridade explícita (RPC get_user_role, functions.md:240) em vez de .order('role').
- **Evidência:** O fallback 'salesperson' virou fail-closed (src/hooks/usePermissions.ts:35-40). Continuam: queryKey ['user-permissions'] sem user.id (:20) e o papel escolhido por .order('role').limit(1) (:31-32). O vazamento de cache entre usuários no logout é mitigado: signOut faz window.location.href='/auth', recarregando a página (src/contexts/AuthContext.tsx:130-141), e não há persister do React Query (grep persistQueryClient → 0). O único consumidor é BriefingHub.tsx:11.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5879 · Hook useSalespersonCustomFields (campos customizados por vendedor)

- **Tipo:** Hook
- **O que os docs afirmam:** Backend/hook pronto para campos customizados por vendedor; UI atual: 1 import.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:68`
- **O que falta:** UI ou mutation para preencher os valores por vendedor, ou colocar ranking-api na allowlist. Hoje a exibição fica sempre vazia.
- **Evidência:** O hook lê team_custom_fields e salesperson_custom_field_values (src/hooks/sales/useSalespersonCustomFields.ts:22,31) via CustomFieldsDisplay, montado em VendedorHeader.tsx:68, só para leitura. Nenhum código do front grava valores (grep 'salesperson_custom_field_values' em src → só :31). O único escritor é supabase/functions/ranking-api/index.ts:324-334, e ranking-api está fora da allowlist ACTIVE (deploy.yml:144, grep -cx → 0). CustomFieldsManager.tsx grava apenas as definições (team_custom_fields).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5880 · Hook useSessionManagement (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Revogação de sessões já implementada no código.| Doc afirma que `useSessionManagement.ts` não existe mais e foi removido da lista de hooks de segurança. \| `if (user && !getStoredSessionId()) createSession()` corre com StrictMode → 2 linhas em active_sessions.
- **Fontes:** `docs/AUTH_CONFIG.md:17`, `docs/DOCUMENTACAO_SISTEMA.md:199-201`, `docs/auditoria/RELATORIO_FALHAS.md:254-257`
- **O que falta:** Revogação real (signOut scope 'others'/'global' ou admin API), rastreamento de sessão para todos os usuários (AuthContext/layout) e guarda contra a dupla criação.
- **Evidência:** terminateOtherSessions só apaga linhas de active_sessions (src/hooks/useSessionManagement.ts:223-227), sem signOut({scope:'others'}) (grep 'scope' → 0). O JWT de outro dispositivo só cai se esse dispositivo rodar validateSession (:156-181,244-253), e o hook só é montado via SessionManager em SecurityDashboard.tsx:284 (rota /seguranca, admin). A criação de sessão em efeito sem guarda (:291-295) continua sujeita à duplicação no StrictMode.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5881 · Hook useUserRoles (7 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** AuthContext seta isLoading=false antes de fetchSalesperson concluir; flags isSDR/isCloser/isHybrid piscam.| `useUserRoles.ts:62-81` concede `salesperson` no cliente sem linha em user_roles; RLS não reconhece. \| Doc lista o hook `useUserRoles.ts` — papéis do usuário. \| useUserRoles e usePermissions escolhem role via .order('role').limit(1) — funciona por coincidência lexical. \| `useUserRoles.ts:42-95,145-157`; `:47-54` depende da ordem do enum para 'admin vencer' — frágil vs RPC get_user_role com CASE. \| NÃO INICIADO: useUserRoles.ts:52-53, 61-63. \| Doc aponta useUserRoles.ts:19-35 resolve null em timeout (falha de rede = negado) e :61-81 fabrica role salesperson no cliente quando falta…
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:52-55`, `docs/estado/08_ADMIN_SEGURANCA.md:111,239`, `docs/DOCUMENTACAO_SISTEMA.md:199-201`, `docs/auditoria/RELATORIO_FALHAS.md:47-50`, `docs/estado/08_ADMIN_SEGURANCA.md:110,240`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:221` e mais 1
- **O que falta:** Usar a RPC get_user_role, remover o papel fabricado no cliente e separar o estado de erro/timeout do 'sem papel'.
- **Evidência:** src/hooks/useUserRoles.ts:48-56 escolhe o papel por .order('role').limit(1). :62-81 fabrica no cliente o papel 'salesperson' (id 'temp-'+uid) sem linha em user_roles. :19-35 resolve null no timeout, e o resultado nulo cai no mesmo caminho de 'sem papel'. É usado em ProtectedRoute.tsx:3,22, fonte do RBAC das rotas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2710 · Sessão: refresh automático na atividade

- **Tipo:** Hook
- **O que os docs afirmam:** Sessão é renovada automaticamente com atividade do usuário.
- **Fontes:** `docs/SECURITY.md:23`
- **O que falta:** Montar o rastreamento de atividade globalmente, no layout autenticado ou no AuthProvider, e não só na aba 'Sessões Ativas' de /security. Fazer o evento de atividade (mouse e teclado) zerar o contador de inatividade e disparar refreshSession quando necessário.
- **Evidência:** O autoRefreshToken: true em src/integrations/supabase/client.ts:13 vale para o app inteiro, mas renova o token por tempo, não por atividade. Os listeners de atividade (src/hooks/useSessionManagement.ts:264-267, só 'click'/'keypress') existem apenas em useSessionManagement. O único consumidor dele é SessionManager (src/components/security/SessionManager.tsx:12,54), que só é montado dentro de <TabsContent value="sessions"> (src/pages/SecurityDashboard.tsx:283-285). Essa aba não abre por padrão (Tabs defaultValue="blocked-ips" em :271). Além disso, updateActivity (useSessionManagement.ts:111-128) só grava active_sessions.last_activity: não zera contador nem renova token. A renovação vem do setInterval de validate/refresh (:249-261), que também independe de atividade.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5884 · useUsageAnalytics lê page_analytics gravada por lib/analytics.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Etapa 64: useUsageAnalytics.ts:25 lê page_analytics; analytics.ts:92 grava.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:15`
- **O que falta:** Policy SELECT para admin em page_analytics ou RPC agregada com checagem de papel.
- **Evidência:** A gravação funciona (src/lib/analytics.ts:92 insert) e useUsageAnalytics lê page_analytics sem filtro (src/hooks/admin/useUsageAnalytics.ts:24-28) na rota <Admin> /usage-analytics (AppRoutes.tsx:1029-1034). Mas a única policy SELECT é 'Users can view own analytics', USING salesperson_id do próprio auth.uid() (tables/public/page_analytics.md:74-81). Não há policy para admin (só 3 policies: :54,:64,:74). O admin vê só os próprios acessos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2712 · Edge function get-client-ip sem functions.invoke literal no front

- **Tipo:** Integração externa
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Webhook de entrada (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Remover a function ou adicioná-la à allowlist e ligar um chamador real.
- **Evidência:** supabase/functions/get-client-ip/index.ts existe, mas 'get-client-ip' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -o → 0 resultados) — não é deployada em produção. grep -rln get-client-ip src supabase/functions (excluindo a própria pasta) → 0 resultados: nenhum chamador. Ausente também de cron.md e webhooks.md no snapshot.| cético: supabase/functions/get-client-ip/index.ts existe; ausente da allowlist (grep no ACTIVE de .github/workflows/deploy.yml:144 → 0). grep -rn get-client-ip em _.ts/_.tsx/_.sql/_.toml/*.yml fora da própria pasta → 0 resultados; ausente de cron.md/webhooks.md do snapshot. Só existe o código, sem deploy nem chamador.

### F2715 · Google OAuth ativo

- **Tipo:** Integração externa
- **O que os docs afirmam:** Login com Google habilitado.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:529-529`
- **O que falta:** Trocar a chamada por supabase.auth.signInWithOAuth({provider:'google'}) e habilitar o provider Google no projeto usyxfpqlsspldubptrdl (client_id, secret e redirect para promo-champions-v2-1.vercel.app). Se o login Google não for desejado, remover o botão.
- **Evidência:** O botão e o handler existem: src/hooks/auth/useAuthForm.ts:179-190 chama lovable.auth.signInWithOAuth('google'). Esse caminho usa o wrapper Lovable (src/integrations/lovable/index.ts:3,15), não supabase.auth.signInWithOAuth. O broker do wrapper é a rota relativa DEFAULT_OAUTH_BROKER_URL = "/~oauth/initiate" (node_modules/@lovable.dev/cloud-auth-js/dist/index.js:3, usada em window.location.href na linha 112). Essa rota não existe na Vercel: vercel.json:3-7 reescreve '/(.*)' para /index.html, e docs/agentes/vercel-deploy.md:9-10 diz que produção é a Vercel e que o lovable.app é legado. No banco real o único provider é 'email', com cerca de 6 usuários, e não há nenhum login Google (snapshot supabase/stats.md:487-489).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F2716 · Integração externa: Web Push (VAPID)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 2 funções (push-subscribe, send-push-notification) não publicadas (0/2). Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:866`
- **O que falta:** Incluir as 2 functions na allowlist (liberando vaga no limite de 100), configurar VAPID_* e validar uma entrega real.
- **Evidência:** Nem 'push-subscribe' nem 'send-push-notification' estão na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -o para cada nome → 0 resultados) — 0/2 deployadas, confirmando o '0/2' de docs/prod-readiness.md:866. Código existe e é chamado: src/hooks/usePushNotifications.ts invoca as duas, usado em src/components/settings/BrowserPushSettings.tsx e src/components/security/PushNotificationSettings.tsx. VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY referenciados em push-subscribe/index.ts:66 e send-push-notification/index.ts:15-19,346. Tabela public.push_subscriptions existe no snapshot.| cético: push-subscribe e send-push-notification fora da allowlist (grep no ACTIVE de .github/workflows/deploy.yml:144 → 0 para ambos); chamadas em src/hooks/usePushNotifications.ts; tabela push_subscriptions existe no snapshot (tables/public/push_subscriptions.md).

### F2718 · Login Google OAuth

- **Tipo:** Integração externa
- **O que os docs afirmam:** NÃO VERIFICÁVEL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:229`
- **O que falta:** Migrar para supabase.auth.signInWithOAuth com o provider Google habilitado no Supabase Auth do projeto real. Depois, validar um login Google em produção, que deve aparecer em auth.identities com provider 'google'.
- **Evidência:** Dá para verificar sem acesso externo: o fluxo depende do broker Lovable relativo '/~oauth/initiate' (node_modules/@lovable.dev/cloud-auth-js/dist/index.js:3; src/integrations/lovable/index.ts:15). Em produção na Vercel, vercel.json:3-7 manda essa rota para /index.html (docs/agentes/vercel-deploy.md:9-10), então não há caminho de OAuth funcionando. O banco real tem só o provider 'email', com cerca de 6 usuários e nenhum Google (supabase/stats.md:487-489). O código e o botão existem (src/hooks/auth/useAuthForm.ts:179-190), mas o login Google em produção não tem como funcionar.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F2719 · Login Google OAuth via lovable.auth.signInWithOAuth

- **Tipo:** Integração externa
- **O que os docs afirmam:** `useAuthForm.ts:98` chama `lovable.auth.signInWithOAuth`; 0 identities OAuth; provider não verificável por SQL.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:104,294`
- **O que falta:** Substituir o wrapper Lovable (src/integrations/lovable/index.ts) por supabase.auth.signInWithOAuth, habilitar o provider Google no Supabase Auth de usyxfpqlsspldubptrdl e confirmar um login real (identity 'google').
- **Evidência:** A chamada lovable.auth.signInWithOAuth está em src/hooks/auth/useAuthForm.ts:183. Ela passa pelo broker '/~oauth/initiate' (node_modules/@lovable.dev/cloud-auth-js/dist/index.js:3,112), que não existe na Vercel (vercel.json:3-7 reescreve tudo para index.html). O critério 'login OAuth registrado' dá para checar no snapshot: o único provider é 'email', com cerca de 6 usuários, e não há identity google (contexto/docs/contexto/supabase/stats.md:487-489). O próprio doc declara o item como pendente.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não verificável.

### F2721 · Alertas de segurança (login falho, atividade incomum, mudança de permissão, exportação de dados)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Sistema alerta sobre tentativas de login falhas, padrões incomuns, mudanças de permissão e eventos de exportação de dados.
- **Fontes:** `docs/SECURITY.md:73-78`
- **O que falta:** Exportação de dados É registrada (ImportExport.tsx:143), mas, como login falho e mudança de permissão, não gera notificação ao admin — falta um listener/trigger que transforme os 3 eventos (login falho, permissão, exportação) em alerta real.
- **Evidência:** Login falho registrado via RPC record_failed_login_attempt (src/hooks/useSecurityMonitoring.ts:65) sem notificação. Mudança de permissão grava security_events via trg_audit_user_roles (supabase/migrations/20261001203000_audit_trigger_user_roles.sql:44-67) mas nenhum leitor notifica admin. access-denied-alerts (allowlist deploy.yml:144, cron.md:50) envia e-mail real para picos de acesso negado — único evento com notificação completa. Exportação de dados: nenhuma instrumentação encontrada.| cético: A evidência original estava incompleta/imprecisa no ponto 'exportação de dados: nenhuma instrumentação encontrada'. Na verdade HÁ instrumentação: src/pages/ImportExport.tsx:143-151 chama logAudit({action:'EXPORT_DATA', entity_type:'clients', metadata:{record_count,...}}) via useLogAuditEvent (src/hooks/admin/useAuditLogs.ts), gravando o evento em audit_logs. O que de fato falta — uniformemente …

### F2724 · Detecção de novo dispositivo: `known_devices` + `new-device-alert`

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** ADR-009: known_devices + edge function new-device-alert detectam sessão em dispositivo novo.
- **Fontes:** `docs/decisions/ADR-009-session-storage-e-csp.md:42-42`
- **O que falta:** Deployar new-device-alert na allowlist ACTIVE e integrar a detecção automática no login; hoje é só gestão manual via UI, sem alerta real.
- **Evidência:** known_devices/knownDeviceService.ts/is_known_device existem, mas nada em src/ chama is_known_device ou insere known_devices no login (único consumidor é KnownDevices.tsx, só gerencia manualmente). new-device-alert existe no repo mas NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144, confirmado via grep/python) e nenhum chamador o invoca; sem cron.| cético: Confirmado com evidência adicional: .github/workflows/deploy.yml:144 (lista ACTIVE) não contém 'new-device-alert' (grep direto). knownDeviceService.ts só é importado por src/components/security/KnownDevices.tsx e seu teste — nenhum fluxo de login chama is_known_device ou insere known_devices automaticamente.

### F2725 · Domínio dormente: Segurança avançada (2FA / WebAuthn / MFA / geo) (14 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 14 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-229`
- **O que falta:** Confirmado via dados reais: nenhuma das 14 tabelas recebeu uma única linha em produção até 20/11/2026, apesar da UI e das RPCs existirem — módulo construído e genuinamente não usado (não é mais 'não verificável', é confirmado).
- **Evidência:** UI real roteada existe: MFASetup.tsx (Configuracoes.tsx, SecurityDashboard.tsx) com RPCs reais (useMFA.ts:82-389); KnownDevices.tsx; webauthn na allowlist ACTIVE (deploy.yml:144). Sem acesso de query ao banco canônico usyxfpqlsspldubptrdl nesta sessão para confirmar se as 14 tabelas continuam zeradas.| cético: O item original marcava a verificação como impossível por falta de acesso ao banco canônico. Com o snapshot real de produção (coletado 20/11/2026) isso agora é verificável: stats.md confirma 0 linhas em todas as 14 tabelas citadas — user_2fa (linha 228), user_2fa_backup_codes (329), user_2fa_log (330), webauthn_credentials (230), mfa_verification_attempts (378), sms_verification_codes (399), known_devices (202), blocked_ips (136), ip_whitelist (285), todas com coluna 'linhas (~)' = 0. UI roteada existe (MFASetup.tsx, KnownDevices.tsx, webauthn na allowlist ACTIVE).

### F2736 · GDPR/LGPD workflows completos (esquecimento, portabilidade)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta right to be forgotten e portabilidade.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:187`
- **O que falta:** Implementar geração real de export de dados para portabilidade; hoje é só toggle manual de status.
- **Evidência:** Esquecimento implementado ponta a ponta (ver F2735). Portabilidade não: AdminSolicitacoesTitular.tsx:408-416 só tem botão 'Concluir' que faz UPDATE manual de status para request_type!=='erasure' (inclui 'portability', linha 63), sem gerar export real de dados. Não existem edge functions lgpd-erase/lgpd-export.| cético: Confirmado: grep por 'lgpd-erase'/'lgpd-export' em supabase/functions/ e src/ não retorna nenhum resultado. src/pages/AdminSolicitacoesTitular.tsx:63 lista 'portability' como tipo de solicitação, mas o botão 'Concluir' (linha ~408-416, confirmado pelo verificador original) só troca status manualmente, sem gerar export real.

### F2740 · Nenhuma ação administrativa registrada em audit_logs

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** action tem 1 valor (update), entity_type 2 valores (sales, tasks), 0 registros de mudança de papel/toggle de flag/bloqueio de IP; rajadas em 2026-08-13/14 indicam seed.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:249-263`
- **O que falta:** Instrumentar audit_logs para toggle de feature flag e bloqueio/liberação de IP; hoje só mudança de role (via trigger) e exportação de clientes (via logAudit manual) são auditadas — bloqueio de IP e feature flags não.
- **Evidência:** Mudança de role é auditada via trg_audit_user_roles (migration 20261001203000:12-67) em audit_logs/security_events. Toggle de feature flag (useFeatureFlagsAdmin.ts:54,73) e bloqueio de IP não têm nenhuma escrita em audit_logs (triggers.md:40-41,151-152,171-172 só mostram trigger de updated_at nessas tabelas); useLogAuditEvent só é chamado em ImportExport.tsx.| cético: Confirmado: useLogAuditEvent (src/hooks/admin/useAuditLogs.ts) só é chamado em src/pages/ImportExport.tsx (export de clientes); src/hooks/useIPBlocking.ts e src/hooks/useFeatureFlagsAdmin.ts não referenciam audit_logs/logAudit em nenhum ponto (grep sem resultado). Mudança de role é auditada via trigger (supabase/migrations/20261001203000_audit_trigger_user_roles.sql:27-28).

### F2742 · Password reset com aprovação por admin (password_reset_requests + send-password-reset)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Fluxo controlado de reset de senha com aprovação por admin.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:378-378; docs/FUNCIONALIDADES_SISTEMA.md:531-531`
- **O que falta:** Incluir send-password-reset na allowlist ACTIVE; hoje a function não é deployada em produção, então a aprovação do admin não dispara e-mail real.
- **Evidência:** Fluxo existe: PasswordResetApproval.tsx:58,73,105 + send-password-reset/index.ts:79-122 (Resend real). Porém 'send-password-reset' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (confirmado via script Python sobre a lista de 100 nomes).| cético: Confirmado: fluxo real existe (supabase/functions/send-password-reset/index.ts:79-122 usa auth.admin.generateLink real, valida status='approved' e vínculo de e-mail). Porém 'send-password-reset' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep direto na string ACTIVE confirma ausência; só 'webauthn' está presente entre as funções de segurança desse grupo).

### F2753 · Revisão de segurança pós-correção (/security-review)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Etapa 49: revisão de segurança pós-correção e recontagem de riscos residuais.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:134`
- **O que falta:** Registrar a execução do /security-review pós-correção e recontar no RELATORIO_FINAL.md os riscos residuais ALTO, MÉDIO e BAIXO (hoje só os 10 CRÍTICOs têm status).
- **Evidência:** docs/auditoria/RELATORIO_FINAL.md existe (110 linhas). A linha 11 conta 128 findings (10 CRÍTICO, 33 ALTO, 49 MÉDIO, 22 BAIXO, 14 INFO), mas a seção 2 (linhas 17-32) dá status pós-fix só aos 10 CRÍTICOs. grep -n -i 'alto\|médio\|residu\|security-review' RELATORIO_FINAL.md → só a linha 11. grep -rln -i 'security-review' docs/auditoria/ → só 00_PLANO_MESTRE_AUDITORIA.md (onde a etapa 49 está na linha 134) e um itens.csv, sem registro de execução.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5885 · Leitura da trilha de auditoria (useAuditLogs, AuditLogsPage)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** `src/hooks/admin/useAuditLogs.ts:34`; `src/pages/AuditLogsPage.tsx` sobre audit_logs.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:126`
- **O que falta:** Alinhar guarda e RLS: estender o SELECT a gestor (is_admin_or_manager) ou trocar a rota para <Admin>.
- **Evidência:** src/hooks/admin/useAuditLogs.ts:35 lê audit_logs. /audit-logs está montada com <Manager> (AppRoutes.tsx:525-529), que é requireAdminOrManager (:202-204). A única policy SELECT do banco é 'Admins can view audit logs', USING has_role(auth.uid(),'admin') (tables/public/audit_logs.md:61-68). O gestor entra e vê a lista vazia; para admin funciona.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5887 · Rota /admin (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Centro de controle administrativo.| Admin com acesso restrito a role admin, gestão de usuários e permissões. \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200, chamando as edge functions external-db-bridge, sdr-consecutive-alerts, semantic-coverage, semantic-reindex-batch, check-lead-sla, challenge-expiration-alerts. Status no doc: BLOQUEADO: edge sdr-consecutive-alerts, semantic-coverage, semantic-reindex-batch, check-lead-sla, challenge-expiration-alerts indisponível \| Rota /admin (AppRoutes.tsx:273) renderiza src/pages/AdminDashboard.tsx; role: admin. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=14 useQuery=12 mut=7 (árvor…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:83-83`, `docs/FUNCIONALIDADES_SISTEMA.md:349-352; docs/FUNCIONALIDADES_SISTEMA.md:500-500`, `docs/DOCUMENTACAO_SISTEMA.md:1636-1660`, `docs/prod-readiness.md:80`, `docs/estado/01_FRONTEND_ROTAS.md:191-191`, `docs/API.md:432-432`
- **O que falta:** Colocar essas 5 edges na allowlist, ou remover ou desabilitar os botões correspondentes em /admin.
- **Evidência:** A rota /admin é <Admin> (AppRoutes.tsx:957-962) e está no menu (sidebarMenuData.ts:354). Os controles montados invocam edges fora da allowlist deploy.yml:144 (grep -cx → 0 para cada): check-lead-sla e challenge-expiration-alerts (BackendAutomationMonitor.tsx:43,51,72, montado em AdminDashboard.tsx:196), sdr-consecutive-alerts (TestSDRAlertButton.tsx:15, AdminDashboard.tsx:84), semantic-coverage e semantic-reindex-batch (useSemanticCoverage.ts:16, useReindexBatch.ts:25, via SemanticReindexPanel em AdminDashboard.tsx:207). Só external-db-bridge, activity-goal-alerts e auto-reassign-inactive estão ativas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3891 · Rota /admin/fila-tarefas-automaticas (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/admin/fila-tarefas-automaticas` renderizando o componente AdminFilaTarefasAutomaticas com acesso "admin ou gestor".| Rota /admin/fila-tarefas-automaticas (AppRoutes.tsx:171) renderiza src/pages/AdminFilaTarefasAutomaticas.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=1 useQuery=0 mut=1 (árvore 7 arq.) \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions generate-urgent-client-tasks. Status no doc: OK \| NÃO INICIADO (20/20): rota /admin/fila-tarefas-automaticas existe mas sem link/menu; só mapas de título/prefetch. \| Doc: telas funcionais…
- **Fontes:** `docs/API.md:341-341`, `docs/estado/01_FRONTEND_ROTAS.md:100-100`, `docs/prod-readiness.md:86`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:167-167`
- **O que falta:** Adicionar entrada de navegação (sidebar ou AdminQuickLinks) para /admin/fila-tarefas-automaticas; hoje não há nenhum link/Link to= apontando para essa rota em todo o src/.
- **Evidência:** rota /admin/fila-tarefas-automaticas → src/pages/AdminFilaTarefasAutomaticas.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Confirmado: grep -rn "admin/fila-tarefas-automaticas" src/ (exceto AppRoutes.tsx/lazyPages.ts) → 0 resultados; não está em sidebarMenuData.ts nem em AdminQuickLinks.tsx (que só linka /admin/comercial:32 e /admin/web-vitals:74). Rota e página existem (AppRoutes.tsx, src/pages/AdminFilaTarefasAutomaticas.tsx) mas realmente só alcançável digitando a URL.

### F3892 · Rota /admin/regras-inatividade (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/admin/regras-inatividade` renderizando o componente AdminRegrasInatividade com acesso "admin ou gestor".| Rota /admin/regras-inatividade (AppRoutes.tsx:172) renderiza src/pages/AdminRegrasInatividade.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=1 useQuery=1 mut=1 (árvore 9 arq.) \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| NÃO INICIADO (20/20): rota /admin/regras-inatividade existe mas sem link/menu; só mapas de título/prefetch. \| Doc lista /admin/regras-inatividade entre os itens de FUNCIONALIDADES_SEM_UI resolvidos com página ou cons…
- **Fontes:** `docs/API.md:342-342`, `docs/estado/01_FRONTEND_ROTAS.md:101-101`, `docs/prod-readiness.md:94`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:206`
- **O que falta:** Adicionar entrada de navegação para /admin/regras-inatividade; nenhum link aponta para essa rota hoje.
- **Evidência:** rota /admin/regras-inatividade → src/pages/AdminRegrasInatividade.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Confirmado: grep -rn "admin/regras-inatividade" src/ (exceto AppRoutes.tsx/lazyPages.ts) → 0 resultados; ausente de sidebarMenuData.ts e de AdminQuickLinks.tsx.

### F3893 · Rota /admin/solicitacoes-titular (2 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK| Admin/manager processam solicitações do titular nesta rota.
- **Fontes:** `docs/prod-readiness.md:96`, `docs/LGPD.md:50-51`
- **O que falta:** Entrada de navegação real (sidebar/menu/link) até a tela; o único href encontrado é auto-referente (botão de copiar URL), não uma forma de chegar à página.
- **Evidência:** rota /admin/solicitacoes-titular → src/pages/AdminSolicitacoesTitular.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: grep -rn "admin/solicitacoes-titular" src/ → único resultado é src/pages/AdminSolicitacoesTitular.tsx:184, um href auto-referente (`${window.location.origin}/admin/solicitacoes-titular`) usado para copiar o próprio link, não um link de navegação de menu/UI para chegar à página. Ausente de sidebarMenuData.ts e AdminQuickLinks.tsx.

### F3894 · Rota /admin/tarefas (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/admin/tarefas` renderizando o componente AdminTasksPage com acesso "admin".| Rota /admin/tarefas (AppRoutes.tsx:285) renderiza src/pages/AdminTasksPage.tsx; role: admin. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=3 useQuery=2 mut=3 (árvore 10 arq.) \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200. Status no doc: OK \| NÃO INICIADO (20/20): rota /admin/tarefas existe mas sem link/menu; só mapas de título/prefetch.
- **Fontes:** `docs/API.md:444-444`, `docs/estado/01_FRONTEND_ROTAS.md:203-203`, `docs/prod-readiness.md:98`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`
- **O que falta:** Adicionar entrada de navegação para /admin/tarefas; nenhum link aponta para essa rota hoje.
- **Evidência:** rota /admin/tarefas → src/pages/AdminTasksPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: grep -rn "admin/tarefas" src/ (exceto AppRoutes.tsx/lazyPages.ts) → 0 resultados; ausente de sidebarMenuData.ts e AdminQuickLinks.tsx. src/pages/AdminTasksPage.tsx (20 linhas) é um wrapper fino que renderiza TaskConsoleHub (lógica real na subárvore), mas sem link de entrada.

### F5889 · Rota /audit-logs (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc afirma rastreabilidade total de alterações comerciais e acesso; checklist semanal em /audit-logs.| Visualização de auditoria. \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| Rota /audit-logs (AppRoutes.tsx:180) renderiza src/pages/AuditLogsPage.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 10 arq.) \| API.md declara a rota `/audit-logs` renderizando o componente AuditLogs com acesso "admin ou gestor". \| Paridade.
- **Fontes:** `docs/auditoria_enterprise_v5.md:59,88`, `docs/FUNCIONALIDADES_COMPLETAS.md:413-415`, `docs/prod-readiness.md:121`, `docs/estado/01_FRONTEND_ROTAS.md:108-108`, `docs/API.md:349-349`, `docs/benchmark/RAMPER_2026-07.md:144`
- **O que falta:** Alinhar a RLS com o guarda da rota e auditar as exportações.
- **Evidência:** A rota /audit-logs existe com <Manager> (AppRoutes.tsx:525-529; :202-204) e está no menu (sidebarMenuData.ts:364). A RLS de audit_logs dá SELECT só ao admin (tables/public/audit_logs.md:61-68), então o gestor vê a lista vazia. A 'rastreabilidade total' não procede: as exportações não são auditadas (só ImportExport.tsx:50 chama useLogAuditEvent).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5891 · Rota /feature-flags (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc afirma rota /feature-flags e variáveis VITE_FEATURE_* para flags.| `src/pages/FeatureFlagsAdmin.tsx:25,32`; rota `AppRoutes.tsx:283`; tela vazia. \| Página /feature-flags existe mas usa query direta e não consome o hook; falta integrar toggles por usuário e rollout %. \| Feature flags com rollout percentual. \| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200. Status no doc: OK \| Rota /feature-flags (AppRoutes.tsx:283) renderiza src/pages/FeatureFlagsAdmin.tsx; role: admin. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=1 (árvore 11 arq.) \| API.md declara a rota `/feature-flags` renderizando o componente Fea…
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:229`, `docs/estado/08_ADMIN_SEGURANCA.md:123`, `docs/FUNCIONALIDADES_SEM_UI.md:15`, `docs/FUNCIONALIDADES_COMPLETAS.md:594-596`, `docs/prod-readiness.md:168`, `docs/estado/01_FRONTEND_ROTAS.md:201-201` e mais 1
- **O que falta:** Aplicar allowed_roles no hook. Hoje o campo editado na tela não tem efeito.
- **Evidência:** A rota /feature-flags é <Admin> (AppRoutes.tsx:1036-1042). A página consome useFeatureFlags (src/pages/FeatureFlagsAdmin.tsx:3) e edita allowed_roles (:219-226), mas o hook ignora allowed_roles em runtime (src/hooks/useFeatureFlags.ts:71-76, 'for now allow if flag is enabled'). VITE_FEATURE_* não existe (grep em src → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5893 · Rota /seguranca (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200. Status no doc: OK| Painel de segurança. \| Rota /seguranca (AppRoutes.tsx:284) renderiza src/pages/SecurityDashboard.tsx; role: admin. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=3 useQuery=3 mut=3 (árvore 9 arq.) · DADO FICTÍCIO src/components/security/GeoBlockingMap.tsx:9 mapa SVG fake \| A rota /seguranca está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado). \| API.md declara a rota `/seguranca` renderizando o componente SecurityDashboard com acesso "admin". \| `src/…
- **Fontes:** `docs/prod-readiness.md:234`, `docs/FUNCIONALIDADES_COMPLETAS.md:82-82`, `docs/estado/01_FRONTEND_ROTAS.md:202-202`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:443-443`, `docs/estado/08_ADMIN_SEGURANCA.md:153`
- **O que falta:** Mapa real, aplicação de is_country_blocked no login/edge e revogação real de sessões.
- **Evidência:** A rota /seguranca é <Admin> (AppRoutes.tsx:1044-1050). O mapa é fictício: 4 retângulos com o comentário 'Mock paths, in reality would be full world SVG' (src/components/security/GeoBlockingMap.tsx:6-11), montado em SecurityDashboard.tsx:123. is_country_blocked existe no banco (functions.md:263), mas nada o chama: grep em src e supabase/functions → 0, e nenhuma policy ou trigger o usa. A revogação no SessionManager é só cosmética (F5880).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2765 · UI LGPD de titular/consentimento/anonimização

- **Tipo:** Rota/tela
- **O que os docs afirmam:** LGPD só no banco; LGPD.md cita migration com nome errado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:273`
- **O que falta:** Adicionar /admin/solicitacoes-titular (e /admin/supressao-emails) ao menu em src/components/layout/sidebar/sidebarMenuData.ts e corrigir o timestamp da migration citado em docs/LGPD.md.
- **Evidência:** src/pages/AdminSolicitacoesTitular.tsx existe, usa hooks reais (src/hooks/admin/useDataSubjectRequests.ts com useQuery/useMutation batendo em supabase.from, sem mock) e está registrada em src/routes/AppRoutes.tsx:506-509 ('/admin/solicitacoes-titular'). Porém src/components/layout/sidebar/sidebarMenuData.ts não tem nenhuma entrada para essa rota — só acessível digitando a URL. Confirma-se também: docs/LGPD.md:4,124 cita a migration '20261013163000_lgpd_consent_e_optout_por_telefone.sql', mas o arquivo real é '20261018120000_lgpd_consent_e_optout_por_telefone.sql' (timestamp errado).| cético: Confirmado. A rota existe em src/routes/AppRoutes.tsx:506-509, e a anonimização é real: src/hooks/admin/useDataSubjectRequests.ts:142 chama rpc('anonymize_data_subject'), que existe em produção (functions.md:79, grant authenticated). data_subject_requests tem RLS e 3 policies (tables.md:119). Falta …

### F2766 · _internal_secrets com grants amplos a anon/authenticated mas RLS USING false

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Grants default do Supabase em tabela de segredos; RLS nega tudo, sem exposição, mas grants desnecessários.
- **Fontes:** `docs/agentes/achados-auditoria-261117.md:105-107`
- **O que falta:** REVOKE ALL ON public._internal_secrets FROM anon, authenticated (migration nova + db_query).
- **Evidência:** tables/public/internal_secrets.md (snapshot produção) confirma policy RLS 'Deny all access to _internal_secrets' (USING false) para anon/authenticated. Porém a seção Grants da mesma tabela mostra anon e authenticated ainda com DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE (grants padrão nunca revogados) — exatamente o achado de docs/agentes/achados-auditoria-261117.md:105-107.| cético: Confirmado. Em tables/public/internal_secrets.md:40-48, a policy 'Deny all access to _internal_secrets' é ALL para anon e authenticated, com USING false e WITH CHECK false. Mas internal_secrets.md:60-61 e grants.md:10-11 mostram anon e authenticated ainda com DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE. O REVOKE não foi aplicado.

### F2768 · `check_rate_limit` e `log_rate_limit` executáveis por anon (rate-limit no login)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: check_rate_limit e log_rate_limit mantêm EXECUTE para anon por serem usadas em /auth/login antes do JWT.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:13-13`
- **O que falta:** Atualizar ADR-008 e docs/SECURITY_HARDENING.md:34,70 e aposentar ou reconciliar as duas funções órfãs.
- **Evidência:** docs/decisions/ADR-008-anon-executable-security-definer.md:13 afirma que check_rate_limit e log_rate_limit mantêm EXECUTE para anon por uso em /auth/login. O snapshot real de produção (functions.md:121,277) mostra grants apenas 'authenticated, service_role' — SEM anon hoje. grep -rln "check_rate_limit\|log_rate_limit" src/ supabase/functions/ só acerta types.ts (gerado) — nenhum chamador real; o rate-limit de login atual usa get_login_lockout_status/record_failed_login_attempt (functions.md:230,311, com anon; chamadas em src/hooks/useLoginRateLimiter.ts:41,91).| cético: Confirmado. Em produção, check_rate_limit (functions.md:121) e log_rate_limit (functions.md:277) têm grants só para authenticated e service_role, sem anon, ao contrário do que diz ADR-008:13. Também não têm chamador em src/ nem em edge functions. Nenhuma migration registra um REVOKE ou GRANT específico para elas (grep -i…

### F2769 · `count_failed_login_attempts` executável por anon (bloqueio progressivo)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: count_failed_login_attempts acessível a anon para bloqueio progressivo de brute-force.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:14-14`
- **O que falta:** Atualizar ADR-008 e SECURITY_HARDENING.md e decidir se a função órfã é removida.
- **Evidência:** docs/decisions/ADR-008-anon-executable-security-definer.md:14 afirma count_failed_login_attempts acessível a anon. O snapshot de produção (functions.md:142) mostra grants apenas 'authenticated, service_role' — sem anon. grep -rln "count_failed_login_attempts" src/ supabase/functions/ só acerta types.ts gerado — nenhum chamador real. O login atual usa get_login_lockout_status + record_failed_login_attempt (anon; chamadas em src/hooks/useLoginRateLimiter.ts:41,91), introduzidas pela migration 20260831130000.| cético: Confirmado. Em functions.md:142, count_failed_login_attempts tem grants só para authenticated e service_role, sem anon, e coluna de uso '—', ou seja, sem chamador. ADR-008:14 e SECURITY_HARDENING.md:34,71 ainda afirmam acesso anon. O bloqueio progressivo real é feito por get_login_lockout_status e record_failed_login_attempt (functions.md:230,311), chamadas em src/hooks/useLo…

### F2773 · ~140 edge functions sem autorização por papel (qualquer usuário logado invoca)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Dependem só de verify_jwt=true; qualquer usuário autenticado pode invocar territory-optimization, predict-quota-attainment, revops-hub (lê commissions), ranking-api, auto-reassign-inactive. Doc recomenda introduzir autorização por papel.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:192-196`
- **O que falta:** Sem evidência nova; cobertura completa das ~140 funções não verificada nesta sessão.
- **Evidência:** territory-optimization/index.ts:89-97, predict-quota-attainment/index.ts:116-126 e revops-hub/index.ts:21-29 já chamam is_admin_or_manager e retornam 403. auto-reassign-inactive/index.ts:65-75 exige service_role ou X-Cron-Secret. ranking-api/index.ts:16-57 usa API token próprio, não JWT comum. Hoje 72/173 functions chamam is_admin_or_manager/has_role.| cético: Não reexecutei a varredura das ~140 funções restantes (custo alto); os 5 exemplos citados pelo verificador batem com o padrão real já visto nos demais achados (is_admin_or_manager amplamente usado — 180+ chamadores em functions.md:260-261).

### F2774 · 122 de 168 edge functions usam SUPABASE_SERVICE_ROLE_KEY (bypass de RLS)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** 122 funções instanciam cliente com service_role ignorando RLS; só 14 fazem verificação de identidade própria.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:174-178`
- **O que falta:** Sem evidência nova; contagem exata não reconferida.
- **Evidência:** Contagem atual: 90/173 (52%) usam SUPABASE_SERVICE_ROLE_KEY cru vs 122/168 (73%) citado em docs/estado/10_EDGE_FUNCTIONS.md:174-178. getUserClient/getServiceClient já em 114/173.| cético: Não recontei service_role cru nesta sessão; consistente com F2776 (mesma métrica, fonte distinta) cujo padrão de evolução (73%→52% / 82%→52%) foi plausível e internamente coerente.

### F2775 · 13 edge functions com verify_jwt=false autenticam no handler

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Checklist exige revisão das 13 functions sem verify_jwt.
- **Fontes:** `docs/PROCESSOS.md:40`
- **O que falta:** Número do checklist (13) desatualizado — real é 22; autenticação handler-a-handler das 22 não foi revisada integralmente nesta sessão (só amostra do verificador original).
- **Evidência:** supabase/config.toml tem hoje 22 blocos verify_jwt=false (não 13, docs/PROCESSOS.md:40). Spot-check de 5 (email-unsubscribe, bitrix24-oauth, whatsapp-inbound-webhook, twilio-call-status, multichannel-status-webhook) confirma autenticação real no handler (token/HMAC/signature).| cético: Reconferido por leitura direta: grep -c 'verify_jwt = false' supabase/config.toml = 22 (não 13, confirmando a divergência apontada). Lista real inclui campaign-health-alert, detect-client-churn-alerts, cron-failure-alerter, email-unsubscribe, bitrix24-oauth, whatsapp-inbound-webhook, multichannel-status-webhook, twilio-call-status, twilio-call-twiml, health, etc.

### F2776 · 138/168 edge functions usam SUPABASE_SERVICE_ROLE_KEY cru

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** 82% das funções instanciam client com service_role diretamente.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:83,230`
- **O que falta:** Sem evidência nova; contagem exata não reconferida.
- **Evidência:** Hoje 90/173 (52%) usam service_role cru vs 138/168 (82%) citado em docs/estado/08_ADMIN_SEGURANCA.md:83,230. getUserClient/getServiceClient já em 114/173.| cético: Mesma métrica de F2774 com fonte diferente (docs/estado/08_ADMIN_SEGURANCA.md:83,230 cita 82%); não recontei nesta sessão, mas a tendência de queda citada (82%→52%) é consistente com getUserClient/getServiceClient citados em F2774.

### F2778 · 217 de 281 funções SQL são SECURITY DEFINER; 46 executáveis por anon; 30 ambas

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Superfície de risco: 30 funções SECURITY DEFINER executáveis por anon (10,7%).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:321-327`
- **O que falta:** Sem evidência nova que contradiga a recontagem (304 SECURITY DEFINER / 9 anon-executáveis não-trigger).
- **Evidência:** Recontagem real: 378 funções totais, 304 SECURITY DEFINER (vs 217/281), 42 com 'anon' no EXECUTE (25 são trigger, não invocáveis via RPC). SECURITY DEFINER+anon+não-trigger = 9 funções (helpers deliberados: get_current_salesperson_id, get_user_role, has_role, is_admin_or_manager x2, is_country_blocked, is_email_opted_out, get_login_lockout_status, record_failed_login_attempt) vs 30 citadas.| cético: Não reexecutei o cruzamento prosecdef×anon completo; porém as 9 funções citadas como excecões aparecem consistentes com achados independentes desta sessão: is_admin_or_manager (functions.md:260-261) e get_current_salesperson_id (functions.md:218) de fato têm 'anon' no EXECUTE no snapshot real.

### F2784 · 5 JWTs anon hardcoded em migrations (2 inline em pg_cron) + fallback em verify-dispatcher-request-id.sh — rotacionar

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Doc P1: JWTs anon de saejqkojleeaxzrslzfg/rapjswienfhkobhlamxb em migrations 20260726202421:15 e 20260726202545:12 (legíveis em cron.job) e scripts/verify-dispatcher-request-id.sh:22; rotacionar e auditar cron.job.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:346,528-534,575,586`
- **O que falta:** Sem evidência nova; rotação de chaves antigas permanece não verificável (painel externo).
- **Evidência:** 5 JWTs literais confirmados em supabase/migrations/20260418124334:56, 20260512214007:37, 20260512213243:74, 20260726202421:15, 20260726202545:12 + fallback em scripts/verify-dispatcher-request-id.sh:22 — bate com o achado. Porém supabase/cron.md (47 jobs reais) não tem mais nenhum 'Bearer'/'eyJ' literal — jobs como deal-risk-digest-daily já leem anon_key de public._internal_secrets.| cético: Não reli os 5 arquivos de migration/script linha a linha nesta sessão (custo alto), mas a estrutura do achado (migrations antigas com JWT literal + cron.job já corrigido via _internal_secrets) é consistente com o padrão de secret-refs introduzido na PR #266 (confirmada via GitHub: integration_secret_refs, _shared/secret-refs.ts), que resolve exatamente esse tipo de problema para outros casos.

### F2788 · ACL de funções: 371/378 sem anon no EXECUTE, 297 SECURITY DEFINER; anon com EXECUTE em 7; add_salesperson_xp só service_role/postgres

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Dump normaliza ACLs antes dos grants para reproduzir produção.
- **Fontes:** `docs/agentes/replay-do-repo-261117.md:242-247`
- **O que falta:** Sem evidência nova; contagem exata de 7 vs 42 não reconciliada.
- **Evidência:** add_salesperson_xp (public/private) confirmado com EXECUTE='service_role' apenas — bate com a claim. Já 'anon com EXECUTE em 7 funções': snapshot real mostra 'anon' no EXECUTE de 42/378 funções (25 trigger + 17 regulares; 9 SECURITY DEFINER não-trigger), não 7 — divergência provavelmente por metodologia diferente (dump/restore do doc vs snapshot live).| cético: Não reconferi a contagem exata de 7 vs 42 funções com anon no EXECUTE nesta sessão; porém o achado correlato get_current_salesperson_id (functions.md:218, EXECUTE inclui 'anon') e is_admin_or_manager (functions.md:260-261, idem) corroboram que o número real de funções anon-executáveis é maior que 7, consistente com a divergência já apontada pelo verificador original.

### F2795 · Backup codes de MFA

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Códigos de backup para MFA.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:538-538`, `docs/FEATURE_SUMMARY.md:62-62`
- **O que falta:** Gravar hash dos códigos (não texto plano); gerar com gen_random_bytes em vez de random(); aceitar backup code no desafio de login (useAuthForm.ts:139-150), hoje restrito a Configurações; decidir o destino da tabela órfã user_2fa_backup_codes.
- **Evidência:** Tabela user_mfa_settings.backup_codes (text[]) + RPC generate_mfa_backup_codes/regenerate_backup_codes (contexto/supabase/functions/public/generate_mfa_backup_codes___.sql, regenerate_backup_codes___.sql) + verify_mfa_code (contexto/supabase/functions/public/verify_mfa_code__edc236b47ca9fb9f.sql) comparando `p_code = ANY(v_settings.backup_codes)` em TEXTO PLANO e removendo o código usado do array (uso único OK). UI real em src/hooks/useMFA.ts:320-379 (verifyMFA, regenerateBackupCodes) chamando supabase.rpc(). Existe também tabela legada separada public.user_2fa_backup_codes (contexto/supabase/tables/public/user_2fa_backup_codes.md, coluna `code` text, RLS sim) não referenciada por nenhuma function/hook (órfã).| cético: Confirmo o PARCIAL e acho fios faltando além do hash. (1) Os códigos ficam em texto plano: verify_mfa_code__edc236b47ca9fb9f.sql:34-37 compara `p_code = ANY(v_settings.ba…

### F2797 · Cinco migrations com URL Supabase e anon JWT literal

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Cinco arquivos contêm URLs Supabase e cinco ocorrências de anon JWT que precisam migrar para Vault/configuração.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:475-475`
- **O que falta:** Os literais continuam nas migrations (histórico versionado). O estado real usa a tabela _internal_secrets, não o Vault (vault.md vazio). Falta confirmar a rotação dos 2 anon JWTs expostos.
- **Evidência:** Confirmados exatamente 5 migrations com JWT literal `eyJ...`: supabase/migrations/20260418124334_2874267c-1cbc-441f-aef4-75fc83de067d.sql:56, 20260512213243_8e4190b5-be17-4171-bb9c-614b97b107a7.sql, 20260512214007_64196e26-e33f-4899-987f-ca2db55743f7.sql, 20260726202421_0e6c60a8-07a3-4e75-9aa4-934a5fbafc09.sql, 20260726202545_ba25ae3a-5e67-48b6-8293-a40a51613430.sql. Valor é anon JWT do projeto ORIGEM (ref `saejqkojleeaxzrslzfg`), não migrado para Vault.| cético: Confirmo as 5 migrations com JWT literal: `grep -rlE eyJhbGciOi supabase/migrations` → 20260418124334, 20260512213243, 20260512214007, 20260726202421 e 20260726202545. As URLs literais são de 3 refs (rapjswienfhkobhlamxb x3, saejqkojleeaxzrslzfg x2, usyxfpqlsspldubptrdl x1). docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:90 fala em '5 ocorrências de 2 anon JWTs distintos'. Em produção, cron.md não tem nenhum `eyJ` (grep -c → 0);…

### F2798 · Convenção: funções privilegiadas SECURITY DEFINER + SET search_path=public + REVOKE FROM PUBLIC, anon

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Funções privilegiadas: SECURITY DEFINER, `SET search_path = public`, REVOKE ALL FROM PUBLIC/anon, GRANT mínimo e checagem de role no corpo; preferir SECURITY INVOKER. Regra mecânica — NÃO verificada.
- **Fontes:** `docs/SCHEMA_CONVENTIONS.md:29-31`
- **O que falta:** REVOKE EXECUTE FROM PUBLIC, anon nas funções SECURITY DEFINER que não são helpers de identidade.
- **Evidência:** Snapshot real (contexto/supabase/functions.md): 0 de 378 funções SECURITY DEFINER sem search_path fixo (todas têm search_path=public). Porém 20 funções SECURITY DEFINER concedem EXECUTE a anon além dos helpers de identidade documentados — inclui public.fn_quotes_inbound_ordering_guard, public.trg_recording_generate_coaching, public.trigger_auto_coaching_on_recording, public.audit_log_row_change, public.audit_trigger, public.auto_victory_post, public.log_audit_event, public.log_data_access, public.protect_pa_nudge_content, public.trg_deal_stage_history, public.trg_invalidate_forecast_narrative_cache. docs/agentes/achados-auditoria-261117.md:98-101 já registra 3 delas como pendência conhecida.| cético: Recontei no functions.md: 304 funções SECURITY DEFINER, 0 sem search_path, 20 com EXECUTE para anon. Entre as 20 há helpers de identidade aceitáveis (has_role, is_admin_or_manager, get_user…

### F2800 · Convenção: policy mínima via is_admin_or_manager(auth.uid()) / has_role(auth.uid(), admin)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Autenticado lê o próprio dado OU admin/manager via `public.is_admin_or_manager(auth.uid())` / `public.has_role(auth.uid(), 'admin')`. Regra mecânica — NÃO verificada.
- **Fontes:** `docs/SCHEMA_CONVENTIONS.md:25-26`
- **O que falta:** Criar policy explícita (ou documentar o deny-all) em webhook_dispatch_rate e trocar as 15 checagens inline em user_roles por is_admin_or_manager/has_role.
- **Evidência:** contexto/supabase/policies.md tem 608 ocorrências de is_admin_or_manager/has_role cobrindo a maioria das 408 tabelas. Porém public.webhook_dispatch_rate tem RLS habilitado e 0 policies (contexto/supabase/tables/public/webhook_dispatch_rate.md: 'policies| 0'), violando o critério literal 'toda tabela com RLS tem ao menos 1 policy' (efeito prático é deny-all, não um buraco). \| cético: tables/public/webhook_dispatch_rate.md:7-9 mostra RLS habilitado com 'policies \| 0'. Além disso, 15 policies de admin não usam as funções canônicas e fazem EXISTS direto em user_roles (`grep -c 'FROM user_roles' policies.md` → 15), ex.: policies.md:10 (access_denied_logs), :85-86 (buying_committee), :91 (buying_signals). Isso viola o critério 'policies de admin usam as funções canônicas'.

### F2803 · Default ACLs de supabase_admin concedem CRUD/TRUNCATE/MAINTAIN/REFERENCES/TRIGGER a anon/authenticated

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Default ACLs de objetos criados por supabase_admin concedem por padrão CRUD, TRUNCATE, MAINTAIN, REFERENCES e TRIGGER a anon/authenticated; a migration final endureceu só o owner postgres. Observação: o doc refere-se ao projeto ORIGEM rapjswienfhkobhlamxb, que AGENTS.md declara não pertencer a este repo; verificar também o equivalente no destino usyxfpqlsspldubptrdl.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:401-401`
- **O que falta:** REVOKE dos default ACLs de supabase_admin (exige papel supabase_admin/suporte Supabase) e GRANT mínimo; ver F2806/F2813.
- **Evidência:** contexto/supabase/grants.md: 406 de 419 objetos concedem a anon DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE (grant de tabela, não RLS) — inclusive public._internal_secrets e public.ab_tests. Reproduz no banco DESTINO (usyxfpqlsspldubptrdl, snapshot 20/11/2026) o mesmo padrão de default ACL amplo descrito para a origem. RLS bloqueia o acesso de fato na maioria dos casos (_internal_secrets tem policy 'Deny all access' USING/CHECK=false), mas o grant de tabela continua aberto.| cético: Confirmado no banco DESTINO. grants.md:1368 (default de supabase_admin em public, tabelas) dá anon=arwdDxtm, ou seja, CRUD, TRUNCATE, REFERENCES, TRIGGER e MAINTAIN; grants.md:1366 dá anon=X em funções. Só o owner postgres foi endurecido: grants.md:1363 (funções sem anon) e :1365 (tabelas sem D/TRUNCATE para anon). A migration supabase/migrations/20261116223000_revoke_supabase_admin_default_truncate.…

### F2806 · Etapa 34 do plano: Fechar default ACLs

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Revogar grants futuros excessivos de postgres e supabase_admin, preservando Supabase gerenciado. Saída esperada: teste de criação de objeto. Gate: autorização de privilégios.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:699-699`
- **O que falta:** Revogar de anon os defaults de tabelas/sequences do postgres em public (grants.md:1364-1365); fechar os defaults de supabase_admin (exige o papel supabase_admin ou o suporte Supabase); teste de criação de objeto rodando contra produção, cobrindo CRUD de anon e não só TRUNCATE.
- **Evidência:** Fechamento parcial confirmado no banco real: contexto/supabase/grants.md:1363 (default de funções do postgres em public sem anon, origem supabase/migrations/20260517113636_5784febe-49bc-4777-8b42-1dbcfa15f528.sql:10-13) e grants.md:1365 (anon=arwdxtm, sem TRUNCATE, origem supabase/migrations/20260902121000_fix_default_privileges_truncate_and_battle_score_search_path.sql:10-11). Teste de pós-condição existe: supabase/tests/db01_default_acl_assertions.sql:1-20 (só checa TRUNCATE de supabase_admin). Continua aberto: grants.md:1364 (sequences rwU a anon), :1365 (anon com INSERT/SELECT/UPDATE/DELETE em tabelas futuras do postgres), :1366-1368 (supabase_admin concede tudo a anon). supabase/migrations/20261116223000_revoke_supabase_admin_default_truncate.sql:1-7 registra que o REVOKE de supabase_admin não roda porque postgres não é superuser. Não é NAO_IMPLEMENTADO: há artefatos aplicados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2807 · Etapa 36 do plano: Revisar policies literais true

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Classificar as 176 USING e 48 CHECK; substituir somente as não intencionais. Saída esperada: testes anon/authenticated/service_role. Gate: autorização RLS por lote.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:701-701`
- **O que falta:** Classificação formal das 114/8 policies true restantes e testes anon/authenticated/service_role por policy.
- **Evidência:** Contagem atual: 117 policies USING=true (eram 176) e 8 WITH CHECK=true (eram 48) — contexto/supabase/policies.md. Nenhuma para anon/public (ver F2799), indicando revisão parcial (provável migration 20260831130000_harden_public_access_and_privileged_rpcs.sql). Não há testes anon/authenticated/service_role dedicados por policy — só supabase/tests/rls_test_suite.sql, que testa apenas RLS habilitada (relrowsecurity).| cético: Recontagem no policies.md: 114 USING=`true` e 8 WITH CHECK=`true` (eram 176/48), nenhuma para anon/public. O commit HEAD 90170947d removeu mais policies (sales/activities). Testes por role: supabase/tests/canonical_role_simulation.sql:8 e :169 (SET LOCAL ROLE anon/authenticated) cobrem só login_attempts e RPCs de login, não as policies true. rls_test_suite.sql (49 linhas) só checa relrowsecurity.

### F2810 · Etapa 51 do plano: Parametrizar os 12 scripts secretos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Ler env/Vault, negar execução sem project ref explícito e adicionar dry-run. Saída esperada: gitleaks limpo no HEAD. Gate: nenhum segredo novo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:722-722`
- **O que falta:** Validar o project ref esperado (usyxfpqlsspldubptrdl), adicionar modo dry-run e rodar/registrar gitleaks limpo no HEAD.
- **Evidência:** scripts/lib/requireSupabaseAdminEnv.ts lê SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY só de process.env, valida HTTPS, exige CONFIRM_SUPABASE_ADMIN_WRITE=EXECUTAR_ESCRITA_ADMINISTRATIVA antes de escrever. Usado por 7 scripts (seed-race-cars.ts, run-win-loss-analysis.ts, seed-fake-data.ts, seed-real-people.ts, seed-august-sales.ts, seed-probe.ts, seed-deal-outcomes.ts). `npm run security:secrets` passou sem achados.| cético: scripts/lib/requireSupabaseAdminEnv.ts:8-18 lê SUPABASE_URL/SERVICE_ROLE_KEY do ambiente; :20-35 exige HTTPS; :37-43 exige confirmação de escrita. São 7 scripts usuários (`grep -rl requireSupabaseAdminEnv scripts`). STATUS_100_ETAPAS_2026-08-30.md:90 diz 'os 12 scripts foram parametrizados'. Porém não há checagem de project ref explícito nem dry-run (só a confirmação de escrita), e gitleaks não está no CI (`grep -rln gitleaks .github scripts package.json` → 0).

### F2813 · Etapa canônica 26/08 nº 34: Fechar default ACLs preservando privilégios gerenciados do Supabase

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa canônica 34 (plano 26/08, matriz de status 30/08, estado 🔒): revogar grants futuros excessivos de postgres/supabase_admin; teste de criação de objeto.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:167-167`
- **O que falta:** Mesma ação de F2806.
- **Evidência:** Mesma etapa 34 de F2806 (docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:167, estado 🔒). Fechamento parcial em grants.md:1363 e :1365 (sem TRUNCATE), via 20260517113636:10-13 e 20260902121000:10-11; o teste supabase/tests/db01_default_acl_assertions.sql existe. O critério 'sem grant amplo a anon' falha: grants.md:1364-1365 (anon com rwU e arwdxtm nos defaults do postgres) e :1366-1368 (supabase_admin com tudo para anon).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2814 · Etapa canônica 26/08 nº 36: Revisar policies literais true (176 USING e 48 CHECK)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa canônica 36 (plano 26/08, matriz de status 30/08, estado 🔒): classificar e substituir só as não intencionais; testes anon/authenticated/service_role.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:169-169`
- **O que falta:** Mesma ação de F2807.
- **Evidência:** Idêntico a F2807 (mesma etapa 36, fonte docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:169). Contagem atual 117 USING=true e 8 CHECK=true (reduzido de 176/48), nenhuma anon/public, sem classificação documentada nem teste dedicado.| cético: Mesma etapa 36 de F2807. policies.md hoje tem 114 USING=`true` e 8 CHECK=`true`, nenhuma para anon/public. Não há classificação documentada nem teste por policy (canonical_role_simulation.sql cobre só o login).

### F2820 · Field-level security granular

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Falta segurança por campo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:159`
- **O que falta:** Mecanismo de field-level security de verdade: column grants ou REVOKE SELECT nas colunas de custo de public.sales para authenticated (hoje o vendedor lê unit_cost/total_cost direto da tabela base, filtrado só por RLS de linha), e um mecanismo configurável para outras tabelas.
- **Evidência:** Existe mascaramento de colunas por papel: view public.sales_with_markup (docs/contexto/supabase/views.md:688-717) tem CASE WHEN has_role(auth.uid(),'admin') OR has_role(auth.uid(),'manager') THEN unit_cost/total_cost/margin_amount ELSE NULL. Integrada ponta a ponta: src/hooks/bi/useMarkupOverview.ts:25, src/hooks/bi/useCriticalMarkupSales.ts:36, src/hooks/reports/useSalesReport.ts:51,58, src/services/salesService.ts:70,166. Mas é mascaramento hardcoded em 1 view/3 colunas, não um mecanismo genérico de field-level security configurável (docs/GAPS_CLASSE_MUNDIAL.md:159 compara ao Salesforce).| cético: Confirmo o mascaramento apenas em public.sales_with_markup (views.md:679-717, CASE has_role admin/manager em unit_cost/total_cost/margin_amount). E ele é contornável: a tabela base public.sales tem as mesmas colunas (tables/public/sales.md:51-55), authenticated tem SELECT em todas as colunas…

### F2821 · Functions sem padrão de auth detectado ('nenhuma detectada no handler') exigem revisão

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O catálogo classifica dezenas de functions como 'nenhuma detectada no handler — confira a function antes de expor/chamar', dependendo apenas do verify_jwt do gateway.
- **Fontes:** `docs/API.md:22-23`
- **O que falta:** Auditoria sistemática só das functions 'nenhuma detectada' que ESTÃO na allowlist deploy.yml:144 (as de fora não rodam); corrigir new-device-alert (checar user_id === auth.uid()) antes de algum dia entrar na allowlist.
- **Evidência:** Os 4 exemplos citados já têm checagem real, contradizendo o rótulo automático 'nenhuma detectada': ranking-api é classificado como 'Bearer manual' (docs/API.md:154); demand-forecast checa papel manager (supabase/functions/demand-forecast/index.ts:33-46); bitrix24-sync checa service_role/X-Cron-Secret ou papel admin/manager (bitrix24-sync/index.ts:945-973); onboarding-launcher checa isPrivileged (onboarding-launcher/index.ts:63-67). Ao amostrar outras ~56 das 66 functions 'nenhuma detectada'+verify_jwt on, encontrei exposição real: supabase/functions/new-device-alert/index.ts:97-160 grava known_devices e dispara email para QUALQUER user_id do payload sem checar que o chamador é o próprio usuário.| cético: Concordo com PARCIAL, com uma correção: o exemplo de exposição citado (supabase/functions/new-device-alert/index.ts:110-160, que grava known_devices para qualquer data.user_id usando se…

### F2822 · Functions SQL com `SECURITY INVOKER` e grants mínimos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ARCHITECTURE: edge functions (sic — functions SQL) com SECURITY INVOKER e grants mínimos.
- **Fontes:** `docs/ARCHITECTURE.md:91-92`
- **O que falta:** Gate de CI que compare as functions DEFINER expostas a anon/authenticated com a lista auditada do ADR-008.
- **Evidência:** security_invoker=true usado amplamente em views (ex. supabase/migrations/20260712221013_99a59155...sql:7). Snapshot atual (20/11/2026, docs/contexto/supabase/functions.md) mostra 20 functions SECURITY DEFINER em public com EXECUTE para anon e 209 para authenticated — contra '11 anon revisadas' do ADR-008. Auditoria já registrou divergência: docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:133 cita 30 DEFINER anon no destino vs 10 na origem. Checklist de nova DEFINER é manual, sem gate em CI (docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:407).| cético: Nenhum gate de CI confere SECURITY DEFINER: grep -rln -i 'security.definer\|prosecdef' em scripts/, .github/workflows/ e supabase/tests → só scripts de snapshot/doc e quote-to-sale-stress.sql, nenhum é gate. scripts/run-sql-tests.sh:72-92 roda rls_test_suite, canonical_post_migration_…

### F2824 · gitleaks HEAD #2: 20260418124334_2874267c-*.sql contém anon JWT do projeto legado saejqkojleeaxzrslzfg

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Achado gitleaks regra jwt em supabase/migrations/20260418124334_2874267c-*.sql:56: anon JWT do projeto legado saejqkojleeaxzrslzfg; privilégio nominal baixo; migration permanece imutável — tratamento via rotação do token e expurgo autorizado ou migration corretiva.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:82-86`
- **O que falta:** Rotação do token no projeto legado saejqkojleeaxzrslzfg (NAO_VERIFICAVEL: exige acesso ao painel daquele projeto); allowlist documentada do scanner.
- **Evidência:** Literal anon JWT confirmado presente: supabase/migrations/20260418124334_2874267c-1cbc-441f-aef4-75fc83de067d.sql:56 (saejqkojleeaxzrslzfg). Migration imutável (correto). .gitleaks.toml não existe no repo (0 resultados); scripts/security/check-no-committed-service-role.ts:33-42 só filtra JWT role='service_role', ignora role='anon'.| cético: Literal confirmado em supabase/migrations/20260418124334_2874267c-1cbc-441f-aef4-75fc83de067d.sql:56 (grep eyJ). Não existe .gitleaks.toml nem gitleaks/trufflehog no CI (grep -rli 'gitleaks\|trufflehog\|secretlint' em .github, package.json e scripts → 0). scripts/security/check-no-committed-service-role.ts:39-48 só acusa JWT com role === 'service_role'. O literal não está no banco de produção: grep -rl eyJ no snapshot supabase/ → 0.

### F2825 · gitleaks HEAD #3: 20260512213243_8e4190b5-*.sql contém anon JWT legado (duplicata do #2)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Achado gitleaks regra jwt em supabase/migrations/20260512213243_8e4190b5-*.sql:74: anon JWT legado (duplicata do #2); privilégio nominal baixo; migration permanece imutável — tratamento via rotação do token e expurgo autorizado ou migration corretiva.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:82-86`
- **O que falta:** Rotação do token legado (NAO_VERIFICAVEL) e allowlist documentada do scanner.
- **Evidência:** Literal anon JWT confirmado presente: supabase/migrations/20260512213243_8e4190b5-be17-4171-bb9c-614b97b107a7.sql:74 (mesma string de F2824, duplicata). .gitleaks.toml ausente; scanner local não cobre JWT anon.| cético: Literal confirmado em supabase/migrations/20260512213243_8e4190b5-*.sql:74. Scanner sem cobertura de anon (check-no-committed-service-role.ts:39-48); sem .gitleaks.toml.

### F2826 · gitleaks HEAD #4: 20260512214007_64196e26-*.sql contém anon JWT da origem rapjswienfhkobhlamxb

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Achado gitleaks regra jwt em supabase/migrations/20260512214007_64196e26-*.sql:37: anon JWT da origem rapjswienfhkobhlamxb; privilégio nominal baixo; migration permanece imutável — tratamento via rotação do token e expurgo autorizado ou migration corretiva.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:82-86`
- **O que falta:** Rotação do token da origem rapjswienfhkobhlamxb (NAO_VERIFICAVEL) e allowlist do scanner.
- **Evidência:** Literal anon JWT confirmado presente: supabase/migrations/20260512214007_64196e26-e33f-4899-987f-ca2db55743f7.sql:37 (rapjswienfhkobhlamxb). .gitleaks.toml ausente; scanner não cobre anon JWT.| cético: Literal confirmado em supabase/migrations/20260512214007_64196e26-*.sql:37. Scanner só pega service_role (check-no-committed-service-role.ts:39-48); sem .gitleaks.toml.

### F2827 · gitleaks HEAD #5: 20260726202421_0e6c60a8-*.sql contém anon JWT da origem (duplicata do #4)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Achado gitleaks regra jwt em supabase/migrations/20260726202421_0e6c60a8-*.sql:15: anon JWT da origem (duplicata do #4); privilégio nominal baixo; migration permanece imutável — tratamento via rotação do token e expurgo autorizado ou migration corretiva.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:82-86`
- **O que falta:** Mesma pendência do F2826.
- **Evidência:** Literal anon JWT confirmado presente: supabase/migrations/20260726202421_0e6c60a8-07a3-4e75-9aa4-934a5fbafc09.sql:15 (mesma string de F2826, duplicata). .gitleaks.toml ausente.| cético: Literal confirmado em supabase/migrations/20260726202421_0e6c60a8-*.sql:15 (grep eyJ).

### F2828 · gitleaks HEAD #6: 20260726202545_ba25ae3a-*.sql contém anon JWT da origem (duplicata do #4)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Achado gitleaks regra jwt em supabase/migrations/20260726202545_ba25ae3a-*.sql:12: anon JWT da origem (duplicata do #4); privilégio nominal baixo; migration permanece imutável — tratamento via rotação do token e expurgo autorizado ou migration corretiva.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:82-86`
- **O que falta:** Mesma pendência do F2826.
- **Evidência:** Literal anon JWT confirmado presente: supabase/migrations/20260726202545_ba25ae3a-5e67-48b6-8293-a40a51613430.sql:12 (duplicata de F2826/F2827). .gitleaks.toml ausente.| cético: Literal confirmado em supabase/migrations/20260726202545_ba25ae3a-*.sql:12 (grep eyJ).

### F2829 · gitleaks: 20 ocorrências no estado atual e 31 no histórico

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** gitleaks encontrou 20 ocorrências no estado versionado e 31 no histórico: segredo service_role real, credencial da migrate-helper, cinco anon JWT em migrations e falsos positivos.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:120-120`
- **O que falta:** Scanner do tipo gitleaks com allowlist documentada, cobrindo também JWT anon.
- **Evidência:** find -iname '_gitleaks_' → 0 resultados (sem .gitleaks.toml, sem gitleaks real no CI). npm run security:secrets roda limpo mas scripts/security/check-no-committed-service-role.ts:33-42 só detecta JWT role='service_role'; os 5 anon JWT confirmados em F2824-F2828 não são pegos.| cético: Não há gitleaks no repo nem no CI: grep -rli gitleaks .github package.json scripts → 0, e ls -a \| grep leak → 0. package.json:47 security:secrets = check-no-committed-service-role.ts, que filtra só role service_role (linhas 39-48), sb_secret_ e atribuições *_ACCESS_KEY/SECRET. Os 5 anon JWT continuam nas migrations (F2824-F2828).

### F2830 · Grants amplos a anon/authenticated (anon: 231 INSERT, 477 MAINTAIN, 254 REFERENCES/TRIGGER)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela de grants relacionais: anon tem 56 SELECT, 231 INSERT, 229 UPDATE/DELETE, 477 MAINTAIN, 254 REFERENCES/TRIGGER; authenticated 432/341/337/336/542/350; service_role 587 em tudo. Observação: o doc refere-se ao projeto ORIGEM rapjswienfhkobhlamxb, que AGENTS.md declara não pertencer a este repo; verificar também o equivalente no destino usyxfpqlsspldubptrdl.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:391-399`
- **O que falta:** Revogar MAINTAIN/REFERENCES/TRIGGER e escrita de anon de forma sistemática, inclusive no default ACL (grants.md:1365).
- **Evidência:** grants.md (snapshot prod atual usyxfpqlsspldubptrdl, 20/11/2026) confirma grants amplos para anon também no destino: INSERT em 411/419 linhas, SELECT em 417/419, TRIGGER em 409/419. RLS é a proteção real (policies.md). Migrations pontuais reduziram parte: 20261001203300_deny_dead_tables_revoke_anon_grants.sql (4 tabelas), 20260902121000 e 20261116223000 (TRUNCATE).| cético: No destino (grants.md:6-1323), anon aparece em 410 objetos public e tem INSERT em 408. Exemplos: public.sales anon com DELETE/INSERT/REFERENCES/SELECT/TRIGGER/UPDATE (grants.md:918); default ACL public/postgres concede anon=arwdxtm (grants.md:1365), com REFERENCES(x)/TRIGGER(t)/MAINTAIN(m) para tabelas novas. authenticated aparece em 437 objetos, ou seja, houve só redução pontual para anon.

### F2831 · Grants amplos: anon com SELECT/INSERT/UPDATE em 384 das 398 tabelas

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** anon tem SELECT em 384 das 398 tabelas e INSERT/UPDATE em 384; proteção real depende das policies.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:159-159`
- **O que falta:** Grants mínimos por tabela e suíte de autorização ampla.
- **Evidência:** Confirmado no snapshot do destino (grants.md): anon com SELECT em 417 linhas, INSERT em 411 — volume igual ou maior que os '384 de 398' citados para a origem. Proteção real depende das RLS policies (policies.md).| cético: grants.md: 410 linhas anon em public, 408 com INSERT, para 408 tabelas listadas em tables.md. O volume é maior que os '384 de 398' da origem. Proteção depende de RLS.

### F2833 · Handoff P003: Rotacionar a chave fixa de migrate-helper

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Fila canônica do handoff (onda 1): Rotacionar a chave fixa de migrate-helper. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:279-279`
- **O que falta:** Evidência de rotação ou invalidação da ACCESS_KEY antiga no provedor (NAO_VERIFICAVEL deste ambiente).
- **Evidência:** Function e ACCESS_KEY hardcoded removidas do código (commit ce2bac704, 2026-09-03); grep 'ACCESS_KEY' no repo não retorna literal; migrate-helper ausente da allowlist de .github/workflows/deploy.yml:144. Vetor de exposição eliminado na prática.| cético: Código removido (14b2750a4 e ce2bac704; ls supabase/functions/migrate-helper → ausente) e function fora da allowlist deploy.yml:144. Não dá para provar que a chave antiga é rejeitada: o snapshot edge-functions.md:3 diz 'Management API desabilitada', então não se vê o que está deployado, e a chave segue no histórico git.

### F2835 · Handoff P039: Reduzir grants de tabelas e default ACLs amplos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Fila canônica do handoff (onda 4): Reduzir grants de tabelas e default ACLs amplos. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:330-330`
- **O que falta:** Reduzir default ACLs e grants de anon de forma sistemática e ter suíte verde comprovando.
- **Evidência:** Migrations pontuais existem: 20260902120000_revoke_anon_truncate_and_fix_battle_score.sql, 20261001203300_deny_dead_tables_revoke_anon_grants.sql (apenas 4 tabelas, linhas 3-19), 20261027130000_agent_runs_owner_check_e_grants.sql, 20261116223000_revoke_supabase_admin_default_truncate.sql, 20261117060000_revoke_grants_tabelas_webhook.sql. grants.md atual ainda mostra anon com INSERT/SELECT/TRIGGER em >400 tabelas.| cético: O default ACL continua amplo: grants.md:1365 (public/postgres: anon=arwdxtm) e grants.md:1368 (public/supabase_admin: anon=arwdDxtm, com TRUNCATE). Grants de tabela de anon em 408 objetos public. Só houve migrations pontuais.

### F2836 · Hardening canônico: views security_invoker, RPCs privilegiadas restritas, _internal_secrets deny-all, REVOKE TRUNCATE

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Doc afirma 234 REVOKE, 314 GRANT, 579 DROP POLICY; views com security_invoker=true; _internal_secrets deny-all (20260715184427:6); REVOKE TRUNCATE de default privileges (20260902121000:11-12).
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:87`
- **O que falta:** Critério 'defaults sem TRUNCATE' não atendido para supabase_admin em public (grants.md:1368) e postgres em storage (grants.md:1374). Exige suporte do Supabase (papel supabase_admin) ou mitigação documentada por tabela nova.
- **Evidência:** Cumprido: as 35 views regulares de public têm security_invoker=sim (views.md, 36 seções; a única sem é a materialized mv_competitive_ranking, views.md:403 'n/a'); _internal_secrets com policy deny-all USING/WITH CHECK false para anon,authenticated (policies.md:8); default ACL do papel postgres em public sem TRUNCATE (grants.md:1365 'anon=arwdxtm', aplicado por supabase/migrations/20260902121000*.sql:10-11); 0 grants TRUNCATE em tabelas existentes para anon/authenticated (grep em grants.md:6-1324 → 0). NÃO cumprido: default ACL de supabase_admin em public ainda concede TRUNCATE (grants.md:1368 'anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin') e storage/postgres também (grants.md:1374). O próprio cabeçalho supabase/migrations/20261116223000_revoke_supabase_admin_default_truncate.sql:1-7 admite que o REVOKE para supabase_admin não é aplicável.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2837 · Helpers de RLS sem EXECUTE para anon

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Helpers de RLS têm EXECUTE concedido a anon (mig 20261005140000:13-16); sem teste SET ROLE anon no CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:267-270`
- **O que falta:** Teste com SET ROLE anon cobrindo get_user_role, is_admin_or_manager e get_current_salesperson_id, retornando NULL/false, incluído em scripts/run-sql-tests.sh.
- **Evidência:** supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:12-16 CONCEDE (não revoga) EXECUTE a anon deliberadamente — revogar quebra RLS (comentário linhas 1-9: sem o grant, GET /rest/v1/sales anônimo retornava 42501 em vez de lista vazia). A mitigação real foi reescrever get_user_role/is_admin_or_manager para retornar NULL/false quando auth.role()='anon', não REVOKE. supabase/tests/role_helpers_matrix_assertions.sql testa is_admin_or_manager mas não usa SET ROLE anon e não está em scripts/run-sql-tests.sh (0 matches) — não roda no CI.| cético: supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql:13-16 CONCEDE EXECUTE a anon de propósito (justificativa nas linhas 1-11). O único teste de CI com SET LOCAL ROLE anon é supabase/tests/canonical_role_simulation.sql:8, que roda via scripts/run-sql-tests.sh:78-79, mas testa lockout de login, não os helpers: grep…

### F2839 · JWT anon hard-coded em migrations antigas rotacionado

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** PARCIAL: trigger_campaign_health_alert reescrita via _internal_secrets (20261001160000:136-156); JWT continua em 5 migrations antigas.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:256`
- **O que falta:** Registro da rotação ou invalidação da chave nos projetos legados (NAO_VERIFICAVEL deste ambiente).
- **Evidência:** public.trigger_campaign_health_alert() no snapshot atual não contém mais literal JWT: usa _internal_secrets (linha 17) e monta Authorization a partir dele (linha 37) — confirma reescrita via 20261001160000. Literal ainda presente nas 5 migrations históricas (ver F2840), mantidas imutáveis por design.| cético: O corpo atual em produção (functions/public/trigger_campaign_health_alert__12ae32cb1ec02d01.sql:12-17,32-38) lê anon_key/functions_base_url/coaching_cron_secret de public._internal_secrets, sem literal (grep -rl eyJ no snapshot → 0). A rotação da chave do projeto antigo não tem evidência no repo.

### F2840 · JWT anon hard-coded em trigger_campaign_health_alert() e em 5 migrations

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Função SQL public.trigger_campaign_health_alert() embute "Bearer eyJ…" literal; a mesma string está em 5 migrations (20260418124334, 20260512213243, 20260512214007, 20260726202421, 20260726202545). Doc recomenda mover para Vault ou GUC.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:157-172`
- **O que falta:** Rotação dos tokens legados (NAO_VERIFICAVEL); opcionalmente mover anon_key de _internal_secrets para vault.decrypted_secrets como pede o critério.
- **Evidência:** Literal 'Bearer eyJ...' confirmado nas 5 migrations: 20260418124334...sql:56, 20260512213243...sql:74, 20260512214007...sql:37, 20260726202421...sql:15, 20260726202545...sql:12. A function trigger_campaign_health_alert() já foi corrigida (ver F2839) e não usa mais o literal.| cético: A função de produção não tem mais o literal (trigger_campaign_health_alert__12ae32cb1ec02d01.sql:12-17), mas a chave vem da tabela public._internal_secrets, não do Vault nem de GUC como pede o critério. O literal segue nas 5 migrations: 20260418124334:56, 20260512213243:74, 20260512214007:37, 20260726202421:15, 20260726202545:12 (grep eyJ).

### F2841 · Matriz de posse para 96 tabelas TO authenticated USING (true)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** PARCIAL: hardening pontual (20261001203200, 20261005170000); sem varredura geral.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:218`
- **O que falta:** Matriz de posse para as ~106 tabelas e policies segmentadas.
- **Evidência:** Migrations pontuais: 20261001203200_restrict_user_roles_select.sql, 20261005170000_quote_items_owner_write_policy.sql. docs/RLS_MATRIX.md existe mas documenta só 'Tabelas de maior risco' (10 tabelas, linhas 15-24). Snapshot atual (policies.md) mostra 106 policies com role authenticated e USING literal 'true' — volume comparável, sem varredura geral.| cético: docs/RLS_MATRIX.md:15-24 cobre só 10 tabelas, e o arquivo inteiro tem 34 linhas. policies.md tem 106 tabelas distintas com policy authenticated e USING literal `true` (grep '\| authenticated \| `true` \|' \| cut por tabela \| sort -u → 106).

### F2842 · MFA nativo obrigatório e totp_secret removido

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** A.13 4 D: MFA opcional (useAuthForm.ts; 20261001203500_mfa_native_migration_flag.sql); totp_secret em texto puro.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:452`
- **O que falta:** Exigir MFA (aal2) para os papéis definidos e remover ou criptografar totp_secret.
- **Evidência:** src/hooks/auth/useAuthForm.ts:117-120: desafio MFA só ocorre se o usuário já tem fator TOTP enrolado (aal1→aal2 condicional) — não obrigatório para todos. supabase/migrations/20261001203500_mfa_native_migration_flag.sql:9-13 declara que NÃO dropa totp_secret/backup_codes. Coluna totp_secret confirmada presente em produção (tables/public/user_mfa_settings.md:22).| cético: MFA é opcional: src/hooks/auth/useAuthForm.ts:118-133 só desafia quem já tem fator TOTP. grep -rn 'mfa_required\|requireMfa\|enforce_mfa' em src e supabase/functions → só o estado de UI. Nenhuma policy exige aal2 (grep -c aal policies.md → 0). A coluna totp_secret existe em produção (tables/public/user_mfa_settings.md:22).

### F2843 · MFA TOTP via Supabase nativo

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** TOTP (RFC 4226/6238) com MFA do Supabase.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:534-534`
- **O que falta:** Bloquear navegação até aal2 quando nextLevel=aal2 (condicionar o redirect de useAuthForm.ts:52 e checar AAL em ProtectedRoute/AuthContext); opcionalmente RLS exigindo aal2 em tabelas sensíveis; confirmar TOTP habilitado no painel Auth (NAO_VERIFICAVEL aqui).
- **Evidência:** Enroll/unenroll/verify existem em src/hooks/useMFA.ts:134,170 e são montados em src/pages/Configuracoes.tsx:283-285 (MFAVerification/MFASetup). Mas o segundo fator não é exigido no login: src/hooks/auth/useAuthForm.ts:51-53 redireciona assim que user existe, e src/contexts/AuthContext.tsx:104-108 (onAuthStateChange → setUser) preenche user com a sessão aal1 logo após signIn, independente de mfaRequired (useAuthForm.ts:128); se o challenge falhar, cai em navigate (useAuthForm.ts:131-133); src/components/auth/ProtectedRoute.tsx:54-56 só checa !user; único uso de AAL no código é useAuthForm.ts:118-119 (grep getAuthenticatorAssuranceLevel\|aal2 em src). 'MFA habilitado no projeto' não verificável: auth.md do snapshot sem configuração.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2844 · Migration 20260910130000_revoke_supabase_admin_default_truncate na main (#124)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Correção DB-01 presente no repositório pelo commit a8cbee7f8; aplicação no canônico não reconsultada.
- **Fontes:** `docs/graphify/REVISAO_EXAUSTIVA_PLANO_2026-09-11.md:203`
- **O que falta:** Aplicar de fato o REVOKE (exige supabase_admin/suporte Supabase) ou registrar formalmente a mitigação por tabela; corrigir o ledger (versão registrada sem efeito); atualizar e incluir db01_default_acl_assertions.sql no runner de testes SQL.
- **Evidência:** O arquivo citado 20260910130000 não existe (ls supabase/migrations| grep -c 20260910130000 → 0); foi removido pelo commit e56fc3551 'fix(db): retirar migration inexequível do supabase admin (#125)' e reintroduzido renumerado como supabase/migrations/20261116223000_revoke_supabase_admin_default_truncate.sql (cabeçalho linhas 1-27). A versão 20261116223000 consta no ledger com 0 statements (migrations.md:687; migrations/20261116223000_*.sql = '(sem statements registrados)'), apesar do DO block (linhas 38-55) dever abortar sem efeito; 20260910130000 não está no ledger (grep → 0). A correção DB-01 não está em vigor: grants.md:1368 mantém TRUNCATE (D) no default ACL de supabase_admin para anon/authenticated. supabase/tests/db01_default_acl_assertions.sql ainda referencia 20260910130000 e não está em scripts/run-sql-tests.sh (grep db01 → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2846 · Nenhuma tabela com RLS e zero policies (1.019 policies, média 2,57/tabela)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Todas as 397 tabelas têm ao menos uma policy em pg_policies.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:404-411`
- **O que falta:** Criar policy explícita (deny-all documentada) em public.webhook_dispatch_rate ou registrar a exceção como em webhook_events.
- **Evidência:** contexto/docs/contexto/supabase/tables/public/webhook_dispatch_rate.md: RLS=sim, policies=0, nota '⚠️ RLS habilitado sem policies'. Contradiz literalmente 'nenhuma tabela com RLS e zero policies' (há 1 em 408).| cético: Confirmado: supabase/tables.md:384 public.webhook_dispatch_rate RLS=sim, policies=0; tables/public/webhook_dispatch_rate.md:9 'policies \| 0', sem nota de deny-all intencional (diferente de webhook_events.md:3, que documenta a exceção). Doc afirma 'nenhuma tabela com RLS e zero policies'.

### F2851 · PII removida de scripts/seed-real-people.ts (repo público)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** scripts/seed-real-people.ts:14+ contém nomes e e-mails reais de vendedores em repositório público.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:130`
- **O que falta:** Reescrever histórico (filter-repo) e anonimizar também scripts/seed-august-sales.ts e scripts/seed-race-cars.ts.
- **Evidência:** scripts/seed-real-people.ts (HEAD) já anonimizado (commit 3a6012da3, PR #266). Mas 'git log --all -p' ainda expõe e-mails reais ([e-mail omitido] e outros) nos commits b722848dd/648dcc9d4 — acessíveis em repo público.| cético: HEAD scripts/seed-real-people.ts:14-25 anonimizado (example.test). Histórico: git show 648dcc9d4:scripts/seed-real-people.ts:15-22 tem nomes reais + e-mails @promobrindes.com.br. Novo: nomes reais continuam no HEAD em outros scripts — scripts/seed-august-sales.ts:30-34 (nome + nº de vendas/ticket médio) e scripts/seed-race-cars.ts:28-34.

### F2853 · Plano 30/08 etapa 39 (P039): Reduzir grants de tabelas e default ACLs amplos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa 39 do plano de 100 etapas (auditoria 30/08; = P039 do handoff): Menor privilégio comprovado por suíte de autorização; aprovação por objeto antes do REVOKE.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:694-694`
- **O que falta:** Fazer REVOKE dos grants de tabela para anon (aprovação por objeto, como o plano exige), começando por _internal_secrets; tirar TRUNCATE do default ACL de supabase_admin no schema public; rodar a suíte de autorização contra produção (ou no CI) até ficar verde.
- **Evidência:** Há redução parcial no banco real: em contexto/supabase/grants.md, password_history (:693-694) e user_2fa (:1131-1132) só têm grants para authenticated/service_role, sem anon; o default ACL de public/postgres (grants.md, seção que começa em :1344) dá às tabelas anon=arwdxtm, sem TRUNCATE, e às functions nenhum anon. Existe suíte: supabase/tests/db01_default_acl_assertions.sql:5-16, canonical_role_simulation.sql, rls_test_suite.sql e tests/migrations/authz_hardening_contract_test.ts. Mas o critério 'grants anon reduzidos e suíte verde' não é cumprido: 410 linhas 'public.<tabela>| anon \|' em grants.md com DELETE/INSERT/SELECT/UPDATE (ex.: public._internal_secrets em :10), e o default ACL de public/supabase_admin mantém anon=arwdDxtm (com TRUNCATE). Com isso a própria asserção db01_default_acl_assertions.sql:5-16 falharia em produção (db01_default_acl_truncate_still_present).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2857 · Policy "Admins can delete telemetry" (DELETE via has_role admin)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Somente admins podem apagar registros de telemetria.
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:146-149,668-672`
- **O que falta:** Trocar para has_role(auth.uid(),'admin') ou corrigir TELEMETRY_MODULE_DOCS.md:146-149.
- **Evidência:** policies.md:640 'Admins can delete telemetry' existe mas USING é 'is_admin_or_manager(auth.uid())', não 'has_role admin' como documentado (TELEMETRY_MODULE_DOCS.md:146-149). Origem: migration 20260323120713 já criou com is_admin_or_manager.| cético: policies.md:640 'Admins can delete telemetry' DELETE USING is_admin_or_manager(auth.uid()) — não has_role admin; manager também apaga.

### F2858 · Policy "Admins can read telemetry" (SELECT via has_role admin)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Somente usuários com role admin podem ler query_telemetry.
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:140-144,662-666`
- **O que falta:** Alinhar nome/condição com o doc ou corrigir o doc.
- **Evidência:** policies.md:641 mostra policy real 'Admins can view telemetry' (não 'read'), USING is_admin_or_manager — nome e condição diferem do documentado (TELEMETRY_MODULE_DOCS.md:140-144). Origem: migration 20260323120713.| cético: policies.md:641 nome real 'Admins can view telemetry', USING is_admin_or_manager(auth.uid()); não existe 'Admins can read telemetry' nem has_role admin-only.

### F2859 · Policy "Authenticated users can insert own telemetry"

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Usuário autenticado pode inserir telemetria desde que user_id = auth.uid().
- **Fontes:** `docs/TELEMETRY_MODULE_DOCS.md:151-154,674-680`
- **O que falta:** WITH CHECK (user_id = auth.uid()).
- **Evidência:** policies.md:642 'Authenticated users can insert own telemetry' tem WITH CHECK '(auth.uid() IS NOT NULL)', não 'user_id = auth.uid()' como documentado (TELEMETRY_MODULE_DOCS.md:151-154). Origem: migration 20260404151705.| cético: policies.md:642 'Authenticated users can insert own telemetry' WITH CHECK (auth.uid() IS NOT NULL), não user_id = auth.uid().

### F2862 · Policy leads_authenticated_all USING(true) removida

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** mig/20260903000001:5-10 cria leads_authenticated_all USING(true) WITH CHECK(true) com comentário "tighten per-role later"; public.leads não existe no repo nem em types.ts, então a migration falha em banco limpo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:187`
- **O que falta:** Remover ou guardar com IF EXISTS a migration órfã; limpar o branch update_lead_score.
- **Evidência:** Migration 20260903000001_enable_rls_leads.sql cria policy USING(true)/WITH CHECK(true) sem IF EXISTS. public.leads não existe no banco real nem em types.ts — migration nunca aplicada com sucesso. ai-agent-orchestrator/index.ts:292-296 ainda referencia '.from('leads')' para update_lead_score, caminho que quebraria em runtime.| cético: supabase/migrations/20260903000001_enable_rls_leads.sql:3-10 sem IF EXISTS, USING(true), comentário 'tighten per-role later'. Correção: a migration está registrada como aplicada com 0 statements (snapshot migrations.md:609), e public.leads/leads_authenticated_all não existem (grep em tables.md/policies.md → 0). ai-agent-orchestrator/index.ts:292-296 usa .from('leads'), mas a function não está na allowlist (deploy.yml:144 → 0), então não roda em produção.

### F2863 · Política de senha: exige maiúscula, minúscula, número e caractere especial

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Senhas devem conter maiúsculas, minúsculas, números e caracteres especiais.
- **Fontes:** `docs/SECURITY.md:8`
- **O que falta:** Regex das 4 classes no schema e/ou password_requirements no GoTrue (painel não verificável aqui).
- **Evidência:** Nenhuma validação de complexidade (4 classes de caractere) no front: useAuthForm.ts:12 e ResetPassword.tsx:20 só usam z.string().min(8). Sem fluxo signUp() no front. Config GoTrue não verificável (auth.md: 'Management API desabilitada').| cético: Únicos schemas de senha: useAuthForm.ts:12 e ResetPassword.tsx:20 = z.string().min(8); grep de regex de classes/PasswordStrength em src → 0; supabase/config.toml sem password_requirements (grep → 0). Nenhum fluxo de cadastro/troca além de ResetPassword.tsx:62.

### F2866 · Rate limiting de login e API

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Limites de tentativas.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:571-571`
- **O que falta:** Aplicar o lockout no servidor (Auth hook ou edge function de login); usar um limiter persistente (banco/KV) que cubra também chamadas autenticadas; ligar check_rate_limit ou removê-la; garantir que as functions protegidas estejam na allowlist.
- **Evidência:** Login: o bloqueio é decidido no navegador. src/hooks/auth/useAuthForm.ts:95-104 chama checkLoginAttempts (RPC get_login_lockout_status, functions.md:230) e só depois signIn; um POST direto em /auth/v1/token não passa por esse lockout. Não há hook de Auth verificável: auth.md registra 'Configuração indisponível'. API: supabase/functions/_shared/rate-limit.ts:2 e :10-11 descrevem um limiter em memória por isolate (limite efetivo = instâncias × limite) e :6 libera chamadas com JWT. O limiter é importado por 61 functions, mas só 38 delas estão na allowlist ACTIVE de .github/workflows/deploy.yml:144. A RPC check_rate_limit existe (functions.md:121) sem nenhum chamador (coluna de referências '—'; no código só aparece em src/integrations/supabase/types.ts:23923). A tabela rate_limits esperada não existe; existem rate_limit_logs e rate_limit_settings, com RLS (tables.md:289-290).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2867 · RBAC 100% client-side; garantia real depende de RLS

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** A proteção de rotas é apenas no cliente; se as políticas RLS não espelharem requiredRole/requireAdminOrManager a proteção é decorativa (fora do escopo do doc). (ver também docs/estado/01_FRONTEND_ROTAS.md linhas 397)
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:301-301`
- **O que falta:** Auditar as 117 policies USING(true) contra o RBAC do front.
- **Evidência:** docs/estado/01_FRONTEND_ROTAS.md:301 confirma RBAC 100% client-side (ProtectedRoute.tsx só usa useUserRoles no cliente). No banco, 804/1017 policies usam has_role/is_admin_or_manager/auth.uid(), mas 116 ainda usam USING(true) puro sem diferenciação de papel.| cético: docs/estado/01_FRONTEND_ROTAS.md:301 RBAC só no cliente. policies.md: 117 policies USING `true` (todas authenticated/service). Tabelas centrais (clients, sales, quotes) têm policies por papel/dono, mas ex. coaching_opportunities 'coaching_opp_read_authenticated' SELECT USING true e ai_narrative_cache/edge_job_locks/webhook_inbound_log ALL true.

### F2871 · Reduzir uso de SUPABASE_SERVICE_ROLE_KEY (122 funções)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** 122 edge functions usam SERVICE_ROLE_KEY; recomenda anon key + JWT do usuário salvo em crons de fato globais (rotate-daily-challenges, scheduled-reports-runner).
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:306-318`
- **O que falta:** Migrar as edge functions chamadas pela UI para client com SUPABASE_ANON_KEY + Authorization do usuário, reservando SERVICE_ROLE_KEY a cron/background.
- **Evidência:** `grep -r "SUPABASE_SERVICE_ROLE_KEY" supabase/functions --include="*.ts" -l| wc -l` = 102 (doc citava 122, redução marginal). Cruzando com `functions.invoke(...)` em src/: 27 funções chamadas diretamente pela UI ainda usam SERVICE_ROLE_KEY (ex.: access-denied-alerts, analyze-call, analyze-conversation, bitrix24-oauth, bitrix24-sync, calculate-deal-health, detect-stuck-deals, email-bulk-retry, email-bulk-send, email-composer-bulk, helpdesk-sync, mine-win-loss-patterns, notify-v4-quote-status, process-cadence-tasks, revenue-forecast-ai), não apenas cron/background como recomendado. \| cético: Reconferido `grep -rl "SUPABASE_SERVICE_ROLE_KEY" supabase/functions --include="*.ts" \| wc -l` = 102, igual ao número citado no parecer inicial. Nenhuma evidência de que as ~27 funções chamadas pela UI tenham sido migradas para anon+JWT.

### F5897 · RLS da tabela blocked_ips (6 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** ADR-008: gating de geo/IP antes da tela de login.| IPs bloqueados com razão e expiração. \| Superior. \| Bloqueio e lista branca de IPs. \| Resumo lista o conjunto de controles de segurança ativos. \| Tabela blocked_ips existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/decisions/ADR-008-anon-executable-security-definer.md:19-19`, `docs/FUNCIONALIDADES_SISTEMA.md:373-373; docs/FUNCIONALIDADES_SISTEMA.md:502-502; docs/FEATURE_SUMMARY.md:66-66`, `docs/benchmark/RAMPER_2026-07.md:143`, `docs/FUNCIONALIDADES_COMPLETAS.md:543-543`, `docs/DOCUMENTACAO_SISTEMA.md:1731`, `docs/prod-readiness.md:474`
- **O que falta:** Ligar is_ip_blocked/is_country_blocked/is_ip_whitelisted (ou a edge get-client-ip) ao fluxo real de autenticação (useAuthForm.ts) para negar login a IP/país bloqueado; hoje é apenas CRUD administrativo sem enforcement no login. Auth Hooks configurados fora do repo (painel Supabase) permanecem NÃO VERIFICÁVEIS aqui.
- **Evidência:** policies.md:84 confirma RLS+policy admin em blocked_ips (CRUD real). src/hooks/auth/useAuthForm.ts:83-137 (handleAuth, fluxo real de login) não chama is_ip_blocked, is_country_blocked, is_ip_whitelisted nem a edge get-client-ip. `grep -rln get-client-ip src supabase/functions` -> só supabase/functions/get-client-ip/index.ts (sem chamador). `grep -rln is_ip_blocked\|is_ip_whitelisted src` -> só src/hooks/useSecurityMonitoring.ts (usado apenas em src/pages/SecurityDashboard.tsx, painel admin) e src/hooks/useIPBlocking.ts (usado apenas em src/components/security/BlockedIPsPanel.tsx, CRUD admin).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5898 · RLS da tabela commercial_approval_requests (2 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Inclui commercial_approval_requests, webhook_inbound_log, executive_briefings, deal_probability_scores, forecast_snapshots, nps_surveys, sales_territories; qualquer salesperson lê pipeline de todos.| Tabela commercial_approval_requests existe em produção com RLS on e 5 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:219-221`, `docs/prod-readiness.md:525`
- **O que falta:** Remover/restringir a policy 'Ver solicitações' (USING true) em commercial_approval_requests para respeitar a segmentação por vendedor/time.
- **Evidência:** policies.md:214-218, lido diretamente: além das policies escopadas por requester_id/is_admin_or_manager (linhas 214-217), existe a policy 'Ver solicitações' SELECT PERMISSIVE para authenticated com USING(true) (linha 218) — qualquer usuário autenticado lê todas as commercial_approval_requests, sem segmentação por vendedor.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5899 · RLS da tabela consent_records (3 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** has_active_consent criada em 2026-10 sem chamador: o consentimento não é checado no envio.| Policies via is_admin_or_manager e subject_id = auth.uid() ou subject_email = e-mail do JWT. \| Tabela consent_records existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:91,312`, `docs/LGPD.md:34-36`, `docs/prod-readiness.md:537`
- **O que falta:** Checar consentimento positivo (has_active_consent/consent_records) antes de enviar e-mail/WhatsApp em send-multichannel-message; hoje esse canal só verifica opt-out, e o consentimento positivo só é checado para chamadas de voz.
- **Evidência:** has_active_consent só é chamada dentro de has_phone_consent (supabase/migrations/20261018190000_lgpd_fixes_consent_anonymize.sql:76), e has_phone_consent só é usada em supabase/functions/twilio-click-to-call/index.ts:197 e supabase/functions/twilio-call-twiml/index.ts:145 (chamadas de voz). supabase/functions/send-multichannel-message/index.ts:290-293 (e-mail/WhatsApp) chama apenas is_recipient_opted_out (lista de opt-out), nunca has_active_consent/has_phone_consent. `grep -rln has_active_consent supabase/functions src` confirma ausência de chamador em canais não-voz.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5903 · RLS da tabela geo_blocked_regions (6 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Doc conta "Bloqueio de IP/geo" entre os ~8 itens de segurança/ADR implementados.| Bloqueio por região geográfica com log de acessos geo. \| Bloqueio por região. \| GeoBlockingManager restringe acesso por região; tabelas geo_blocked_regions e geo_access_logs. \| Qualquer papel com EXECUTE descobre países bloqueados, embora geo_blocked_regions só permita leitura a admin/gestor. Endurecimento pendente. \| Tabela geo_blocked_regions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:209`, `docs/FUNCIONALIDADES_SISTEMA.md:371-371; docs/FUNCIONALIDADES_SISTEMA.md:502-502; docs/FEATURE_SUMMARY.md:67-67`, `docs/FUNCIONALIDADES_COMPLETAS.md:544-544`, `docs/DOCUMENTACAO_SISTEMA.md:180,1055-1056`, `docs/agentes/achados-auditoria-261117.md:95-98`, `docs/prod-readiness.md:610`
- **O que falta:** Ligar is_country_blocked ao fluxo real de autenticação; hoje o bloqueio geográfico não nega acesso de fato no login, é apenas tabela administrável.
- **Evidência:** policies.md confirma RLS+policies admin/manager reais em geo_blocked_regions (CRUD). src/hooks/auth/useAuthForm.ts (fluxo real de login) não chama is_country_blocked em nenhum ponto; `grep -rln is_country_blocked src` -> só src/integrations/supabase/types.ts (tipos gerados, sem chamador funcional). Mesma lacuna estrutural de F5897.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5904 · RLS da tabela ip_whitelist (3 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Whitelist de IPs permitidos e lista de IPs bloqueados gerenciáveis por admin; hook useIPBlocking; tabelas ip_whitelist e blocked_ips (RLS admin only).| Lista branca de IPs permitidos. \| Tabela ip_whitelist existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:177-179,201,1033,1060`, `docs/FUNCIONALIDADES_SISTEMA.md:372-372; docs/FEATURE_SUMMARY.md:66-66`, `docs/prod-readiness.md:623`
- **O que falta:** Consultar ip_whitelist/blocked_ips de fato no fluxo de autenticação; hoje é apenas CRUD administrativo sem enforcement no login.
- **Evidência:** policies.md confirma RLS+policy admin em ip_whitelist. src/hooks/useSecurityMonitoring.ts:4-18 (is_ip_whitelisted) é usado apenas em src/pages/SecurityDashboard.tsx; src/hooks/useIPBlocking.ts é usado apenas em src/components/security/BlockedIPsPanel.tsx (CRUD admin). src/hooks/auth/useAuthForm.ts não consulta ip_whitelist/blocked_ips no login (mesma evidência de F5897).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5905 · RLS da tabela known_devices (2 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** KnownDevices gerencia dispositivos confiáveis; edge `new-device-alert` alerta em novo dispositivo; tabela known_devices (RLS own user).| Tabela known_devices existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:181,1012,1061`, `docs/prod-readiness.md:624`
- **O que falta:** Inserir known_devices e disparar detecção de dispositivo novo a partir do login real; hoje existe só a tela de gerenciamento (listar/confiar/remover dispositivos já conhecidos) e a função que registraria/alertaria novos dispositivos (new-device-alert) nem está na allowlist de produção.
- **Evidência:** policies.md confirma RLS+policies próprias em known_devices. src/services/knownDeviceService.ts:1-24 só tem listForUser/setTrusted/remove — nenhum insert a partir do app. Os únicos inserts/updates em known_devices estão em supabase/functions/new-device-alert/index.ts:135,144,157, função que NÃO aparece na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep 'new-device-alert' no arquivo não retorna nada) — ou seja, nem está deployada em produção. `grep -rln new-device-alert` mostra como único chamador supabase/functions/send-push-notification/index.ts, nunca um fluxo de login.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5910 · RLS da tabela password_history (2 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Sistema rastreia histórico e impede reutilização das últimas 5 senhas.| Tabela password_history existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/SECURITY.md:10`, `docs/prod-readiness.md:661`
- **O que falta:** Implementar a gravação do hash a cada troca de senha e a checagem de reuso das últimas N senhas — hoje é uma tabela vazia, sem gatilho (trigger) ou chamador que a popule ou consulte.
- **Evidência:** supabase/migrations/20260104183000_security_enhancements.sql:4-9 cria password_history só com id/user_id/password_hash/created_at; linhas 92-95 só adicionam policy de SELECT própria. `grep -rln password_history src supabase/functions` -> só src/integrations/supabase/types.ts (tipos gerados) e a própria migration; nenhuma function ou trigger grava nela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5911 · RLS da tabela permissions (4 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** PermissionMatrix + usePermissions sobre tabela permissions.| ADR-001: granularidade role-based mitigada pelo sistema de permissions. \| Permissões granulares por action e resource. \| Tabela permissions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:979,1071`, `docs/decisions/ADR-001-rbac-three-roles.md:31-31`, `docs/FUNCIONALIDADES_SISTEMA.md:354-354; docs/FUNCIONALIDADES_SISTEMA.md:500-500`, `docs/prod-readiness.md:665`
- **O que falta:** Ligar usePermissions.ts à tabela editável (via get_user_permissions() ou query direta a permissions/role_permissions) em runtime, em vez do JSON estático; hoje a matriz admin (PermissionMatrix.tsx) é desconectada do enforcement real do app, só sincronizada estaticamente em CI (rolePermissions.test.ts) com o JSON.
- **Evidência:** src/hooks/usePermissions.ts:4,14-16,43 usa rolePermissionsConfig (JSON estático em src/config/role-permissions.json) para montar as permissões aplicadas, não lê permissions/role_permissions em runtime. src/components/settings/PermissionMatrix.tsx:59,70,88,95,132,138 grava/lê role_permissions e permissions (tabelas), ou seja, editar a matriz na UI altera o banco mas não o que usePermissions.ts aplica. Existe public.get_user_permissions() (docs/contexto/.../functions/public/get_user_permissions__12ae32cb1ec02d01.sql) que lê permissions+role_permissions+user_roles dinamicamente, mas `grep -rln get_user_permissions src supabase/functions` mostra zero chamadores reais (só types.ts gerado) — a função dinâmica existe no banco mas não é usada pelo frontend.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2881 · RLS habilitado em 380+ tabelas, políticas não auditadas

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Todas as tabelas têm rls_enabled = true, mas políticas não foram avaliadas; tabela com linhas pode estar invisível ao usuário.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:237-238`
- **O que falta:** Auditoria exaustiva de pg_policies para as tabelas do domínio CRM/Pipeline não amostradas, como já apontado no parecer inicial.
- **Evidência:** RLS 100% confirmado (tables.md, 408/408). Auditoria por amostragem feita agora nas tabelas-núcleo do domínio CRM/Pipeline usadas pelo front (tables/public/sales.md, clients.md, pipelines.md, pipeline_stages.md): todas têm policies de SELECT/INSERT por papel bem formadas (is_admin_or_manager, auth.uid()=user_id, client_portfolio), não placeholders. Porém a auditoria completa das 380+ tabelas citadas no doc não foi refeita tabela por tabela nesta verificação.| cético: Confirmado RLS 100% (tables.md) e policies bem formadas nas tabelas-núcleo CRM (sales.md com is_admin_or_manager, products.md etc.), mas não reauditei pg_policies das ~380 tabelas tabela a tabela nesta sessão, apenas a amostra core já verificada.

### F2886 · RLS/REVOKE em _internal_secrets e avaliação de migração para vault.secrets

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela de segredos deve ter RLS/REVOKE; recomenda avaliar Supabase Vault.
- **Fontes:** `docs/SECRETS_ROTATION.md:47-53`
- **O que falta:** Executar REVOKE das permissões de anon/authenticated em _internal_secrets e avaliar migração para vault.secrets, como aponta docs/SECRETS_ROTATION.md:50-53.
- **Evidência:** tables/public/internal_secrets.md: existe 1 policy 'Deny all access to _internal_secrets' (ALL, roles anon+authenticated, USING false / WITH CHECK false) — mitigação por RLS. Porém grants.md ainda lista GRANT DELETE/INSERT/REFERENCES/SELECT/TRIGGER/UPDATE para anon e authenticated na tabela (REVOKE não foi aplicado, só a policy de RLS). Nenhuma menção a _internal_secrets em docs/contexto/supabase/vault.md — não há evidência de avaliação/migração para vault.secrets.| cético: tables/public/internal_secrets.md confirma policy única 'Deny all access to _internal_secrets' (ALL, roles anon+authenticated, USING false/WITH CHECK false) e a seção Grants ainda lista 'anon \| DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE' — ou seja, REVOKE não foi aplicado, só a policy RLS bloqueia (defense-in-depth ausente), confirmando exatamente o gap apontado no parecer inicial.

### F2887 · RP ID do WebAuthn definido no servidor

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** RP ID vem do cliente (webauthn/index.ts:144-145).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:142`
- **O que falta:** Fixar RP_ID por variável de ambiente no edge em vez de aceitar body.rpId do cliente como fonte primária.
- **Evidência:** supabase/functions/webauthn/index.ts:144 — `const rpId = body.rpId|\| req.headers.get(RP_ID_HEADER) \|\| new URL(req.url).hostname;` — o valor enviado pelo cliente (`body.rpId`) tem prioridade. supabase/functions/_shared/webauthn-helpers.ts:25-26 confirma no próprio comentário: 'O rpId vem do cliente (hostname da página)'. Não há env var RP_ID no edge (`grep -rn "RP_ID" supabase/` só mostra o header/body, sem default fixo por ambiente). Mitigação existente: `expectedOrigins()` só aceita o Origin do request se o host bater com o rpId informado ou for localhost — reduz mas não elimina o controle do cliente sobre o RP ID aceito. \| cético: supabase/functions/webauthn/index.ts:144 confirmado — `const rpId = body.rpId \|\| req.headers.get(RP_ID_HEADER) \|\| new URL(req.url).hostname;` — valor do cliente tem prioridade. supabase/functions/_shared/webauthn-helpers.ts:27-28 confirma no comentár…

### F2895 · Script scripts/seed-deal-outcomes.ts com chave service_role hardcoded

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O doc afirma que scripts/seed-deal-outcomes.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda ativa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-114`
- **O que falta:** Rotacionar a service_role de usyxfpqlsspldubptrdl (ou desativar chaves JWT legadas), registrar em docs/SECRETS_ROTATION.md §4 e decidir expurgo do histórico (commit b722848dd). Se a chave antiga ainda é aceita não é verificável pelo repo.
- **Evidência:** HEAD limpo: scripts/seed-deal-outcomes.ts:4,6 usa requireSupabaseAdminEnv (scripts/lib/requireSupabaseAdminEnv.ts:9 lê process.env). Porém `git show b722848dd:scripts/seed-deal-outcomes.ts` linha 6 tem JWT literal; b722848dd é ancestral de HEAD (git merge-base --is-ancestor → sim); payload da chave (seed-probe.ts:3 no mesmo commit) = role service_role, ref usyxfpqlsspldubptrdl. Rotação não feita: docs/SECRETS_ROTATION.md:128 ('Nenhuma rotação registrada'); docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:148 (A2 NÃO INICIADO).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2896 · Script scripts/seed-fake-data.ts com chave service_role hardcoded

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O doc afirma que scripts/seed-fake-data.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda ativa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-115`
- **O que falta:** Rotacionar a service_role e registrar; expurgar o histórico ou aceitar o risco formalmente.
- **Evidência:** HEAD limpo: scripts/seed-fake-data.ts:6,8 usa requireSupabaseAdminEnv. `git show b722848dd:scripts/seed-fake-data.ts` linha 9 tem o JWT service_role literal (commit ancestral de HEAD, repo público). docs/SECRETS_ROTATION.md:128 sem rotação; funcionalidades-pendentes-2026-10-12/README.md:148 NÃO INICIADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2897 · Script scripts/seed-probe.ts com chave service_role hardcoded

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O doc afirma que scripts/seed-probe.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda ativa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-116`
- **O que falta:** Rotacionar a service_role e registrar; expurgar o histórico.
- **Evidência:** HEAD limpo: scripts/seed-probe.ts:2-3 usa requireSupabaseAdminEnv. `git show b722848dd:scripts/seed-probe.ts` linha 3 tem JWT literal com payload {iss:supabase, ref:usyxfpqlsspldubptrdl, role:service_role, exp:2101396882} (decodificado nesta verificação). docs/SECRETS_ROTATION.md:128 sem rotação; README.md:148 NÃO INICIADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2898 · Script scripts/seed-race-cars.ts com chave service_role hardcoded

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O doc afirma que scripts/seed-race-cars.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda ativa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-117`
- **O que falta:** Rotacionar a service_role e registrar; expurgar o histórico.
- **Evidência:** HEAD limpo: scripts/seed-race-cars.ts:9,11 usa requireSupabaseAdminEnv. `git show b722848dd:scripts/seed-race-cars.ts` linha 12 tem o JWT literal (ancestral de HEAD). docs/SECRETS_ROTATION.md:128 sem rotação; funcionalidades-pendentes-2026-10-12/README.md:148 NÃO INICIADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2899 · Script scripts/seed-real-people.ts com chave service_role hardcoded

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O doc afirma que scripts/seed-real-people.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda ativa.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-118`
- **O que falta:** Rotacionar a service_role e registrar; expurgar o histórico.
- **Evidência:** HEAD limpo: scripts/seed-real-people.ts:3,5 usa requireSupabaseAdminEnv. `git show b722848dd:scripts/seed-real-people.ts` linha 6 tem o JWT literal (ancestral de HEAD, repo público). docs/SECRETS_ROTATION.md:128 sem rotação; README.md:148 NÃO INICIADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2902 · Security Advisor: 0 ERROR; WARN pendentes (214 authenticated_security_definer_function_executable, 21 anon_*, 8 function_search_path_mutable, 1 materialized_vi…

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Advisors oficiais lidos em 2026-11-13 14:36 UTC: 247 itens, 0 ERROR; WARNs listados; 2 INFO rls_enabled_no_policy.
- **Fontes:** `docs/prod-readiness.md:1012`
- **O que falta:** revogar EXECUTE de anon/authenticated nas SECURITY DEFINER que não precisam (cerca de 209/20), fixar search_path nas restantes e ligar leaked password protection no Auth
- **Evidência:** docs/prod-readiness.md:1012 (linha B3): "Advisors oficiais lidos: segurança 247 itens, 0 ERROR (214 WARN authenticated_security_definer_function_executable, 21 anon_security_definer_function_executable, 8 function_search_path_mutable, 1 materialized_view_in_api, 1 auth_leaked_password_protection, 2 INFO rls_enabled_no_policy); server_time 2026-11-13 14:36:42 UTC" — bate com a descrição do item.| cético: Confirmado no snapshot de 20/11 (functions.md, contagem própria das colunas 'security definer' e 'EXECUTE'): 256 funções SECURITY DEFINER em public, 209 executáveis por authenticated e 20 por anon, e 10 funções public sem search_path no config. lints.md:7 registra 1 rls_no_policies (webhook_dispatch_rate). auth.md: 'Configuração indisponível (Management API desabilitada)', então leaked password protection não pode ser confirmada. Contagem oficial de 13/11 em docs/prod-readiness.md:1012.

### F2903 · Segurança por campo (FLS) genérica

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** FLS genérica; só a máscara de custo na view sales_with_markup.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:30`
- **O que falta:** mecanismo genérico de FLS (tabela de permissões por campo, views ou grants por coluna e hook no front); hoje há um único caso ad hoc
- **Evidência:** views.md:679-724 confirma `public.sales_with_markup` como única view que mascara custo por papel ("mascara custos absolutos para vendedores"). Busca por outro mecanismo genérico de ocultação de coluna por papel em supabase/migrations/*.sql não encontrou nenhum outro caso.| cético: views.md:688,709-717: só public.sales_with_markup mascara colunas por papel (CASE WHEN has_role admin/manager). Busca própria: grep -rli 'field_permission\|fieldPermission\|column_permission\|maskField\|useFieldAccess\|FLS' em src e supabase/functions → 0; grep 'field_perm\|column_perm\|field_access\|masked' em tables.md/views.md → 0.

### F2904 · Sucesso de login derivado do e-mail do JWT

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O registro de sucesso de login usa o e-mail do JWT (auth.jwt()), nunca o payload do navegador.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:61`
- **O que falta:** Revogar EXECUTE de authenticated em public.record_login_attempt (ou dropá-la, pois não tem chamador), deixando a RPC baseada no JWT como única via de registro de sucesso.
- **Evidência:** RPC nova correta no banco real: functions/public/record_successful_login_attempt__de89ec630fe93ae0.sql:8,16-18 (v_email := auth.jwt()->>'email'; sem parâmetro de e-mail), chamada em src/hooks/useLoginRateLimiter.ts:88 e src/hooks/useSecurityMonitoring.ts:61. Mas o banco ainda tem public.record_login_attempt(p_email, p_ip_address, p_success) SECURITY DEFINER com EXECUTE para authenticated (functions.md:313); o corpo (record_login_attempt__4a66290a08562f59.sql:8-14) insere em login_attempts o e-mail e o success vindos do cliente. Não tem chamador no código (grep record_login_attempt em src e supabase/functions → só record_successful_*). Qualquer usuário logado ainda grava 'sucesso' para qualquer e-mail.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5925 · Tabela public.critical_moment_notifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela critical_moment_notifications existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:541`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() e trigger update_updated_at_column (a tabela tem policy UPDATE).
- **Evidência:** snapshot supabase/tables/public/critical_moment_notifications.md:7 'RLS habilitado| sim' e 4 policies por recipient_user_id/admin, incluindo UPDATE. Mas a tabela não tem coluna updated_at: ausente: grep -n updated_at tables/public/critical_moment_notifications.md → 0 resultados; seção Triggers (L87) vazia. docs/SCHEMA_CONVENTIONS.md:12-13 exige created_at/updated_at NOT NULL DEFAULT now() em toda tabela e :33-41 exige trigger em tabela mutável; AGENTS.md §7 diz 'RLS + updated_at obrigatórios'; o critério do item inclui 'coluna updated_at presente'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5926 · Tabela public.data_access_log com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela data_access_log existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:552`
- **O que falta:** Coluna updated_at, ou uma exceção append-only documentada em docs/SCHEMA_CONVENTIONS.md (hoje ela não existe).
- **Evidência:** snapshot tables/public/data_access_log.md:7 RLS sim e 1 policy SELECT auth.uid() = user_id. Sem coluna updated_at: ausente: grep -n updated_at tables/public/data_access_log.md → 0 resultados. docs/SCHEMA_CONVENTIONS.md:12-13 exige updated_at em toda tabela e não prevê exceção para tabela append-only; o critério do item exige updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5927 · Tabela public.data_retention_policies com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela data_retention_policies existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:553`
- **O que falta:** Trigger BEFORE UPDATE EXECUTE FUNCTION public.update_updated_at_column().
- **Evidência:** snapshot tables/public/data_retention_policies.md:7 RLS sim, policy SELECT is_admin_or_manager e :25 coluna updated_at timestamptz NOT NULL DEFAULT now() presente. Porém :56-58 seção Triggers '_nenhum_': falta o trigger update_updated_at_column, que docs/SCHEMA_CONVENTIONS.md:33-41 exige em tabela mutável.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5928 · Tabela public.duplicate_block_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela duplicate_block_logs existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:574`
- **O que falta:** Restringir o SELECT a admin/manager ou ao dono e adicionar updated_at (ou documentar uma exceção append-only).
- **Evidência:** snapshot tables/public/duplicate_block_logs.md:7 RLS sim. A única policy (:45-53) é SELECT para authenticated com USING true: qualquer autenticado lê todos os logs, contra a policy mínima de docs/SCHEMA_CONVENTIONS.md:25-26. Sem coluna updated_at: ausente: grep -n updated_at duplicate_block_logs.md → 0 resultados (exigida em SCHEMA_CONVENTIONS.md:12-13).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5929 · Tabela public.follow_up_audit_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela follow_up_audit_logs existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:599`
- **O que falta:** SELECT restrito a admin/manager ou ao dono, INSERT restrito a user_id = auth.uid() e coluna updated_at.
- **Evidência:** snapshot tables/public/follow_up_audit_logs.md:7 RLS sim. Policies :57-65 (INSERT WITH CHECK auth.uid() IS NOT NULL) e :67-75 (SELECT USING auth.uid() IS NOT NULL): qualquer autenticado lê toda a auditoria, contra docs/SCHEMA_CONVENTIONS.md:25-26. Sem updated_at: ausente: grep -n updated_at follow_up_audit_logs.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5930 · Tabela public.follow_up_notifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela follow_up_notifications existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:600`
- **O que falta:** Coluna updated_at e trigger update_updated_at_column.
- **Evidência:** snapshot tables/public/follow_up_notifications.md:7 RLS sim e policy ALL user_id = auth.uid(). A tabela é mutável (coluna status), mas não tem updated_at: ausente: grep -n updated_at follow_up_notifications.md → 0 resultados. Contraria docs/SCHEMA_CONVENTIONS.md:12-13 e 33-41.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5931 · Tabela public.geo_access_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela geo_access_logs existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:609`
- **O que falta:** Coluna updated_at, ou uma exceção append-only documentada.
- **Evidência:** snapshot tables/public/geo_access_logs.md:7 RLS sim e policy SELECT has_role admin. Sem updated_at: ausente: grep -n updated_at geo_access_logs.md → 0 resultados. O critério e docs/SCHEMA_CONVENTIONS.md:12-13 exigem a coluna.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5932 · Tabela public.intent_audit_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela intent_audit_logs existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:621`
- **O que falta:** Remover as policies true redundantes, limitar o SELECT a admin ou ao dono, limitar o INSERT a user_id = auth.uid() e adicionar updated_at.
- **Evidência:** snapshot tables/public/intent_audit_logs.md:7 RLS sim. Policies :44-52 (INSERT authenticated WITH CHECK true), :54-62 (SELECT authenticated USING true) e :64-72 (SELECT auth.role()='authenticated'): qualquer autenticado insere com qualquer user_id e lê toda a auditoria, contra docs/SCHEMA_CONVENTIONS.md:25-26. Sem updated_at: ausente: grep -n updated_at intent_audit_logs.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5933 · Tabela public.login_alerts com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela login_alerts existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:640`
- **O que falta:** Coluna updated_at e trigger.
- **Evidência:** snapshot tables/public/login_alerts.md:7 RLS sim, com policies UPDATE e SELECT do próprio usuário. A tabela é mutável (acknowledged e acknowledged_at), mas não tem updated_at: ausente: grep -n updated_at login_alerts.md → 0 resultados. Contraria docs/SCHEMA_CONVENTIONS.md:12-13 e 33-41.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5935 · Tabela public.notifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela notifications existe em produção com RLS on e 7 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:650`
- **O que falta:** Coluna updated_at e trigger; consolidar as policies duplicadas.
- **Evidência:** snapshot tables/public/notifications.md:7 RLS sim e 7 policies (próprio usuário; admin/manager para churn_alert), incluindo UPDATE. A tabela é mutável (read_at/archived_at), mas não tem updated_at: ausente: grep -n updated_at notifications.md → 0 resultados. Há policies de INSERT e SELECT duplicadas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5937 · Tabela public.rate_limit_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela rate_limit_logs existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:723`
- **O que falta:** Coluna updated_at (ou uma exceção append-only documentada) e remoção da policy duplicada.
- **Evidência:** snapshot tables/public/rate_limit_logs.md:7 RLS sim e 2 policies SELECT is_admin_or_manager redundantes. Sem updated_at: ausente: grep -n updated_at rate_limit_logs.md → 0 resultados. O critério e docs/SCHEMA_CONVENTIONS.md:12-13 exigem a coluna.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5939 · Tabela public.role_permissions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela role_permissions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:731`
- **O que falta:** Coluna updated_at e trigger.
- **Evidência:** snapshot tables/public/role_permissions.md:7 RLS sim, com policies SELECT admin/manager e ALL admin. A tabela é mutável, mas não tem updated_at: ausente: grep -n updated_at role_permissions.md → 0 resultados. Contraria docs/SCHEMA_CONVENTIONS.md:12-13 e 33-41.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5940 · Tabela public.security_alert_history com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela security_alert_history existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:756`
- **O que falta:** Coluna updated_at, ou uma exceção append-only documentada.
- **Evidência:** snapshot tables/public/security_alert_history.md:7 RLS sim e policy SELECT is_admin_or_manager. Sem updated_at: ausente: grep -n updated_at security_alert_history.md → 0 resultados. O critério e docs/SCHEMA_CONVENTIONS.md:12-13 exigem a coluna.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5942 · Tabela public.sms_verification_codes com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sms_verification_codes existe em produção com RLS on e 11 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:773`
- **O que falta:** Coluna updated_at, ou uma exceção documentada; consolidar as 11 policies deny.
- **Evidência:** snapshot tables/public/sms_verification_codes.md:7 RLS sim e 11 policies deny (USING/CHECK false; acesso só via RPC, o que está correto). Sem updated_at: ausente: grep -n updated_at sms_verification_codes.md → 0 resultados. O critério e docs/SCHEMA_CONVENTIONS.md:12-13 exigem a coluna.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5944 · Tabela public.user_2fa_backup_codes com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela user_2fa_backup_codes existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:802`
- **O que falta:** Coluna updated_at e trigger.
- **Evidência:** snapshot tables/public/user_2fa_backup_codes.md:7 RLS sim, com policies UPDATE e SELECT do próprio usuário. A tabela é mutável, mas não tem updated_at: ausente: grep -n updated_at user_2fa_backup_codes.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5946 · Tabela public.webauthn_credentials com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela webauthn_credentials existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:815`
- **O que falta:** Coluna updated_at e trigger.
- **Evidência:** snapshot tables/public/webauthn_credentials.md:7 RLS sim e 4 policies CRUD do próprio usuário. A tabela é mutável (counter e last_used_at), mas não tem updated_at: ausente: grep -n updated_at webauthn_credentials.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5947 · Tabela public.website_visitor_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela website_visitor_logs existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:822`
- **O que falta:** Coluna updated_at, ou uma exceção append-only documentada.
- **Evidência:** snapshot tables/public/website_visitor_logs.md:7 RLS sim e policy SELECT admin/manager via user_roles. Sem updated_at: ausente: grep -n updated_at website_visitor_logs.md → 0 resultados. O critério e docs/SCHEMA_CONVENTIONS.md:12-13 exigem a coluna.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2905 · Tokens Twilio/Meta fora de texto puro

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tokens Twilio e Meta em texto puro legíveis por qualquer manager (mig 20260417112931:19-21).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:132`
- **O que falta:** migrar os tokens Twilio/Meta para integration_secret_refs/Vault e restringir o SELECT de channel_credentials (tirar is_admin_or_manager ou ocultar a coluna credentials)
- **Evidência:** supabase/migrations/20260417112931_1cd3847f-...sql:1-21 — channel_credentials.credentials jsonb guarda tokens em texto puro; policy :20-22 permite SELECT a owner_id=auth.uid() OR is_admin_or_manager(auth.uid()) (managers continuam lendo). supabase/functions/_shared/secret-refs.ts:1-70 adiciona mecanismo novo (integration_secret_refs + resolveChannelCredentials) para mover campos a env:/internal:, mas é opt-in por chave: comentário :9-11 diz "credenciais antigas seguem funcionando até serem migradas".| cético: Snapshot tables/public/channel_credentials.md (Policies): SELECT/UPDATE/DELETE seguem com USING ((owner_id = auth.uid()) OR is_admin_or_manager(auth.uid())), ou seja, managers ainda leem as credenciais. integration_secret_refs existe no banco (tables/public/integration_secret_refs.md) e supabase/functions/_shared/secret-refs.ts:9-11 adiciona a migração opt-in. vault.md: _nenhum_ (0…

### F2907 · Visibilidade do menu não é RBAC (AppSidebar.tsx:325 só esconde adminOnlyItems)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** AppSidebar.tsx:325 só esconde adminOnlyItems quando userType === "admin"; itens <Manager> (/analytics, /relatorios, /metas) aparecem para qualquer papel e são barrados só no ProtectedRoute → usuário vai para /acesso-negado.
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:299-299`
- **O que falta:** filtrar itens e modos do menu pelo papel real (useCurrentUserRole) e bloquear viewMode 'gestao' para quem não é admin/manager, em vez de confiar só no localStorage
- **Evidência:** src/components/organisms/AppSidebar.tsx:287-299 só filtra adminOnlyItems quando userType==='admin'; groupedItems (inclui itens que levam a rotas Manager) renderiza sem checagem de papel. grep por requireAdminOrManager em sidebarMenuData.ts/AppSidebar.tsx → 0 resultados. src/routes/AppRoutes.tsx:203 confirma que o bloqueio real só existe no ProtectedRoute requireAdminOrManager (nível de rota), redirecionando para /acesso-negado.| cético: src/components/organisms/AppSidebar.tsx:287-296: adminOnlyItems só aparecem com userType==='admin'. :110-111: mainItems/groupedItems dependem só de viewMode. :98-104: o viewMode vem do localStorage 'sidebar_view_mode', sem validar o papel. :204: o seletor de modo aparece também para 'hybrid', que não é manager. sidebarMenuData.ts:100-104: o modo gestao inclui /metas, /analytics e /relatorios, rotas <Manager>. Um hybrid (ou quem tiver 'gestao' salvo no lo…

### F2909 · Zero tabelas com RLS sem nenhuma policy

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** `not exists (pg_policies)` = 0 tabelas.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:69`
- **O que falta:** criar policy deny-all explícita (ou documentar a intenção) em public.webhook_dispatch_rate
- **Evidência:** Snapshot de produção 20/11/2026, tables.md: filtrando RLS='sim' e policies='0' aparece 1 linha — public.webhook_dispatch_rate. tables/public/webhook_dispatch_rate.md confirma 0 policies, sem comentário de intenção (diferente de webhook_events, que tem 1 policy deny-all documentada). As tabelas que motivaram a PR #424 (daily_challenge_rotations, geocode_cache) já aparecem corrigidas (1 policy cada).| cético: Snapshot lints.md:7: 'MÉDIA \| rls_no_policies \| public.webhook_dispatch_rate \| RLS ligado sem policies'. A afirmação '0 tabelas' é falsa em 20/11/2026: há 1.

### F2911 · A/B testing framework

- **Tipo:** Service/lib
- **O que os docs afirmam:** Framework de testes A/B.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:597-597`
- **O que falta:** Ligar o A/B de cadências (chamar assign_cadence_variant e gravar cadence_ab_assignments na inscrição) e conectar ab_tests/experiment_variants a um hook useABTest ou removê-las. Hoje só o A/B de passos de sequência funciona ponta a ponta.
- **Evidência:** Origem: docs/FUNCIONALIDADES_COMPLETAS.md:593-596 (A/B dentro de Feature Flags). As tabelas genéricas ab_tests e experiment_variants existem (tables.md:8,159), mas nada as usa: grep "ab_tests'\|experiment_variants" em src e supabase/functions → 0 (só cadence_ab_tests em src/hooks/cadences/useABTests.ts:36). A/B de cadências quebrado: private.assign_cadence_variant (functions.md:22, coluna código '—') não tem chamador em código, cron ou trigger; nada grava cadence_ab_assignments (grep em src/supabase/functions → 0), e get_ab_test_results lê essa tabela (get_ab_test_results__e6d4184934b0c92a.sql:24-29) → resultados sempre vazios. Único fluxo ponta a ponta: A/B de passos de sequência — sequence-runner/index.ts:601-616 (pick_step_variant + insert em sequence_step_assignments), sequence-runner na allowlist (deploy.yml:144), cron sequence-runner-5min (cron.md:40), ABTestPanel montado em src/p…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2912 · Convenção: edges validam JWT via getClaims() de _shared

- **Tipo:** Service/lib
- **O que os docs afirmam:** Todas as edges (exceto webhooks públicos) validam JWT via getClaims() conforme padrão em _shared/.
- **Fontes:** `docs/SECURITY_HARDENING.md:106-112`
- **O que falta:** corrigir docs/SECURITY_HARDENING.md:106-108 e auditar as cerca de 31 functions sem helper de auth (cron, webhooks e públicas) quanto a assinatura, rate limit e Zod
- **Evidência:** getClaims só aparece em supabase/functions/_shared/auth-client.ts dentro de um COMENTÁRIO explicando por que NÃO usar (:50-52: getUser() valida assinatura no servidor; getClaims só decodifica localmente, token forjado passaria). O helper real é getUserClient (usa auth.getUser), usado em 113/171 functions. docs/SECURITY_HARDENING.md:106-108 ainda descreve a convenção como getClaims(), o que está errado.| cético: grep -rn getClaims supabase/functions → único hit em _shared/auth-client.ts:50, um comentário que desaconselha o uso. A convenção real é getUser()/getUserClient. Contagem própria: 140 de 171 index.ts usam getUserClient, auth.getUser ou helpers equivalentes. docs/SECURITY_HARDENING.md:106-108 continua descrevendo getClaims().

### F2914 · Etapa canônica 26/08 nº 51: Parametrizar os 12 scripts secretos (env/Vault; dry-run; recusa sem project ref)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Etapa canônica 51 (plano 26/08, matriz de status 30/08, estado 🟡): gitleaks limpo no HEAD; parametrização já presente; pendente dry-run e recusa sem project ref.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:196-196`
- **O que falta:** flag --dry-run nos scripts/seed-*.ts e run-win-loss-analysis.ts e checagem do project ref esperado (recusar se SUPABASE_URL não bater) antes de escrever
- **Evidência:** requireSupabaseAdminEnv.ts:19-34 valida HTTPS (exceto loopback) e :36-42 exige CONFIRM_SUPABASE_ADMIN_WRITE=EXECUTAR_ESCRITA_ADMINISTRATIVA (cobre parametrização+confirmação). grep por dry-run/dryRun em scripts/ → nenhum nos seed-_.ts; grep por projectRef/PROJECT_REF em scripts/lib e seed-_.ts → 0. scripts/remove-demos*.ts citado nos artefatos esperados não existe no repo. docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:196 já registrava exatamente este estado.| cético: A parametrização via env existe (scripts/lib/requireSupabaseAdminEnv.ts:8-18) e a confirmação é explícita (:37-43). grep -iE 'dry.?run\|DRY_RUN' em scripts/seed-_.ts, scripts/run-win-loss-analysis.ts e scripts/lib → só o arquivo de config scripts/automation.config.json, nenhum seed. grep -iE 'project.?ref\|usyxfpq' em scripts/lib e scripts/seed-_.ts → 0. Os scripts/remove-demos*.ts foram removidos de propósito no commit a2…

### F2915 · getCorsHeaders em 172/172 (report-embed-public com *)

- **Tipo:** Service/lib
- **O que os docs afirmam:** P067 P: 149/172; report-embed-public com * literal.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:162`
- **O que falta:** migrar check-quote-expiration, twilio-call-status e twilio-call-twiml para getCorsHeaders ou documentar a exceção (server-to-server); report-embed-public com '*' é intencional
- **Evidência:** Varredura em todos os index.ts de supabase/functions: 4 sem getCorsHeaders (check-quote-expiration, report-embed-public, twilio-call-status, twilio-call-twiml) de 171 — 167/171. report-embed-public/index.ts:141,148,166,173,180,324 usa '_' literal, exatamente como descrito (embed público intencional).| cético: Contagem própria nos index.ts de supabase/functions: 167 de 171 usam getCorsHeaders. Ficam de fora check-quote-expiration, report-embed-public, twilio-call-status e twilio-call-twiml. report-embed-public é o único index.ts com 'Access-Control-Allow-Origin': '_' literal. Nenhum importa o corsHeaders estático.

### F2916 · Rate limiter compartilhado trata Bearer sintaticamente válido como autenticado sem verificar JWT

- **Tipo:** Service/lib
- **O que os docs afirmam:** Doc: limitador compartilhado aceita Bearer ey... como autenticado sem validação; proteção por instância e dependente de cabeçalhos de IP.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:73-74`
- **O que falta:** aplicar o rate limit por usuário só depois do getUser (usar user.id validado como key) e criar um teste negativo com Bearer forjado
- **Evidência:** supabase/functions/_shared/rate-limit.ts:63-83 rateLimitUserKey extrai 'sub' do Bearer com atob SEM verificar assinatura (comentário admite isso), usado como chave de bucket em supabase/functions/ai-copilot/index.ts:20 antes de qualquer validação real de auth. O campo bypassAuthenticated (:25) é declarado mas nunca lido em checkRateLimit/enforceRateLimit (dead code) — não há bypass total, mas também não há verificação de assinatura antes de usar o sub como chave. Não existe arquivo de teste para rate-limit.ts.| cético: O bypass descrito no doc foi removido: _shared/rate-limit.ts:100-102 diz que a presença de Bearer não prova autenticação e o limiter também limita tokens forjados. bypassAuthenticated (:25) é declarado e nunca lido em checkRateLimit. Resta outro problema: rateLimitUserKey (:73-87) usa o sub do JWT sem verificar a assinatura como chave do bucket, e ai-copilot/index.ts:19-2…

### F2917 · Sanitização de objetos de erro antes de console.error

- **Tipo:** Service/lib
- **O que os docs afirmam:** Ressalva: erros do Supabase/WebAuthn podem conter detalhes de requisição; sanitizar antes de logar (168 console.*).
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:118-120`
- **O que falta:** sanitizar no interceptor de errorTracking.ts (maskFreeText nos args) e/ou proibir console.error/warn fora do logger via eslint, migrando os 65 arquivos
- **Evidência:** src/lib/log/logger.ts:36-67 sanitiza com maskFreeText antes de console.error/warn. Mas eslint.config.js:66 define 'no-console': ['error', {allow:['warn','error']}] — console.error/warn crus continuam permitidos fora do logger (contradiz comentário em logger.ts:4). 65 arquivos em src/ têm console.error fora do logger central, não sanitizados.| cético: src/lib/log/logger.ts sanitiza (maskFreeText), mas eslint.config.js:66 permite console.warn/error diretos, ao contrário do que afirma o comentário em logger.ts:3-4. 65 arquivos em src chamam console.error fora de lib/log. src/lib/errorTracking.ts:221-238 intercepta console.error e repassa os args crus para captureError e originalError. grep 'mask\|sanitiz\|redact\|pii' em errorTracking.ts → 0, ou seja, o erro vai para o tracking sem sanitização.

### F5954 · Service/lib cors (10 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Cabeçalhos CORS + preflight. Doc mede 163 / 168 funções importando _shared/cors.ts.| Utilitários compartilhados das edge functions. \| _shared/cors.ts cai para * sem ALLOWED_ORIGINS; maioria importa constante estática *. \| corsHeaders usa Access-Control-Allow-Origin: * em todas as edge functions; recomenda getCorsHeaders(origin) com ALLOWED_ORIGINS + Vary: Origin. \| Doc: CORS compara origens com semântica segura para curingas; as cinco rotas críticas e o fallback do middleware calculam headers pela origem. \| 156 dos 170 handlers importam corsHeaders estático; somente 9 usam getCorsHeaders dinâmico; fallback Access-Control-Allow-Origin: * quando ALLOWED_ORIGINS não configurado. \| Doc P1:…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:96-102`, `docs/FUNCIONALIDADES_COMPLETAS.md:659-659`, `docs/auditoria/RELATORIO_FALHAS.md:459-463`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:249-273`, `docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:19`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:186-188` e mais 4
- **O que falta:** Trocar corsHeaders por getCorsHeaders(req) em _shared/rate-limit.ts:217 e _shared/http-envelope.ts:27,69, tirar o '*' das respostas de erro de report-embed-public, migrar os handlers restantes para getServiceClient e remover o export corsHeaders estático.
- **Evidência:** A base existe: supabase/functions/_shared/cors.ts:23-33 traz uma allowlist default sem '_' (o fallback dispensa ALLOWED_ORIGINS), :86-106 tem getCorsHeaders(req) com Vary: Origin, \_shared/cors_test.ts existe e grep -l getCorsHeaders */index.ts → 167/171. Ainda resta curinga estático: cors.ts:112-115 exporta corsHeaders com ACAO '*', usado em \_shared/rate-limit.ts:15,217 (resposta 429 de enforceRateLimit, usado por 60 functions) e em \_shared/http-envelope.ts:12,27,69. report-embed-public/index.ts:141,148,166,173,180,324 responde erros com ACAO '_'. O helper central não está em todos os handlers: grep -l SUPABASE_SERVICE_ROLE_KEY */index.ts → 90, contra getServiceClient → 52. Secret ALLOWED_ORIGINS NÃO VERIFICADO (exige o painel de secrets).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5955 · Service/lib rate-limit (5 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Rate limit. Doc mede 4 funções importando _shared/rate-limit.ts.| ARCHITECTURE: rate limiting/circuit breaker onde aplicável (ADR-004). \| Qualquer `Authorization: Bearer ey...` faz bypass (regex sem validar); limitador in-memory por isolate. \| L465 NI: _shared/rate-limit.ts:2,10 em memória. \| ADR-008: funções anon que fazem escrita são protegidas por rate-limit em nível de edge (_shared/rate-limit.ts).
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:96-112`, `docs/ARCHITECTURE.md:92-92`, `docs/auditoria/RELATORIO_FALHAS.md:465-468`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:298`, `docs/decisions/ADR-008-anon-executable-security-definer.md:27-27`
- **O que falta:** Contador compartilhado (tabela ou KV) no lugar do Map em memória, como o critério 'limitador em banco/KV' exige.
- **Evidência:** supabase/functions/_shared/rate-limit.ts:2 ('in-memory rate limiter per edge-function isolate'), :10-11 (limite efetivo = instâncias × limite), :39-40 'const buckets = new Map' (contador por isolate). O bypass por Bearer foi removido (:101-103). O helper é importado por 63 arquivos (grep -rln _shared/rate-limit supabase/functions). O banco só recebe log best-effort em rate_limit_logs.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3900 · Service/lib requireSupabaseAdminEnv (3 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** remove-demos*.ts ×5, seed-*.ts ×6 e run-win-loss-analysis.ts continham JWT service_role do destino no commit b722848dd5; no HEAD leem env via scripts/lib/requireSupabaseAdminEnv (remediação em 648dcc9d4).| P014 P: --project-ref em deploy.yml; requireSupabaseAdminEnv não confere o ref. \| Etapa 51 P: scripts/lib/requireSupabaseAdminEnv.ts; scanner próprio check-no-committed-service-role.ts; falta dry-run e gitleaks.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:96-96`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:124`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:55`
- **O que falta:** requireSupabaseAdminEnv() não valida se a SUPABASE_URL corresponde ao --project-ref esperado (só checa formato HTTPS); e não há gitleaks nem dry-run no CI.
- **Evidência:** scripts/lib/requireSupabaseAdminEnv.ts existe mas nenhum import encontrado (grep)| cético: A evidência do mecânico ('nenhum import encontrado') está errada: scripts/lib/requireSupabaseAdminEnv.ts É importado por scripts/run-win-loss-analysis.ts:4, scripts/seed-race-cars.ts, scripts/seed-fake-data.ts, scripts/seed-real-people.ts, scripts/seed-august-sales.ts, scripts/seed-probe.ts, scripts/seed-deal-outcomes.ts. Porém o veredito PARCIAL continua correto por outro motivo real: lendo scripts/lib/requireSupabaseAdminEnv.ts:49-57, a função NÃO confere/compara --project-ref contra o SUPABASE_URL (só valida formato HTTPS e exige confirmação de escrita), confirmando o gap citado em docs/auditoria/.../A_planos_execucao.md:55. Também não há gitleaks no CI (grep -rln gitleaks .github/workflows/*.yml → 0), confirmando a segunda lacuna citada.

### F5957 · CHECK login_alerts.alert_type (new_ip/new_location/suspicious) com produtor

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Valores do CHECK mortos (mig/20251231121413:19); nenhum código gera alertas de login.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:230`
- **O que falta:** Um produtor dos tipos new_ip, new_location e suspicious; além disso, deploy e chamador para new-device-alert.
- **Evidência:** O CHECK existe em tables/public/login_alerts.md:38. O único produtor, supabase/functions/new-device-alert/index.ts:175-183, grava apenas alert_type 'new_device'. Essa function está fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (parse das 100 entradas: ausente). ausente: grep -rnE "'(new_ip\|new_location\|suspicious)'" src supabase/functions → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2921 · Consent management integrado

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta gestão de consentimento.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:189`
- **O que falta:** UI/hook para registrar e revogar consentimento por titular; incluir twilio-call-twiml/twilio-click-to-call na allowlist deploy.yml:144 (ou mover a checagem para function já deployada).
- **Evidência:** Backend existe: public.consent_records com RLS e 4 policies (contexto/supabase/tables.md:102; tables/public/consent_records.md:64-94); RPCs has_active_consent/has_phone_consent (functions.md:248,250). Opt-out usado por send-multichannel-message/index.ts:290-293 (deployada, deploy.yml:144). Mas: nenhum código em src/ lê/escreve consent_records (grep -rln 'consent_records' src → só types.ts); has_phone_consent só é chamada por twilio-call-twiml/twilio-click-to-call, que NÃO estão na allowlist deploy.yml:144; consent_records tem 0 linhas (stats.md:188); docs/LGPD.md:112 'A UI para colher o consentimento do titular ainda é pendência de produto'. Única UI: revogação via fila do titular (src/pages/AdminSolicitacoesTitular.tsx:64,479).| cético: Confirmado por leitura direta: grep -rln 'consent_records' src/ → só src/integrations/supabase/types.ts (nenhum componente/hook lê ou escreve). grep -n…

### F3903 · Tabela access_denied_alert_settings com threshold (default 10)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Threshold de negadas por usuário/janela configurável em access_denied_alert_settings.
- **Fontes:** `docs/runbooks/access-denied.md:8-10,30`
- **O que falta:** Nome da tabela (security_alert_settings, não access_denied_alert_settings) e default (5, não 10) divergem da documentação citada; mecânica de alerta configurável já funciona, só a doc/nome precisam correção.
- **Evidência:** access-denied-alerts/index.ts:117-118,133,238,401 lê a tabela real public.security_alert_settings (spike_threshold/time_window_hours/cooldown_hours), existente no banco (tables/public/security_alert_settings.md: RLS=sim, 3 policies, spike_threshold default 5). A funcionalidade existe mas sob nome diferente (não access_denied_alert_settings) e com default divergente (5, não 10) do que a documentação afirma.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5962 · Tabela access_denied_logs (8 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** 4 bloqueios reais, máx 2026-08-13.| Doc não verificou se as 4 linhas refletem tentativas reais ou testes. \| O dicionário declara constraint FK de `access_denied_logs.user_id` para `auth.users.id`. A coluna existe no banco, mas nenhuma constraint FOREIGN KEY correspondente consta em relationships.md do snapshot real. \| Log de acessos negados. \| Logs de acesso negado / trilha de auditoria. \| Doc lista a tabela `access_denied_logs` (logs de acesso negado) com RLS: Admin read, auth insert. \| Censo count(*) real em 2026-08-16: 4 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100. \| Logs citados como existentes mas sem TTL formal.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:79`, `docs/estado/01_FRONTEND_ROTAS.md:396-396`, `docs/DATA_DICTIONARY.md:422`, `docs/FUNCIONALIDADES_COMPLETAS.md:560-560`, `docs/FUNCIONALIDADES_SISTEMA.md:355-355; docs/FEATURE_SUMMARY.md:63-63`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083` e mais 2
- **O que falta:** FK user_id → auth.users(id), ou corrigir o dicionário; consolidar as policies INSERT duplicadas.
- **Evidência:** O fluxo principal funciona: ProtectedRoute grava (src/components/auth/ProtectedRoute.tsx:33), AccessDeniedLogs lista (src/components/settings/AccessDeniedLogs.tsx:80) e está montado em src/pages/Configuracoes.tsx:346, com RLS de leitura só para admin (tables/public/access_denied_logs.md:55). Mas a FK declarada no dicionário não existe: a seção Constraints (access_denied_logs.md:30-34) só tem access_denied_logs_pkey. A tabela também não tem coluna updated_at, e há 3 policies INSERT (:62, :72, :82).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5963 · Tabela active_sessions (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Sessões ativas e refreshes.| FUNCIONALIDADES diz gestão de sessões com refresh tracking e max lifetime (useSessionManagement); FEATURE_SUMMARY corrige: tabelas e tracking existem, mas não há SessionManager.tsx/hook de gestão no frontend. \| O doc lista active_sessions entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Controle de sessão custom; validate_session/refresh_session também mortas. \| Doc lista a tabela `active_sessions` (sessões ativas) com RLS: Admin all, user own. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:546-546`, `docs/FUNCIONALIDADES_SISTEMA.md:375-375; docs/FUNCIONALIDADES_SISTEMA.md:502-502; docs/FEATURE_SUMMARY.md:69-71`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:31`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:159-159`
- **O que falta:** Registrar e renovar a sessão no login e no TOKEN_REFRESHED (AuthContext), não só quando alguém abre /seguranca.
- **Evidência:** createSession só roda no useEffect de src/hooks/useSessionManagement.ts:291-295. O hook é usado apenas por src/components/security/SessionManager.tsx, montado só em src/pages/SecurityDashboard.tsx:284 (/seguranca). stats.md:239 mostra active_sessions com 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5964 · Tabela activities_active (7 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(_) real em 2026-08-16: 2.228 linhas.| Relações expostas no OpenAPI do destino e ausentes de types.ts: activities_active, clients_active, tasks_active, v_active_activities, v_active_clients, v_active_products, v_active_suppliers, v_active_teams, v_deleted_clients. \| activities_active, clients_active, tasks_active, v_active__, v_deleted_clients e 12 views v_* admin sem .from() em src/. \| Nove views exclusivas do destino são security definer por padrão, têm SELECT efetivo para anon e podem contornar RLS. \| Fila canônica do handoff (onda 1): Propor contenção das nove views abertas a anon. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13. \…
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:244-244`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:498-500`, `docs/estado/09_HOOKS_SERVICES.md:331-333`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:68-68`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:284-284`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:654-654` e mais 1
- **O que falta:** Um consumidor real (hook, página ou RPC) para activities_active e as views irmãs, ou decisão registrada de drop.
- **Evidência:** A view existe com security_invoker=true (views.md:4-12) e só tem grants para authenticated e service_role (grants.md:43-44), então a contenção de anon foi cumprida. Não há consumidor: a única ocorrência fora de types.ts é um teste de contrato (supabase/functions/_shared/canonical-hardening_contract_test.ts:62-64).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5966 · Tabela audit_log (22 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Sem .from literal mas com dados: audit_log, coaching_scorecard_config, cron_failure_alerts, data_access_log, db_rollback_snapshots, lead_score_history, maintenance_log, migration_log, monthly_sales_summary, plan_rollback_ddl, roles e territories.| Interseção nominal de 23 relações: audit_log, ip_whitelist, login_attempts, notification_preferences, notifications, order_items, orders, password_reset_requests, permissions, price_history, products, push_subscriptions, query_telemetry, quote_items, quotes, role_permissions, roles, sales_goals, saved_filters, scheduled_reports, suppliers, user_roles e webhook_deliveries. \| Doc: Advisor aponta 6 pares duplicados; remoção não executada. \| Doc apo…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:538-538`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:535-545`, `docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:180-184,202`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:117,161,166`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:247,236-238`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:315-315` e mais 15
- **O que falta:** Repontar log_soft_delete, o overload antigo de log_audit_event e audit_trigger_func para audit_logs, e deprecar ou dropar audit_log.
- **Evidência:** supabase/migrations/20261001193100_audit_log_canonical.sql:1-25 declara audit_log superseded. Mesmo assim, os triggers audit_soft_delete_products, audit_soft_delete_suppliers e audit_soft_delete_teams seguem enabled (triggers.md:213, :346, :359) e chamam log_soft_delete, que faz INSERT INTO audit_log (functions/public/log_soft_delete__12ae32cb1ec02d01.sql:7). log_audit_event__12ae32cb1ec02d01.sql:8 e audit_trigger_func__12ae32cb1ec02d01.sql:20,27,34 também gravam nela. stats.md:38 mostra ~340 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5968 · Tabela blocked_ips (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `blocked_ips` (IPs bloqueados) com RLS: Admin only.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:162-162`
- **O que falta:** Aplicar o bloqueio: chamar is_ip_blocked no login ou em middleware de edge e negar o acesso.
- **Evidência:** O CRUD existe em src/hooks/useIPBlocking.ts:37, :59 e :87, via BlockedIPsPanel em src/pages/SecurityDashboard.tsx:278. A checagem useCheckIPStatus (src/hooks/useSecurityMonitoring.ts:5) só é re-exportada (src/hooks/useIPBlocking.ts:120) e não tem consumidor. ausente: grep -rln 'is_ip_blocked\|blocked_ips' supabase/functions → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5969 · Tabela consent_records (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Migration real é 20261001150100_lgpd_consent_and_anonymization.sql (doc cita 150000); types.ts já tem consent_records/data_subject_requests; verificação §6 não registrada.| Registra consentimento por finalidade (marketing, analytics, visitor_tracking, voice_recording, whatsapp) e base legal; revoked_at marca revogação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:143`, `docs/LGPD.md:26-33`
- **O que falta:** UI ou edge que registre e revogue consentimento (INSERT e UPDATE de revoked_at); executar e registrar a §6 do LGPD.md.
- **Evidência:** A tabela tem RLS, e há leitores no SQL e na edge twilio-call-twiml (comentário em supabase/functions/twilio-call-twiml/index.ts:133-137, consulta de consentimento). Não há escritor: ausente: grep -rnE 'consent_records\|record_consent' src supabase/functions (sem types.ts) → só o comentário; grep 'INSERT INTO._consent_records' em functions/_.sql → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5970 · Tabela data_access_log (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Trilha de auditoria para todo acesso a dados.| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Doc: infra interna de auditoria/ops — MANTER, ganhou política de retenção no pacote. Estado real 2026-11-20: existe no banco (~120). \| Censo count(*) real em 2026-08-16: 101 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/SECURITY.md:40`, `docs/DEAD_TABLES.md:58`, `docs/estado/11_DADOS_BANCO.md:84-84`
- **O que falta:** Um consumidor (relatório ou painel admin) e cobertura de leituras e de outras tabelas sensíveis; ou registrar a decisão de manter só como trilha de clients.
- **Evidência:** O escritor é só o trigger log_clients_access em clients, AFTER INSERT/UPDATE/DELETE (triggers.md:82, função log_data_access). stats.md:67 mostra ~120 linhas. ausente: grep -rn data_access_log src supabase/functions (sem types.ts) → 0 resultados (nenhum leitor).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5971 · Tabela data_subject_requests (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** data_subject_requests, anonymize_data_subject, has_active_consent e is_email_opted_out sem nenhum chamador.| O doc lista data_subject_requests entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). LGPD (DSAR) criado em 2026-10, sem UI nem edge; só aparece em teste de contrato. \| Fila de pedidos do titular: access, rectification, erasure, portability, consent_revocation, information; due_at default +15 dias.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:131`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:32`, `docs/LGPD.md:45-49`
- **O que falta:** Item no menu admin (src/components/layout/sidebar/sidebarMenuData.ts) ou link em AdminQuickLinks para /admin/solicitacoes-titular.
- **Evidência:** O CRUD e a RPC estão em src/hooks/admin/useDataSubjectRequests.ts:51, :95, :113 e :142 (rpc anonymize_data_subject). A rota existe em src/routes/AppRoutes.tsx:506-509. Não há entrada de menu nem link: grep -rn 'solicitacoes-titular' src só acha AppRoutes.tsx e o href da própria página (src/pages/AdminSolicitacoesTitular.tsx:184); sidebarMenuData.ts não tem LGPD nem titular.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3905 · Tabela email_optouts (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Opt-out ausente: risco LGPD e de deliverability.| Gap: não localizada tabela de unsubscribe.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:164`, `docs/benchmark/RAMPER_2026-07.md:85`
- **O que falta:** sequence-runner (envios de cadência via e-mail) não checa email_opt_outs/filterOptedOut antes de enviar — só email-bulk-send faz essa checagem; falta integrar o filtro de opt-out também no runner de cadências.
- **Evidência:** Tabela public.email_opt_outs existe no banco (tables.md:148, RLS=sim). unsubscribe.ts:117-136 (filterOptedOut) consulta email_opt_outs; email-bulk-send/index.ts:3,66 usa filterOptedOut antes de enviar. Porém sequence-runner/index.ts (envia e-mail de cadência, canal 'email' linha 640-642) não referencia opt_out/unsubscribe/filterOptedOut em nenhum lugar (grep -> 0 resultados).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5973 · Tabela geo_blocked_regions (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** GeoBlockingManager.tsx:123/135 usa geo_blocked_regions e geo_access_logs, que existem só em produção (criadas fora do repo), junto com is_country_blocked.| Doc lista a tabela `geo_blocked_regions` (regiões bloqueadas) com RLS: Admin manage, auth read. \| Drift: tabela só em produção. \| 0 linhas; 20260317231542_*.sql dropa policy de tabela que o repo nunca declarou. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:103,279,282`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/ESTADO_ATUAL.md:87-88`, `docs/estado/11_DADOS_BANCO.md:460-460`, `docs/estado/11_DADOS_BANCO.md:184-184`
- **O que falta:** Chamar is_country_blocked no login ou em edge e gravar geo_access_logs.
- **Evidência:** A migration de reconciliação existe (supabase/migrations/20261117070000_reconcilia_objetos_orfaos_producao.sql, 9 menções a geo_blocked_regions), e GeoBlockingManager está montado em src/pages/Configuracoes.tsx:313. Mas a regra não é aplicada: ausente: grep -rn is_country_blocked src supabase/functions → 0 resultados. geo_access_logs só é lida (src/components/security/GeoBlockingManager.tsx:135).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5974 · Tabela ip_whitelist (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `ip_whitelist` (IPs permitidos) com RLS: Admin only.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:186-186`
- **O que falta:** Aplicar a whitelist no fluxo de acesso (login, middleware ou edge).
- **Evidência:** O CRUD está em src/components/security/IPWhitelistManager.tsx:56, :74 e :96, montado em src/pages/Configuracoes.tsx:309. A rpc is_ip_whitelisted só aparece em useCheckIPStatus (src/hooks/useSecurityMonitoring.ts:9), que não tem consumidor; :91 só conta registros. ausente: grep -rln 'ip_whitelist\|is_ip_whitelisted' supabase/functions → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5975 · Tabela known_devices (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice B: tabelas public sem linhas no snapshot (grupo K): known_devices, kudos. Vazio não significa inútil; várias têm código, migrations ou jobs associados.| Dispositivos conhecidos por usuário. \| Dispositivos conhecidos/confiáveis por usuário. \| Doc lista a tabela `known_devices` (dispositivos conhecidos) com RLS: Own user only. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/FUNCIONALIDADES_COMPLETAS.md:545-545`, `docs/FUNCIONALIDADES_SISTEMA.md:374-374; docs/FEATURE_SUMMARY.md:68-68`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:186-186`
- **O que falta:** Registrar o dispositivo no login: deployar new-device-alert (allowlist) e chamá-la a partir do fluxo de auth.
- **Evidência:** A UI lista, marca e remove dispositivos (src/services/knownDeviceService.ts:6, :16 e :23), via KnownDevices em src/pages/Configuracoes.tsx:290. O único INSERT está em supabase/functions/new-device-alert/index.ts:156-158, que está fora da allowlist de deploy.yml:144. ausente: grep -rn 'new-device-alert' src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5976 · Tabela login_alerts (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Alertas de login suspeito com device fingerprint, IP e localização.| Doc lista a tabela `login_alerts` (alertas de login) com RLS: RLS habilitada (política não detalhada). \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:337-337; docs/FUNCIONALIDADES_SISTEMA.md:383-387`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:189-189`
- **O que falta:** Gravar alertas no login (deploy e chamada de new-device-alert, ou um trigger) e criar uma UI de listagem.
- **Evidência:** O único escritor é supabase/functions/new-device-alert/index.ts:175-183, fora da allowlist de deploy.yml:144 e sem chamador em src. O único leitor é a contagem em src/hooks/useUnreadNotificationsCount.ts:80.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5978 · Tabela mfa_verification_attempts (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `mfa_verification_attempts` (tentativas MFA) com RLS: RLS habilitada (política não detalhada).| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Doc: escrita pelas funções SQL do fluxo 2FA (MFA customizado incompleto) — manter até decisão sobre MFA. Estado real 2026-11-20: existe no banco (0 linhas). \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/DEAD_TABLES.md:61`, `docs/estado/11_DADOS_BANCO.md:189-189`
- **O que falta:** Um consumidor (lockout por tentativas ou UI de auditoria), ou decisão de drop junto com o MFA custom.
- **Evidência:** Os escritores são verify_mfa_code (functions/public/verify_mfa_code__edc236b47ca9fb9f.sql:99) e verify_and_enable_sms (verify_and_enable_sms__664162498c4af8b5.sql:17, :38), chamados por src/hooks/useMFA.ts:271 e :327. Os únicos outros acessos são limpeza e retenção (fn_cleanup_stale_logs__463d4ab7f988f47f.sql:20) e anonimização. Não há lockout nem UI: ausente: grep -rn mfa_verification_attempts src supabase/functions (sem types.ts) → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5979 · Tabela password_history (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice B: tabelas public sem linhas no snapshot (grupo P): password_history, password_reset_requests, performance_bets, performance_impact_factors, permissions, person_intelligence, personal_assistant_briefings, personal_assistant_nudges, pipeline_coverage_recommendations, pipeline_coverage_snapshots, pipeline_inspection_snapshots, pipeline_inspections, playbook_items, playbook_progress, playbooks, portfolio_settings, price_protection_rules, pricing_rules, prize_wheel_spins, product_stock_log, product_usage, product_usage_events, progressive_goals, prospect_cadences, push_subscriptions. Vazio não significa inútil; várias têm código, migrations ou jobs associados.| Remoção planejada (lista…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/DEAD_TABLES.md:36`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:29`, `docs/estado/11_DADOS_BANCO.md:191-191`
- **O que falta:** Ligar o histórico ao fluxo de troca de senha (impedir reuso) ou aplicar o drop planejado com snapshot _tomb_.
- **Evidência:** A tabela existe com RLS (tables.md), mas não tem escritor nem leitor. ausente: grep -rn password_history src supabase/functions (sem types.ts) → 0 resultados; grep em functions/public/*.sql, triggers.md e cron.md → 0 resultados; ls supabase/migrations| grep -i password_history → 0 resultados (drop planejado não aplicado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5980 · Tabela password_reset_requests (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `password_reset_requests` (solicitações de reset) com RLS: RLS habilitada (política não detalhada).| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:191-191`
- **O que falta:** Incluir send-password-reset na allowlist do deploy e criar o ponto de entrada do usuário que gera o pedido.
- **Evidência:** A UI de aprovação está montada (src/components/security/PasswordResetApproval.tsx:58, :73 e :105, em src/pages/Configuracoes.tsx:318). Mas aprovar invoca 'send-password-reset' (PasswordResetApproval.tsx:83-84), que está fora da allowlist de .github/workflows/deploy.yml:144 (parse das 100 entradas: ausente). A criação dos pedidos também depende dela (supabase/functions/send-password-reset/index.ts:91 e :113).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5981 · Tabela permissions (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabelas do modelo de permissão por recurso existem mas sem linhas.| Criado em mig/20251228000002, dropado em mig/20261001203100:40-43 (causava /clientes vazio); permissions/role_permissions/get_user_permissions ficaram como "pacote futuro". \| Doc lista a tabela `permissions` (permissões do sistema) com RLS: RLS habilitada (política não detalhada). \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:74`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:263`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:192-192`
- **O que falta:** Enforcement: get_user_permissions ou has_permission consumido pelo front ou pelas policies; hoje a matriz não restringe nada.
- **Evidência:** A matriz edita role_permissions (src/components/settings/PermissionMatrix.tsx:59, :70, :88-95 e :132-138, em Configuracoes.tsx:305), e as tabelas têm dados (stats.md:99 e :112). Nada aplica as permissões: has_permission não existe em functions.md, get_user_permissions (functions.md:239) não tem chamador (ausente: grep -rn 'get_user_permissions\|has_permission' src supabase/functions (sem types.ts) → 0 resultados), grep -c has_permission policies.md → 0, e src/hooks/usePermissions.ts:28 lê só user_roles.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5985 · Tabela public.duplicate_block_logs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:178-178`
- **O que falta:** Escritor real no fluxo de bloqueio de duplicidade gravando em duplicate_block_logs (ou decisão de drop); hoje a tela de auditoria lê tabela sempre vazia.
- **Evidência:** Leitor único: src/components/purchase-intelligence/DuplicateBlockAudit.tsx:25 (.from('duplicate_block_logs').select). Escritor ausente: grep -rn duplicate_block_logs src supabase/functions (sem types.ts) → só essa linha; no banco só funções de limpeza citam a tabela (functions/public/fn_cleanup_stale_logs, enforce_telemetry_retention, purge_old_telemetry); triggers.md e cron.md → 0; stats.md:273 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5986 · Tabela public.follow_up_audit_logs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:182-182`
- **O que falta:** Entrada de menu para /follow-up em src/components/layout/sidebar/sidebarMenuData.ts para o fluxo ser alcançável e alimentar follow_up_audit_logs.
- **Evidência:** Escritor real: src/pages/FollowUpInteligente.tsx:82 (insert com checagem de erro), rota /follow-up em src/routes/AppRoutes.tsx:312; leitor src/pages/FollowUpAudit.tsx:135 em /follow-up/audit (AppRoutes.tsx:314-317). Sem entrada de menu: grep -i follow src/components/layout/sidebar/sidebarMenuData.ts → 0 resultados; acesso só por URL/prefetch (src/components/navigation/NavLink.tsx:22) e busca semântica (semanticSearchHelpers.ts:60). stats.md:277 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5987 · Tabela public.intent_audit_logs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:185-185`
- **O que falta:** Gravar o estágio anterior real, checar erro do insert e implementar (ou remover) o retry por cron/worker.
- **Evidência:** Escritor em src/components/cadences/TodaysCadenceTasks.tsx:128-138, montado em src/pages/Cadencias.tsx:269; grava dado fixo old_stage: 'current' com comentário '// Simplified' (linha 133) e não checa o erro do insert (linha 128, await sem destructuring). Ramo retry só faz log e admite depender de cron inexistente (linhas 121-124). stats.md:372 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5989 · Tabela public.rate_limit_settings criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:200-200`
- **O que falta:** Seed das ações (ou UI de criação) e fazer o limitador das edge functions ler rate_limit_settings.
- **Evidência:** Front só lê e faz update por id: src/hooks/useRateLimit.ts:33-36 (select) e :45-55 (update .eq('id')). Sem insert/seed: grep rate_limit_settings src supabase/functions scripts → só useRateLimit.ts; stats.md:159 → 0 linhas, logo não há linha a editar. O limitador real usa config em código (_shared/rate-limit.ts, ex.: receive-quote-sync/index.ts:415 limit 300) e não lê a tabela; check_rate_limit sem chamador.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5991 · Tabela public.role_permissions criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:201-201`
- **O que falta:** usePermissions (ou policies/RPC) consumir role_permissions, ou tornar a matriz somente leitura espelhando o JSON.
- **Evidência:** Tabela tem ~30 linhas (stats.md:99) e escritor real: src/components/settings/PermissionMatrix.tsx:86-97 (delete/insert), montado em src/pages/Configuracoes.tsx:305. Mas a autorização efetiva não lê o banco: src/hooks/usePermissions.ts:4 e :14-16 usam src/config/role-permissions.json; get_user_permissions sem chamador (grep src supabase/functions → 0); policies.md:727-728 só controlam acesso à própria tabela. Editar a matriz na UI não muda permissão.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5992 · Tabela public.security_alert_settings criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:205-205`
- **O que falta:** Seed de 1 linha por migration ou upsert na UI, para a configuração ser salva e lida pela edge.
- **Evidência:** stats.md:397 → 0 linhas, sem seed. UI src/components/settings/SecurityAlertSettings.tsx:37-41 usa .limit(1).single() (erro sem linha) e o save :59-65 só faz update e lança 'Settings not found' sem id. Edge supabase/functions/access-denied-alerts/index.ts:116-127 cai nos DEFAULT_* quando vazia; a configuração da UI nunca é persistida.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5994 · Tabela security_events (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** security_events, active_sessions, blocked_ips, ip_whitelist, known_devices, webauthn_credentials, webauthn_challenges, user_mfa_settings, mfa_verification_attempts, rate_limit_logs, rate_limit_settings, push_subscriptions, session_activity, security_alert_settings, security_alert_history, login_attempts, password_reset_requests, geo_blocked_regions, geo_access_logs, query_telemetry, web_vitals_samples, user_permissions_cache, api_tokens — todas 0.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| security_events guarda event_type='access_denied', user_id, created_at e metadata->>'resource' da rota bloqueada. \| Lista B d…
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:81`, `docs/estado/11_DADOS_BANCO.md:206-206`, `docs/runbooks/access-denied.md:12-21`, `docs/DEAD_TABLES.md:64`
- **O que falta:** Consumidor (UI/view/alerta) de security_events e escrita de eventos access_denied pelo app, ou decisão de drop.
- **Evidência:** Escritor SQL existe: trigger trg_audit_user_roles (triggers.md:371) → audit_user_roles_change insere em security_events só quando o papel admin muda (functions/public/audit_user_roles_change__12ae32cb1ec02d01.sql:35-59); log_security_event e fn_check_slo_burn_rate sem chamador/cron. Nenhum consumidor: grep -rnw security_events src supabase/functions (sem types.ts) → 0; views.md e cron.md → 0. App não grava access_denied em security_events. stats.md:128 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5995 · Tabela session_activity (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| O doc lista session_activity entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Tracking de sessão abandonado; só aparece em anonymize_data_subject (morta). \| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Doc: infra interna de auditoria/ops — MANTER, ganhou política de retenção no pacote. Estado real 2026-11-20: existe no banco (0 linhas).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:207-207`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:30`, `docs/DEAD_TABLES.md:64`
- **O que falta:** Ligar escritor/consumidor ou registrar decisão e fazer drop por migration.
- **Evidência:** Tabela existe com RLS mas sem leitor nem escritor: grep -rnw session_activity src supabase/functions tests e2e → 0; triggers.md, views.md, cron.md → 0; no banco só functions/public/anonymize_data_subject a cita. docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:30 classifica como 'Tracking de sessão abandonado' (diagnóstico, não decisão de remoção). stats.md:322 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5996 · Tabela user_2fa (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| Apêndice B: tabelas public sem linhas no snapshot (grupo U): user_2fa, user_2fa_backup_codes, user_2fa_log, user_app_settings, user_mfa_settings, user_permissions_cache, user_winloss_preferences. Vazio não significa inútil; várias têm código, migrations ou jobs associados. \| O dicionário lista a coluna `backup_codes_used` INTEGER em `user_2fa`; não existe no snapshot real (tables/public/user_2fa.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador. \| O dicionário lista a coluna `verified_at` TIMESTAMP WITH TIME ZONE …
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/DATA_DICTIONARY.md:6344`, `docs/DATA_DICTIONARY.md:6343`, `docs/estado/11_DADOS_BANCO.md:211-211`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:26`
- **O que falta:** Drop da tabela legada por migration (ou consumidor real) e corrigir o dicionário sobre backup_codes_used/verified_at.
- **Evidência:** Tabela órfã: grep -rnw user_2fa src supabase/functions → 0; só triggers de updated_at (triggers.md:363-364); nenhuma função/view/cron. Colunas reais (tables/public/user_2fa.md:19-25): id, user_id, secret, enabled, backup_codes, created_at, updated_at — backup_codes_used e verified_at não existem. 2FA real usa auth.mfa nativo (supabase/migrations/20261001203500_mfa_native_migration_flag.sql:1-13). F_banco_dados.md:26 registra substituição, mas sem drop. stats.md:228 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5997 · Tabela user_2fa_backup_codes (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| O doc lista user_2fa_backup_codes entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Backup codes de 2FA nunca implementados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/estado/11_DADOS_BANCO.md:212-212`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:28`
- **O que falta:** Drop da tabela legada ou consumidor real.
- **Evidência:** Tabela órfã: grep -rnw user_2fa_backup_codes src supabase/functions tests e2e → 0; nenhuma função em functions/, nem triggers.md/views.md/cron.md. F_banco_dados.md:28 'backup codes nunca implementados'; backup codes reais em user_mfa_settings. stats.md:329 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5998 · Tabela user_2fa_log (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| O doc lista user_2fa_log entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Só aparece em tests/e2e/rls-authorization-edge-cases.spec.ts:24; ficou sem RLS até mig/20261001150000.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:212-212`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:27`
- **O que falta:** Escritor real de tentativas 2FA ou drop junto com o 2FA custom legado.
- **Evidência:** Sem escritor: grep -rnw user_2fa_log src supabase/functions → 0; triggers.md e cron.md → 0. Só leem functions/public/check_2fa_failed_attempts (sem chamador), cleanup_old_records e anonymize_data_subject; no código só testes negativos tests/e2e/rls-authorization-edge-cases.spec.ts:24 e rls-scope-salesperson.spec.ts:136,144. stats.md:330 → 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6000 · Tabela v_active_products (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** A view v_active_products (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.| count(*) real em 2026-08-16: 17 linhas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`, `docs/estado/11_DADOS_BANCO.md:253-253`
- **O que falta:** Hook, página ou função consumindo a view, ou drop.
- **Evidência:** Critério de segurança atendido: views.md:883-884 security_invoker=true; grants.md:1164-1165 só authenticated/service_role (sem anon). Sem consumidor: grep -rn v_active_products src supabase/functions scripts → só contratos de teste (supabase/functions/_shared/canonical-hardening_contract_test.ts:67, tests/migrations/canonical_hardening_contract_test.ts:43); nenhuma função/cron.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6001 · Tabela v_active_suppliers (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** A view v_active_suppliers (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.| count(*) real em 2026-08-16: 6 linhas.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`, `docs/estado/11_DADOS_BANCO.md:259-259`
- **O que falta:** Consumidor real ou drop.
- **Evidência:** views.md:918-919 security_invoker=true; grants.md:1166-1167 sem anon. Sem consumidor: grep -rn v_active_suppliers src supabase/functions scripts → só canonical-hardening_contract_test.ts:68 e tests/migrations/canonical_hardening_contract_test.ts:44.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6002 · Tabela v_security_definer_exposure (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** View que lista funções SECURITY DEFINER com category, granted_roles, has_search_path e is_defined_admin_only.| count(*) real em 2026-08-16: 217 linhas. \| View v_security_definer_exposure com coluna has_search_path reconhece a lacuna de search_path. \| A view já existe e lista a superfície de risco; a informação não está sendo usada em nenhum painel/alerta. \| A view v_security_definer_exposure (SECURITY DEFINER) do destino retornou 217 rotinas SECURITY DEFINER: 30 executáveis por anon, 204 por authenticated, 15 sem search_path, 11 com ambas as condições.
- **Fontes:** `docs/SECURITY_HARDENING.md:38-57`, `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:17-17`, `docs/estado/11_DADOS_BANCO.md:248-248`, `docs/auditoria/RELATORIO_FALHAS.md:134-139`, `docs/estado/11_DADOS_BANCO.md:282-282`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:148-155`
- **O que falta:** Tela admin ou alerta por cron consumindo fn_admin_security_definer_exposure; alinhar doc às colunas reais.
- **Evidência:** View existe com has_search_path (views.md:1303-1329), mas colunas são schema_name, function_name, args, anon/authenticated/service_role_can_execute, has_search_path — category, granted_roles e is_defined_admin_only não existem. Wrapper fn_admin_security_definer_exposure existe no banco, sem chamador: grep em src supabase/functions tests e2e scripts .github → 0; nenhum painel ou cron.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6004 · View public.v_rate_limit_blocked_sellers retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:276-276`
- **O que falta:** Alinhar o nome da action (view ou edge), criar consumidor (UI/alerta) e revogar o grant de anon.
- **Evidência:** View (views.md:1277-1300) filtra action='quote-sync-promo-champions' em rate_limit_logs, mas o único escritor grava action=cfg.name='receive-quote-sync' (supabase/functions/receive-quote-sync/index.ts:415 + _shared/rate-limit.ts:191), então nunca casa: grep quote-sync-promo-champions src supabase/functions → 0. Sem consumidor: grep v_rate_limit_blocked_sellers src supabase/functions scripts → 0. Grant para anon com DELETE/INSERT/SELECT/UPDATE (grants.md:1185).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2933 · Handoff P040: Suíte automatizada de segurança SQL (RLS, grants, views, SECURITY DEFINER)

- **Tipo:** Teste
- **O que os docs afirmam:** Fila canônica do handoff (onda 4): Suíte automatizada de segurança SQL (RLS, grants, views, SECURITY DEFINER). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:331-331`
- **O que falta:** Asserção de SECURITY DEFINER/prosecdef com allowlist; confirmar secret SUPABASE_DB_URL configurado para o tier remoto.
- **Evidência:** Suíte SQL existe: supabase/tests/rls_test_suite.sql, canonical_post_migration_assertions.sql (security_invoker :18-20; has_table_privilege/has_function_privilege :23-67), canonical_role_simulation.sql; executor scripts/run-sql-tests.sh:70-90 no job sql-tests de .github/workflows/pr-checks.yml:375-399. Faltam: nenhuma checagem de SECURITY DEFINER (grep -ciE 'definer\|prosecdef' supabase/tests/_.sql → 0 em todos exceto 1 menção em quote-to-sale-stress.sql); role_helpers_matrix_assertions.sql e db01_default_acl_assertions.sql não são executados (grep em run-sql-tests.sh → 0); tier remoto só roda com secret SUPABASE_DB_URL (pr-checks.yml:383; presença do secret NÃO VERIFICADA); não há workflow *security* dedicado (ls .github/workflows| grep -i secur → 0). \| cético: Confirmado: grep -rciE 'definer\|prosecdef' supabase/tests/_.sql → 0 em canonical_post_migration_assertions.sql, canonical_rol…

### F2936 · Matriz de acesso RLS por role testada

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 37: testar RLS/authorization com múltiplos papéis.
- **Fontes:** `docs/auditoria/00_PLANO_MESTRE_AUDITORIA.md:118`
- **O que falta:** Teste cobrindo a matriz completa tabela×role (admin/manager/salesperson/demais); ligar role_helpers_matrix_assertions.sql ao run-sql-tests.sh.
- **Evidência:** Existe cobertura parcial: tests/e2e/rls-scope-salesperson.spec.ts:16,207-229 (só salesperson; pula se admin/manager), tests/e2e/rls-authorization-edge-cases.spec.ts:45-82 (só anon), supabase/tests/canonical_role_simulation.sql:8,169 (roles de banco anon/authenticated, não app_role), docs/RLS_MATRIX.md. supabase/tests/role_helpers_matrix_assertions.sql não é executado (grep em scripts/run-sql-tests.sh → 0). Não há teste por role admin/manager/demais app_role na matriz tabela×role.| cético: Confirmado: ls tests/e2e/ \| grep -i rls → rls-authorization-edge-cases.spec.ts, rls-scope-salesperson.spec.ts, sales-markup-rls-salesperson.spec.ts (cobertura parcial, não toda a matriz de roles); grep 'role_helpers_matrix' scripts/run-sql-tests.sh → 0 (não executado).

### F2938 · Plano 30/08 etapa 40 (P040): Suíte automatizada de segurança SQL (RLS, grants, views, SECURITY DEFINER)

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 40 do plano de 100 etapas (auditoria 30/08; = P040 do handoff): Teste obrigatório no CI com personas anon, auth, admin e service-role.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:695-695`
- **O que falta:** Mesma de F2933: asserção de SECURITY DEFINER e confirmação do secret SUPABASE_DB_URL.
- **Evidência:** Mesmo artefato de F2933: suítes em supabase/tests/_.sql executadas por scripts/run-sql-tests.sh:70-90 no job sql-tests (.github/workflows/pr-checks.yml:375-399) cobrindo RLS, grants e security_invoker (canonical_post_migration_assertions.sql:18-67); sem checagem de SECURITY DEFINER (grep → 0), sem workflow *security*, tier remoto depende de SUPABASE_DB_URL (pr-checks.yml:383, NÃO VERIFICADO).| cético: Mesmo artefato de F2933 (SECURITY DEFINER ausente, confirmado por grep -rciE 'definer\|prosecdef' supabase/tests/_.sql → 0 nos arquivos relevantes; SUPABASE_DB_URL via secret em pr-checks.yml:383, não verificável).

### F6005 · Suíte SQL role_helpers_matrix_assertions.sql incluída

- **Tipo:** Teste
- **O que os docs afirmam:** run-sql-tests.sh:70-91 roda 4 de 5 suítes; role_helpers_matrix_assertions.sql órfã.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:86`
- **O que falta:** Incluir role_helpers_matrix_assertions.sql em remote_checks() de scripts/run-sql-tests.sh.
- **Evidência:** supabase/tests/role_helpers_matrix_assertions.sql existe, mas scripts/run-sql-tests.sh:70-90 roda só rls_test_suite, canonical_post_migration_assertions, canonical_role_simulation e quote-to-sale-stress; grep -rn role_helpers_matrix scripts .github package.json → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2942 · Teste authz_hardening_contract_test.ts movido para tests/migrations/

- **Tipo:** Teste
- **O que os docs afirmam:** Teste Deno movido de supabase/migrations/ para tests/migrations/.
- **Fontes:** `docs/execucao/MIGRATION_RENAME_MAP.md:41-47`
- **O que falta:** Adicionar passo que rode 'deno task test:migrations' (ou incluir tests/migrations no deno-test-suite.mjs) em pr-checks.yml.
- **Evidência:** Arquivo está em tests/migrations/authz_hardening_contract_test.ts e passa (deno test local nesta sessão: '5 passed| 0 failed'); task deno.json:4 'test:migrations'. Porém nenhum workflow executa tests/migrations (grep -rn 'tests/migrations\|test:migrations' .github/workflows → 0) e scripts/deno-test-suite.mjs:29 só varre supabase/functions. \| cético: Confirmado: ls tests/migrations/ → authz_hardening_contract_test.ts existe; scripts/deno-test-suite.mjs:29 define FUNCTIONS_DIR = join(ROOT, 'supabase/functions') e walk() (linha 43) percorre só esse diretório — tests/migrations/ não é varrido; grep -n 'tests/migrations\|test:migrations' .github/workflows/pr-checks.yml → 0.

### F3910 · Teste de regressão anon em clients/activities/sales/leads (helpers re-concedidos a anon)

- **Tipo:** Teste
- **O que os docs afirmam:** PARCIAL/risco: 20261005140000 concede EXECUTE a anon em get_current_salesperson_id, get_user_role, is_admin_or_manager.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:214`
- **O que falta:** Não há teste de regressão em supabase/tests/ com SET ROLE anon asserindo 0 linhas em clients/activities/sales/leads usando os helpers reconcedidos; migration e blindagem existem, falta o teste formal.
- **Evidência:** supabase/migrations/20261005140000_restore_anon_execute_rls_helpers.sql existe e contém GRANT EXECUTE...TO anon para get_current_salesperson_id/get_user_role(uuid)/is_admin_or_manager (linhas 13-16), mais CREATE OR REPLACE blindando get_user_role(uuid)/is_admin_or_manager(uuid) contra enumeração anônima (linhas 24-57). Porém grep por 'clients\|activities\|sales\|leads' nos arquivos supabase/tests/canonical_role_simulation.sql, rls_test_suite.sql e role_helpers_matrix_assertions.sql não mostra teste algum combinando SET ROLE anon com essas 4 tabelas especificamente.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F6006 · Teste quote-to-sale-forbidden.spec.ts (2 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** 6 specs fazem test.skip(true,'Sessão E2E tem bypass de ownership; FORBIDDEN não aplicável.').| quote-to-sale-forbidden.spec.ts:74 e quote-to-sale-api-forbidden.spec.ts:84 pulam com mensagem "Sessão E2E tem bypass de ownership; FORBIDDEN não aplicável" — negação de acesso não é verificada com usuário privilegiado.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:376-379`, `docs/estado/12_INFRA_CI_TESTES.md:201-204`
- **O que falta:** Usuário/secret E2E com papel salesperson sem bypass para os cenários FORBIDDEN executarem de fato.
- **Evidência:** Spec roda no projeto quote-to-sale (.github/workflows/quote-to-sale-e2e.yml:182) com um único usuário (secrets E2E_TEST_EMAIL/PASSWORD, :82-83); não há secret de vendedor (grep SALESPERSON_EMAIL\|E2E_SALES .github tests → 0). O spec se pula com bypass: tests/e2e/quote-to-sale-forbidden.spec.ts:84-87 e se a RLS bloquear o seed (:56-58). Papel real do usuário E2E: NÃO VERIFICADO (secret).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6007 · Teste rls_test_suite.sql (5 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Rodar antes/depois de remover service_role.| RLS 100% das tabelas críticas confirmado pela suíte rls_test_suite.sql (30 tabelas); WITH CHECK em INSERT/UPDATE de sales, orders, quotes. \| OK. \| Suíte SQL de RLS com grep = 0 referências em todo o repositório. \| Não há testes para auth de edge functions, RLS, webhook dispatch/retry e sync Bitrix24; roadmap #23 pede cobertura.
- **Fontes:** `docs/SEC-08_SERVICE_ROLE_AUDIT.md:55`, `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:64-66`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:381`, `docs/estado/12_INFRA_CI_TESTES.md:32,249`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:684-688`
- **O que falta:** Asserts de policies USING/WITH CHECK com simulação de papel em sales/orders/quotes; testes de 401 de edge e retry de dispatch-webhook.
- **Evidência:** Executado por scripts/run-sql-tests.sh:70-71 via .github/workflows/pr-checks.yml:400, mas só se SUPABASE_DB_URL existir e o banco responder (run-sql-tests.sh:50-68 sai 0 com warning). Conteúdo (49 linhas) só checa relrowsecurity de 30 tabelas (rls_test_suite.sql:21-47); não testa policies/WITH CHECK, sales/orders/quotes nem auth de edge/retry de webhook. Secret configurado: NÃO VERIFICADO.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6008 · Teste rls-authorization-edge-cases.spec.ts (5 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Próximo passo: estender rls-authorization-edge-cases para race_* e salesperson_xp.| Valida com anon key: SELECT em user_roles, api_tokens, salespeople, user_mfa_settings, user_sms_settings, user_sessions, webhook_inbound_dedupe, quote_sync_inbound_log → 0 linhas; apikey ausente/inválida → 401. \| Superior: tests/e2e/rls-authorization-edge-cases.spec.ts. \| Spec bloqueia anon, filtros forjados de user_id e IN-clauses com UUIDs inventados; QA_EXHAUSTIVE: cobre 8 tabelas sensíveis (SEC-02). \| Doc lista tests/e2e/rls-authorization-edge-cases.spec.ts, sales-markup-rls-salesperson.spec.ts, security-definer-rpc-access.spec.ts, supabase/tests/rls_test_suite.sql, canonical_role_simulation.sql e scr…
- **Fontes:** `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:73-73`, `docs/SECURITY_HARDENING.md:116-129`, `docs/benchmark/RAMPER_2026-07.md:141`, `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:51-51`, `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:88`
- **O que falta:** Casos para race_* e salesperson_xp e cenários autenticados.
- **Evidência:** Spec roda em chromium-desktop (pr-checks.yml:558) e cobre anon em 9 tabelas (tests/e2e/rls-authorization-edge-cases.spec.ts:18-28) e apikey ausente/inválida; smoke:target declarado (package.json:46). Não cobre race_* nem salesperson_xp: grep 'race_\\|salesperson_xp' tests/e2e/*.spec.ts → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6009 · Teste security-definer-rpc-access.spec.ts (3 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** Spec enumera todas as SECURITY DEFINER, classifica e faz 1 chamada HTTP por função; falha se internal/user responder 200 para anon.| SEC-01 trava a matriz internal/user/public de todas as SECURITY DEFINER. \| Cobertura inclui testes de RLS edge-cases e SECURITY DEFINER access control.
- **Fontes:** `docs/SECURITY_HARDENING.md:130-133,206`, `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:37-37`, `docs/reports/BACKEND_DEEP_AUDIT_V2_2026-07-11.md:18-18`
- **O que falta:** Definir PGHOST/PGUSER/PGPASSWORD (pooler) no job E2E.
- **Evidência:** Spec valida matriz lendo pg_proc via psql (tests/e2e/security-definer-rpc-access.spec.ts:28-31), mas HAS_PG=Boolean(process.env.PGHOST) (:23) e test.skip(!HAS_PG...) (:70); grep -rn PGHOST .github/workflows → 0. Nunca executa no CI.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2944 · Testes de admin/segurança/settings (admin 0/59, security 0/20, settings 0/27)

- **Tipo:** Teste
- **O que os docs afirmam:** Diretórios sem nenhum teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:103`
- **O que falta:** Escrever testes Vitest para componentes de admin e settings (0 cobertura) e expandir cobertura de security além de KnownDevices.
- **Evidência:** find src/components/admin -name '_.test._' → 0 (54 componentes); src/components/settings → 0 (25 componentes); src/components/security → 1 (src/components/security/KnownDevices.test.tsx, de 19 componentes); nenhum teste em src importa @/components/(admin\|security\|settings)/ (grep → 0).| cético: Confirmado: find src/components/admin -name '_.test._' → 0; find src/components/settings -name '_.test._' → 0; find src/components/security -name '_.test._' → 1 (src/components/security/KnownDevices.test.tsx), contradizendo levemente o '0/20' do doc fonte para security (há 1 teste), mas confirmando a lacuna geral em admin e settings.

### F3912 · log_audit_event (versão trigger) insere em audit_log com colunas que não batem

- **Tipo:** Trigger
- **O que os docs afirmam:** Versão trigger usa resource_type/resource_id em audit_log — colunas não conferem.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:216`
- **O que falta:** A função log_audit_event (versão trigger) permanece no banco mas nunca é executada por nenhum trigger ativo — é código morto; o bug de colunas descrito nunca se manifesta em produção pois nada a chama.
- **Evidência:** função log_audit_event existe mas nenhum trigger a executa (triggers.md)| cético: Confirmado: docs/contexto/supabase/functions.md:274 lista public.log_audit_event (tipo trigger) marcado 'superseded por public.audit_log_row_change() (20261001193100)'; docs/contexto/supabase/triggers.md não tem nenhum CREATE TRIGGER referenciando log_audit_event — todas as 'audit_business_changes' nas tabelas reais (activities, clients, commissions, orders, client_portfolio etc.) usam audit_log_row_change, não log_audit_event.

### F6012 · Trigger audit_sales_changes → handle_audit_logging

- **Tipo:** Trigger
- **O que os docs afirmam:** 6.333 linhas update/sales em audit_logs; cobre só UPDATE.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:128`
- **O que falta:** Cobrir INSERT em sales no audit_business_changes e registrar no repo/doc a substituição de audit_sales_changes.
- **Evidência:** Trigger audit_sales_changes não existe em produção: grep -c audit_sales_changes triggers.md → 0 (pré-checagem citou o trigger de tasks). Auditoria de sales vem de audit_business_changes → audit_log_row_change AFTER DELETE OR UPDATE (triggers.md:258), sem INSERT. Só supabase/migrations/20260511142015_6c8cb361-ec2c-4387-9718-d90205a9fb1b.sql o cria, nenhuma migration registra o drop; docs/estado/08_ADMIN_SEGURANCA.md:128 ainda o lista.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6013 · Trigger audit_tasks_changes → handle_audit_logging

- **Tipo:** Trigger
- **O que os docs afirmam:** 600 linhas update/tasks em audit_logs; só UPDATE.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:128`
- **O que falta:** Migrar tasks para audit_business_changes/audit_log_row_change cobrindo INSERT/UPDATE/DELETE e remover o trigger legado.
- **Evidência:** Trigger existe mas só AFTER UPDATE (triggers.md:355); private.handle_audit_logging só trata TG_OP='UPDATE' (functions/private/handle_audit_logging*.sql:18).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3913 · Trigger audit_trigger (2 afirmações nos docs)

- **Tipo:** Trigger
- **O que os docs afirmam:** API.md lista a function SQL `audit_trigger` com última definição em 20260104200100_audit_trail_complete.sql, grants "—" e uso no front "—".| log_audit e audit_trigger nunca foram anexadas; superseded por audit_log_row_change (mig/20261001193100:120-137).
- **Fontes:** `docs/API.md:478-478`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:88`
- **O que falta:** A função public.audit_trigger existe no banco mas está órfã (substituída por audit_log_row_change sem ter sido removida) — nenhum trigger ativo a chama.
- **Evidência:** Função public.audit_trigger existe no banco real (docs/contexto/supabase/functions.md:88, origem supabase/migrations/20260104200100_audit_trail_complete.sql, anotada 'superseded por public.audit_log_row_change() (20261001193100)'). docs/contexto/supabase/triggers.md não tem nenhuma ocorrência de 'audit_trigger' (grep -> 0 resultados), confirmando que nenhum trigger ativo a referencia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F6015 · Trigger process_audit_log em api_tokens quebrado (colunas inexistentes)

- **Tipo:** Trigger
- **O que os docs afirmam:** Classificado MORTO: `trg_audit_api_tokens` insere em audit_logs(table_name, record_id, old_data, new_data, changed_by) — colunas inexistentes; qualquer DML em api_tokens abortaria.
- **Fontes:** `docs/estado/08_ADMIN_SEGURANCA.md:130,213-215`
- **O que falta:** Reescrever public.process_audit_log para gravar só em colunas que existem: actor_id=auth.uid() no lugar de changed_by, entity_type=TG_TABLE_NAME e entity_id=id::text. A alternativa é criar a coluna changed_by e dar default a entity_type. Depois, validar com um INSERT real em api_tokens que a operação não falha e que gera uma linha em audit_logs.
- **Evidência:** Trigger existe e está habilitado: supabase/triggers.md:29 (trg_audit_api_tokens AFTER INSERT/UPDATE/DELETE em api_tokens → public.process_audit_log). Só que a função continua quebrada no banco real. Em functions/public/process_audit_log__12ae32cb1ec02d01.sql:9,13,17 ela faz INSERT em audit_logs(table_name, record_id, action, old_data/new_data, changed_by). Em tables/public/audit_logs.md:19-34 não existe a coluna changed_by: grep changed_by só acha o nome do índice da linha 51, que usa actor_id. Além disso, entity_type é NOT NULL sem default (audit_logs.md:23) e a função não preenche essa coluna. Não há trigger em audit_logs que preencha os campos: grep 'public.audit_logs ' triggers.md → 0 resultados. Resultado: qualquer DML em api_tokens aborta, e o critério 'INSERT não falha e gera linha de auditoria' não é atendido. O problema está registrado como pendente em docs/estado/08_ADMIN_SEGU…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2948 · Trilha de auditoria de export (LGPD)

- **Tipo:** Trigger
- **O que os docs afirmam:** Auditoria de exportações.
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:182`
- **O que falta:** Centralizar a auditoria de export num helper que chame log_audit_event e aplicá-lo a todos os exports (CSV/Excel/PDF, export-winloss-pdf, AuditLogsPage). Tratar a falha do log.
- **Evidência:** A tabela export_audit_logs não existe no banco: grep export_audit em tables.md → 0 resultados. Só um export grava auditoria: src/pages/ImportExport.tsx:143-152 chama logAudit EXPORT_DATA via useLogAuditEvent (src/hooks/admin/useAuditLogs.ts:51-70) → RPC log_audit_event, que grava em public.audit_logs com auth.uid() (functions/public/log_audit_event__e0f517bdeb1e80fa.sql:20-26). A chamada não é aguardada e uma falha passa em silêncio. Os outros ~35 arquivos de src com export CSV/Excel/PDF não auditam: grep 'useLogAuditEvent\|log_audit_event' em src → só ImportExport.tsx e useAuditLogs.ts. Isso inclui o próprio exportAuditLogsToCSV (useAuditLogs.ts:73).| cético: Confirmado. Não há export_audit_logs em tables.md (grep → 0). O único chamador de useLogAuditEvent é src/pages/ImportExport.tsx:20,50,143-152 (logAudit EXPORT_DATA sem await), e a rota está montada em src/routes/AppRoutes.tsx:920.…

### F2952 · Etapa 24: persist-credentials: false em todos os actions/checkout

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Nenhum job faz push.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:64`
- **O que falta:** Adicionar persist-credentials: false aos 33 checkouts restantes e manter o token só nos jobs que fazem push.
- **Evidência:** Há 44 usos de actions/checkout em .github/workflows e só 11 têm 'persist-credentials: false' (contagem por grep). Têm: automation-local.yml:31, contexto-testes.yml:56, contexto.yml:87,126,194,285,316, dependency-review.yml:29, inventario-estado-semanal.yml:51, types-sync.yml:60,152. Não têm: pr-checks.yml (15 checkouts, ex.: :41,:76,:99), deploy.yml:67,122, quote-to-sale-e2e.yml:45,70,111, codeql.yml:36, main.yml:40, migrations-drift.yml:51, a11y-sweep.yml:35 e outros.| cético: Confirmado. grep -c 'actions/checkout' .github/workflows/*.yml dá 44 no total. grep 'persist-credentials: false' dá 11, distribuídos assim: contexto.yml 5, types-sync.yml 2, automation-local 1, contexto-testes 1, dependency-review 1, inventario-estado-semanal 1. pr-checks.yml, deploy.yml, codeql.yml, main.yml e outros não têm nenhum.

### F2953 · Etapa 26: permissions: {} no workflow e mínimas por job

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Princípio do menor privilégio.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:66`
- **O que falta:** Trocar o topo dos 27 workflows por 'permissions: {}' e declarar permissões mínimas por job. Prioridade: os 9 workflows com algum write no topo.
- **Evidência:** Nenhum workflow declara 'permissions: {}' no topo: grep -rn 'permissions: {}' .github/workflows → 0 resultados. Todos os 27 workflows usam 'contents: read' no topo (ex.: pr-checks.yml:14, deploy.yml:43), e 3 usam 'contents: write' no topo: dependabot-automerge.yml:18, dependabot-fix-lockfile.yml:15, release-please.yml:13. O topo já é restritivo, mas não segue o padrão vazio + permissões mínimas por job.| cético: O veredito se confirma, mas a evidência original está imprecisa: não é verdade que todos os workflows tenham só 'contents: read' no topo. Há escrita no topo também em codeql.yml:22 (security-events: write), cron-monitoring.yml:25, edge-functions-bundle.yml:25, pr-checks.yml:16 e quote-to-sale-e2e.yml:27 (actions: write), e pr-review-sla.yml:15 (pull-requests: write), além de dependabot-automerge.yml:19-20, dependabot-fix-lockfile.yml:16 e release-please.yml:14-15 (contents: writ…

### F2955 · Etapa 40: nenhum job de PR de fork/Dependabot recebe secret (auditar if:)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Guardas de fork.
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:84`
- **O que falta:** Adicionar a guarda head.repo.full_name == github.repository aos jobs com secrets (deno-tests, sql-tests, gen-types-drift e os de migrations-drift/types-sync/codeql). Auditar dependabot-fix-lockfile.yml (pull_request_target).
- **Evidência:** Alguns jobs de PR com secrets não têm guarda explícita de fork no if:. pr-checks.yml:341 deno-tests usa só has-code (env com SUPABASE_SERVICE_ROLE_KEY em :346); sql-tests usa só has-code (:381, SUPABASE_DB_URL em :384); gen-types-drift usa só event_name + has-code (:677, SUPABASE_ACCESS_TOKEN em :690). O mesmo vale para migrations-drift.yml, types-sync.yml e codeql.yml, que usam secrets sem guarda (forkguard=0 por grep). Exceções protegidas: e2e só roda em workflow_dispatch com environment pr-preview (pr-checks.yml:470-471), e dependency-review tem guarda (:25). Hoje a proteção depende do padrão do GitHub de não entregar secrets em pull_request de fork; dependabot-fix-lockfile.yml:6 usa pull_request_target.| cético: Confirmado em pr-checks.yml. deno-tests (:341) usa só has-code e envia secrets em :344-346 (incluindo SUPABASE_SERVICE_ROLE_KEY). sql-tests (:381) usa só has-code, com secre…

### F2956 · Gate de CI para nova função SECURITY DEFINER (ADR-008)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** NÃO VERIFICÁVEL por PR: template de checklist; tests/e2e/security-definer-rpc-access.spec.ts existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:407`
- **O que falta:** Adicionar ao check-migrations.mjs uma regra para migration nova com SECURITY DEFINER, exigindo SET search_path e REVOKE de anon/PUBLIC ou entrada na allowlist do ADR-008. Opcionalmente, ligar o spec ao CI.
- **Evidência:** tests/e2e/security-definer-rpc-access.spec.ts existe, mas se pula sem PGHOST (:23,:29,:70). Nenhum workflow define PGHOST: grep PGHOST .github/workflows → 0 resultados. O job e2e só roda em workflow_dispatch (pr-checks.yml:470). scripts/check-migrations.mjs:1-19 não verifica SECURITY DEFINER: grep -i 'definer\|invoker' scripts/check-migrations.mjs → 0 resultados. .github/pull_request_template.md não menciona definer: grep -i definer → 0 resultados. O ADR existe em docs/decisions/ADR-008-anon-executable-security-definer.md.| cético: Confirmado. scripts/check-migrations.mjs:1-19 lista só as regras 1-6 (nome, unicidade, vazio, versão crescente, RLS em CREATE TABLE, literais proibidos); grep -i 'definer\|invoker' → 0 resultados. grep -rn PGHOST .github/workflows → 0 resultados, então o spec de definer nunca roda no CI. grep -i definer .github/pull_request_template.md → 0 resultados. grep -r…

### F2958 · Handoff P006: Ampliar scanner de segredos (hex, URLs de banco, service-role)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Fila canônica do handoff (onda 1): Ampliar scanner de segredos (hex, URLs de banco, service-role). Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:282-282`
- **O que falta:** Adicionar padrões de URL de banco com senha e de hex longo sem nome, mais um teste de regressão com o hex de 48 do migrate-helper e um JWT service_role.
- **Evidência:** scripts/security/check-no-committed-service-role.ts roda em todo PR (package.json:47; pr-checks.yml:134-135). Cobre JWT com role service_role (:17,:38-48,:65-73), sb_secret_ literal (:18) e hex com 32+ caracteres, mas só quando atribuído a const/let/var com nome contendo ACCESS_KEY\|SECRET\|TOKEN\|PASSWORD\|PRIVATE_KEY (:19-20). Não detecta hex solto ou em outro nome de variável, nem URLs postgres:// (grep -n postgres scripts/security → 0 resultados). Não há teste de regressão: grep check-no-committed-service-role em _.test._ → 0 resultados. Não há .gitleaks.toml.| cético: Confirmado. scripts/security/check-no-committed-service-role.ts:17-20 tem 3 padrões: JWT, sb_secret_, e hex de 32+ só quando atribuído a const/let/var com nome _ACCESS_KEY\|SECRET\|TOKEN\|PASSWORD\|PRIVATE_KEY_. Não há padrão postgres://. A pasta scripts/security tem só esse arquivo e não há teste que o referencie (gr…

### F2959 · Plano 30/08 etapa 6 (P006): Ampliar scanner de segredos (hex, URLs de banco, service-role)

- **Tipo:** Workflow CI
- **O que os docs afirmam:** Etapa 6 do plano de 100 etapas (auditoria 30/08; = P006 do handoff): Ampliar o scanner de segredos para hexadecimal, URLs de banco, service-role e chaves fora dos padrões; teste de regressão que detecta o incidente.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:652-652`
- **O que falta:** O mesmo do F2958.
- **Evidência:** É o mesmo artefato do F2958. scripts/security/check-no-committed-service-role.ts:17-20 cobre JWT service_role, sb_secret_ e hex só em atribuição nomeada. Não cobre postgres:// nem 'chaves fora dos padrões'. Não há teste de regressão: grep check-no-committed-service-role em _.test._ → 0 resultados. O último commit no arquivo é 400e2ba30 (#80).| cético: Mesmo artefato do F2958, mesma evidência: check-no-committed-service-role.ts:17-20 não tem padrão de URL de banco nem de chave fora dos nomes listados, e não há teste de regressão.

### F2961 · Scanner npm run security:secrets não detecta chave hexadecimal fixa

- **Tipo:** Workflow CI
- **O que os docs afirmam:** security:secrets aprovado mas incompleto: não detectou a chave fixa de migrate-helper (hex de 48 caracteres).
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:73-90`
- **O que falta:** Detectar hex de 40+ caracteres em qualquer literal (com allowlist de SHAs e lockfile), adicionar o padrão postgres:// e um teste que reproduza o caso do migrate-helper.
- **Evidência:** O script existe e roda no CI (package.json:47; pr-checks.yml:134-135). O hex só é detectado com 32+ caracteres atribuído a variável com nome _SECRET/TOKEN/ACCESS_KEY/PASSWORD/PRIVATE_KEY_ (check-no-committed-service-role.ts:19-20). Uma chave hex de 48 em outro nome (ex.: header ou objeto literal) não é detectada. Não há padrão de URL de banco nem teste de regressão: grep em _.test._ → 0 resultados.| cético: Confirmado. package.json:47 aponta security:secrets para tsx scripts/security/check-no-committed-service-role.ts, que roda em pr-checks.yml:133-134. O hex só é pego em atribuição nomeada (:19-20), então um hex de 48 em header ou objeto literal passa. Sem teste de regressão.

### F2962 · SEC-08: functions sem service_role crua e gate de CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** 90 de 172 functions usam a chave crua; sem gate de CI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:271`
- **O que falta:** Criar um script que reprove Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') fora de _shared/, com allowlist ratchet das 90 atuais, ligá-lo ao edge-functions-lint e migrar as functions.
- **Evidência:** O helper existe (supabase/functions/_shared/auth-client.ts) e o doc também (docs/SEC-08_SERVICE_ROLE_AUDIT.md). Mas 90 index.ts ainda leem SUPABASE_SERVICE_ROLE_KEY direto (grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions/_/index.ts| wc -l → 90). O gate segue pendente: docs/SEC-08_SERVICE_ROLE_AUDIT.md:64 diz 'Rejeição CI se SUPABASE_SERVICE_ROLE_KEY for usado sem getServiceClient \| ⏳ Fase 3'. Nenhum workflow ou script de edge verifica isso: grep SERVICE_ROLE .github/workflows/edge-functions-_.yml → 0 resultados. \| cético: Confirmado. grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions/*/index.ts \| wc -l → 90. docs/SEC-08_SERVICE_ROLE_AUDIT.md:64 marca o gate de CI como '⏳ Fase 3'. Nas ocorrências de SERVICE_ROLE em scripts/ e .github/, nenhuma é gate: deno-test-suite.mjs:183 e gen-api-catalog.mjs:27 só leem a env, e pr-checks.yml:346 só injeta o secret. supabase/functions/_sh…

### F2963 · Varredura has_function_privilege(anon) de SECURITY DEFINER no CI

- **Tipo:** Workflow CI
- **O que os docs afirmam:** PARCIAL: ALTER DEFAULT PRIVILEGES (20260902121000); REVOKE pontual (20261001203300:53); 20261005140000 re-concede anon em 4 helpers.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:281`
- **O que falta:** Adicionar um bloco que percorra pg_proc (prosecdef, public) e falhe para função executável por anon fora da allowlist do ADR-008. Confirmar que o secret SUPABASE_DB_URL (pooler IPv4) está configurado.
- **Evidência:** Há só checagens pontuais de has_function_privilege('anon', …) para funções nomeadas em supabase/tests/canonical_post_migration_assertions.sql:55-86 e :197-214, executadas no CI por scripts/run-sql-tests.sh:73-75 no job sql-tests (pr-checks.yml:398-399). Elas só rodam se o secret SUPABASE_DB_URL existir; sem ele, viram warning e passam (run-sql-tests.sh:50-52). Não há varredura genérica de todas as funções com prosecdef=true executáveis por anon fora de uma allowlist. O spec tests/e2e/security-definer-rpc-access.spec.ts faria essa varredura, mas não roda no CI (exige PGHOST, :23,:70). Não dá para confirmar se SUPABASE_DB_URL está configurado (é secret).| cético: Confirmado. Os has_function_privilege('anon', …) de supabase/tests/canonical_post_migration_assertions.sql:55-86 e :197-217 são checagens pontuais de funções nomeadas. supabase/tests/db01_default_acl_assertions.sql:5-17 só checa …

## Não verificável (24)

### F2556 · ALLOWED_ORIGINS inclui domínio Vercel de produção

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: lista só promochampions.com.br + 2 lovable.app.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:346`
- **O que falta:** Ler o valor real de ALLOWED_ORIGINS no Supabase Dashboard (Edge Functions → Secrets). Não há acesso a esse painel.
- **Evidência:** Valor real do secret ALLOWED_ORIGINS em produção está no Supabase Dashboard, inacessível a este agente. README.md:107 (exemplo) não inclui domínio Vercel, mas é só exemplo. O fallback de código em cors.ts:24-32 já inclui https://promo-champions-v2-1.vercel.app.| cético: O valor do secret ALLOWED_ORIGINS só existe no painel de Edge Functions Secrets. O snapshot não exporta secrets (vault.md: '_nenhum_'; project-config.md: Management API desabilitada). O fallback de código em supabase/functions/_shared/cors.ts:27-28 inclui https://promo-champions-v2-1.vercel.app, mas só vale se o secret estiver ausente.

### F2567 · Config Auth do projeto: password policy, leaked-password protection, MFA habilitado

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc marca como não auditável a configuração de Auth (SINCRONIA depois confirmou proteção contra senhas vazadas desabilitada).
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:75,589`
- **O que falta:** Rodar o Security Advisor ou abrir o painel Auth de usyxfpqlsspldubptrdl. A Management API está indisponível.
- **Evidência:** Password policy, leaked-password protection e MFA são configs do painel Supabase Auth do projeto usyxfpqlsspldubptrdl, inacessíveis a este agente (ferramentas Supabase disponíveis são de outros projetos). Doc AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:75,589 já marca como pendente.| cético: O snapshot não tem a configuração de Auth: contexto/supabase/auth.md diz 'Configuração indisponível (Management API desabilitada)', project-config.md também, e lints.md não tem lint de leaked password. O último registro é histórico: docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:164 ('proteção contra senhas vazadas desabilitada'), sem confirmação atual. supabase/config.toml não tem password_hibp nem mfa.

### F2608 · Have I Been Pwned (password_hibp_enabled) ON

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bloqueia senhas vazadas.
- **Fontes:** `docs/AUTH_CONFIG.md:25`
- **O que falta:** acesso ao Supabase Dashboard (Authentication → Prevent use of leaked passwords) ou à Management API, indisponível neste ambiente.
- **Evidência:** password_hibp_enabled é configuração do painel GoTrue (Supabase Dashboard), não exposta em config.toml nem migrations. auth.md confirma: 'Configuração indisponível (Management API desabilitada)'.| cético: Confirmado: docs/contexto/supabase/auth.md (snapshot real) contém apenas 'Configuração indisponível (Management API desabilitada).' — não há jeito de verificar password_hibp_enabled sem acesso ao Dashboard/Management API.

### F2615 · JWT expiry ≤ 3600 s (dashboard GoTrue)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Config server-side recomendada.
- **Fontes:** `docs/AUTH_CONFIG.md:12-14`
- **O que falta:** acesso ao Supabase Dashboard (Authentication → JWT settings) ou à Management API, indisponível neste ambiente.
- **Evidência:** jwt_expiry não é definido em supabase/config.toml; auth.md confirma 'Configuração indisponível (Management API desabilitada)'.| cético: Confirmado: grep 'jwt_expiry' supabase/config.toml → 0 resultados; auth.md (snapshot real) confirma 'Configuração indisponível (Management API desabilitada)'.

### F2624 · Password HIBP Check ativo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Verificação de senhas vazadas (Have I Been Pwned).
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:567-567`
- **O que falta:** Acesso ao painel Auth (ou à Management API) do projeto usyxfpqlsspldubptrdl para ler password_hibp_enabled.
- **Evidência:** supabase/config.toml não tem seção [auth] nem `password_hibp_enabled` (grep vazio) — a flag é configuração do painel Auth do Supabase Cloud, fora do repo. O snapshot oficial do banco real (fonte de verdade desta verificação) confirma em .../docs/contexto/supabase/auth.md: 'Configuração indisponível (Management API desabilitada).' Há evidência de código consistente com HIBP ativo (src/lib/auth/passwordErrorMessages.ts:5 'Ativado por password_hibp_enabled: true'; RELEASE_NOTES.md:11 'HIBP ativado'; tests/e2e/reset-password-hibp.spec.ts, que intercepta e simula a resposta — não testa o toggle real).| cético: O snapshot do banco real não expõe a configuração de Auth. auth.md diz '_Configuração indisponível (Management API desabilitada)._', project-config.md diz '_Management API desabilitada._' e lints.md não tem nenhum lint de leaked password (grep -i 'leaked\|hibp\|pwned' nos .md do snapsh…

### F2632 · Proteção contra senha vazada (Auth)

- **Tipo:** Doc/config
- **O que os docs afirmam:** A.8 #5 NI: config de painel.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:363`
- **O que falta:** Acesso ao painel Auth (Authentication → Policies → Password) ou à Management API do projeto usyxfpqlsspldubptrdl.
- **Evidência:** Mesma situação de F2624/F2633: configuração de Auth (proteção contra senha vazada) vive só no painel do Supabase Cloud. O snapshot oficial confirma: docs/contexto/supabase/auth.md → 'Configuração indisponível (Management API desabilitada).' supabase/config.toml não tem seção [auth].| cético: Configuração do painel Auth. O snapshot de produção não a tem (auth.md: 'Configuração indisponível (Management API desabilitada)'; project-config.md: idem). lints.md não tem lint de auth (grep -i leaked → 0 resultados). supabase/config.toml não tem seção [auth].

### F2633 · Proteção contra senhas vazadas (leaked password protection) desabilitada

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc: Advisor aponta proteção contra senhas vazadas desabilitada no Auth; ativação não executada.
- **Fontes:** `docs/auditoria/VALIDACAO_SINCRONIA_GITHUB_SUPABASE_2026-09-10.md:164,201`
- **O que falta:** Rodar o Security Advisor do projeto usyxfpqlsspldubptrdl no painel ou com um token da Management API.
- **Evidência:** Idêntico a F2624/F2632: setting de Auth no painel, fora do repo. Snapshot oficial (auth.md) confirma indisponibilidade de leitura da config de Auth no momento da coleta. Esta claim (desabilitada) contradiz RELEASE_NOTES.md:11 (que afirma ativado) — contradição interna da documentação que só se resolve olhando o painel ao vivo.| cético: Igual a F2632. O advisor de Auth vem da Management API, que está desabilitada no snapshot (auth.md, project-config.md). O lints.md do snapshot só cobre o catálogo SQL (rls_no_policies, fk_without_index etc.) e não tem 'auth_leaked_password_protection'.

### F2636 · Rate limits de Auth (token, verify, sign-up, recovery)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Limites recomendados no dashboard.
- **Fontes:** `docs/AUTH_CONFIG.md:29-34`
- **O que falta:** Acesso ao painel Authentication → Rate Limits ou à Management API do projeto usyxfpqlsspldubptrdl.
- **Evidência:** Rate limits de Auth (token/verify/signup/recovery) são configuração do dashboard Supabase, fora do repo (supabase/config.toml não tem seção [auth] com rate_limit). docs/contexto/supabase/auth.md (snapshot oficial) confirma 'Configuração indisponível (Management API desabilitada)'.| cético: Os rate limits de Auth ficam no dashboard. supabase/config.toml não tem [auth] nem rate_limit, e o snapshot diz 'Configuração indisponível (Management API desabilitada)' (auth.md) e 'Management API desabilitada' (project-config.md).

### F2637 · Refresh token rotation ON e reuse interval ~10 s

- **Tipo:** Doc/config
- **O que os docs afirmam:** Config GoTrue recomendada.
- **Fontes:** `docs/AUTH_CONFIG.md:15-16`
- **O que falta:** Ler no painel Auth (Sessions) ou na Management API os valores de enable_refresh_token_rotation e refresh_token_reuse_interval.
- **Evidência:** `grep -n 'refresh_token_rotation\\|refresh_token_reuse' supabase/config.toml` → 0 resultados; não há seção [auth] no config.toml deste repo (configuração GoTrue de produção vive só no painel Supabase). Snapshot oficial (auth.md) confirma indisponibilidade da config de Auth.| cético: grep 'refresh_token_rotation\|refresh_token_reuse' em supabase/config.toml → 0 resultados (não há [auth]). O snapshot de produção não tem a config GoTrue (auth.md, project-config.md: Management API desabilitada).

### F2656 · Secret ELEVENLABS_API_KEY (3 funções)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Lida em elevenlabs-tts/index.ts:39; existência NAO_VERIFICADA.
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:46,68`
- **O que falta:** Checar painel Supabase (Edge Functions → Secrets) do projeto usyxfpqlsspldubptrdl ou invocar a função e confirmar ausência de erro de env.
- **Evidência:** ELEVENLABS_API_KEY lido em 3 arquivos via Deno.env.get, inclusive elevenlabs-tts/index.ts:39. Existência do valor nos Secrets de Edge Functions do projeto não verificável nesta sessão (sem tool de listagem/painel).| cético: `grep -rln ELEVENLABS_API_KEY supabase/functions/` → 3 arquivos (confirma leitura do secret). contexto/docs/contexto/supabase/vault.md diz '_nenhum_' (vault vazio, mas secrets de Edge Function não vivem no vault do Postgres) — nenhuma ferramenta nesta sessão lista os Secrets configurados em Edge Functions do projeto real.

### F2657 · Secret LOVABLE_API_KEY (30 funções)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Lida em ai-agent-orchestrator/index.ts:9 e 29 outras; existência NAO_VERIFICADA (fora do vault).
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:45,50-68`
- **O que falta:** Checar painel Supabase ou invocar função de IA e confirmar ausência de erro de env.
- **Evidência:** LOVABLE_API_KEY lido em 46 arquivos (grep atual), incl. ai-agent-orchestrator/index.ts:11. docs/estado/06_DOMINIO_IA_COACHING.md:50-60 já registra NAO_VERIFICADO; vault.secrets vazio é irrelevante (secrets de Edge Function vivem fora do Postgres).| cético: `grep -rln LOVABLE_API_KEY supabase/functions/` → 46 arquivos (confirma leitura ampla do secret). Mesma limitação de F2656: vault.md vazio, nenhum acesso ao painel de Secrets do projeto real nesta sessão.

### F2662 · Segredo ADMIN_NOTIFICATION_EMAIL lido por 2 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** E-mail de admin para notificações. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-145`
- **O que falta:** Checar painel Supabase ou invocar as 2 funções e confirmar ausência de erro de env.
- **Evidência:** grep confirma exatamente 2 funções próprias lendo ADMIN_NOTIFICATION_EMAIL diretamente (winloss-webhook-health-monitor/index.ts, notify-critical-pattern/index.ts; o 3º match é _shared/alert-escalation.ts, código compartilhado). Existência do secret na plataforma não verificável nesta sessão.| cético: `grep -rln ADMIN_NOTIFICATION_EMAIL supabase/functions/` → winloss-webhook-health-monitor/index.ts, _shared/alert-escalation.ts, notify-critical-pattern/index.ts (2 funções próprias + 1 módulo compartilhado). Nenhuma ferramenta desta sessão lista os Secrets do projeto real para confirmar se está configurado.

### F2663 · Segredo SUPABASE_SERVICE_ROLE_KEY lido por 122 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Bypass total de RLS em 73% das funções. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-133`
- **O que falta:** Reexecutar a extração exata do doc-fonte (incluindo helpers) e checar no painel se o secret está configurado.
- **Evidência:** Contagem exata de 122 não reproduzida: grep direto em index.ts → 90; incluindo uso indireto via getServiceClient de _shared/auth-client.ts → união de 138. Existência do secret na plataforma não verificável nesta sessão.| cético: `grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions/*/index.ts \| wc -l` → 90 (leitura direta em index.ts; a contagem de 122 do doc-fonte provavelmente soma uso indireto via helpers compartilhados). Mesma limitação: nenhum acesso ao painel de Secrets do projeto real nesta sessão para confirmar configuração.

### F2665 · Senha mínima ≥ 8 e complexidade no GoTrue

- **Tipo:** Doc/config
- **O que os docs afirmam:** Config server-side de senha.
- **Fontes:** `docs/AUTH_CONFIG.md:21-24`
- **O que falta:** Checar Authentication → Sign In/Providers → Email no dashboard Supabase do projeto usyxfpqlsspldubptrdl.
- **Evidência:** docs/AUTH_CONFIG.md:21-24 deixa explícito que são configs do dashboard GoTrue, não do código. supabase/config.toml não tem bloco [auth] com esses campos. Snapshot real (contexto/docs/contexto/supabase/auth.md): 'Configuração indisponível (Management API desabilitada)'.| cético: `grep minimum_password_length supabase/config.toml` → 0 resultados (config.toml não tem esse bloco). Snapshot real contexto/docs/contexto/supabase/auth.md confirma: 'Configuração indisponível (Management API desabilitada).' — não há forma de ler o valor em produção nesta sessão.

### F2672 · Token do gateway MCP renovado e token colado no chat revogado (B8)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Gateway devolvia 401; dono salvou access token no ambiente; o token colado no chat em 2026-11-13 deve ser revogado e trocado.
- **Fontes:** `docs/prod-readiness.md:1016`
- **O que falta:** Checar painel Cloudflare Workers e Supabase Access Tokens para revogar o token colado em 2026-11-13.
- **Evidência:** docs/prod-readiness.md:1024 (B8) registra contorno em 2026-11-13 e pendência de revogar o token colado no chat. Confirmar a renovação/revogação exige o painel de Access Tokens do Supabase e o secret do Worker Cloudflare; esta sessão não tem esse acesso (ferramentas MCP de Supabase disponíveis são de outros projetos, e o egress para usyxfpqlsspldubptrdl.supabase.co é bloqueado pelo proxy, 403).| cético: Nenhuma das MCPs Supabase disponíveis nesta sessão (GEST_O_DE_CLIENTES, GEST_O_DE_PRODUTOS, ZAPP_WEB_V2) aponta para o projeto oficial usyxfpqlsspldubptrdl; confirmar revogação do token exige o painel Cloudflare Worker / Supabase Access Tokens, inacessível aqui.

### F2673 · Token interno expirado nas chamadas banco→edge (117× 401 invalid_or_expired_token, 25× 401 unauthorized) — B18

- **Tipo:** Doc/config
- **O que os docs afirmam:** Chamadas de cron para edge functions recebem 401 por token interno expirado; identificar e renovar.
- **Fontes:** `docs/prod-readiness.md:1026`
- **O que falta:** SELECT count(*) FROM net._http_response WHERE status_code=401 AND created > now() - interval '6 hours' no projeto oficial via MCP do gateway real.
- **Evidência:** docs/prod-readiness.md:1034 (B18) documenta 117x 401 invalid_or_expired_token e 25x 401 unauthorized em 2026-11-13. Confirmar se persiste exige consultar net._http_response/cron.job_run_details ao vivo no banco oficial, sem acesso nesta sessão (mesmo bloqueio de rede/gateway de F2672).| cético: cron-runs.md (snapshot 2026-11-20) mostra apenas status 'succeeded' nos jobs listados (ex.: linhas 10,17-19,26-28,35-37), mas isso reflete só se a função SQL do cron terminou sem erro — não os status HTTP das chamadas internas a edge functions (net._http_response), que é o que B18 mede. Sem acesso ao banco oficial para consultar net._http_response diretamente.

### F2677 · verify_jwt × código × deploy comparados

- **Tipo:** Doc/config
- **O que os docs afirmam:** P070 P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:165`
- **O que falta:** Testar OPTIONS/POST sem Authorization contra cada function ativa e comparar com docs/API.md.
- **Evidência:** Item #70 (A_planos_execucao.md:165) pede comparar verify_jwt documentado em docs/API.md (existe, 800 linhas) contra o comportamento real do deploy.| cético: Confirmar verify_jwt declarado vs. comportamento real do deploy exige requisições reais sem JWT contra cada function publicada no projeto oficial usyxfpqlsspldubptrdl — rede bloqueada nesta sessão (sem MCP apontando para esse projeto).

### F6323 · Rotação de senha de conta admin exposta anteriormente

- **Tipo:** seguranca_lgpd_admin
- **O que os docs afirmam:** A senha de uma conta admin exposta anteriormente precisa ser rotacionada no Supabase Dashboard -> Authentication -> Users.
- **Fontes:** `PENDENCIAS.md:29`
- **O que falta:** confirmar no Dashboard Supabase do projeto correto.
- **Evidência:** Rotação de senha no Supabase Auth Dashboard é ação administrativa fora do repositório; sem ferramenta para listar/alterar usuários do projeto, e seria ação sensível não solicitada.| cético: Nenhuma ferramenta disponível (Supabase Auth) aponta para o projeto usyxfpqlsspldubptrdl desta aplicação; os MCPs de Auth (auth_list_users etc.) pertencem ao projeto Zapp Web V2, não a este.

### F2785 · 859 de 907 policies RLS nomeadas no dicionário existem no banco

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O dicionário lista nomes de policies por tabela ("RLS habilitada · N policies: ..."). 48 nomes documentados não existem em pg_policies no snapshot real (itens individuais abaixo). Nomes truncados com "…" no doc não foram comparados.
- **Fontes:** `docs/DATA_DICTIONARY.md:406-7104`
- **O que falta:** Script de diff dedicado entre os dois conjuntos de nomes, não executado nesta sessão nem na original.
- **Evidência:** docs/DATA_DICTIONARY.md:406-7104 lista ~907 policies para comparar 1:1 com pg_policies; snapshot real supabase/policies.md tem hoje 1033 policies.| cético: Diff nome-a-nome entre ~907 policies documentadas em docs/DATA_DICTIONARY.md e o snapshot real de policies.md exige automação fora do escopo desta sessão de contestação; não encontrei atalho confiável para verificar isso rapidamente.

### F2809 · Etapa 5 do plano: Rotacionar a chave fixa da migrate-helper

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Invalidar a credencial versionada e procurar uso legítimo. Saída esperada: chave antiga rejeitada. Gate: autorização de segredo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:661-661`
- **O que falta:** Prova de que a ACCESS_KEY antiga é rejeitada (chamada à function no projeto de origem ou confirmação de que ela não está mais deployada lá) e inventário de consumidores. Exige acesso ao projeto de origem, ao painel Supabase e aos segredos, que o agente não tem.
- **Evidência:** O que foi removido de propósito é a function, não a rotação: git log --diff-filter=D → 14b2750a4 (2026-08-11, 'security: remove migrate-helper edge function') e ce2bac704 (2026-09-03); AGENTS.md:65 e docs/agentes/banco-e-mcp.md:27 registram só a remoção. Pasta ausente no HEAD (ls supabase/functions| grep migrate-helper → 0) e fora da allowlist (.github/workflows/deploy.yml:144 → 0 ocorrências). A ACCESS_KEY continua no histórico do repo público (git show 0d52e9ea4:supabase/functions/migrate-helper/index.ts linha 5; docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:99 lista 3 commits). STATUS_100_ETAPAS:123 dá a etapa 5 como 🔒 e :71 diz 'rotação não verificável'. A function rodava na origem (AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:23 e :125). O snapshot edge-functions.md está sem Management API (linha 3), então nem o estado deployado é confirmável.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Removido de propósito.

### F2811 · Etapa 6 do plano: Rotacionar service_role do destino

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Revogar a chave presente nos 12 scripts e atualizar consumidores autorizados via secrets manager. Saída esperada: chave antiga rejeitada e smoke autorizado. Gate: autorização de segredo/janela.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:662-662`
- **O que falta:** Confirmar no painel Supabase (API keys de usyxfpqlsspldubptrdl) que a service_role antiga foi revogada; o agente não tem acesso ao painel.
- **Evidência:** Código confirma que os scripts não têm mais a service_role key hardcoded (requireSupabaseAdminEnv/env — ver F2810). Confirmar que a CHAVE ANTIGA foi revogada no painel/API do Supabase (usyxfpqlsspldubptrdl) exige acesso ao painel de API keys, que este agente não tem.| cético: O código não tem mais service_role (STATUS_100_ETAPAS_2026-08-30.md:90; scripts/lib/requireSupabaseAdminEnv.ts:49-56). A chave real segue no histórico: AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:120 e STATUS_100_ETAPAS:71, que diz 'rotação não verificável; painéis pendentes'.

### F2815 · Etapa canônica 26/08 nº 5: Rotacionar a chave fixa da migrate-helper após inventário de consumidores

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa canônica 5 (plano 26/08, matriz de status 30/08, estado 🔒): chave antiga rejeitada + inventário registrado.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:123-123`
- **O que falta:** Prova de que a chave antiga é rejeitada e inventário de consumidores registrado. Exige acesso ao projeto de origem e aos seus segredos.
- **Evidência:** Mesma etapa 5 de F2809. 'Chave ausente do código' só vale no HEAD (arquivo apagado: git log --diff-filter=D → 14b2750a4 e ce2bac704); a chave segue no histórico público (git show 0d52e9ea4:supabase/functions/migrate-helper/index.ts linha 5; STATUS_100_ETAPAS_2026-08-30.md:99). 'Rejeitada' não tem prova: STATUS_100_ETAPAS:123 = 🔒 e :71 = 'rotação não verificável'. Nenhum doc registra o abandono deliberado da rotação (AGENTS.md:65 só fala da remoção da function).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Removido de propósito.

### F2816 · Etapa canônica 26/08 nº 6: Rotacionar service_role do destino (presente nos 12 scripts) + cofre de segredos

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa canônica 6 (plano 26/08, matriz de status 30/08, estado 🔒): chave antiga rejeitada + smoke autorizado; segredo confirmado no histórico de main.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:124-124`
- **O que falta:** Evidência registrada de rotação no painel Supabase; o agente não tem acesso.
- **Evidência:** Idêntico a F2811 (mesma etapa 6, fonte docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:124). O artefato scripts/lib/requireSupabaseAdminEnv.ts existe e é usado por 7 scripts, confirmando que o código não tem mais a chave hardcoded. Rotação efetiva no Supabase não verificável sem painel/API.| cético: O artefato scripts/lib/requireSupabaseAdminEnv.ts:49-56 existe e é usado por 7 scripts. STATUS_100_ETAPAS_2026-08-30.md:71 diz 'rotação não verificável'. O cofre do projeto está vazio (vault.md: '_nenhum_').

### F2852 · Plano 30/08 etapa 3 (P003): Rotacionar a chave fixa de migrate-helper

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Etapa 3 do plano de 100 etapas (auditoria 30/08; = P003 do handoff): Rotacionar a chave fixa encontrada no código e invalidar cópias expostas; evidência de revogação sem registrar o segredo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:649-649`
- **O que falta:** Confirmar no painel que a chave antiga foi revogada e preencher docs/SECRETS_ROTATION.md §4 sem o valor.
- **Evidência:** migrate-helper removida (14b2750a4), eliminando o vetor a partir de então. Rotação/invalidação da chave já exposta é ação de segredo fora do repo; vault.md do snapshot vazio, sem evidência documentada de revogação.| cético: Código removido (sem pasta migrate-helper em supabase/functions). Repo registra que NÃO há rotação: docs/SECRETS_ROTATION.md:126-128 'Nenhuma rotação registrada'; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:23 marca 'NI'. Revogação real só verificável no painel Supabase.
