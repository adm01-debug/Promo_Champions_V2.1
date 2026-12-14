# Relatório da sessão de auditoria — 13 e 14/12/2026

Este é o registro completo do que foi feito nesta sessão: o que foi medido, o que foi descoberto, o que foi
corrigido, cada evento do GitHub recebido e o que foi decidido com ele. Os números e as listas item a item estão
nos outros arquivos desta pasta; aqui fica o fio da história.

| Arquivo                                                                                                 | Conteúdo                                                                     |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [README.md](README.md)                                                                                  | Resumo e o que está quebrado agora                                           |
| [por-modulo.md](por-modulo.md)                                                                          | Os 2.668 itens abertos, por módulo e categoria, com texto, evidência e fonte |
| [regressoes.md](regressoes.md)                                                                          | As 97 regressões trazidas pelos PRs de 05/12 a 14/12                         |
| [regras-de-negocio.md](regras-de-negocio.md)                                                            | As 164 regras de negócio conferidas, com o veredito de cada uma              |
| [decisoes-do-dono.md](decisoes-do-dono.md)                                                              | Os 349 itens que dependem de decisão, credencial, custo ou aprovação do dono |
| [fechados.md](fechados.md)                                                                              | Os 193 itens fechados desde 05/12, com o PR e a evidência                    |
| [refutados.md](refutados.md)                                                                            | Os 61 achados derrubados na verificação                                      |
| [codigo-sem-uso.md](codigo-sem-uso.md)                                                                  | Código construído e nunca ligado: 9 arquivos e 38 exports                    |
| `itens.csv`, `regras-de-negocio.csv`, `fechados-desde-05-12.csv`, `refutados.csv`, `codigo-sem-uso.csv` | Os mesmos dados em planilha                                                  |

## 1. O que falta no sistema (14/12)

**2.668 itens abertos.** 349 dependem de decisão, credencial ou aprovação do dono.

### Por tipo

| Situação                                        | Itens |
| ----------------------------------------------- | ----: |
| Existe, mas falta ligar de ponta a ponta        | 1.025 |
| Planejado e nunca iniciado                      |   502 |
| Implementado com falha                          |   449 |
| Iniciado e abandonado                           |   253 |
| Parado ou bloqueado                             |   209 |
| Regressão: voltou a quebrar entre 05/12 e 14/12 |    97 |
| Não verificável a partir desta sessão           |    70 |
| Regra de negócio indefinida (decisão do dono)   |    34 |
| Bitrix24 (descomissionar)                       |    29 |

### Por área

| Área                                 | Itens |
| ------------------------------------ | ----: |
| Infra, CI, testes e deploy           |   664 |
| Segurança, LGPD e acesso             |   399 |
| Dados e banco                        |   217 |
| Gamificação e Arena                  |   199 |
| Vendas, cotações, pedidos e comissão |   186 |
| Telas e UX (transversal)             |   165 |
| Forecast, BI e relatórios            |   121 |
| IA e coaching                        |   121 |
| Integrações e webhooks               |   117 |
| Pipeline e leads                     |   112 |
| Clientes, contas e agenda            |    99 |
| SDR, cadências e e-mail              |    91 |
| Customer Success                     |    59 |
| WhatsApp, multicanal e voz           |    43 |
| Win-Loss e competitivo               |    40 |
| Outros                               |    35 |

### O que mais pesa no negócio

