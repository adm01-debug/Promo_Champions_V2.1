# Gamificação e Race Arena

[Voltar ao índice](README.md)

201 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (13)

### F1001 · ADR da Race Arena em docs/decisions (e ADR-010 duplicado)

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: ADR inexistente; dois ADR-010 com mesmo número.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:334`
- **O que falta:** Escrever ADR da Race Arena (ou remover ref em race-arena.md:161) e renumerar um dos ADR-010.
- **Evidência:** ls docs/decisions/ → ADR-001..ADR-010, nenhum de Race Arena; grep -rli 'race\|arena' docs/decisions → só ADR-006-request-id-strategy.md (menção incidental). Dois ADR-010: docs/decisions/ADR-010-service-layer.md:1 e docs/decisions/ADR-010-webauthn-simplewebauthn.md:1, ambos titulados '# ADR-010'. docs/runbooks/race-arena.md:161 ainda referencia 'ADR: docs/decisions/ (Race Arena gamification)'.| cético: ls docs/decisions → ADR-001..ADR-010-service-layer.md e ADR-010-webauthn-simplewebauthn.md (dois ADR-010), nenhum de Race Arena; docs/runbooks/race-arena.md:161 ainda referencia ADR em docs/decisions/.

### F1005 · Decisão manter/arquivar competitivo social (chat, ligas, torneios, apostas, kudos)

- **Tipo:** Doc/config
- **O que os docs afirmam:** PARCIAL (operacional): inalterado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:206`
- **O que falta:** Registrar decisão manter/arquivar em docs/decisions/.
- **Evidência:** ls docs/decisions/ → nenhum ADR sobre competitivo social; grep -rn -i 'arquivar.*(competitiv\|torneio\|apostas)\|(competitiv\|torneio).*arquivar' docs/ (fora da auditoria) → 0 resultados. Tabelas seguem existentes: tournaments (tables.md:365), performance_bets (:229), kudos (:191), competitive_chat_messages (:97, 0 linhas stats.md:187).| cético: ls docs/decisions → nenhum ADR sobre competitivo social (só ADR-001..010).

### F1011 · Runbook race-arena: nome correto da migration Round 3

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE: 20260419145449 não existe; trigger/índice em 20260419145440 e 20260419144054.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:333`
- **O que falta:** Corrigir race-arena.md:159 para os dois arquivos reais.
- **Evidência:** docs/runbooks/race-arena.md:159 ainda cita 'supabase/migrations/20260419145449_*.sql'; ls supabase/migrations| grep 20260419145449 → 0 resultados; arquivos reais: 20260419145440_18e5089e-...sql e 20260419144054_cf429e7d-...sql. \| cético: docs/runbooks/race-arena.md:159 ainda diz `supabase/migrations/20260419145449_*.sql`; arquivo inexistente (ls → só 20260419145440 e 20260419144054).

### F4885 · Auto-provisionamento de race_cars por vendedor ativo

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** NÃO INICIADO: só 8 de 18 vendedores com race_car; validate_race_event bloqueia.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:154`
- **O que falta:** Criar trigger/job que provisione race_cars automaticamente; hoje só existe ação manual pontual de admin.
- **Evidência:** Veredito mecânico citou validate_race_event, função não relacionada (bloqueia race_events, não cria carros). triggers.md:237-239 lista os únicos triggers de race_cars (nenhum insere linha); nenhum trigger em salespeople insere em race_cars. O único código que insere é supabase/functions/start-race-season/index.ts:143, chamado manualmente via src/hooks/race/useStartRaceSeason.ts:24 — sem cron associado. race_cars=8 linhas (stats.md:157). Não existe nenhum mecanismo automático.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3552 · Hook useRankingByRole.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useRankingByRole.ts` — ranking por papel.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:910,1134-1142`
- **O que falta:** Hook ou filtro de ranking por papel (SDR/closer) consumido por uma página, ou registro formal da remoção.
- **Evidência:** hook useRankingByRole ausente (hooks.json e arquivos src/)| cético: ausente: ls src/hooks/**/useRankingByRole.ts → 0. O arquivo src/hooks/useRankingByRole.ts foi apagado no commit c2a66d92b, de mensagem genérica 'Refactored codebase cleanup' (git log --diff-filter=D), sem registro da decisão. Nenhum substituto filtra o ranking por papel: useCompetitiveRanking.ts só expõe o campo role (:8, :58), que RankingTab.tsx:150 apenas exibe.

### F4949 · useCelebrationEffects/useLevelUpCelebration checam montagem após import()

- **Tipo:** Hook
- **O que os docs afirmam:** setState após await import() sem checar montagem.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:264-266`
- **O que falta:** Guarda de montagem (ref isMounted ou flag cancelled no cleanup) antes dos setState em useCelebrationEffects.ts:22 e :34.
- **Evidência:** src/hooks/useCelebrationEffects.ts:20-23 chama setIsConfettiReady(true) no .then do import() sem flag de montagem ou cleanup; :31-34 chama setIsLoading(false) depois de await import(). ausente: grep -n 'mounted\|cancel\|alive' src/hooks/useCelebrationEffects.ts src/hooks/gamification/useLevelUpCelebration.ts → 0. useLevelUpCelebration.ts:64 e :154 fazem await import() mas não chamam setState.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1036 · Processo que popula race_rivalries_persistent

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** NÃO INICIADO: sem produtor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:163`
- **O que falta:** Criar produtor (RPC/cron ou passo em process-race-event) que insere/atualiza rivalidades persistentes.
- **Evidência:** Tabela existe (tables.md race_rivalries_persistent, RLS sim, 0 linhas em stats.md), mas só há leitor: src/hooks/race/useMyRival.ts:38. Produtores: grep -rn race_rivalries_persistent supabase/functions → 0; grep -l nos corpos SQL do banco (contexto/supabase/functions/_/_.sql) → 0; cron.md → 0.| cético: Confirmado: grep race_rivalries_persistent nos corpos SQL do banco real (docs/contexto/supabase/functions/) → 0 resultados; tabela existe com RLS mas sem produtor identificado.

### F3563 · Conquistas por categoria (sales, activity, streak, team, revenue) e tiers

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Marcos de conquistas por categorias e tiers bronze/silver/gold/platinum.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:135-136`
- **O que falta:** Colunas category e tier (ou enum) em achievements, população delas e UI que as exiba; ou remover o tipo morto src/types/index.ts:141.
- **Evidência:** coluna category ausente em tables/public/achievements.md (tabela existe)| cético: public.achievements tem só id, salesperson_id, achievement_type, achievement_date, details e created_at (tables/public/achievements.md, seção Colunas, linhas 4-9): não há category nem tier. O único artefato é a interface órfã Achievement em src/types/index.ts:141-152 (category 'sales'\|'activity'\|'streak'\|'team'\|'revenue' e tier 'bronze'..'platinum'), que ninguém importa: grep de import de Achievement vindo de '@/types' → 0 resultados. Nenhuma UI usa 'platinum' fora desse arquivo.

### F3565 · Relação team_members chamada em ranking-api e ausente nos dois bancos

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Relação literal team_members chamada em ranking-api, mas ausente nos bancos origem e destino.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:212-219`
- **O que falta:** Criar team_members com RLS ou adaptar ranking-api a teams, race_team_members ou team_closers. Se for usada, incluí-la na allowlist; se não, removê-la.
- **Evidência:** tabela/view "team_members" ausente do banco real (tables.md, views.md)| cético: ranking-api ainda consulta team_members (supabase/functions/ranking-api/index.ts:89, 167, 186, 262, 317, 382). A relação não existe no banco: `grep -n "team_members" tables.md views.md` → só public.race_team_members (tables.md:282), que é outra tabela. ranking-api não está na allowlist de deploy.yml:144 (grep 'rank' na allowlist → só notify-ranking-position) e não tem chamador em src (grep 'ranking-api' src → 0 resultados).

### F1060 · Roleta validada em staging com concorrência

- **Tipo:** Teste
- **O que os docs afirmam:** SIMUL. 3 P: PG17 efêmero local.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:404`
- **O que falta:** Ambiente ou branch Supabase de staging e script versionado de concorrência da roleta (duas sessões, mesmo request_id) executado no CI ou em branch, com asserção de saldo e de uma única linha de histórico.
- **Evidência:** Não existe ambiente/pipeline de staging nem artefato de validação concorrente: `grep -rli staging .github/workflows/ supabase/config.toml` → 0; `ls scripts| grep -i 'sim\|roleta\|wheel\|spin'` → 0; `grep -rln spin_prize_wheel scripts/ tests/ e2e/` → 0. Único teste SQL toca a roleta apenas por existência (supabase/tests/canonical_post_migration_assertions.sql:88-111). docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:404 já marcava 'P — PG17 efêmero local; falta Staging'. \| cético: ausente: grep -rln -i 'prize_wheel\|spin_prize\|roleta' scripts tests e2e supabase/tests .github retorna só tests/migrations/canonical_hardening_contract_test.ts e supabase/tests/canonical_post_migration_assertions.sql (checagens de existência, sem concorrência). grep -rln -i staging .github/workflows retorna 0.

### F1061 · Suíte Vitest Race Arena: 131 testes (presets, formatters, hook, componentes, fuzz)

- **Tipo:** Teste
- **O que os docs afirmam:** 131 testes / ~3.500 asserções com fuzz (1.000 iter inferPresetFromColors, 200 iter formatters/sort).
- **Fontes:** `docs/reports/race-arena-test-report.md:13-18`
- **O que falta:** Criar os testes Vitest descritos (raceColors, raceFormatters, useSessionDuration, CheckeredFlag, CarPresetCard e fuzz) ou corrigir o relatório.
- **Evidência:** No HEAD não há a suíte descrita: `find src/components/race -name '*.test.*'` → 0 (102 arquivos); `find src/hooks/race -name '*.test.*'` → apenas src/hooks/race/useGhostCar.test.tsx; `grep -rln 'inferPresetFromColors\|raceFormatters\|RaceArena' src tests e2e --include=*.test.*` → 0 (só supabase/functions/process-race-event/index_test.ts casa com 'process-race-event'). Histórico git disponível (50 commits, shallow) não mostra deleção desses testes (`git log --diff-filter=D -- 'src/components/race/*.test.*'` → vazio), então não dá para classificar como remoção intencional. O relatório docs/reports/race-arena-test-report.md:13-33 descreve testes de raceColors/raceFormatters/useSessionDuration/CheckeredFlag/CarPresetCard que não existem no repo.| cético: ausente: find src/components/race src/components/gamification src/hooks/race -name '_.test._' retorna só src/hooks/race/useGhostCar.test.ts…

### F1067 · Testes determinísticos de concorrência/RLS para roleta (request_id repetido, saldo zero, sem vendedor, rollback)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: faltam testes determinísticos para concorrência, repetição de request_id, saldo zero, ausência de vendedor, bloqueio RLS e rollback da roleta.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_0_2026-08-26.md:57-59,92`
- **O que falta:** supabase/tests/prize_wheel_rls_concurrency.sql (ou spec e2e) cobrindo os 5 cenários, com o INSERT/UPDATE direto negado, o que depende de dropar as policies de F1050.
- **Evidência:** Nenhum teste determinístico de concorrência/RLS da roleta: `grep -rli 'roleta\|prize_wheel\|spin_prize' supabase/tests tests e2e scripts` → só supabase/tests/canonical_post_migration_assertions.sql:88-111 (checa apenas existência da função e da coluna request_id) e tests/migrations/canonical_hardening_contract_test.ts:10-20 (regex sobre o texto da migration). Não há caso de request_id repetido, saldo zero, vendedor ausente, bloqueio RLS ou rollback. Status 'planejado' do doc permanece.| cético: ausente: grep -rln -i 'prize_wheel\|spin_prize\|roleta' em supabase/tests, tests, e2e e scripts retorna só supabase/tests/canonical_post_migration_assertions.sql (existência da função e da coluna) e tests/migrations/canonical_hardening_contract_test.ts (regex sobre texto). Não há casos de request_id repetido, saldo zero, vendedor ausente, bloqueio RLS ou rollback. O bloqueio RLS, aliás, falharia …

### F1068 · Validação da migration da roleta em PostgreSQL 17 efêmero (lock ~1,9s, mesmo prêmio, saldo zero, 1 linha de histórico)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc: cenário de duas transações com a mesma chave idempotente validado localmente.
- **Fontes:** `docs/auditoria/SIMULACAO_CENARIOS_ONDA_0_2026-08-26.md:73-81`
- **O que falta:** Versionar em supabase/tests/ o cenário com duas transações e mesmo p_request_id (lock, mesmo prêmio, saldo zero, uma linha de histórico) e referenciá-lo no CI.
- **Evidência:** A validação em PostgreSQL 17 efêmero descrita em docs/auditoria/SIMULACAO_CENARIOS_ONDA_0_2026-08-26.md:73-81 não deixou artefato reproduzível no repo: `ls scripts| grep -i 'sim\|roleta\|wheel\|spin'` → 0; `grep -rln spin_prize_wheel scripts/ tests/ e2e/` → 0; `ls supabase/tests` → canonical_post_migration_assertions.sql, canonical_role_simulation.sql, db01_default_acl_assertions.sql, quote-to-sale-stress.sql, rls_test_suite.sql, role_helpers_matrix_assertions.sql (nenhum cenário de roleta com lock/mesma chave). A lógica validada existe no banco (spin_prize_wheel com FOR UPDATE, functions/public/spin_prize_wheel__4e5baeb66e28f689.sql:67-69), mas o critério pede script versionado. \| cético: ausente: nenhum script de simulação de roleta versionado. O grep 'prize_wheel\|spin_prize\|roleta' em scripts, tests, e2e e supabase/tests retorna só arquivos de existência ou regex. A lógica validad…

## Parcial (188)

