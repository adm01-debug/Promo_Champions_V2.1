# Regressões trazidas pelos PRs de 05/12 a 14/12 — 97

Cada item é algo que um PR mergeado nesse período quebrou ou deixou pela metade. A coluna "fonte" traz o commit (`delta-14-12:<sha>`) do lote em que o achado apareceu.

| Severidade | Itens |
| ---------- | ----: |
| alta       |     9 |
| media      |    40 |
| baixa      |    48 |

## Clientes, contas e agenda (1)

- **D062** [baixa] (Edge function) As duas edges novas respondem erro com {success,error}/{ok,error} soltos, sem _shared/http-envelope.ts, o que viola a regra do AGENTS.md §7 para função nova
  - Evidência: supabase/functions/receive-catalog-sync/index.ts e supabase/functions/publish-client-to-singu/index.ts não importam errorEnvelope/jsonResponse
  - Fonte: delta-14-12:8265494 (#1161) · Verificação: sem verificação cética

## Customer Success (7)

- **D072** [media] (Processo/docs) A doc passou a afirmar que o MCP Vercel não lê o projeto no team novo (vazio/404 para team_MhzzrRgj5WOTw9VgJ1lmV9HD). Isso é falso. Com essa afirmação, os agentes deixam de confirmar o deploy pelo MCP e ficam só no status check ou pedem ao dono.
  - Evidência: docs/agentes/vercel-deploy.md:20-22. Em 14/12, mcp__Vercel__get_project com esse teamId devolveu o projeto (prj_xopO26Psrg7C2VEWk92g152doerE, latestDeployment dpl_GtSeLLTT3WQ1JzxF7KvGAFvRX9p8).
  - Fonte: delta-14-12:66b1c5c · Verificação: sem verificação cética
- **D046** [baixa] (Processo/docs) Artefato gerado foi versionado na raiz: sql-coverage-matrix.md (466 linhas, carimbado 2026-12-07). Ele é reescrito a cada execução de run-sql-tests.sh, o que gera churn no working tree e uma matriz desatualizada no repo (nem lista a suíte nova).
  - Evidência: sql-coverage-matrix.md:3 'Gerado por scripts/sql-coverage-matrix.mjs em 2026-12-07'; scripts/run-sql-tests.sh:9,40 grava esse arquivo 'para upload como artefato'
  - Fonte: delta-14-12:efe8814 · Verificação: sem verificação cética
- **D058** [baixa] (CI/deploy) A PR marcou a etapa 254 como concluída e documentou no workflow um 'filtro de autor no gatilho' que não existe. O diff só tem comentários e a troca de permissions de nível. O startup_failure continuou, o que mascarou o defeito até a #1333.
  - Evidência: git show 5b13e33 -- .github/workflows/dependabot-fix-lockfile.yml: o on.pull_request_target só ganhou comentários. Em docs/qa/05-PROGRESSO.md a linha da 254 passou para [x] com 'Filtro movido para o gatilho'. O workflow atual registra 97 startup_failure depois disso (dependabot-fix-lockfile.yml:6-12).
  - Fonte: delta-14-12:5b13e33 · Verificação: sem verificação cética
- **D070** [baixa] (CI/deploy) O inventário de infraestrutura ficou com duas linhas duplicadas para edge-functions-guards.yml. Elas citam números de linha herdados dos arquivos antigos (:4-15, :50-51, :37, :48), que não correspondem ao arquivo novo, e a linha de input-validation sumiu.
  - Evidência: docs/estado/12_INFRA_CI_TESTES.md, diff do 1be4492: '+| `edge-functions-guards.yml` | ... (`:4-15`) ... `:50-51`' duplicada, e '+| `lint-request-id.ts` | `edge-functions-guards.yml:37`'. No arquivo novo, os paths estão em :14-38 e o lint-request-id em outra linha.
  - Fonte: delta-14-12:1be4492 · Verificação: sem verificação cética
- **D073** [baixa] (Processo/docs) A troca de slug ficou incompleta: o padrão de URL de preview ainda aponta para o team antigo, juca1.
  - Evidência: docs/agentes/vercel-deploy.md:11 ainda tem 'promo-champions-v2-1-git-<branch-slug>-juca1.vercel.app'. O get_project lista o domínio 'promo-champions-v2-1-git-main-promo-brindes-2027.vercel.app'.
  - Fonte: delta-14-12:66b1c5c · Verificação: sem verificação cética
- **D082** [baixa] (Banco) Documentação ficou desatualizada pela consolidação. docs/API.md ainda lista as funções dropadas refresh_materialized_views e reindex_tables. docs/RLS_MATRIX.md cita a migration 20261217120000, que não existe (foi renumerada para 20261219130000).
  - Evidência: docs/API.md:713,718; docs/RLS_MATRIX.md:46; ls supabase/migrations | grep 20261217120000 → 0
  - Fonte: delta-14-12:ad16d64 (#1232) · Verificação: sem verificação cética
- **D090** [baixa] (Banco) A tabela de estado nova da SCHEMA_CONVENTIONS.md está errada: diz que geocode_cache não tem policy e que o revoke das três tabelas ainda falta chegar em produção. Em produção, as três já têm as duas camadas.
  - Evidência: docs/SCHEMA_CONVENTIONS.md:65 (Policy '—' para geocode_cache) e :69 ('Falta só ... chegarem em produção'). Contradizem supabase/migrations/20261112134500_rls_deny_all_daily_challenge_rotations_geocode_cache.sql:19 (CREATE POLICY 'Deny all access to geocode_cache') e o snapshot 12/12: policies.md:8, :273 e :422 mostram as 3 policies; grants.md:10, :345 e :544 mostram só service_role.
  - Fonte: delta-14-12:8fe7cba · Verificação: sem verificação cética

## Dados e banco (6)

- **D065** [media] (Processo/docs) O trigger sync_product_stock_from_log grava products.stock_quantity a partir de ajustes manuais, e o receive-catalog-sync sobrescreve a mesma coluna com o valor do ERP. O ajuste manual se perde sem aviso no próximo sync
  - Evidência: snapshot functions/ sync_product_stock_from_log (UPDATE products.stock_quantity); receive-catalog-sync/index.ts upsert onConflict sku com stock_quantity
  - Fonte: delta-14-12:abc98dc (#1165) + 8265494 (#1161) · Verificação: sem verificação cética
- **D010** [baixa] (Banco) Migrations já aplicadas foram editadas no lugar (o ledger não reaplica), então o arquivo do repo deixa de refletir o que rodou em produção.
  - Evidência: git show --stat b7d0d38/1f90a7a altera supabase/migrations/20261208300000__, 20261208460000__, 20261208530000_* (versões já em migrations.md do snapshot).
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D048** [baixa] (Banco) A allowlist do detector ficou larga e com entrada morta. scripts/verify-dispatcher-request-id.sh continua liberado para JWT anon, embora o literal já tenha saído, então um JWT recolocado ali passa em silêncio. Qualquer migration nova (regex ^supabase/migrations/\d+_.+\.sql$) também pode trazer JWT anon literal sem reprovar o gate.
  - Evidência: scripts/security/check-no-committed-service-role.ts:70-75 (entrada do .sh) e :76-80 (regex de todas as migrations, não só as 5 históricas)
  - Fonte: delta-14-12:72c88b9 · Verificação: sem verificação cética
- **D067** [baixa] (Processo/docs) archive_old_activities passou a ter botão na UI, mas activities_archive não existe no banco: a ação manual tende a falhar em produção
  - Evidência: useSaudeOperacional.ts chama archive_old_activities; snapshot tables/ sem activities_archive
  - Fonte: delta-14-12:abc98dc (#1165) · Verificação: sem verificação cética
- **D081** [baixa] (Banco) A regra 7 do check-migrations reprova qualquer statement que contenha a palavra TRUNCATE. Isso inclui hardening legítimo como 'REVOKE TRUNCATE ON ... FROM anon' (padrão do próprio repo, ex.: 20260902120000:19) e triggers 'ON TRUNCATE'. A migration nova passa a exigir o comentário de escape.
  - Evidência: scripts/check-migrations.mjs:66 (/\bTRUNCATE\b/i sem distinguir REVOKE/GRANT); supabase/migrations/20260902120000_revoke_anon_truncate_and_fix_battle_score.sql:19
  - Fonte: delta-14-12:4d0ff21 (#1233) · Verificação: sem verificação cética
- **D087** [baixa] (Processo/docs) O PR #1288 foi mergeado com diff vazio. O título diz que remove os needs_review/review_reason duplicados, mas o commit não altera nenhum arquivo, e a duplicação ficou na main até o ee9cf92.
  - Evidência: git show --stat 7fc8013 não lista nenhum arquivo. types.ts no 7fc8013 continua com 6 ocorrências de needs_review.
  - Fonte: delta-14-12:7fc8013 · Verificação: sem verificação cética

## Forecast, BI e relatórios (12)

- **D011** [media] (Banco) O card 'Comparativo com o período anterior' mostra crescimento inventado: quando o período anterior tem 0 negócios ou receita, a RPC devolve growth = 100 e o card pinta '+100.0%' em verde, mesmo com o período atual também em 0. O estado vazio 'Nenhum negócio fechado' nunca aparece, porque interpretarComparativo sempre devolve objeto para o jsonb.
  - Evidência: snapshot functions/public/get_historical_benchmark__f13722b609fda419.sql: 'CASE WHEN previous_period_revenue = 0 THEN 100' (o mesmo vale para deals_pct); src/hooks/analytics/useHistoricalBenchmark.ts:31-36 só devolve null quando o dado não é objeto; src/components/analytics/ComparativoPeriodoCard.tsx:109-111 (ramo !data inalcançável) e :25-44 (formatarVariacao/Variacao).
  - Fonte: delta-14-12:6a38e46 · Verificação: sem verificação cética
- **D016** [media] (Processo/docs) A confiança lê as 3 linhas mais recentes de forecast_accuracy por computed_at. compute-forecast-accuracy grava todas as linhas de uma rodada com o mesmo computed_at, para até 500 snapshots, por dono e globais, e grava mape=0 quando o forecast do snapshot é 0. Quando a tabela for preenchida, a 'confiança' sairá de 3 snapshots arbitrários (sem desempate) e pode virar 100%/'ALTA' por snapshots de forecast zero. Hoje é latente: a tabela tem 0 linhas.
  - Evidência: SalesForecast.tsx:62-66 .order('computed_at').limit(3); salesForecast.ts:32-39; compute-forecast-accuracy/index.ts:65,78-79 (computedAt único; mape = 0 quando forecast <= 0) e :37-41 (limit 500, todos os owners); snapshot stats.md:302 forecast_accuracy=0.
  - Fonte: delta-14-12:641f132 (#1033) · Verificação: sem verificação cética
- **D055** [media] (Banco) Criou jobs duplicados, com horários diferentes, para quatro edges que já estavam agendadas. O PR partiu da premissa errada de que elas 'nunca foram agendadas'. O snapshot-forecast passou a rodar de hora em hora além do mensal e grava um lote novo em forecast_snapshots a cada execução, sem dedupe.
  - Evidência: Pares de jobs no cron.md: qbr-generator 254 daily (:55) + 285 monthly (:77); snapshot-forecast 257 monthly (:58) + 288 hourly (:80); recompute-stage-baselines 259 weekly (:60) + 286 daily (:78); send-time-optimizer 263 daily (:64) + 287 weekly (:79). snapshot-forecast/index.ts:115-117 faz .insert sem upsert. forecast_snapshots ~260 linhas (stats.md:75).
  - Fonte: delta-14-12:1e3cee4 · Verificação: sem verificação cética
- **D079** [media] (Edge function) O novo status 'archived' não entrou em WON nem em LOST, então isOpenSaleStatus('archived') devolve true. Negócio arquivado volta a contar como pipeline aberto em forecast, cobertura, SLA e notificações, tanto no front quanto nas edge functions. O próprio progresso de QA registra o achado e ele não foi tratado.
  - Evidência: src/constants/index.ts:93-94 e supabase/functions/_shared/sale-statuses.ts:32 (abertos = não ganho e não perdido); docs/qa/05-PROGRESSO.md (linha de 2026-12-10, etapa 043)
  - Fonte: delta-14-12:ad16d64 (#1232, mig 20261219190000) · Verificação: sem verificação cética
- **D012** [baixa] (Tela/front) O card usa um intervalo de datas diferente do resto da tela de Relatórios. Ele manda o dateRange cru (fim às 00:00 quando o intervalo é escolhido no calendário, início no horário atual nos atalhos 7d/30d), enquanto useReportData usa startOfDay/endOfDay. Assim o último dia escolhido fica fora do card e os totais não batem com os KPIs da mesma página.
  - Evidência: src/hooks/analytics/useHistoricalBenchmark.ts:51-52,64 (toISOString direto); src/pages/Relatorios.tsx:66,196,254; contraste com src/hooks/useReportData.ts:52-55 (startOfDay/endOfDay).
  - Fonte: delta-14-12:6a38e46 · Verificação: sem verificação cética
- **D015** [baixa] (Processo/docs) No empate (lacuna 0, por exemplo os dois a 0% no início do dia ou os dois a 100%), viradaDoDuelo devolve null e o card mostra '<2º> precisa bater mais de uma meta pendente para empatar o percentual de hoje', o que é falso: eles já estão empatados.
  - Evidência: duelo.ts:38-39 'if (... lacuna <= 0) return null'; ActivityVersusDuel.tsx:143-155 usa o mesmo texto para null, sem tratar o empate.
  - Fonte: delta-14-12:b9237f0 (#1031) · Verificação: sem verificação cética
- **D017** [baixa] (Tela/front) O novo card 'Funnel de Engajamento' tem um ramo de erro que nunca dispara. useEmailMetrics ignora o erro das duas consultas, então quando a leitura falha a tela diz 'Nenhum e-mail enviado nos últimos 30 dias'. Antes, em falha, a tela mostrava a maquete fixa; agora mostra uma afirmação falsa de base vazia.
  - Evidência: src/hooks/useEmailMetrics.ts:73 e :80 só desestruturam { data: logs } e { data: events }, sem error e sem throw, então o error de useQuery fica sempre null. src/pages/EmailAnalyticsPage.tsx:73-75 é o ramo de erro morto, e :81 cai em 'Nenhum e-mail enviado nos últimos 30 dias' porque totalSent fica 0.
  - Fonte: delta-14-12:d458729 (#1037) · Verificação: sem verificação cética
- **D022** [baixa] (Tela/front) A consulta de 6 meses do BI do gestor deixou de filtrar só as ganhas e agora traz todos os status, sem paginação nem ordenação. Pelo limite de linhas do PostgREST (1000 por padrão), quando o volume de 6 meses passar desse teto as séries de receita e de conversão serão cortadas sem aviso. Hoje o risco está latente: sales tem ~960 linhas no total (stats.md:22).
  - Evidência: src/services/biService.ts:74-79 (.from('sales').select('amount, status, created_at').is('deleted_at', null).gte('created_at', subMonths(now, 6)) sem .in('status', ...), sem .order nem .range); snapshot stats.md:22 public.sales ~960
  - Fonte: delta-14-12:ec97b30 · Verificação: sem verificação cética
- **D025** [baixa] (Processo/docs) O PR diz que as 21 telas estão 'integradas com hook/serviço real', mas pôs no menu telas cujo fluxo principal é fictício ou bloqueado. 'Intelligence Cockpit' tem simulador com valores fixos e grafo com texto fixo. 'Assinatura Digital' tem envio e confirmação que só lançam erro. Agora estão a um clique para todos os perfis do menu.
  - Evidência: sidebarMenuData.ts:336 (/inteligencia) -> ScenarioSimulator.tsx:31-33 useState fixo e RelationshipGraph.tsx:30 texto fixo; sidebarMenuData.ts:358 (/assinatura-digital) -> useDigitalSignatures.ts:123-140 sendForSignature e updateSignerStatus com throw new Error(DIGITAL_SIGNATURE_INTEGRATION_MESSAGE).
  - Fonte: delta-14-12:545c732 · Verificação: sem verificação cética
- **D051** [baixa] (Banco) frame-ancestors 'self' deixou de ser imposto por CSP: o único header CSP que bloqueava foi trocado por Report-Only, e <meta> não aceita frame-ancestors. Contra clickjacking sobra só o X-Frame-Options SAMEORIGIN.
  - Evidência: git show cd7fe65 -- vercel.json: '-Content-Security-Policy: frame-ancestors 'self'' virou '+Content-Security-Policy-Report-Only' (vercel.json:22-23). X-Frame-Options SAMEORIGIN continua em vercel.json:18-19.
  - Fonte: delta-14-12:cd7fe65 (#1124) · Verificação: sem verificação cética
- **D056** [baixa] (Edge function) A função snapshot-forecast foi tocada e continua respondendo erro com {error} solto, sem _shared/http-envelope.ts, o que viola a regra do AGENTS.md §7 para função tocada.
  - Evidência: supabase/functions/snapshot-forecast/index.ts:43 retorna JSON.stringify({ error: "Unauthorized" }) e :124 retorna JSON.stringify({ error: e.message }); grep errorEnvelope no arquivo dá 0.
  - Fonte: delta-14-12:1e3cee4 · Verificação: sem verificação cética
- **D071** [baixa] (Edge function) A recusa por origem (etapa 030) quase não restringe nada. A UI sempre acrescenta o domínio do próprio app a allowed_origins, e é esse o Origin que a página /embed/report envia. Assim, qualquer site que embuta o iframe passa, e qualquer chamador fora do navegador passa forjando o header Origin. A lista não controla quais sites externos exibem o relatório, mas 05-PROGRESSO trata a etapa como 'recusa origem fora da lista'.
  - Evidência: src/components/reporting/EmbedTokenManagerDialog.tsx:71-75 faz `allowed_origins: origins.includes(appOrigin) ? origins : [...origins, appOrigin]`. supabase/functions/report-embed-public/index.ts:97-99 compara só o header Origin, que pode ser definido livremente fora do navegador. O próprio comentário em index.ts:91-94 admite que o Origin é o do app, não o do site do cliente.
  - Fonte: delta-14-12:e9cb6df · Verificação: sem verificação cética

## Gamificação e Arena (13)

- **D002** [media] (Banco) gerar_codigo_sms_mfa tem EXECUTE para authenticated e devolve o código em claro; sms_verification_codes nega SELECT ao usuário, mas a RPC expõe o código e verify_mfa_code aceita código SMS no login — anula a prova de posse do telefone.
  - Evidência: supabase/migrations/20261209010000_mfa_sms_entrega_real.sql:127 (retorna code) e :133 (GRANT authenticated); snapshot policies.md:863 (sms_verification_codes sem SELECT para authenticated); functions.md:230.
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D023** [media] (Edge function) O botão 'Religar integração' dá toast de sucesso, mas não religa nada e o circuito continua aparecendo como aberto. A RPC só grava um evento CLOSED. O estado do disjuntor nas edge functions fica num Map em memória, por isolate, que não lê o banco. E o painel calcula 'abertos' filtrando OPEN nos 10 últimos eventos, então o OPEN antigo segue na lista depois do reset. O admin acredita ter religado uma integração que continua no mesmo estado.
  - Evidência: AdminSystemStatus.tsx:62-81 (mutation + toast 'Integração ... religada'); snapshot functions/public/fn_admin_reset_circuit__9c900851bc3e0d8b.sql (só INSERT em circuit_breaker_events); supabase/functions/_shared/circuit-breaker.ts:4,33 (registry em memória, por isolate); src/hooks/admin/useAdminStats.ts:76-79,92 (limit 10 + filter new_state==='OPEN').
  - Fonte: delta-14-12:8c6ef7f · Verificação: sem verificação cética
- **D045** [media] (Banco) O teste procura só o literal 'true' via pg_get_expr. Policies equivalentes, como `(auth.role() = 'authenticated'::text)`, passam como fechadas, então forecast_snapshots e forecast_accuracy seriam dadas como OK mesmo abertas a todo autenticado.
  - Evidência: rls_desempenho_por_papel_assertions.sql:85-86 (compara = 'true'); snapshot policies.md:408 e :416 'Allow read for all authenticated users' USING (auth.role() = 'authenticated'::text)
  - Fonte: delta-14-12:efe8814 · Verificação: sem verificação cética
- **D060** [media] (Edge function) A rota /importar-exportar libera gerente (Manager), mas a edge publish-client-to-singu exige admin (requireAdmin = has_role admin). Gerente que importa clientes recebe 403 'Erro ao publicar cadastro no Singu'
  - Evidência: src/routes/AppRoutes.tsx:~948-953 (<Manager>); supabase/functions/publish-client-to-singu/index.ts requireAdmin
  - Fonte: delta-14-12:8265494 (#1161) · Verificação: sem verificação cética
- **D076** [media] (Banco) O teste de regressão do EX-07 se desliga sozinho. O marcador '-- pre-migration:' usa a mesma condição da asserção (presença de 'rejection_reason' na função). Hoje produção perdeu a gravação de loss_reason porque a função foi sobrescrita por 20261219200000. Por isso remote_suite_psql trata a suíte como migration ainda não aplicada e pula com aviso, em vez de falhar: a perda do fix fica invisível na CI.
  - Evidência: supabase/tests/sync_quote_rejection_loss_reason_assertions.sql:5 (marcador) e :15-17 (asserção), com a mesma condição; scripts/run-sql-tests.sh:77-79 (suite_aguarda_migration retorna 0 e pula); snapshot functions/public/sync_quote_to_sale_status__12ae32cb1ec02d01.sql sem 'rejection_reason'.
  - Fonte: delta-14-12:b13b32e · Verificação: sem verificação cética
- **D095** [media] (Tela/front) O clima que o overlay mostra na Arena é calculado sem o início da temporada. Em /race-arena ele contradiz o selo do cabeçalho, e na TV tende a mostrar 'Tempestade' sempre. O RaceArena calcula useTrackConditions com seasonStart: seasonStartedAt, mas nenhuma tela passa seasonStartedAt ao componente. Sem ele, elapsedMs fica em 2h e baselinePer2h vira o total de deals da temporada inteira. Com isso, intensity = recentes/total fica quase sempre abaixo de 0,3, o que dá 'storm'. Enquanto isso, o RaceArenaView já mostra o TrackConditionsBadge calculado com season.start_date.
  - Evidência: src/components/race/RaceArena.tsx:112-116 (seasonStart: seasonStartedAt ?? undefined) e :538-541. src/pages/RaceArenaView.tsx:344-345 monta <Arena cars={leaderboard} ...> sem seasonStartedAt nem seasonId, e :128-131 e :263 já calculam e exibem o selo com season?.start_date. src/pages/RaceArenaTV.tsx:95 monta <Arena cars={leaderboard} />. src/hooks/race/useTrackConditions.ts:74-76 faz startMs = now - 2h quando falta seasonStart.
  - Fonte: delta-14-12:#1380 (bd61168) · Verificação: sem verificação cética
- **D014** [baixa] (Edge function) As mensagens de erro em PT do ditado por voz (STT não configurado, áudio grande demais, assinatura inválida, sessão expirada) nunca aparecem. Para resposta não-2xx, o supabase.functions.invoke devolve FunctionsHttpError com a mensagem fixa 'Edge Function returned a non-2xx status code', e é ela que vai ao toast, em inglês. O teste passa porque o mock injeta error.message = 'audio_too_large', o que não acontece com o cliente real.
  - Evidência: src/hooks/voice/transcricaoNoServidor.ts:20-33 (mapeia por error.message) e :49 (throw error); elevenlabs-stt/index.ts:50-56 (400), :66-76 (503), :31-34 (401) devolvem não-2xx; @supabase/functions-js 2.120.0 (versão do lockfile, package-lock.json:6000) dist/main/types.js:75 com a mensagem fixa; transcricaoNoServidor.test.ts:69.
  - Fonte: delta-14-12:f72c2c5 · Verificação: sem verificação cética
- **D018** [baixa] (Tela/front) Quando a leitura de sla_policies falha (rede ou erro do PostgREST), o painel de SLA do pipeline volta em silêncio aos prazos padrão do código e não mostra erro: o gestor vê o semáforo calculado com prazos diferentes dos que configurou. O mesmo ocorre por um instante enquanto as políticas carregam (cálculo com o padrão e depois troca). useDealSLAs não expõe isError, e SLADashboard.tsx:21 só lê slaStatuses e summary.
  - Evidência: src/hooks/useDealSLAs.ts:140-151 (query de policies sem tratamento de erro no consumidor) e :186 configsDeSla(policies ?? []), que vai para DEFAULT_SLA_CONFIGS quando a lista vem vazia ou indefinida.
  - Fonte: delta-14-12:a5e62e0 (#1046) · Verificação: sem verificação cética
- **D020** [baixa] (Tela/front) O ramo de erro usa isError puro, sem olhar se há data em cache. No React Query, quando um refetch em segundo plano falha (por exemplo depois de uma invalidação ao criar um evento ou uma atividade), status vira 'error' mas o dado anterior continua guardado. Com isso a tela troca a lista já carregada pelo bloco de erro em vez de mantê-la com um aviso. A janela é pequena porque refetchOnWindowFocus está desligado (src/App.tsx:61).
  - Evidência: src/pages/Agenda.tsx:385 ') : isError ? (' esconde events; src/pages/Produtos.tsx:211 'isError ?' esconde o grid; src/components/activities/ActivityList.tsx:474/489; ActivityStats.tsx:93, ActivityEffectiveness.tsx:67 e ActivityChannelEffectiveness.tsx:14 retornam cedo com isError mesmo havendo stats
  - Fonte: delta-14-12:f95ff42 (#1050), 884bf5c (#1051), 7980c09 (#1053), 90ffbb6 (#1054) · Verificação: sem verificação cética
- **D030** [baixa] (Processo/docs) .impeccable/hook.cache.json foi commitado no repo público e expõe caminhos locais do WSL com o nome de usuário da máquina
  - Evidência: git ls-files ainda lista .impeccable/hook.cache.json em e0555f4 (introduzido por a98317b)
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D057** [baixa] (Banco) Reintroduziu quatro migrations que já estavam na main, byte a byte iguais, com números novos. A árvore ficou com versões em colisão e o gate de migrations reprovou a main (793 arquivos em 791 versões). O premios_da_roleta foi aplicado duas vezes (20261214130000 e 20261215000100). A #1164 corrigiu, fora do lote.
  - Evidência: A mensagem de f28693a86 (#1164) traz os sha256 idênticos: 20261215000000 = 20261214120000 (ligas), 20261215000100 = 20261214130000 (premios), 20261215000200 = 20261214090000 e 20261215000300 = 20261214100000. No snapshot, migrations.md:793 e :796 registram premios em duas versões.
  - Fonte: delta-14-12:e57c3a2 · Verificação: sem verificação cética
- **D074** [baixa] (Tela/front) Depois da regeneração do types.ts, comentários e casts 'as never' ficaram falsos: dizem que a coluna e a RPC 'ainda não constam em types.ts'. O resultado é tipagem desligada sem motivo.
  - Evidência: src/hooks/crm/useRecalculateLeadScore.ts:11-12 diz que lead_score 'ainda não consta em types.ts' e usa cast na :21, mas types.ts já tem lead_score. src/hooks/cadences/abVariante.ts:34 diz que assign_cadence_variant 'ainda não consta', mas types.ts a tipa (assign_cadence_variant: { Args: { _ab_test_id: string } }).
  - Fonte: delta-14-12:f329ae6 · Verificação: sem verificação cética
- **D092** [baixa] (Banco) Os runbooks novos trazem SQL que falha: um filtra cron.job_run_details por jobname, coluna que não existe ali (só jobid, runid etc.); o outro seleciona a coluna level, mas em error_logs ela se chama severity.
  - Evidência: docs/runbooks/cron-parado.md:43 'SELECT * FROM cron.job_run_details WHERE jobname = ...'; docs/runbooks/erro-no-front.md:12 'SELECT created_at, level, message, url, user_id FROM public.error_logs'. O snapshot tables/public/error_logs.md:22-33 lista as colunas id, message, stack_trace, severity, category, component, metadata, url, user_agent, user_id, created_at, sem level.
  - Fonte: delta-14-12:1dcc22b · Verificação: sem verificação cética

## IA e coaching (20)

- **D006** [media] (CI/deploy) Gate de policies (policies-snapshot.json) exige regenerar o snapshot após toda migration de policy, deixando sql-tests vermelho na main; por isso o job foi tirado do gate obrigatório e a proteção não bloqueia nada.
  - Evidência: .github/workflows/pr-checks.yml:792-794; commit c312091 precisou atualizar docs/estado/policies-snapshot.json (+2) à mão.
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D013** [media] (Edge function) A aba Domínios Liberados fica na página /webhooks e afirma 'Só os domínios desta lista recebem webhook de saída' e 'Com a lista vazia, nenhum webhook de saída é entregue'. Mas os webhooks cadastrados nessa mesma página saem pela dispatch-webhook, que não consulta a allowlist: usa só isSafeWebhookUrl, um bloqueio de rede privada. Só o winloss-webhook-dispatcher usa is_webhook_host_allowed. O admin ganha uma falsa sensação de controle.
  - Evidência: src/components/webhooks/DominiosLiberadosPanel.tsx:64 e :102; supabase/functions/dispatch-webhook/index.ts:25-41,198 (isSafeWebhookUrl, sem allowlist); o grep de is_webhook_host_allowed em supabase/functions só acha winloss-webhook-dispatcher/index.ts:333.
  - Fonte: delta-14-12:50b6aae · Verificação: sem verificação cética
- **D026** [media] (Banco) A mudança de etapa em massa deixa mover negócios para Perdido sem motivo de perda, furando a obrigatoriedade criada em 6a9b714 (#1081). O movimento de um card só abre o MotivoDePerdaDialog; o lote não. O RPC transition_sale_status, chamado em loop pelo bulk_transition_sale_status, só valida a transição e não exige motivo
  - Evidência: BulkStageBar.tsx:72-76 lista todas as etapas (inclusive lost, vindas de usePipeline.ts:58 via PipelineBoard.tsx:351); BulkSelectionControls.tsx:44-49 e useBulkTransitionSales.ts:80-85 enviam qualquer stageId para moverEmMassaComContingencia; o card único intercepta perda em PipelineBoard.tsx:137-142 (abrirMotivo → MotivoDePerdaDialog :403); snapshot transition_sale_status__1dd8748ee402139c.sql:44-52 só chama is_valid_status_transition e não checa motivo
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D028** [media] (Banco) Os crons 275 e 276 foram agendados para edges que só aceitam JWT de usuário. Todo disparo recebe 401, mas cron-runs mostra 'succeeded' porque só registra que a chamada saiu. Dá falsa impressão de que a análise roda todo dia
  - Evidência: cron.md:73-74 (analyze-win-loss-daily, mine-win-loss-patterns-daily); analyze-win-loss/index.ts:137 e mine-win-loss-patterns/index.ts:283 usam getUserClient, que rejeita o bearer anon do cron (auth-client.ts:53-59); win_loss_insights=0 no snapshot
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D029** [media] (Banco) O apply-migration grava app.project_ref com current_database(), que no Supabase é 'postgres'. A migration 20261211130000 monta functions_base_url a partir desse valor (https://postgres.supabase.co/...) e semeia um anon_key falso 'anon-<uuid>' se a chave faltar. Em produção ficou latente porque o ON CONFLICT DO NOTHING preservou as 3 chaves existentes
  - Evidência: .github/workflows/apply-migration.yml:98 e :175 set_config('app.project_ref', current_database(), false); README do snapshot: database = postgres; supabase/migrations/20261211130000_*.sql monta 'https://'||app.project_ref||'.supabase.co/functions/v1'
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D032** [media] (Banco) A migration nasceu com a versão 20261211120000, igual à de sales_outbox_para_finance, e travou a fila de migrations até d78877e (#1145) renomear o arquivo para 20261211160000. Já corrigido na main; o objeto está aplicado no snapshot
  - Evidência: git show 3b75ac2 --stat (supabase/migrations/20261211120000_soft_delete_usa_audit_canonico.sql) x 20261211120000_sales_outbox_para_finance.sql; d78877e 'desbloqueia fila de migrations' renomeia para 20261211160000, que está no ledger
  - Fonte: delta-14-12:3b75ac2 (#1076) · Verificação: sem verificação cética
- **D036** [media] (CI/deploy) O teste de 'guarda' contra a volta do grant anônimo (etapa 029) nunca roda. scripts/run-sql-tests.sh chama os arquivos SQL um a um e não inclui grant_anon_nucleo_de_negocio_assertions.sql, e nenhum workflow o referencia. A proteção que o PR anuncia ('impede o grant anônimo de voltar') está inerte: se alguém reabrir as 19 tabelas, o CI não acusa.
  - Evidência: grep -rn 'grant_anon_nucleo_de_negocio' em .github, scripts e package.json → 0 (único hit: graphify-out/manifest.json). scripts/run-sql-tests.sh:108-148 lista as suítes remotas uma a uma, sem esse arquivo.
  - Fonte: delta-14-12:078407b · Verificação: sem verificação cética
- **D037** [media] (Processo/docs) Ao resgatar o tracker, o PR trouxe uma cópia antiga de docs/qa/05-PROGRESSO.md e desmarcou 4 etapas que já estavam entregues e marcadas no mesmo dia: 025 (#1138), 027, 029 (#1141) e 118 (#1136). A #1279 depois remarcou 025 e 027 como [A], mas 029 e 118 continuam como pendentes na main. O tracker que orienta os agentes manda refazer trabalho pronto.
  - Evidência: git show c5eaa0a -- docs/qa/05-PROGRESSO.md: '-[x] 029' e '-[x] 118' viram '[ ]'. Na main e0555f4, docs/qa/05-PROGRESSO.md:52 '- [ ] 029' e :150 '- [ ] 118'. O conteúdo anterior (c5eaa0a^) tinha [x] nas duas, vindo de 078407b (#1141) e e0c8ac9 (#1136).
  - Fonte: delta-14-12:#1156 (c5eaa0a) · Verificação: sem verificação cética
- **D064** [media] (Banco) A migration dá GRANT SELECT/INSERT/UPDATE/DELETE em internal_edge_job_allowlist a authenticated, e a policy existente usa is_admin_or_manager. Resultado: gerente consegue alterar via API a allowlist de edges chamadas por cron, embora a UI seja só Admin
  - Evidência: supabase/migrations/20261216093817_*.sql:59; snapshot policies.md internal_edge_job_allowlist_admin_all USING is_admin_or_manager()
  - Fonte: delta-14-12:abc98dc (#1165) · Verificação: sem verificação cética
- **D075** [media] (Banco) Risco latente: o gerador resgatado produz um schema.sql menos completo que o atual, e é ele que a mensagem de erro da guarda manda rodar ('npm run schema:regen'). Ele não emite o SET search_path de produção. O schema.sql atual, em :99-110, documenta que sem esse SET a restauração numa base vazia quebra em vector(768), uuid_generate_v4() e nas opclasses gin_trgm_ops/vector_cosine_ops. Também não emite GRANT EXECUTE em funções, REVOKE EXECUTE FROM PUBLIC, grants de schema e de sequence, COMMENT nem ALTER DEFAULT PRIVILEGES (seções em schema.sql:31946-35300). Só gera grants de tabela (generate-schema-sql.py:131-133) e policies de public/private (:122). Rodar schema:regen sobrescreve o arquivo inteiro (:135, open(OUT,'w')) e piora a rede de segurança. O cabeçalho gerado ainda aponta um caminho errado (generate-schema-sql.py:51 'scripts/check-schema-sql-fresh.mjs', o certo é scripts/db/) e afirma existir uma guarda de CI que nenhum workflow roda.
  - Evidência: scripts/db/generate-schema-sql.py:51, :59-62, :122-135 (grep 'search_path' no gerador → 0); scripts/db/check-schema-sql-fresh.mjs:87-88 manda rodar 'npm run schema:regen'; supabase/schema.sql:99-110 (search_path) e :31946-35300 (grants/revoke/comment/default privileges); docs/qa/05-PROGRESSO.md:60 já registra que aplicar a saída da #1127 direto 'seria regressão'.
  - Fonte: delta-14-12:cd40b73 · Verificação: sem verificação cética
- **D080** [media] (Edge function) As 4 funções de manutenção agora engolem a exceção: gravam 'failed' em maintenance_log e retornam sem erro. Os 3 crons (6, 15, 16) passam a constar 'succeeded' em cron.job_run_details, que é o que o cron-failure-alerter vigia, e nenhum código lê maintenance_log (só types.ts e um teste de contrato). Também o botão de reset em TopQueriesPanel.tsx:60-66 mostra 'Estatísticas reiniciadas' mesmo quando o reset falha.
  - Evidência: snapshot functions/public/fn_cleanup_webhook_dedupe (EXCEPTION WHEN OTHERS sem RAISE); admin_reset_query_stats :17-20; o trade-off está assumido em 20261219330000:26-44; grep maintenance_log em src e supabase/functions → só types.ts e _shared/canonical-hardening_contract_test.ts
  - Fonte: delta-14-12:ad16d64 (#1232, mig 20261219330000) · Verificação: sem verificação cética
- **D083** [media] (Banco) O tracker marca a etapa 037 como fechada com afirmações que o código não confirma: diz que o types-sync regenera supabase/schema.sql, que check-schema-sql-fresh.mjs reprova policy nova e que existe um baseline. Na main não há nada disso, então um item aberto (schema.sql desatualizado, F0214/F0253) aparece como resolvido.
  - Evidência: grep 'schema.sql' .github/workflows/*.yml -> só o comentário contexto.yml:187; types-sync.yml não cita schema.sql; ls scripts/db = check-schema-sql-fresh.mjs, generate-schema-sql.py, simulate-migrations-via-mcp.ts (scripts/db/schema-sql-policies-baseline.json não existe); check-schema-sql-fresh só em package.json:11, sem job no CI; git log supabase/schema.sql: última regeneração em da0c2a116 (17/11).
  - Fonte: delta-14-12:2a6277e · Verificação: sem verificação cética
- **D089** [media] (Banco) O job novo apply-pending do apply-migration.yml ignora o input dry_run e aplica em produção, em lote, toda migration fora do ledger, sem environment nem aprovação. Um dispatch com apply_pending=true e dry_run=true executa DDL de verdade.
  - Evidência: .github/workflows/apply-migration.yml:30 declara dry_run, mas só o job 'apply' o usa (:93, :104, :112). O job apply-pending (:122 em diante) não referencia dry_run e roda psql -f em cada arquivo pendente; grep 'environment' no arquivo → 0.
  - Fonte: delta-14-12:cec7616 · Verificação: sem verificação cética
- **D094** [media] (Processo/docs) check-public-surface acusa como erro ('nao-declarada') toda função publicada que não tem bloco no config.toml, mesmo publicada com verify_jwt=true. Isso contradiz a própria regra do script ('ausente = true, o default do Supabase'). Com 182 functions no repo e 32 declaradas, um deploy 100% coerente já gera cerca de 150 '::error::'. O gate nunca fica limpo, não dá para promovê-lo a --strict como o PR planeja, e os casos reais (função fora do toml publicada com verify_jwt=false) ficam escondidos no meio do ruído.
  - Evidência: scripts/check-public-surface.mjs:103 'if (!declared.has(slug)) naoDeclaradas.push(slug)', sem olhar o valor publicado, e :150 emite ::error::. O teste scripts/check-public-surface.test.mjs:59-67 fixa esse comportamento ('fantasma' com verify_jwt:true é acusada). Simulação com compareSurface sobre as 182 funções do repo publicadas conforme o default deu naoDeclaradas=150, divergentes=0.
  - Fonte: delta-14-12:1ac0a65 · Verificação: sem verificação cética
- **D007** [baixa] (Edge function) Helper getServiceRoleKey extrai a service_role de dentro do client para escapar da contagem textual do gate SEC-08 (comentário admite), abrindo caminho para uso da chave crua sem aparecer na baseline.
  - Evidência: supabase/functions/_shared/auth-client.ts (getServiceRoleKey); uso em supabase/functions/webhook-outbox-drain/index.ts:133; scripts/check-service-role-usage.mjs:40 conta só o literal SUPABASE_SERVICE_ROLE_KEY.
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D019** [baixa] (Tela/front) Sync automático de types.ts recolocou actor_autenticado nos types cerca de 15 min depois do merge do PR que a remove (5e849cd). O types-sync rodou antes de a migration 20261210090000 ser aplicada. É o mesmo tipo de corrida que o PR #1000 queria eliminar. Hoje não está ativo: b0cc84e (#1064), 40 min depois, tirou a entrada de novo.
  - Evidência: git show d60a854: +actor_autenticado em src/integrations/supabase/types.ts:24488; git show b0cc84e remove a mesma linha; grep -c actor_autenticado em types.ts na main = 0
  - Fonte: delta-14-12:d60a854 (#1055) · Verificação: sem verificação cética
- **D031** [baixa] (Edge function) O doc SEC-08 diz que generate-loss-coaching e analyze-call 'já não usam getServiceClient — refatoração concluída'. É falso: as duas leem SUPABASE_SERVICE_ROLE_KEY direto e continuam no baseline de service_role
  - Evidência: supabase/functions/generate-loss-coaching/index.ts:55-58 lê SUPABASE_SERVICE_ROLE_KEY; as duas funções constam em scripts/service-role-baseline.json
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D040** [baixa] (Processo/docs) O doc de linha de base de acessibilidade diz '0 violações após correções' e lista correções no PipelineBoard (button-name e slider). Esse arquivo saiu do squash final, e o rótulo do slider só chegou depois, na #1169. A medição documentada não corresponde ao código mergeado nesta PR.
  - Evidência: docs/qa/08-LINHA-DE-BASE-A11Y.md:129 cita PipelineBoard.tsx, mas o git show --stat c5eaa0a não lista PipelineBoard.tsx. O aria-label do slider (PipelineBoard.tsx:228) veio de 7879c85 (#1169).
  - Fonte: delta-14-12:#1156 (c5eaa0a) · Verificação: sem verificação cética
- **D049** [baixa] (Banco) docs/SCHEMA_CONVENTIONS.md tem três problemas. A seção 'fila de migrations parada' foi commitada com acentuação corrompida (? no lugar de á/ã/ç). Ela também já está desatualizada: hoje não há versão duplicada na main e o ledger de produção vai até 20261219360000, mas o doc afirma que 'nenhuma PR pode ser mergeada'. Por fim, o PR marca a etapa 010 como concluída em 05-PROGRESSO.md enquanto as versões continuam no futuro.
  - Evidência: docs/SCHEMA_CONVENTIONS.md:106-119 ('chegue ? produ??o', 'Vers?o duplicada'); ls supabase/migrations | uniq -d por versão = vazio; snapshot migrations.md:837 = 20261219360000; docs/qa/05-PROGRESSO.md:33 '[x] 010'
  - Fonte: delta-14-12:eaa7a70 · Verificação: sem verificação cética
- **D091** [baixa] (Processo/docs) O registro da verificação da Onda 1 tem data impossível: diz que as sondas foram executadas em 24/12/2026, mas o commit é de 13/12/2026. Isso põe em dúvida a evidência registrada.
  - Evidência: docs/qa/05-PROGRESSO.md:284 e :331 'Verificação executada em 24/12/2026'; git log -1 --format=%cd d9b3dda → 'Sun Dec 13 03:05:27 2026'.
  - Fonte: delta-14-12:d9b3dda · Verificação: sem verificação cética

## Infra, CI, testes e deploy (2)

- **D005** [media] (Banco) Descoberta do run disparado é instável: após gh workflow run espera 5s e pega 'gh run list --workflow apply-migration.yml --branch main --limit 1' sem filtrar por horário/evento, podendo acompanhar o run anterior; com concurrency apply-migration-prod um run pendente ainda pode ser cancelado e a migration ficar sem aplicar.
  - Evidência: .github/workflows/auto-apply-migrations.yml:86-104 (sleep 5 + gh run list --limit 1 em :92-98); apply-migration.yml concurrency group apply-migration-prod cancel-in-progress false.
  - Fonte: delta-14-12:709267b · Verificação: sem verificação cética
- **D047** [media] (CI/deploy) O smoke k6 passou a exigir K6_ANON_KEY (throw no init), mas o job k6 do CI não fornece essa variável. Quando K6_TARGET_BASE_URL for definida, o job quebra em vez de rodar.
  - Evidência: scripts/load/k6-smoke.js:26-28; .github/workflows/pr-checks.yml:463-465 (env só K6_VERSION e K6_BASE_URL) e :499 'k6 run scripts/load/k6-smoke.js'
  - Fonte: delta-14-12:72c88b9 · Verificação: sem verificação cética

## Integrações e webhooks (3)

- **D068** [media] (CI/deploy) O alerta de falha de CI na main deixou de cobrir os guard rails de edge function. O ci-failure-alert ainda escuta os nomes dos 3 workflows apagados e não conhece o novo 'Edge Functions Guards', então falha de bundle, input-validation ou request-id em push:main não dispara o alerta N8N.
  - Evidência: .github/workflows/ci-failure-alert.yml:19-21 lista 'Edge Functions Bundle Check', 'Edge Functions Input Validation Lint' e 'Edge Functions X-Request-Id Lint'. Esses arquivos foram removidos pelo 1be4492, e o novo workflow se chama 'Edge Functions Guards' (edge-functions-guards.yml:1).
  - Fonte: delta-14-12:1be4492 · Verificação: sem verificação cética
- **D086** [media] (Tela/front) O PR duplicou as colunas needs_review/review_reason no bloco commissions (Row, Insert e Update) do types.ts. Foram 12 erros TS2300, e o typecheck da main e de todas as PRs abertas ficou vermelho de 12/12 17:09 a 12/12 23:35. O ee9cf92 (#1308), do mesmo lote, já corrigiu.
  - Evidência: git show <c>:src/integrations/supabase/types.ts | grep -c needs_review dá 3 em 7f11570^, 6 em 7f11570, 7fc8013 e 96bf1eb, e volta a 3 em ee9cf92 e HEAD. A mensagem do ee9cf92 descreve os 12 TS2300.
  - Fonte: delta-14-12:7f11570 · Verificação: sem verificação cética
- **D039** [baixa] (Processo/docs) Uma aba Bitrix24 foi montada no Admin > Conexões, com link para /bitrix24. Isso contraria a decisão de tirar o Bitrix24 do ecossistema, registrada no próprio repo (06-ROTAS-FORA-DO-MENU.md:88 diz que /bitrix24 'não deve ganhar entrada') e na memória do dono de 28/11. Como os secrets BITRIX24_* estão ausentes, a aba vai mostrar 'Não conectado' sem o erro real.
  - Evidência: AdminConexoesPage.tsx:12, 108 e 122-123; Bitrix24Tab.tsx:96 <Link to="/bitrix24">; useBitrix24.ts:48-52 engole o erro e devolve connected:false; docs/qa/06-ROTAS-FORA-DO-MENU.md:88.
  - Fonte: delta-14-12:#1148 (fe5a551) · Verificação: sem verificação cética

## Outros (2)

- **D069** [media] (CI/deploy) O job novo e2e-weekly nunca termina: estoura o timeout de 45 min no passo Playwright. A etapa 040 foi marcada [x] como 'E2E alcançável', mas nenhuma execução produz resultado. Além disso, o notify-failure do qa-exhaustive não depende dele.
  - Evidência: qa-exhaustive.yml:201 tem timeout-minutes: 45. Run 48572388022 (10/12): e2e-weekly de 14:56:36 a 15:43:08, cancelado. Run 49057228173 (13/12): de 03:34:54 a 04:21:38, cancelado no passo 'Playwright - chromium-desktop, page-smoke e mobile'. qa-exhaustive.yml:171 tem notify-failure com needs: [qa-exhaustive] apenas.
  - Fonte: delta-14-12:1be4492 · Verificação: sem verificação cética
- **D088** [baixa] (Processo/docs) O assunto do squash-merge ficou como 'System.Collections.Hashtable[NNNN]', um objeto do PowerShell serializado no lugar do título da PR. O commit fica sem tipo convencional (fix/feat), some do changelog do release-please e foge do padrão de commitlint da main.
  - Evidência: git log -1 --format=%s dá 6b2063e 'System.Collections.Hashtable[1303]', 9f925a0 'System.Collections.Hashtable[1292]' e 8528d88 'System.Collections.Hashtable[1284]'.
  - Fonte: delta-14-12:6b2063e, 9f925a0, 8528d88 · Verificação: sem verificação cética

## Pipeline e leads (1)

- **D038** [baixa] (Tela/front) O texto de confirmação de exclusão de regra em /lead-routing aparece com caracteres corrompidos ('?' no lugar dos acentos) para o usuário.
  - Evidência: src/pages/LeadRoutingPage.tsx:303 contém literalmente 'O hist?rico de atribui??es j? feitas ? mantido.' (cat -A mostra bytes '?', não UTF-8). A mesma frase em RoutingRulesPanel.tsx:111 está correta.
  - Fonte: delta-14-12:#1149 (5d378d7) · Verificação: sem verificação cética

## SDR, cadências e e-mail (4)

- **D059** [alta] (Edge function) Tarefa de cadência barrada por janela de silêncio ou limite de frequência fica 'skipped' com nota 'Não enviado.' O commit diz que 'o próximo ciclo tenta de novo', mas claim_pending_cadence_tasks só pega status='pending'. Na prática, a mensagem se perde para sempre
  - Evidência: supabase/functions/process-cadence-tasks/index.ts:~317 (status 'skipped'); snapshot functions/ claim_pending_cadence_tasks: WHERE ct.status='pending'
  - Fonte: delta-14-12:ac54226 (#1159) · Verificação: sem verificação cética
- **D027** [media] (Processo/docs) O menu 'Deals Esquecidos' aparece para SDR e closer e a rota não tem guarda de gestor, mas a edge recusa quem não é admin/manager. Para esses perfis a tela sempre dá erro
  - Evidência: sidebarMenuData.ts:142 (grupo CRM do SDR) e :239 (grupo do closer); AppRoutes.tsx:300 sem <Manager>; create-stagnant-tasks/index.ts:34-44 responde 403
  - Fonte: delta-14-12:a98317b (#1020) · Verificação: sem verificação cética
- **D061** [media] (Tela/front) A importação de clientes deixou de gravar em public.clients e agora só publica no Singu. Não existe no repo sincronização de volta Singu→clients, então o cliente importado não aparece no CRM
  - Evidência: src/services/clientService.ts importClients agora chama functions.invoke('publish-client-to-singu') no lugar do insert; grep 'singu' no repo só acha variáveis de template de cadência
  - Fonte: delta-14-12:8265494 (#1161) · Verificação: sem verificação cética
- **D085** [baixa] (Edge function) recordResendUnavailable dispara escalateCriticalAlert a cada execução de cada uma das 11 functions quando RESEND_API_KEY falta, sem dedupe nem cooldown. Com o secret ausente, os crons (check-lead-sla, activity-goal-alerts, access-denied-alerts etc.) geram um alerta crítico no Slack por execução.
  - Evidência: supabase/functions/_shared/resend-unavailable-alert.ts:59-78 chama escalateCriticalAlert sempre; grep dedup|cooldown|throttle em supabase/functions/_shared/alert-escalation.ts -> 0. Latente: edge_call_failures ~0 linhas em 12/12 (stats.md:179), ou seja, o secret está presente ou as functions novas não estão deployadas (NÃO VERIFICADO).
  - Fonte: delta-14-12:47fd568 · Verificação: sem verificação cética

## Segurança, LGPD e acesso (4)

- **D044** [media] (Banco) A suíte de RLS das tabelas de desempenho não serve como gate de regressão. O marcador pre-migration devolve 0 sempre que existe alguma policy `true` nas tabelas alvo, e o runner trata 0 como 'migration ainda não aplicada' e pula. Resultado: o FAIL(235.2) nunca dispara no CI. Hoje a suíte é pulada porque ainda há tabelas abertas, e se alguém reabrir uma tabela depois de fechada, ela volta a ser pulada com aviso em vez de falhar.
  - Evidência: supabase/tests/rls_desempenho_por_papel_assertions.sql:22 (SELECT (count(*) = 0)::int ... de tabelas com policy `true`); scripts/run-sql-tests.sh:62-68 (pula quando a query != 1); :196 chama a suíte; snapshot policies.md:307,315,409,411,417 ainda `true`, então hoje ela é pulada
  - Fonte: delta-14-12:efe8814 · Verificação: sem verificação cética
- **D024** [baixa] (Tela/front) O painel 'Entregas para fora travadas' conta como 'precisa(m) de ação' as 50 últimas linhas de edge_call_failures, sem janela de tempo e sem forma de dar baixa. Uma falha antiga deixa o selo vermelho para sempre. Além disso, toda linha em status 'processing' entra como travada, mesmo recém-pega (o comentário fala em 'processing velho', mas o código não olha a idade).
  - Evidência: src/hooks/admin/useFilasTravadas.ts:50-53 (edge_call_failures order desc limit 50, sem filtro de data); src/components/admin/AdminFilasTravadas.tsx:183-188 (totalParado soma data.edgeFalhas.length); src/components/admin/filasTravadas.ts:42 (status==='processing' vira 'processando' sem checar a idade). Hoje edge_call_failures tem 0 linhas (stats.md:179), então o efeito ainda não aparece.
  - Fonte: delta-14-12:8c6ef7f · Verificação: sem verificação cética
- **D066** [baixa] (CI/deploy) Policies novas entraram sem snapshot, e o SQL Suites (check-rls-policies-diff) ficou vermelho na main até 1e2b7d5 (#1172) somar as 21 policies
  - Evidência: git show 1e2b7d5 --stat (policies-snapshot +21); comentário do ci-gate em .github/workflows/pr-checks.yml
  - Fonte: delta-14-12:abc98dc (#1165) · Verificação: sem verificação cética
- **D093** [baixa] (Edge function) O bump levou package.json e deno.lock para @simplewebauthn/server 14.1.0, mas webauthn/index.ts continuou importando a 14.0.3. O deno check da edge falhava e deixou o Edge Functions Lint vermelho na main. Já foi corrigido depois pela #1398 (39b1ea741).
  - Evidência: git show 44c2243^:supabase/functions/webauthn/index.ts:22,26 'npm:@simplewebauthn/server@14.0.3', enquanto o diff do PR troca só package.json e deno.lock. O corpo do commit 39b1ea741 descreve o 'Could not find a matching package'. Na main atual, index.ts:22,26 já está em 14.1.0.
  - Fonte: delta-14-12:44c2243 · Verificação: sem verificação cética

## Vendas, cotações, pedidos e comissão (19)

- **D003** [alta] (Banco) Novo sync_client_total_value conta em dobro e não estorna: v_fechada_antes só é verdadeiro em DELETE ou troca de client_id, então qualquer UPDATE de status/amount em venda fechada soma NEW.amount de novo e cancelar venda ganha não subtrai. clients.total_value volta a divergir logo após o recálculo.
  - Evidência: supabase/migrations/20261209011000_profiling_sales_triggers_redundantes.sql ~76-79 e ~119-129; snapshot functions/private/sync_client_total_value:11-13; triggers.md:232 (tr_sync_client_total_value ativo).
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D004** [alta] (Banco) manage_stock_on_sale baixa estoque retroativamente: em qualquer UPDATE de venda won/closed com stock_reduced=false debita o produto, sem olhar OLD.status e sem backfill de stock_reduced nas vendas históricas; editar uma venda antiga reduz estoque de novo. Contradiz o comentário 'NAO HA BACKFILL' da própria migration.
  - Evidência: supabase/migrations/20261209020000_estoque_merge_e_comissao.sql ~22-25 (comentário) x ~59-75 (lógica); snapshot manage_stock_on_sale:8-17; trigger tr_manage_stock BEFORE INSERT OR UPDATE em triggers.md.
  - Fonte: delta-14-12:1f90a7a · Verificação: sem verificação cética
- **D033** [alta] (Banco) Fila sem consumidor: o PR cria sales_outbox, o gatilho e o backfill, mas não autoriza sales-dispatch em trigger_internal_edge_job nem agenda cron. As vendas ficam paradas na fila e nada chega ao Finance. A correção em main (20261214130000_cron_sales_dispatch_fila_finance.sql, #1150) usa uma versão que no ledger de produção já pertence a outra migration (premios_da_roleta_configuraveis), então tende a ser pulada pelo apply-migration.
  - Evidência: 20261211120000_sales_outbox_para_finance.sql (156 linhas, sem cron.schedule e sem allowlist). Snapshot 12/12: cron.md sem 'sales-dispatch', tables/public/internal_edge_job_allowlist.md sem 'dispatch' de vendas, stats.md:55 sales_outbox ~240 linhas. 20261214130000_cron_sales_dispatch_fila_finance.sql:12-24 mede 241 pending. Snapshot migrations.md:793 tem 20261214130000 = premios_da_roleta_configuraveis.
  - Fonte: delta-14-12:#1079 (91f45d4) · Verificação: sem verificação cética
- **D034** [alta] (Banco) O backfill enfileira todos os pedidos já confirmados do histórico (~240). Quando o dispatch rodar, o Finance abre título em contas_receber para vendas antigas que o Financeiro já tratou por fora: risco de recebível duplicado ou fantasma. A correção posterior (20261219100000) reescreve as linhas pending/dead e as devolve à fila, sem filtrar o histórico.
  - Evidência: 20261211120000_sales_outbox_para_finance.sql:131-153 INSERT ... SELECT FROM orders WHERE status IN ('confirmed','preparing','shipped','delivered'), sem corte de data. 20261219100000_sales_outbox_payload_contrato_finance.sql:110-117 reprocessa todas as pending/dead. Snapshot stats.md:39 orders ~390 e :55 sales_outbox ~240.
  - Fonte: delta-14-12:#1079 (91f45d4) · Verificação: sem verificação cética
- **D042** [alta] (Banco) Duas migrations disputaram a versão 20261214130000: a da roleta (00c7840, mergeada às 19:59 de 08/12) e a do cron sales-dispatch (#1150, bfe7f31, às 21:51). A da roleta entrou primeiro no ledger, então o apply-migration pulou a do cron por já ver a versão registrada. Depois, f28693a apagou o arquivo da roleta nessa versão e deixou nela 20261214130000_cron_sales_dispatch_fila_finance.sql, que nunca roda. Resultado: a fila de vendas para o Promo Finance segue sem quem a drene. A causa principal é #1150, que escolheu um número já ocupado, e f28693a, que manteve o arquivo errado. O lote participa da colisão.
  - Evidência: migrations.md:793 tem a versão 20261214130000 com o nome premios_da_roleta_configuraveis, e o repo tem supabase/migrations/20261214130000_cron_sales_dispatch_fila_finance.sql (:34 allowlist, :54 timeout, :72-75 cron.schedule 'sales-dispatch-1min'). No snapshot de 12/12, cron.md não tem sales-dispatch e functions/public/internal_edge_job_timeout_ms__*.sql não cita sales-dispatch. sales_outbox ~240 linhas (stats.md:55).
  - Fonte: delta-14-12:00c7840 · Verificação: sem verificação cética
- **D053** [alta] (Banco) A migration do cron da fila de vendas usou a versão 20261214130000, que a main já tinha dado a premios_da_roleta_configuraveis (#1101). O ledger registrou 20261214130000 como premios, então o auto-apply pula para sempre o cron_sales_dispatch_fila_finance. Resultado: sales-dispatch nunca foi agendado, não entrou no timeout de 60 s e as vendas aprovadas continuam sem chegar ao Promo Finance. A #1164 apagou só a cópia do premios e manteve o arquivo do cron na versão já registrada.
  - Evidência: git ls-tree bfe7f31^ já contém supabase/migrations/20261214130000_premios_da_roleta_configuraveis.sql. No snapshot, migrations.md:793 registra 20261214130000 = premios_da_roleta_configuraveis. cron.md não tem sales-dispatch-1min. functions/public/internal_edge_job_timeout_ms__f02f045c8b4350ab.sql não tem 'sales-dispatch' (cai no ELSE 5000). sales_outbox tem ~240 linhas (stats.md:55). Na main o arquivo continua em supabase/migrations/20261214130000_cron_sales_dispatch_fila_finance.sql:32-78.
  - Fonte: delta-14-12:bfe7f31 · Verificação: sem verificação cética
- **D078** [alta] (Banco) O CHECK em quotes.status entrou sem 'converted', valor que o trigger de conversão grava. Com isso, converter orçamento em pedido falha em produção (23514), e as 128 cotações 'converted' não podem mais ser editadas. Já foi corrigido na main por 56bb01a8a (#1312, mig 20261219365000), mas o snapshot de 12/12 ainda mostra o CHECK antigo, então a aplicação da correção está NÃO VERIFICADA.
  - Evidência: supabase/migrations/20261219250000_check_status_quotes.sql:52-59 (lista sem 'converted'); snapshot tables/public/quotes.md:77; diagnóstico em supabase/migrations/20261219365000_quotes_status_aceita_converted.sql:12-19
  - Fonte: delta-14-12:ad16d64 (#1232, mig 20261219250000) · Verificação: sem verificação cética
- **D035** [media] (Banco) O payload do gatilho não segue o contrato do receber-venda do Finance: falta pedido_id/os_id e o valor vai em 'total', não em valor_total. Toda entrega daria 422 e as linhas iriam para dead após 5 tentativas; mesmo se passasse, o título nasceria com valor 0. Já corrigido na main e em produção por 20261219100000 (#1232).
  - Evidência: 20261211120000_sales_outbox_para_finance.sql:97-110 jsonb_build_object sem pedido_id. Causa descrita em 20261219100000_sales_outbox_payload_contrato_finance.sql:6-17. Correção aplicada: snapshot functions.md:217 public.fn_sales_outbox_payload e migrations.md:811.
  - Fonte: delta-14-12:#1079 (91f45d4) · Verificação: sem verificação cética
- **D050** [media] (Tela/front) O Permissions-Policy 'microphone=()' desliga o microfone no próprio site (lista vazia exclui também 'self'). Isso quebra em produção a navegação por voz (Ctrl+Shift+V), ligada em todas as telas pelo MainLayout, e a entrada de voz do assistente de vendas: getUserMedia e SpeechRecognition passam a ser recusados (NotAllowedError ou 'not-allowed').
  - Evidência: vercel.json:39 e :72 'camera=(), microphone=(), geolocation=(), payment=()'. Quem usa o microfone: src/hooks/useElevenLabsVoice.ts:218 navigator.mediaDevices.getUserMedia({audio:true}) e :253 new SpeechRecognition(), chamado em SalesAssistantChat.tsx:86; src/hooks/useVoiceNavigation.ts:58 new SpeechRecognition(), chamado em MainLayout.tsx:76. O header enviado pelo site no ar não foi conferido (host bloqueado pelo proxy).
  - Fonte: delta-14-12:cd7fe65 (#1124) · Verificação: sem verificação cética
- **D052** [media] (Edge function) O teste chamado 'expirada nao vira ganho' afirma que cotação expirada vira venda 'closed', e 'closed' é status de ganho. Com isso o bug E013 fica gravado no CI como se fosse o comportamento correto, e o comentário do teste diz o contrário do que ele verifica.
  - Evidência: supabase/functions/receive-quote-webhook/status-mapping.test.ts:31-36 assertEquals(mapToPipelineStatus('expired'), 'closed'). 'closed' está em WON_SALE_STATUSES (supabase/functions/_shared/sale-statuses.ts:15; src/constants/index.ts:73) e é mapeado para deal_status 'completed' (snapshot sales.md:70). O caminho é latente: o webhook não tem chamador (inventario/estado/edges.json sem_chamador_no_repo).
  - Fonte: delta-14-12:88c5f7d (#1088) · Verificação: sem verificação cética
- **D077** [media] (Banco) 20261219200000_consolida_rebaixamento_cotacao_expirada recriou sync_quote_to_sale_status a partir da versão anterior ao EX-07. Em produção, rejeitar uma cotação volta a cancelar a venda sem gravar sales.loss_reason. O fix da #1225 está no ledger, mas não está vivo.
  - Evidência: supabase/migrations/20261219200000_consolida_rebaixamento_cotacao_expirada.sql:50 (CREATE OR REPLACE; 0 ocorrências de loss_reason). Snapshot migrations.md:808 (150000) e :821 (200000, aplicada depois); a função no snapshot não tem loss_reason.
  - Fonte: delta-14-12:ad16d6487 (#1232, FORA do lote; anula b13b32e) · Verificação: sem verificação cética
- **D096** [media] (Banco) As duas RPCs novas são SECURITY DEFINER, com EXECUTE para authenticated, e recebem qualquer id de vendedor sem conferir quem chama. Qualquer usuário logado lê o percentual e o rule_id da regra de comissão de outro vendedor, passando por cima da RLS de commission_rules ('Salespeople view own rules', que deixa ver só a própria regra e as globais). Isso também contraria o AGENTS.md §7, que pede functions SECURITY INVOKER.
  - Evidência: supabase/migrations/20261219620000_comissao_taxa_unica_por_venda.sql:69-84 (fn_commission_rate_for: SECURITY DEFINER em :77, GRANT authenticated em :84) e :249-262 (fn_commission_rates_for_salespeople com p_ids livre: SECURITY DEFINER em :253, GRANT em :262). Policy no snapshot: tables/public/commission_rules.md, 'Salespeople view own rules', USING salesperson_id = get_current_salesperson_id() OR salesperson_id IS NULL.
  - Fonte: delta-14-12:#1311 (adad0e1) · Verificação: sem verificação cética
- **D009** [baixa] (Banco) Mensagem do commit afirma que o trigger de território passa a cobrir UPDATE, mas o arquivo renomeado mantém AFTER INSERT apenas; vendas que viram won por UPDATE não conquistam território.
  - Evidência: supabase/migrations/20261209050000_*.sql:88-91 (AFTER INSERT); snapshot triggers.md:217 tr_territory_conquest AFTER INSERT.
  - Fonte: delta-14-12:2bbbe82 · Verificação: sem verificação cética
- **D021** [baixa] (Tela/front) A nova taxa de conversão por mês divide as vendas ganhas por todas as vendas criadas no mês, incluindo as abertas, em lead e em proposta. Os meses recentes, que ainda têm muito negócio aberto, aparecem sempre com taxa baixa. A definição também não bate com a do Relatório Executivo, que usa ganhas/(ganhas+perdidas): são duas 'taxas de conversão' diferentes no produto.
  - Evidência: src/utils/bi-helpers.ts:173-178 (mes.total += 1 para qualquer status; rate = ganhas/total); src/pages/RelatoriosExecutivos.tsx:136-137 (won/(won+lost)); painel novo em src/pages/BIGestor.tsx (bloco 'Taxa de Conversão por Mês')
  - Fonte: delta-14-12:ec97b30 · Verificação: sem verificação cética
- **D041** [baixa] (Tela/front) Se a consulta de NPS falhar, a tela de detalhe do pedido não avisa: mostra pós-venda/NPS como 'Pendente', como se a pesquisa não tivesse sido enviada (o erro é engolido).
  - Evidência: src/pages/AcompanhamentoPedidoDetalhe.tsx:25 e :117 passam nps={nps.data ?? null} sem olhar nps.isError. useOrderNps.ts lança o erro, mas ninguém o trata.
  - Fonte: delta-14-12:#1154 (441d222) · Verificação: sem verificação cética
- **D043** [baixa] (Edge function) A aba Bloqueios mostra 'N bloqueios' por IP, mas o limitador grava no máximo 1 linha por janela (60 s), por IP e por isolate. O número é de janelas registradas, não de requisições bloqueadas, então subconta o volume real.
  - Evidência: supabase/functions/_shared/rate-limit.ts:166-172 deduplica com auditLoggedAt por windowSeconds antes de inserir. src/components/admin/bloqueiosWebhook.ts:18-39 conta linhas, e BloqueiosWebhookOrcamentos.tsx:74-76 mostra 'bloqueio(s)'.
  - Fonte: delta-14-12:aa3908e · Verificação: sem verificação cética
- **D063** [baixa] (Edge function) validateNumber de stock_quantity não exige mínimo. Um estoque negativo vindo do ERP passa na validação e quebra o CHECK products_stock_positive (>=0), derrubando o lote inteiro com 500
  - Evidência: supabase/functions/receive-catalog-sync/index.ts validateNumber(stock_quantity) sem min; snapshot tables/products: CHECK products_stock_positive stock_quantity >= 0
  - Fonte: delta-14-12:8265494 (#1161) · Verificação: sem verificação cética
- **D084** [baixa] (Tela/front) O ranking mensal da tela de premiação diverge do ranking que o servidor usa para conceder rank_top. A tela usa a MV (vendas ganhas, por closed_at). A RPC calcula RANK() sobre todas as vendas criadas no mês, de qualquer status e incluindo as excluídas. O comentário da PR diz 'mesma fonte', mas o servidor recalcula com outra regra. Efeito: prêmio aparece como conquistado e não é gravado, ou o contrário.
  - Evidência: src/hooks/useEligibleBonuses.ts:150-158 (competitive_ranking) vs snapshot functions/public/award_bonus_if_eligible (ramo rank_top: SELECT ... RANK() OVER (ORDER BY SUM(amount)) FROM public.sales WHERE created_at >= _period_start); views.md:398+ (MV filtra status completed/won/closed por closed_at). commission_bonuses = 0 linhas hoje (stats.md:134).
  - Fonte: delta-14-12:47fd568 · Verificação: sem verificação cética
- **D097** [baixa] (Edge function) Com o CHECK quantity > 0 e total_price >= 0, um payload de parceiro com quantidade 0 (ou menor que 0,5, que o ROUND transforma em 0) ou com subtotal negativo passa a derrubar a sincronização atômica inteira da cotação: cliente, quote, itens e venda. Antes, o item ruim entrava em silêncio. O webhook não valida os itens antes de chamar a RPC. Em 12/12 havia 0 linhas violando, então o risco é baixo, mas o comportamento mudou de 'aceita' para 'falha tudo'.
  - Evidência: Snapshot functions/public/sync_quote_from_webhook__5c0ece810b481c61.sql:111-125 insere ROUND((item->>'quantity')::numeric)::int e COALESCE(subtotal, quantity*unit_price) sem validar. supabase/functions/receive-quote-webhook/index.ts:231 repassa p_items: quote.items sem checagem; a interface em :23-24 é só tipo. Constraints criadas em supabase/migrations/20261219380000_checks_de_valor_em_comissoes_e_itens.sql:57-70.
  - Fonte: delta-14-12:#1283 (04f23bb) · Verificação: sem verificação cética

## WhatsApp, multicanal e voz (2)

- **D001** [alta] (Banco) SMS do MFA nunca é enviado: useMFA chama setup_sms_mfa (que grava um código) e logo depois mfa-sms-code; gerar_codigo_sms_mfa vê código com menos de 60s e devolve 'aguarde', então nenhum SMS sai mesmo com canal configurado.
  - Evidência: src/hooks/useMFA.ts:248 (setup_sms_mfa) e :257 (invoke mfa-sms-code); supabase/migrations/20261209010000_mfa_sms_entrega_real.sql:111-113; snapshot setup_sms_mfa ainda com stub '-- In production: send SMS via Twilio/etc'.
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética
- **D008** [baixa] (Edge function) Functions novas mfa-sms-code e secrets-health respondem erro com {ok,error} solto, fora do _shared/http-envelope.ts exigido para função nova (AGENTS.md §7).
  - Evidência: supabase/functions/mfa-sms-code/index.ts e supabase/functions/secrets-health/index.ts (sem import de _shared/http-envelope.ts).
  - Fonte: delta-14-12:b7d0d38 · Verificação: sem verificação cética

## Win-Loss e competitivo (1)

- **D054** [media] (Banco) Recolocou no crontab e na allowlist o winloss-webhook-dispatcher-5min, que a #984 (20261209030000) tinha removido de propósito por chamar uma rota de evento sem 'event'. Toda execução volta a dar 400 'event required', e o pg_cron registra succeeded.
  - Evidência: Em supabase/migrations/20261214150000_agenda_crons_automatizacoes_perdidas.sql, :32-38 insere na allowlist e :47 agenda o job. Isso desfaz 20261209030000_cron_nao_chama_rota_de_evento.sql:5-10,14-32. No snapshot, cron.md:81 mostra o job 289 a cada 5 min e cron-runs.md registra o 289 como succeeded. winloss-webhook-dispatcher/schema.ts:24-27 exige event e index.ts:181-186 responde 400.
  - Fonte: delta-14-12:1e3cee4 · Verificação: sem verificação cética
