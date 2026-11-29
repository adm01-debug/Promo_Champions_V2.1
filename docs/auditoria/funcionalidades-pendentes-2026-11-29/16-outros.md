# Outros

[Voltar ao índice](README.md)

27 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (18)

### F2316 · Auditoria dos 28 domínios de componentes sem citação

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO (portfolio, shared, navigation, closer, conversation-intelligence, icp, lead-routing, playbooks, skeletons).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:295`
- **O que falta:** Fazer o lote complementar de auditoria em nível de arquivo dos 28 domínios (portfolio, shared, navigation, closer, conversation-intelligence, icp, lead-routing, playbooks, skeletons…).
- **Evidência:** ausente: `find docs -iname '*cobertura*dominio*' -o -iname '*28-dominios*'` → 0 resultados correspondentes. O único arquivo próximo, docs/estado/15_PLANO_COBERTURA_MODULOS.md, trata do ratchet de cobertura de testes (scripts/check-coverage-ratchet.mjs), não da auditoria dos 28 domínios de componentes citados (portfolio, shared, navigation, closer, conversation-intelligence, icp, lead-routing, playbooks, skeletons). Esses diretórios existem com componentes reais (confirmado via `ls src/components/<dir>`), mas nenhum lote de auditoria dedicado os cobre.| cético: docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:180-183 registra a lacuna dos 28 domínios. docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md mantém o item como 'NÃO INICIADO'. Nenhum doc posterior faz essa auditoria: `grep -rln lead-routing docs` só retorna planos e lotes antigos. docs/auditoria/00_PLANO_MESTRE_A…

### F2319 · Contagem de falsos 🟨 (/auth, /reset-password) ajustada

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE (doc).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:70`
- **O que falta:** Reclassificar /auth e /reset-password (01_FRONTEND_ROTAS.md:40-41) e ajustar a contagem de 🟨 em :306-316.
- **Evidência:** docs/estado/01_FRONTEND_ROTAS.md:36 documenta narrativamente 'São 2 falsos 🟨 conhecidos' (/auth, /reset-password), mas a tabela de contagem em 01_FRONTEND_ROTAS.md:306-312 ainda soma 48 🟨 (inclui essas 2 rotas no grupo 'somente leitura') sem subtrair os falsos positivos do total.| cético: docs/estado/01_FRONTEND_ROTAS.md:36 reconhece os '2 falsos 🟨'. Mesmo assim, as linhas :40-41 ainda classificam /auth e /reset-password como 🟨, e a tabela da seção 5 (:306-314) segue com 48 🟨. A decomposição traz '40 por serem somente leitura', sem descontar os dois. O arquivo não muda desde 2026-08-16 (`git log -- docs/estado/01_FRONTEND_ROTAS.md`, commit cf89e0b11).

### F2320 · Contagens corrigidas (451/260/44) propagadas a README

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE (doc).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:294`
- **O que falta:** Propagar os totais corrigidos 451/260/44 para docs/estado/README.md.
- **Evidência:** As contagens corrigidas (451 funcionalidades/260 parciais/44 mortas) já existem em docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:160-168 e docs/estado/ESTADO_ATUAL.md:38-43, mas docs/estado/README.md:11-23 ainda lista apenas as contagens antigas por domínio (ex.: 60, 50, 106, 38, 42, 86, 52, 16; 174 rotas; 168 EF), sem o total consolidado 451/260/44.| cético: Os números 451/260/44 estão em docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:160-168, mas docs/estado/README.md:9-23 traz só as unidades antigas por lote, sem o total corrigido. O README não muda desde 2026-08-16 (último commit 1309366ed).

### F2321 · Contagens de rotas/EF no README de docs/estado

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: AppRoutes.tsx 175 path=; 174 entradas em supabase/functions.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:46`
- **O que falta:** Recontar (180 rotas, 171 EF) ou marcar a tabela de docs/estado/README.md:9-23 como snapshot de 2026-08-16.
- **Evidência:** docs/estado/README.md:11,20 cita '174 rotas' e '168' edge functions. Real hoje: `grep -c 'path=' src/routes/AppRoutes.tsx` = 180; `ls supabase/functions| wc -l` = 173. Nenhuma marca de 'snapshot' datado na tabela do README. \| cético: docs/estado/README.md:11 diz '174 rotas' e :20 diz '168' edge functions. Real: `grep -c 'path=' src/routes/AppRoutes.tsx` = 180, e as functions são 171 (172 diretórios menos `_shared`). O README tem só a linha genérica 'Medição: 2026-08-16' (:3), que já existia quando a divergência foi apontada. Não há recontagem nem marca de snapshot na tabela.