### F0951 · Arena: "Gerar PDF" simulado removido; recuperação de clientes ligada a vendas críticas reais

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Arena tinha "Gerar PDF" simulado e recuperação de clientes com números fixos; removido/ligado às vendas críticas reais (#447).
- **Fontes:** `docs/prod-readiness.md:956`
- **O que falta:** Substituir '1,248' (ArenaCompetitiva.tsx:230) por contagem real e o badge 'ONLINE' (:223) por status real.
- **Evidência:** 'Gerar PDF' ausente: grep -n 'PDF' src/pages/ArenaCompetitiva.tsx src/pages/MetasAtividades.tsx → 0 (só aparece em quotes/breadcrumbs). 'Protocolo de Recuperação' em src/components/activities/ArenaAITips.tsx:16-45 é calculado dos dados reais de progresso (laggard com overall<40), montado em MetasAtividades.tsx:509. PR #447 não verificável no git local: histórico tem 50 commits e o menor número de PR presente é #485 (git log --oneline| grep -o '(#[0-9]*)'). Porém src/pages/ArenaCompetitiva.tsx:231 mantém 'Players 1,248' fixo e :222-224 status 'ONLINE' fixo — dado fictício no caminho principal da Arena. \| cético: Confirmado: grep -n PDF em ArenaCompetitiva.tsx/MetasAtividades.tsx → 0 ocorrências reais de botão PDF. Protocolo de recuperação real em ArenaAITips.tsx (ligado a progresso real, ver F0955). Porém src/pages/ArenaCompetitiva.tsx:223 'ONLINE' fixo e :230 '1,248' fixo confirmados l…

### F0954 · Botões de BattleArena e CompetitiveStatusBar

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botões sem ação (BattleArena.tsx:233; CompetitiveStatusBar.tsx:42).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:150-150`
- **O que falta:** Ligar 'Ver Histórico de Batalhas' (BattleArena.tsx:273) a uma listagem completa ou remover; CompetitiveStatusBar.tsx:42 já funciona via bubbling mas seria mais claro dar onClick explícito ao botão em vez de depender do pai.
- **Evidência:** src/components/competitive/BattleArena.tsx:273-278 botão 'Ver Histórico de Batalhas' sem onClick (demais botões têm handler: :206,243,307). src/components/gamification/CompetitiveStatusBar.tsx:42-48 botão 'Entrar' sem onClick (outros: :26 navigate('/auth'), :188 navigate('/pipeline')). Ambos montados: BattleArena em ArenaCompetitiva.tsx:349 e CompetitionModule.tsx:31; CompetitiveStatusBar em src/pages/Index.tsx:8,188.| cético: Confirmado parcialmente, com uma ressalva nova: BattleArena.tsx:272-278 'Ver Histórico de Batalhas' realmente não tem onClick nem wrapper clicável (lido o bloco completo :250-280) — botão morto confirmado. Já CompetitiveStatusBar.tsx:40-46 'Entrar' não tem onClick próprio, mas está dentro de uma <div onClick={() => navigate('/auth')}> sem stopPropagation (:23-25) — o clique no botão bubbla e navega, então funciona na prática (nuance que o veredito original não cap…

### F0956 · Botões/comandos sem handler real em BattleArena

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo BattleArena.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Dar handler ao botão em BattleArena.tsx:273 ou removê-lo.
- **Evidência:** src/components/competitive/BattleArena.tsx:273-278 'Ver Histórico de Batalhas' permanece sem onClick. Os demais botões têm handler real: criar (:206,:243 → CreateBattleDialog), editar/cancelar (:55-72, AlertDialog :303-311 → useSalesBattles.ts:157 update status cancelled). Montado em ArenaCompetitiva.tsx:349 e CompetitionModule.tsx:31 (Index.tsx:67).| cético: Confirmado: src/components/competitive/BattleArena.tsx:45-72 onEdit/onCancel reais (useSalesBattles.ts:130-157 update), AlertDialog de confirmação (:290-315) chamando handleConfirmCancel real. Mas o botão 'Ver Histórico de Batalhas' (:272-278) continua sem onClick, lido diretamente no arquivo.

### F0963 · 15 componentes de gamificação montados

- **Tipo:** Componente
- **O que os docs afirmam:** 15 componentes construídos e nunca montados.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:234`
- **O que falta:** Montar CompactGamificationCard em algum lugar (ex.: card do vendedor) ou remover o arquivo e o re-export em GamificationCard.tsx:264.
- **Evidência:** src/components/gamification/ tem 24 componentes; 23 têm consumidor que chega a rota/layout (ex.: GamificationCard, LeagueCard ← Vendedores.tsx; XPProgressBar, LevelBadge ← RankingCompetitivo.tsx; DailyChallengeCard, StreakAchievementsCard ← HistoricoDesafiosDiarios.tsx; StreakWidget, DailyChallengesCard ← CompetitionModule.tsx ← Index.tsx:67; DailyQuizWidget ← EngagementModule.tsx ← Index.tsx:77; CelebrationOverlayProvider ← MainLayout.tsx; XPToast ← App.tsx; ComboIndicator ← ArenaCompetitiva.tsx:334; LevelUpOverlay/VictoryOverlay ← CelebrationOverlayProvider.tsx:10-11; GamificationStatsRow ← GamificationCard.tsx:7; XPTimelineItem ← XPHistoryTimeline.tsx:11 ← GamifiedProfile.tsx). Órfão: CompactGamificationCard só é re-exportado em GamificationCard.tsx:264 e ninguém o importa (grep -rn CompactGamificationCard src → só a própria definição e o re-export). codigo/componentes.json registra …

### F4815 · AchievementBadgeDisplay vinculado a conquistas reais

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: 4 badges fixos sem vínculo com conquistas reais.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:146-146`
- **O que falta:** Ler conquistas do usuário de tabela real (achievements/race_badges) via hook, mostrar só as conquistadas e tratar estado vazio/loading.
- **Evidência:** src/components/activities/AchievementBadgeDisplay.tsx:13-43 `const badges = [` com 4 badges fixos (Killer Instinct, Overclock, Iron Fortress, Circuito Emperor), sem from()/useQuery no arquivo; montado em src/pages/MetasAtividades.tsx:41,507 (rota /metas-atividades em src/routes/AppRoutes.tsx:889). Exibe dado fictício igual para todos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4817 · Badges de corrida (RaceBadgeShowcase, RaceAchievementShareCard)

- **Tipo:** Componente
- **O que os docs afirmam:** Via useRaceBadges.ts sobre race_badges (0); concessão só em process-race-event:174-181.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:189`
- **O que falta:** Exibir os badges ao vendedor em rota não-admin (ex.: /race-arena/career) e decidir sobre o share card (recriar ou registrar a remoção como definitiva); confirmar concessão real com linhas em race_badges.
- **Evidência:** RaceBadgeShowcase montado só em src/pages/admin/RaceArenaAdmin.tsx:77, rota /admin/race-arena protegida por <Admin> (src/routes/AppRoutes.tsx:849-853); hook src/hooks/race/useRaceBadges.ts existe; concessão em supabase/functions/process-race-event/index.ts:354 (.from('race_badges')), function na allowlist (.github/workflows/deploy.yml:144, item 83); public.race_badges 0 linhas (stats.md:156). RaceAchievementShareCard ausente: `find src -iname '*ShareCard*'` → 0; removido no commit 89aacaff8 'chore(ui): remove código morto' (#285).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0969 · Combo system (gamificação)

- **Tipo:** Componente
- **O que os docs afirmam:** Sistema de combos de ações consecutivas.
- **Fontes:** `docs/FEATURE_SUMMARY.md:53-53`
- **O que falta:** Aplicar current_multiplier de combo_tracking nas funções de crédito de XP, ou retirar da UI a promessa de que o combo afeta XP.
- **Evidência:** Combo calculado e persistido no banco real: trigger tr_sync_combo_activities AFTER INSERT em activities → sync_combo_on_activity (triggers.md:19; functions.md:346; corpo ajusta actions_count/current_multiplier/current_tier) e increment_combo (functions.md:253, multiplier até 3.0). Exibido: src/components/gamification/ComboIndicator.tsx:4 useTodayCombo → src/hooks/useCombo.ts:9 → src/services/comboService.ts:37 combo_tracking; montado em ArenaCompetitiva.tsx:334. combo_tracking.md:7 RLS sim. Não afeta XP: grep -l 'combo\\|multiplier' em functions/public/_xp_.sql e functions/private/_xp_.sql do snapshot → 0; só increment_combo e sync_combo_on_activity referenciam combo. stats.md:124 combo_tracking ≈0 linhas.| cético: Confirmado: combo exibido via ComboIndicator montado em ArenaCompetitiva.tsx:334/66. grep -il 'combo\|multiplier' nos corpos de award_sale_xp e add_salesperson_xp (snapshot d…

### F4831 · Componente RaceOnboardingChecklist força onboarding do carro

- **Tipo:** Componente
- **O que os docs afirmam:** Onboarding forçado via RaceOnboardingChecklist quando não há race_car.
- **Fontes:** `docs/runbooks/race-arena.md:127-128`
- **O que falta:** Calcular o item pitstop de dado real e, se o onboarding deve ser forçado, bloquear/abrir o CarCustomizer quando não houver race_car (hoje é checklist opcional e dispensável).
- **Evidência:** Montado em src/pages/RaceArenaView.tsx:393-394 só quando há season; item 'Personalize seu carro' usa dado real (:399 `done: !!myCar?.car_style`), mas item 'Visite o Pit Stop' é fixo `done: false` (:416-417), então nunca se completa sozinho; src/components/race/RaceOnboardingChecklist.tsx:21,31-32,46,50 permite dispensar para sempre via localStorage e retorna null. Não há bloqueio/redirect quando não existe race_car.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4840 · Componente/tela ArenaAITips (8 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** const isDownwardTrend = activeData.length > 2 && Math.random() > 0.7; dispara card "Alerta de Desaceleração" (:40) aleatoriamente.| Doc: 87 ocorrências; 4 em métrica/negócio (ArenaAITips:27, Speedometer:288, EnhancedActivityCard:18, TournamentBrackets:123 sorteio de seeds aceitável); resto visual ou ID. \| NÃO INICIADO: ArenaAITips.tsx:27 Math.random() > 0.7. \| ArenaAITips.tsx:27 sorteia o alerta. \| ArenaAITips sorteia uma suposta tendência de queda e a apresenta como inteligência detectada. \| Doc: `isDownwardTrend = Math.random() > 0.7`; "Executar Protocolo" e "Arquivar" sem ação (/metas-atividades). \| Fila canônica do handoff (onda 8): Remover ou rotular aleatoriedade em dicas de IA, …
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:164-166`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:207-209`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:84`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:234`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:194-210`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:144-144` e mais 2
- **O que falta:** Remover/ler de tabela o contador de reações aleatório (EnhancedActivityCard.tsx:18), persistir 'Arquivar' e, se exigido, calcular tendência a partir de série temporal de activities.
- **Evidência:** ArenaAITips sem Math.random: regras determinísticas sobre ActivityGoalProgress (src/components/activities/ArenaAITips.tsx:16-80), montado em src/pages/MetasAtividades.tsx:509. Porém não há série temporal (só snapshot de progresso); 'Arquivar' só altera estado local (ArenaAITips.tsx:15,167 setDismissed) e a ação apenas navega (:156 navigate('/atividades')); Math.random ainda em dado exibido: src/components/arena/EnhancedActivityCard.tsx:18 `useState(Math.floor(Math.random() * 12))` (reações), montado em MetasAtividades.tsx:584.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4842 · Componente/tela DailyChallengesCard (3 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `DailyChallengesCard.tsx` — card de desafios diários.| DailyChallengesCard.tsx, HistoricoDesafiosDiarios.tsx via useDailyChallenges.ts, useDailyMissions.ts sobre daily_challenges/daily_challenge_progress (0/0). \| Doc: estado vazio "Novos desafios em breve!" dependente de `rotate-daily-challenges`.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:499-505`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:210`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:151-151`
- **O que falta:** Incluir rotate-daily-challenges na allowlist de deploy (respeitando limite de 100) e confirmar geração de linhas em daily_challenges após o cron 03:10 UTC.
- **Evidência:** DailyChallengesCard montado via src/components/dashboard/modules/CompetitionModule.tsx:6 (carregado por src/pages/Index.tsx:68); cron existe (cron.md:35 job 46 `10 3 * * *` trigger_internal_edge_job('rotate-daily-challenges')). Mas rotate-daily-challenges NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144: grep → só collect-race-powerup, process-race-event, race-commentary, start-race-season), logo não roda em produção; botões chamam a edge ausente (DailyChallengesCard.tsx:58, HistoricoDesafiosDiarios.tsx:83); daily_challenges e daily_challenge_progress com 0 linhas (stats.md:189-190).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4843 · Componente/tela LeagueSystem (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: "Sistema de ligas será ativado na próxima temporada"; "Entrar na Liga" só mostra toast.| `LeagueSystem.tsx` + `useLeagues`, `useJoinLeague` sobre `leagues` (0 linhas).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:149-149`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:204`
- **O que falta:** Cadastrar ligas em produção (seed ou tela admin com policy de escrita) para que 'Entrar na Liga' fique disponível e grave.
- **Evidência:** Inscrição real (não toast-only): src/hooks/gamification/useLeagues.ts:196-197 insert em league_members; LeagueSystem montado em src/pages/ArenaCompetitiva.tsx:317 (rota /arena, AppRoutes.tsx:807). Porém public.leagues tem 0 linhas (stats.md:289) e league_members 0 (stats.md:376); policy de leagues só SELECT (tables/public/leagues.md:59); nenhum código insere em leagues (grep from('leagues') → só useLeagues.ts:169). UI cai em 'Nenhuma liga cadastrada ainda' (LeagueSystem.tsx:223).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4844 · Componente/tela LevelBadge (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** LevelBadge (gamification/LevelBadge.tsx): gradient badges hover:scale, glass tooltips, Star icon.| Doc lista o componente `LevelBadge.tsx` — badge de nível.
- **Fontes:** `docs/DESIGN_SYSTEM.md:749`, `docs/DOCUMENTACAO_SISTEMA.md:443-456`
- **O que falta:** Aplicar glass tooltip com dark:border-glow e ícone Star conforme DESIGN_SYSTEM.md:749, ou corrigir o doc; o badge em si funciona.
- **Evidência:** Montado em src/pages/RankingCompetitivo.tsx:21,317 (rota /ranking, AppRoutes.tsx:801); usa gradiente (LevelBadge.tsx:55,64) e hover scale via motion.div whileHover (:58). Mas o tooltip é TooltipContent padrão sem glass/border-glow (:80-89) e não há ícone Star: grep 'glass\\|Star' src/components/gamification/LevelBadge.tsx → 0 resultados, contra o descrito em docs/DESIGN_SYSTEM.md:749.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4845 · Componente/tela PrizeWheel (4 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Roleta com giros disponíveis.| Roleta de prêmios. \| components/competitive/PrizeWheel.tsx existe e não contém mock; PremiumPrizeWheel.tsx, SlotMachine.tsx e DEMO_MODE: 0 ocorrências em src/supabase; FunnelSettingsTab, Achievements, Leaderboard.tsx, Suppliers.tsx inexistentes. \| PrizeWheel em ArenaCompetitiva/CompetitionModule; não há tela admin nem histórico.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:345-347`, `docs/FEATURE_SUMMARY.md:54-54`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:72-72`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:101`
- **O que falta:** Tela admin para configurar prêmios/probabilidades (hoje hardcoded em usePrizeWheel.ts:22 e no CASE de spin_prize_wheel).
- **Evidência:** Giro server-side: src/hooks/gamification/usePrizeWheel.ts:77 rpc('spin_prize_wheel'); função no banco (functions/public/spin_prize_wheel__4e5baeb66e28f689.sql:112 random, :130 UPDATE available_spins, :135 INSERT prize_wheel_spins); giros concedidos por auto_victory_post/maintain_sales_streaks; montado em src/pages/ArenaCompetitiva.tsx:346 (rota /arena AppRoutes.tsx:807) e CompetitionModule.tsx:22; histórico em PrizeWheel.tsx:184-190. Prêmios e probabilidades fixos em usePrizeWheel.ts:22-30 e no CASE do SQL :113-128; nenhuma tela admin (grep -rln PrizeWheel src → só PrizeWheel.tsx, usePrizeWheel.ts, CompetitionModule.tsx, ArenaCompetitiva.tsx, index.ts).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4846 · Componente/tela RaceArena (7 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Reorganização de pasta: 19 arquivos movidos, incluindo RaceArena e CommandPalette.| Arena de corrida com comentário IA, início de temporada e rotação de desafios diários. \| Doc: re-export legado para o Hub, órfão. \| RaceArena.tsx só faz export { default } from './RaceArenaHub'; lazyPages.ts:208 importa RaceArenaHub diretamente; 0 importadores. \| src/pages/RaceArena.tsx não é alcançada a partir de src/main.tsx. \| Doc afirma interface de corrida em tempo real baseada em vendas. \| Re-export legado não roteado.
- **Fontes:** `docs/agentes/veredicto-branches-vivas-261117.md:184-185`, `docs/agentes/mapa-do-sistema.md:34,58`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:154-154`, `docs/estado/01_FRONTEND_ROTAS.md:221-221`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:256-256`, `docs/auditoria_enterprise_v5.md:49` e mais 1
- **O que falta:** Incluir rotate-daily-challenges na allowlist de .github/workflows/deploy.yml:144 (ou mover a rotação para SQL) para a rotação diária rodar.
- **Evidência:** src/components/race/RaceArena.tsx montado em src/pages/RaceArenaTV.tsx:4 (rota /race-arena/tv AppRoutes.tsx:226-229) e RaceArenaView.tsx:8 (via RaceArenaCloser/SDR); /race-arena → RaceArenaHub (lazyPages.ts:228); src/pages/RaceArena.tsx não existe mais. race-commentary (useRaceCommentary.ts:77) e start-race-season (useStartRaceSeason.ts:24) na allowlist deploy.yml:144. Porém rotate-daily-challenges não está na allowlist (deploy.yml:144) e o cron 46 'rotate-daily-challenges-daily' (cron.md:35) chama trigger_internal_edge_job('rotate-daily-challenges') — function não deployada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4847 · Componente/tela RankingCompetitivo (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Ranking competitivo com API e notificação de posição.| Rankings com selos ouro/prata/bronze e rastreamento de posição animado.
- **Fontes:** `docs/agentes/mapa-do-sistema.md:36`, `docs/FUNCIONALIDADES_SISTEMA.md:130-131`
- **O que falta:** Deploy (ou remoção) de ranking-api e animação/indicador de mudança de posição no ranking.
- **Evidência:** Rota /ranking (AppRoutes.tsx:801), menu sidebarMenuData.ts:81; selos dourados em RankingCompetitivo.tsx:124,147,241; notify-ranking-position na allowlist e chamado em useRankingNotifications.ts:87. supabase/functions/ranking-api fora da allowlist deploy.yml:144 e sem chamador (grep -rn 'ranking-api' src → 0). Animação de mudança de posição ausente: grep 'framer-motion\|AnimatePresence\|layout\|previous\|ArrowUp' RankingCompetitivo.tsx → 0 (só transition-all de hover em :293).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4850 · Componente/tela XPToast (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `XPToast.tsx` — toast de ganho de XP.| Via useSalespersonXP.ts, useLevelUpCelebration.ts sobre salesperson_xp/xp_history (0/0) + trigger tr_sync_total_xp; triggers de XP só em cadence_tasks e quotes, nenhum em sales.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:443-456`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:207`
- **O que falta:** Exportar hook useXPToast e chamá-lo nos pontos de ganho de XP (ex.: awardSaleXP, conclusão de desafios).
- **Evidência:** XPToastProvider montado (src/App.tsx:14,95), mas XPToastContext não é exportado (src/components/gamification/XPToast.tsx:17) e o único export é XPToastProvider (:19); grep -rn 'showXP\|XPToast' src fora do arquivo → só App.tsx. O toast nunca é disparado. Observação: XP em vendas existe (trigger tr_victory_sale → auto_victory_post, triggers.md:278; rpc award_sale_xp em src/hooks/salesRealtimeUtils.ts:94), contrariando parte do parecer cético.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0970 · Gamified learning (quizzes, badges de conhecimento)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta aprendizado gamificado.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:196`
- **O que falta:** Criar tabela de perguntas/respostas com RLS, gravar conclusão e creditar XP via RPC real (ex.: add_salesperson_xp) e/ou badge; hoje é só widget estático sem efeito no banco.
- **Evidência:** Existe src/components/gamification/DailyQuizWidget.tsx (241 linhas) montado via src/components/dashboard/modules/EngagementModule.tsx:3 ← src/pages/Index.tsx:77. Porém as perguntas são fixas no código (:15-77, xpReward 20-30) e não há acesso ao banco nem crédito de XP/badge: grep "from('\\|rpc(\\|add_salesperson_xp\\|useSalespersonXP" no arquivo → 0; nenhuma tabela de quiz no banco real (grep -i quiz tables.md → 0); nenhum hook de quiz (grep -rli quiz src/hooks → 0).| cético: Confirmado: src/components/gamification/DailyQuizWidget.tsx:19-77 QUIZ_BANK é array estático no código com xpReward fixo por pergunta; grep "from('\|rpc(\|supabase" no arquivo → 0 resultados (nenhuma leitura/escrita de banco); grep -in quiz no snapshot tables.md de produção → 0 — não existe tabela de quiz. Widget é puramente estático, sem persistência nem crédito real de XP/badge.

### F0972 · level-up-celebration com role=dialog/aria-modal/Escape

- **Tipo:** Componente
- **O que os docs afirmam:** Overlay modal sem role=dialog, aria-modal, Escape ou gerência de foco.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:90-93`
- **O que falta:** role="dialog" aria-modal="true", handler de Escape e foco inicial/focus-trap em LevelUpOverlay.tsx (e no componente órfão level-up-celebration.tsx, ou removê-lo).
- **Evidência:** src/components/ui/level-up-celebration.tsx:29-45 overlay motion.div fixed inset-0 sem role/aria-modal; grep -n 'role=\|aria-modal\|Escape\|focus' nesse arquivo → 0 resultados; único a11y é aria-label do botão fechar (:49). Componente órfão: grep "level-up-celebration'" em src → 0 importadores. O overlay realmente usado (src/components/gamification/LevelUpOverlay.tsx) também: grep 'role=\|aria-modal\|Escape\|focus' → 0.| cético: Confirmado por leitura direta: src/components/ui/level-up-celebration.tsx:1-55 — motion.div fixed inset-0 (linha 32) sem role, aria-modal ou handler de Escape; único atributo a11y é aria-label do botão fechar (linha 49). grep 'level-up-celebration' em src (excluindo o próprio arquivo) → 0 importadores (componente órfão confirmado). grep 'role=\|aria-modal\|Escape\|focus' em src/components/gamification/LevelUpOverlay.tsx (o overlay realmente usado) → 0 resultados,…

### F4857 · Notificações de ranking (RankingPositionBanner, useRankNotifications)

- **Tipo:** Componente
- **O que os docs afirmam:** SendRankingNotificationsButton.tsx:8, RankingPositionBanner via useRankingNotifications.ts:82, useRankNotifications.ts; notify-ranking-position; tabelas 0/0; sem cron.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:203`
- **O que falta:** Processo automático (cron/trigger) que detecte mudança de posição e grave ranking_notifications/rank_change_notifications.
- **Evidência:** RankingPositionBanner montado em src/pages/Index.tsx:187; useRankNotifications em ArenaCompetitiva.tsx:161; envio só manual via SendRankingNotificationsButton (src/pages/Vendedores.tsx:93) → notify-ranking-position (useRankingNotifications.ts:87, grava ranking_notifications em supabase/functions/notify-ranking-position/index.ts:125). Sem automação: grep 'notify-ranking\|ranking_notif\|rank_change' cron.md triggers.md webhooks.md → 0. rank_change_notifications só é lida/atualizada (useRankNotifications.ts:25,72,84); nenhuma função do banco a grava.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3514 · Overlay de conquistas em tempo real (marcos e level up)

- **Tipo:** Componente
- **O que os docs afirmam:** Sobreposições de conquistas em tempo real para marcos e subida de nível.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:132-132`
- **O que falta:** Ativar REPLICA IDENTITY FULL em salesperson_xp, ou comparar o nível de outra forma; escutar achievements/sales_streaks para disparar o overlay de marcos (StreakMilestoneOverlay).
- **Evidência:** O overlay existe e está montado: CelebrationOverlayProvider, carregado por lazy em src/components/templates/MainLayout.tsx:40-42 e renderizado em :208. Escuta INSERT em victory_feed (CelebrationOverlayProvider.tsx ~133-160) e UPDATE em salesperson_xp (~164-198). salesperson_xp tem replica identity 'default' (snapshot tables/public/salesperson_xp.md:11), então payload.old só traz a PK, oldRecord.total_xp é undefined e oldLevel é calculado como nível 0. Resultado: o level-up dispara em qualquer UPDATE de quem está acima do nível 1. Nenhum evento 'streak' é colocado na fila, e INSERT em achievements não é escutado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3515 · Power-ups e commentary do Race Arena em produção

- **Tipo:** Componente
- **O que os docs afirmam:** Status declara temporadas, power-ups e commentary implementados e em produção.
- **Fontes:** `docs/runbooks/race-arena.md:4-6,115-118`
- **O que falta:** Nenhum power-up foi concedido em produção: investigar por que process-race-event não grava race_events/race_powerups. Confirmar o secret LOVABLE_API_KEY da race-commentary (não verificável daqui).
- **Evidência:** A tela está ligada: src/pages/RaceArenaView.tsx:42,89,224 (useRacePowerups/collectRacePowerup → edge collect-race-powerup em src/hooks/race/useRacePowerups.ts:69), :342 <PowerUpIcon>, :137,308 useRaceCommentary + RaceCommentaryPanel; é usada por src/pages/RaceArenaCloser.tsx:1-3 e RaceArenaSDR.tsx. collect-race-powerup, race-commentary e process-race-event estão na allowlist (.github/workflows/deploy.yml:144). A concessão de power-up acontece em supabase/functions/process-race-event/index.ts:370-380, chamada por src/hooks/race/useRaceTrigger.ts:9 ← src/hooks/sales/useSalesData.ts:6. Mas em produção race_powerups tem 0 linhas e race_events 0, com race_cars 8 (stats.md:157,158,214).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4859 · Preferências / áudio / calm mode (race_user_preferences)

- **Tipo:** Componente
- **O que os docs afirmam:** RaceAudioPreferences.tsx, RaceSoundToggle.tsx via useCalmMode.ts, useRaceSounds.ts, useRaceAudioEngine.ts sobre race_user_preferences (0).
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:198`
- **O que falta:** Ler/gravar preferências em public.race_user_preferences (hoje localStorage, não acompanha o usuário entre dispositivos).
- **Evidência:** RaceSoundToggle e RaceAudioPreferences montados em src/pages/RaceArenaView.tsx:269-270, mas persistem só em localStorage: RaceAudioPreferences.tsx:47,68; useCalmMode.ts:8,35,47; useRaceSounds.ts:24,47,60. public.race_user_preferences existe com RLS (tables.md:286) mas não é usada: grep -rn 'race_user_preferences' src supabase/functions (sem types.ts) → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4860 · Pulse survey (eNPS) persiste respostas

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: respostas ficam em estado local, nada vai para o banco.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:53-53`
- **O que falta:** Tabela com RLS para respostas pulse/eNPS e insert ao concluir a pesquisa; hoje as respostas se perdem.
- **Evidência:** src/components/engagement/PulseSurveyWidget.tsx:37-46 guarda respostas só em useState (answers/setAnswers/isComplete); grep 'supabase\|insert\|from(' no arquivo → 0; grep -i 'pulse\|enps' tables.md → 0. Widget montado em src/components/dashboard/modules/EngagementModule.tsx:12 (só UI, sem backend).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0977 · Ranking Competitivo (view competitive_ranking sem cron de refresh)

- **Tipo:** Componente
- **O que os docs afirmam:** components/competitive/* via useCompetitiveRanking.ts:33 lê view competitive_ranking → mv_competitive_ranking (8 linhas, total_sales 0, rank 1); sem cron REFRESH MATERIALIZED VIEW.
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:233`
- **O que falta:** Job pg_cron chamando private.refresh_competitive_ranking() para cobrir virada de mês sem novas vendas; registrar migration.
- **Evidência:** src/hooks/useCompetitiveRanking.ts:32-36 lê view competitive_ranking; consumidores src/components/competitive/Benchmarking.tsx:15, LiveScoreboard.tsx:9, CompetitiveTVDashboard.tsx:8, src/pages/RankingCompetitivo.tsx:9. Banco: views.md:206-213 competitive_ranking (security_invoker) sobre mv_competitive_ranking (views.md:398-435, filtro mês corrente). Refresh existe só por trigger statement em sales (triggers.md:288 trg_refresh_ranking_on_sale_change → private.refresh_competitive_ranking, functions/private/refresh_competitive_ranking__*.sql:8 REFRESH CONCURRENTLY). Sem cron: grep -i 'refresh\|mv_\|competitive' cron.md → 0 resultados.| cético: Confirmado: useCompetitiveRanking.ts:32-36 lê a view competitive_ranking (comentário no código confirma wrapper da materialized view). Trigger trg_refresh_ranking_on_sale_change existe (triggers.md:288, STATEMENT, AFTER INSERT/UPDATE/DELETE em sales)…

### F0978 · Replay/What-if/Predições e Onboarding/Focus persistidos (não localStorage)

- **Tipo:** Componente
- **O que os docs afirmam:** NÃO INICIADO: 🟦 inalterado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:164`
- **O que falta:** Ligar useRaceViewMode/useCalmMode/useRaceSounds/RaceOnboardingChecklist à tabela race_user_preferences.
- **Evidência:** Replay/What-if/Predições são cálculo em memória sem persistência: src/hooks/race/useRaceReplay.ts:22-28 ring buffer useState, useRacePredictions.ts:33 useMemo, useRaceWhatIf.ts:26 useMemo (grep '.from(\|localStorage' nesses 3 → 0). Onboarding/Focus continuam em localStorage: src/components/race/RaceOnboardingChecklist.tsx:29-46, src/hooks/race/useRaceViewMode.ts:11,30 (modo 'focus'), useCalmMode.ts:35, useRaceSounds.ts:47. Tabela public.race_user_preferences existe no banco (tables.md:286; colunas view_mode, calm_mode, audio_muted, tour_completed em tables/public/race_user_preferences.md:21-24) mas grep race_user_preferences em src (excl. types.ts) → 0 resultados.| cético: Confirmado: useRaceReplay/useRacePredictions/useRaceWhatIf → grep 'localStorage\|\.from(' → 0 (efêmero em memória). useRaceViewMode.ts:25-46 usa window.localStorage.setItem/getItem explicitamente para o modo (inclusiv…

### F4866 · Rivalidades (MyRivalCard, RivalryBadge, view race_rivalries_view)

- **Tipo:** Componente
- **O que os docs afirmam:** Via useMyRival.ts sobre race_rivalries_persistent + view race_rivalries_view (0/0); sem processo que popule.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:193`
- **O que falta:** Processo (cron/trigger/edge) que defina e grave rivalidades persistentes; montar RivalryBadge em alguma tela.
- **Evidência:** MyRivalCard montado em src/components/race/RaceLeaderboardSidebar.tsx:63; useMyRival.ts:38 lê race_rivalries_persistent e, sem registro, usa o vizinho de posição (:46-49). Nada grava a tabela: grep -rn 'race_rivalries_persistent\|race_rivalries_view' src supabase/functions (sem types.ts) → só useMyRival.ts:38; nas funções do banco/cron → 0 (só triggers de updated_at, triggers.md:241-242). RivalryBadge órfão: só export em src/components/race/index.ts:40.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0979 · Sales Battles 1v1 com chat competitivo

- **Tipo:** Componente
- **O que os docs afirmam:** Diferencial: batalhas 1v1 com chat.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:272`
- **O que falta:** Coluna battle_id em competitive_chat_messages (ou reuso de matchup_id) + integração do chat dentro de BattleArena/BattleCardItem.
- **Evidência:** Batalhas: src/hooks/sales/useSalesBattles.ts:27,84,96,114,139 em sales_battles/battle_participants com realtime :53; src/components/competitive/BattleArena.tsx:8 montado em src/pages/ArenaCompetitiva.tsx:349; CreateBattleDialog.tsx:220-221 'Duelo 1v1'; tabelas tables.md:300,37 (RLS sim). Chat: CompetitiveChat é aba separada (ArenaCompetitiva.tsx:343) sobre competitive_chat_messages, cuja tabela tem squad_id/matchup_id mas não battle_id (tables/public/competitive_chat_messages.md:19-27); BattleArena.tsx e BattleCardItem.tsx não importam chat (grep -i chat → 0).| cético: Confirmado: grep -ni 'chat' em src/components/competitive/BattleArena.tsx → 0 resultados (nenhuma referência a chat no componente de batalha). Tabela competitive_chat_messages (tables/public/competitive_chat_messages.md) tem colunas squad_id e matchup_id, mas não battle_id — confirma impossibilidade de filtrar chat por ba…

### F4868 · Telemetria de overlay (OverlayTelemetryPanel admin)

- **Tipo:** Componente
- **O que os docs afirmam:** admin/OverlayTelemetryPanel.tsx lê race_overlay_telemetry (0).
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:196`
- **O que falta:** Insert de telemetria em race_overlay_telemetry a partir das sessões de overlay (TV/spectator).
- **Evidência:** OverlayTelemetryPanel montado em src/pages/admin/RaceArenaAdmin.tsx:80 e só lê race_overlay_telemetry (OverlayTelemetryPanel.tsx:27). Nada grava: grep -rn 'race_overlay_telemetry' src supabase/functions (sem types.ts) → só OverlayTelemetryPanel.tsx; funções do banco/cron/triggers → 0; tabela com 0 linhas (stats.md:213).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4869 · Temporadas (SeasonsManagerTable admin)

- **Tipo:** Componente
- **O que os docs afirmam:** admin/SeasonsManagerTable.tsx:143 via useRaceSeason.ts, useRaceSeasonByRole.ts; start-race-season / race_seasons (3 seed).
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:184`
- **O que falta:** Cron que chame finalize_race_season para temporadas com end_date vencido.
- **Evidência:** Admin cria temporada via start-race-season (na allowlist deploy.yml:144; supabase/functions/start-race-season/index.ts:91 encerra a ativa do mesmo papel e :95 insere a nova) e encerra manualmente em SeasonsManagerTable.tsx:79 rpc('finalize_race_season') (função existe: functions/public/finalize_race_season__b1e506786b5180f5.sql). Expiração não automática: grep -in 'race\|season' cron.md → 0; finalize_race_season ausente de triggers.md.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4870 · Temporadas competitivas (competitive_seasons)

- **Tipo:** Componente
- **O que os docs afirmam:** `SeasonAndPowerUps.tsx` + `useCompetitiveSeasons.ts` sobre `competitive_seasons` (1 linha, sem histórico).
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:200`
- **O que falta:** Histórico/alternância entre temporadas na UI do vendedor e transição automática de temporada.
- **Evidência:** SeasonAndPowerUps montado em src/pages/ArenaCompetitiva.tsx:236; src/hooks/useCompetitiveSeasons.ts:9-15 busca só a temporada ativa (eq status active + maybeSingle), sem histórico/troca na UI do vendedor. Admin lista e cria temporadas em src/pages/CompetitiveSeasonsAdmin.tsx:30-32,43,67 (rota /competitive-seasons AppRoutes.tsx:863, menu sidebarMenuData.ts:318), mas a mudança de status é manual; nenhuma função/cron referencia competitive_seasons; 1 linha (stats.md:261).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4871 · Times de corrida (TeamLeaderboard) sem UI de criação

- **Tipo:** Componente
- **O que os docs afirmam:** TeamLeaderboard.tsx via useRaceTeams.ts sobre race_teams/race_team_members (0/0); nenhuma UI de criação de time.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:192`
- **O que falta:** UI + insert (com RLS) para criar time e adicionar membros.
- **Evidência:** TeamLeaderboard montado em src/components/race/RaceLeaderboardSidebar.tsx:69; useRaceTeams.ts:40,49 só lê race_teams/race_team_members. Nenhum fluxo de criação: grep -rn 'race_teams\|race_team_members' src supabase/functions (sem types.ts) → só useRaceTeams.ts:40,49; nenhuma função do banco as referencia; tabelas vazias (stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4872 · Torneios (tournaments, tournament_matches, tournament_participants)

- **Tipo:** Componente
- **O que os docs afirmam:** `TournamentBrackets.tsx` com useQuery sobre `tournaments` / `_matches` / `_participants` (0/0/0).
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:205`
- **O que falta:** Função/cron que resolva partidas pela métrica e gere as rodadas seguintes; tratar erro em startTournament.
- **Evidência:** Criação grava tournaments/participants/matches (src/components/competitive/TournamentBrackets.tsx:108-147) e brackets renderizam (:389-455); montado em ArenaCompetitiva.tsx:352; tabelas com RLS (tables.md:363-365). O torneio nunca avança: winner_id só é definido no bye (:144); nenhuma resolução de partida nem geração de rodadas seguintes (grep -rln 'tournament' funções do banco, supabase/functions e cron.md → 0). startTournament (:159-167) ignora erros dos updates; seeding por Math.random (:123).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0985 · UI admin de criação de times de corrida (race_teams)

- **Tipo:** Componente
- **O que os docs afirmam:** NÃO INICIADO: sem formulário de criação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:162`
- **O que falta:** Formulário admin que grave em race_teams/race_team_members (distinto do CreateTeamDialog de equipes SDR/Closer, que não toca essas tabelas).
- **Evidência:** Backend existe: public.race_teams e race_team_members (tables.md:282-283, RLS sim). Front só lê: src/hooks/race/useRaceTeams.ts:40,49 (select), consumido por src/components/race/TeamLeaderboard.tsx:11,25. Nenhuma escrita: grep race_teams em src (excl. types.ts) → só useRaceTeams.ts:40; grep -i 'team\|escuderia' em src/pages/admin/RaceArenaAdmin.tsx → 0 resultados; grep -i 'Criar time\|CreateTeam\|RaceTeamForm' em src/pages src/components/race src/components/admin → 0.| cético: Confirmado: useRaceTeams.ts:40 só faz select em race_teams (sem insert/update); grep -ni 'team\|escuderia' em RaceArenaAdmin.tsx → 0; grep 'race_teams\|race_team_members' em todo src (excl. types.ts) → só useRaceTeams.ts. Ressalva: grep -i 'CreateTeam' em src/pages+race+admin NÃO retorna 0 como o verificador inicial afirmou — existe src/pages/Times.tsx:8,167 importando CreateTeamDialog; porém confirmei que esse co…

### F0987 · UI para challenge-expiration-alerts: lista de alertas enviados

- **Tipo:** Componente
- **O que os docs afirmam:** Falta lista de alertas enviados.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:101`
- **O que falta:** Incluir a função na allowlist ACTIVE do deploy.yml (ou desligar o cron) e criar UI listando os alertas enviados.
- **Evidência:** Edge existe: supabase/functions/challenge-expiration-alerts/index.ts (203 linhas) grava notificações como achievements achievement_type='challenge_expiring' (:171-189). Cron 84 diário chama trigger_internal_edge_job (cron.md:47) e roda (cron-runs.md:358-364). Porém a função NÃO está na allowlist de produção: grep 'challenge-expiration-alerts' .github/workflows/deploy.yml → 0 resultados (não deployada). UI: src/components/admin/BackendAutomationMonitor.tsx:47-53 só lista/dispara a automação (AdminDashboard.tsx:20); lista de alertas enviados ausente: grep 'challenge_expir' em src (excl. types.ts) → 0.| cético: Confirmado: grep 'challenge-expiration-alerts' .github/workflows/deploy.yml (linha 144, lista ACTIVE) → 0 resultados — função não está na allowlist de produção. Cron 84 'challenge-expiration-alerts-daily' (cron.md linha ~46) existe e chama trigger_internal_edge_job. BackendAutomatio…

### F0988 · UI para ranking-api: UI de teste/playground da API documentada

- **Tipo:** Componente
- **O que os docs afirmam:** Falta UI de teste/playground da API documentada.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:106`
- **O que falta:** Adicionar ranking-api à allowlist e criar componente de teste/playground.
- **Evidência:** Edge existe: supabase/functions/ranking-api/index.ts:34 (425 linhas, rotas /v2/_), fora da allowlist: grep 'ranking-api' .github/workflows/deploy.yml → 0 resultados (não deployada). Documentação estática existe: src/components/settings/ApiDocsTab.tsx:42-118 lista endpoints /v2/users, /v2/team/_, /v2/company/*, montada em ApiIntegrationSettings.tsx:284 → src/pages/Configuracoes.tsx:18. Playground ausente: grep -i 'playground\|Testar\|fetch(\|invoke(' em ApiDocsTab.tsx → 0.| cético: Confirmado: grep 'ranking-api' .github/workflows/deploy.yml → 0 resultados (fora da allowlist). grep -ni 'playground\|Testar\|fetch(\|invoke(' em ApiDocsTab.tsx → 0 resultados, confirmando ausência de playground de teste.

### F0989 · UI useCollectibleBadges: galeria visual com unlock animations e showcase no perfil

- **Tipo:** Componente
- **O que os docs afirmam:** Falta galeria visual com unlock animations e showcase no perfil para useCollectibleBadges (UI atual: lista simples).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:39`
- **O que falta:** Vitrine de badges em destaque no perfil + animação de unlock via realtime.
- **Evidência:** Galeria existe: src/components/competitive/BadgesGallery.tsx:18-21,72 useCollectibleBadges, loading :101, vazio :205-207, seção 'recentUnlocks' :96,139-161, cards animados framer :221-226 e Dialog de detalhe :298; montada em src/pages/ArenaCompetitiva.tsx:308 (/arena). Hook lê collectible_badges/salesperson_badges (useCollectibleBadges.ts:38,51; tables.md:88,306 RLS sim). Showcase no perfil ausente: GamifiedProfile.tsx:85-86 só exibe badgeCount (useGamifiedProfile.ts:22,66), sem lista/vitrine; sem animação no momento do desbloqueio (nenhum listener realtime em salesperson_badges).| cético: Confirmado: GamifiedProfile.tsx:86 só exibe profile.badgeCount (número), sem vitrine/lista de badges nem animação de unlock.

### F0992 · UI useKudos: feed social com botões de kudos e leaderboard de mais elogiados

- **Tipo:** Componente
- **O que os docs afirmam:** Falta feed social com botões de kudos e leaderboard de mais elogiados para useKudos (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:42`
- **O que falta:** Bloco 'Mais elogiados' agregando kudos por destinatário.
- **Evidência:** Feed com envio existe: src/components/competitive/WallOfFame.tsx:17,29 useKudos, :45 sendKudos.mutate, loading :59, vazio :156-160; src/hooks/useKudos.ts:35 lê kudos e :87 insert (tables.md:191 RLS sim); montado em src/pages/ArenaCompetitiva.tsx:311. Leaderboard de mais elogiados ausente: grep -i 'elogiad\|leaderboard\|received\|ranking' WallOfFame.tsx → 0.| cético: Confirmado: grep -ni 'elogiad\|leaderboard\|received\|ranking' em WallOfFame.tsx → 0 resultados — feed de kudos existe (envio real via useKudos) mas sem bloco de leaderboard de mais elogiados.

### F0993 · UI usePrizeWheel: histórico de spins e configuração de prêmios pelo admin

- **Tipo:** Componente
- **O que os docs afirmam:** Falta histórico de spins e configuração de prêmios pelo admin para usePrizeWheel (UI atual: modal único).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:43`
- **O que falta:** Tabela de prêmios configuráveis + tela admin de CRUD.
- **Evidência:** Histórico existe: src/hooks/gamification/usePrizeWheel.ts:49-63 lê prize_wheel_spins (limit 10) e PrizeWheel.tsx:184-190 mostra últimos 5. Configuração admin ausente: prêmios fixos em PRIZE_SLICES (usePrizeWheel.ts:21-29) e duplicados no corpo SQL (functions/public/spin_prize_wheel__*.sql:121-123); grep 'prize_wheel_prizes\|PrizeWheelAdmin\|wheel_prizes\|prizeWheelConfig' em src e supabase/functions → 0.| cético: Confirmado: grep 'prize_wheel_prizes\|PrizeWheelAdmin\|wheel_prizes\|prizeWheelConfig' em src e supabase/functions → 0 resultados — prêmios fixos em PRIZE_SLICES no hook, sem tabela/tela de configuração admin.

### F0994 · UI useProgressiveGoals: visualização de jornada com milestones desbloqueáveis

- **Tipo:** Componente
- **O que os docs afirmam:** Falta visualização de jornada com milestones desbloqueáveis para useProgressiveGoals (UI atual: card único).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:44`
- **O que falta:** Componente de trilha de milestones a partir de current_level/multiplier.
- **Evidência:** Card existe: src/components/competitive/ProgressiveGoals.tsx:8,28-29 useProgressiveGoals, loading :31, vazio :41, nível/título e Progress por meta :48-81; src/hooks/useProgressiveGoals.ts:43,57 lê progressive_goals (tables.md:256 RLS sim); montado em src/pages/ArenaCompetitiva.tsx:329. Jornada com milestones ausente: grep -i 'milestone\|jornada\|journey\|unlock' ProgressiveGoals.tsx → 0.| cético: Confirmado: grep -ni 'milestone\|jornada\|journey\|unlock' em ProgressiveGoals.tsx → 0 resultados — card de progresso existe mas sem visualização de jornada/milestones.

### F0995 · UI useRankNotifications: toast animado com confetti ao subir de posição

- **Tipo:** Componente
- **O que os docs afirmam:** Falta toast animado com confetti ao subir de posição para useRankNotifications (UI atual: 2 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:75`
- **O que falta:** Disparar toast + confetti no handler realtime quando change_type indicar subida de posição.
- **Evidência:** Lista de alertas existe: src/components/competitive/RankNotifications.tsx:8,21-22 useRankNotifications, loading :24, vazio :70; src/hooks/useRankNotifications.ts:25 lê rank_change_notifications, :50 realtime, :72,84 markAsRead (tables.md:287 RLS sim); badge de não lidos em src/pages/ArenaCompetitiva.tsx:161,281-290 e aba alerts :376. Toast com confetti ausente: grep -i 'confetti\|toast' em RankNotifications.tsx e useRankNotifications.ts → 0.| cético: Confirmado: grep -ni 'confetti\|toast' em RankNotifications.tsx e useRankNotifications.ts → 0 resultados — lista de alertas existe (com realtime e markAsRead) mas sem toast/confetti ao subir de posição.

### F0996 · UI useWeeklyMatchups: bracket visual estilo torneio

- **Tipo:** Componente
- **O que os docs afirmam:** Falta bracket visual estilo torneio para useWeeklyMatchups (UI atual: 2 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:47`
- **O que falta:** Renderizar weekly_matchups em formato bracket, reaproveitando/unificando com TournamentBrackets.tsx.
- **Evidência:** src/components/competitive/HeadToHead.tsx:8,15 useWeeklyMatchups, loading :17, vazio :30, cards 'vs' :62; src/hooks/gamification/useWeeklyMatchups.ts:25 lê weekly_matchups (tables.md:392 RLS sim; cron 49 resolve_weekly_matchups cron.md:38); montado em src/pages/ArenaCompetitiva.tsx:320. Bracket visual existe apenas em TournamentBrackets.tsx (tabelas tournaments/tournament_matches :86,147,350), não para weekly_matchups: grep -i 'bracket\|torneio' HeadToHead.tsx → 0.| cético: Confirmado: grep -ni 'bracket\|torneio' em HeadToHead.tsx → 0 resultados — cards 'vs' existem para weekly_matchups mas sem visual de bracket (que só existe para tournaments em TournamentBrackets.tsx).

### F0997 · UI useWeeklyRanking: painel separado do ranking geral com prêmios da semana

- **Tipo:** Componente
- **O que os docs afirmam:** Falta painel separado do ranking geral com prêmios da semana para useWeeklyRanking (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:48`
- **O que falta:** Fonte de dados de prêmios da semana e sua exibição no WeeklyRanking.tsx; tratamento de estado de erro (WeeklyRanking.tsx:33).
- **Evidência:** src/components/competitive/WeeklyRanking.tsx:17 importa useWeeklyRanking; :33 usa só isLoading; loading :52-60; vazio :261-272. Montado em src/pages/ArenaCompetitiva.tsx:305 (aba 'ranking' da rota /arena, src/routes/AppRoutes.tsx:807; menu sidebarMenuData.ts:82). Hook src/hooks/gamification/useWeeklyRanking.ts:24-33 lê rpc get_active_salespeople + tabela sales (dado real). Prêmios: grep -rn -i 'prêmio\|prize' src/components/competitive/WeeklyRanking.tsx src/hooks/gamification/useWeeklyRanking.ts → 0 resultados (PrizeWheel é recurso distinto). Doc fonte docs/FUNCIONALIDADES_SEM_UI.md:48 ainda lista como pendente.| cético: Confirmado: src/components/competitive/WeeklyRanking.tsx:33 usa só {data, isLoading} de useWeeklyRanking (error ignorado); montado em src/pages/ArenaCompetitiva.tsx:305. Prêmios ausentes: grep -rn -i 'prêmio\|premio\|prize\|reward\|recompensa' src/components/competitive…

### F0998 · Weekly matchups + chat competitivo

- **Tipo:** Componente
- **O que os docs afirmam:** Confrontos semanais e chat na arena.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:315-315`
- **O que falta:** Produtor server-side de XP (trigger em sales chamando award_sale_xp ou cron) para popular xp_history e permitir que resolve_weekly_matchups defina vencedor/prêmio; validar com query em weekly_matchups com winner_id não nulo após a próxima apuração (segunda 00:05).
- **Evidência:** Confirmado: tabelas weekly_matchups (tables.md:392, RLS sim, 2 policies, ~60 linhas stats.md:74) e competitive_chat_messages (tables.md:97, RLS sim, 3 policies, realtime sim); 'arena_chat_messages' não existe, a real é competitive_chat_messages. Chat: src/hooks/useCompetitiveChat.ts:59-78 Realtime postgres_changes INSERT e :94 insert persistente; CompetitiveChat montado em src/pages/ArenaCompetitiva.tsx:343; HeadToHead (useWeeklyMatchups.ts:24-35 lê weekly_matchups) montado em ArenaCompetitiva.tsx:320. Crons ativos cron.md:36 (id 47 match_weekly_players) e cron.md:38 (id 49 resolve_weekly_matchups). Porém a apuração não tem dado: functions/public/resolve_weekly_matchups__*.sql soma xp_history da semana para score_a/score_b e só define vencedor/prêmio se os scores diferem; xp_history tem 0 linhas (stats.md:408). Único produtor de XP de venda é award_sale_xp chamado no cliente (src/hooks/…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4875 · XP de vendedor no TV mode (salesperson_xp)

- **Tipo:** Componente
- **O que os docs afirmam:** `EnhancedTVMode.tsx` lê `salesperson_xp` (0 linhas); `sales_goals` tem 12.
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:208`
- **O que falta:** Resolver F4896 (crédito de XP server-side confiável) para salesperson_xp deixar de estar vazia.
- **Evidência:** src/components/competitive/EnhancedTVMode.tsx:49-61,293,486-489 lê e renderiza public.salesperson_xp de verdade. Mas contexto/supabase/stats.md:417 confirma 0 linhas em produção — nenhum XP foi creditado (causa raiz: F4896). O TV mode está corretamente integrado, porém sempre exibe XP=0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0999 · XP/níveis, ligas, desafios, badges, check-in, preferências operacionais

- **Tipo:** Componente
- **O que os docs afirmam:** PARCIAL (operacional): código presente; dependem de crons; tabelas NÃO VERIFICÁVEIS.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:165`
- **O que falta:** Seed de leagues/collectible_badges e produção server-side de XP (award_sale_xp hoje só via cliente) para haver dados reais.
- **Evidência:** Tabelas existem com RLS (tables.md): salesperson_xp :313 (3 policies), leagues :205, league_members :204, collectible_badges :88, salesperson_badges :306, race_user_daily_checkins :285, salesperson_preferences :312, weekly_challenges :391, daily_challenges :113. Hooks leem dado real: useSalespersonXP.ts:190,209; useLeagues.ts:102,169,196; useCollectibleBadges.ts:38,51,69; useSalespersonPreferences.ts:36,66. Crons ativos: cron.md id 1 weekly-league-reset, id 46 rotate-daily-challenges-daily, id 76 challenge-progress-sync; execuções succeeded (cron-runs.md:6-10, 286-291). Dados em produção (stats.md): salesperson_xp 0 linhas (:417), leagues 0 (:289), league_members 0 (:376), collectible_badges 0 (:257), salesperson_badges 0 (:317), race_user_daily_checkins 0 (:310), salesperson_preferences 0 (:391).| cético: Confirmado 0 linhas estimadas em prod (stats.json est_rows=0): salesperson_xp, le…

### F4876 · Agendamento (cron) challenge-expiration-alerts (8 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** challenge-expiration-alerts roda via CRON.| challenge-expiration-alerts importa isAuthorizedCronRequest/X-Cron-Secret mas não tem cron.schedule nem entrada na allowlist de trigger_internal_edge_job (mig/20261002010000:27-38). Alertas de expiração de desafio nunca disparam. \| Edge challenge-expiration-alerts (Service) alerta sobre desafios prestes a expirar. \| NÃO INICIADO: 0 refs em migrations; só botão. \| challenge-expiration-alerts sem cron; só disparo manual. DIVERGENTE. \| challenge-expiration-alerts sem cron. \| Doc: só BackendAutomationMonitor.tsx:51. \| Uma das 64/168 funções sem invocador literal em src/. Grupo: Cron / alertas agendados (INFERIDO). Classificação por grupo deduzid…
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:101`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:162`, `docs/DOCUMENTACAO_SISTEMA.md:1006`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:157`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:64`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128` e mais 2
- **O que falta:** Incluir 'challenge-expiration-alerts' na allowlist de deploy.yml:144.
- **Evidência:** cron.md:47 (job 84) ativo, succeeded 17-19/11 (cron-runs.md:358-364), chama trigger_internal_edge_job('challenge-expiration-alerts'). grep em .github/workflows/deploy.yml → 0 ocorrências na allowlist ACTIVE (linha 144): função não deployada em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4877 · Agendamento (cron) rotate-daily-challenges (8 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** rotate-daily-challenges sem cron; desafios não giram.| Doc: só botão DailyChallengesCard.tsx:58. \| Rotação diária de desafios. \| rotate-daily-challenges é edge batch sem cron e sem auth de cron; roda só por invoke manual no front. Desafios diários não giram. \| Edge rotate-daily-challenges (Service) rotaciona desafios diários — implica agendamento. \| rotate-daily-challenges sem cron; disparado on-demand por DailyChallengesCard/HistoricoDesafiosDiarios. \| NÃO INICIADO: 0 refs em migrations. \| Nenhum cron.schedule para rotate-daily-challenges; chamada só por DailyChallengesCard.tsx:58 e HistoricoDesafiosDiarios.tsx:79; daily_challenges = 0.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:128`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:246-246`, `docs/FUNCIONALIDADES_SISTEMA.md:526-526; docs/FUNCIONALIDADES_SISTEMA.md:144-144`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:166,171`, `docs/DOCUMENTACAO_SISTEMA.md:1014`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:104` e mais 2
- **O que falta:** Adicionar 'rotate-daily-challenges' à allowlist de deploy.yml:144 (mesma causa raiz de F4876).
- **Evidência:** cron.md:35 (job 46) ativo, succeeded 17-19/11 (cron-runs.md:254-260). grep em deploy.yml → 0 ocorrências na allowlist ACTIVE; stats.md:190 (daily_challenges=0) e stats.md:423 (daily_challenge_rotations=0) confirmam que a rotação nunca inseriu um desafio real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3519 · Agendamento (cron) settle_performance_bets (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** settle_performance_bets foi desenhada para cron e nunca agendada; está em private.| settle_performance_bets nunca roda.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85,175`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:232`
- **O que falta:** Migration com cron.schedule chamando private.settle_performance_bets, e o job registrado em cron.job em produção.
- **Evidência:** A função existe em produção: private.settle_performance_bets (snapshot functions.md:58). Nenhum job a agenda: cron.md não tem 'settle' nem 'bets' (os jobs semanais estão nas linhas 7,13,36,38). Nenhuma referência em supabase/ ou src/ fora do snapshot. performance_bets com 0 linhas (stats.md:293).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4878 · Agendamento (cron) weekly-league-reset (7 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** grep "cron.schedule" supabase/migrations/ → 4 ocorrências; os demais 7 jobs em produção não estão nas migrations (criados fora do repo).| cron.job em produção lista weekly-league-reset com schedule "0 0 * * 1", active=true. \| jobid 1, ativo, command: SELECT public.process_weekly_league_reset(). Histórico (janela 04–16/08): 1 succeeded. \| Job declarado nas migrations com alvo process_weekly_league_reset(). Restaurado em mig/20260913150000:33. \| Job 0 0 * * 1 ativo chama SELECT public.process_weekly_league_reset(); succeeded 2026-08-10 mas leagues/league_members = 0 → no-op. \| Job `weekly-league-reset` ativo em cron.job operando sobre `leagues` (0 linhas). \| O doc lista `weekly-league-re…
- **Fontes:** `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:41-49`, `docs/estado/03_DOMINIO_SDR_CADENCIAS.md:15-37`, `docs/estado/11_DADOS_BANCO.md:494-494`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:113`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:128`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:204` e mais 1
- **O que falta:** Popular leagues/league_members para o reset semanal produzir efeito real.
- **Evidência:** cron.md:7 (job 1) ativo, succeeded 16/11 (cron-runs.md:6-10). stats.md:289 (leagues=0) e stats.md:376 (league_members=0) confirmam que o reset roda sobre feature sem dados reais — infraestrutura funcional sem efeito prático.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3520 · Execução automática do edge batch start-race-season

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** start-race-season é edge batch sem cron e sem auth de cron; roda só por invoke manual no front.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:166`
- **O que falta:** Job cron.schedule (ou trigger interno) que execute start-race-season periodicamente, autenticação de cron no handler e evidência de execução em produção.
- **Evidência:** A edge existe e está na allowlist (.github/workflows/deploy.yml:144, 'start-race-season'). Hoje só roda manualmente: src/hooks/race/useStartRaceSeason.ts:24 ← src/components/race/StartSeasonDialog.tsx:49 ← src/components/race/admin/SeasonsManagerTable.tsx:211. A autenticação aceita só usuário (supabase/functions/start-race-season/index.ts:5,49 getUserClient, sem auth de cron). cron.md não tem job de race/season.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3521 · Recomputação agendada de ranking via cron

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Matriz de risco: inconsistência de ranking mitigada por recomputação agendada via cron no Supabase; recomendação de mover agregação para MVs.
- **Fontes:** `docs/auditoria_enterprise_v5.md:18,82`
- **O que falta:** Job em cron.job que faça o refresh/recálculo do ranking, como o doc afirma; hoje só o trigger de sales o faz.
- **Evidência:** O ranking é recalculado por trigger, não por cron: private.refresh_competitive_ranking faz REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_competitive_ranking (functions/private/refresh_competitive_ranking__12ae32cb1ec02d01.sql:8; views.md:398), chamada por trg_refresh_ranking_on_sale_change AFTER INSERT/UPDATE/DELETE em sales (triggers.md:288). cron.md não tem job de refresh/ranking.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1002 · Animações de gamificação: animate-xp-shimmer, animate-fire-pulse, animate-coin-shine, animate-level-up

- **Tipo:** Doc/config
- **O que os docs afirmam:** Shimmer em barra de XP, pulso de fogo em streaks, brilho de moeda, level up.
- **Fontes:** `docs/DESIGN_SYSTEM.md:600-616`
- **O que falta:** Definir keyframes/utility fire-pulse em src/index.css (ou trocar usos por animate-streak-fire).
- **Evidência:** Definidos: tailwind.config.ts:383 xp-shimmer, :401 coin-shine, :412 level-up (animations :494,496,497); src/index.css @keyframes :380 xp-shimmer, :399 coin-shine, :410 level-up; @utility animate-xp-shimmer :799, animate-coin-shine :816, animate-level-up :821. 'fire-pulse' ausente: grep -n fire src/index.css tailwind.config.ts → só streak-fire (tailwind.config.ts:391,495; index.css:180,388,811). A classe animate-fire-pulse é usada em 5 arquivos (src/components/sdr/TopSDRsRanking.tsx, gamification/GamificationStatsRow.tsx, activities/DailyActivityRanking.tsx, achievements/TeamAchievementStats.tsx, src/pages/MetasAtividades.tsx) sem definição → sem efeito. animate-coin-shine e animate-level-up: 0 usos em src/**/*.tsx. Doc docs/DESIGN_SYSTEM.md:600-616.| cético: grep -rn fire-pulse src/index.css tailwind.config.ts → 0 resultados; animate-fire-pulse usado em 5 arquivos (grep -rln animate-fir…

### F1003 · Camada gamificação: RaceArena, power-ups, ranking, badges, broadcast de vendas

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE descreve RaceArena, power-ups, ranking, badges e broadcast de vendas.
- **Fontes:** `docs/ARCHITECTURE.md:47-48`
- **O que falta:** Diagnosticar por que process-race-event não grava race_events (validação de carro/temporada) e auto-provisionar race_cars.
- **Evidência:** Rotas: /race-arena AppRoutes.tsx:809-812, /ranking :801 (RankingCompetitivo → useCompetitiveRanking.ts:33 lê view competitive_ranking, views.md:206), /gamificacao/badges :803-805 (BadgesGalleryPage.tsx:2 monta BadgesGallery). Edge functions existem em supabase/functions/ e estão na allowlist .github/workflows/deploy.yml:144 (process-race-event, collect-race-powerup, broadcast-sale-notification, race-commentary). Chamadores: src/hooks/sales/useSalesData.ts:6,64 → useRaceTrigger.ts:9 invoke process-race-event; useRacePowerups.ts:69 invoke collect-race-powerup (RaceArenaView.tsx:42,89). Broadcast: trigger trg_broadcast_sale_completed em sales (triggers.md:283) → broadcast_sale_completed (functions.md:101) → net.http_post /broadcast-sale-notification. Ranking: trigger trg_refresh_ranking_on_sale_change (triggers.md:288) → refresh_competitive_ranking (functions.md:56). Badges: private.award_…

### F1007 · Migration Round 3 supabase/migrations/20260419145449_*.sql

- **Tipo:** Doc/config
- **O que os docs afirmam:** Migration do hardening Round 3 do Race Arena.
- **Fontes:** `docs/runbooks/race-arena.md:159`
- **O que falta:** Arquivo com o nome citado não existe; corrigir race-arena.md:159.
- **Evidência:** ls supabase/migrations| grep 20260419145449 → 0 resultados. O conteúdo do Round 3 está em supabase/migrations/20260419145440_18e5089e-576c-497e-8cb9-3fce68746a1b.sql:2-41 (validate_race_event, trigger validate_race_event_trigger, índice race_events_season_salesperson_idx) e 20260419144054_cf429e7d-d208-43df-8d08-510e1f94cb16.sql:1 (race_seasons_one_active_per_role); ambas em schema_migrations (migrations.md:281-282); trigger ativo em prod (triggers.md:240). \| cético: ls supabase/migrations \| grep 20260419145449 → 0; existem 20260419145440_18e5089e-...sql e 20260419144054_cf429e7d-...sql; runbook race-arena.md:159 cita nome inexistente.

### F1009 · Relatório docs/reports/race-arena-test-report.md e ADR em docs/decisions/

- **Tipo:** Doc/config
- **O que os docs afirmam:** Referências cruzadas do runbook.
- **Fontes:** `docs/runbooks/race-arena.md:160-161`
- **O que falta:** Criar ADR da Race Arena ou remover a referência em race-arena.md:161.
- **Evidência:** docs/reports/race-arena-test-report.md existe (ls -la: 8232 bytes). ADR: ls docs/decisions/ → nenhum arquivo _race_; grep -rli race docs/decisions → só ADR-006 (não trata de Race Arena). Referência quebrada em docs/runbooks/race-arena.md:161.| cético: docs/reports/race-arena-test-report.md existe (8232 bytes); ls docs/decisions → nenhum _race_; ref em race-arena.md:161.

### F4880 · Edge function broadcast-sale-notification (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 228 linhas; chamador: DB trigger; verify_jwt true (default); tabelas tocadas (linhas em produção): sale_notifications_audit(0). Classificação do doc: PARCIAL.| Service role sem validar Authorization/role; todos os campos do body; dispara Resend + notificações a todos e insere auditoria falsa. \| Catálogo API.md lista a edge function `broadcast-sale-notification` na categoria "Gamificação" com auth "JWT do usuário (RLS) · verify_jwt", método "qualquer", payload "sale_id" e resposta "JSON {error, success}". \| Broadcast de notificação de venda para a equipe. \| Doc classifica como REAL. Chamador(es): trigger AFTER sales→completed (mig 20261001160000:130, net.http_post :96). Depende de _intern…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:331-331`, `docs/auditoria/RELATORIO_FALHAS.md:678-682`, `docs/API.md:147-147`, `docs/agentes/mapa-do-sistema.md:38,58`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:60-60`, `docs/prod-readiness.md:286` e mais 1
- **O que falta:** Mover a leitura de RESEND_API_KEY para dentro do handler com fallback, ou confirmar o secret no painel Supabase (não verificável via código/MCP desta sessão).
- **Evidência:** supabase/functions/broadcast-sale-notification/index.ts:9-10: throw no escopo do módulo se RESEND_API_KEY ausente, fora do handler Deno.serve (linha 13+) — crasharia 100% das invocações, inclusive OPTIONS, batendo com o WORKER_ERROR de docs/prod-readiness.md:286. Função está na allowlist (deployada) e com chamador real (trigger DB), mas não é verificável nesta sessão se o secret está hoje configurado em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3523 · Edge function challenge-expiration-alerts (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `challenge-expiration-alerts` na categoria "Gamificação" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON".| Doc lista a edge function `challenge-expiration-alerts` (#6) — alertas de expiração de desafios. Auth: Service. \| Chamada por BackendAutomationMonitor.tsx:49 (botão rodar job); sem cron; sem log próprio. \| 127 linhas; chamador: só string em src/components/admin/BackendAutomationMonitor.tsx (sem invoke); verify_jwt true (default); tabelas tocadas (linhas em produção): achievements(4). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Doc classifica como PARCIAL. Chamador(es): FE com…
- **Fontes:** `docs/API.md:148-148`, `docs/FUNCIONALIDADES_COMPLETAS.md:666-666`, `docs/FUNCIONALIDADES_SISTEMA.md:513-513`, `docs/FUNCIONALIDADES_SEM_UI.md:101`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:173` e mais 4
- **O que falta:** Incluir challenge-expiration-alerts na allowlist de deploy (dentro do limite de 100) para que o cron diário efetivamente execute.
- **Evidência:** supabase/functions/challenge-expiration-alerts/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: Correção da evidência mecânica: NÃO é órfã — há cron 84 challenge-expiration-alerts-daily `0 12 * * *` → trigger_internal_edge_job('challenge-expiration-alerts') (cron.md:47), com runs 'succeeded' (cron-runs.md:358-364; só indica pg_net enfileirado), e botão manual em src/components/admin/BackendAutomationMonitor.tsx:51. Mas a function está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144) → não deployada; o cron chama uma URL que responde 404.

### F3524 · Edge function process-race-event (12 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Diff de placar sempre vazio (process-race-event/index.ts:61-90).| Catálogo API.md lista a edge function `process-race-event` na categoria "Gamificação" com auth "JWT do usuário (RLS) · verify_jwt", método "qualquer", payload "sale_id" e resposta "JSON {error, ok}". \| Chamada via useRaceTrigger.ts:9 ← useSalesData.ts:43 ao criar venda; race_events = 0 → nunca produziu efeito. \| 325 linhas; chamador: FE src/hooks/race/useRaceTrigger.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): race_badges(0), race_events(0), race_powerups(0). Classificação do doc: IMPLEMENTADO_TOTAL. \| Doc classifica como PARCIAL. Chamador(es): FE hooks/race/useRaceTrigger.ts:9 (via useSalesData.ts:…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:138`, `docs/API.md:152-152`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:168`, `docs/estado/10_EDGE_FUNCTIONS.md:413-413`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:144-144`, `docs/prod-readiness.md:369` e mais 6
- **O que falta:** Evidência de execução real em produção (race_events vazia; verificar se há season ativa e se as chamadas do trigger/front retornam 200).
- **Evidência:** supabase/functions/process-race-event/index.ts existe; está na allowlist de deploy (.github/workflows/deploy.yml:144); ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: Correção da evidência mecânica: NÃO é órfã — chamada pelo front src/hooks/race/useRaceTrigger.ts:9 ← src/hooks/sales/useSalesData.ts:64 (useCreateSale, usado em src/components/sales/CreateSaleDialog.tsx:63) e por trigger no banco trg_process_race_event_on_sale AFTER INSERT/UPDATE em sales (triggers.md:286; process_race_event_on_sale via net.http_post). Allowlist OK (deploy.yml:144). Bug de diff corrigido (index.ts:205-224 recalcula prevBoard sem a venda) e dono validado (index.ts:135-155). Porém race_events = 0 linhas e race_powerups = 0 em produção (stats.md:158,214): nenhum efeito verificado.

### F3525 · Edge function ranking-api (22 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `ranking-api` na categoria "Gamificação" com auth "Bearer manual · verify_jwt", método "GET, POST, PUT", payload "email, type, value, set_value, set_points, role" e resposta "JSON {error, data, name, token_id}".| Edge function ranking-api declarada como "Ativa". \| 345 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): salespeople(18), salesperson_custom_field_values(0), score_change_logs(0). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Doc classifica como ÓRFÃ+QUEBRADA. Chamador(es): só scripts/load/k6-smoke.js:26. Tabela `team_members` inexistente → toda rota com token de equipe falha (index.…
- **Fontes:** `docs/API.md:154-154`, `docs/FUNCIONALIDADES_COMPLETAS.md:681-681`, `docs/FUNCIONALIDADES_SEM_UI.md:106`, `docs/estado/10_EDGE_FUNCTIONS.md:420-420`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:151-151`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:175` e mais 17
- **O que falta:** Deploy (allowlist), chamador real e correção de team_members → race_team_members; escopo de organização nas rotas PUT.
- **Evidência:** supabase/functions/ranking-api/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/ranking-api/index.ts existe; fora da allowlist ACTIVE (.github/workflows/deploy.yml:144) → não deployada; sem chamador em src/ (grep → 0; só scripts/input-validation-lint-allowlist.txt:94). Consulta tabela inexistente team_members (index.ts:89,167,186,262,317); tables.md sem public.team_members.

### F3526 · Edge function rotate-daily-challenges (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Rotação diária de desafios.| Catálogo API.md lista a edge function `rotate-daily-challenges` na categoria "Gamificação" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {message, challenges, error}". \| Doc lista a edge function `rotate-daily-challenges` (#18) — rotação de desafios diários. Auth: Service. \| Citada como exemplo de função de background que legitimamente usa service_role. \| Doc classifica como PARCIAL. Chamador(es): FE components/gamification/DailyChallengesCard.tsx:58, pages/HistoricoDesafiosDiarios.tsx:83. "Rotação diária" só por botão; sem cron. Sorteio Math.random de templates fixos (index.ts:12-20,80). \| supabase/fun…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:319-319`, `docs/API.md:155-155`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:172`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:318-318`, `docs/estado/10_EDGE_FUNCTIONS.md:431-431` e mais 2
- **O que falta:** Incluir rotate-daily-challenges na allowlist de deploy para o cron diário e os botões funcionarem; daily_challenges segue vazia.
- **Evidência:** supabase/functions/rotate-daily-challenges/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/gamification/DailyChallengesCard.tsx, src/pages/HistoricoDesafiosDiarios.tsx| cético: Correção parcial da evidência: há cron 46 rotate-daily-challenges-daily `10 3 * * *` → trigger_internal_edge_job('rotate-daily-challenges') (cron.md:35; runs succeeded em cron-runs.md:254-260, só pg_net enfileirado) e chamadores no front (src/components/gamification/DailyChallengesCard.tsx:58, src/pages/HistoricoDesafiosDiarios.tsx:83). Mas a function está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144) → 404 em produção; daily_challenges com 0 linhas (stats.md:190). Sorteio por Math.random (supabase/functions/rotate-daily-challenges/index.ts:96).

### F3527 · B6 gamificação server-side (PR #271)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** LEDGER: EM VOO, PR #271 OPEN fix/hermes-909071-gamificacao-server.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:15`
- **O que falta:** Remover as policies INSERT de achievements e active_power_ups e a policy ALL de available_spins, para que XP/power-ups/badges/giros fiquem só no servidor. Incluir rotate-daily-challenges na allowlist ou trocar o cron.
- **Evidência:** PR #271 mergeada: git log 6b7c170ec 'fix(gamification): move regras de prêmio/XP para o servidor com idempotência (#271)'. race_badges/race_events/race_powerups só SELECT (policies.md:669,676,681); trigger trg_process_race_event_on_sale em sales (triggers.md:286); spin_prize_wheel concede XP/power-up/badge no servidor (functions/public/spin_prize_wheel__4e5baeb66e28f689.sql:156-174). Escrita direta pelo cliente ainda aberta: 'Users can insert own achievements' INSERT (policies.md:26), 'Users can insert own power_ups' INSERT (policies.md:27), available_spins 'Own spins manage' ALL (policies.md:76). Cron 46 rotate-daily-challenges-daily chama trigger_internal_edge_job('rotate-daily-challenges') (cron.md:35), mas a function não está na allowlist ACTIVE (.github/workflows/deploy.yml:144: grep -c rotate-daily-challenges → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3528 · Efeito de domínio dos prêmios da roleta (XP, power-up, badge)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc: giro persistido não deve ser anunciado como prêmio concedido sem contrato de efeito de domínio.
- **Fontes:** `docs/auditoria/EXECUCAO_ONDA_0_2026-08-26.md:68`
- **O que falta:** Aplicar o multiplicador de active_power_ups no cálculo de XP. Invalidar as queries de XP/achievements no onSuccess de usePrizeWheel.ts para a UI refletir o prêmio.
- **Evidência:** public.spin_prize_wheel existe (functions.md:342) e concede XP em xp_history (spin_prize_wheel__4e5baeb66e28f689.sql:156-162; soma via tr_sync_total_xp, triggers.md:394), power-up em active_power_ups (:163-169) e badge via private.award_achievement_if_not_exists (:170-173). A UI chama em src/hooks/gamification/usePrizeWheel.ts:77, montada por src/components/competitive/PrizeWheel.tsx:8 → src/components/dashboard/modules/CompetitionModule.tsx:8 → src/pages/Index.tsx:67. O power-up '2x XP 1h' não tem efeito: grep -l active_power_ups functions/_/_.sql → só spin_prize_wheel. O onSuccess só invalida available-spins e prize-history (usePrizeWheel.ts:98-101).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1024 · Etapa 73 do plano: Eliminar N+1 e agregações no cliente

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Migrar ranking, carga de vendedores e KPIs para queries/RPCs indexáveis. Saída esperada: orçamento de queries por tela. Gate: possível DDL.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:750-750`
- **O que falta:** Migrar useWeeklyRanking para RPC/view indexável; produzir documento de orçamento de queries por tela.
- **Evidência:** Etapa marcada ⬜ em docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:228. Existe infra server-side: mv_competitive_ranking + view competitive_ranking (snapshot views.md:213-227, :398) lida por src/hooks/useCompetitiveRanking.ts:33; RPC get_dashboard_kpis (functions.md) usada por src/hooks/dashboard/useDashboardKPIs.ts. Porém src/hooks/gamification/useWeeklyRanking.ts:24-48 ainda baixa sales e agrega no cliente (reduce). Saída 'orçamento de queries por tela': ausente — grep -rn 'orçamento de queries' src docs → só menções nos planos (PLANO_100_ETAPAS:750, A_planos_execucao:74).| cético: Confirmado: docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:228 marca etapa 73 como ⬜ (pendente); src/hooks/gamification/useWeeklyRanking.ts:24-50 lido integralmente — baixa `sales` via supabase.from('sales').select(...) e agrega com .reduce()/.filter() no cliente, confirmando N+1/agregação client-side ainda pr…

### F3529 · Função SQL/RPC add_league_weekly_xp (8 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Somente no destino: add_league_weekly_xp, add_salesperson_xp, aggregate_sales_stats, archive_old_activities, archive_old_data, audit_trigger, audit_trigger_func, auto_victory_post, bulk_update_deal_stages, calculate_deal_health_score, calculate_deal_probability, calculate_team_performance, check_2fa_failed_attempts, check_failed_attempts, claim_pending_cadence_tasks, cleanup_deleted_records, cleanup_old_audit_logs, cleanup_old_records, create_version, ensure_single_default_filter, generate_sales_forecast, get_deleted_records, hard_delete_record, has_permission, increment_combo, increment_goal_progress, log_audit, log_audit_event, log_data_access, log_security_event, log_soft_delete, record_…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:423-425`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:137`, `docs/estado/11_DADOS_BANCO.md:335-335`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85`, `docs/API.md:463-463`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:502-504` e mais 2
- **O que falta:** Falta um chamador real (trigger de vendas/atividades ou edge function) que alimente o XP semanal da liga. Trocar != por IS DISTINCT FROM ou exigir v_caller_sp_id NOT NULL. As demais funções da lista não foram verificadas uma a uma.
- **Evidência:** função public.add_league_weekly_xp existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.add_league_weekly_xp existe (functions.md, EXECUTE authenticated, service_role, sem anon). Não tem chamador no código, cron, trigger nem em outras funções: colunas de uso vazias; grep -rlw add_league_weekly_xp src supabase/functions → 0; cron.md → 0. A guarda tem brecha com NULL: add_league_weekly_xp__ef7db504e9711016.sql:11 'IF v_caller_sp_id != p_salesperson_id AND NOT is_admin_or_manager(...)'. Quando get_current_salesperson_id() é NULL, a comparação dá NULL e o IF não barra a chamada.

### F3531 · Função SQL/RPC cleanup_expired_narrative_cache (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.| API.md lista a function SQL `cleanup_expired_narrative_cache` com última definição em 20260712222949_56531d44-d326-4545-84ff-2aafdde2d2a3.sql, grants "service_role" e uso no front "—". \| cleanup_expired_narrative_cache: mantém superfície mutável anônima. \| cleanup_expired_narrative_cache, ensure_single_default_filter, fn_quotes_inbound_ordering_guard, protect_pa_nudge_content, trg_invalidate_forecast_narrative_cache, trg_recording_generate_coaching e trigger_auto_coaching_on_recording têm EXECUTE para anon.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:341-341`, `docs/API.md:525-525`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:157-159`
- **O que falta:** Agendar cleanup_expired_narrative_cache em pg_cron (ou chamar de uma edge function), senão o cache expirado nunca é limpo. Revogar EXECUTE de anon nas funções de trigger listadas.
- **Evidência:** função public.cleanup_expired_narrative_cache existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.cleanup_expired_narrative_cache existe e o anon já foi revogado: EXECUTE só service_role (functions.md). Não tem chamador: colunas de uso, cron e triggers vazias; grep narrative_cache cron.md → 0; grep -rlw em src e supabase/functions → 0. As outras funções citadas (ensure_single_default_filter, fn_quotes_inbound_ordering_guard, protect_pa_nudge_content, trg_invalidate_forecast_narrative_cache, trg_recording_generate_coaching, trigger_auto_coaching_on_recording) ainda têm EXECUTE para anon (functions.md), mas são funções de trigger.

### F3532 · Função SQL/RPC increment_combo (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; guarda interna não inspecionada.| Combos de gamificação sem chamador; função movida para private. \| API.md lista a function SQL `increment_combo` com última definição em 20260412115439_2c138808-113d-4264-aa0d-82a9a94875fa.sql, grants "authenticated, service_role" e uso no front "—". \| increment_combo: usa comparação com != ; vendedor atual NULL faz o IF não barrar a chamada.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:351-351`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85`, `docs/API.md:652-652`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`
- **O que falta:** increment_combo é código morto, duplicado do trigger. Remover a função ou corrigir a guarda (IS DISTINCT FROM / NOT NULL).
- **Evidência:** função public.increment_combo existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.increment_combo existe (EXECUTE authenticated, service_role; uso vazio em functions.md). Ninguém a chama: o combo passou a ser alimentado pelo trigger tr_sync_combo_activities → public.sync_combo_on_activity (triggers.md:19; sync_combo_on_activity__12ae32cb1ec02d01.sql:21-51), commit 490da7c97 (#521). A brecha com NULL continua: increment_combo__cbdbf60f98c9440c.sql:11 'IF v_caller_sp_id != p_salesperson_id AND NOT is_admin_or_manager'.

### F3533 · Função SQL/RPC increment_goal_progress (4 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Alcançável por anon via PUBLIC default nunca revogado; com guarda interna (confirmado §3.4).| Metas progressivas sem chamador; função em private. \| API.md lista a function SQL `increment_goal_progress` com última definição em 20260412115439_2c138808-113d-4264-aa0d-82a9a94875fa.sql, grants "authenticated, service_role" e uso no front "—". \| increment_goal_progress: usa comparação com != ; vendedor atual NULL faz o IF não barrar a chamada.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:352-352`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85`, `docs/API.md:653-653`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:137-145`
- **O que falta:** Falta chamador (trigger em sales/activities ou RPC no front) para as metas progressivas. Corrigir a guarda com NULL.
- **Evidência:** função public.increment_goal_progress existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.increment_goal_progress existe (EXECUTE authenticated, service_role; uso, cron e trigger vazios em functions.md; grep -rlw em src e supabase/functions → 0). A brecha com NULL continua em increment_goal_progress__1f7d7a062a40e6c8.sql:14 'IF v_caller_sp_id != v_goal_sp_id AND NOT ...'. O front de metas (src/hooks/sales/useGoals.ts, src/services/goalsService.ts) foi apagado no commit 89aacaff8 (#285).

### F4889 · Função SQL/RPC increment_race_car_overtakes (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** process-race-event/index.ts:169 chama increment_race_car_overtakes somente em overtake, que nunca ocorre.| API.md lista a function SQL `increment_race_car_overtakes` com última definição em 20260418105237_c858c8c8-9022-4de0-8bc3-07202890cc53.sql, grants "service_role" e uso no front "—".
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:103-105`, `docs/API.md:654-654`
- **O que falta:** Dar a process-race-event um chamador real (front, cron ou trigger).
- **Evidência:** functions.md:255 confirma increment_race_car_overtakes só é chamada por process-race-event/index.ts. codigo/edge-functions.json confirma 'orfa': true, chamada_pelo_front=[], chamada_por_edges=[], chamada_por_sql_ou_cron=false, apesar de deployada. race_events=0 linhas (stats.md:158).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3534 · Função SQL/RPC increment_sales_streak (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Função de streak de vendas sem chamador nem cron.| API.md lista a function SQL `increment_sales_streak` com última definição em 20260412115439_2c138808-113d-4264-aa0d-82a9a94875fa.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85`, `docs/API.md:656-656`
- **O que falta:** Remover a função ou ligá-la a um trigger. Hoje é código morto paralelo a maintain_sales_streaks.
- **Evidência:** função public.increment_sales_streak existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: public.increment_sales_streak existe (EXECUTE authenticated, service_role; uso, cron e trigger vazios em functions.md; grep -rlw em src e supabase/functions → 0; cron.md → 0). Guarda com != e NULL em increment_sales_streak__cbdbf60f98c9440c.sql:11. A streak real é mantida por outra função, maintain_sales_streaks (functions/public/maintain_sales_streaks__*.sql).

### F4891 · Função SQL/RPC process_performance_bet_event (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Complemento na PR #429 (DDL): função process_performance_bet_event e correção de XP em dobro.| API.md lista a function SQL `process_performance_bet_event` com última definição em 20260512184157_4fb6807e-164e-43ef-92ea-00266e437054.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/prod-readiness.md:984`, `docs/API.md:696-696`
- **O que falta:** Anexar process_performance_bet_event como trigger real em sales/activities.
- **Evidência:** functions.md:299 lista process_performance_bet_event como tipo trigger, mas grep em triggers.md → 0 resultados (nenhum CREATE TRIGGER a anexa). performance_bets=0 linhas com ~4.2k seq scans (stats.md:293) — nunca processou uma aposta real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4893 · Função SQL/RPC spin_prize_wheel (9 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Etapa canônica 77 (plano 26/08, matriz de status 30/08, estado ⬜): locks/constraints/idempotency; testes de corrida.| Sorteio, saldo, prêmio e ledger em uma transação com idempotência. Saída esperada: testes concorrentes/adversariais. Gate: autorização DDL/RLS. \| Etapa canônica 53 (plano 26/08, matriz de status 30/08, estado 🔒): sorteio, saldo, prêmio, ledger; idempotência; testes concorrentes/adversariais. \| JÁ RESOLVIDO. \| Roleta e XP desligados (mig 20260814190000); matchmaking fora do restore. \| RPC spin_prize_wheel chamada no código e ausente no destino; migration preparada em 30/08 mas não aplicada. \| API.md lista a function SQL `spin_prize_wheel` com última definição em 2026083…
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:232-232`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:724-724`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:198-198`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:159`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:138`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:221-229` e mais 3
- **O que falta:** Religar a concessão de giros (available_spins) a vitórias/streaks, desligada por comentário no código.
- **Evidência:** spin_prize_wheel.sql:67-72,108,130 exige linha em available_spins (FOR UPDATE) ou lança 'Nenhum giro disponível'; available_spins=0 linhas (stats.md:409). auto_victory_post.sql:18-19 e maintain_sales_streaks.sql:25-26 trazem comentário explícito 'reward is disabled here' — a concessão de giros está desligada no código. prize_wheel_spins=0 (stats.md:301).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4894 · Função SQL/RPC unlock_race_item (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `unlock_race_item` com última definição em 20260904190000_fix_unlock_race_item_missing_arena_user_stats.sql, grants "—" e uso no front "1 arquivo(s)".| JÁ RESOLVIDO: 20260904190000_fix_unlock_race_item_missing_arena_user_stats.sql.
- **Fontes:** `docs/API.md:766-766`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:161`
- **O que falta:** Substituir o hardcode 'bronze' pela consulta real da liga do usuário.
- **Evidência:** unlock_race_item.sql: `_user_league := 'bronze';` hardcoded, nunca consulta a liga real. useRaceUnlocks.ts:41-45 passa requiredLeague real como parâmetro, então qualquer unlock que exija liga acima de bronze falha sempre. race_unlocks=0 linhas (stats.md:309).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4895 · Função sync_weekly_xp movida para schema private

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Mesma migração moveu sync_weekly_xp para private; salesperson_xp e xp_history em 0.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:143-144`
- **O que falta:** Anexar sync_weekly_xp a um trigger real ou remover se obsoleta.
- **Evidência:** functions.md:60 lista private.sync_weekly_xp como tipo trigger, mas grep em triggers.md → 0 resultados (nenhum CREATE TRIGGER a anexa). salesperson_xp=0 (stats.md:417) e xp_history=0 (stats.md:408) confirmam que XP semanal nunca é sincronizado por este caminho.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3536 · Roleta em RPC atômica (secure_prize_wheel_spins)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Etapa 53 P: 20260830000001 (FOR UPDATE, request_id); usePrizeWheel.ts:77; falta teste concorrente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:57`
- **O que falta:** Teste concorrente e adversarial: duas chamadas simultâneas com o mesmo request_id e saldo 1.
- **Evidência:** A RPC atômica está em produção: public.spin_prize_wheel(p_request_id uuid) (functions.md:342), com FOR UPDATE em available_spins (spin_prize_wheel__4e5baeb66e28f689.sql:65-69), idempotência por request_id e índice único prize_wheel_spins_salesperson_request_id_key (tables/public/prize_wheel_spins.md:43). O front chama em usePrizeWheel.ts:77-79. Único teste: supabase/tests/canonical_post_migration_assertions.sql:88 (to_regprocedure, só existência); grep spin_prize_wheel/usePrizeWheel em _.test._/_.spec._ → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3537 · Roleta: autenticação, bloqueio de linha, idempotência por requisição e bloqueio de escrita direta

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Doc confirma que a roleta usa auth, lock de linha, idempotência por request e bloqueia escrita direta.
- **Fontes:** `docs/auditoria/VALIDACAO_EXAUSTIVA_ONDA_1_2026-08-27.md:29`
- **O que falta:** Dropar 'Insert own spins' (prize_wheel_spins) e 'Own spins manage' (available_spins), deixando só SELECT. A escrita deve passar apenas pela RPC.
- **Evidência:** Autenticação (spin_prize_wheel__4e5baeb66e28f689.sql:17-20), lock de linha (:65-69) e idempotência (índice único em prize_wheel_spins.md:43) existem. A escrita direta NÃO está bloqueada: prize_wheel_spins tem 'Insert own spins' INSERT para authenticated (policies.md:607), com grant INSERT/UPDATE (tables/public/prize_wheel_spins.md:79); available_spins tem 'Own spins manage' ALL (policies.md:76), com grant UPDATE/INSERT (tables/public/available_spins.md:87).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3538 · Roleta: prêmio sorteado no servidor e available_spins com WITH CHECK

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** weightedRandom no cliente; insert aceita prize_type/value arbitrários; available_spins FOR ALL USING(own) sem WITH CHECK permite spins_count=9999.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:700-704`
- **O que falta:** Remover ou restringir a policy ALL de available_spins para bloquear UPDATE/INSERT de spins_count pelo usuário.
- **Evidência:** O prêmio é sorteado no servidor com random() (spin_prize_wheel__4e5baeb66e28f689.sql:112-128), com decremento atômico (:130-133); o hook envia só p_request_id (usePrizeWheel.ts:77-79). Mas available_spins mantém 'Own spins manage' ALL, com USING próprio e WITH CHECK vazio (policies.md:76), e authenticated tem UPDATE (tables/public/available_spins.md:87). O usuário ainda pode gravar spins_count arbitrário na própria linha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4896 · RPC award_sale_xp(uuid) existe em produção (XP por venda)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** award_sale_xp inexistente → XP por venda não creditado; o erro é engolido em salesRealtimeUtils.ts. Aplicada em 2026-11-14 (canário: função passou a existir).
- **Fontes:** `docs/prod-readiness.md:883`
- **O que falta:** Mover o crédito de XP para caminho server-side confiável e parar de engolir o erro em salesRealtimeUtils.ts:128-130.
- **Evidência:** salesRealtimeUtils.ts:128-130 engole o erro da RPC award_sale_xp sem alerta. O disparo só ocorre via subscription client-side em useSalesRealtime.ts:108-109 — não há trigger de banco. ~960 vendas (stats.md:20) mas xp_history=0 (stats.md:408) e salesperson_xp=0 (stats.md:417): XP nunca creditado de fato em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4897 · RPC check_is_first_sale (private) com chamador

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Detecção de primeira venda sem chamador; função em private.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:85`
- **O que falta:** Conectar a função a um trigger real de sales/clients, ou removê-la.
- **Evidência:** functions.md:37 — private.check_is_first_sale com colunas código/cron/triggers/banco vazias, só na migration que a criou. grep -rn check_is_first_sale src/ supabase/functions/ → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4898 · RPC sync_challenge_progress usada por /arena, /desafios e /desafios-diarios

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** As telas chamam a RPC sync_challenge_progress, inexistente em produção (PGRST202) até a aplicação das migrations de B7; useDailyChallenges.ts:60 engole o erro.
- **Fontes:** `docs/prod-readiness.md:116-151`
- **O que falta:** Corrigir a causa raiz em F4877 e parar de engolir silenciosamente o resultado da RPC.
- **Evidência:** useDailyChallenges.ts:56-67 chama a RPC com .then(() => undefined, () => undefined), engolindo erro e sucesso; comentário próprio no código confirma falha silenciosa. daily_challenges=0 linhas (stats.md:190) — não há desafio real para sincronizar, mesma causa raiz de F4877.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4903 · RPC/função SQL `check_performance_bets_completion`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `check_performance_bets_completion` com última definição em 20260512184157_4fb6807e-164e-43ef-92ea-00266e437054.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:518-518`
- **O que falta:** Mesma causa raiz de F4891: anexar process_performance_bet_event a um trigger real.
- **Evidência:** functions.md:119 — check_performance_bets_completion só referenciada internamente por process_performance_bet_event, que por F4891 não tem trigger real anexado. performance_bets=0 linhas com ~4.2k seq scans (stats.md:293).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4904 · RPC/função SQL `check_quote_expirations`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `check_quote_expirations` com última definição em 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:520-520`
- **O que falta:** Confirmar/implementar o caminho real (edge function) e incluí-la na allowlist de deploy.yml; corrigir o schema no catálogo docs/API.md:520.
- **Evidência:** functions.md:38 — função real é private.check_quote_expirations (não public, como docs/API.md:520 afirma), sem nenhum chamador. cron.md:43 chama trigger_internal_edge_job('check-quote-expiration'), edge function homônima que também está fora da allowlist ACTIVE de deploy.yml (0 ocorrências) — nem a função SQL nem a edge function estão realmente ativas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3540 · RPC/função SQL `settle_performance_bets`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `settle_performance_bets` com última definição em 20260512174528_edb98a5b-cb15-451f-928c-7bb53757cd11.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:733-733`
- **O que falta:** Agendar a liquidação (cron chamando private.settle_performance_bets) ou chamá-la de check_performance_bets_completion. Hoje apostas vencidas não são liquidadas por esta função.
- **Evidência:** função private.settle_performance_bets existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Só existe private.settle_performance_bets (functions.md; EXECUTE authenticated, service_role), sem chamador: colunas de uso vazias, nenhuma outra função a referencia (grep -lw settle_performance_bets functions/_/_.sql → só o próprio arquivo), cron.md → 0, src e supabase/functions → 0. As apostas são atualizadas por triggers de progresso (tr_sync_bets_activities, update_bets_on_activity, tr_sync_bets_sales, update_bets_on_sale; triggers.md:18, 21, 271, 290), mas a liquidação não tem agendamento. Não existe public.settle_performance_bets.

### F3542 · Sistema de combos (multiplier)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Multiplicador de pontos por combo.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:313-313`
- **O que falta:** Aplicar combo_tracking.current_multiplier no cálculo de XP (award_sale_xp/xp_history). Hoje o multiplicador é só visual.
- **Evidência:** O combo existe para exibição: trigger tr_sync_combo_activities (triggers.md:19) → sync_combo_on_activity; na UI, useCombo.ts:6-12 → comboService; ComboIndicator montado em src/pages/ArenaCompetitiva.tsx:66,334 (rota /arena, AppRoutes.tsx:807). O multiplicador não afeta o XP: grep -l 'combo_tracking\|current_multiplier' functions/_/_.sql → só increment_combo e sync_combo_on_activity; award_sale_xp não lê multiplicador.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4915 · Hook de 2º grau useRecordAchievement (usado só por outros hooks)

- **Tipo:** Hook
- **O que os docs afirmam:** Definido em `src/hooks/gamification/useAchievements.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:242`
- **O que falta:** Chamar celebrate(id, nome, salespersonId) em um fluxo real (ex.: meta diária batida) para que a conquista seja gravada; hoje a gravação nunca executa.
- **Evidência:** useRecordAchievement definido em src/hooks/gamification/useAchievements.ts:199 (insere em achievements). Único consumidor: src/hooks/useCelebration.ts:9, disparado só dentro de celebrate() (useCelebration.ts:167,183). Nenhum chamador de celebrate: grep -rnw "celebrate" src| grep -v useCelebration.ts → 0 resultados. Consumidores de useCelebration (CreateSaleDialog.tsx, useSalesRealtime.ts, useLevelUpCelebration.ts) usam outras funções.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4916 · Hook src/hooks/race/useSessionDuration.ts (idle, fadiga)

- **Tipo:** Hook
- **O que os docs afirmam:** Hook de duração de sessão com idle, fadiga e idempotência; toast "Modo descanso ativado" após 10 min.
- **Fontes:** `docs/reports/race-arena-test-report.md:28-83`
- **O que falta:** Detecção de inatividade (pausar/zerar contagem com visibilitychange ou eventos de atividade do usuário).
- **Evidência:** src/hooks/race/useSessionDuration.ts:16-46 mede tempo desde o mount (startedAtRef linha 22, setInterval 30s linha 41) e dispara toast 'Modo descanso ativado' 1x (notifiedRef linhas 32-37); montado em src/pages/RaceArenaHub.tsx:190. Detecção de idle ausente: grep -n "idle\\|visibilitychange\\|mousemove\\|keydown" src/hooks/race/useSessionDuration.ts → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3549 · Hook useChallengeProgressUpdater.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useChallengeProgressUpdater.ts` — atualizar progresso de desafios.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:507`
- **O que falta:** O hook documentado não existe (doc desatualizada). A chamada no cliente engole o erro do RPC (useDailyChallenges.ts:65-68). O caminho principal é coberto pelo cron.
- **Evidência:** O arquivo src/hooks/useChallengeProgressUpdater.ts foi apagado no commit 5071258a2 ('Cleaned quotes index export'; a mensagem não registra remoção deliberada; stat: 151 linhas removidas). grep -rlw useChallengeProgressUpdater → 0. A capacidade existe com outro nome: public.sync_challenge_progress (functions.md:345), no cron 76 'challenge-progress-sync' '15 3 * * *' (cron.md:39; execuções em cron-runs.md:286+), chamada em useDailyChallenges.ts, useDailyMissions.ts e useWeeklyChallenges.ts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4922 · Hook useCompetitiveChat (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useCompetitiveChat.addReaction faz SELECT/muta/UPDATE do JSON reactions inteiro.| Backend/hook pronto para chat competitivo entre players; UI atual: 1 import. \| L228 NI: useCompetitiveChat.ts:118-138 SELECT→muta→UPDATE.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:228-232`, `docs/FUNCIONALIDADES_SEM_UI.md:49`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:267`
- **O que falta:** RPC atômica de reação (jsonb_set server-side ou tabela de reações) e onError com toast nas mutations.
- **Evidência:** Hook montado: CompetitiveChat em src/pages/ArenaCompetitiva.tsx:343 (rota /arena, AppRoutes.tsx:807); tabela competitive_chat_messages com RLS (tables.md:97). Mas addReaction em src/hooks/useCompetitiveChat.ts:118-139 faz SELECT reactions (erro não checado, linha 119) → muta em memória → UPDATE do JSON inteiro (não atômico). Mutations sem onError no hook (linhas 80-106, 108-140) nem no consumidor src/components/competitive/CompetitiveChat.tsx:51,57,167,192; grep -rn "MutationCache" src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3550 · Hook useDailyStreakAchievements (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useDailyStreakAchievements.ts sobre daily_streak_achievements (0); sem UI.| Doc lista o hook `useDailyStreakAchievements.ts` — conquistas de streak.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:215`, `docs/DOCUMENTACAO_SISTEMA.md:507`
- **O que falta:** Gerar as conquistas de streak automaticamente: cron ou trigger chamando claim_streak_achievements, ou chamar no carregamento do dashboard. Hoje dependem de clique em /desafios-diarios, que só abre por URL.
- **Evidência:** arquivo src/hooks/gamification/useDailyStreakAchievements.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: O motivo mecânico ('não consta em hooks.json') está errado, e a afirmação 'sem UI' é falsa. O hook exporta useCurrentStreak, useStreakAchievements e useCheckAndAwardStreakMilestone (useDailyStreakAchievements.ts:51, 74, 93). É consumido por StreakWidget.tsx:9 (montado em CompetitionModule.tsx:5 → Index.tsx:448), StreakAchievementsCard.tsx:13, HistoricoDesafiosDiarios.tsx:22 e RaceArenaHub.tsx:21. Lê daily_streak_achievements (tabela com RLS, tables.md:115) e chama as RPCs calculate_daily_challenge_streak e claim_streak_achievements, ambas existentes (functions.md:108, 126). Continua PARCIAL porque a conquista só é gerada por clique manual num botão (HistoricoDesafiosDiarios.tsx:250-253), numa página sem entrada no menu. claim_streak_achievements não tem…

### F4928 · Hook useKudos (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Backend/hook pronto para sistema de elogios entre colegas; UI atual: 1 import.| useKudos, useCompetitiveChat, useSalesBattles, usePrizeWheel, useRaceReactions, useDailyChallenges sem onError.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:42`, `docs/auditoria/RELATORIO_FALHAS.md:273-275`
- **O que falta:** onError com toast nas mutations de useCompetitiveChat e useClaimDailyChallengeReward (e demais sem tratamento), ou handler global de erro no QueryClient.
- **Evidência:** useKudos funcional: src/hooks/useKudos.ts:75-96 insere em kudos (RLS sim, tables.md:191); consumidor src/components/competitive/WallOfFame.tsx:45-54 trata onError com toast; montado em src/pages/ArenaCompetitiva.tsx:311. A 2ª afirmação (cada useMutation com onError) segue pendente: useCompetitiveChat.ts:80-140 e CompetitiveChat.tsx:51,57,167,192 sem onError; DailyChallengesCard.tsx:52 claimReward.mutate sem onError e useDailyChallenges.ts:91 sem onError; grep -rn "MutationCache" src → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4933 · Hook useRaceLeaderboard (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Ordenação testada por fuzz; R3-3: deduplica canais Realtime por seasonId via refcount.| Múltiplas instâncias do hook compartilham 1 canal por seasonId.
- **Fontes:** `docs/reports/race-arena-test-report.md:31-129`, `docs/runbooks/race-arena.md:112-113`
- **O que falta:** Restaurar/criar teste de ordenação (fuzz/property) para useRaceLeaderboard.
- **Evidência:** Dedupe por seasonId via channelCache em src/hooks/race/useRaceLeaderboard.ts:29-33 (refcount substituído deliberadamente, comentário 29-32 e commit 2aa90b96f #339); lê race_leaderboard_view (views.md:439) e ordena por progress (useRaceLeaderboard.ts:55-56). Teste de ordenação apagado: src/components/race/**tests**/leaderboardSort.test.ts removido no commit bd52c0991 ('Changes', sem motivo registrado); grep -rln "useRaceLeaderboard" src --include=_.test._ → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3551 · Hook useRaceTrigger (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** NÃO INICIADO: useRaceTrigger.ts:7-12 .catch(console.warn).| useRaceTrigger.ts:9 invoca supabase.functions.invoke(process-race-event); :10-12 .catch → console.warn engole falha.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:151`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:83-84`
- **O que falta:** Remover a chamada duplicada do cliente (o trigger já cobre) ou registrar a falha (toast admin ou edge_call_failures) em vez de console.warn.
- **Evidência:** arquivo src/hooks/race/useRaceTrigger.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: useRaceTrigger.ts:8-12 continua com fire-and-forget e .catch(e => console.warn(...)), que engole a falha. O chamador é useSalesData.ts:64. No servidor há caminho paralelo: o trigger trg_process_race_event_on_sale (triggers.md:286) grava em edge_call_failures as falhas de enfileiramento (process_race_event_on_sale*.sql:27, 33, 54). Mas é net.http_post assíncrono (:39), então um erro HTTP da function não é registrado. process-race-event está na allowlist (deploy.yml:144).

### F4944 · hooks/race/useRaceReactions.ts: .in('target_car_id') com cardinalidade aceita por design

- **Tipo:** Hook
- **O que os docs afirmam:** P0 residual #: .in('target_car_id') com array carIds sem cap explícito; decisão: aceitar e adicionar comentário de tolerância.
- **Fontes:** `docs/reports/FRONTEND_IN_AUDIT.md:61-61`
- **O que falta:** Comentário-âncora `// chunked-in-safe: <razão>` acima de useRaceReactions.ts:31, como a decisão registrou.
- **Evidência:** src/hooks/race/useRaceReactions.ts:31 `.in('target_car_id', carIds)`; a linha anterior (:30) é `.gte(...)`, sem `// chunked-in-safe:`; ausente: grep chunked src/hooks/race/useRaceReactions.ts → 0. O guard passa só porque target_car_id não está em HIGH_CARD_COLUMNS (src/lib/supabase/all-in-calls.test.ts:10-21).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4945 · hooks/race/useRaceTeams.ts: .in('team_id/car_id') com cardinalidade aceita por design

- **Tipo:** Hook
- **O que os docs afirmam:** P0 residual #: .in('team_id/car_id') com array derivado sem cap explícito; decisão: aceitar e adicionar comentário de tolerância.
- **Fontes:** `docs/reports/FRONTEND_IN_AUDIT.md:59-59`
- **O que falta:** Comentário `// chunked-in-safe:` acima de useRaceTeams.ts:51 e :61.
- **Evidência:** src/hooks/race/useRaceTeams.ts:51 `.in('team_id', teamIds)` e :61 `.in('car_id', carIds)` sem comentário-âncora nem chunkedIn (ausente: grep chunked src/hooks/race/useRaceTeams.ts → 0). O guard passa porque team_id e car_id não estão em HIGH_CARD_COLUMNS (all-in-calls.test.ts:10-21).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4946 · Ligas (useLeagues)

- **Tipo:** Hook
- **O que os docs afirmam:** useLeagues.ts sobre leagues, league_members, league_history, salesperson_leagues (0 em todas); cron reset no-op.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:208`
- **O que falta:** Semear as ligas no banco ou criar um admin de ligas, para que vendedores entrem e o reset semanal mova membros.
- **Evidência:** O código existe: useLeagues.ts:168-176 lê leagues; LeagueSystem.tsx:215 tem botão com handleJoin; cron 1 weekly-league-reset (cron.md:7). Banco real: leagues 0 linhas (stats.md:289), league_history, league_members e salesperson_leagues 0 (stats.md:375, 376, 390). Sem ligas, a UI mostra 'Nenhuma liga cadastrada ainda' (LeagueSystem.tsx:221-224) e o reset não tem membros para mover. A única leitura de leagues no src é useLeagues.ts:169; não há tela de cadastro.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1029 · Function `ranking-api` com Bearer manual (API pública de ranking GET/POST/PUT)

- **Tipo:** Integração externa
- **O que os docs afirmam:** `ranking-api` aceita GET, POST, PUT com Bearer manual e campos email, type, value, set_value, set_points, role — API externa que altera pontos.
- **Fontes:** `docs/API.md:154-154`
- **O que falta:** Incluir ranking-api na allowlist de deploy.yml (ou declarar desativada); armazenar/comparar hash do token em validate_api_token; retornar 401 sem token; alinhar verify_jwt com Bearer manual.
- **Evidência:** supabase/functions/ranking-api/index.ts existe (425 linhas): Bearer manual :50-55, validate_api_token :22, GET/POST/PUT, escrita de pontos :278-280 (salespeople.score_total) e :331-339 com auditoria em score_change_logs :289,:348; tabela api_tokens e RPCs generate_api_token/validate_api_token existem no banco (tables.md, functions.md). Falhas: (1) 'ranking-api' NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144 → 0 ocorrências) → não roda em produção; (2) validate_api_token compara token em claro (`WHERE t.token = p_token`, functions/public/validate_api_token__*.sql:11), sem hash; (3) sem token responde 403, não 401 (index.ts:52,:59); (4) verify_jwt=true no índice (codigo/edge-functions.json) conflita com Bearer manual.| cético: Confirmado em .github/workflows/deploy.yml:144 — a allowlist ACTIVE (100 functions) não contém 'ranking-api' (lista integral lida, de access-denied-…

### F1030 · Gap "classe mundial" já existente: Quiz gamificado

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Quiz gamificado" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Tabela de perguntas/respostas com RLS, registro de tentativa e crédito de XP via RPC; remover QUIZ_BANK fixo.
- **Evidência:** src/components/gamification/DailyQuizWidget.tsx:19 QUIZ_BANK hardcoded (perguntas fixas, xpReward só local); grep 'from(\|rpc(\|supabase' no arquivo → 0 resultados (nenhuma persistência, XP não creditado). Montado em src/components/dashboard/modules/EngagementModule.tsx:15 → src/pages/Index.tsx:466. Banco real: grep -i quiz tables.md/functions.md → 0.| cético: Confirmado: src/components/gamification/DailyQuizWidget.tsx:19-40 define QUIZ_BANK hardcoded com perguntas fixas em array literal; nenhuma chamada a supabase/rpc/from no arquivo.

### F1031 · Atualização automática de progresso de desafios

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** useChallengeProgressUpdater atualiza challenge_progress/daily_challenge_progress conforme eventos.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:507`
- **O que falta:** Doc cita hook inexistente; para atualização por evento, falta trigger em sales/activities chamando sync_challenge_progress.
- **Evidência:** src/hooks/useChallengeProgressUpdater.ts ausente: grep -rn useChallengeProgressUpdater src → 0 (só docs/DOCUMENTACAO_SISTEMA.md:507,1157). Mecanismo real: RPC public.sync_challenge_progress (functions/public/sync_challenge_progress__*.sql:45-74 upsert current_value/completed_at em challenge_progress e daily_challenge_progress), chamada por src/hooks/gamification/useDailyChallenges.ts:60, useDailyMissions.ts:50, useWeeklyChallenges.ts:85 e pelo cron 76 'challenge-progress-sync' 03:15 (cron.md:39, runs succeeded cron-runs.md). Não é disparado por evento: nenhum trigger em sales/activities chama sync (triggers.md:258-292).| cético: Confirmado: grep useChallengeProgressUpdater em src/ → 0 resultados, só aparece em docs/DOCUMENTACAO_SISTEMA.md:507,1157 (hook citado não existe). sync_challenge_progress é chamado por useDailyChallenges.ts, useDailyMissions.ts, useWeeklyChallenges.ts e pelo cro…

### F1032 · Auto-criação de race_cars (runbook "criar via Meu Carro")

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** PARCIAL: fluxo manual.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:335`
- **O que falta:** Auto-provisionar race_cars ao criar vendedor (trigger ou RPC chamada no RaceArenaHub).
- **Evidência:** Único insert em race_cars: supabase/functions/start-race-season/index.ts:122-143 (provisiona carro para vendedores sem carro só quando admin inicia temporada, via src/hooks/race/useStartRaceSeason.ts). Sem trigger em salespeople criando carro (triggers.md), sem insert no front (grep "from('race_cars')" + insert em src → 0), sem RPC create/ensure_race_car (functions.md). src/components/race/RaceOnboardingChecklist.tsx:107 só executa ações/links, não cria carro. stats.md: race_cars 8 linhas.| cético: Confirmado: supabase/functions/start-race-season/index.ts:122,143 — único ponto que insere em race_cars (`admin.from('race_cars').insert(toCreate)`), disparado apenas quando admin inicia temporada; RaceOnboardingChecklist não cria carro. race_cars tem 4 linhas (tables.md:273), não auto-provisionamento contínuo.

### F1034 · Gamificação independente do navegador (trigger SQL em sales para process-race-event + cron de desafios)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc top-12: venda importada não pontua e desafios não giram sem clique.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:354-354`
- **O que falta:** Adicionar rotate-daily-challenges e challenge-expiration-alerts à allowlist ACTIVE de deploy.yml.
- **Evidência:** Trigger: trg_process_race_event_on_sale AFTER INSERT OR UPDATE OF status, salesperson_id ON sales (triggers.md:286) → public.process_race_event_on_sale faz net.http_post .../process-race-event (functions/public/process_race_event_on_sale__*.sql:39-40); process-race-event está na allowlist (deploy.yml:144). Crons: 46 rotate-daily-challenges-daily `10 3 * * *` e 84 challenge-expiration-alerts-daily `0 12 * * *` (cron.md:35,47) rodam (cron-runs.md:254-259,358-363). Porém 'rotate-daily-challenges' e 'challenge-expiration-alerts' NÃO estão na allowlist (deploy.yml:144 → 0) → cron chama function não deployada; daily_challenges com 0 linhas (stats.md) corrobora.| cético: Confirmado em .github/workflows/deploy.yml:144: process-race-event ESTÁ na allowlist ACTIVE, mas rotate-daily-challenges e challenge-expiration-alerts NÃO estão (lista integral lida, 0 ocorrências de ambos os nomes). cron.md:3…

### F1035 · Geração automática de desafios diários por data

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Desafios diários gerados automaticamente por data, com tipos variados, recompensa XP e status ativo/inativo.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:144-148`
- **O que falta:** Deployar rotate-daily-challenges (allowlist) e confirmar linhas em daily_challenges após o cron.
- **Evidência:** Tabela public.daily_challenges com challenge_type, target_value, xp_reward, challenge_date, is_active, RLS sim (tables/public/daily_challenges.md). supabase/functions/rotate-daily-challenges/index.ts:14-23 catálogo de tipos, :57-66 claim atômico em daily_challenge_rotations, :72-74 insert por challenge_date, desativa ontem (:92-93). Cron 46 existe (cron.md:35) e front também invoca (DailyChallengesCard.tsx:58, HistoricoDesafiosDiarios.tsx:83). Mas function fora da allowlist (deploy.yml:144 → 0) e daily_challenges 0 linhas em produção (stats.md).| cético: Confirmado: cron 46 rotate-daily-challenges-daily existe em cron.md:35 (`10 3 * * *`), mas a function rotate-daily-challenges está ausente da allowlist ACTIVE de deploy.yml:144 (0 ocorrências na lista integral lida) — cron chama function não deployada em produção.

### F1037 · Ranking de XP em tempo real

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** RealtimeXPRanking atualiza ranking via Realtime.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:485`
- **O que falta:** Assinar postgres_changes em salesperson_xp no componente de ranking; corrigir doc.
- **Evidência:** RealtimeXPRanking.tsx ausente: grep -rn RealtimeXPRanking src → 0 (só docs). Única assinatura Realtime em salesperson_xp é src/components/gamification/CelebrationOverlayProvider.tsx:164-179 (detecta level-up, não ranking). Ranking usa view competitive_ranking via useCompetitiveRanking.ts:33 sem postgres_changes (grep postgres_changes em src/components/gamification\|competitive\|src/hooks/gamification → só CelebrationOverlayProvider). salesperson_xp está na publication (realtime.md:75).| cético: Confirmado: grep RealtimeXPRanking em src/ → 0 resultados (só em docs/DOCUMENTACAO_SISTEMA.md:486, componente citado não existe no código).

### F1038 · Resgate de XP ao concluir desafio (xp_claimed)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Progresso de desafio marca completed_at e xp_claimed, creditando xp_reward ao vendedor.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:930-948`
- **O que falta:** Exportar hook de contexto (useXPToast) e chamar showXP no onSuccess dos claims, ou remover o provider morto.
- **Evidência:** Crédito único implementado: claim_daily_challenge_reward (functions/public/claim_daily_challenge_reward___.sql:32-47) marca xp_claimed=true/completed_at com `AND xp_claimed = false`, insere xp_history; claim_weekly idem (migration 20261018190100:99); chamados por src/hooks/gamification/useDailyChallenges.ts:106, useWeeklyChallenges.ts:159, useDailyMissions.ts:93. XPToast não dispara: src/components/gamification/XPToast.tsx exporta só XPToastProvider (:19), nenhum hook useXPToast exportado; grep 'useXPToast\|showXP(' src → 0 fora do arquivo.| cético: Confirmado: src/components/gamification/XPToast.tsx:19 exporta apenas XPToastProvider; grep 'useXPToast\|showXP(' em src/ fora do próprio arquivo → 0 resultados. Mecanismo de crédito único de XP (sync_challenge_progress/claim__) confirmado via chamadores em useDailyChallenges.ts/useWeeklyChallenges.ts/useDailyMissions.ts.

### F3554 · Arena competitiva (/arena-competitiva)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** ArenaCompetitiva.tsx, AppRoutes.tsx:235, arena/ArenaStatusBadge.tsx via useCompetitiveSeasons.ts sobre competitive_seasons (1) e active_power_ups (4).
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:216`
- **O que falta:** Exibir os participantes da temporada e aplicar competitive_seasons.xp_multiplier no cálculo de XP (hoje é só visual).
- **Evidência:** A página real está em /arena: AppRoutes.tsx:807, menu em sidebarMenuData.ts:82,96,141,203,317; /arena-competitiva não existe (grep → 0). SeasonAndPowerUps (ArenaCompetitiva.tsx:236) → useCompetitiveSeasons.ts:10-17 (competitive_seasons, RLS em policies.md:236-237) e :26-31 (active_power_ups). O bloco exibe nome, número, xp_multiplier e fim da temporada (SeasonAndPowerUps.tsx:57-85). Não lista os participantes da temporada, e nenhuma função aplica o xp_multiplier exibido (grep -l competitive_seasons functions/_/_.sql → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4950 · Badges colecionáveis (BadgesGalleryPage)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** BadgesGalleryPage.tsx via useCollectibleBadges.ts sobre collectible_badges/salesperson_badges (0/0); catálogo vazio.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:213`
- **O que falta:** Semear o catálogo collectible_badges e criar a concessão (trigger, RPC ou cron) que grava em salesperson_badges.
- **Evidência:** Rota em AppRoutes.tsx:803-804 e leitura real em useCollectibleBadges.ts:38, :51, :69. Banco real: collectible_badges 0 linhas (stats.md:257) e salesperson_badges 0 (stats.md:317). Ninguém grava em salesperson_badges: grep -rl salesperson_badges nas functions SQL, triggers.md e cron.md do snapshot → 0; grep em supabase/functions → 0; no src só há leituras (useCollectibleBadges.ts, useGamifiedProfile.ts:66).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4951 · Carros / Garagem (RaceArenaGarage, CarCustomizer, RPC unlock_race_item)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** RaceArenaGarage.tsx, CarCustomizer.tsx via useMyRaceCar.ts, useRaceUnlocks.ts; RPC unlock_race_item; race_cars 8, race_unlocks 0.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:185`
- **O que falta:** Fazer unlock_race_item buscar a liga real do usuário em vez do 'bronze' fixo.
- **Evidência:** Rota /race-arena/garage em AppRoutes.tsx:833-838. useRaceUnlocks.ts:41 chama a RPC unlock_race_item (functions.md:369). Mas o corpo no banco fixa `_user_league := 'bronze'` (functions/public/unlock_race_item__1abf80dc56c846de.sql:6). Os itens de prata a diamante do catálogo (raceUnlockCatalog.ts:30-96) sempre retornam league_required. race_unlocks tem 0 linhas (stats.md:309). CarCustomizer fica em src/components/race/CarCustomizer.tsx, e não em garage/ como o doc diz.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4952 · Componente/tela ArenaCompetitiva (2 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** `src/pages/ArenaCompetitiva.tsx:8` → `ArenaCategoryHub.tsx`, rota em `AppRoutes.tsx:235`.| WeeklyRanking é só uma aba em ArenaCompetitiva.
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:195`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:102`
- **O que falta:** Dar ação real ao ImprovementPlan ou removê-lo; criar prêmios configuráveis no ranking semanal; semear as ligas.
- **Evidência:** A rota /arena (AppRoutes.tsx:807) renderiza o hub (ArenaCompetitiva.tsx:239 ArenaCategoryHub). Mas a aba 'Plano 10 Etapas' (ArenaCompetitiva.tsx:93 e :373) mostra ImprovementPlan com passos fixos em array (ImprovementPlan.tsx:27-60) e o botão 'Iniciar Transformação Digital' não tem onClick (ImprovementPlan.tsx:215-217). Prêmios configuráveis no ranking semanal não existem: grep prize\|reward\|prêmio em WeeklyRanking.tsx e useWeeklyRanking.ts → 0. A aba Ligas fica vazia (leagues 0 linhas, stats.md:289).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4953 · Componente/tela DesafiosSemanais (2 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** DesafiosSemanais.tsx, CreateChallengeDialog.tsx via useWeeklyChallenges.ts sobre weekly_challenges/challenge_progress (0/0).| Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:211`, `docs/prod-readiness.md:1006`
- **O que falta:** Listar para gestores os desafios futuros e vencidos, com editar e desativar.
- **Evidência:** Criar e editar persistem (CreateChallengeDialog.tsx:79-84) e desativar também (useWeeklyChallenges.ts:187). A listagem filtra só os desafios vigentes, `.eq('is_active',true).lte('start_date',today).gte('end_date',today)` (useWeeklyChallenges.ts:64-66). Desafios futuros e vencidos nunca aparecem, logo não há editar nem desativar para eles. Banco: weekly_challenges 0 linhas (stats.md:170) e challenge_progress 0 (stats.md:251).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4954 · Race Career & Garage (RaceArenaCareer.tsx, RaceArenaGarage.tsx)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc afirma progressão de nível, conquistas e personalização de carros.
- **Fontes:** `docs/auditoria_enterprise_v5.md:51`
- **O que falta:** Usar a liga real do usuário em unlock_race_item.
- **Evidência:** As duas páginas estão roteadas: AppRoutes.tsx:833-838 (garage) e :840-846 (career). A Carreira lê dados reais (useMyCareer.ts:46, :65; CareerTimeline.tsx:16). A personalização dos carros, que o doc afirma, fica presa ao 'bronze' fixo em unlock_race_item (unlock_race_item__1abf80dc56c846de.sql:6), e os itens de prata a diamante (raceUnlockCatalog.ts:30-96) não desbloqueiam.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4958 · Rota /arena (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Arena de competição semanal.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: BLOQUEADO: RPC `sync_challenge_progress` inexistente em produção (B7); botão 'Entrar na Liga' sem ação real (`LeagueSystem.tsx:184-190`) — correção em #443 \| Rota /arena (AppRoutes.tsx:235) renderiza src/pages/ArenaCompetitiva.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=1 (árvore 8 arq.) \| A rota /arena está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:309-309`, `docs/prod-readiness.md:117`, `docs/estado/01_FRONTEND_ROTAS.md:159-159`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:400-400`
- **O que falta:** Dar ação real ao ImprovementPlan ou removê-lo; semear as ligas.
- **Evidência:** A rota está em AppRoutes.tsx:807 e no menu (sidebarMenuData.ts:82, 141, 317). Os bloqueios citados no doc já foram resolvidos: sync_challenge_progress existe (functions.md:345) e 'Entrar na Liga' tem handler (LeagueSystem.tsx:215). Na mesma rota, porém, a aba ImprovementPlan é conteúdo fixo (ImprovementPlan.tsx:27-60) com botão sem onClick (:215-217). A aba Ligas não funciona: leagues tem 0 linhas (stats.md:289), então o botão nunca aparece e a tela mostra a mensagem de vazio (LeagueSystem.tsx:210-224).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4959 · Rota /competitive-seasons (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Admin de temporadas com XP multiplier e datas.| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| Rota /competitive-seasons (AppRoutes.tsx:245) renderiza src/pages/CompetitiveSeasonsAdmin.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 7 arq.) \| API.md declara a rota `/competitive-seasons` renderizando o componente CompetitiveSeasonsAdmin com acesso "admin ou gestor".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:336-338`, `docs/prod-readiness.md:142`, `docs/estado/01_FRONTEND_ROTAS.md:169-169`, `docs/API.md:410-410`
- **O que falta:** Aplicar o xp_multiplier da temporada ativa nas funções que creditam XP.
- **Evidência:** A rota fica dentro de <Manager> (AppRoutes.tsx:863-868), com menu em sidebarMenuData.ts:318. O CRUD grava em competitive_seasons (CompetitiveSeasonsAdmin.tsx:43-48, :67). O critério pede o multiplier aplicado no XP, e isso não existe: grep -rl competitive_seasons nas functions do snapshot → 0; grep -ci season\|multiplier em add_salesperson_xp, award_sale_xp e award_salesperson_xp → 0; grep em supabase/functions → 0. No front, xp_multiplier só é exibido (CompetitiveSeasonsAdmin.tsx:231).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4960 · Rota /desafios (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Tela de desafios diários e semanais.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: BLOQUEADO: RPC `sync_challenge_progress` inexistente em produção (B7) \| Rota /desafios (AppRoutes.tsx:242) renderiza src/pages/DesafiosSemanais.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=4 useQuery=4 mut=3 (árvore 18 arq.) \| API.md declara a rota `/desafios` renderizando o componente DesafiosSemanais com acesso "autenticado".
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:140-155; docs/FUNCIONALIDADES_SISTEMA.md:482-482; docs/FEATURE_SUMMARY.md:51-51`, `docs/DOCUMENTACAO_SISTEMA.md:916-919`, `docs/prod-readiness.md:155`, `docs/estado/01_FRONTEND_ROTAS.md:166-166`, `docs/API.md:407-407`
- **O que falta:** Pôr rotate-daily-challenges na allowlist de deploy.yml:144 (ou gerar os desafios em SQL) e listar desafios futuros e vencidos para gestão.
- **Evidência:** /desafios está em AppRoutes.tsx:856 e no menu (sidebarMenuData.ts:158, 231); /desafios-diarios em AppRoutes.tsx:858. A RPC sync_challenge_progress existe (functions.md:345) e roda no cron 76 (cron.md:39). A geração dos diários depende do cron 46, que chama trigger_internal_edge_job('rotate-daily-challenges') (cron.md:35); a edge existe em supabase/functions/rotate-daily-challenges mas está fora da allowlist (grep rotate na linha 144 de .github/workflows/deploy.yml → 0). daily_challenges tem 0 linhas (stats.md:190). Os semanais só são listados se estiverem vigentes (useWeeklyChallenges.ts:64-66) e também estão em 0 (stats.md:170).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3556 · Rota /desafios-diarios (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Histórico de desafios diários.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions rotate-daily-challenges. Status no doc: BLOQUEADO: edge rotate-daily-challenges indisponível; RPC `sync_challenge_progress` inexistente em produção (B7) \| Rota /desafios-diarios (AppRoutes.tsx:243) renderiza src/pages/HistoricoDesafiosDiarios.tsx; sem role explícito (só autenticação global). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=3 useQuery=3 mut=2 (árvore 11 arq.) \| NÃO INICIADO (20/20): rota /desafios-diarios existe mas sem link/menu; só mapas de título/prefetch. \| API.md declara a rota `/desafios-diari…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:321-321`, `docs/DOCUMENTACAO_SISTEMA.md:923-926`, `docs/prod-readiness.md:156`, `docs/estado/01_FRONTEND_ROTAS.md:167-167`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/API.md:408-408`
- **O que falta:** Colocar rotate-daily-challenges na allowlist de deploy.yml:144 (o cron e a página dependem dela) e adicionar entrada no menu (sidebarMenuData.ts) para /desafios-diarios.
- **Evidência:** rota /desafios-diarios → src/pages/HistoricoDesafiosDiarios.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: A rota existe: AppRoutes.tsx:858-859 (path='/desafios-diarios' → HistoricoDesafiosDiarios) e lazyPages.ts:246-247. Não há link em nenhum lugar: grep -rn 'desafios-diarios' src → só AppRoutes.tsx:858, e nada em sidebarMenuData.ts. A página chama supabase.functions.invoke('rotate-daily-challenges') (HistoricoDesafiosDiarios.tsx:83; também DailyChallengesCard.tsx:58). Essa function existe no repo (supabase/functions/rotate-daily-challenges), mas está fora da allowlist ACTIVE de deploy.yml:144 (grep → 0), então não roda em produção. O cron 46 'rotate-daily-challenges-daily' (cron.md:35) mostra succeeded (cron-runs.md:254-260), mas isso só indica que o http_post foi enfileirado. A afirmação do doc 'sync_challenge_progress inexistente' é fal…

### F4961 · Rota /gamificacao/badges (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK| Rota /gamificacao/badges (AppRoutes.tsx:233) renderiza src/pages/BadgesGalleryPage.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=0 (árvore 11 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| Doc lista /gamificacao/badges entre os itens de FUNCIONALIDADES_SEM_UI resolvidos com página ou consumidor real. \| API.md declara a rota `/gamificacao/badges` renderizando o componente BadgesGalleryPage com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:176`, `docs/estado/01_FRONTEND_ROTAS.md:157-157`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:206`, `docs/API.md:398-398`
- **O que falta:** Semear o catálogo e criar a concessão de badges.
- **Evidência:** A rota está em AppRoutes.tsx:803-804 e no menu, e a leitura é real (useCollectibleBadges.ts:38-69). Mas o catálogo collectible_badges está vazio (stats.md:257), salesperson_badges tem 0 linhas (stats.md:317) e nada concede badges (grep salesperson_badges em functions/triggers/cron do snapshot e em supabase/functions → 0). A tela abre sempre vazia e não há mutação na árvore.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3557 · Rota /perfil-gamer (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK| Rota /perfil-gamer (AppRoutes.tsx:234) renderiza src/pages/GamifiedProfilePage.tsx; sem role explícito (só autenticação global). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=2 useQuery=2 mut=0 (árvore 12 arq.) \| NÃO INICIADO (20/20): rota /perfil-gamer existe mas sem link/menu; só mapas de título/prefetch. \| Doc lista /perfil-gamer entre os itens de FUNCIONALIDADES_SEM_UI resolvidos com página ou consumidor real. \| API.md declara a rota `/perfil-gamer` renderizando o componente GamifiedProfilePage com acesso "autenticado". \| Doc: sem link. \| Falta …
- **Fontes:** `docs/prod-readiness.md:200`, `docs/estado/01_FRONTEND_ROTAS.md:158-158`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:206`, `docs/API.md:399-399`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:155-155` e mais 1
- **O que falta:** Entrada de menu ou link para /perfil-gamer (sidebarMenuData.ts ou perfil). Mecanismo que conceda badges (insert em salesperson_badges); hoje a seção de badges fica sempre vazia.
- **Evidência:** rota /perfil-gamer → src/pages/GamifiedProfilePage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota existe: src/routes/AppRoutes.tsx:806 (/perfil-gamer → GamifiedProfilePage; lazyPages.ts:231). Nenhum link ou menu: `grep -rn "perfil-gamer" src` → 1 resultado só (AppRoutes.tsx:806); sidebarMenuData.ts não tem a entrada. A página lê dado real via useGamifiedProfile (GamifiedProfilePage.tsx:15, com loading na :17). Porém a seção de badges lê salesperson_badges (useGamifiedProfile.ts:66), que tem 0 linhas (stats.md:317), e nenhum código ou função SQL grava nessa tabela: `grep -rn salesperson_badges src supabase/functions \| grep -i insert` → 0 resultados.

### F4963 · Rota /race-arena (9 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** RaceArenaView.tsx:78, AppRoutes.tsx:237 via useRaceLeaderboard.ts sobre race_leaderboard_view (16); nenhum acesso registrado.| Superior. \| Corrida ao vivo, ligas, temporadas, torneios, apostas, modo TV e espectador. \| Rota /race-arena testada no smoke Playwright (HTTP 200, 0 erros reais). \| Hub renderiza cards. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions next-best-action. Status no doc: OK \| Rota /race-arena (AppRoutes.tsx:236) renderiza src/pages/RaceArenaHub.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=9 useQuery=8 mut=5 (árvore 26 …
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:183`, `docs/benchmark/RAMPER_2026-07.md:153`, `docs/benchmark/RAMPER_2026-07.md:177`, `docs/reports/QA_ONDA_L_FINAL.md:47-47`, `docs/reports/race-arena-test-report.md:76-76`, `docs/prod-readiness.md:208` e mais 3
- **O que falta:** Tornar o modo espectador funcional para anon (RPC ou view com campos públicos e link expirável) e criar quem gera esse link.
- **Evidência:** O hub está ligado: rota /race-arena com RaceTransitionWrapper → RaceArenaHub (AppRoutes.tsx:808-814); next-best-action é chamada em useNextBestAction.ts:42 e está na allowlist (deploy.yml:144). A afirmação 'TV/espectador funcionais' falha: o espectador é público (AppRoutes.tsx:235) e lê race_spectator_view, que é security_invoker (views.md:579-586) sobre race_leaderboard_view (views.md:439-446). race_cars, race_seasons e salespeople só têm policy para authenticated (tables/public/race_cars.md:96-102, race_seasons.md:81-87, salespeople.md:208-224), então anon recebe 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3562 · Rota /race-arena/spectator/:id com entrada no menu

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO (20/20): rota /race-arena/spectator/:id existe mas sem link/menu; só mapas de título/prefetch.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`
- **O que falta:** Entrada de menu, AdminQuickLinks ou botão que leve a /race-arena/spectator/<seasonId>, como pede o critério. Também não foi verificado se o anon consegue ler a view security_invoker numa rota pública.
- **Evidência:** A rota existe como /race-arena/spectator/:seasonId, pública, em AppRoutes.tsx:235. RaceSpectator.tsx:33 lê race_spectator_view, que existe no banco (views.md:579). Não há menu nem link: além da rota, o único uso de 'spectator' é o mapa de voltar em useBackNavigation.ts:16 (grep -rn spectator src → só esses usos e types.ts).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4964 · Rota /race-arena/spectator/:seasonId (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** A rota espectador não tem produtor de link encontrado e pode expor IDs, nomes, avatares, vendas e progresso conforme grants divergentes.| Rota registrada em AppRoutes.tsx com acesso "publica", GET em produção 200. Status no doc: OK \| Rota /race-arena/spectator/:seasonId (AppRoutes.tsx:95) renderiza src/pages/RaceSpectator.tsx; sem role explícito (só autenticação global). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=1 useQuery=0 mut=0 (árvore 4 arq.) \| A rota /race-arena/spectator/:seasonId está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado)…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:249-249`, `docs/prod-readiness.md:213`, `docs/estado/01_FRONTEND_ROTAS.md:44-44`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:284-284`
- **O que falta:** Criar o gerador de link seguro e expirável, expor os campos públicos a anon (RPC ou view definer restrita), tratar o erro e testar como anon.
- **Evidência:** A rota pública está registrada (AppRoutes.tsx:235). Nada gera o link: grep 'spectator/' em src (sem testes) → só AppRoutes.tsx:235. RaceSpectator.tsx:32-38 consulta race_spectator_view, que é security_invoker sobre tabelas com SELECT só para authenticated (views.md:584-586; race_cars.md:96-102), então anon vê lista vazia. O erro é descartado: só `data` é desestruturado (RaceSpectator.tsx:32), sem estado de erro.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4965 · Rota /race-arena/tv (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO: AppRoutes.tsx:251-255 ProtectedRoute sem requiredRole.| AppRoutes.tsx:92 e :95 registram rotas sobre race_spectator_view (16); zero acesso. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions race-commentary, start-race-season. Status no doc: OK \| Rota /race-arena/tv (AppRoutes.tsx:92) renderiza src/pages/RaceArenaTV.tsx; role: autenticado (explícito). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=5 useQuery=3 mut=1 (árvore 7 arq.) \| Modo TV alterna a cada 30s; top 5 + pista cabem em 1920×1080. \| NÃO INICIADO (20/20): rota /race-arena/tv existe mas sem link/menu; só mapas de tí…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:58`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:199`, `docs/prod-readiness.md:214`, `docs/estado/01_FRONTEND_ROTAS.md:43-43`, `docs/reports/race-arena-test-report.md:79-84`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52` e mais 1
- **O que falta:** ponto de entrada na UI: link/botão/menu (sidebar, AdminQuickLinks ou dashboard) navegando até /race-arena/tv — hoje a tela só é alcançável digitando a URL direto; sem isso não há 'entrada na UI' exigida pela definição de pronto do AGENTS.md.
- **Evidência:** src/routes/AppRoutes.tsx:224-231 registra a rota /race-arena/tv dentro de <ProtectedRoute> renderizando RaceArenaTV; src/routes/lazyPages.ts:240 importa a página real; src/pages/RaceArenaTV.tsx:5-9 usa hooks reais (useRaceSeasonByRole, useRaceLeaderboard, useRaceEvents, useRaceCommentary) — não é mock/stub. Porém `grep -rn 'race-arena' src/` mostra que a única ocorrência de 'race-arena/tv' fora da própria rota/página é a telemetria interna (RaceArenaTV.tsx:111, useRaceViewTelemetry); `grep -n "race-arena\\|tv" src/components/admin/AdminQuickLinks.tsx` → 0 resultados; src/components/layout/sidebar/sidebarMenuData.ts só lista '/race-arena' (hub) e '/admin/race-arena' (linhas 83, 97, 105, 355), nunca '/race-arena/tv'. Não há nenhum Link/NavLink/botão em src/ apontando para /race-arena/tv.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1044 · UI useSalesStreaks: página dedicada com calendário de streaks e recordes

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta página dedicada com calendário de streaks e recordes para useSalesStreaks (UI atual: badge).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:46`
- **O que falta:** Criar página/rota de streaks com calendário e recordes, registrar em AppRoutes e menu.
- **Evidência:** useSalesStreaks consumido por src/components/competitive/StreakTracker.tsx:44 (montado em ArenaCompetitiva.tsx:314), StreakIndicator.tsx:15 e CompetitiveTVDashboard.tsx:40. Sem página dedicada: grep -i streak em src/routes/AppRoutes.tsx, lazyPages.ts e sidebarMenuData.ts → 0; find src/pages -iname '_streak_' → 0; sem calendário/recordes.| cético: Confirmado: grep -i streak em src/routes/AppRoutes.tsx, lazyPages.ts e sidebarMenuData.ts → 0 resultados; find src/pages -iname '_streak_' → 0 resultados. Apenas consumidores em componentes (StreakTracker, StreakIndicator, CompetitiveTVDashboard), sem página/rota dedicada.

### F1047 · Etapa 59 do plano: Resolver privacidade da rota espectador

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Definir campos públicos, pseudonimização e grants; criar produtor de link seguro/expirável. Saída esperada: teste anon e privacy review. Gate: decisão de negócio/RLS.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:730-730`
- **O que falta:** Decidir quais campos ficam públicos (pseudonimizar salesperson_name e total_sales), criar view agregada com policy anon explícita ou revogar o anon, criar gerador de link expirável (tabela de token mais validação), teste anon em tests/e2e e privacy review registrada.
- **Evidência:** Rota pública registrada: src/routes/AppRoutes.tsx:234-235 (`/race-arena/spectator/:seasonId` sem ProtectedRoute). Página lê `race_spectator_view` com o client padrão: src/pages/RaceSpectator.tsx:32-37. No banco real a view é security_invoker=true (snapshot supabase/views.md:579-586) e as tabelas base só têm policy SELECT para `authenticated` (tables/public/race_cars.md:100-104 `view_race_cars` roles=authenticated; race_seasons.md `view_race_seasons` roles=authenticated; sales.md policies USING is_admin_or_manager()) — anon recebe lista vazia, então a privacidade está mitigada de fato, mas a página pública não mostra nada a visitantes. Campos continuam nominais (salesperson_name, total_sales) sem pseudonimização; GRANT SELECT a anon permanece (grants.md:861). Produtor de link seguro/expirável: ausente — `grep -rn -i spectator src/components src/pages src/hooks` → só RaceSpectator.tsx/use…

### F1050 · Policies da roleta permitem escrita própria sem validar prêmio

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** As policies não validam o prêmio e permitem escrita própria, viabilizando prêmio fabricável, repetição de giro e lost update.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:190-193`
- **O que falta:** Executar DROP POLICY "Insert own spins" ON public.prize_wheel_spins e DROP POLICY "Own spins manage" ON public.available_spins no banco oficial, opcionalmente REVOKE INSERT/UPDATE/DELETE de anon e authenticated, versionar como migration nova e re-snapshotar.
- **Evidência:** RPC server-side existe no banco real e é a usada pelo front: snapshot supabase/functions.md:342 (`public.spin_prize_wheel(p_request_id uuid)`, SECURITY DEFINER, grant authenticated/service_role), corpo functions/public/spin_prize_wheel__4e5baeb66e28f689.sql:17-18 (exige auth.uid()), :67-69 (`FROM available_spins ... FOR UPDATE`), :36-38 e :81-83 (releitura idempotente por request_id); src/hooks/gamification/usePrizeWheel.ts:77-79 chama `supabase.rpc('spin_prize_wheel', { p_request_id })` e valida o prêmio retornado (:82-92). PORÉM a escrita direta NÃO foi revogada no banco real: tables/public/prize_wheel_spins.md:48-56 ainda tem policy `Insert own spins` (INSERT, authenticated, WITH CHECK salesperson_id = get_current_salesperson_id()) e tables/public/available_spins.md:44-52 ainda tem `Own spins manage` (ALL, authenticated) — exatamente as policies que supabase/migrations/20260830000001…

### F1051 · race_spectator_view sem GRANT SELECT a anon

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** GRANT SELECT TO anon em race_spectator_view expõe salesperson_name/total_sales a não autenticados.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:141-145`
- **O que falta:** REVOKE ALL ON public.race_spectator_view FROM anon, ou view pseudonimizada com policy anon explícita. Versionar em supabase/migrations/ e ajustar o teste de contrato da linha 22.
- **Evidência:** GRANT a anon ainda existe no banco real: snapshot supabase/grants.md:861 (`public.race_spectator_view| anon \| DELETE, INSERT, REFERENCES, SELECT, TRIGGER, UPDATE`), origem supabase/migrations/20260419103919_9e3ce9fd-938b-4ce8-b42f-3a35d50545f2.sql:22. Mitigação real: a view é security_invoker=true (views.md:579-586) e depende de race_leaderboard_view (também security_invoker, views.md:439-447) cujas tabelas base só têm policies para `authenticated` (race_cars.md:100-104, race_seasons.md `view_race_seasons`) — anon obtém zero linhas, sem vazamento. Dados não são anonimizados (view projeta salesperson_name, total_sales — views.md:591-606). \| cético: Confirmo: snapshot supabase/grants.md:861 mantém anon com SELECT (e DML) em race_spectator_view. O vazamento é mitigado de fato, porque as tabelas base têm SELECT só para authenticated (tables/public/race_seasons.md:81-87, tables/public/race…

### F4995 · Tabela public.feed_comments com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela feed_comments existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:597`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_feed_comments_updated_at (public.update_updated_at_column) em public.feed_comments, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/feed_comments.md:7 RLS habilitado=sim; :9 policies=4 (primeira policy em :46) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/feed_comments.md → 0 resultados; e nenhum trigger update_feed_comments_updated_at em triggers.md (grep 'update_feed_comments_updated_at' triggers.md → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'created_at/updated_at NOT NULL DEFAULT now() em toda tabela'; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4996 · Tabela public.feed_reactions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela feed_reactions existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:598`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_feed_reactions_updated_at (public.update_updated_at_column) em public.feed_reactions, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/feed_reactions.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :48) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/feed_reactions.md → 0 resultados; e nenhum trigger update_feed_reactions_updated_at em triggers.md (grep 'update_feed_reactions_updated_at' triggers.md → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'created_at/updated_at NOT NULL DEFAULT now() em toda tabela'; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4997 · Tabela public.kudos com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela kudos existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:625`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_kudos_updated_at (public.update_updated_at_column) em public.kudos, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/kudos.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :48) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/kudos.md → 0 resultados; e nenhum trigger update_kudos_updated_at em triggers.md (grep 'update_kudos_updated_at' triggers.md → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'created_at/updated_at NOT NULL DEFAULT now() em toda tabela'; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4999 · Tabela public.league_history com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela league_history existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:637`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_league_history_updated_at (public.update_updated_at_column) em public.league_history, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/league_history.md:7 RLS habilitado=sim; :9 policies=1 (primeira policy em :50) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/league_history.md → 0 resultados; e nenhum trigger update_league_history_updated_at em triggers.md (grep 'update_league_history_updated_at' triggers.md → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'created_at/updated_at NOT NULL DEFAULT now() em toda tabela'; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5000 · Tabela public.leagues com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela leagues existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:639`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_leagues_updated_at (public.update_updated_at_column) em public.leagues, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/leagues.md:7 RLS habilitado=sim; :9 policies=1 (primeira policy em :55) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/leagues.md → 0 resultados; e nenhum trigger update_leagues_updated_at em triggers.md (grep 'update_leagues_updated_at' triggers.md → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'created_at/updated_at NOT NULL DEFAULT now() em toda tabela'; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5001 · Tabela public.mood_entries com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela mood_entries existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:647`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_mood_entries_updated_at (public.update_updated_at_column) em public.mood_entries, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/mood_entries.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :46) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/mood_entries.md → 0 resultados; e nenhum trigger update_mood_entries_updated_at em triggers.md (grep 'update_mood_entries_updated_at' triggers.md → 0; o único trigger da tabela é check_mood_value, triggers.md:184). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5004 · Tabela public.race_daily_snapshots com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_daily_snapshots existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:708`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_daily_snapshots_updated_at (public.update_updated_at_column) em public.race_daily_snapshots, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_daily_snapshots.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :52) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_daily_snapshots.md → 0 resultados; e nenhum trigger update_race_daily_snapshots_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5005 · Tabela public.race_overlay_telemetry com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_overlay_telemetry existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:710`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_overlay_telemetry_updated_at (public.update_updated_at_column) em public.race_overlay_telemetry, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_overlay_telemetry.md:7 RLS habilitado=sim; :9 policies=4 (primeira policy em :47) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_overlay_telemetry.md → 0 resultados; e nenhum trigger update_race_overlay_telemetry_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5006 · Tabela public.race_reactions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_reactions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:712`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_reactions_updated_at (public.update_updated_at_column) em public.race_reactions, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_reactions.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :46) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_reactions.md → 0 resultados; e nenhum trigger update_race_reactions_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'em toda tabela'; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5008 · Tabela public.race_scoring_rules com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_scoring_rules existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:714`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_scoring_rules_updated_at (public.update_updated_at_column) em public.race_scoring_rules, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_scoring_rules.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :52) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_scoring_rules.md → 0 resultados; e nenhum trigger update_race_scoring_rules_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5010 · Tabela public.race_team_members com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_team_members existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:716`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_team_members_updated_at (public.update_updated_at_column) em public.race_team_members, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_team_members.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :48) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_team_members.md → 0 resultados; e nenhum trigger update_race_team_members_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5012 · Tabela public.race_unlocks com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_unlocks existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:718`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_unlocks_updated_at (public.update_updated_at_column) em public.race_unlocks, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_unlocks.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :44) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_unlocks.md → 0 resultados; e nenhum trigger update_race_unlocks_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'em toda tabela'; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5013 · Tabela public.race_user_daily_checkins com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela race_user_daily_checkins existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:719`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_race_user_daily_checkins_updated_at (public.update_updated_at_column) em public.race_user_daily_checkins, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/race_user_daily_checkins.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :50) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/race_user_daily_checkins.md → 0 resultados; e nenhum trigger update_race_user_daily_checkins_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13 'em toda tabela'; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5015 · Tabela public.rank_change_notifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela rank_change_notifications existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:721`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_rank_change_notifications_updated_at (public.update_updated_at_column) em public.rank_change_notifications, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/rank_change_notifications.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :49) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/rank_change_notifications.md → 0 resultados; e nenhum trigger update_rank_change_notifications_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5016 · Tabela public.ranking_notifications com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela ranking_notifications existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:722`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_ranking_notifications_updated_at (public.update_updated_at_column) em public.ranking_notifications, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/ranking_notifications.md:7 RLS habilitado=sim; :9 policies=4 (primeira policy em :53) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/ranking_notifications.md → 0 resultados; e nenhum trigger update_ranking_notifications_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5017 · Tabela public.sales_battles com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sales_battles existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:734`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_sales_battles_updated_at (public.update_updated_at_column) em public.sales_battles, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/sales_battles.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :60) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/sales_battles.md → 0 resultados; e nenhum trigger update_sales_battles_updated_at em triggers.md (grep → 0; o único trigger é tr_notify_battle_victory, triggers.md:293). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5019 · Tabela public.salesperson_badges com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela salesperson_badges existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:740`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_salesperson_badges_updated_at (public.update_updated_at_column) em public.salesperson_badges, via DDL e arquivo em supabase/migrations/. Além disso, a policy INSERT 'System can insert badges' (tables/public/salesperson_badges.md:58-66, WITH CHECK salesperson_id = get_current_salesperson_id()) permite ao próprio vendedor se autoatribuir badges pelo cliente.
- **Evidência:** snapshot supabase/tables/public/salesperson_badges.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :48) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/salesperson_badges.md → 0 resultados; e nenhum trigger update_salesperson_badges_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5021 · Tabela public.squad_members com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela squad_members existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:774`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_squad_members_updated_at (public.update_updated_at_column) em public.squad_members, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/squad_members.md:7 RLS habilitado=sim; :9 policies=2 (primeira policy em :43) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/squad_members.md → 0 resultados; e nenhum trigger update_squad_members_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5023 · Tabela public.tournament_matches com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela tournament_matches existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:797`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_tournament_matches_updated_at (public.update_updated_at_column) em public.tournament_matches, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/tournament_matches.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :59) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/tournament_matches.md → 0 resultados; e nenhum trigger update_tournament_matches_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5024 · Tabela public.tournament_participants com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela tournament_participants existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:798`
- **O que falta:** Coluna updated_at timestamptz NOT NULL DEFAULT now() + trigger update_tournament_participants_updated_at (public.update_updated_at_column) em public.tournament_participants, via DDL e arquivo em supabase/migrations/.
- **Evidência:** snapshot supabase/tables/public/tournament_participants.md:7 RLS habilitado=sim; :9 policies=3 (primeira policy em :51) — RLS e policies confirmados. Porém a coluna updated_at não existe: ausente: grep -c 'updated_at' tables/public/tournament_participants.md → 0 resultados; e nenhum trigger update_tournament_participants_updated_at em triggers.md (grep → 0). O criterio_verificacao do item exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:12-13; :33-40 trigger obrigatório; AGENTS.md §7 'RLS + updated_at obrigatórios').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5025 · Tabela public.tournaments com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela tournaments existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:799`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() + trigger update_tournaments_updated_at (migration).
- **Evidência:** tables.md:365 (RLS sim, 3 policies); tables/public/tournaments.md sem coluna updated_at (grep '`updated_at`' → 0) e Triggers '_nenhum_' (:95-97); tabela mutável: src/components/competitive/TournamentBrackets.tsx faz .update({status:'active',current_round:1}); docs/SCHEMA_CONVENTIONS.md:12-13 e :33-41 exigem updated_at + trigger.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5026 · Tabela public.webauthn_challenges com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela webauthn_challenges existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:814`
- **O que falta:** Coluna updated_at (ou exceção registrada em SCHEMA_CONVENTIONS para tabela efêmera sem UPDATE).
- **Evidência:** tables.md:380 (RLS sim, 3 policies); tables/public/webauthn_challenges.md sem updated_at (grep → 0), Triggers '_nenhum_' (:79-81); criterio exige updated_at conforme docs/SCHEMA_CONVENTIONS.md:12-13 ('em toda tabela').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5028 · Tabela public.weekly_matchups com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela weekly_matchups existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:824`
- **O que falta:** Coluna updated_at + trigger update_updated_at_column em public.weekly_matchups.
- **Evidência:** tables.md:392 (RLS sim, 2 policies); tables/public/weekly_matchups.md sem updated_at (grep → 0), única trigger tr_check_battle_achievements (triggers.md:384); tabela mutável: functions/public/resolve_weekly_matchups__12ae32cb1ec02d01.sql:36 'UPDATE public.weekly_matchups'; docs/SCHEMA_CONVENTIONS.md:33-41.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5029 · Tabela public.xp_adjustments com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela xp_adjustments existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:845`
- **O que falta:** Coluna updated_at (ou exceção registrada para tabela append-only).
- **Evidência:** tables.md:413 (RLS sim, 2 policies); tables/public/xp_adjustments.md sem updated_at (grep → 0), Triggers '_nenhum_' (:70-72); criterio exige updated_at (docs/SCHEMA_CONVENTIONS.md:12-13).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5033 · Service/lib salesRealtimeUtils (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Os dois pontos engolem o erro quando a RPC não existe.| salesRealtimeUtils: utilities de realtime de vendas; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/prod-readiness.md:1015`, `docs/FUNCIONALIDADES_SEM_UI.md:118`
- **O que falta:** Ler {error} do RPC em useDailyChallenges.ts:58-68 e reportar via errorTracking; trocar console.error de salesRealtimeUtils.ts:130 por errorTracking.
- **Evidência:** Não é órfão: src/hooks/sales/useSalesRealtime.ts:12,109 importa e chama awardSaleXP. Mas o erro continua engolido: src/hooks/gamification/useDailyChallenges.ts:58-68 faz rpc('sync_challenge_progress').then(()=>undefined,()=>undefined) sem ler {error}; src/hooks/salesRealtimeUtils.ts:129-131 só console.error e return null (sem errorTracking/toast).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1054 · Carros para todos os vendedores na corrida

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Faltam carros para 10 de 18 vendedores.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:227-231`
- **O que falta:** Backfill de carro para todo salespeople.is_active=true sem linha em race_cars (todos os papéis), trigger AFTER INSERT em salespeople ou ajuste em start-race-season para cobrir todos os ativos e checar o erro do insert. Versionar em supabase/migrations/.
- **Evidência:** Banco real: snapshot supabase/stats.md:157 → public.race_cars com 8 linhas; stats.md:60 → public.salespeople ~20 linhas (contagem de ativos não consta no snapshot). Não há provisionamento automático de carro: `grep -rl 'INSERT INTO public.race_cars\|INSERT INTO race_cars' snapshot/functions/` → 0; triggers em race_cars são só updated_at/guard (tables/public/race_cars.md:110-113). Único caminho é o próprio vendedor criar na Garagem: src/hooks/race/useMyRaceCar.ts:57-66 (`upsert` em race_cars, policy `insert_own_car` race_cars.md:74-82).| cético: Mantenho PARCIAL, mas corrijo a evidência do verificador ('único caminho é a Garagem'). Existe provisionamento em lote: supabase/functions/start-race-season/index.ts:114-143 busca salespeople is_active=true com role in [role_type,'hybrid'] e insere race_cars para quem não tem carro. A edge é chamada por src/hooks/race/useStartRaceSeason.ts:24 e e…

### F5035 · Chaveamento eliminatório de torneio (tournament_participants.is_eliminated, eliminated_in_round, final_position; tournaments.bracket_type)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas (mig/20260317215431:3) nunca implementadas; CHECK bracket_type (single/double_elimination) com valores mortos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:213,229`
- **O que falta:** RPC/cron que encerre rodada, grave is_eliminated/eliminated_in_round/final_position e gere próxima rodada; seleção de bracket_type na UI (ou remover double_elimination).
- **Evidência:** Colunas existem (tables/public/tournament_participants.md; tournaments.md bracket_type), mas nenhum escritor: grep -rnE 'is_eliminated\|eliminated_in_round\|final_position\|bracket_type' src supabase/functions (sem types.ts) → 0; grep nas functions SQL do snapshot → 0. TournamentBrackets.tsx só insere tournaments/participants/matches da rodada 1 e ativa; cron.md sem job de torneio; tournaments/tournament_participants 0 linhas (stats.md:403,328).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5039 · Colunas integralmente nulas em sales_battles: created_by, winner_id

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia sales_battles: created_by, winner_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** RPC/cron que, em ends_at, marque status='completed' e grave winner_id (maior current_score de battle_participants).
- **Evidência:** created_by tem produtor: src/components/competitive/CreateBattleDialog.tsx:133. winner_id não: updateBattle em src/hooks/sales/useSalesBattles.ts:126-141 só aceita title/battle_type/metric/ends_at/xp_reward; o outro update (:157) só status 'cancelled'; grep -il 'update public.sales_battles' functions/_/_.sql → 0; cron.md sem job de batalha. Ramo de functions/public/auto_victory_post__12ae32cb1ec02d01.sql:22-23 (completed + winner_id) nunca dispara.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1056 · Migration 20260830000001_secure_prize_wheel_spins aplicada

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Migration que protege giros da roda de prêmios aplicada e registrada no ledger.
- **Fontes:** `docs/execucao/HARDENING_CANONICO_2026-08-31.md:105,140-152`
- **O que falta:** Reaplicar os dois DROP POLICY via MCP db_query, versionar como migration nova e confirmar no snapshot que prize_wheel_spins fica só com 'Own or admin can view spins'.
- **Evidência:** Arquivo existe (supabase/migrations/20260830000001_secure_prize_wheel_spins.sql, 193 linhas) e versão consta no ledger do banco real (snapshot supabase/migrations.md:597). Efeitos presentes em produção: RPC `spin_prize_wheel(uuid)` (functions.md:342), coluna request_id (verificada por supabase/tests/canonical_post_migration_assertions.sql:105-110) e front usando a RPC (src/hooks/gamification/usePrizeWheel.ts:77). Efeito AUSENTE em produção: os `DROP POLICY` da migration (:192 `Insert own spins`, :193 `Own spins manage`) não refletem no banco — as policies continuam em tables/public/prize_wheel_spins.md:48 e tables/public/available_spins.md:44.| cético: Confirmo. A versão está no ledger (snapshot migrations.md:597) e a cópia no ledger contém os DROP POLICY (snapshot migrations/20260830000001_20260830000001_secure_prize_wheel_spins.sql:192-193). Mesmo assim as policies existem hoje em tab…

### F1057 · Migration de roleta preparada localmente (transacional, lock, idempotência) aguardando reconciliação

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc: migration nova de roleta preparada e não aplicada remotamente; ONDA 1 confirma roleta com auth, lock, idempotência por request e bloqueio de escrita direta.
- **Fontes:** `docs/auditoria/RECONCILIACAO_MIGRATIONS_2026-08-26.md:108-109`
- **O que falta:** Remover em produção as policies 'Insert own spins' (prize_wheel_spins) e 'Own spins manage' (available_spins) e revogar o DML direto de anon/authenticated nessas tabelas, deixando a RPC spin_prize_wheel como única porta de escrita; registrar a DDL em supabase/migrations/ e reconferir o snapshot.
- **Evidência:** Migration supabase/migrations/20260830000001_secure_prize_wheel_spins.sql existe e está no ledger do banco real (contexto/docs/contexto/supabase/migrations.md:597). RPC em produção com lock e idempotência: functions/public/spin_prize_wheel__4e5baeb66e28f689.sql:22 (request_id obrigatório), :38 e :83 (releitura por request_id), :69 (FOR UPDATE); chamador real em src/hooks/gamification/usePrizeWheel.ts:77. Porém o bloqueio de escrita direta, que a descrição do item inclui, não vale em produção: a migration faz DROP POLICY 'Insert own spins' e 'Own spins manage' (20260830000001_secure_prize_wheel_spins.sql:190-193), mas o snapshot ainda mostra 'Own spins manage' (ALL, authenticated, USING salesperson_id = get_current_salesperson_id()) em tables/public/available_spins.md:44-52 e 'Insert own spins' (INSERT, authenticated) em tables/public/prize_wheel_spins.md:48-54. O vendedor ainda consegue…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3564 · Power-ups ativos

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Power-ups aplicáveis na arena.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:314-314`
- **O que falta:** Aplicar o efeito do power-up (turbo, multiplicador) no cálculo de race_leaderboard_view ou de race_cars, e definir o processo que gera race_powerups e active_power_ups.
- **Evidência:** Os power-ups existem com outro nome: public.race_powerups com RLS (tables.md:277) e public.active_power_ups com RLS (tables.md:15). A coleta passa pela edge collect-race-powerup, que está no ACTIVE de deploy.yml:144, é chamada em useRacePowerups.ts:69 e atualiza race_powerups (collect-race-powerup/index.ts:112). O front lê active_power_ups em useCompetitiveSeasons.ts:26. Mas race_leaderboard_view depende só de activities, race_cars, race_scoring_rules, race_seasons, sales e salespeople (views.md:446): o power-up não altera o placar. race_powerups tem 0 linhas (stats.md:214).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5041 · Tabela achievements (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** achievements 4 linhas com created_at idêntico (seed).| Doc lista a tabela `achievements` (conquistas de vendedores) com RLS: Auth read/insert. \| Censo count(*) real em 2026-08-16: 4 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:55`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:121-121`
- **O que falta:** updated_at + trigger (ou exceção append-only documentada); confirmar conquistas orgânicas além das 4 do seed.
- **Evidência:** RLS sim, 2 policies; escritores existem: src/hooks/gamification/useAchievements.ts:199,228,253 (useRecordAchievement, usado em src/hooks/useCelebration.ts:3,9) e private.award_achievement_if_not_exists. Porém tables/public/achievements.md sem updated_at (grep → 0) e Triggers '_nenhum_' (:70-72), exigido pelo criterio; 4 linhas (stats.md:78), mesma contagem do seed, sem prova de dado orgânico.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5042 · Tabela active_power_ups (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `admin` (tipo "is_active BOOLEAN") em `active_power_ups`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "is_active BOOLEAN" não é tipo SQL).| O dicionário lista a coluna `double_points` (tipo "multiplier NUMERIC") em `active_power_ups`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "multiplier NUMERIC" não é tipo SQL). \| Catálogo double_points, streak_shield, xp_boost; não uso. \| Censo count(*) real em 2026-08-16: 4 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DATA_DICTIONARY.md:551`, `docs/DATA_DICTIONARY.md:547`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:56`, `docs/estado/11_DADOS_BANCO.md:122-122`
- **O que falta:** Aplicar multiplier de power-ups ativos no crédito de XP (add_salesperson_xp/award_sale_xp); corrigir docs/DATA_DICTIONARY.md:547,551.
- **Evidência:** Catálogo lido e exibido (src/components/competitive/SeasonAndPowerUps.tsx:169 pu.multiplier). Só spin_prize_wheel referencia active_power_ups (grep -l nas functions SQL → 1 arquivo); nenhuma rotina de XP aplica multiplier; '2x XP 1h' em src/hooks/gamification/usePrizeWheel.ts:26 é só visual; colunas admin/double_points do dicionário não existem (tables/public/active_power_ups.md). 4 linhas (stats.md:103) = seed; sem updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5044 · Tabela competitive_seasons (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `completed` (tipo "xp_multiplier NUMERIC") em `competitive_seasons`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "xp_multiplier NUMERIC" não é tipo SQL).| competitive_seasons 1 linha de 2026-08-14. \| Censo count(*) real em 2026-08-16: 1 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DATA_DICTIONARY.md:2055`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:58`, `docs/estado/11_DADOS_BANCO.md:139-139`
- **O que falta:** Aplicar xp_multiplier da temporada ativa no XP; job de encerramento/transição de status; updated_at; corrigir docs/DATA_DICTIONARY.md:2055.
- **Evidência:** CRUD admin com rota (src/routes/AppRoutes.tsx:864-868 CompetitiveSeasonsAdmin) e menu (src/components/layout/sidebar/sidebarMenuData.ts:318 '/competitive-seasons'); exibição em SeasonAndPowerUps.tsx:73. Mas nenhuma function SQL lê competitive_seasons (grep -l → 0), xp_multiplier sem efeito; cron.md sem job de temporada; sem updated_at (tables/public/competitive_seasons.md, Triggers '_nenhum_'); coluna 'completed' do dicionário não existe; 1 linha (stats.md:261).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5045 · Tabela daily_challenge_progress (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice B: tabelas public sem linhas no snapshot (grupo D): daily_challenge_progress, daily_challenges, daily_streak_achievements, dashboard_layouts, dead_letter_replay_audit, deal_chat_history, deal_committee_coverage, deal_probability_scores, deal_risk_signals, deal_stage_history, deal_velocity_alerts, demand_forecasts, dialer_queue_items, dialer_queues, digital_signatures, document_signers, duplicate_block_logs. Vazio não significa inútil; várias têm código, migrations ou jobs associados.| Progresso de desafios diários rastreado em daily_challenge_progress. \| Doc lista a tabela `daily_challenge_progress` (progresso diário) com RLS: Auth read/insert/update. \| Tabela existe em produção …
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/FUNCIONALIDADES_SISTEMA.md:146-146`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:175-175`
- **O que falta:** Incluir rotate-daily-challenges na allowlist de deploy.yml:144 (ou mover rotação para SQL/pg_cron); tratar erro do RPC. Demais tabelas do Apêndice B não verificadas.
- **Evidência:** Tabela com RLS e updated_at (tables/public/daily_challenge_progress.md), gravada por sync_challenge_progress (cron 76, cron.md:39). Depende de daily_challenges, vazia: o produtor é a edge rotate-daily-challenges (supabase/functions/rotate-daily-challenges/index.ts:106-108), ausente da allowlist ACTIVE (.github/workflows/deploy.yml:144, 100 itens, grep rotate → 0). daily_challenge_progress=0, daily_challenges=0, daily_challenge_rotations=0 (stats.md:189,190,423). Erro do RPC engolido em useDailyChallenges.ts:58-68.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5046 · Tabela daily_challenges (8 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** daily_challenges (title, description, challenge_type, target_value, xp_reward, challenge_date, is_active); daily_challenge_progress (challenge_id, salesperson_id, current_value, completed_at, xp_claimed).| O dicionário lista a coluna `completed` BOOLEAN em `daily_challenges`; não existe no snapshot real (tables/public/daily_challenges.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador. \| O dicionário lista a coluna `date` DATE em `daily_challenges`; não existe no snapshot real (tables/public/daily_challenges.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador. \| O dicionário lista a coluna `progress` INTEGER em `dail…
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:940-948,1044-1045`, `docs/DATA_DICTIONARY.md:2275`, `docs/DATA_DICTIONARY.md:2274`, `docs/DATA_DICTIONARY.md:2273`, `docs/DATA_DICTIONARY.md:2272`, `docs/DATA_DICTIONARY.md:2271` e mais 2
- **O que falta:** Deployar rotate-daily-challenges (allowlist) para popular daily_challenges; corrigir docs/DATA_DICTIONARY.md:2271-2275.
- **Evidência:** RLS, 4 policies e updated_at (tables/public/daily_challenges.md). 0 linhas (stats.md:190): único produtor rotate-daily-challenges (index.ts:106-108) fora da allowlist deploy.yml:144, embora chamado por cron 46 (cron.md:35), DailyChallengesCard.tsx:58 e HistoricoDesafiosDiarios.tsx:83; nenhum insert em daily_challenges no src nem nas functions SQL. Colunas completed/date/progress/target/user_id do dicionário não existem no snapshot.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5047 · Tabela daily_streak_achievements (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc lista a tabela `daily_streak_achievements` (conquistas de streak) com RLS: Auth read/insert/update.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:175-175`
- **O que falta:** Desbloquear geração de daily_challenges (deploy de rotate-daily-challenges); updated_at ou exceção append-only documentada.
- **Evidência:** Escritor: functions/public/claim_streak_achievements__12ae32cb1ec02d01.sql:38 INSERT, chamado por src/hooks/gamification/useDailyStreakAchievements.ts. O streak vem de calculate_daily_challenge_streak (lê daily_challenges, calculate_daily_challenge_streak__cbdbf60f98c9440c.sql:24), tabela vazia por rotate-daily-challenges fora de deploy.yml:144. 0 linhas (stats.md:266); sem updated_at (tables/public/daily_streak_achievements.md, Triggers '_nenhum_').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5049 · Tabela league_history (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Estado real 2026-11-20: existe no banco (0 linhas).| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DEAD_TABLES.md:60`, `docs/estado/11_DADOS_BANCO.md:188-188`
- **O que falta:** Consumidor (UI/RPC de histórico de liga) ou decisão de drop registrada; dados em leagues/league_members; updated_at.
- **Evidência:** Escritor SQL: functions/public/process_weekly_league_reset__12ae32cb1ec02d01.sql:18-20 (INSERT de league_members) e UPDATE promoted/demoted, via cron 1 (cron.md:7). Sem consumidor: grep -rn league_history src supabase/functions (sem types.ts) → 0; grep -l nas functions SQL → só o reset. league_members=0 e league_history=0 (stats.md:376,375); sem updated_at apesar de UPDATE.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5050 · Tabela leagues (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Sistema de ligas em 5 níveis.| Superior. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:312-312`, `docs/benchmark/RAMPER_2026-07.md:152`, `docs/estado/11_DADOS_BANCO.md:188-188`
- **O que falta:** Repovoar os 5 tiers em public.leagues (decisão do dono, dado em produção); updated_at.
- **Evidência:** public.leagues 0 linhas com 5 dead rows (stats.md:289), seed dos 5 tiers apagado; nenhum insert em leagues no src/edges (grep → 0). src/hooks/gamification/useLeagues.ts:168-176 devolve starterLeagueId=null e useJoinLeague não tem liga; league_members=0 (stats.md:376). Promoção/rebaixamento existe (process_weekly_league_reset.sql:23-45, cron 1) mas roda sobre conjunto vazio. Sem updated_at (tables/public/leagues.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5052 · Tabela public.available_spins criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:162-162`
- **O que falta:** Religar concessão de giros (trigger para private.auto_victory_post ou equivalente); restringir policy ALL a SELECT, escrita só por RPC.
- **Evidência:** Leitor/UI: src/hooks/gamification/usePrizeWheel.ts:41; spin_prize_wheel consome. Sem produtor ativo: trigger tr_victory_sale usa public.auto_victory_post (triggers.md:278), que diz 'prize-wheel-spin reward is disabled here' (functions/public/auto_victory_post__12ae32cb1ec02d01.sql:18-20); maintain_sales_streaks idem (:25-27); private.auto_victory_post insere mas sem trigger ligada; nenhum insert em available_spins no src/edges. 0 linhas (stats.md:409).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5054 · Tabela public.collectible_badges criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:171-171`
- **O que falta:** Repovoar o catálogo e criar rotina que avalie unlock_condition/unlock_threshold e grave salesperson_badges (trigger, RPC ou cron).
- **Evidência:** Só leitura: src/hooks/gamification/useCollectibleBadges.ts:38,51,69 e useGamifiedProfile.ts:66. Sem produtor: grep -rnE 'salesperson_badges\|collectible_badges' em src/supabase/functions → só selects; grep -l nas functions SQL → 0. collectible_badges 0 linhas (stats.md:257) com dead rows (seed apagado); salesperson_badges=0 (stats.md:317); sem updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5059 · Tabela public.league_members criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:188-188`
- **O que falta:** cadastrar (seed) as ligas (tiers) em public.leagues; sem isso o botão de entrar nunca aparece e o insert em league_members nunca é exercitado.
- **Evidência:** useJoinLeague insere em league_members (src/hooks/gamification/useLeagues.ts:189-200), mas useLeagueEnrollment lê public.leagues ORDER BY tier LIMIT 1 (useLeagues.ts:168-176); com leagues vazia (contexto/supabase/stats.md: 'public.leagues| 0') retorna starterLeagueId=null, e src/components/competitive/LeagueSystem.tsx:221-227 renderiza 'Nenhuma liga cadastrada ainda...' em vez do botão de entrar. league_members também 0 linhas (stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5060 · Tabela public.prize_wheel_spins criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:194-194`
- **O que falta:** implementar o crédito real de giros (trigger/rotina que faça UPSERT em available_spins ao vencer venda/streak); hoje a roleta nunca tem giro disponível.
- **Evidência:** RPC spin_prize_wheel grava prize_wheel_spins (usePrizeWheel.ts:77), mas o corpo real de public.auto_victory_post em produção diz 'available_spins does not exist in this schema; prize-wheel-spin reward is disabled here' (contexto/supabase/functions/public/auto_victory_post__12ae32cb1ec02d01.sql:18-19) e maintain_sales_streaks tem a mesma nota (linhas 25-26). Único trigger em available_spins é o genérico set_updated_at (triggers.md:39); nenhum insert existe.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5061 · Tabela public.race_overlay_telemetry criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:198-198`
- **O que falta:** criar o processo que grave telemetria real de overlay/TV; hoje nada escreve a tabela.
- **Evidência:** Único acesso a race_overlay_telemetry é leitura: src/components/race/admin/OverlayTelemetryPanel.tsx:27, montado em src/pages/admin/RaceArenaAdmin.tsx:80/10. Nenhum INSERT no código nem function/trigger/cron no banco real (functions.md, triggers.md, cron.md sem ocorrência).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5063 · Tabela public.race_rivalries_persistent criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:198-198`
- **O que falta:** criar trigger/cron que persista rivalidades; hoje é só fallback client-side, tabela com 0 linhas.
- **Evidência:** Único acesso a race_rivalries_persistent é leitura em src/hooks/race/useMyRival.ts:38, com fallback de 'vizinho de posição' quando vazio. Nenhum escritor no código ou no banco real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5064 · Tabela public.race_team_members criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:199-199`
- **O que falta:** criar UI/fluxo que insira em race_team_members (0 linhas); o CreateTeamDialog existente não grava nessa tabela.
- **Evidência:** Único acesso a race_team_members é leitura (src/hooks/race/useRaceTeams.ts:49-51). O único diálogo de criação de 'time' do repo (src/components/teams/CreateTeamDialog.tsx:48, usado em src/pages/Times.tsx:167) grava via useCreateTeam (src/hooks/useTeams.ts:36,79) nas tabelas 'teams'/'team_closers', um domínio CRM diferente — não race_team_members.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5065 · Tabela public.race_teams criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:199-199`
- **O que falta:** mesmo escritor/UI de criação de equipes de corrida citado em F5064.
- **Evidência:** Mesmo caso de F5064: useRaceTeams.ts:40-44 só lê race_teams; CreateTeamDialog.tsx grava em 'teams'/'team_closers', não em race_teams; 0 linhas (stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5066 · Tabela public.race_unlocks criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:199-199`
- **O que falta:** corrigir unlock_race_item para ler a liga real (ex. salesperson_leagues/league_members) em vez do valor fixo 'bronze'.
- **Evidência:** RPC unlock_race_item é chamada pela UI (src/hooks/race/useRaceUnlocks.ts:41), mas o corpo real em produção hardcoda '_user_league := ''bronze'';' (contexto/supabase/functions/public/unlock_race_item__1abf80dc56c846de.sql), nunca lendo a liga real do vendedor. Itens com _required_league diferente de bronze sempre falham com 'league_required'. race_unlocks com 0 linhas, consistente.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5067 · Tabela public.rank_change_notifications criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:200-200`
- **O que falta:** criar processo (trigger/cron) que detecte mudança de ranking e grave rank_change_notifications; hoje a tabela nunca é escrita (0 linhas).
- **Evidência:** src/hooks/useRankNotifications.ts só lê (linha 25), assina realtime (56) e marca como lido via UPDATE (72-85); nenhum INSERT em todo o repo nem function/trigger/cron no banco real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5070 · Tabela public.salesperson_badges criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:202-202`
- **O que falta:** semear collectible_badges e criar mecanismo (trigger/RPC/cron) que avalie condições e grave salesperson_badges.
- **Evidência:** Único acesso a salesperson_badges/collectible_badges é leitura (src/hooks/gamification/useCollectibleBadges.ts:38,51,69; useGamifiedProfile.ts:66). Nenhum escritor em código ou banco real; ambas as tabelas com 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5071 · Tabela public.salesperson_leagues criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:203-203`
- **O que falta:** criar escritor real de salesperson_leagues; hoje a tabela nunca é gravada.
- **Evidência:** Único acesso a salesperson_leagues é leitura (src/hooks/gamification/useGamifiedProfile.ts:61). Nenhum insert em código ou banco real; 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5072 · Tabela public.salesperson_xp criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:203-203`
- **O que falta:** diagnosticar por que o caminho realtime client-side nunca disparou para nenhuma das ~960 vendas; considerar mover a chamada para um trigger de banco em sales em vez de depender de uma aba aberta.
- **Evidência:** RPC award_sale_xp (contexto/supabase/functions/public/award_sale_xp__949d81f67d771e6f.sql) é SECURITY DEFINER, idempotente, insere em xp_history, mas só é chamada pelo client via listener postgres_changes em 'sales' (src/hooks/sales/useSalesRealtime.ts:70-109 → awardSaleXP em src/hooks/salesRealtimeUtils.ts:94), montado em src/pages/Index.tsx:129; nenhuma edge function chama award_sale_xp. Em produção xp_history e salesperson_xp têm 0 linhas contra ~960 vendas (contexto/supabase/stats.md), apesar do trigger tr_sync_total_xp existir (triggers.md:394) — o caminho nunca creditou XP de venda real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5077 · Tabela public.weekly_matchups criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:215-215`
- **O que falta:** criar/reativar job que gere os pareamentos da semana (INSERT em weekly_matchups) para resolve_weekly_matchups ter o que apurar.
- **Evidência:** Único processo de banco sobre weekly_matchups hoje é resolve_weekly_matchups via cron 'weekly-matchups-resolution' (cron.md:38), que só faz UPDATE em confrontos já existentes (functions.md:325). Os INSERTs encontrados estão todos em migrations históricas, não em function/cron ativo no banco real. weekly_matchups tem ~60 linhas com ~30 dead rows (stats.md:74), sem produtor ativo de novos pareamentos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5078 · Tabela public.xp_history criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:219-219`
- **O que falta:** mesmo diagnóstico de F5072: corrigir por que o caminho realtime→award_sale_xp não credita/grava XP para nenhuma venda real.
- **Evidência:** Mesma cadeia de F5072: award_sale_xp insere em xp_history, que dispara tr_sync_total_xp (triggers.md:394), mas só é chamada via client realtime (useSalesRealtime.ts:109) e nunca executou em produção: xp_history = 0 linhas contra ~960 vendas (stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5079 · Tabela race_cars (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** race_cars 8 linhas inseridas em 2 segundos (seed); 8 carros para 18 salespeople.| car_number entre 1 e 99, 0 colisões. \| Censo count(*) real em 2026-08-16: 8 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:51`, `docs/reports/race-arena-test-report.md:45-46`, `docs/estado/11_DADOS_BANCO.md:110-110`
- **O que falta:** criar backfill/trigger de auto-provisionamento cobrindo todos os papéis ativos; hoje só o papel da temporada (+hybrid) ganha carro automaticamente.
- **Evidência:** race_cars tem escritor em lote: supabase/functions/start-race-season/index.ts:122,143 insere carros para salespeople is_active=true com role IN (role_type,'hybrid') sem carro, na allowlist de deploy. Mas não há auto-provisionamento completo (nenhum trigger AFTER INSERT em salespeople; grep por INSERT em race_cars fora desse arquivo → 0); o próprio repo documenta a lacuna em docs/auditoria/funcionalidades-pendentes-2026-11-28/08-gamificacao-race.md:1270. race_cars com 8 linhas (stats.md:157).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5084 · Tabela race_scoring_rules (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** B1: tabela estava vazia; backfill de 4 regras (sales_value, markup_pct, new_clients_activated, routine_compliance) ON CONFLICT DO NOTHING.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/reports/race-arena-test-report.md:48-56`, `docs/estado/11_DADOS_BANCO.md:199-199`
- **O que falta:** confirmar/reaplicar as regras de pontuação para a temporada ativa; enquanto race_scoring_rules estiver vazia, process-race-event não tem regra para aplicar.
- **Evidência:** Escritor real existe: start-race-season/index.ts:108-112 insere regras de pontuação a cada nova temporada. Mas o snapshot real atual mostra race_scoring_rules com 0 linhas (stats.md) enquanto existem 3 linhas em race_seasons (stats.md:82) — nenhuma temporada atual tem regra de pontuação no banco oficial agora, apesar do backfill citado em docs/reports/race-arena-test-report.md:48-56.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5086 · Tabela race_spectator_view (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 9 views do banco referenciadas via .from() em src/; todas encontradas no banco.| race_spectator_view permanece acessível a anon como contrato público específico do modo espectador. \| Etapa 59 NI: view (20260830000000:97-118) expõe a anon nome, vendas e negócios. \| Produção devolve 10 linhas e não 16; closer não entra no ranking de SDR; anon lê race_spectator_view. \| count(*) real em 2026-08-16: 16 linhas. \| race_spectator_view 16 linhas, espelho público do leaderboard.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:109-114`, `docs/execucao/HARDENING_CANONICO_2026-08-31.md:52`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:63`, `docs/agentes/branches-encerradas-261117.md:164,169-171`, `docs/estado/11_DADOS_BANCO.md:255-255`, `docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:54`
- **O que falta:** Ajustar a cadeia de RLS (race_seasons, race_cars, race_scoring_rules, salespeople e, por extensão, sales/activities) para permitir leitura anônima dos campos necessários ao leaderboard, ou mover a leitura do espectador para função SECURITY DEFINER / edge function que não dependa do RLS do invocador (anon).
- **Evidência:** Confirmado por leitura direta: docs/contexto/supabase/views.md:579-607 mostra race_spectator_view com security_invoker=true, dependendo de race_leaderboard_view (views.md:439-446, também security_invoker=true), que por sua vez depende de race_seasons, race_cars, race_scoring_rules, salespeople, sales, activities. A rota é de fato pública: src/routes/AppRoutes.tsx:235 (`<Route path="/race-arena/spectator/:seasonId" element={<RaceSpectator />} />`, fora do bloco ProtectedRoute) e src/pages/RaceSpectator.tsx:29-37 consome `race_spectator_view` via supabase client anônimo. Porém as tabelas-base negam anon: race_seasons (tables/public/race_seasons.md:76-89, policies só roles=authenticated), race_cars (tables/public/race_cars.md:66-104, policies só authenticated), race_scoring_rules (tables/public/race_scoring_rules.md:52-70, só authenticated), salespeople (tables/public/salespeople.md:176-22…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5088 · Tabela race_user_preferences (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: prefs de gamificação; sem leitor. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| O doc lista race_user_preferences entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Preferências de corrida sem leitor.
- **Fontes:** `docs/DEAD_TABLES.md:42`, `docs/estado/11_DADOS_BANCO.md:200-200`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:54`
- **O que falta:** Decisão formal: ligar o código a race_user_preferences (substituindo localStorage) ou aplicar migration de remoção, conforme já indicado em docs/DEAD_TABLES.md:42.
- **Evidência:** Tabela race_user_preferences existe no banco com RLS e 4 policies (docs/contexto/supabase/tables.md), mas `grep -rn "race_user_preferences" src/ supabase/functions/` retorna apenas src/integrations/supabase/types.ts:15181 (tipo gerado) — nenhum `.from('race_user_preferences')` em hooks, componentes ou edge functions. As funcionalidades equivalentes (view_mode, calm_mode) são implementadas via localStorage: src/hooks/race/useCalmMode.ts:3 (`STORAGE_KEY = 'race_calm_mode'`) e src/hooks/race/useRaceViewMode.ts:5-15 (`STORAGE_KEY = 'race_view_mode'`, lê/grava localStorage). O próprio docs/DEAD_TABLES.md:42 já cataloga `race_user_preferences` como 'prefs de gamificação ... sem leitor'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5092 · View public.race_rivalries_view retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:270-270`
- **O que falta:** Ligar a view a um consumidor real (hook/componente) ou documentar/remover como artefato morto, já que a rivalidade em produção usa race_rivalries_persistent, não a view.
- **Evidência:** View race_rivalries_view existe no banco (docs/contexto/supabase/views.md, pares com >=3 ultrapassagens por temporada), mas `grep -rn "race_rivalries_view" src/ supabase/functions/` só retorna src/integrations/supabase/types.ts:22595 (tipo gerado) — nenhum hook, página ou função a consome. A feature de 'rival' realmente usada na UI lê de uma tabela diferente: src/hooks/race/useMyRival.ts:36-39 (`supabase.from('race_rivalries_persistent').select('rival_car_id')...`). A view está órfã no código.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3567 · XP, níveis e badges colecionáveis com rarity tiers

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Sistema de experiência e badges com raridade.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:307-307`
- **O que falta:** Função, trigger ou edge que avalie as condições de collectible_badges, insira em salesperson_badges e conceda o xp_reward.
- **Evidência:** Existe com outros nomes, todos com RLS: salesperson_xp (tables.md:313), xp_history (tables.md:414), collectible_badges (tables.md:88) e salesperson_badges (tables.md:306). XP é concedido por triggers ativos: trg_award_xp_on_quote_cadence_task_complete (triggers.md:53), trg_award_xp_on_quote_approved_via_cadence (triggers.md:229) e tr_sync_total_xp (triggers.md:394); add_salesperson_xp está em functions.md:21. Badges não têm quem as conceda: o código só lê salesperson_badges (useCollectibleBadges.ts:51 e :69, useGamifiedProfile.ts:66), nenhuma função SQL do snapshot a referencia (grep -rl salesperson_badges contexto/docs/contexto/supabase/functions/ → 0; grep em supabase/functions/*.ts → 0) e a tabela tem 0 linhas (stats.md:317).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1059 · Módulo da escada: src/lib/race/ (celebrações, tiers)

- **Tipo:** Teste
- **O que os docs afirmam:** Prefixo no baseline.
- **Fontes:** `docs/estado/15_PLANO_COBERTURA_MODULOS.md:22`
- **O que falta:** Mover ou criar a lógica de celebrações e tiers em src/lib/race/ com testes (no mínimo easings.test.ts) e regenerar o baseline para sair de 0%.
- **Evidência:** Diretório existe e está na escada: scripts/update-coverage-baseline.mjs:29 (`'src/lib/race/'`), coverage-ladder-baseline.json:13-15. Porém `ls src/lib/race/` → apenas easings.ts (não há módulo de celebrações/tiers como o doc descreve), baseline registra `lines: 0` e não há nenhum teste (`find src/lib/race -name '*.test.*'` → 0).| cético: O diretório existe e está na escada (scripts/update-coverage-baseline.mjs:29, coverage-ladder-baseline.json:13-15 com lines 0). Mas src/lib/race/ contém só easings.ts (413 bytes, usado por src/components/race/CarHelmetTooltip.tsx:2): não há celebrações nem tiers, e não há teste.

### F1063 · Testes de gamificação (race 0/107, gamification 0/36; hooks/race 1/41)

- **Tipo:** Teste
- **O que os docs afirmam:** Diretórios quase sem teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:100`
- **O que falta:** Ao menos um teste em src/components/race/ e outro em src/components/gamification/.
- **Evidência:** Contagem no HEAD: src/components/race 0 testes em 102 arquivos; src/components/gamification 0 testes em 24 arquivos; src/hooks/race 1 teste em 42 arquivos (src/hooks/race/useGhostCar.test.tsx). Hooks de gamificação fora do escopo do item têm testes (src/hooks/gamification/useStreakRanking.test.tsx, useWeeklyChallenges.test.tsx, useLeagues.test.tsx). Critério 'ao menos um teste por diretório' atendido só em 1 de 3 diretórios.| cético: find ... -name '_.test._' retorna src/components/race 0 de 102 arquivos, src/components/gamification 0 de 24 e src/hooks/race 1 de 42 (useGhostCar.test.tsx). Nenhum teste em outra pasta importa @/components/race ou @/components/gamification (grep retorna 0). O critério 'ao menos um por diretório' é atendido em 1 de 3.

### F5093 · Testes de integração real para roleta/roteamento/portfólio/inbound

- **Tipo:** Teste
- **O que os docs afirmam:** ONDA_0 #5 P: unitários com mock (useLeadRouting.test.tsx).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:407`
- **O que falta:** Criar teste de integração real (contra Supabase local/branch de teste, ou invocando de fato a RPC/edge function) para roleta/roteamento/portfólio/inbound, complementando o teste unitário mockado existente.
- **Evidência:** src/hooks/useLeadRouting.test.tsx existe mas é teste unitário com mock total do backend: linhas 6-13 (`const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() })); vi.mock('@/integrations/supabase/client', () => ({ supabase: mocks }))`) e a asserção principal (linhas 47-56) verifica apenas `expect(mocks.rpc).toHaveBeenCalledWith(...)`, sem nenhuma chamada real a banco ou edge function. Busca por teste de integração real do roteamento (`grep -rln "route_unassigned_client_portfolio" e2e/ tests/ supabase/tests/`) só encontra tests/migrations/canonical_hardening_contract_test.ts:23-27 e supabase/tests/canonical_post_migration_assertions.sql:90, que são testes de contrato de migration (checam texto/assinatura da função), não execução real do roteamento. Logo, não há integração real testada, apenas unitário mockado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1070 · Recompensas de giro/XP em vendas (salespeople.available_spins/xp)

- **Tipo:** Trigger
- **O que os docs afirmam:** Recompensas desabilitadas "até a mecânica existir" (mig/20260814190000:24,142,155; mig/20260815110000:6,34); colunas nunca existiram.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:260,303`
- **O que falta:** Definir a regra de negócio e criar trigger AFTER UPDATE em sales (status won) que conceda XP (award_sale_xp) e faça UPSERT em available_spins. Remover as NOTEs de auto_victory_post e maintain_sales_streaks e versionar a migration.
- **Evidência:** Colunas não existem no banco real: snapshot tables/public/salespeople.md colunas 1-14 (id…notify_sales_email), sem available_spins/xp. Funções em produção continuam com a recompensa desligada: functions/public/auto_victory_post__12ae32cb1ec02d01.sql:18,31 e maintain_sales_streaks__12ae32cb1ec02d01.sql:25 ('NOTE: salespeople.available_spins / xp do not exist'). Mecânica parcial existente: XP via RPC server-side `award_sale_xp(p_sale_id)` (functions.md:98, idempotente por sale_id) chamada pelo cliente em src/hooks/salesRealtimeUtils.ts:93-97 (não por trigger); giros: nenhuma função ou trigger concede spins_count (`grep -rl available_spins snapshot/functions/` → só spin_prize_wheel, que decrementa, e as duas funções acima com NOTE); nenhum trigger em sales referencia xp/spins (triggers.md:258-286).| cético: Confirmo: salespeople não tem available_spins nem xp (tables/public/salespeople.md)…

### F3570 · Trigger pg_trigger (65 afirmações nos docs)

- **Tipo:** Trigger
- **O que os docs afirmam:** API.md lista a function SQL `handle_updated_at` com última definição em 20260519114051_b744fae6-d3fd-45c5-9f94-6032cff12b8e.sql, grants "—" e uso no front "—".| API.md lista a function SQL `notify_sale_completion` com última definição em 20260512192931_a3224c81-646c-41f5-9efe-bf59c6850c9c.sql, grants "—" e uso no front "—". \| API.md lista a function SQL `set_sdr_id_on_insert` com última definição em 20260517131244_419ed71c-170d-4a29-a1b9-66aa785fd0ec.sql, grants "—" e uso no front "—". \| API.md lista a function SQL `update_updated_at_column` com última definição em 20260513191959_5056e64f-3123-42f4-b84c-03035d301fa5.sql, grants "—" e uso no front "—". \| Dois triggers de auditoria legados…
- **Fontes:** `docs/API.md:645-645`, `docs/API.md:690-690`, `docs/API.md:731-731`, `docs/API.md:783-783`, `docs/prod-readiness.md:1030`, `docs/API.md:486-486` e mais 59
- **O que falta:** Ligar notify_sale_completion a um trigger ou removê-la, e resolver sync_sales_statuses (está nas migrations, ausente no banco). As outras afirmações do agregado não foram checadas uma a uma.
- **Evidência:** É um agregado de cerca de 65 afirmações sobre funções de trigger, e a maioria está ativa: handle_updated_at aparece em 149 linhas de triggers.md, set_sdr_id_on_insert em tr_set_sdr_id (triggers.md:269), e public.sales tem 35 triggers, 1 deles disabled (trg_auto_create_commission, triggers.md:279). Falhas confirmadas: public.notify_sale_completion é função de trigger (functions.md:294) sem nenhum trigger (grep -c notify_sale_completion triggers.md → 0), e sync_sales_statuses está ausente do banco (grep -c sync_sales_statuses functions.md triggers.md → 0/0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3571 · Trigger trigger_internal_edge_job (2 afirmações nos docs)

- **Tipo:** Trigger
- **O que os docs afirmam:** NÃO INICIADO: nenhum trigger DB chama process-race-event; race_events vazia.| NÃO INICIADO: trigger em 20260420210849 usa app.functions_url NULL e NEW.name inexistente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:152`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:191`
- **O que falta:** Comprovar que uma venda gera race_event com season ativa. Investigar por que race_events segue vazia (status das 3 race_seasons e se a edge recebe as chamadas).
- **Evidência:** trigger_internal_edge_job é uma função de cron, não um trigger (functions.md:367). O fio venda → process-race-event existe: o trigger enabled trg_process_race_event_on_sale em sales (triggers.md:286) chama public.process_race_event_on_sale (functions.md:300). Essa função lê a URL de _internal_secrets, não mais de app.functions_url, e faz net.http_post para /process-race-event (functions/public/process_race_event_on_sale__*.sql). A edge está no ACTIVE de deploy.yml:144. Mas race_events tem 0 linhas (stats.md:158) contra cerca de 960 vendas (stats.md:20), e a edge retorna skipped sem season active (process-race-event/index.ts:98-107).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.
