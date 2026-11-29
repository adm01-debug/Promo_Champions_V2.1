# CRM core (clientes, contas, portfólio, agenda)

[Voltar ao índice](README.md)

100 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (17)

### F0017 · @mentions com consumidor

- **Tipo:** Componente
- **O que os docs afirmam:** Componente de @mentions pronto com 0 consumidores.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Componente de @mentions com autocomplete, persistência e notificação em comentários/chat.
- **Evidência:** ausente: `grep -rn -i "MentionInput\\|useMentions\\|@mention\\|MentionsTextarea" src` → 0 resultados; `find src -iname '*mention*'` só retorna src/components/conversational/CompetitorMentionsCard.tsx e hooks de menções a concorrentes (outro conceito); componentes.json/hooks.json sem entrada com 'mention' além de competitor. O componente de @mentions citado em docs/auditoria/.../README.md:171 não existe mais no HEAD.| cético: Confirmado: `grep -rln -i mention src supabase/functions \| grep -v -i competitor` → só arquivos de competitor_mentions/critical moments (RecordingSummaryDrawer.tsx:15,118, FeatureComparison.tsx:24); tables.md:99 só competitor_mentions.

### F0020 · Account plans templates

- **Tipo:** Componente
- **O que os docs afirmam:** Falta templates de planejamento estratégico de conta.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:80`
- **O que falta:** Templates de plano de conta (tabela com RLS) e ação de criar plano a partir de template.
- **Evidência:** ausente: `grep -rn -i template src/hooks/abm src/components/abm src/pages/AccountBasedSelling.tsx` → 0 resultados; tables.md sem 'plan_template' (só public.account_plans, 16 colunas em tables/public/account_plans.md:16-33, nenhuma de template). Existe apenas edição livre do plano (useAccounts.ts:64-131).| cético: Confirmado: `grep -n -i template tables.md` → só cadence_alert_templates, follow_up_templates, message_templates, whatsapp_template_versions (:46,168,209,394), nenhum de plano de conta.

### F0021 · Business card scanner (OCR → contato)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta scanner de cartão de visita.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:117`
- **O que falta:** Tudo: captura, OCR (edge) e criação de contato.
- **Evidência:** ausente: `grep -rln -i "\bocr\b\\|business.card\\|cartão de visita\\|tesseract" src supabase/functions` → 0 resultados; nenhuma edge function com 'ocr' em supabase/functions/.| cético: Confirmado: `ls supabase/functions \| grep -iE "ocr\|card\|scan\|vision\|image"` → 0 relevantes; `grep -rln -i "tesseract\\|business.card\\|cartão de visita" src supabase/functions` → 0.

### F0023 · Check-in geolocalizado em visitas

- **Tipo:** Componente
- **O que os docs afirmam:** Falta check-in com geolocalização.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:119`
- **O que falta:** Colunas de coordenadas em activities e captura via navigator.geolocation no registro de visita.
- **Evidência:** ausente: `grep -n -i "latitude\\|longitude\\|geo\\|location" tables/public/activities.md` → 0 resultados (tabela activities sem coordenadas); `grep -rn -i "geolocation\\|check-in\\|checkin" src` só retorna DailyCheckinModal (race/gamificação) e MoodTrackerWidget; latitude existe apenas no cadastro do cliente (src/components/clients/CreateClientDialog.tsx:204), não na atividade de visita.| cético: Confirmado: `grep -rn -i "geolocation\\|getCurrentPosition" src` → 0 resultados; tables/public/activities.md sem latitude/longitude.

### F3178 · Comentários em thread, deal rooms, vídeo e documentos colaborativos

- **Tipo:** Componente
- **O que os docs afirmam:** Não há threads (parent_comment_id), deal rooms, vídeo (loom/vidyard) nem docs colaborativos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:25`
- **O que falta:** Tabela de comentários com parent_comment_id + RLS, UI de thread, deal rooms, integração de vídeo e docs colaborativos — nada existe.
- **Evidência:** componente ThreadedComment ausente (componentes.json e src/)| cético: ausente: grep -rnw -e ThreadedComment -e parent_comment_id -e deal_room src supabase/functions → 0 resultados; grep -niE 'deal.?room\|vidyard\|loom' src → 0; banco real: tables/public/feed_comments.md e win_loss_insight_comments.md sem coluna parent/reply/thread (grep '^\| (parent\|reply\|thread)' → 0); tables.md sem deal_room (grep → 0).

### F0028 · Editor de polígonos do mapa de territórios

- **Tipo:** Componente
- **O que os docs afirmam:** Mapa de territórios não tem editor de polígonos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:169`
- **O que falta:** coluna geometry/geojson em territories com RLS, lib de mapa com desenho de polígono, editor que grava e rota/menu.
- **Evidência:** tables/public/territories.md colunas 1-7 (id, name, current_owner_id, total_revenue, total_deals, conquered_at, updated_at) — sem geometria/polígono. `grep -rniE "polygon\|leaflet\|mapbox\|geojson\|geometry" src/` → só componentes de race/ e src/components/map/ClientsMap.tsx (`grep -niE "polygon\|territor\|draw" ClientsMap.tsx` → 0). src/components/territories/TerritoriesBoard.tsx:7 é board gamificado (Crown/Swords), sem mapa.| cético: Confirmado: `grep -rln 'polygon\|Polygon' src --include=*.tsx` → só src/components/race/* e vendedores/podium/HexFrame.tsx (decoração SVG); tabela territories sem coluna de geometria (tables/public/territories.md colunas 1-7).

### F0033 · Route optimization para vendedores externos

- **Tipo:** Componente
- **O que os docs afirmam:** Falta otimização de rotas.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:120`
- **O que falta:** modelo de visitas do dia com RLS, integração de roteirização e tela para vendedor externo.
- **Evidência:** `grep -rniE "route.?optim\|optimi[sz]e.?route\|otimiza.{0,10}rota\|visit.?plan\|roteiriz" src/ supabase/functions` → 0; src/components/territory-optimization/ (`grep -rniE "visit\|rota\|route"` → 0) trata de balanceamento de território, não de rota de visitas.| cético: `grep -rniE 'route.?optim\|otimiza.{0,10}rota\|roteiriz' src supabase/functions` → 0 resultados.

### F0034 · Threaded comments em registros