### F2324 · Contatos "Lead Dev" preenchidos no RUNBOOK

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: placeholder.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:354`
- **O que falta:** Preencher o contato real do Lead Dev em docs/RUNBOOK.md:175.
- **Evidência:** docs/RUNBOOK.md:175 ainda tem '\| Lead Dev| Configurar no README \|' — placeholder não preenchido. \| cético: docs/RUNBOOK.md:175 ainda diz '\| Lead Dev \| Configurar no README \|'.

### F2329 · Etapa 100 do plano: Certificar ou rejeitar prontidão

- **Tipo:** Doc/config
- **O que os docs afirmam:** Só declarar pronto quando P0/P1 estiverem fechados, CI verde, reconciliação aprovada, restore testado e tráfego real saudável. Saída esperada: ata go/no-go e backlog residual. Gate: proprietário, engenharia e operação.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:783-783`
- **O que falta:** Produzir a ata go/no-go e o backlog residual depois de cumprir os pré-requisitos (P0/P1 fechados, CI verde, reconciliação, restore testado). A decisão é do dono.
- **Evidência:** docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:265 e docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:99 marcam a Etapa 100 como '🔒'/'NI' (não iniciado), saída 'ausente'. ausente: `find docs -iname '*go-no-go*' -o -iname '*ata*certific*'` → nenhum arquivo de ata go/no-go encontrado.| cético: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:266 marca a etapa 100 com 🔒 'Última etapa do programa'. `grep -rln -i 'go/no-go\\|no-go' docs` só retorna planos e status (AUDITORIA_EXAUSTIVA_2026-08-26/08-30, A_planos_execucao.md, STATUS_100_ETAPAS, HANDOFF_CLINE). Nenhuma ata existe.

### F2330 · Etapa 97 do plano: Submeter lote de remoção ao proprietário

- **Tipo:** Doc/config
- **O que os docs afirmam:** Mostrar evidência, impacto, rollback e backup de cada item. Saída esperada: aprovação/rejeição explícita nominal. Gate: obrigatório.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:780-780`
- **O que falta:** Montar o lote de remoção (evidência, impacto, rollback e backup por item) e registrar a aprovação ou rejeição nominal do dono.
- **Evidência:** docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:262 marca '🔶 Aguarda lote'; docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:96 marca a Etapa 97 como 'NI', saída 'ausente'.| cético: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:262 marca a etapa 97 com '🔶 \| Aguarda lote'. `grep -rln -i 'lote de remoç' docs` só retorna o plano, o status e A_planos_execucao.md. Não há lote submetido nem aprovação nominal registrada.

### F2332 · Inconsistência de contagem Race (38 vs 39) corrigida

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE (doc).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:166`
- **O que falta:** Corrigir a base ou as linhas em docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:274-281.
- **Evidência:** docs/estado/ESTADO_ATUAL.md:80-81 confirma explicitamente: 'O lote 05 declara base 38 mas suas linhas somam 39 ... Inconsistência registrada, não corrigida em silêncio.' docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:274-281 ainda usa base 38 em todas as linhas da tabela de contagem.| cético: docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:274 diz 'Base: 38 funcionalidades' e as linhas :278-281 usam '/ 38'. docs/estado/ESTADO_ATUAL.md:80-81 registra que a soma dá 39 e que a inconsistência não foi corrigida. O arquivo não muda desde 2026-08-16 (commit 089a7814a).

