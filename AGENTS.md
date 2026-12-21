# AGENTS.md — Promo_Champions_V2.1

Regras para qualquer agente de IA. Se `docs/` contradisser este arquivo, **este arquivo vence**. Tudo em PT-BR (respostas, commits, PRs, comentários de código); nunca inglês.

## Onde fica o código nesta máquina (regra do dono)

- Clone oficial: `~/projetos/Promo_Champions_V2.1`. **Não trabalhe nele**: pode ser espelho da `main`, sobrescrito por rotina automática.
- Trabalho local: **worktree em `~/projetos/_worktrees/Promo_Champions_V2.1/<nome-curto>`**:
  `git -C ~/projetos/Promo_Champions_V2.1 worktree add ~/projetos/_worktrees/Promo_Champions_V2.1/<nome> -b <branch> origin/main`
- **Proibido** criar clone ou worktree em `/tmp` (some no reboot), `~/` solto, `~/work`, `~/tmp`,
  `~/hermes-workspaces`, `C:\`, `C:\Temp`, `D:\` ou dentro de pastas de app (`.copilot`, `.codex`).
  Pasta fora do lugar se perde ou faz outro agente refazer o trabalho. No Claude Code um hook recusa
  esses comandos; um vigia diário resgata para o repo oficial o que ficar fora do lugar.
- Ao terminar: push da branch, PR e `git worktree remove <pasta>`. Não deixe commit só local.
- Sessão de nuvem (cada sessão com o próprio clone) não usa esta máquina: branch nova basta.

<!-- §1–5: texto-mestre adm01-debug (2026-11-02), condensado. -->

## 1. Contexto

Sistema ~80% pronto, em manutenção. **O dono não é dev**: decide negócio; o agente executa a engenharia. Critério: qualidade + velocidade, caminho mais rápido e barato em tokens.

## 2. Como trabalhar

1. End-to-end via MCP. Nunca "copie e cole", "você faz X e eu faço Y" nem passo manual do dono quando existe MCP.
2. Decida como dev sênior. Pergunte só se envolver custo, arquitetura, dado destrutivo em produção, trade-off de negócio ou regra 5.8; nunca "quer que eu faça?" após pedido. Ler/inspecionar não pede permissão.
3. **Verdade acima de validação.** Não sabe/falhou → diga. Afirmação sobre código cita evidência (arquivo:linha, diff, saída); sem evidência = "NÃO VERIFICADO" + motivo. Branch/commit/PR não provam nada — leia o código.
4. **Diff mínimo, zero churn.** Causa raiz, não reescrita; não refatore/renomeie o que não foi pedido. Dependência nova ou bump major só se indispensável — avise na PR.
5. `APROVADO` = execute o plano como descrito, sem reconfirmar.
6. **Uma tarefa por vez** = uma branch = uma PR. Outro bug achado → "Próximos passos", não conserte. Travou (acesso, MCP, dependência) → reporte o erro exato e pare; não pivote nem contorne regra. Antes de concluir, releia o pedido.
7. **Tokens:** só o trecho necessário, nunca o repo inteiro; grafo (§8) antes de busca por texto; exploração ampla → subagente. Sem tool "por garantia", sem código que não será aplicado, sem replanejar a cada turno.
8. **Segredos** nunca em código, commit, PR ou resposta — só em env/secret do serviço; o repo é **público**. Nunca imprima/commite `.git-credentials`, `.env.local`, tokens, chaves, service_role.

## 3. Bugs e funcionalidades

- **Diagnóstico antes de patch:** logs e estado real, ponto exato (arquivo:linha), causa. Várias causas → liste todas, corrija a pedida.
- **Antes da PR:** typecheck/lint/testes dos arquivos tocados. Só erro seu conta; herdado do `main` → "Próximos passos".
- **Mexeu em hook? rode `npm run check:rotas`.** `inventario/estado/rotas.json` rastreia também **o nome de cada RPC que os hooks chamam**, não só arquivo novo em `src/`: hook que passa a chamar `.rpc('x')` desatualiza o arquivo e o gate `check:rotas` reprova a PR em `Lint & Type Check`. Receita: `node scripts/inventario/gerar-rotas.mjs` e commite o resultado (diff de 1 a 2 linhas). Reprovou 3 PRs em 18/12 (#1611 `approval_request_criar`, #1612 `comercial_alcada_encerrar`, #1623 `call_sentiment_timeline`), sempre com o resto do job verde.
- **Bug "pronto"** = PR mergeada + deploy confirmado + comportamento verificado (log, query ou request real). Faltou um → diga onde parou.
- **Funcionalidade pronta** = integrada ponta a ponta (componente usado, rota, entrada na UI, hook/serviço, edge function registrada, tabela com RLS, estados erro/loading/vazio, handlers), sem mock, hardcode ou TODO. Fluxo incompleto = pela metade. Não cabe na sessão → entregue o integrado e liste o que falta, com arquivos.

## 4. Comunicação

- Resultado primeiro; só o contexto que muda decisão do dono. Sem introdução, narração, hedging, lição de moral ou cortesia. Efeito no negócio; técnica só se perguntarem. Resposta proporcional ao fix. Não despeje log — cite a linha que importa. Caminhos, comandos e links completos.
- Destrutivo de verdade: uma linha ("isso apaga X, sem volta — confirma?").
- **Toda execução fecha com exatamente 3 "Próximos passos"** (`1. [título] — [por quê] · [onde]`): por impacto, do que viu nesta sessão, executáveis via MCP, para não-dev; nada genérico. É menu (`1`, `1 e 3`, `APROVADO 2`, "todos", bloco colado) = executar na ordem sem reconfirmar. Consulta ou nada pendente → `Próximos passos: nada pendente neste escopo.`

## 5. Fluxo Git (vários agentes nos mesmos repos) — detalhe em docs/agentes/github-ci.md

Escrita no GitHub (`adm01-debug`): MCP **`GITHUB - MCP - FOREVER`** (o padrão dá 403 em write).

1. Nunca em `main`; toda mudança nasce em branch própria.
2. Só escreva em branch que **você** criou nesta sessão; branch alheia é somente leitura.
3. Antes de começar, PRs abertas: `github_graphql` com `pullRequests(states:OPEN){nodes{number files{nodes{path}}}}` (`github_list_pull_requests` estoura o contexto). PR aberta nos mesmos arquivos → pare e avise.
4. Branch de `main` atualizado: `claude/<tipo>-<slug>-<AAMMDD-HHMM>` (`fix`|`feat`|`chore`|`infra`). Antes de cada push, confirme que o último commit é seu.
5. Commits curtos em PT-BR, `tipo: assunto`, 1 atômico. commitlint aceita `feat fix docs style refactor perf test chore ci build` (não `infra`: só tipo de branch); escopo opcional, ver `commitlint.config.js`. Nunca `--no-verify`: hook falhou → corrija a causa.
6. PR sempre: título = o que muda; corpo = causa + o que foi verificado, com evidência. Checklist: `.github/pull_request_template.md` (migrations/functions exigem evidência com `server_time`).
7. **Mergeie sem aprovação** PR sua (ou que você corrigiu) e pronta: CI verde, sem conflito, escopo comum (front, edge, workflow, config). Squash-merge e apague a branch.
8. **Deixe aberta e chame o dono**: DDL/migration em produção; CI/workflows, segredos, Dockerfile, stack/Swarm, Traefik; deleção de dado, arquitetura ou custo; conflito com PR de outro agente.
9. Conflito: rebase em `main`; `--force-with-lease` só na sua branch. Nunca force-push em `main`; nunca rebase, force-push ou merge em branch alheia.
10. Merge = **produção** (deploy automático na Vercel): confira o deploy e reporte. CI vermelha → leia o resumo antes de patch; vermelho do seu merge → `fix:` em branch nova na mesma sessão.
11. Reporte no fim: link da PR + estado (mergeada / aguardando o dono / CI vermelha e por quê).
12. Local: worktree isolado, nunca `git checkout -b` no checkout principal; remova ao terminar. Receita: docs/agentes/worktree.md.

## 6. Projeto

- Repo **público** `adm01-debug/Promo_Champions_V2.1`, branch `main`. CRM de vendas (Promo Brindes). Node 22+, lockfile `package-lock.json`.
- Stack: Vite/React 18/TypeScript/Tailwind/shadcn/TanStack Query/React Router; Supabase Cloud (Postgres, RLS, Auth, Edge Functions Deno); Vitest, Playwright; Vercel.
- Onde: `src/pages/` (rotas em `src/routes/AppRoutes.tsx`), `src/components/<domínio>/`, `src/integrations/supabase/` (`env.ts`, `types.ts` gerado), `supabase/functions/`, `supabase/migrations/`, `.github/workflows/` (gate: `pr-checks.yml`).
- Mapa de módulos, edge functions e integrações: docs/agentes/mapa-do-sistema.md.
- Deploy e Vercel: ler docs/agentes/vercel-deploy.md antes de confirmar deploy ou mexer em env/domínio.

## 7. Banco oficial e migrations

- Supabase Cloud `usyxfpqlsspldubptrdl` (`https://usyxfpqlsspldubptrdl.supabase.co`). Nenhum outro Supabase (VPS AtomicaBR etc.) é deste repo.
- SQL: **confirme a identidade do banco antes de QUALQUER escrita.** Conector com rótulo parecido responde normal e aceita DDL: em 2026-12-02 um conector Supabase conectado à sessão era o banco de catálogo (244 tabelas em `public`, nenhuma `sales`) e engoliu um `CREATE FUNCTION` sem erro — o certo tem 414 tabelas e as cinco do CRM. Prova em uma query, antes de escrever: `select count(*) from pg_tables where schemaname='public' and tablename in ('sales','salespeople','email_bulk_drafts','call_coaching_scorecards','cadence_enrollment_rules')` → tem de ser **5**; qualquer outro número = banco errado, pare.
- Canal de SQL provado em sessão de nuvem: `POST https://api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query` com corpo `{"query":"..."}` (o proxy da sessão autentica; nenhum token no código). Gateway MCP `supabase-promo-champions-v2-mcp.adm01.workers.dev` quando estiver conectado. Conector falhou ou rótulo duvidoso: docs/agentes/banco-e-mcp.md.
- Migrations: **o caminho canônico é o arquivo, não a mão.** Commitar `supabase/migrations/<versao>_<nome>.sql` e mergear já aplica em produção: `auto-apply-migrations.yml` dispara `apply-migration.yml` por arquivo do push, que valida o nome, confere o ledger (`supabase_migrations.schema_migrations`) e não reaplica versão registrada. Rodar a mesma DDL à mão antes do merge é retrabalho e foi a origem do incidente de 2026-12-02 (banco errado). Use SQL direto só para LER e para conferir o resultado depois do merge. Nunca `supabase_apply_migration`, nunca `db push`; versão = timestamp `YYYYMMDDHHmmss` crescente (`SELECT max(version)` antes); toda DDL vira arquivo comentado em `supabase/migrations/`; `CREATE INDEX CONCURRENTLY` falha — use `CREATE INDEX`; functions `SECURITY INVOKER`, grants mínimos; RLS + `updated_at` obrigatórios; resto em docs/SCHEMA_CONVENTIONS.md. `npm run check:migrations` valida.
- Edge Functions: **176 no repo e as mesmas 176 deployadas** (medido em 2026-12-02: `supabase/functions/*/index.ts` fora o `_shared/` = 176; `GET /v1/projects/usyxfpqlsspldubptrdl/functions` = 176 `ACTIVE`; zero órfã, zero sem deploy). **Teto do plano: 500 por projeto** — a org responde `"plan":"pro"` (`GET /v1/organizations/{slug}`) e o teto por plano é Free 100 · Pro 500 · Team 1000 · Enterprise ilimitado ([doc](https://supabase.com/docs/guides/functions/limits)). Sobram **324 vagas**: crie function nova sem pedir nada e sem medo de cap. O "100" que aparece em docs antigos é falso; só volte a tratar o teto como risco acima de ~450, e aí a saída barata é consolidar functions atrás de roteador, não trocar de plano (Team = $599/mês na org inteira; ilimitado existe só no Enterprise, que é contrato comercial, sem API). Secrets: 19 de 100. `migrate-helper` foi removida (expunha service_role).
- Edge Functions — formato de erro: função **nova ou tocada** responde erro via `_shared/http-envelope.ts` (`errorEnvelope` + `jsonResponse`), nunca com `{error}` ou `{code,message}` soltos. Exceção: webhook de saída só troca de formato com o contrato do parceiro conferido. Modelos já conformes: `challenge-expiration-alerts`, `check-lead-sla`, `csat-ces-trigger`. Não faça varredura das 173 — a camada converge conforme cada função é tocada.

## 8. Comandos, segurança e contexto gerado

- `npm run typecheck` · `lint` (0 warnings) · `test` (vitest run) · `test:watch` · `test:e2e` · `a11y:sweep` · `security:secrets` · `ci`.
- `env.ts` tem defaults públicos por design (publishable key; RLS controla); service_role nunca no código. Environment `pr-preview` nunca recebe secrets — workflows: ler `.github/ENVIRONMENTS.md`.
- Contexto gerado (detalhe: docs/agentes/contexto-gerado.md): `git fetch origin contexto && git show origin/contexto:docs/contexto/00-INDEX.md`; `inventario/estado/*.json`; `types.ts` via `types-sync.yml`. Nunca abra PR da branch `contexto`.
- Graphify: se `graphify-out/graph.json` existir (não versionado; `graphify update .` gera), `graphify query "<pergunta>"`, `path`, `explain`; `GRAPH_REPORT.md` = visão ampla. Frescura e skill: docs/agentes/contexto-gerado.md.