- **Tipo:** Componente
- **O que os docs afirmam:** Falta comentários em thread.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:138`
- **O que falta:** parent_id em tabela de comentários, RLS, hook e UI aninhada.
- **Evidência:** tables/public/feed_comments.md colunas 1-5 (id, feed_item_id, salesperson_id, content, created_at) — sem parent_id; `grep -iE parent feed_comments.md win_loss_insight_comments.md` → 0; `ls tables/public| grep -i comment` → só feed_comments e win_loss_insight_comments. UI de comentários: src/components/competitive/VictoryFeedItem.tsx via src/hooks/useVictoryFeed.ts, lista plana. \| cético: `grep -l 'parent_id\|reply_to\|parent_comment' tables/public/*.md` → só churn_alert_settings, competitor_mentions, inbound_reply_events (nenhuma de comentários); feed_comments.md e win_loss_insight_comments.md sem 'parent'.

### F0035 · Threads de comentários

- **Tipo:** Componente
- **O que os docs afirmam:** Não iniciado (gap classe mundial).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** idem F0034.
- **Evidência:** Mesmo artefato de F0034: nenhuma tabela de comentários com parent_id (feed_comments.md colunas 1-5; win_loss_insight_comments sem parent); `grep -rniE "parent_comment\|reply_to\|replyTo" src/hooks src/components/collaboration` → 0 (os únicos hits de "thread" são is_single_threaded em useRevenueIntelligenceHub.ts:86 e singleThreadedCount em useCommitteeCoverage.ts:105, sem relação).| cético: Mesma evidência de F0034: nenhuma tabela de comentários com parent_id no snapshot; nenhuma UI de threads.

### F3192 · RPC get_activity_stats agregando no banco

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** getActivityStats carrega todas as activities em memória; recomenda RPC SQL get_activity_stats(p_salesperson_id) com agregação.
- **Fontes:** `docs/reports/BACKEND_ANALYSIS_REPORT.md:373-413`
- **O que falta:** Criar RPC public.get_activity_stats(p_salesperson_id) (SECURITY INVOKER) e trocar useActivityStats para supabase.rpc.
- **Evidência:** função "get_activity_stats" ausente do banco real (functions.md)| cético: ausente: grep get_activity_stats functions.md → 0; src/services/activityService.ts foi apagado (commit fb05a5709); o cálculo equivalente atual src/hooks/activities/useActivities.ts:52-66 (useActivityStats) ainda faz .from('activities').select('*') e agrega em memória.

### F0046 · Validation rules

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** tabela de regras com RLS, aplicação em trigger/form e UI admin.
- **Evidência:** `grep -rniE "validation_rule\|validationRule\|ValidationRule" src/ supabase/` → 0; `ls tables/public| grep -i valid` → 0; funções validate_* no banco (validate_api_token, validate_mood_value, validate_race_event, validate_session, is_valid_status_transition) são checagens fixas, não regras configuráveis. docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171 lista como não iniciado. \| cético: `grep -rli validation_rule <snapshot>/supabase` → 0; B_funcionalidades_docs.md:27 'NÃO INICIADO'.

### F0051 · Calendar sync bidirecional (Google/Outlook/iCloud)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta sync bidirecional de calendário.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:53`
- **O que falta:** Edge function de sync com OAuth Google/Microsoft/iCloud, tabela de tokens e mapeamento de eventos externos com RLS, cron de sincronização e UI de conexão.
- **Evidência:** ausente: grep -rniE 'calendar[-_ ]?sync\|google[-_]?calendar\|outlook\|icloud\|caldav' src supabase/functions → 0 resultados reais (únicos hits são 'LeaderGapIndicator', falso positivo); ls supabase/functions| grep -iE 'calendar\|google\|outlook' → 0; tables.md grep 'calendar' → 0 (agenda local é public.agenda_events, sem coluna de provedor externo). \| cético: Confirmado. ausente: grep -rniE 'calendar[-_ ]?sync\|googleapis.com/calendar\|graph.microsoft\|caldav\|\.ics\b\|text/calendar' src supabase/functions → 0 resultados; ls supabase/functions \| grep -iE 'remind\|agenda\|calendar\|meeting\|event' → só process-race-event (não é calendário). tables.md não tem tabela de calendário externo; agenda é local (agenda_events, 0 linhas em stats.md:121).

### F0052 · Document collaboration (Google Docs/Office embed)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta embed de documentos colaborativos.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:139`
- **O que falta:** Componente de embed de Google Docs/Office, vínculo documento↔registro em tabela com RLS e autenticação com o provedor.
- **Evidência:** ausente: grep -rniE 'docs\.google\|office\.com\|onedrive\|document[-_]?collab' src supabase/functions → 0; grep -rniE '<iframe' src --include=*.tsx → 0.| cético: Confirmado. ausente: grep -rniE 'docs\.google\|officeapps\|onedrive' src supabase/functions → 0. Correção menor: existe 1 iframe em src/components/reporting/embedHelpers.ts:35, mas ele gera HTML para embutir relatório do CRM fora do sistema, não para embutir documento colaborativo externo no registro.

### F0055 · Custom objects, validation rules, custom apps e app builder

- **Tipo:** Outro
- **O que os docs afirmam:** Plataforma de custom objects/validation rules/app builder; ausente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:27`
- **O que falta:** Tabelas custom_objects, registros e validation_rules com RLS, motor de validação e UI de construtor.
- **Evidência:** ausente: grep -rniE 'custom_object\|validation_rule\|app[-_]?builder' src supabase → 0; tables.md grep 'custom_object\|validation_rule' → 0. Existe apenas campos customizados de vendedor (public.team_custom_fields, public.salesperson_custom_field_values; src/components/settings/CustomFieldsManager.tsx), que não é plataforma de objetos/regras.| cético: Confirmado. ausente: grep -rniE 'custom_objects?\b\|validation_rules?\b\|app[-_ ]?builder' src supabase → 0 resultados. Só existem campos customizados de vendedor (team_custom_fields), que não são objetos nem regras de validação.

### F0063 · Deal rooms

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Tabela deal_rooms (com membros e arquivos) com RLS, rota e componente.
- **Evidência:** ausente: grep -rniE 'deal[-_ ]?room\|war[-_ ]?room\|dealroom\|deal[-_ ]?space' src supabase → 0; tables.md grep 'deal_room' → 0.| cético: Confirmado. ausente: grep -rniE 'deal[-_ ]?room\|dealroom' src supabase → 0 resultados.

### F3207 · Helper órfão tasks

- **Tipo:** Service/lib
- **O que os docs afirmam:** tasks: helper de tarefas; arquivo de lógica pura nunca importado (ou quase).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:121`
- **O que falta:** Nenhum helper 'tasks' órfão existe; a entrada em docs/FUNCIONALIDADES_SEM_UI.md:121 está desatualizada/incorreta.
- **Evidência:** arquivo tasks ausente em src/| cético: ausente: find src -iname 'tasks.ts*' → 0; git log --all --name-only \| grep -E '(lib\|utils\|helpers)/.*task' → 0 (nunca existiu helper de tarefas no histórico); src/hooks/tasks/index.ts é barrel usado por src/hooks/useTasks.ts:6, não órfão.

### F3217 · Testes cobrem o caminho de erro do RPC get_current_salesperson_id (#469, #473)

- **Tipo:** Teste
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Faltam casos de teste em que o RPC get_current_salesperson_id responde { data: null, error: {...} }, nos dois arquivos, conferindo que a mutação falha e não grava nada.
- **Evidência:** Os arquivos de teste existem com extensão .tsx (src/hooks/useNPSSurveys.test.tsx, src/hooks/tasks/useTaskMutations.test.tsx), mas nenhum caso tem o RPC falhando, que é o critério do item. Em useNPSSurveys.test.tsx:28 o mock sempre responde { data: 'sp-logado', error: null }, e grep 'error' no arquivo → só :9, :27 e :28, todos sem erro. Em useTaskMutations.test.tsx:16 o mock também sempre responde error: null; o caso :76 testa data null (vendedor sem cadastro), não erro do RPC. A pendência segue registrada em docs/prod-readiness.md:1012 (#473).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

## Parcial (82)

### F0011 · Componente AddMemberButton

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Adição de novos membros ao time.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:254-254`
- **O que falta:** AddMemberButton e tabela team_members não existem; adicionar membro só dentro de Create/EditTeamDialog (team_closers).
- **Evidência:** ausente: `find src -iname 'AddMemberButton*'` → 0 resultados; `find src -iname 'MemberList*'` → 0; tabela team_members não existe no banco (tables.md só tem race_team_members, teams, team_closers). Funcionalidade equivalente existe: src/components/teams/CloserSelector.tsx usado em EditTeamDialog.tsx:28,208 e CreateTeamDialog.tsx:68-81 (closer_ids, exige 2 closers) → src/hooks/useTeams.ts:93 (.from('team_closers').insert) e :142 (delete ao editar); rota /times em AppRoutes.tsx:891-894; team_closers RLS sim (tables/public/team_closers.md:7). O único 'addMember' do repo é de squads (src/components/admin/task-console/SquadManager.tsx:211, useSquads.ts:77), outro domínio.| cético: Confirmado: `ls src/components/teams/` → só CloserSelector, CreateTeamDialog, EditTeamDialog, TeamCard (sem AddMemberButton); `grep team_members tables.md` → só race_team_members (:282). Equivalente via CloserSelec…

### F0012 · CRUD completo de account_contacts (ABM): editar/excluir stakeholder

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Antes só havia insert em src/ para account_contacts (ABM); correção: editar/excluir stakeholder; RLS com 0 linhas → "sem permissão" (PR #427, mergeada com deploy SUCCESS).
- **Fontes:** `docs/prod-readiness.md:918`
- **O que falta:** A tela de editar/excluir stakeholder (/abm) não está no menu e nenhum link leva até ela. Duas saídas: incluir /abm em src/components/layout/sidebar/sidebarMenuData.ts, ou levar o CRUD para /engagement/abm ou AccountDetail. A operação em produção com usuário autorizado não foi testada.
- **Evidência:** Os hooks e o backend são reais. src/hooks/abm/useAccounts.ts:286-290 tem useUpdateContact (.from('account_contacts').update) e :310-318 tem useDeleteContact (.delete; quando 0 linhas são afetadas, mostra 'sem permissão para excluir'). No banco, tables/public/account_contacts.md:7 confirma RLS ativa, com policies em :69. A tela de edição e exclusão existe só em src/pages/AccountBasedSelling.tsx:66-67,121-122. Essa página é montada apenas em src/routes/AppRoutes.tsx:379 (path '/abm'). O item de menu 'ABM (Contas)' aponta para /engagement/abm (src/components/layout/sidebar/sidebarMenuData.ts:118,193). Essa rota renderiza AccountBasedEngagement (AppRoutes.tsx:335-336), uma página só com TopAccountsLeaderboard (src/pages/AccountBasedEngagement.tsx:9,94), sem CRUD. Fora dos testes, grep -rln 'useUpdateContact\|useDeleteContact' src encontra só useAccounts.ts e AccountBasedSelling.tsx, portant…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0013 · CRUD completo de accounts (ABM): editar no mesmo formulário + excluir com confirmação (aviso de CASCADE)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Antes só havia insert em src/ para accounts (ABM); correção: editar no mesmo formulário + excluir com confirmação (aviso de CASCADE) (PR #426, mergeada com deploy SUCCESS).
- **Fontes:** `docs/prod-readiness.md:917`
- **O que falta:** A tela de editar/excluir conta (/abm) não é alcançável pela navegação. Duas saídas: adicionar /abm ao menu (src/components/layout/sidebar/sidebarMenuData.ts), ou mover o CRUD para /engagement/abm e AccountDetail. A operação em produção não foi testada.
- **Evidência:** Os hooks são reais. src/hooks/abm/useAccounts.ts:193-200 tem useUpdateAccount (.from('accounts').update) e :226-230 tem useDeleteAccount (.delete). No banco, tables/public/accounts.md:7 confirma RLS ativa, com policies a partir de :86. A tela de editar/excluir com confirmação existe só em src/pages/AccountBasedSelling.tsx:63-64,116-117, onde um comentário avisa da exclusão em cascata e restringe a ação a admin/gestor. Essa página é montada apenas em src/routes/AppRoutes.tsx:379 (path '/abm'). O menu 'ABM (Contas)' (src/components/layout/sidebar/sidebarMenuData.ts:118,193) aponta para /engagement/abm, que renderiza AccountBasedEngagement (AppRoutes.tsx:335-336; src/pages/AccountBasedEngagement.tsx:9,94), uma página só com o ranking de contas. Fora dos testes, grep -rln 'useUpdateAccount\|useDeleteAccount' src encontra só useAccounts.ts e AccountBasedSelling.tsx. Nenhum Link ou navigate l…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0016 · Rota /importar-exportar — CSV, XLSX, JSON

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Importação e exportação em 3 formatos.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:514-516`
- **O que falta:** Import/export XLSX (pode reutilizar exceljs/excelExporter.ts) e JSON em src/pages/ImportExport.tsx, ou corrigir o doc para CSV/TSV.
- **Evidência:** Rota /importar-exportar em src/routes/AppRoutes.tsx:149,917-920 e menu sidebarMenuData.ts:304; src/pages/ImportExport.tsx:116 (clientService.importClients → src/services/clientService.ts:136 .from('clients').insert) e :136-168 (export gera Blob CSV); porém só CSV/TSV: ImportExport.tsx:178,189,226-234 (accept='.csv,.tsv,.txt'); ausente: `grep -rn -i "xlsx\\|sheetjs" src/pages/ImportExport.tsx package.json` → 0 resultados; nenhum parser JSON na página.| cético: Confirmado só CSV/TSV: src/pages/ImportExport.tsx:234 (accept='.csv,.tsv,.txt') e :136-172 (export gera Blob text/csv). Nuance: o repo tem dependência exceljs (package.json:119) e src/lib/excelExporter.ts, mas só usado em src/pages/SDRDashboard.tsx:45, não em ImportExport.tsx.

### F0019 · ABM: whitespace/cross-sell e campanhas ABM

- **Tipo:** Componente
- **O que os docs afirmam:** ABM tem hierarquia (parent_account_id) e account_plans em /abm; falta análise de whitespace e campanhas ABM.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:23`
- **O que falta:** Visão de whitespace/cross-sell por conta e CRUD de campanhas ABM (tabela com RLS + UI); além disso a tela de planos (/abm) não está no menu.
- **Evidência:** Hierarquia e planos existem: src/hooks/abm/useAccounts.ts:15 (parent_account_id), :64-131 (useAccountPlan/useUpdateAccountPlan em account_plans); banco tables/public/accounts.md:21,50 (parent_account_id + FK) e tables.md:12 (account_plans, RLS sim); rota /engagement/abm (AppRoutes.tsx:335). Ausente: `grep -rn -i "whitespace\\|cross.sell\\|abm_campaign\\|account_campaign\\|campanha" src/hooks/abm src/components/abm src/pages/AccountBasedSelling.tsx` → 0 resultados; tables.md sem tabela de campanha ABM/whitespace (só campaign_health_alerts, de marketing).| cético: Confirmado ausência de whitespace/campanha ABM (`grep -rn -i "cross.sell\\|crossSell\\|cross_sell" src` → só textos em ScenarioSimulator/CustomerSuccess, nada em abm). Agravante: account_plans/parent_account_id são editados em src/pages/AccountBasedSelling.tsx:70,784, montada só em AppRoutes.tsx:379 (/abm), fora do menu (sidebar…

### F4000 · Auditoria de bloqueio de duplicatas (duplicate_block_logs)

- **Tipo:** Componente
- **O que os docs afirmam:** `DuplicateBlockAudit.tsx:26` sobre `duplicate_block_logs` (0 linhas) — nenhum bloqueio registrado.
- **Fontes:** `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:237`
- **O que falta:** não existe mecanismo real (trigger de banco, edge function ou código do app) que grave em duplicate_block_logs; o card é um shell permanentemente vazio por falta de produtor de dados, não só por falta de uso
- **Evidência:** src/components/purchase-intelligence/DuplicateBlockAudit.tsx:25 só faz SELECT em duplicate_block_logs. grep -rn "duplicate_block_logs" src/ supabase/functions/ → apenas esse SELECT e a tipagem em src/integrations/supabase/types.ts:7495; nenhum INSERT em código vivo. docs/contexto/supabase/stats.md:273 confirma public.duplicate_block_logs com 0 linhas hoje. docs/contexto/supabase/triggers.md não tem entrada para a tabela. O único INSERT existe em supabase/migrations/20260508200552_...sql (seed histórico), não em runtime.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0022 · Buying Committee mapping (org chart com champions/blockers)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta mapa visual do comitê de compra.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:66`
- **O que falta:** Visualização hierárquica (org chart) do comitê na tela do cliente/conta; hoje só listas com papéis por deal e por conta ABM.
- **Evidência:** Existe mapa de comitê: src/components/revenue-intelligence/BuyingCommitteeMap.tsx:33-37 (roleConfig champion/decision_maker/blocker...), importado em RevenueIntelligenceHub.tsx:24 e AIForecastPanel.tsx:4 → rota /revenue-intelligence (AppRoutes.tsx:356); dados reais em src/hooks/revenue/useRevenueIntelligenceHub.ts:96-137 (.from('buying_committee_members') select/insert/update) e deal_stakeholders em src/hooks/pipeline/useDealCardContext.ts:31; banco tables.md:40-41 (buying_committee, buying_committee_members) e :131 (deal_stakeholders), RLS sim. Porém: tabela client_contacts não existe no banco (`grep client_contacts tables.md` → 0); o mapa é por deal/revenue hub, não um org chart no cliente (`grep -rln "OrgChart\\|org-chart\\|organigrama" src` → 0).| cético: Mantém PARCIAL, mas o mapeamento não é só por deal: account_contacts tem buying_role/influence_level/seniority (tables/public/acc…

### F4001 · ClientPurchaseHistory grava storage dentro de useMemo

- **Tipo:** Componente
- **O que os docs afirmam:** ClientPurchaseHistory grava em storage dentro de useMemo (efeito colateral em memo).
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:273-273`
- **O que falta:** mover a escrita de localStorage de useMemo para useEffect (ou um handler explícito), pois useMemo não deveria ter efeitos colaterais
- **Evidência:** src/components/purchase-intelligence/ClientPurchaseHistory.tsx:69-74: o bloco comentado 'Persistence effect' usa useMemo (não useEffect) para executar localStorage.setItem(`purchase_filters_${clientId}`, JSON.stringify(state)) a cada render, com dependências [clientId, statusFilter, categoryFilter, priceRange] — é efeito colateral dentro de useMemo, confirmado lendo o arquivo linha a linha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4013 · Componente/tela Client360AffinityCard (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.| Junto com Client360HealthNbaSection cobre o espaço do antigo PredictiveCards com dado real.
- **Fontes:** `docs/prod-readiness.md:1006`, `docs/agentes/veredicto-branches-vivas-261117.md:278-281`
- **O que falta:** trocar o agrupamento em useClient360.ts:164 de p.name.split(' ')[0] para products.category de fato
- **Evidência:** src/components/clients/Client360AffinityCard.tsx:30 renderiza <CategoryPie data={data.categoryDistribution} />. src/hooks/crm/useClient360.ts:164-166: categoryDistribution = topProducts.slice(0,5).map(p => ({ name: p.name.split(' ')[0], value: p.total })) — agrupa pela primeira palavra do NOME do produto, não por products.category; nenhuma leitura de products.category nesse trecho.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4016 · Componente/tela CommissionCalculator (6 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Comissões variáveis entre 9,5% e 12% calculadas por vendedor; taxa de comissão individual.| CommissionCalculator (goals/CommissionCalculator.tsx): glass + dark:border-glow, hover-lift stat cards, animate-float crown. \| CommissionCalculator.tsx:21 via props de salespeople.commission_rate (18). \| Doc lista o componente `CommissionCalculator.tsx` — calculadora de comissões. \| Simulador ignora commission_rules (0 linhas) e salesperson_commission_configs; nada é salvo. \| NÃO INICIADO: CommissionCalculator.tsx:11-12 fixo 5000/5%.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:245-245; docs/FUNCIONALIDADES_SISTEMA.md:266-266`, `docs/DESIGN_SYSTEM.md:740`, `docs/estado/04_DOMINIO_ANALYTICS_BI.md:218`, `docs/DOCUMENTACAO_SISTEMA.md:423-431`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:187-188`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:87`
- **O que falta:** ligar o simulador a commission_rules / salesperson_commission_configs / salespeople.commission_rate reais em vez de constantes fixas no estado do componente
- **Evidência:** src/components/financeiro/CommissionCalculator.tsx:11-12: useState<number>(5000) e useState<number>(5); linhas 14-17: commission = (saleAmount * percentage) / 100. O arquivo não importa supabase nem useQuery; grep "commission_rules\|salesperson_commission_configs\|commission_rate" no arquivo → 0 resultados. É um simulador 100% client-side com defaults digitados, sem ligação a dados reais de comissão.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4022 · Componente/tela EnhancedActivityCard (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** EnhancedActivityCard inicia contagem de reações aleatória.| Doc: contagem de reações = `Math.random()*12`.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:194-210`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:145-145`
- **O que falta:** Substituir Math.random() por contagem real (tabela de reações) ou rotular explicitamente como demonstrativo.
- **Evidência:** src/components/arena/EnhancedActivityCard.tsx:18 — `const [reactions, setReactions] = useState(Math.floor(Math.random() * 12));`. Contagem de reações é sorteada, não lida de nenhuma tabela de reações real (verificado abrindo o arquivo).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4023 · Componente/tela FollowUpTerritoryRules (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Seletor de vendedor consulta auth_users_view, que não existe (FollowUpTerritoryRules.tsx:61,83).| src/components/settings/FollowUpTerritoryRules.tsx:83 faz .from('auth_users_view'), que não existe.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:169`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:102`
- **O que falta:** Trocar auth_users_view por fonte existente (salespeople/profiles) nas duas queries (linhas 61 e 83 de FollowUpTerritoryRules.tsx).
- **Evidência:** src/components/settings/FollowUpTerritoryRules.tsx:61 e :83 fazem `.from('auth_users_view')` (confirmado via grep -n). A view não existe nos docs do banco real (grep "auth_users_view" em docs/contexto/supabase/views.md e tables.md → 0 resultados). Componente está montado em produção: src/pages/Configuracoes.tsx:54 importa FollowUpTerritoryRules e linha 362 a renderiza.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4025 · Componente/tela MetasAtividades (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Metas de atividade (Arena). UI: src/pages/MetasAtividades.tsx. Hook/Service: src/hooks/activities/useActivityGoals.ts:53,72,80,87. Tabela/Function: activity_goals, salespeople, activities. Linhas no banco: 9 / 18 / 2.228. Sem lacuna declarada.| "Arena AI Tips". UI: src/pages/MetasAtividades.tsx:498 → ArenaAITips.tsx:23. Hook/Service: —. Tabela/Function: nenhuma. Linhas no banco: —. O que falta: const isDownwardTrend = activeData.length > 2 && Math.random() > 0.7; — o alerta "Inteligência detectou queda de ritmo nos últimos 15 min" (linha 40) é sorteado, não medido \| "Projeção de Performance" (PredictiveVelocity). UI: src/pages/MetasAtividades.tsx:499 → PredictiveVelocity.tsx:20-28. Hook/Se…
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:56-56`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:57-57`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:58-58`, `docs/prod-readiness.md:945`, `docs/prod-readiness.md:1006`
- **O que falta:** Jornada de trabalho (startHour/endHour) em PredictiveVelocity.tsx vir de configuração/histórico real em vez de constante fixa no código.
- **Evidência:** 2 de 3 lacunas confirmadas corrigidas: grep "Math.random" em src/components/activities/ArenaAITips.tsx → 0 resultados; src/pages/MetasAtividades.tsx:290 usa `{completed}/{withGoals.length}` (computado, não mais fixo). Mas a 3ª lacuna persiste: src/pages/MetasAtividades.tsx:510 monta <PredictiveVelocity>, e src/components/activities/PredictiveVelocity.tsx:22-23 tem `const startHour = 8; const endHour = 18;` fixos, com extrapolação linear na linha 28, rotulada 'Projeção de Performance' (linha 36).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4026 · Componente/tela PredictiveVelocity (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** "Projeção de Performance" assume startHour=8/endHour=18 e extrapola linearmente sem histórico, rotulada como preditiva.| NÃO INICIADO: PredictiveVelocity.tsx:22-24.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:177-178`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:85`
- **O que falta:** Jornada de trabalho e algoritmo de projeção virem de configuração/histórico real em vez de constantes fixas no código.
- **Evidência:** src/components/activities/PredictiveVelocity.tsx:22-23 — `const startHour = 8; const endHour = 18;` hardcoded, confirmado lendo o arquivo. Linha 28: `avgProgress + velocityPerHour * hoursRemaining` — extrapolação linear simples sem qualquer histórico real. Componente existe e está montado em src/pages/MetasAtividades.tsx:510 (não se discute isso), mas o critério de jornada/histórico real falha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0027 · Editor de campos customizados

- **Tipo:** Componente
- **O que os docs afirmam:** RPCs existem sem UI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:170`
- **O que falta:** Editor de valores por vendedor (hook com upsert em salesperson_custom_field_values + inputs no perfil/admin do vendedor) ou deploy de ranking-api (incluir na allowlist) com chamador.
- **Evidência:** Definição de campos existe: src/components/settings/CustomFieldsManager.tsx (select/insert/toggle em team_custom_fields) montado em src/pages/Configuracoes.tsx:19,301. Valores por vendedor só têm leitura: `grep -rn salesperson_custom_field_values src` (excl. types.ts) → 1 resultado, src/hooks/sales/useSalespersonCustomFields.ts:31 (select); src/components/salespeople/CustomFieldsDisplay.tsx:1-45 só renderiza Badge, sem Input/onChange. Único gravador é supabase/functions/ranking-api/index.ts:333-340 (upsert), e ranking-api está fora da allowlist (allowlist em .github/workflows/deploy.yml:144 só contém notify-ranking-position) e sem chamador em src (`grep -rn ranking-api src` → 0). Doc docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:20 também registra PARCIAL ('Só existe leitura').
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0029 · Etapa canônica 26/08 nº 56: Consertar contratos do frontend (auth_users_view, orders→profiles)

- **Tipo:** Componente
- **O que os docs afirmam:** Etapa canônica 56 (plano 26/08, matriz de status 30/08, estado 🔒): regenerar tipos; remover casts; testes de Configurações e histórico.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:201-201`
- **O que falta:** criar auth_users_view ou trocar a consulta, resolver join orders→profiles, remover os dois casts e adicionar testes.
- **Evidência:** auth_users_view não existe no banco (`grep -rl auth_users_view <snapshot>/supabase` → 0) nem em src/integrations/supabase/types.ts (0), mas src/components/settings/FollowUpTerritoryRules.tsx:29 mantém o cast `supabase as unknown as SupabaseClient` e :61,:83 consultam auth_users_view (montado em src/pages/Configuracoes.tsx:54 → falha em runtime). orders→profiles: src/hooks/orders/usePurchaseHistory.ts:54 cast e :60 `profiles:user_id(display_name)` sem FK orders→profiles no banco (tables/public/orders.md:41-45 só clients/quotes/salespeople); usado em src/components/purchase-intelligence/ClientPurchaseHistory.tsx:29-45. follow_up_territory_rules já está em types.ts:8853 (comentário de :26-27 defasado). Testes de Configurações: `ls src/pages/*Configuracoes*.test.* src/components/settings/*.test.*` → 0.| cético: Confirmado: src/components/settings/FollowUpTerritoryRules.tsx:26-29 cast `supab…

### F0030 · Gerenciador de filtros salvos

- **Tipo:** Componente
- **O que os docs afirmam:** RPCs existem e têm 0 usos na UI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:170`
- **O que falta:** Diálogo de gestão (renomear e marcar padrão via updateFilter) e compartilhamento de filtros (coluna + policy RLS + UI).
- **Evidência:** src/components/filters/SavedFiltersBar.tsx:22 desestrutura só saveFilter e deleteFilter (:29, :62); a mutação updateFilter de src/hooks/useSavedFilters.ts:85 (exportada em :131) não tem consumidor (`grep -rn updateFilter src` → só o hook e homônimos sem relação em ReportFilterBuilder/SDRAdvancedFilters). Sem renomear/definir padrão na UI e sem compartilhamento. Doc B_funcionalidades_docs.md:19 marca PARCIAL 'sem tela de gestão' (renomear/excluir/compartilhar).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0031 · Leitor de histórico de campos (entity_versions)

- **Tipo:** Componente
- **O que os docs afirmam:** entity_versions sem leitor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:170`
- **O que falta:** triggers de versionamento nas tabelas alvo, hook leitor e componente de histórico montado no detalhe do registro.
- **Evidência:** Tabela existe: tables/public/entity_versions.md:7 RLS habilitado. Função public.create_version existe (functions/public/create_version__12ae32cb1ec02d01.sql) mas `grep -c create_version <snapshot>/supabase/triggers.md` → 0: nenhum trigger a usa em produção. Leitor: `grep -rn "entity_versions" src/ supabase/functions` (excl. types.ts) → 0.| cético: Confirmado: entity_versions existe (tables/public/entity_versions.md) e create_version existe (functions/public/create_version__12ae32cb1ec02d01.sql), mas `grep -c create_version triggers.md` → 0 e `grep -n entity_versions triggers.md` → 0; `grep -rln 'entity_versions\|create_version' src supabase/functions` (excl. types.ts) → 0. Só backend, sem leitor nem gravador ativo.

### F0032 · Lixeira de soft delete na UI

- **Tipo:** Componente
- **O que os docs afirmam:** soft_delete_record/restore_deleted_record/get_deleted_records existem com 0 usos na UI.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:170`
- **O que falta:** página admin de lixeira usando get_deleted_records/restore_deleted_record, rota em AppRoutes.tsx e entrada no menu.
- **Evidência:** RPCs existem no banco: functions/public/soft_delete_record__8331f556074113fc.sql (SECURITY DEFINER, exige is_admin_or_manager), restore_deleted_record__7911d22e4eb4f5ac.sql, get_deleted_records__d2d5dcce3eec004b.sql. `grep -rn "soft_delete_record\\|restore_deleted_record\\|get_deleted_records" src/` (excl. types.ts) → 0; `grep -rn Lixeira src/` → 0.| cético: Confirmado: RPCs no banco (functions/public/get_deleted_records__d2d5dcce3eec004b.sql, restore_deleted_record__7911d22e4eb4f5ac.sql, soft_delete_record__8331f556074113fc.sql); `grep -rniE 'get_deleted_records\|restore_deleted\|lixeira' src/pages src/routes` → 0 (só ícones Trash2).

### F4034 · Mapa interativo de territórios com polígonos

- **Tipo:** Componente
- **O que os docs afirmam:** Mapa interativo de territórios com editor de polígonos. Hoje /territorios usa TerritoriesBoard sem Leaflet/Polygon.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:17`
- **O que falta:** Mapa interativo (Leaflet/Polygon) com desenho/edição de território persistido; hoje é apenas um board de cards sem geometria.
- **Evidência:** src/pages/Territorios.tsx monta <TerritoriesBoard/>. src/components/territories/TerritoriesBoard.tsx (181 linhas, lido integralmente) renderiza apenas um grid de cards (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3`) com Avatar/Badge/Skeleton. grep "Polygon\|Leaflet" em src/components/territories/ → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4035 · Markers do mapa proporcionais ao total_value

- **Tipo:** Componente
- **O que os docs afirmam:** Tamanho do marcador escala com o valor total do cliente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:103-103`
- **O que falta:** Se a intenção é tamanho proporcional ao valor, implementar iconSize/raio variável por total_value; hoje só a cor muda por faixa.
- **Evidência:** src/components/map/ClientsMap.tsx:44-62 — greenIcon/goldIcon/redIcon usam todos o mesmo `MARKER_OPTS.iconSize: [25, 41]` fixo (confirmado lendo o arquivo). getMarkerIcon(value) (linhas 76-80) escolhe apenas a cor do ícone por faixa de total_value (TIER_PREMIUM/TIER_REGULAR); não há variação de tamanho em lugar algum do arquivo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4036 · RelationshipGraph com dados reais

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: nós e conexões fixos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:67-67`
- **O que falta:** Construir o grafo a partir de contatos/deals reais; hoje é um placeholder estático anunciando funcionalidade futura, sem qualquer fonte de dados.
- **Evidência:** src/components/intelligence/RelationshipGraph.tsx (lido integralmente, ~36 linhas) não recebe props, não faz fetch de nenhum dado, e sempre renderiza o mesmo estado vazio: 'Nenhum grafo de relacionamento disponível... serão exibidas aqui quando o módulo de deal intelligence mapear os relacionamentos.' Não há nenhum nó (fixo ou real) sendo construído.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0036 · UI de histórico de campos (entity_versions)

- **Tipo:** Componente
- **O que os docs afirmam:** entity_versions é escrita por trigger e não tem leitor; falta UI de histórico por campo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:29`
- **O que falta:** triggers BEFORE UPDATE com create_version, hook useEntityVersions e UI de diff por campo.
- **Evidência:** entity_versions existe (tables/public/entity_versions.md:7 RLS sim) e create_version existe (functions/public/create_version__12ae32cb1ec02d01.sql: INSERT em entity_versions com row_to_json(OLD)), porém `grep -c create_version triggers.md` → 0 — a afirmação "escrita por trigger" não vale no banco real (só em supabase/migrations/20250102000003_versioning.sql, histórico). Leitor em src: `grep -rn entity_versions src/` (excl. types.ts) → 0.| cético: Confirmado: `grep -c create_version triggers.md` → 0 (afirmação 'escrita por trigger' não vale em produção); leitor ausente (`grep -rln entity_versions src` excl. types.ts → 0). Tabela e função existem.

### F0037 · UI para activity-goal-alerts: configuração de horário/canal de envio

- **Tipo:** Componente
- **O que os docs afirmam:** Falta configuração de horário/canal de envio.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:100`
- **O que falta:** configuração persistida (horário/canal/destinatários) com RLS, seção em Configurações e função/cron lendo essa config.
- **Evidência:** Função existe (supabase/functions/activity-goal-alerts/index.ts), está na allowlist (.github/workflows/deploy.yml:144) e tem cron 83 `activity-goal-alerts-daily` `0 18 * * *` (cron.md). Horário fixo no cron e canal fixo e-mail: index.ts:196-204 lê só `notification_preferences.email` (primeiro ativo), texto hardcoded "às 15h" em :211,:239 (diverge do cron 18h UTC). UI de configuração: `grep -rniE "goal.?alert\|alerta.{0,10}meta" src/components/settings src/pages/Configuracoes.tsx` → 0; src/components/admin/BackendAutomationMonitor.tsx:34 só monitora.| cético: Confirmado: activity-goal-alerts na allowlist (deploy.yml:144) e cron 83 `0 18 * * *` (cron.md:46) com horário fixo; nenhuma UI de configuração de horário/canal encontrada.

### F0038 · UI useTerritories: mapa interativo com edição de polígonos

- **Tipo:** Componente
- **O que os docs afirmam:** Falta mapa interativo com edição de polígonos para useTerritories (UI atual: 1 import).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:66`
- **O que falta:** mapa interativo com edição de polígonos + coluna de geometria; entrada no menu.
- **Evidência:** src/hooks/useTerritories.ts é importado só por src/components/territories/TerritoriesBoard.tsx; montado em src/pages/Territorios.tsx:2,27; rota /territorios em src/routes/AppRoutes.tsx:898; loading (TerritoriesBoard.tsx:21 skeleton) e vazio (:53) presentes. Sem entrada no menu (`grep "'/territorios'" sidebarMenuData.ts` → 0). Mapa/polígonos ausentes: `grep -niE "polygon\|leaflet\|map" TerritoriesBoard.tsx` → só ícone MapPin; tabela territories sem geometria (territories.md colunas 1-7).| cético: Confirmado: rota /territorios em src/routes/AppRoutes.tsx:898; sem entrada em src/components/layout/sidebar/sidebarMenuData.ts (grep territorios → 0); sem mapa/polígono (grep polygon em src → só race/ e podium).

### F3188 · calculate-committee-coverage agendado e extract-committee gravando

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** PARCIAL: 2 chamadores em src/; sem cron.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:205`
- **O que falta:** Incluir calculate-committee-coverage na allowlist (.github/workflows/deploy.yml:144) e criar job pg_cron que a agende; sem isso as chamadas do front em useDealStakeholders.ts:108,126 falham em produção.
- **Evidência:** supabase/functions/calculate-committee-coverage/ existe e é chamada em src/hooks/deal-intelligence/useDealStakeholders.ts:108,126 e useCommitteeCoverage.ts:194; extract-committee-from-call está na allowlist ACTIVE (.github/workflows/deploy.yml:144) e é chamada em useCommitteeCoverage.ts:163. Porém calculate-committee-coverage NÃO está na allowlist deploy.yml:144 e cron.md não tem nenhum job 'committee' (grep → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3189 · Tarefas automáticas para deals estagnados

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Edge create-stagnant-tasks (Service) cria tarefas para deals estagnados; useStagnantTasks exibe.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1004,414`
- **O que falta:** Criar job pg_cron chamando create-stagnant-tasks periodicamente; hoje só roda quando alguém clica o botão em /tarefas.
- **Evidência:** create-stagnant-tasks na allowlist (.github/workflows/deploy.yml:144), insere em tasks (supabase/functions/create-stagnant-tasks/index.ts:141); disparo só manual: src/hooks/useStagnantTasks.ts:19 invoke, botão src/pages/Tarefas.tsx:51 (rota src/routes/AppRoutes.tsx:287). cron.md: grep 'stagnant' → 0 jobs. Doc diz 'tarefas automáticas' e critério exige 'Edge agendada'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0041 · Camada CRM core: pipeline Kanban, stage conversion, SLA de leads, cotações, cadências, comissões/premiações, território, CS

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE descreve a camada 'Operação de venda' com pipeline Kanban, stage conversion, SLA de leads, cotações, cadências automáticas, comissões/premiações, roteamento de território e Customer Success.
- **Fontes:** `docs/ARCHITECTURE.md:41-43`
- **O que falta:** incluir check-lead-sla na allowlist ou remover o cron 81; consumir auto_assign_lead no roteamento.
- **Evidência:** Rotas: AppRoutes.tsx:267 /pipeline, :533 /sla-tracking, :406 /orcamentos, :282 /cadencias, :431 /comissoes, :450 /admin/premiacoes, :541 /lead-routing, :763 /customer-success; páginas sem mock (`grep -ciE "mock\|Math.random\|TODO"` → 0 em Pipeline, SLATrackingPage, LeadRoutingPage, Comissoes, Cadencias, AdminPremiacoes). Ligados: analyze-stage-conversion na allowlist (deploy.yml:144) e chamado por src/hooks/deal-intelligence/useStageConversion.ts:68; process-cadence-tasks na allowlist, cron 78 (*/5) e src/pages/Cadencias.tsx:75; customer-success-360 invocado em src/hooks/customer-success/useCustomerSuccess360.ts:141; usePipeline.ts:158 move estágio via rpc; comissões src/hooks/useCommissionRules.ts:27. Furos: check-lead-sla existe no repo (supabase/functions/check-lead-sla/index.ts) mas FORA da allowlist (`grep check-lead-sla deploy.yml` → 0) enquanto cron 81 a invoca a cada 15 min (cro…

### F0043 · Comparativo: CRM Core completo

- **Tipo:** Doc/config
- **O que os docs afirmam:** Tabela comparativa marca CRM Core como ✅ completo.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:250`
- **O que falta:** Edição completa e exclusão (soft delete deleted_at/deleted_by) de vendas/deals na UI.
- **Evidência:** Clientes têm CRUD completo (src/services/clientService.ts insert/update/soft delete) e atividades também (src/hooks/activities/useActivities.ts:498-510 useDeleteActivity soft delete, usado em src/components/activities/ActivityItemRow.tsx:58,88; docs/soft-delete.md:19 está defasado nesse ponto). Mas vendas/deals não: src/services/salesService.ts:163-247 só lê e insere (único write em :247 insert); updates de sales em src são pontuais (estágio/atribuição em src/components/pipeline/QuickActionsMenu.tsx:114-115, MQL em src/components/sdr/MQLQualificationForm.tsx:78-79); grep de .delete( após from('sales') em src → 0; docs/soft-delete.md:17-18 confirma 'sales (não há delete no frontend)'. A afirmação de docs/GAPS_CLASSE_MUNDIAL.md:250 (CRM Core ✅) não se sustenta pelo critério de CRUD completo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3190 · Edge function auto-reassign-inactive (10 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** auto-reassign-inactive reatribui portfólios de clientes sem guarda de autorização.| Catálogo API.md lista a edge function `auto-reassign-inactive` na categoria "Leads / Roteamento" com auth "segredo interno (cron/service_role) · verify_jwt", método "só POST", payload "—" e resposta "JSON". \| Doc classifica como PARCIAL. Chamador(es): FE components/admin/BackendAutomationMonitor.tsx:59. Sem cron (UI diz "6h diário", AdminSystemStatus.tsx:33). Estratégia "round_robin" é shuffle Math.random (index.ts:250), não rodízio. \| Doc: job aceita só POST autenticado com service_role, limita a 20 RPCs paralelas e usa a RPC atômica; repo não tem agendamento que a invoque. \| Das 24 órfãs, auto-reassign-…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:172-172`, `docs/API.md:204-204`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:55-55`, `docs/auditoria/CONTRATO_ROTEAMENTO_LEADS_2026-08-26.md:23,106`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/estado/10_EDGE_FUNCTIONS.md:326-326` e mais 7
- **O que falta:** Implementar round robin determinístico no servidor (index.ts:256-259) em vez de shuffle Math.random.
- **Evidência:** supabase/functions/auto-reassign-inactive/index.ts existe; está na allowlist de deploy (.github/workflows/deploy.yml:144); ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: Correção da evidência inicial: NÃO é órfã — cron.md:49 job 86 'auto-reassign-inactive-daily' `0 9 * * *` `SELECT public.trigger_internal_edge_job('auto-reassign-inactive')`, com execuções succeeded em 17-19/11 (cron-runs.md:376-382); function na allowlist deploy.yml:144; guarda de auth isAuthorizedCronJob (supabase/functions/auto-reassign-inactive/index.ts:4,62-66) e só POST (index.ts:58). Segue PARCIAL porque a estratégia 'round_robin' (default) é sorteio: index.ts:256-259 `rankedSalespeople.sort(() => Math.random() - 0.5)`.

### F3191 · Edge function geocode-proxy (3 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc classifica como REAL. Chamador(es): FE components/map/ClientsMap.tsx:96. Nominatim + geocode_cache.| Três functions não deployadas aparecem como erro no console do usuário. \| supabase/functions/geocode-proxy existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:118-118`, `docs/agentes/veredicto-branches-vivas-261117.md:122-124`, `docs/prod-readiness.md:343`
- **O que falta:** Colocar geocode-proxy na allowlist de deploy (trocando outra function, limite de 100) para o mapa geocodificar em produção.
- **Evidência:** supabase/functions/geocode-proxy/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/map/ClientsMap.tsx| cético: supabase/functions/geocode-proxy/ existe; chamada em src/components/map/ClientsMap.tsx:96 (montado por src/pages/MapaClientes.tsx); geocode_cache existe com RLS (tables.md:177); mas geocode-proxy NÃO está na allowlist .github/workflows/deploy.yml:144 (conferido nas 100 entradas) → 404 em produção.

### F4045 · agenda_events usada e calendário unificado

- **Tipo:** Hook
- **O que os docs afirmam:** PARCIAL: useAgendaEvents consumido por Agenda.tsx; Calendário de atividades continua só em tasks.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:86`
- **O que falta:** Unificar o calendário para ler tasks além de agenda_events, ou documentar explicitamente que são fluxos separados por design.
- **Evidência:** src/pages/Agenda.tsx importa e usa somente useAgendaEvents (linhas 38, 46, 329, 337, 339); grep "tasks\\|useTasks" em Agenda.tsx → 0 resultados. src/components/tasks/TaskQueue.tsx:34,301 usa o ícone 'Calendar' apenas como decoração em um botão, sem nenhuma view de calendário.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4051 · Hook useActivityGoals (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: src/hooks/activities/useActivities.ts e activities/useActivityGoals.ts. AMBOS: useActivityGoals.ts → ActivityGoalEditDialog.tsx:15; useActivities.ts → ActivityStats.tsx:2.| Doc lista o hook `useActivityGoals.ts` — metas de atividade.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:417`, `docs/DOCUMENTACAO_SISTEMA.md:364`
- **O que falta:** Unificar as duas definições de useActivityGoals (useActivityGoals.ts:48 vs useActivities.ts:377) em uma só e redirecionar todos os imports para ela.
- **Evidência:** Duas definições de useActivityGoals coexistem e são consumidas por componentes diferentes (confirmado lendo os dois arquivos e os imports): `export function useActivityGoals()` em src/hooks/activities/useActivityGoals.ts:48 — importada por ActivityGoalEditDialog.tsx:12-13, ArenaPulseFeed.tsx:4, ArenaAITips.tsx:6, ActivityVersusDuel.tsx:5, DailyActivityRanking.tsx:27, PredictiveVelocity.tsx:4, EnhancedActivityCard.tsx:6, MetasAtividades.tsx:22; e `export const useActivityGoals = (salespersonId?: string) =>` em src/hooks/activities/useActivities.ts:377 — importada separadamente por ActivityStats.tsx:2 e ActivityGoalForm.tsx:6-9,15.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4053 · Hook useClient360 (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** src/hooks/crm/useClient360.ts:41,54,80 lê sales (954) e activities (2.228).| useClient360.ts:41-52 conta leads, propostas e perdidas como pedidos; BLOQUEADO porque a PR #429 toca o mesmo arquivo; corrigir após a #429.
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:25-25`, `docs/prod-readiness.md:1003`
- **O que falta:** Filtrar `sales` por status de venda ganha/concluída antes de calcular ordersCount, ltv, averageTicket, spendingHistory, priceSensitivity e demais métricas derivadas em src/hooks/crm/useClient360.ts (linhas 40-96, 103-180); hoje o Client360 mistura leads/propostas/perdidas com vendas ganhas no LTV e no nº de pedidos.
- **Evidência:** src/hooks/crm/useClient360.ts:73 (`ltvValue = sales.reduce((acc, sale) => acc + Number(sale.amount|\| 0), 0)`) e :84 (`ordersCount = sales.length`) somam/contam TODAS as linhas de `sales` do cliente (query sem filtro de status em :40-51), sem excluir leads/propostas/perdidas. `grep -n isWonSaleStatus src/hooks/crm/useClient360.ts` → 0 resultados. Tabela real `public.sales` (snapshot tables/public/sales.md:24) tem `status text not null default 'pending'`, ou seja a tabela guarda registros não concluídos. O próprio docs/prod-readiness.md:1008 confirma o bug como aberto: "Cliente 360 conta leads, propostas e perdidas como 'pedidos'/'última compra' (`useClient360.ts:41-52`) \| anterior à #441 \| BLOQUEADO: a PR aberta #429 toca o mesmo arquivo (regra 5.3); corrigir após a #429" — ou seja, a própria documentação do projeto declara a falha pendente, não corrigida.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3197 · Hook useFollowUpData (5 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** NÃO INICIADO: useFollowUpData.ts:86-107 fórmula fixa.| select('_') sem .limit()/range; useFollowUpLeads carrega todas as sales abertas + tasks + activities. \| L645 NI: useFollowUpData.ts:14-17. \| select('_').maybeSingle() sem .eq() → PGRST116 ou linha arbitrária. \| healthScore = clamp(100 - daysInactive*5 + score/10); não lê deal_health_scores (900 linhas).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:88`, `docs/auditoria/RELATORIO_FALHAS.md:624-628`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:308`, `docs/auditoria/RELATORIO_FALHAS.md:645-648`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:179-181`
- **O que falta:** Ler deal_health_scores em vez da fórmula fixa; paginar/agregar no servidor (limit/range ou RPC); garantir linha única em follow_up_settings.
- **Evidência:** arquivo src/hooks/follow-up/useFollowUpData.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: Evidência inicial ('não consta em hooks.json') é irrelevante; o PARCIAL se sustenta por: src/hooks/follow-up/useFollowUpData.ts:87-90 healthScore = clamp(100 - daysInactive*5 + score/10) (fórmula fixa, não lê deal_health_scores — grep deal_health no arquivo → 0); queries sem limit/range em :28-36 (sales), :39-42 (tasks), :55-59 (activities); :14-17 follow_up_settings select('*').maybeSingle() sem filtro (policy SELECT true, tables/public/follow_up_settings.md:56-63). Hook montado em src/pages/FollowUpInteligente.tsx e settings/FollowUpSettings.tsx.

### F0048 · Listagens com filtro explícito de owner

- **Tipo:** Hook
- **O que os docs afirmam:** L612 P: depende de RLS.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:277`
- **O que falta:** decisão do dono se filtro explícito é requisito; se sim, .eq por owner nas listagens principais.
- **Evidência:** Listagens principais sem filtro explícito de owner: src/services/clientService.ts:39,53 (só deleted_at), src/hooks/usePipeline.ts:114 filtra salesperson_id apenas quando filters.salespersonId é informado, src/hooks/useQuotes.ts / src/hooks/suppliers/useSupplierQueries.ts / src/hooks/useProducts.ts (`grep salesperson_id\|owner_id\|user_id` → 0 em consultas de lista). Só tasks filtra por padrão (src/hooks/tasks/useTaskQueries.ts:35,62). Isolamento depende de RLS: tables/public/clients.md policy SELECT `id IN (client_portfolio do vendedor) OR is_admin_or_manager`. Doc docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:277 (L612) mantém 'P: depende de RLS'.| cético: Sem evidência nova; listagens dependem de RLS (A_planos_execucao.md:277 'P: depende de RLS').

### F4066 · Todos os caminhos de criação de tarefa usam fallback do vendedor logado e não engolem erro (#469)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Implementar fallback para o vendedor logado (ex.: via RPC `get_current_salesperson_id`, já usado em outros pontos do app) quando `salespersonId` não é informado em src/hooks/win-loss/useInsightTaskCreation.ts:44, e no componente chamador InsightCreateTaskModal.tsx quando `defaultAssigneeId` e `assignee` estão vazios.
- **Evidência:** src/hooks/win-loss/useInsightTaskCreation.ts:44 (`salesperson_id: salespersonId ?? null`) — não há fallback para o vendedor logado quando `salespersonId` é null/undefined; o único chamador, src/components/win-loss/InsightCreateTaskModal.tsx:55/64/74 (`assignee` parte de `defaultAssigneeId ?? ''`, enviado como `salespersonId: assignee|\| null`), também não injeta o vendedor logado quando nenhum responsável é escolhido. docs/prod-readiness.md:1012 confirma a lacuna registrada e não corrigida nesta rodada: "#469: Outros caminhos de criação de tarefa continuam sem o fallback do vendedor logado e um deles engole o erro." (A correção da #469 citada em prod-readiness.md:975 foi em `useTaskMutations.ts:27`, arquivo diferente de `useInsightTaskCreation.ts`.)
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0053 · Geocoding de endereços de clientes via nominatim.openstreetmap.org → edge function com cache

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc aponta ClientsMap.tsx:98 envia endereços reais a Nominatim público (LGPD, sem SLA, exige User-Agent); ação: mover geocoding para edge function com cache.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:195,201,351`
- **O que falta:** Incluir geocode-proxy na allowlist de .github/workflows/deploy.yml:144, deployar e confirmar uma linha gravada em geocode_cache.
- **Evidência:** Front não chama Nominatim: src/components/map/ClientsMap.tsx:88-96 invoca supabase.functions.invoke('geocode-proxy'); grep -rn nominatim src → 0. Edge supabase/functions/geocode-proxy/index.ts:26 (NOMINATIM_URL), :124 e :156 (cache em geocode_cache), :143 (User-Agent 'PromoChampions-geocode-proxy/1.0'), :95 (getUserClient, autenticada). PORÉM 'geocode-proxy' não está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep geocode deploy.yml → 0) → não roda em produção; public.geocode_cache tem 0 linhas (contexto/supabase/stats.md:369).| cético: Confirmado. Front não chama Nominatim: src/components/map/ClientsMap.tsx:88-89,96 usa supabase.functions.invoke('geocode-proxy'). Edge tem cache e User-Agent: supabase/functions/geocode-proxy/index.ts:26,124,142-143,156. Mas 'geocode-proxy' não está na allowlist ACTIVE (grep -o 'geocode-proxy' .github/workflows/deploy.yml → 0; activity-goal…

### F0054 · Integração externa: Nominatim / OpenStreetMap (geocode-proxy)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 1 função (geocode-proxy) não publicada (0/1); /mapa-clientes depende dela. Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:870`
- **O que falta:** Deployar geocode-proxy (allowlist deploy.yml:144), validar OPTIONS 200/204 e uma chamada real com linha em geocode_cache.
- **Evidência:** Edge existe (supabase/functions/geocode-proxy/index.ts, 178 linhas, OPTIONS+POST, verify_jwt true — contexto/codigo/edge-functions.json:3236-3250) e tabela public.geocode_cache existe com RLS deny-all para anon/authenticated e grants só service_role (contexto/supabase/tables/public/geocode_cache.md; policies.md:416; grants.md:544). Não publicada: ausente na allowlist deploy.yml:144. Sem segredo necessário (env: [] em edge-functions.json). Chamada real ao provedor não exercida: geocode_cache 0 linhas (stats.md:369). /mapa-clientes depende dela (ClientsMap.tsx:96).| cético: Confirmado. Edge supabase/functions/geocode-proxy/index.ts existe (Nominatim em :26, :142-143). Tabela public.geocode_cache existe com RLS (tables.md:177), 0 linhas (stats.md:369), ou seja, nenhuma chamada real ao provedor registrada. Fora da allowlist deploy.yml:144 (grep → 0).

### F0058 · Alertas de metas de atividade

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Edge activity-goal-alerts (JWT) alerta sobre metas de atividade.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:999`
- **O que falta:** 1) Cadastrar um e-mail ativo em /relatorios-email (tabela notification_preferences). 2) Confirmar o segredo RESEND_API_KEY nas Edge Functions (não verificável aqui). 3) Depois disso, confirmar uma linha em email_logs com function_name='activity-goal-alerts'. Opcional: notificação dentro do app para gestor e vendedor, que hoje não existe.
- **Evidência:** O código e o agendamento estão completos. A função supabase/functions/activity-goal-alerts/index.ts lê salespeople (:85-89), activity_goals (:99) e activities (:110-111), monta a alertList, envia e-mail via Resend (:245-266) e grava em email_logs (:270-280). Ela está na allowlist ACTIVE (.github/workflows/deploy.yml:144). O cron 83 'activity-goal-alerts-daily' roda 0 18 * * * via trigger_internal_edge_job (supabase/cron.md:46); as execuções de 17 a 19/11 deram succeeded (cron-runs.md:349-355), mas a mensagem '1 row' só prova que a chamada HTTP foi agendada. activity_goals existe com RLS e tem 9 linhas (tables.md:19; stats.md:120). Porém o único canal de saída é um e-mail ao admin, e ele só sai se houver RESEND_API_KEY E uma linha ativa em notification_preferences (index.ts:196-206); sem isso a função só registra 'no_admin_email_configured' (:288). No banco real, notification_preferences…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0059 · Fila/integração automation_runs com tráfego (39 linhas, último 2026-08-15 13:32:45)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Uma das 7 (de 36) tabelas de fila/integração que já receberam registro; último em 2026-08-15 13:32:45.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:555-555`
- **O que falta:** Cron ou trigger que invoque execute-workflow nos eventos de automation_workflows, para que o fluxo seja contínuo.
- **Evidência:** Tabela public.automation_runs existe, RLS com 2 policies (contexto/supabase/tables/public/automation_runs.md), ~40 linhas (stats.md:104; doc dizia 39 em 15/08). Quem insere: supabase/functions/execute-workflow/index.ts:91,165 (na allowlist deploy.yml:144). Chamador único é o front sob ação manual: src/hooks/automation/useAutomationWorkflows.ts:205. ausente: grep 'execute-workflow' em contexto/supabase/cron.md e triggers.md → 0 (nenhum agendamento ou trigger dispara workflows automaticamente).| cético: Confirmado. public.automation_runs tem ~40 linhas (stats.md:104), contra 39 em 15/08, o que indica fluxo quase parado. Nenhum agendamento ou trigger SQL grava ou dispara: grep -rln 'automation_runs\|execute-workflow' em contexto/supabase/functions, cron.md, triggers.md e webhooks.md → 0. Quem insere: supabase/functions/execute-workflow/index.ts, automation-suggestions e behavioral-analysis…

### F0061 · Lembretes configuráveis de eventos

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Lembretes para eventos da agenda.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:114-114`
- **O que falta:** Campo configurável no formulário da Agenda e cron/edge que notifique em start_at - reminder_minutes_before.
- **Evidência:** Coluna existe: public.agenda_events.reminder_minutes_before integer default 15 (contexto/supabase/tables/public/agenda_events.md:30); tipada em src/hooks/calendar/useAgendaEvents.ts:21,34. Mas a UI não expõe o campo (grep reminder_minutes_before src/pages/Agenda.tsx → 0; Agenda.tsx:53-61 só usa 'reminder' como tipo de evento) e nenhum processo dispara: grep -iE 'remind\|lembre' contexto/supabase/cron.md → 0; ls supabase/functions| grep -iE 'remind\|lembre' → 0; único uso é qbr-scheduler/agenda-event.ts:22 gravando 1440 fixo. \| cético: Confirmado. A coluna existe: agenda_events.reminder_minutes_before (tables/public/agenda_events.md:30). Ela só é usada em src/hooks/calendar/useAgendaEvents.ts e supabase/functions/qbr-scheduler/agenda-event.ts (grep -rln 'reminder_minutes\|reminder_at\|remind_at' src supabase/functions). Nenhum processo dispara: grep -i 'remind' cron.md → 0; nenhuma edge…

### F0062 · Onboarding workflows para novos vendedores

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta workflow de onboarding de vendedor.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:198`
- **O que falta:** Persistir progresso e dismiss por usuário, etapas configuráveis pelo gestor e tour guiado.
- **Evidência:** Existe checklist: src/hooks/useOnboardingChecklist.ts:19-45 deriva 4 etapas (perfil, primeiro lead, primeira venda, meta) de dados reais em salespeople/sales/sales_goals; src/components/onboarding/OnboardingChecklist.tsx montado em src/pages/Index.tsx:189 com barra de progresso (OnboardingChecklist.tsx:79). Faltas: dismiss em useState local (OnboardingChecklist.tsx:14, não persiste), sem tour/etapas configuráveis; tabelas onboarding_journeys/onboarding_steps são de onboarding de contas (CS), alimentadas por onboarding-launcher (supabase/functions/onboarding-launcher/index.ts:49,97,151,174), não de vendedores.| cético: Confirmado. OnboardingChecklist está montado em src/pages/Index.tsx:5,189. O dismiss fica só em useState local (src/components/onboarding/OnboardingChecklist.tsx:14,17), sem persistir. Não há tour: grep 'react-joyride\|driver.js\|shepherd\|OnboardingTour' src package.json …

### F3202 · Rota /abm (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Hierarquia de contas Strategic/Enterprise/Mid-Market/SMB.| Doc: menu aponta para `/engagement/abm`; `/abm` ficou sem nenhum link (página duplicada). \| NÃO INICIADO (20/20): rota /abm existe mas sem link/menu; só mapas de título/prefetch. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| Rota /abm (AppRoutes.tsx:155) renderiza src/pages/AccountBasedSelling.tsx; sem role explícito (só autenticação global). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=1 useQuery=1 mut=1 (árvore 12 arq.) \| API.md declara a rota `/abm` renderizando o componente AccountBasedSelling com acesso "autenticado". \| Account…
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:576-578`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:24-24`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/prod-readiness.md:76`, `docs/estado/01_FRONTEND_ROTAS.md:86-86`, `docs/API.md:327-327` e mais 1
- **O que falta:** Remover /abm (duplicada) ou redirecionar para /engagement/abm; hoje só acessível por URL.
- **Evidência:** rota /abm → src/pages/AccountBasedSelling.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: src/routes/AppRoutes.tsx:379 `/abm` → AccountBasedSelling (useAccounts, src/pages/AccountBasedSelling.tsx:60,112; accounts com RLS, tables.md:13); nenhum link: grep "'/abm'" em src → só AppRoutes.tsx:379; menu aponta para /engagement/abm (sidebarMenuData.ts:118,193), que é outra página.

### F3203 · Rota /territorios (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Territórios geográficos.| Rota /territorios (AppRoutes.tsx:253) renderiza src/pages/Territorios.tsx; sem role explícito (só autenticação global). Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=1 useQuery=1 mut=0 (árvore 9 arq.) \| API.md declara a rota `/territorios` renderizando o componente Territorios com acesso "autenticado". \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| TerritoriesBoard.tsx:13 via useTerritories.ts:33,53 sobre sales_territories (8) e territory_history (0); tabela territories (18) não é lida. \| NÃO INICIADO (20/20): rota /territorios existe mas sem link/menu; só mapas de tí…
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:441-443`, `docs/estado/01_FRONTEND_ROTAS.md:175-175`, `docs/API.md:416-416`, `docs/prod-readiness.md:239`, `docs/estado/04_DOMINIO_ANALYTICS_BI.md:222`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`
- **O que falta:** Entrada de menu/link para /territorios (ou remoção) e unificar territories vs sales_territories.
- **Evidência:** rota /territorios → src/pages/Territorios.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: src/routes/AppRoutes.tsx:898 `/territorios` → Territorios (src/pages/Territorios.tsx:2,27 TerritoriesBoard); dados reais via src/hooks/useTerritories.ts:33 (sales_territories) e :55 (territory_history); sem link/menu: grep "'/territorios'" em src → só AppRoutes.tsx:898 e RouteTracker.tsx:36 (mapa de título); sidebarMenuData.ts só tem /territory-optimization (:282). Tabela public.territories (tables.md:361) não é lida.

### F4086 · Tela AccountDetail com deal health e win probability calibrada

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Contas e negócios: página AccountDetail exibe deal health e probabilidade de ganho calibrada.
- **Fontes:** `docs/agentes/mapa-do-sistema.md:11`
- **O que falta:** AccountDetail.tsx existe, está roteado (rota /engagement/abm/:accountId) e renderiza ABM (score, cobertura, comitê), mas não exibe deal health nem win probability calibrada — essas métricas vivem em telas separadas (PipelineBoard e revenue-intelligence/calibration). Falta integrar essas seções em AccountDetail para que a afirmação do doc corresponda a uma tela única, ou separar as três afirmações no mapa-do-sistema.md como artefatos distintos.
- **Evidência:** src/pages/AccountDetail.tsx (arquivo completo, 115 linhas, lido): só usa useAccount/useAccountSummary (@/hooks/engagement/useAccountEngagement, linha 7) e renderiza AccountScoreBadge, AccountCoverageBar, BuyingCommitteeCard (linhas 8-10, 74, 87-91, 101) — engajamento ABM (score, cobertura, comitê de compra). Nenhuma menção a 'deal health' ou 'win probability' no arquivo (confirmado por grep direcionado: 0 resultados). Os hooks useDealProbability (src/hooks/useDealProbability.ts) e useWinProbabilityCalibration (src/hooks/revenue/useWinProbabilityCalibration.ts) só são importados em src/components/pipeline/PipelineBoard.tsx e em src/components/revenue-intelligence/calibration/*.tsx (CalibrationCurveChart.tsx, WinProbabilityCalibrationPanel.tsx, RecalibratedDealsList.tsx, CalibrationVarianceTable.tsx) — telas distintas de AccountDetail. A única fonte citada para o item, docs/agentes/mapa-d…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0064 · UI useGoals: página unificada de metas (hoje espalhada)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta página unificada de metas (hoje espalhada) para useGoals (UI atual: 5 imports (parcial)).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:76`
- **O que falta:** Página única que junte as metas com estados de erro e vazio; ou corrigir a doc, já que useGoals não existe.
- **Evidência:** Hook 'useGoals' não existe: grep -rn 'export function useGoals(' src → 0 (ls src/hooks: useMicroGoals, useProgressiveGoals, useActivityGoals, useGoalsDashboard, useNextGoal). Página /metas existe (AppRoutes.tsx:882-885, sidebarMenuData.ts:102) usando useGoalsDashboard com skeleton de loading (src/pages/Metas.tsx:30,55-57), mas sem estado de erro (grep isError Metas.tsx → 0); metas de atividade seguem em rota separada /metas-atividades (AppRoutes.tsx:889; menu :327).| cético: Confirmado. ausente: grep -rnE '\buseGoals\b' src → 0. A página /metas existe (AppRoutes.tsx:882; sidebarMenuData.ts:102), mas sem estado de erro (grep 'isError\|error' src/pages/Metas.tsx → 0). As metas de atividade ficam em rota separada /metas-atividades (AppRoutes.tsx:889; sidebarMenuData.ts:327).

### F0066 · Definição única de deal em risco

- **Tipo:** Service/lib
- **O que os docs afirmam:** Quatro definições de "deal em risco".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:136`
- **O que falta:** Módulo canônico de deal em risco consumido por useInactiveDeals, detect-stuck-deals, detect-at-risk-deals e calculate-deal-health.
- **Evidência:** Seguem definições distintas de deal em risco: (1) src/hooks/useInactiveDeals.ts:99-109,181-185 por mild/moderate/critical_days de regras de inatividade; (2) supabase/functions/detect-stuck-deals/index.ts:23 'stuck' se horas >= p75; (3) supabase/functions/detect-at-risk-deals/index.ts:215 riskLevel 'high' se hoursSinceLastActivity > 72; (4) supabase/functions/calculate-deal-health/index.ts:48-49 'at_risk' se score >= 25, senão 'critical'. O contrato compartilhado existente (src/lib/winloss/riskSeverity.ts:1-12 → _shared/winloss-contract.ts) cobre só severidade de padrões win/loss. ausente: grep -rn 'isDealAtRisk\|computeDealRisk\|getDealRisk' src → 0.| cético: Confirmado. Não há módulo compartilhado: ls supabase/functions/_shared \| grep -iE 'risk\|health\|stuck' → só campaign-health.ts (campanhas); ls src/lib \| grep -iE 'risk\|health\|stuck' → 0; grep -rlnE 'dealRisk\|deal-risk' src/li…

### F0067 · Mapas Leaflet + react-leaflet (clusters de clientes)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Mapas de clientes com Leaflet e clusters.
- **Fontes:** `docs/agentes/mapa-do-sistema.md:91`
- **O que falta:** Deployar geocode-proxy.
- **Evidência:** Dependências em package.json:127-128,139 (leaflet, leaflet.markercluster, react-leaflet) e tipos :108-109. src/components/map/ClientsMap.tsx lê clients reais com lat/lng (:200-203) e usa L.markerClusterGroup (:125-129); montado em src/pages/MapaClientes.tsx → rota /mapa-clientes (AppRoutes.tsx:269) e menu (sidebarMenuData.ts:129,213,298). Geocodificação de clientes sem lat/lng chama 'geocode-proxy' (ClientsMap.tsx:96,209-223), que NÃO está na allowlist ACTIVE (deploy.yml:144) → em produção novos clientes não ganham marcador.| cético: Confirmado. package.json:108-109,127-128,139 tem leaflet, markercluster e react-leaflet. Rota /mapa-clientes em AppRoutes.tsx:269 e menu em sidebarMenuData.ts:129. ClientsMap lê clients reais com lat/lng (ClientsMap.tsx:197-207). A geocodificação dos clientes sem coordenada (:209-223) depende de geocode-proxy, que está fora da allowlist deploy.yml:144.

### F3209 · Account hierarchy (matriz/filiais)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta hierarquia de contas.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:77`
- **O que falta:** Falta um campo para escolher a conta-mãe na criação e edição da conta (useAccounts.ts e AccountBasedSelling.tsx) e uma visão em árvore de matriz e filiais. A tela /abm também precisa de link no menu. A tabela clients continua sem coluna de matriz.
- **Evidência:** A hierarquia está em accounts (ABM), não em clients: coluna tables/public/accounts.md:21 (parent_account_id), FK em :50 e índice em :82. Em clients não existe coluna de matriz (grep parent tables/public/clients.md → 0 resultados). No front, o tipo está em src/hooks/abm/useAccounts.ts:15 e o único uso na tela é o selo 'Subsidiária' em src/pages/AccountBasedSelling.tsx:434-437. Nenhum formulário grava o campo: grep -rn parent_account_id src supabase/functions, fora types.ts → só useAccounts.ts:15, AccountBasedSelling.tsx:434 e o teste. A tela fica na rota /abm (src/routes/AppRoutes.tsx:379), mas o menu aponta para /engagement/abm (sidebarMenuData.ts:118,193), que monta AccountBasedEngagement (AppRoutes.tsx:335-336).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4117 · CHECK sales_territories.territory_type = niche usado

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Valor niche sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:233`
- **O que falta:** Formulário de criação/edição de território (TerritoriesBoard.tsx e afins) precisa oferecer 'niche' como opção de territory_type; hoje nenhum writer do código usa esse valor.
- **Evidência:** CHECK permite 'niche' (sales_territories_territory_type_check), mas src/components/territories/TerritoriesBoard.tsx:28-31 só mapeia ícones region/product/segment (niche cai no fallback region, linha 46); grep -rn 'niche' em src/**/_.ts_ não achou formulário de territórios que ofereça essa opção (único domínio encontrado foi ICPConfigForm.tsx, preferred_niches do ICP, assunto diferente).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4120 · Colunas integralmente nulas em activities: delete_reason, deleted_at, deleted_by, mql_qualified_at

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia activities: delete_reason, deleted_at, deleted_by, mql_qualified_at. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** delete_reason e mql_qualified_at em activities continuam sem nenhum produtor; deleted_at/deleted_by já são exercitados por useActivities.ts:508, então o critério não é satisfeito para as 4 colunas em conjunto.
- **Evidência:** deleted_at/deleted_by TÊM produtor real: src/hooks/activities/useActivities.ts:497,508 (.update({deleted_at, deleted_by}) no soft-delete). delete_reason e mql_qualified_at NÃO têm produtor: grep -rn 'delete_reason'/'mql_qualified_at' em src/**/_.ts_ e supabase/functions/**/*.ts só retorna src/integrations/supabase/types.ts (tipos gerados) e src/test/factories.ts (fixture) — nenhum insert/update real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4121 · Colunas integralmente nulas em clients: activated_at, delete_reason, deleted_at, deleted_by...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia clients: activated_at, delete_reason, deleted_at, deleted_by, last_enrichment_id, last_interaction_at, user_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** activated_at, delete_reason, last_enrichment_id e last_interaction_at em clients continuam sem produtor; user_id/deleted_at/deleted_by já são exercitados (clientService.ts:95,123), critério misto não satisfeito para as 7 colunas.
- **Evidência:** user_id, deleted_at e deleted_by TÊM produtor: src/services/clientService.ts:95 (createClient grava user_id), :123 (deleteClient grava deleted_at/deleted_by). activated_at (só lido em src/hooks/crm/useClientPortfolio.ts:36), delete_reason e last_enrichment_id (0 ocorrências fora de types.ts/factories.ts) e last_interaction_at em clients (único hit real, supabase/functions/extract-deal-stakeholders/index.ts:233, grava em deal_stakeholders, não em clients) não têm produtor.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4122 · Colunas integralmente nulas em salespeople: avatar_url

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia salespeople: avatar_url. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Nenhum fluxo de upload/edição de avatar para salespeople existe no código — só consumo da coluna para exibição; falta o producer (tela de upload + storage + update).
- **Evidência:** grep -rn 'avatar_url' em src/**/_.ts_ e supabase/functions/**/*.ts retorna só leituras/exibição (ex.: src/pages/Vendedores.tsx:242, src/components/settings/RoleManagement.tsx:103, dezenas de outros) e repasses de dado entre hooks; nenhuma ocorrência de update/insert/upload de avatar_url em salespeople em todo o repositório.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4123 · Colunas integralmente nulas em tasks: client_id, completed_at, deleted_at, due_time...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia tasks: client_id, completed_at, deleted_at, due_time, source_insight_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** tasks.deleted_at não tem fluxo de soft-delete implementado (só filtrado, nunca escrito) — nenhuma função deleteTask existe. As demais 4 colunas (client_id, completed_at, due_time, source_insight_id) já têm produtor real, corrigindo o parecer cético nesse ponto; mas a ausência de writer para deleted_at já basta para não ser IMPLEMENTADO pleno.
- **Evidência:** client_id/completed_at/due_time TÊM produtor real (src/hooks/tasks/useTaskMutations.ts:46,48,89,91,94-95,141,164; CreateTaskDialog.tsx). source_insight_id TAMBÉM tem produtor, contrariando o parecer cético que alegou '0 ocorrências': src/hooks/win-loss/useInsightTaskCreation.ts:45 insere em tasks com source_insight_id, hook usado por src/components/win-loss/InsightCreateTaskModal.tsx:46, montado em src/components/win-loss/ActionableInsightsPanel.tsx:231. Já tasks.deleted_at não tem produtor: src/hooks/tasks/useTaskQueries.ts:29,56 só filtram '.is(deleted_at, null)'; busca por 'deleteTask' e update em 'tasks' não encontrou nenhuma mutação que grave deleted_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4124 · Colunas integralmente nulas em teams: delete_reason, deleted_at, deleted_by

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia teams: delete_reason, deleted_at, deleted_by. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** teams.delete_reason continua sem nenhum produtor no código; deleted_at/deleted_by já são exercitados (useTeams.ts:196-197), critério misto não satisfeito para as 3 colunas em conjunto.
- **Evidência:** deleted_at/deleted_by TÊM produtor: src/hooks/useTeams.ts:193-199 (.update({deleted_at, deleted_by}) no soft-delete de equipe). delete_reason NÃO tem produtor: grep -rn 'delete_reason' em src/hooks/useTeams.ts, src/components/teams/**/_.ts_ e supabase/functions/**/*.ts retorna 0 ocorrências fora de types.ts/factories.ts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3210 · Custom fields para vendedores

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Campos personalizados.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:429-429`
- **O que falta:** Falta uma tela, ou um caminho que rode em produção, para preencher o valor do campo de cada vendedor. Hoje dá para definir o campo, mas não para preencher: a única escrita está em ranking-api, que não está deployada.
- **Evidência:** As tabelas existem com outros nomes e têm RLS: tables.md:359 (public.team_custom_fields) e tables.md:309 (public.salesperson_custom_field_values). A definição dos campos funciona: src/components/settings/CustomFieldsManager.tsx:53,67,89 faz select, insert e update, e o componente está montado em src/pages/Configuracoes.tsx:301 (rota /configuracoes, AppRoutes.tsx:953). Os valores só são lidos, em src/hooks/sales/useSalespersonCustomFields.ts:22,31. A única gravação de valores está em supabase/functions/ranking-api/index.ts:324-334, e ranking-api não está na allowlist ACTIVE de .github/workflows/deploy.yml:144, que só tem notify-ranking-position.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3211 · Disputas e métricas por território

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Registro de disputas e métricas territoriais.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:444-444`
- **O que falta:** Falta alimentar sales_territories, incluindo is_contested e as métricas, e corrigir sync_territory_ownership (coluna name → territory_name). Também falta criar o registro de disputas: hoje existe só o selo, sem dado que o acenda.
- **Evidência:** A tela existe: rota /territorios (AppRoutes.tsx:898), que lê sales_territories e territory_history em src/hooks/useTerritories.ts:33 e :55 e mostra o selo 'Disputado' em src/components/territories/TerritoriesBoard.tsx:138-144. A tabela sales_territories tem RLS (tables.md:304), coluna territory_name (sales_territories.md:20) e is_contested (:26). Mas nada grava em sales_territories: não há insert nem update em src ou supabase/functions (só leituras em useTerritories.ts:33 e territory-optimization/index.ts:131), e grep -rl is_contested functions/ → 0 resultados. Os gatilhos de venda escrevem em public.territories (triggers.md:272-273,292; private/update_territory_conquests:37). A função sync_territory_ownership busca 'FROM public.sales_territories WHERE name' (sync_territory_ownership__12ae32cb1ec02d01.sql:34), mas essa coluna não existe, e o erro é engolido por 'EXCEPTION WHEN OTHERS TH…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F0068 · Etapa 62 do plano: Persistir onboarding

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Modelar ownership, etapas e auditoria ou remover a promessa da rota. Saída esperada: reload/multiusuário preserva estado. Gate: autorização de modelo DB.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:736-736`
- **O que falta:** Ligar a página a onboarding_journeys e onboarding_steps, remover os dados fictícios e tratar loading, erro e vazio; ou remover a rota.
- **Evidência:** Rota /onboarding-tracking (AppRoutes.tsx:925-926) e menu 'Onboarding' (sidebarMenuData.ts:305) existem, mas src/pages/OnboardingTracking.tsx:42-69 inicializa useState com dados fictícios ('Empresa Alpha', 'Corp Beta') e milestones fixos; grep 'from(\|rpc(\|invoke' OnboardingTracking.tsx → 0 → nada persiste (reload perde estado). Tabelas public.onboarding_journeys (~100 linhas) e onboarding_steps (0 linhas) existem com RLS (policies.md:520-523; stats.md:69,381) mas a página não as usa.| cético: Confirmado. src/pages/OnboardingTracking.tsx:41-68 parte de dados fictícios ('Empresa Alpha', 'Corp Beta') em useState. grep 'from(\|rpc(\|invoke\|useQuery' OnboardingTracking.tsx → 0, ou seja, nada persiste. A rota está montada (AppRoutes.tsx:926).

### F3212 · Multi-contact per account com roles

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta múltiplos contatos por conta com papéis (Decisor, Influenciador, Champion, Bloqueador).
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:78`
- **O que falta:** Falta um caminho no menu até a edição de contatos e papéis: ligar /abm no sidebarMenuData.ts ou pôr a edição em AccountDetail/BuyingCommitteeCard. Os contatos pertencem a accounts (ABM), não a clients.
- **Evidência:** Os contatos com papel existem por conta ABM: public.account_contacts tem RLS (tables.md:11), coluna buying_role com CHECK decision_maker/champion/influencer/blocker/user/technical (account_contacts.md:26,44) e FK para accounts (:43). O cadastro funciona em src/hooks/abm/useAccounts.ts:260-261 (insert), :288-289 (update) e :311 (delete), com os rótulos Decisor/Champion/Influenciador/Bloqueador em src/pages/AccountBasedSelling.tsx:86-93. Essa tela só abre pela rota /abm (AppRoutes.tsx:379), que não tem link no menu (sidebarMenuData.ts:118,193 apontam para /engagement/abm). A tela que está no menu, AccountDetail (AccountDetail.tsx:101 → BuyingCommitteeCard), só mostra os papéis: grep insert/update/onClick em BuyingCommitteeCard.tsx → 0 resultados. Não existe tabela de contatos por cliente: grep client_contacts tables.md → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3213 · Status ativo/inativo e fonte do cliente no Portfólio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Campos de status e fonte por cliente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:109-109`
- **O que falta:** Falta exibir, filtrar e editar a fonte (client_portfolio.source ou lead_source) na tabela do Portfólio (PortfolioTableRow.tsx, Portfolio.tsx). O status já está completo.
- **Evidência:** Status e fonte ficam em public.client_portfolio, que tem RLS (tables.md:79): status em client_portfolio.md:23, source em :27, is_active em :30 e lead_source em :31. O status está completo: alternância em src/components/portfolio/PortfolioTable.tsx:120-125, pela RPC update_client_portfolio_status (functions.md:376; src/hooks/crm/useClientPortfolio.ts:67), e filtro em src/pages/Portfolio.tsx:33. Rota /portfolio em AppRoutes.tsx:272, menu em sidebarMenuData.ts:300. A fonte não aparece na tela: grep source src/components/portfolio src/pages/Portfolio.tsx → só AssignClientDialog.tsx:53 (grava 'manual' fixo).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F4133 · Tabela client_interactions (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `created_by` UUID em `client_interactions`; não existe no snapshot real (tables/public/client_interactions.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DATA_DICTIONARY.md:1691`, `docs/estado/11_DADOS_BANCO.md:170-170`
- **O que falta:** send-quote-to-client precisa ser adicionada à allowlist ACTIVE de .github/workflows/deploy.yml (linha 144) para que client_interactions receba dados reais em produção; hoje a tabela tem RLS mas nenhum escritor ativo em produção.
- **Evidência:** O único writer de client_interactions em todo o código é supabase/functions/send-quote-to-client/index.ts:242 (insert). Confirmado: 'send-quote-to-client' NÃO aparece na allowlist ACTIVE de .github/workflows/deploy.yml:144 (grep -o 'send-quote-to-client' .github/workflows/deploy.yml → 0 resultados) — a função não é deployada em produção, então o único caminho de escrita da tabela está inerte. O único leitor (src/components/clients/ClientTimeline.tsx:94) só consome, não grava.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4135 · Tabela critical_moment_notifications (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Estado real 2026-11-20: existe no banco (0 linhas).| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DEAD_TABLES.md:57`, `docs/estado/11_DADOS_BANCO.md:174-174`
- **O que falta:** Backend grava notificações reais via trigger, mas não existe UI (sininho/lista de notificações) que leia critical_moment_notifications — falta o consumidor front-end; por isso é PARCIAL, não IMPLEMENTADO (falta o fio da UI) nem NAO_IMPLEMENTADO (há produtor funcional no banco).
- **Evidência:** Correção ao parecer cético (sua premissa de 'zero produtor/consumidor em lugar nenhum' está errada): HÁ produtor real no banco — trigger trg_notify_critical_moment (AFTER INSERT em call_critical_moments) executa private.notify_critical_moment_created(), que insere em critical_moment_notifications (snapshot contexto supabase/triggers.md:60; migration supabase/migrations/20260417202813_6803938d-e003-42c1-8b38-f8515132e8f5.sql:77,87). Porém não há NENHUM consumidor: grep -rn 'critical_moment_notifications' em src/**/_.ts_ só retorna src/integrations/supabase/types.ts (tipos gerados) — nenhum componente lê a tabela (o existente, src/hooks/conversational/useCriticalMoments.ts:40,55,131, lê call_critical_moments, tabela diferente).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4136 · Tabela follow_up_templates (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Templates / notificações de follow-up. UI: —. Hook/Service: —. Tabela/Function: follow_up_templates, follow_up_notifications. Linhas no banco: 0 / 0. O que falta: Nunca usados
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:182-182`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:70-70`
- **O que falta:** follow_up_templates nunca é escrita (sem formulário de criação/edição) e follow_up_notifications não tem nenhum produtor em lugar nenhum — mesmo o único leitor (admin-conversion-trail) está fora da allowlist de produção. Confirma 'nunca usados' na prática.
- **Evidência:** follow_up_templates só é LIDA: src/components/settings/FollowUpTerritoryRules.tsx:58-60 (join) e :71-74 (select) — nenhum insert/update em todo o código. follow_up_notifications não tem nenhum writer em código, trigger ou function do banco (sem producer em contexto/supabase/triggers.md nem em functions/); o único leitor é a function SQL fn_admin_conversion_trail (chamada por supabase/functions/admin-conversion-trail/index.ts), e essa edge function TAMBÉM não está na allowlist ACTIVE de .github/workflows/deploy.yml (grep -o 'admin-conversion-trail' .github/workflows/deploy.yml → 0 resultados), logo não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4142 · Tabela public.follow_up_settings criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:182-182`
- **O que falta:** Seed da linha de configuração, ou upsert com policy INSERT para admin/manager. Hoje salvar as configurações de follow-up nunca persiste.
- **Evidência:** Na UI, salvar faz só UPDATE: src/components/settings/FollowUpSettings.tsx:106-114 (.update(...).eq('id', settings?.id|\| '')). A leitura fica em src/hooks/follow-up/useFollowUpData.ts:15. grep from('follow_up_settings') em src e supabase/functions → só esses 2 arquivos, nenhum INSERT ou upsert. No banco, tables/public/follow_up_settings.md:50,60 tem só policies UPDATE e SELECT, e stats.md:149 mostra 0 linhas. Com a tabela vazia, o update roda com id='' e não grava nada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4143 · Tabela public.progressive_goals criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:195-195`
- **O que falta:** Fluxo que crie metas progressivas (INSERT) e chame increment_goal_progress (hook, trigger ou cron).
- **Evidência:** Só há leitura: src/hooks/useProgressiveGoals.ts (select), montado em /arena. grep -rl 'progressive_goals\|increment_goal_progress' src supabase/functions → só useProgressiveGoals.ts. A RPC increment_goal_progress não tem chamador. triggers.md:216 tem só set_updated_at e não há cron. Tabela vazia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4144 · Tabela public.salesperson_custom_field_values criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:203-203`
- **O que falta:** Um writer em produção: pôr ranking-api na allowlist ou gravar via UI/hook.
- **Evidência:** O front só lê: src/hooks/sales/useSalespersonCustomFields.ts:31. O único writer é supabase/functions/ranking-api/index.ts:324,334, e ranking-api não está na allowlist ACTIVE (.github/workflows/deploy.yml:144, 100 itens; grep ranking-api → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4145 · Tabela public.task_catalog criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:210-210`
- **O que falta:** Entrada de menu em src/components/layout/sidebar/sidebarMenuData.ts, ou um link, para /admin/tarefas. Hoje a tela só abre digitando a URL.
- **Evidência:** CRUD real em src/hooks/admin-tasks/useTaskCatalog.ts:31,43,59,71 e rota /admin/tarefas em src/routes/AppRoutes.tsx:1053-1056. grep -rn 'admin/tarefas\|AdminTasksPage' src → só AppRoutes.tsx e lazyPages.ts:287. sidebarMenuData.ts tem só '/tarefas' (linhas 131 e 215), sem entrada para /admin/tarefas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4148 · Tabela public.workflow_rules populada (23 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 23 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:99-99`
- **O que falta:** Um motor (edge, trigger ou cron) que avalie trigger_type, execute action_type e atualize executions_count. Hoje as regras são só cadastro.
- **Evidência:** CRUD de regras em src/hooks/useWorkflowRules.ts:123,153,185,208, via src/components/automations/WorkflowBuilder.tsx:252. Não há executor: grep workflow_rules em supabase/functions, functions/*.sql e cron.md → 0, e triggers.md:391 tem só set_updated_at. executions_count e last_executed_at aparecem na tela (WorkflowRuleCard.tsx:89-94), mas nada os atualiza.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4149 · Tabela sales_goals (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 12 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.| Doc lista `sales_goals` como tabela de sistema (sem detalhar RLS). \| Doc fixa períodos de meta suportados.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:107-107`, `docs/DOCUMENTACAO_SISTEMA.md:1085`, `docs/FUNCIONALIDADES_COMPLETAS.md:435-435`, `docs/DOCUMENTACAO_SISTEMA.md:435`
- **O que falta:** Coluna period com CHECK de 5 valores e tipo de meta, com progresso calculado por período. Hoje a meta é só mensal e só de receita.
- **Evidência:** A tabela tem escrita real (src/components/vendedores/SalespersonForm.tsx:122, GoalEditDialog.tsx:87) e é lida em /metas (src/hooks/dashboard/useGoalsDashboard.ts:67). Mas tables/public/sales_goals.md:19-23 tem só id, salesperson_id, month, goal_amount e created_at, com UNIQUE (salesperson_id, month) na linha 33: sem tipo nem período. O doc docs/FUNCIONALIDADES_COMPLETAS.md:433-435 promete os tipos revenue/deals/calls/meetings/emails e os períodos daily a yearly. Esse tipo só existe em src/types/index.ts:157,160, sem tabela correspondente.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4151 · Tabela tasks (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tasks com prioridade low/medium/high/urgent, tipos call/email/meeting/follow_up/other, assignee e criador, due date e time, vínculo a cliente/deal/venda/vendedor, status pendente/completa.| Índice em tasks(created_at DESC). \| Índice em tasks(salesperson_id, created_at DESC). \| Censo count(*) real em 2026-08-16: 600 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100. \| tasks recebe colunas de soft delete.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:173-178`, `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:41-41`, `docs/reports/QA_EXHAUSTIVE_2026-07-15.md:42-42`, `docs/estado/11_DADOS_BANCO.md:68-68`, `docs/soft-delete.md:20`
- **O que falta:** Colunas de responsável, criador e deal_id, e um hook de exclusão soft (update em deleted_at) ligado à UI de /tarefas.
- **Evidência:** No banco, tables/public/tasks.md:20-37 tem 18 colunas, sem assigned_to, created_by e deal_id, que o doc docs/FUNCIONALIDADES_SISTEMA.md:173-176 promete (assignee, criador e vínculo a deal). src/hooks/tasks/useTaskMutations.ts exporta só useCreateTask:11, useUpdateTask:69 e useCompleteTask:132. grep useDeleteTask ou soft delete de tasks em src → 0. A coluna deleted_at existe (tasks.md:35).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4152 · Tabela tasks_active (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 600 linhas.| A view tasks_active (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:247-247`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`
- **O que falta:** Um consumidor real (hook, página ou função) ou a remoção da view.
- **Evidência:** Hardening ok: views.md:773-779 mostra security_invoker=true, e grants.md:1102-1103 dá acesso só a authenticated e service_role. Sem consumidor: grep tasks_active em src, supabase/functions e functions/*.sql (fora types.ts) → só supabase/functions/_shared/canonical-hardening_contract_test.ts:64.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4153 · Tabela v_active_activities (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 2.228 linhas.| A view v_active_activities (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:245-245`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`
- **O que falta:** Um consumidor real ou a remoção da view.
- **Evidência:** Hardening ok: views.md:806-811 mostra security_invoker=sim, e grants.md:1160-1161 não tem anon. Sem consumidor: grep v_active_activities (fora types.ts) → só _shared/canonical-hardening_contract_test.ts:65.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4154 · Tabela v_active_clients (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 100 linhas.| A view v_active_clients (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:250-250`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`
- **O que falta:** Um consumidor real ou a remoção da view.
- **Evidência:** Hardening ok: views.md:839-844 mostra security_invoker=sim, e grants.md:1162-1163 não tem anon. Sem consumidor: grep v_active_clients (fora types.ts) → só _shared/canonical-hardening_contract_test.ts:66.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4155 · Tabela v_active_teams (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 3 linhas.| A view v_active_teams (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:260-260`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`
- **O que falta:** Um consumidor real ou a remoção da view.
- **Evidência:** Hardening ok: views.md:951-956 mostra security_invoker=sim, e grants.md:1168-1169 não tem anon. Sem consumidor: grep v_active_teams (fora types.ts) → só _shared/canonical-hardening_contract_test.ts:69.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4156 · Tabela v_deleted_clients (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.| A view v_deleted_clients (exclusiva do destino) não tem security_invoker=true, pertence a postgres e seleciona diretamente a tabela-base, com SELECT efetivo para anon; pode contornar RLS.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:272-272`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:113-129`
- **O que falta:** Um consumidor real (por exemplo, uma lixeira de clientes) ou a remoção da view.
- **Evidência:** Hardening ok: views.md:978-983 mostra security_invoker=sim, e grants.md:1170 dá acesso só a service_role. Sem consumidor: grep v_deleted_clients (fora types.ts) → só _shared/canonical-hardening_contract_test.ts:70.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4157 · Tabela workflow_executions (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Log de execuções de workflow.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:218-218`, `docs/FUNCIONALIDADES_COMPLETAS.md:402-402`
- **O que falta:** Pôr workflow-executor na allowlist ou trocar useExecuteWorkflow para execute-workflow.
- **Evidência:** O front só lê: src/hooks/useWorkflows.ts:60. O único writer é supabase/functions/workflow-executor/index.ts:95,154, chamado em src/hooks/useWorkflows.ts:136, e workflow-executor não está na allowlist (.github/workflows/deploy.yml:144, que só tem execute-workflow, item 56). Nenhum trigger, cron ou função SQL grava na tabela, e stats.md:338 mostra 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4158 · Tabela workflows (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| src/integrations/supabase/types.ts (auto-gerado) tem 21.573 linhas e mantém tabelas já removidas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:218-218`, `docs/reports/AUDIT_2026-07-13.md:39-39`
- **O que falta:** Uma função de execução deployada: workflow-executor na allowlist ou troca para execute-workflow.
- **Evidência:** Página /workflows (AppRoutes.tsx:549-552), com menu em sidebarMenuData.ts:367 e CRUD em src/hooks/useWorkflows.ts. Mas o botão de executar chama supabase.functions.invoke('workflow-executor') em useWorkflows.ts:136, e essa function está fora da allowlist deploy.yml:144. Em produção cai no toast 'Falha na execução' (useWorkflows.ts:147). stats.md:339 mostra 0 linhas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4160 · Total de valor por cliente (total_value)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Coluna/agregação de valor total por cliente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:94-94`
- **O que falta:** Manter um único trigger de total_value e recalcular os valores já gravados.
- **Evidência:** A coluna existe (tables/public/clients.md:25), mas três triggers AFTER em sales somam o mesmo valor: triggers.md:274 (tr_update_client_ltv → update_client_ltv_on_sale), :275 (tr_update_client_total_value → handle_client_ltv_update) e :276 (tr_update_client_value → update_client_total_value). Cada função faz total_value = total_value + NEW.amount quando o status vira 'completed' (functions/public/update_client_total_value___.sql:7-10, handle_client_ltv_update___.sql:7-11, update_client_ltv_on_sale__*.sql:7-11). Cada venda concluída conta 3 vezes.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F4161 · Verificação de contato e enriquecimento em clients (email_verified, phone_verified, last_enrichment_id)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:208`
- **O que falta:** Uma edge de verificação e enriquecimento que grave as colunas, e badges na UI do cliente.
- **Evidência:** As colunas existem (tables/public/clients.md:36-38), mas grep -rnE 'email_verified\|phone_verified\|last_enrichment_id' src supabase/functions (fora types.ts) → só src/test/factories.ts:102,105,112, e functions/*.sql → 0. O doc docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:208 já as registra como colunas sem uso.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F0069 · Dívida: testes para callFeedbackService.ts, knownDeviceService.ts e novas funções de clientService.ts

- **Tipo:** Teste
- **O que os docs afirmam:** PR #209 adicionou esses serviços sem testes (+91 linhas); meta: voltar src/services/ a ≥18,7%.
- **Fontes:** `docs/estado/15_PLANO_COBERTURA_MODULOS.md:56,60-61`
- **O que falta:** src/services/knownDeviceService.test.ts e src/services/clientService.test.ts.
- **Evidência:** src/services/callFeedbackService.test.ts existe. knownDeviceService sem teste próprio: find -iname '*knownDevice*test*' → só src/components/security/KnownDevices.test.tsx, que faz vi.mock('@/services/knownDeviceService') (linha 9) — não testa o serviço. clientService: find -iname '*clientService*test*' → 0; grep -rln clientService src/**/_.test._ → 0.| cético: Confirmado. find src -iname '_knownDevice_' -o -iname '_clientService_' -o -iname '_callFeedback_' \| grep test → só src/services/callFeedbackService.test.ts e src/components/security/KnownDevices.test.tsx (este mocka o serviço). grep -rln 'knownDeviceService\|clientService' em src e tests, só em arquivos de teste → só KnownDevices.test.tsx.

### F0072 · Testes de componentes CRM core (pipeline 0/23, clients 0/20, deal-intelligence 0/47, activities 0/21, tasks 0/9, orders 0/4, quotes 0/2)

- **Tipo:** Teste
- **O que os docs afirmam:** Diretórios sem nenhum teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:97`
- **O que falta:** Ao menos um teste em src/components/orders e src/components/quotes.
- **Evidência:** find src/components/<dir> -name '_.test._': pipeline=3 (18 arquivos), clients=1 (19), deal-intelligence=1 (47), activities=2 (21), tasks=1 (7), orders=0 (4), quotes=0 (2). CI executa 'npx vitest run --coverage' em .github/workflows/pr-checks.yml:253. Doc dizia 0 em todos; hoje só orders e quotes seguem sem teste.| cético: Confirmado com find (testes/tsx): pipeline 3/18, clients 1/18, deal-intelligence 1/41, activities 2/19, tasks 1/7, orders 0/3, quotes 0/2. Nenhum teste importa esses dois diretórios: grep -rln 'components/orders\|components/quotes' src tests em arquivos de teste → 0. O vitest roda src/**/_.test._ (vitest.config:23).

## Não verificável (1)

### F0044 · DEFAULT_PIPELINE_ID igual em repo e produção

- **Tipo:** Doc/config
- **O que os docs afirmam:** DEFAULT_PIPELINE_ID diverge entre repo e produção.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:172`
- **O que falta:** SELECT id, name, is_default FROM pipelines no banco oficial e comparar com PipelineBoard.tsx:57.
- **Evidência:** Repo: src/components/pipeline/PipelineBoard.tsx:57 `DEFAULT_PIPELINE_ID = '00000000-0000-0000-0000-000000000001'`; seed histórico em supabase/migrations/20260416104458_a8fc916a-0907-4aa4-92a7-42a4bf4ed461.sql:59 cria pipeline 'Vendas' com esse id. O snapshot traz só schema (tables/public/pipelines.md), não dados; o MCP Supabase disponível nesta sessão aponta para https://pgxfvjmuubtbowutlide.supabase.co (não é o projeto oficial usyxfpqlsspldubptrdl). Doc docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:172 afirma divergência.| cético: Constante em src/components/pipeline/PipelineBoard.tsx:57 e literal duplicado em src/hooks/useMultiplePipelines.ts:100; snapshot traz só schema (`grep -rn 00000000-0000-0000-0000-000000000001 <snapshot>/supabase` → 0). Sem acesso a dados do banco oficial.