### F2333 · Numeração duplicada ADR-010 (service-layer e webauthn-simplewebauthn)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Existem dois arquivos ADR-010 (docs/decisions/ADR-010-service-layer.md e ADR-010-webauthn-simplewebauthn.md), ambos datados 2026-10-01.
- **Fontes:** `docs/decisions/ADR-010-webauthn-simplewebauthn.md:1-1`
- **O que falta:** Renumerar um deles para ADR-011 e atualizar docs/ARCHITECTURE.md:52,134.
- **Evidência:** docs/decisions/ADR-010-service-layer.md e docs/decisions/ADR-010-webauthn-simplewebauthn.md continuam ambos numerados ADR-010 (confirmado via `ls docs/decisions/`), ambos datados 2026-10-01. docs/ARCHITECTURE.md:52,134 continua referenciando 'ADR-010' de forma ambígua (sem indicar qual dos dois).| cético: Os dois ADRs seguem numerados como 010: docs/decisions/ADR-010-service-layer.md:1 ('# ADR-010: Camada de dados') e docs/decisions/ADR-010-webauthn-simplewebauthn.md:1 ('# ADR-010: WebAuthn/passkeys'). Nenhum ADR-011 existe (`grep -rn 'ADR-011' docs` → 0 resultados). docs/ARCHITECTURE.md:52 e :134 citam 'ADR-010' sem dizer qual.