1. **Deploy de produção travado agora.** Desde 14/12 às 00:05:40 UTC, todo deploy do projeto
   `promo-champions-v2-1` sai `BLOCKED` na Vercel, de qualquer agente. O último deploy no ar é o de `e0555f4`
   (#1404, 13/12 23:37 UTC). Nada mergeado depois disso chegou à produção: `88e21c0` (#1423), `4964789` (#1427)
   e `cba2ac4` (#1430) estão todos bloqueados.
   - A causa não é o autor do commit: `e0555f4` tem o mesmo autor e coautor e subiu.
   - O `updatedAt` do projeto é 14/12 00:05:40 UTC, exatamente entre o último deploy `READY` e o primeiro
     `BLOCKED`. Uma configuração do projeto mudou nesse horário.
   - A API da Vercel não informa o motivo do bloqueio (`list_deployment_events` volta vazio). Mexer na
     configuração do projeto é infra e fica com o dono.
2. **Dinheiro e estoque com conta errada:**
   - **Comissão (R001, R002):** a tela calcula com a taxa do vendedor (10% padrão), mas o banco grava por
     `commission_rules`, que tem 0 linhas. Toda comissão gravada sai a 5% e ninguém decidiu essa taxa.
   - **Total do cliente (D003):** `sync_client_total_value` soma de novo a venda fechada a cada edição e não
     estorna cancelamento.
   - **Estoque (D004):** `manage_stock_on_sale` baixa o estoque de novo ao editar venda ganha que ainda não tinha
     baixado, sem olhar o status anterior.
   - **Orçamento → venda (R022):** orçamento criado na tela grava os itens só em `quotes.items` (jsonb), e a
     conversão procura em `quote_items`. A conversão falha com `[EMPTY_ITEMS]`.
3. **Integração com o Finance pela metade (D033, D034):** a fila `sales_outbox` foi criada com gatilho e
   backfill, mas nada autoriza nem agenda o `sales-dispatch`. Quando o consumidor for ligado, o backfill manda
   cerca de 240 vendas antigas ao Finance, que abriria contas a receber de vendas já liquidadas.
4. **Segurança:**
   - **Cadastro (R135):** o cadastro público segue aberto e toda conta nova vira vendedor, com permissão para
     criar clientes e pedidos.
   - **IPs bloqueados:** a tabela `blocked_ips` existe, mas nada a consulta antes do login.
   - **Aposta de XP (R039):** o multiplicador 2x e os limites só existem na tela; pela API dá para gravar aposta
     com valores livres.
   - **MFA por SMS (D001):** o código nunca é enviado; o setup grava um código e a função de envio recusa por
     "aguarde 60 s".
5. **Migrations com versão repetida (D042, D053):** duas migrations usaram a versão `20261214130000`. O
   `apply-migration` pulou a segunda, então o cron da fila de vendas pode nunca ter sido criado.
6. **97 regressões em 9 dias.** Dos 189 PRs mergeados desde 05/12, vários quebraram algo que funcionava.

### O que andou

193 itens foram fechados desde 05/12, cada um confirmado por um segundo agente que tentou refutar o fechamento. O
maior foi a volta dos 17 crons que falhavam desde 05/12, entre eles o envio de pedidos ao Supply e a análise de
crédito no Finance: a lista de funções liberadas para cron virou a tabela `internal_edge_job_allowlist`.

## 2. Como a auditoria foi feita

### Base

- Código: `main` em `e0555f4` (13/12 23:37 UTC).
- Banco: snapshot do banco oficial `usyxfpqlsspldubptrdl` de 12/12 22:30 UTC, na branch `contexto`. A Management
  API do Supabase respondeu 401 nesta sessão, então o banco foi lido só pelo snapshot. PRs mergeados depois do
  snapshot foram julgados apenas pelo código.
- Ponto de partida: os 2.598 itens abertos da auditoria consolidada de 05/12 (#981).

### Frentes

| Frente                           | Como                                                                                                              | Agentes | Resultado                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------: | --------------------------------------------------------------------------------- |
| Delta dos PRs mergeados          | 189 PRs em 27 lotes de 7. Um agente cruza cada PR com os itens abertos; um segundo tenta refutar cada fechamento. |      53 | 193 fechados, 263 parciais, 12 pioraram, 97 regressões novas, 0 erros de execução |
| Regras de negócio                | Cada regra documentada comparada com código e banco; dois céticos por achado                                      |      27 | 164 regras: 106 confirmadas, 36 contestadas, 22 refutadas                         |
| Planos novos desde 05/12         | Documentos de plano criados depois de 05/12, promessa por promessa                                                |       — | 144 achados: 39 refutados, 81 já catalogados, 24 novos (`P###`)                   |
| Código construído e nunca ligado | Grafo de imports a partir de `src/main.tsx` e `knip --production`, cada achado confirmado com `grep`              |       — | 9 arquivos e 38 exports; 6 funcionalidades perdidas                               |

A frente de regras de negócio parou uma vez no limite semanal de uso (16 agentes falharam). Foi retomada do
ponto em que parou depois de atualizar o snapshot do banco e terminou com 27 agentes e 0 erros.

## 3. O que foi ligado e corrigido

| PR    | O que muda                                                                                                                                                                                                                       | Estado em 14/12 02:53 UTC                                   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| #1427 | Aviso "+XP" na tela quando o vendedor ganha XP. `XPToastProvider` estava montado sem nenhum jeito de ser acionado; agora o `CelebrationOverlayProvider` dispara o aviso no UPDATE de `salesperson_xp`.                           | Mergeada (`4964789`). Deploy de produção BLOCKED na Vercel. |
| #1428 | Botão e diálogo "Inscrever contatos" em Sequências: busca clientes ou vendas em aberto, seleção múltipla e envio pela edge `sequence-enroll`. Antes não existia jeito de inscrever ninguém; `sequence_enrollments` estava vazia. | Aberta, CI em andamento. Mergeia quando o CI Gate passar.   |
| #1429 | O card "Performance Queries" do /admin passa a medir todas as consultas do app pelo `QueryCache` global. Antes mostrava 0 sempre.                                                                                                | Aberta, CI em andamento. Mergeia quando o CI Gate passar.   |
| #1430 | Atualização da auditoria (itens, fechados, regras, refutados).                                                                                                                                                                   | Mergeada (`cba2ac4`). Deploy BLOCKED na Vercel (só docs).   |
| #1431 | Inventário de código sem uso, bloqueio do deploy e este relatório detalhado.                                                                                                                                                     | Aberta, CI em andamento.                                    |

Verificação antes de cada PR: `npx tsc -p tsconfig.app.json --noEmit` sem erros, `npx eslint --max-warnings 0`
nos arquivos tocados e `npx vitest run` dos testes tocados (22 testes no #1427, 11 no #1428, 1 no #1429). Depois
da falha do #1429 descrita abaixo, também `npm run typecheck:baseline` (750 erros estritos atuais contra 882 na
baseline, nenhum novo).

### Funcionalidades que não foram ligadas, e por quê

| Funcionalidade                                                       | Situação                                                                                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Perfil de XP do vendedor (`useSalespersonXP`) e `gamified-toast.tsx` | Os arquivos que precisam ser tocados estão na PR #1379, de outro agente: 202 commits, 262 arquivos e 8 checks vermelhos. Também depende da decisão E058 (qual tabela de níveis vale). |
| Checagem de IP bloqueado antes do login (`useCheckIPStatus`)         | Precisa de uma checagem no servidor antes do login: edge nova e mudança na arquitetura de segurança. Aguarda aprovação do dono.                                                       |
| Testes A/B (`useVarianteDoExperimento`)                              | O dono precisa escolher qual experimento rodar e em que tela.                                                                                                                         |

## 4. Registro dos eventos do GitHub

Cada evento recebido durante a espera do CI, com o que ele dizia e o que foi feito. Horários em UTC de 14/12.

### 01:40 — PR #1428 aberta e comentários dos bots

**Eventos:** `subscription.created` em #1428; comentários de `vercel[bot]` (deploy "Blocked"), `qodo-code-review[bot]`
("reviews are paused because your trial has ended") e `supabase[bot]` ("ignored ... no changes detected in
`supabase` directory").

**O que foi feito:** nada a corrigir. O Qodo está sem créditos e o Supabase só cria branch de preview quando a PR
mexe em `supabase/`. O bloqueio da Vercel foi investigado depois (ver 02:30).

### 01:42 — `check_run.completed`: "Supabase Types Drift" falhou em #1427 (`8895bfac4`)

```json
{
  "check": "Supabase Types Drift",
  "check_run_id": 151325394786,
  "conclusion": "failure",
  "head_sha": "8895bfac41813da1271149d01b753a5241712583",
  "pr": "adm01-debug/Promo_Champions_V2.1#1427"
}
```

**Diagnóstico:** o log do job mostra na linha 936
`##[error]Types are out of sync. Run: supabase gen types typescript --project-id usyxfpqlsspldubptrdl > src/integrations/supabase/types.ts`.
A PR não toca `types.ts`, e o mesmo check falhou no #1423, que foi mergeado na `main` com o CI Gate verde. A
divergência é entre o `types.ts` da `main` e o banco de produção, e o check não é obrigatório (o obrigatório é o CI
Gate).

**O que foi feito:** um comentário no #1427 explicando a falha
([comentário 7684903159](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1427#issuecomment-7684903159)).

### 01:42 e 01:44 — PRs #1429 e #1430 abertas

**Eventos:** `subscription.created` e os mesmos três comentários de bots em cada uma.

**O que foi feito:** nada; os comentários são os mesmos do #1428.

### 01:45 — Re-scan de código sem uso

**O que foi feito:** as branches de #1427, #1428 e #1429 foram aplicadas juntas, só localmente, sem push, e o
`knip` rodou de novo. Os 7 símbolos ligados (`useEnrollContacts`, `useEnrollableContacts`, `EnrollContactsDialog`,
`monitorQueryCache`, `useXPToast`, `XPToastProvider`, `decidirGanhoDeXP`) deixaram de aparecer como sem uso. Os 9 arquivos órfãos do grafo de imports continuam
os mesmos, porque nenhuma das três PRs os toca. O knip, que conta re-export em barrel e import só de tipo como uso,
aponta apenas `src/test/g3Render.tsx`, um utilitário de teste.

O re-scan também mostrou que o #1428 tinha criado um export desnecessário, `OPEN_SALE_STATUSES`. O export foi
tirado no commit `0caa0776c` (11 testes passando).

### 01:47 — `status`: Vercel "Deployment was blocked" em #1428 (`0caa0776c`)

**O que foi feito:** nada nesse momento. É o bloqueio geral da Vercel, investigado às 02:30.

### 02:09 — `check_run.completed`: "CI Gate" falhou em #1428 (`ada555aa7`)

```json
{
  "check": "CI Gate",
  "check_run_id": 151335557063,
  "conclusion": "failure",
  "head_sha": "ada555aa7b7239750f211a6e71d6367b17e4a58e",
  "pr": "adm01-debug/Promo_Champions_V2.1#1428"
}
```

**Diagnóstico:** o log do gate lista `job obrigatorio detect-changes=cancelled`, `lint-and-typecheck=cancelled`,
`test=cancelled`, `build=cancelled` e os demais como `cancelled`. Os jobs foram cancelados porque o commit
`0caa0776c` foi enviado depois; o gate conta cancelado como falha. Não é erro de código.

**O que foi feito:** nada. O commit novo ganhou um run próprio.

### 02:10 — `check_suite.completed` em #1428 (`ada555aa7`)

**O que foi feito:** nada; o evento é do commit antigo.

### 02:29 — `check_suite.completed` em #1430 (`3671c3a9e`)

**Diagnóstico:** o CI Gate passou em #1427 e em #1430.

**O que foi feito:** squash-merge das duas:

- #1427 → `496478988` (02:29:57 UTC)
- #1430 → `cba2ac434` (02:30:00 UTC)

As branches foram apagadas pelo próprio GitHub no merge (a chamada de exclusão respondeu
`422 Reference does not exist`).

### 02:29 — `check_run.completed`: "Supabase Types Drift" falhou em #1429 (`188dafd96`)

**O que foi feito:** o mesmo diagnóstico do #1427. Um comentário no #1429
([comentário 7685619786](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1429#issuecomment-7685619786)).

### 02:30 — `pull_request.closed` (merged) em #1427 e #1430

**O que foi feito:** conferência do deploy de produção na Vercel. `list_deployments` do projeto
`prj_xopO26Psrg7C2VEWk92g152doerE` mostrou:

| Commit      | PR    | Criado (UTC) | Estado  |
| ----------- | ----- | ------------ | ------- |
| `cba2ac434` | #1430 | 14/12 02:30  | BLOCKED |
| `496478988` | #1427 | 14/12 02:30  | BLOCKED |
| `88e21c041` | #1423 | 14/12 01:38  | BLOCKED |
| `e0555f4ad` | #1404 | 13/12 23:37  | READY   |

O status `Vercel` dos commits diz `Deployment was blocked` nos três primeiros e `Deployment has completed` no
`e0555f4`. O projeto tem `updatedAt` 14/12 00:05:40 UTC. `get_deployment` e `list_deployment_events` não trazem o
motivo. Conclusão: uma configuração do projeto mudou às 00:05 e desde então nada sobe. Fica com o dono, por ser
infra.

### 02:32 — `check_run.completed`: "Lint & Type Check" falhou em #1429 (`188dafd96`)

```json
{
  "check": "Lint & Type Check",
  "check_run_id": 151345723093,
  "conclusion": "failure",
  "head_sha": "188dafd9610c816f11d68f366cf9c22324315fc6",
  "pr": "adm01-debug/Promo_Champions_V2.1#1429"
}
```

**Diagnóstico:** o ESLint passou (131 avisos, dentro do limite de 131). A falha foi no typecheck estrito com
baseline:
`src/hooks/useQueryPerformance.test.ts|TS2532: 2 atual > 0 baseline`, em
`src/hooks/useQueryPerformance.test.ts(28,12)`. O teste lia `byQueryKey['["ok"]'].count` sem conferir se a chave
existe, e o CI roda com `noUncheckedIndexedAccess`. Erro desta PR.

**O que foi feito:** troca para `byQueryKey['["ok"]']?.count` e `byQueryKey['["falha"]']?.errors`, commit
`a0b72c0f0`. Antes do push: `npm run typecheck:baseline` → "Sem erros novos acima da baseline de typecheck
estrito"; o teste passa; ESLint sem avisos. A mesma checagem foi rodada no #1428 e também passou.

### 02:32 — `check_run.completed`: "Supabase Types Drift" falhou em #1428 (`0caa0776c`)

**O que foi feito:** um comentário no #1428 explicando o drift e o bloqueio da Vercel
([comentário 7685694450](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1428#issuecomment-7685694450)).

### 02:34 — `status`: Vercel "Deployment was blocked" em #1429 (`a0b72c0f0`)

**O que foi feito:** nada novo; é o bloqueio geral, já registrado.

### 02:42 — `check_run.completed`: "CI Gate" falhou em #1429 (`188dafd96`)

```json
{
  "check": "CI Gate",
  "check_run_id": 151352125114,
  "conclusion": "failure",
  "details_url": "https://github.com/adm01-debug/Promo_Champions_V2.1/actions/runs/49193522531/job/151352125114",
  "head_sha": "188dafd9610c816f11d68f366cf9c22324315fc6",
  "pr": "adm01-debug/Promo_Champions_V2.1#1429"
}
```

**O que foi feito:** nada. A falha é do commit antigo `188dafd`, que tinha o erro de tipo. O commit novo
`a0b72c0f0` tem a correção e um run próprio.

### 02:42 — `check_suite.completed` em #1429 (`188dafd96`)

```json
{
  "head_sha": "188dafd9610c816f11d68f366cf9c22324315fc6",
  "pr": "adm01-debug/Promo_Champions_V2.1#1429"
}
```

**O que foi feito:** nada; também é o commit antigo. A espera continua pelo CI de #1428 (`0caa0776c`) e #1429
(`a0b72c0f0`).

### 02:45 — PR #1431 aberta

**Eventos:** `subscription.created`, Vercel "Deployment was blocked" em `5d0973b9e` e os comentários de Qodo e
Supabase.

**O que foi feito:** um comentário no #1431 explicando que o bloqueio é do projeto todo
([comentário 7685865851](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1431#issuecomment-7685865851)).

### 02:50 — Conferência independente do próprio relatório

**O que aconteceu:** antes do merge, um segundo conjunto de agentes conferiu cada número e cada afirmação deste
pacote contra o código, o CSV e a API do GitHub. Os 38 fatos sobre o GitHub (PRs, commits, comentários, horários)
bateram. Quatro afirmações do texto estavam erradas:

| Onde                                         | Estava                                                     | Correto                                                                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| README e este relatório                      | 85 achados já catalogados                                  | **81**: P001, P011, P052 e P056 tinham sido contados duas vezes                                                                                       |
| `codigo-sem-uso.md`, README e este relatório | 37 exports sem uso, 5 da classe A                          | **38**, com **6** da classe A: o knip achou 37 e o `XPToastContext` foi achado à mão; o CSV já tinha as 38 linhas                                     |
| README (D033) e este relatório (§1)          | Fila de vendas sem consumidor no Finance e no Supply       | **Só o Finance.** O Supply tem fila própria (`supply_outbox`), que já roda (N082)                                                                     |
| `codigo-sem-uso.md` e este relatório (§4)    | "O único arquivo órfão restante é `src/test/g3Render.tsx`" | Os **9** arquivos órfãos do grafo de imports continuam iguais; só o knip, que conta re-export e import de tipo como uso, aponta apenas `g3Render.tsx` |

**O que foi feito:** as quatro correções foram aplicadas no commit `c3b96a139` desta PR.

### 02:56 — Commit `c3b96a139` em #1431

**O que foi feito:** push de "docs: corrige contagens e alcance da fila de vendas no relatório de 14/12". O hook de
pré-commit formatou os três arquivos com o prettier e o commitlint aceitou a mensagem.

### 02:59 — `issue_comment.edited` (vercel[bot]) e `status`: Vercel "Deployment was blocked" em #1431 (`c3b96a139`)

```json
{
  "context": "Vercel",
  "description": "Deployment was blocked",
  "details_url": "https://vercel.com/promo-brindes-2027/promo-champions-v2-1/3VpcdMDM3WYsE5c54Knd5mCU44ku",
  "pr": "adm01-debug/Promo_Champions_V2.1#1431",
  "sha": "c3b96a1399368a0c835df22cb75e0b99cc4d11ba",
  "state": "failure"
}
```

**O que foi feito:** nada novo. É o mesmo bloqueio do projeto inteiro, desde 14/12 00:05 UTC, já comentado nesta PR
([comentário 7685865851](https://github.com/adm01-debug/Promo_Champions_V2.1/pull/1431#issuecomment-7685865851)).
O bot editou o próprio comentário de status; não há pedido de mudança.

### Fila do CI

Entre 01:40 e 02:53 a fila de execução do GitHub Actions ficou congestionada: a certa altura havia 19 runs na fila e
4 rodando. Um vigia em segundo plano conferiu o CI Gate a cada 30 s. O primeiro parou no limite de 40 min, e um
segundo foi iniciado com limite de 2 h. Às 03:02, depois do commit de correção, o vigia passou a
acompanhar também #1431. Nesse horário o CI Gate de #1428 seguia na fila e os de #1429 e #1431 ainda nem tinham
sido criados. O merge das três PRs acontece só depois do CI Gate verde.

## 5. O que não foi verificado, e por quê

- **Deploy das edge functions:** a Management API do Supabase respondeu 401; não deu para listar as functions
  deployadas.
- **Estado atual do banco:** lido pelo snapshot de 12/12 22:30 UTC, não ao vivo, pelo mesmo motivo.
- **Funcionamento em produção do que foi ligado:** o deploy está bloqueado na Vercel, e
  `promo-champions-v2-1.vercel.app` não é alcançável pela rede desta sessão (o proxy recusou a conexão com 403).
- **Motivo exato do bloqueio da Vercel:** a API não traz eventos nem descrição além de "Deployment was blocked".

## 6. Próximos passos

1. **Liberar o deploy na Vercel.** Tudo mergeado desde 13/12 23:37 está fora do ar. Fica no painel do projeto
   `promo-champions-v2-1`, na configuração alterada em 14/12 00:05 UTC.
2. **Corrigir comissão, total do cliente e estoque.** Hoje o vendedor vê 10% e recebe 5%, e o total do cliente e
   o estoque contam em dobro a cada edição (R001, R002, D003, D004).
3. **Desligar o backfill antes de ativar a fila de vendas.** Evita abrir cerca de 240 contas a receber de vendas
   já pagas no Finance (D034).