### F2335 · Próximo passo: decidir destino do código dormente (Race Arena, webhooks Win/Loss, 24 EFs órfãs, 16 integrações)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Ativar, arquivar ou manter.
- **Fontes:** `docs/estado/ESTADO_ATUAL.md:319-323`
- **O que falta:** Decidir e aplicar o destino de Race Arena, webhooks Win/Loss, EFs órfãs e integrações: ativar (deploy e cron) ou arquivar (tirar do bundle, do menu e do cron).
- **Evidência:** src/components/race/ (102 arquivos) continua montado em produção via src/routes/AppRoutes.tsx (import RaceTransitionWrapper em AppRoutes.tsx:9; rotas /race-arena/*, /race-arena/closer, /sdr, /garage, /career, /admin/race-arena). As 5 functions `winloss-webhook-*` existem no repo mas nenhuma está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (só `detect-winloss-at-risk` e `export-winloss-pdf` aparecem). Nenhum ADR documenta a decisão (ver F2325).| cético: Não há decisão registrada em docs/decisions/ (ADR-001 a ADR-010, nenhum sobre Race, Win/Loss ou órfãs), nem decisão aplicada. As 5 `winloss-webhook-*` estão fora da allowlist .github/workflows/deploy.yml:144, mas o cron 42 continua chamando a health-monitor (cron.md:32). docs/prod-readiness.md:104-105 marca as telas /admin/webhooks-dead-letters e /admin/webhooks-timeline como 'BLOQUEADO: edge indisponível', ou seja, a UI está …

### F2336 · README de docs/estado carimbado como histórico

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: ESTADO_ATUAL cita banco rapjswienfhkobhlamxb; repo tem 644 migrations (doc 584) e 174 dirs de functions (doc 168).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:45`
- **O que falta:** Carimbar docs/estado/README.md e ESTADO_ATUAL.md como medição histórica superada, com ponteiro para as remediações e para IDENTIDADE_BANCO_2026-09-13.md, e corrigir a referência ao banco.
- **Evidência:** docs/estado/README.md:1-3 e docs/estado/ESTADO_ATUAL.md:3 continuam datados '2026-08-16' sem carimbo de 'superado'/'histórico'. ESTADO_ATUAL.md:3 ainda cita o banco `rapjswienfhkobhlamxb` (deveria ser `usyxfpqlsspldubptrdl`, AGENTS.md §7). Contagens seguem defasadas (ver F2320/F2321).| cético: docs/estado/README.md:3 tem só 'Medição: 2026-08-16', sem carimbo de superado nem ponteiro para remediações. docs/estado/ESTADO_ATUAL.md:3 ainda cita o banco `rapjswienfhkobhlamxb`. Nenhum arquivo de docs/estado/README.md ou ESTADO_ATUAL.md muda desde 2026-08-16 (último commit 1309366ed).

### F2337 · Reclassificação das 9 rotas 🟦 (falso positivo em 7)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: heurística não segue re-export; real 🟦 só /onboarding-tracking; /docs estática.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:69`
- **O que falta:** Reclassificar na tabela as rotas 🟦 que são falso positivo e recalcular a contagem da seção 5.
- **Evidência:** docs/estado/01_FRONTEND_ROTAS.md:53-186 ainda classifica as 9 rotas (/docs, /calendario, /playbooks, /inteligencia-compras, /inteligencia, /race-arena/closer, /race-arena/sdr, /onboarding-tracking, /busca-inteligente) como 🟦 na tabela principal, sem reclassificação; só há uma nota de ressalva na linha 331 ('os 🟦 são o grupo menos confiável... 6 dos 9 são wrappers finos'), sem mudar o símbolo de nenhuma delas.| cético: A decomposição em docs/estado/01_FRONTEND_ROTAS.md:318-329 mantém as 9 rotas como 🟦, e a tabela da seção 5 (:311) segue com 9. Só existe a ressalva em texto na :331 ('6 dos 9 são wrappers finos'), e /race-arena/closer está anotado como 'na prática tem dados reais' (:328) sem trocar o símbolo.

### F2338 · Relatórios históricos que declaram 10/10, 97,6% ou produção

- **Tipo:** Doc/config
- **O que os docs afirmam:** Documentos históricos de prontidão (10/10, 97,6%, production) contradizem o estado atual; proposta: mover para docs/history com cabeçalho "histórico".
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:617-617`
- **O que falta:** Mover para docs/history/ com cabeçalho de histórico os relatórios de prontidão 10/10, 97,6% e produção.
- **Evidência:** Nenhum diretório docs/history/ ou docs/_obsoleto existe (ausente: `find docs -type d -iname history -o -iname _obsoleto` → 0 resultados). docs/reports/AUDIT_REPORT.md segue com o título '... Inventário e Análise Técnica 10/10' sem nenhum cabeçalho de aviso histórico; docs/FUNCIONALIDADES_SISTEMA.md e docs/ENGINEERING_MANIFESTO.md ainda citam '10/10'/'97,6%' sem mover para pasta histórica (embora FUNCIONALIDADES_SISTEMA.md tenha nota de revisão 2026-10-18 rebaixando o claim — ver F2317).| cético: `find docs -maxdepth 2 -type d \| grep -i 'hist\\|obsol\\|archiv\\|arquiv'` → 0 resultados. Os relatórios com '10/10' ou '97,6%' (docs/reports/AUDIT_REPORT.md, QA_ONDA_L_FINAL.md, QA_EXHAUSTIVE_2026-07-15.md, STRESS_TEST_REPORT.md, AUDIT_2026-07-13.md, ENGINEERING_MANIFESTO.md) não têm cabeçalho 'histórico/obsoleto/superado' nas 8 primeiras linhas (grep → 0). docs/FUNCIONALIDADES_SISTEMA.md:562 …

### F2339 · TEMPLATE-regras-de-negocio.md ainda não preenchido como regras.md

- **Tipo:** Doc/config
- **O que os docs afirmam:** Template pede cópia para regras.md (atores, estados, cálculos, prazos, integrações, exceções).
- **Fontes:** `docs/contexto/regras/manual/TEMPLATE-regras-de-negocio.md:1-27`
- **O que falta:** Criar docs/contexto/regras/manual/regras.md a partir do TEMPLATE e preencher atores, estados, cálculos, prazos, integrações e exceções. Opcional: aproveitar o conteúdo de analise-prs/regras-de-negocio.md como base.
- **Evidência:** docs/contexto/regras/manual/ contém apenas README.md e TEMPLATE-regras-de-negocio.md (ls confirmado); TEMPLATE-regras-de-negocio.md:3 pede 'Copie este arquivo para regras.md ... e preencha'; nenhum regras.md ou outro .md preenchido existe (find docs/contexto/regras -maxdepth 2 -type f → só README.md e TEMPLATE-regras-de-negocio.md).| cético: ls docs/contexto/regras/manual/ → só README.md (299 B) e TEMPLATE-regras-de-negocio.md (1085 B), em main e no snapshot da branch contexto (scratchpad/contexto/docs/contexto/regras/manual/). README.md diz que arquivos desta pasta entram na seção A de 07-REGRAS-DE-NEGOCIO.md. Existe analise-prs/regras-de-negocio.md:1-3 ('Extraido de: migrations, edge functions...'), mas ele foi extraído automaticamente e está fora da pasta manual/, então não atende ao critério (arquivo preenchido em docs/contexto/regras/manual/).

### F2341 · Vertical Financial Services (KYC, AML)

- **Tipo:** Outro
- **O que os docs afirmam:** Gap vertical: KYC/AML.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:204`
- **O que falta:** Tudo: o fluxo KYC/AML no cadastro, as tabelas com RLS, a UI e as checagens de listas restritivas. Fica fora do domínio atual (CRM de brindes).
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:204 lista 'Financial Services (KYC, AML)' na seção '18. Vertical-Specific' (lista de gaps/wishlist, não funcionalidade existente); grep -rliE 'kyc\|\baml\b\|anti.money' src/ supabase/ → 0 resultados.| cético: docs/GAPS_CLASSE_MUNDIAL.md:204 ('Financial Services (KYC, AML)') está na seção 18 'Vertical-Specific', que é uma lista de desejos. Ausente: grep -rliE 'kyc\|\baml\b' src supabase → 0 resultados; grep -iE 'kyc\|aml' supabase/tables.md do snapshot → 0 resultados.

### F2342 · Vertical Healthcare (HIPAA)

- **Tipo:** Outro
- **O que os docs afirmam:** Gap vertical: HIPAA.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:203`
- **O que falta:** Tudo: controles e documentação HIPAA. O domínio atual não tem dado de saúde.
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:203 lista 'Healthcare (HIPAA compliance)' na mesma lista de gaps/wishlist; grep -rliE 'hipaa' src/ supabase/ → 0 resultados.| cético: docs/GAPS_CLASSE_MUNDIAL.md:203 ('Healthcare (HIPAA compliance)'). Ausente: grep -rliE 'hipaa' src supabase → 0 resultados; tables.md do snapshot → 0 resultados.

### F2343 · Vertical Manufacturing (BOM, configuration)

- **Tipo:** Outro
- **O que os docs afirmam:** Gap vertical: BOM/configuração.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:202`
- **O que falta:** Tudo: a entidade BOM e o configurador de produto (tabela com RLS, UI, hooks).
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:202 lista 'Manufacturing (BOM, configuration)' na mesma lista de gaps/wishlist; grep -rliE 'bill.of.materials\|\bbom\b.*config\|product.?configurator' src/ supabase/ → 0 resultados.| cético: docs/GAPS_CLASSE_MUNDIAL.md:202 ('Manufacturing (BOM, configuration)'). Ausente: grep -rliE 'bill.of.materials' src supabase → 0 resultados; grep -iE 'bom' supabase/tables.md do snapshot → 0 resultados.

### F2344 · Vertical Real Estate (listings, showings)

- **Tipo:** Outro
- **O que os docs afirmam:** Gap vertical: imóveis.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:205`
- **O que falta:** Tudo: as entidades de listagem de imóveis e de visitas, com UI e backend. Fica fora do domínio atual.
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:205 lista 'Real Estate (listings, showings)' na mesma lista de gaps/wishlist; grep -rliE '\blisting\b\|\bshowing\b\|real.estate\|imovel\|imóvel' src/ supabase/ → único hit é src/hooks/useGlobalKeyboardShortcuts.ts:172 ('Hook for showing keyboard shortcut hints'), sem relação com imóveis.| cético: docs/GAPS_CLASSE_MUNDIAL.md:205 ('Real Estate (listings, showings)'). Ausente: grep -rliE 'real.estate\|imóve\|imove' src supabase → 0 resultados; grep -iE 'listing\|imove' supabase/tables.md do snapshot → 0 resultados.

## Parcial (8)

### F2314 · ARCHITECTURE: contagens (644 migrations, 172 functions)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: diz 612/~170.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:434`
- **O que falta:** Atualizar docs/ARCHITECTURE.md:13,36,96 para 700 migrations e 171 edge functions, ou deixar explícito que são snapshot de 2026-10-18.
- **Evidência:** docs/ARCHITECTURE.md:13,35-36,96 diz '173 Edge Functions... 656 migrations (2026-10-18)'. Real hoje: `ls supabase/migrations| grep -c '\.sql$'` = 700; `ls supabase/functions \| wc -l` = 173 (confirmado 20/11/2026). O número de EF bate (173=173); o de migrations está defasado (656 vs 700). \| cético: docs/ARCHITECTURE.md:13 e :36 dizem '656 migrations (2026-10-18)'; real: `ls supabase/migrations \| grep -c '\.sql$'` = 700. Correção à evidência inicial: o número de EF também NÃO bate. docs/ARCHITECTURE.md:13,96 diz 173, mas `ls -d supabase/functions/*/ \| wc -l` = 172, contando o `_shared`, e `ls supabase/functions` = 173 só porque inclui README.md e _shared. Logo são 171 functions reais, o mesmo número de AGENTS.md §7. O doc foi atualizado uma vez (de 612/~170 para 656/173) e datado como 2026-10-18, por isso fica PARCIAL.

### F2317 · Claim "Nenhuma funcionalidade fantasma / 100% implementado"

- **Tipo:** Doc/config
- **O que os docs afirmam:** Contradito por enrich-lead stub, SMS MFA sem envio, 11+ functions sem chamador e crons ausentes. DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:182`
- **O que falta:** Rebaixar ou remover a frase absoluta de docs/FUNCIONALIDADES_SISTEMA.md:547 e o título '10/10' da :562. Incluir nas ressalvas dos dois docs o stub enrich-lead (503), as outras functions sem chamador e os crons ausentes.
- **Evidência:** Rebaixamento parcial confirmado. docs/FUNCIONALIDADES_SISTEMA.md:555-557 tem a nota 'Revisão 2026-10-18', com ressalvas sobre SMS MFA, ai-copilot órfã e o limite de 100 functions. docs/FUNCIONALIDADES_COMPLETAS.md:714-726 tem nota equivalente. Mas docs/FUNCIONALIDADES_SISTEMA.md:547 ainda diz 'Todos os hooks em src/hooks/ estão conectados a dados reais do Supabase — nenhum utiliza dados mockados ou hardcoded', e a :562 mantém o título 'Módulos World-Class (10/10)'. O stub enrich-lead (supabase/functions/enrich-lead/index.ts:35-48 responde 503 'enrichment_provider_not_configured') não está nas ressalvas: `grep -n -i enrich docs/FUNCIONALIDADES_SISTEMA.md docs/FUNCIONALIDADES_COMPLETAS.md` → 0 resultados. Crons ausentes e as demais functions sem chamador também não são citados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2318 · Comparativo: Conversation Intelligence, Email Sync, Marketplace, Mobile nativo e Data Enrichment ausentes

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela marca essas 5 capacidades como ❌ ausentes.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:254-261`
- **O que falta:** Corrigir a linha 'Conversation Intelligence' em docs/GAPS_CLASSE_MUNDIAL.md:254 (existe e está em uso) e anotar que Data Enrichment existe como stub (enrich-lead responde 503).
- **Evidência:** docs/GAPS_CLASSE_MUNDIAL.md:254-261 marca 'Conversation Intelligence ❌', mas src/components/conversation-intelligence/ConversationHub.tsx é montado em src/components/revenue-intelligence/RevenueIntelligenceHub.tsx:80-82,212 e consome dado real via src/hooks/conversation-intelligence/useConversationInsights.ts (usa useConversationAnalyses, sem Math.random/mock). 'Data Enrichment ❌' é majoritariamente correto: supabase/functions/enrich-lead/index.ts:33-48 retorna 503 'enrichment_provider_not_configured' deliberadamente (comentário no código: versão anterior inventava dados). Email/Calendar Sync, Marketplace e Mobile App Nativo seguem de fato ausentes (ausente: `grep -rliE 'gmail\|imap\|google.?calendar\|outlook\|marketplace\|capacitor\|react-native' src/ supabase/functions package.json` → nenhum resultado real).| cético: A tabela em docs/GAPS_CLASSE_MUNDIAL.md:254-261 marca ❌ em 5 capacid…

### F2322 · Contagens dos docs (88 páginas, 35 functions, 150+ tabelas) vs real

- **Tipo:** Doc/config
- **O que os docs afirmam:** Real: 175 path= em AppRoutes.tsx, 172 functions, 397 tabelas. Docs DIVERGENTES.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:40`
- **O que falta:** Regenerar docs/GAPS_CLASSE_MUNDIAL.md:282 e ajustar docs/FUNCIONALIDADES_COMPLETAS.md:12-16 para 180 rotas, 171 EF e 408 tabelas.
- **Evidência:** docs/FUNCIONALIDADES_COMPLETAS.md:12-16 já foi regenerado com contagens próximas do real (175 rotas, 173 EF, ~414 tabelas; real hoje: 180 `path=`, 173 dirs de functions, tables.md do snapshot do banco tem 414 linhas). Mas docs/GAPS_CLASSE_MUNDIAL.md:282 ainda cita '88 páginas, 35 Edge Functions, 182 hooks' — não regenerado.| cético: docs/FUNCIONALIDADES_COMPLETAS.md:10-17 foi regenerado em 2026-10-18 (175 rotas, 173 EF, ~414 tabelas), mas os números ainda não batem. Real: 180 `path=` em AppRoutes.tsx, 171 functions, e 408 tabelas no banco (`grep -c '^\| \[public\.' tables.md` = 408; o verificador anterior contou 414 linhas do arquivo, cabeçalho incluído). docs/GAPS_CLASSE_MUNDIAL.md:282 continua com '88 páginas, 35 Edge Functions, 182 hooks'.

### F2323 · Contato de segurança ([e-mail omitido]) e telefone de emergência

- **Tipo:** Doc/config
- **O que os docs afirmam:** Canal de reporte de incidentes: e-mail [e-mail omitido] e telefone +1 (555) 123-4567 (placeholder evidente).
- **Fontes:** `docs/SECURITY.md:124-127`
- **O que falta:** Remover ou corrigir o e-mail e o telefone fictício em docs/SECURITY.md:126-127.
- **Evidência:** SECURITY.md na raiz (o que o GitHub publica por padrão, sem .github/SECURITY.md) tem contato real: '[e-mail omitido]' (SECURITY.md:120), sem telefone fictício. Mas docs/SECURITY.md:126-127 (duplicata interna) ainda tem '[e-mail omitido]' e '+1 (555) 123-4567' (placeholder evidente).| cético: O SECURITY.md da raiz, que é o publicado pelo GitHub (não há .github/SECURITY.md), tem contato e nenhum telefone fictício: SECURITY.md:20 e :188 ('[e-mail omitido]'). A evidência inicial citava a linha 120. Já docs/SECURITY.md:126 traz '[e-mail omitido]' e :127 traz 'For emergency: +1 (555) 123-4567', que é placeholder.

### F2325 · Decisão documentada sobre Race, webhooks Win/Loss, 24 EF órfãs e 16 integrações

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL: winloss-webhook-health-monitor agendado; Race recebeu correções; sem decisão documentada de arquivar.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:39`
- **O que falta:** Registrar em docs/decisions/ a decisão por subsistema (Race, webhooks Win/Loss, 24 EFs órfãs, 16 integrações). Resolver o cron que chama uma function não deployada: deployar ou desagendar.
- **Evidência:** O cron `winloss-webhook-health-monitor-15min` está ativo (cron.md:32, a cada 15min, chama `trigger_internal_edge_job('winloss-webhook-health-monitor')`), mas a função `winloss-webhook-health-monitor` NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (só `detect-winloss-at-risk` e `export-winloss-pdf` aparecem; nenhuma das 5 `winloss-webhook-*` está lá) — ou seja, o cron chama uma function não deployada em produção. Nenhum ADR em docs/decisions/ (11 arquivos, nenhum sobre Race/webhooks Win-Loss/EFs órfãs/integrações) documenta decisão formal.| cético: O cron existe: cron.md:32 (job 42, `*/15 * * * *`, `trigger_internal_edge_job('winloss-webhook-health-monitor')`), e cron-runs.md:227-232 mostra execuções 'succeeded'. Mas a function não está em .github/workflows/deploy.yml:144, nenhuma das 5 `winloss-webhook-*` está. docs/prod-readiness.md:427 confirma `winloss-webhook-dispa…

### F2327 · Docs com evidência fabricada arquivados/carimbados

- **Tipo:** Doc/config
- **O que os docs afirmam:** NÃO INICIADO: TELEMETRY_MODULE_DOCS, reports/AUDIT_REPORT, auditoria_enterprise_v5, reports/BACKEND_ANALYSIS_REPORT, DOCUMENTACAO_SISTEMA, auditoria/RELATORIO_FALHAS seguem sem aviso; 6 caminhos citados inexistentes.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:292`
- **O que falta:** Carimbar como obsoleto/histórico, ou mover para docs/_obsoleto: docs/reports/AUDIT_REPORT.md, docs/auditoria_enterprise_v5.md, docs/reports/BACKEND_ANALYSIS_REPORT.md e docs/auditoria/RELATORIO_FALHAS.md. Remover a citação inexistente de docs/DOCUMENTACAO_SISTEMA.md:1575.
- **Evidência:** Remediação iniciada em 2 dos 6 docs. docs/TELEMETRY_MODULE_DOCS.md:6-11 tem o aviso 'Revisado contra o HEAD em 2026-10-18', que declara inexistentes os 4 testes citados e incorreta a alegação de 229 testes. docs/DOCUMENTACAO_SISTEMA.md:8-9 tem nota de revisão, mas a :1575 ainda cita `src/test/test-utils.tsx`, que não existe (ls → No such file). Sem carimbo nenhum: docs/reports/AUDIT_REPORT.md:1 (título '...10/10'; a :31 cita src/hooks/useAuditLogs.ts, inexistente), docs/auditoria_enterprise_v5.md:59 (useAuditLogs.ts), docs/reports/BACKEND_ANALYSIS_REPORT.md:374 (src/services/activityService.ts, inexistente) e docs/auditoria/RELATORIO_FALHAS.md. Nesses 4 arquivos, `grep -iE 'obsolet\|histórico\|revisad'` só acha uso no texto, nenhum aviso. docs/_obsoleto não existe (ls → No such file).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2331 · FEATURE_SUMMARY desatualizado (feature flags, A/B, WhatsApp, E2E, strict)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Diz que não existem feature flags/A-B/WhatsApp/E2E, mas existem useFeatureFlags, cadence_ab_tests, send-multichannel-message, tests/e2e; diz strict 100% mas há 882 erros. DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:183`
- **O que falta:** Corrigir as linhas de Feature flags e A/B testing em docs/FEATURE_SUMMARY.md:88-89.
- **Evidência:** docs/FEATURE_SUMMARY.md:90-94 já corrige WhatsApp ('⚠️ implementada via send-multichannel-message'), E2E ('✅ suite Playwright existe... 2026-10-18') e strict mode ('882 erros congelados'). Mas FEATURE_SUMMARY.md:88-89 ainda diz '❌ Feature flags — No runtime feature flag system' e '❌ A/B testing — No framework in place', enquanto src/hooks/useFeatureFlags.ts existe e é usado em src/components/templates/MainLayout.tsx e src/pages/FeatureFlagsAdmin.tsx, e a tabela `cadence_ab_tests` (tables.md:44) tem hook real src/hooks/cadences/useABTests.ts.| cético: docs/FEATURE_SUMMARY.md:90-95 corrige WhatsApp e E2E, e :99 corrige o strict ('882 erros congelados'). Mas :88 ainda diz '❌ Feature flags — No runtime feature flag system' e :89 diz '❌ A/B testing — No framework in place'. Os dois existem: src/hooks/useFeatureFlags.ts é usado em src/components/templates/MainLayout.tsx e src/components/setti…

## Não verificável (1)

### F2334 · pixels-with-personality-09.lovable.app responde HTML sem ref supabase

- **Tipo:** Doc/config
- **O que os docs afirmam:** Frontend publicado sem Supabase compilado.
- **Fontes:** `docs/estado/IDENTIDADE_BANCO_2026-09-13.md:76`
- **O que falta:** Acesso de rede ao host externo pixels-with-personality-09.lovable.app para baixar o bundle e procurar a ref do Supabase.
- **Evidência:** Tentativa de WebFetch a https://pixels-with-personality-09.lovable.app falhou: 'getaddrinfo ENOTFOUND pixels-with-personality-09.lovable.app' — host fora da allowlist de rede desta sessão (ambiente cloud).| cético: `curl https://pixels-with-personality-09.lovable.app` → 'CONNECT tunnel failed, response 403': o proxy desta sessão bloqueia o host. A constatação só aparece como medição em docs/estado/IDENTIDADE_BANCO_2026-09-13.md:75. O host segue em ALLOWED_ORIGINS no exemplo de supabase/functions/README.md:107. Produção é Vercel (docs/agentes/vercel-deploy.md:9).
