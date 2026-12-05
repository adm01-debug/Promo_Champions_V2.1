# Pendências por módulo — auditoria consolidada de 05/12/2026

Uma linha por item. Lista completa, com evidência e fonte, em [itens.csv](itens.csv). Itens `F…` vêm da reverificação de 05/12 (sem severidade); `N…`, `E…` e `R…` são achados novos desta auditoria, verificados por dois céticos.

- [Clientes, contas e agenda](#clientes-contas-e-agenda) — 86
- [Customer Success](#customer-success) — 52
- [Dados e banco](#dados-e-banco) — 251
- [Forecast, BI e relatórios](#forecast-bi-e-relatorios) — 116
- [Gamificação e Arena](#gamificacao-e-arena) — 182
- [IA e coaching](#ia-e-coaching) — 102
- [Infra, CI, testes e deploy](#infra-ci-testes-e-deploy) — 678
- [Integrações e webhooks](#integracoes-e-webhooks) — 123
- [Outros](#outros) — 34
- [Pipeline e leads](#pipeline-e-leads) — 103
- [SDR, cadências e e-mail](#sdr-cadencias-e-e-mail) — 97
- [Segurança, LGPD e acesso](#seguranca-lgpd-e-acesso) — 390
- [Telas e UX (transversal)](#telas-e-ux-transversal) — 166
- [Vendas, cotações, pedidos e comissão](#vendas-cotacoes-pedidos-e-comissao) — 132
- [WhatsApp, multicanal e voz](#whatsapp-multicanal-e-voz) — 42
- [Win-Loss e competitivo](#win-loss-e-competitivo) — 44

## Clientes, contas e agenda

### Pela metade (existe, falta ligar) (22)

- **N026** [media] (Tela/front) Lista de clientes não trata erro de consulta: em falha mostra 'Nenhum cliente'. Incluir isError + retry.
- **N030** [media] (Tela/front) Account Based Selling (contas, contatos, plano) sem estado de erro: em falha mostra 'Nenhuma conta cadastrada ainda'.
- **F0011** (Banco) Não existe AddMemberButton nem tabela team_members. Só dá para adicionar membro dentro dos diálogos de criar e editar time (closers). Falta decidir se basta corrigir o doc ou criar a ação avulsa.
- **F0016** (Tela/front) Importação de JSON. CSV e XLSX já importam; CSV, XLSX e JSON já exportam.
- **F0019** (Banco) Visão de whitespace/cross-sell por conta e CRUD de campanhas ABM (tabela com RLS + UI). A tela de planos (/abm) já está no menu.
- **F0022** (Tela/front) Org chart hierárquico do comitê na tela do cliente/conta. Hoje só há listas de papéis no hub de revenue intelligence.
- **F0038** (Banco) Mapa interativo com edição de polígonos, coluna de geometria e entrada de /territorios no menu.
- **F0043** (CI/deploy) Edição completa e exclusão (soft delete deleted_at/deleted_by) de vendas/deals na UI.
- **F0054** (Tela/front) Edge deployada e ligada; falta comprovar uma chamada real ao Nominatim que grave em geocode_cache.
- **F0059** (Banco) Cron ou trigger que invoque execute-workflow nos eventos de automation_workflows. Hoje só roda manualmente.
- **F0061** (Banco) Expor reminder_minutes_before no formulário da Agenda e criar cron/edge que notifique em start_at - reminder.
- **F0062** (Tela/front) Persistir progresso e dismiss por usuário, etapas configuráveis pelo gestor e tour guiado.
- **F0064** (Tela/front) Página única de metas com estado de erro, ou corrigir a doc (useGoals não existe).
- **F3197** (Tela/front) Ler deal_health_scores em vez da fórmula fixa e filtrar follow_up_settings para garantir uma linha única. A paginação foi resolvida.
- **F3203** (Tela/front) Entrada de menu para /territorios (ou remoção) e unificar territories com sales_territories.
- **F3209** (Tela/front) Campo para escolher a conta-mãe na criação/edição da conta e visão em árvore de matriz/filiais. O link de /abm no menu já existe.
- **F3211** (Banco) Nenhum writer de sales_territories (só 8 linhas semeadas em 14/08, 3 is_contested fixas); sync_territory_ownership grava em public.territories, não em sales_territories; sem registro de disputas.
- **F3213** (Tela/front) Exibir, filtrar e editar source/lead_source na tabela do Portfólio.
- **F4045** (Tela/front) Unificar a agenda (agenda_events em /agenda) com as tarefas (tasks em /calendario) numa visão única, ou documentar que são separadas.
- **F4051** (Tela/front) Unificar as duas definições de useActivityGoals e redirecionar os imports.
- **F4066** (Banco) Quando não houver salespersonId, usar o vendedor logado (get_current_salesperson_id) em useInsightTaskCreation.ts:44 e InsightCreateTaskModal.
- **F4086** (Tela/front) Integrar deal health e win probability calibrada em AccountDetail, ou separar as afirmações no mapa-do-sistema.

### Planejado e não iniciado (28)

- **F0017** (Banco) Componente de @mentions com autocomplete, persistência e notificação.
- **F0020** (Banco) Tabela de templates de plano de conta com RLS e ação de criar plano a partir de template.
- **F0021** (Edge function) Tudo: captura, OCR (edge function) e criação de contato.
- **F0023** (Banco) Colunas de coordenadas em activities e captura via navigator.geolocation no registro de visita.
- **F0028** (Banco) Coluna de geometria em territories, editor de polígonos que grava, rota e menu.
- **F0033** (Edge function) Modelo de visitas do dia com RLS, integração de roteirização e tela para vendedor externo.
- **F0034** (Banco) parent_id em tabela de comentários, RLS, hook e UI aninhada.
- **F0035** (Banco) Igual ao F0034: threads de comentários (parent_id, RLS, hook, UI).
- **F0046** (Banco) Tabela de regras com RLS, aplicação em trigger/form e UI admin.
- **F0051** [dono] (Banco) Edge de sync com OAuth Google/Microsoft/iCloud, tabela de tokens/mapeamento com RLS, cron e UI de conexão.
- **F0052** [dono] (Processo/docs) Embed de Google Docs/Office, vínculo documento↔registro com RLS e auth no provedor.
- **F0055** (Banco) Tabelas custom_objects, registros e validation_rules com RLS, motor de validação e UI de construtor.
- **F0063** (Banco) Tabela deal_rooms (membros e arquivos) com RLS, rota e componente.
- **F0069** (Tela/front) src/services/knownDeviceService.test.ts e src/services/clientService.test.ts.
- **F0072** (Tela/front) Ao menos um teste em src/components/orders e src/components/quotes.
- **F3178** (Edge function) Comentários em thread, deal rooms, integração de vídeo e docs colaborativos: nada existe.
- **F3192** (Banco) Criar RPC public.get_activity_stats (SECURITY INVOKER) e trocar useActivityStats para supabase.rpc.
- **F3217** (Tela/front) Casos em que get_current_salesperson_id retorna error, nos dois arquivos de teste, conferindo que a mutação falha sem gravar.
- **F4034** (Banco) Mapa interativo com desenho e edição de território persistido. Hoje é só um board de cards.
- **F4117** (Banco) Formulário de território que ofereça 'niche' (não existe formulário de criação/edição de território).
- **F4120** (Tela/front) Produtor para activities.delete_reason e activities.mql_qualified_at.
- **F4121** (Tela/front) Produtor para clients.activated_at, delete_reason, last_enrichment_id e last_interaction_at.
- **F4122** (Processo/docs) Fluxo de upload/edição de avatar de vendedor (storage + update em salespeople.avatar_url).
- **F4123** (Tela/front) Soft-delete de tarefas (hook que grave tasks.deleted_at, ligado à UI).
- **F4124** (Tela/front) Produtor para teams.delete_reason.
- **F4149** (Processo/docs) Coluna de período (daily..yearly) e tipo de meta (revenue/deals/calls...) em sales_goals com progresso por período.
- **F4151** (Tela/front) Colunas assigned_to, created_by e deal_id em tasks e hook de soft-delete ligado a /tarefas.
- **F4161** (Tela/front) Edge de verificação/enriquecimento que grave email_verified, phone_verified, last_enrichment_id e badges na UI.

### Iniciado e abandonado (12)

- **F0030** (Tela/front) Diálogo de gestão (renomear e marcar padrão via updateFilter) e compartilhamento de filtros (coluna + policy RLS + UI).
- **F0031** (Banco) Triggers de versionamento nas tabelas alvo, hook leitor e componente de histórico no detalhe do registro.
- **F0032** (Banco) Página admin de lixeira usando get_deleted_records/restore_deleted_record, rota em AppRoutes.tsx e entrada no menu.
- **F0036** (Banco) Triggers BEFORE UPDATE com create_version, hook useEntityVersions e UI de diff por campo.
- **F4036** (Tela/front) Ligar RelationshipGraph (montado em /intelligence via IntelligenceCockpit) a dados reais ou trocá-lo pelo RelationshipHealthGraph que já usa useDealStakeholders.
- **F4143** (Banco) Fluxo que crie metas progressivas e chame increment_goal_progress (hook, trigger ou cron).
- **F4148** (Edge function) Motor que avalie workflow_rules (trigger_type/action_type) e atualize executions_count/last_executed_at; os contadores exibidos são estáticos.
- **F4152** (Banco) Consumidor real da view tasks_active ou remoção.
- **F4153** (Tela/front) Consumidor real da view v_active_activities ou remoção.
- **F4154** (Tela/front) Consumidor real da view v_active_clients ou remoção.
- **F4155** (Tela/front) Consumidor real da view v_active_teams ou remoção.
- **F4156** (Tela/front) Consumidor real (lixeira de clientes) da view v_deleted_clients ou remoção.

### Implementado com falha (21)

- **N010** [media] (Tela/front) Histórico de compras do cliente mostra 'Impacto no LTV +12.4% no ticket médio' e 'Fechamento em 4 dias (Fast-track)' fixos para qualquer cliente/pedido.
- **N038** [media] (Tela/front) Grafo de comitê (Deal Intelligence) diz 'Nenhuma interação direta via email nos últimos 12 dias' para qualquer stakeholder selecionado; texto fixo.
- **N046** [media] (Banco) Mesma condição status='completed'; clients.activated_at nunca preenchido (causa raiz de F4121)
- **F0044** (Banco) O id fixo do pipeline padrão não existe no banco. Alinhar a constante ao pipeline real (ou criar o registro) e corrigir o filtro de pipeline_id.
- **F0068** (Tela/front) Ligar /onboarding-tracking a onboarding_journeys/onboarding_steps, remover dados fictícios e tratar loading/erro/vazio; ou tirar a tela do menu.
- **F3188** (Banco) A edge exige JWT de usuário e sale_id; o cron novo chama sem nenhum dos dois e vai falhar. Falta modo cron (isAuthorizedCronJob) que percorra os deals.
- **F3189** (Banco) create-stagnant-tasks exige JWT de admin/manager; o job pg_cron novo vai receber 401. Falta aceitar chamada de cron (cron-request-auth) na edge.
- **F3190** (Banco) Implementar round robin determinístico no servidor em vez de shuffle Math.random.
- **F3210** (Tela/front) Redeployar ranking-api com verify_jwt=false, como diz o config.toml. Hoje o gateway exige JWT e recusa o token do integrador ('$'+hex). Também não há tela no app para preencher o valor do campo de cada vendedor; o único caminho é a API, com token.
- **F4000** (Banco) Nenhum produtor grava em duplicate_block_logs (trigger, edge function ou app). O card está ligado, mas fica sempre vazio.
- **F4001** (Tela/front) Mover localStorage.setItem de useMemo para useEffect.
- **F4013** (Tela/front) Agrupar categoryDistribution por products.category, não pela primeira palavra do nome.
- **F4016** (Tela/front) Ligar o simulador a commission_rules, salesperson_commission_configs ou salespeople.commission_rate reais.
- **F4022** (Tela/front) Trocar Math.random() por contagem real de reações, ou rotular como demonstrativo.
- **F4025** (Tela/front) Em PredictiveVelocity, a jornada (startHour/endHour) deve vir de configuração ou histórico real.
- **F4026** (Tela/front) Jornada e algoritmo de projeção baseados em configuração/histórico real.
- **F4035** (Tela/front) Tamanho do marker proporcional a total_value. Hoje só a cor muda por faixa; só o cluster varia de tamanho, pela contagem.
- **F4133** (CI/deploy) Corrigir o insert em send-quote-to-client/index.ts:242. Ele usa as colunas interaction_type/notes, mas a tabela tem type (NOT NULL) e content. O erro do insert não é checado, então a falha passa em silêncio e a tabela nunca recebe linha.
- **F4142** (Banco) Seed da linha de configuração ou upsert com policy INSERT; hoje salvar não persiste.
- **F4160** [dono] (Banco) Manter um só trigger de total_value em sales e recalcular clients.total_value já gravado (corrige dado em produção).
- **L2469** (Banco) merge_clients quebra: UPDATE em public.lead_scenarios e public.notes, tabelas inexistentes

### Parado ou bloqueado (3)

- **F0048** (Tela/front) Decisão do dono se o filtro explícito por dono é requisito; se for, .eq por dono nas listagens principais. Hoje o isolamento vem só da RLS.
- **F0058** [dono] (Banco) Cadastrar destinatário em notification_preferences e confirmar RESEND_API_KEY; depois validar uma linha em email_logs. Não há notificação in-app.
- **F0066** (Processo/docs) Decisão de produto pendente: unificar as lentes num único módulo ou manter cada lente rotulada. A métrica oficial health<50 já está documentada.

## Customer Success

### Pela metade (existe, falta ligar) (23)

- **N032** [baixa] (Tela/front) SLA Tracking sem estado de erro: em falha mostra 'Nenhuma violação de SLA detectada' (falso positivo de saúde).
- **CI-73** (Banco) README de workflows sincronizado com o estado real + check de sincronia
- **F0077** (Banco) Envio real (e-mail/WhatsApp) com link de resposta; rota pública que grave score/responded_at; seletor de conta no SurveyTriggerDialog (hoje sempre accounts[0]).
- **F0078** (Banco) Tela/CRUD de expansion_playbooks (0 linhas no banco) e geração de tasks a partir de expansion_opportunities. Cron já existe.
- **F0086** (Banco) Disparo real de e-mail/WhatsApp com link após o insert e endpoint/página pública de resposta.
- **F0089** (Banco) Agendar o sync (nenhum cron) e decidir destino de cs_tickets (0 linhas). Upsert e vínculo de conta já corrigidos.
- **F0090** (Edge function) Tabela de config por tenant com RLS + formulário no painel; edge de webhook de entrada do helpdesk. (renewal-automation/qbr-scheduler já deployam via deploy dinâmico.)
- **F0091** [dono] (Banco) Credenciais por tenant (tabela/Vault com RLS) e cron chamando helpdesk-sync; credenciais de terceiros pelo dono.
- **F0097** (Banco) Cron do helpdesk-sync (liberado na allowlist mas sem job) e exibir tickets no Client360View.
- **F0099** (Banco) csat-ces-trigger enviar a pesquisa ao contato + endpoint de resposta; cron diário do renewal-automation.
- **F0103** (Banco) UI/hook para cadastrar qbr_schedule por conta; confirmar primeira execução do cron.
- **F0107** (Banco) Job pg_cron diário de renewal-automation; UI para cadastrar renovações; unificar/descartar client_renewals.
- **F0109** (Tela/front) Testes para cs360Helpers.ts, useCustomerSuccess360.ts, useFilteredCS360Data.ts e CS360Summary.
- **F3221** (Banco) O código aceita cron, mas não foi deployado: a versão ACTIVE é de 02/12 02:26 UTC, anterior a d9557dba7 (05/12 02:14 UTC), que adicionou isAuthorizedCronRequest. O cron das 06:15 UTC vai chamar com Bearer anon e a versão antiga responde 401. Falta o deploy e …
- **F3235** (Banco) Tela ou seed para criar expansion_playbooks (upsell/cross_sell).
- **F3236** (Tela/front) Gerar jornadas em not_started ou documentar que é só default do banco.
- **F4169** (Tela/front) (1) Fazer o deploy de helpdesk-sync: a versão ACTIVE é de 02/12 02:25 UTC e a correção 6c88fbfc5 é de 04/12, então produção ainda roda o fallback LIMIT 1. (2) account_contacts tem 0 linhas: todo ticket cairia em sem_conta e nada seria gravado. (3) A lista do …
- **F4181** (Banco) Envio real ao contato e rota pública de resposta; score ainda digitado pelo operador.
- **F4183** (Banco) Cadastrar expansion_playbooks (UI/seed); sem isso a função e o cron diário não geram oportunidade.
- **F4184** (Processo/docs) Mesmo caso de F4169: a correção (vínculo por e-mail, paginação, erro de upsert) está só no repo. A versão deployada é de 02/12, anterior a 6c88fbfc5 (04/12). Com account_contacts vazio (0 linhas), nenhum ticket seria vinculado.
- **F4224** (Tela/front) Form/produtor para country, domain, notes, parent_account_id, website; employee_count tem form mas 0 preenchidos.
- **F4226** (Processo/docs) Produtor de client_portfolio.lead_source; assigned_by tem produtor mas 0 linhas preenchidas.
- **L2468** (Banco) renewal-automation e helpdesk-sync liberados na allowlist mas nunca agendados (migration citada não existe)

### Planejado e não iniciado (5)

- **CI-74** (Banco) npm run ci espelhar os gates (deno lint, request-id, lockfile, migrations)
- **CI-75** (Processo/docs) Relatório de estado do CI (STATUS*CI / CI_ESTADO*<data>) e reauditoria
- **F0083** (Tela/front) Matriz conta × produto/categoria com lacunas, hook e aba no CustomerSuccess360Hub.
- **F0102** (Banco) Gatilho deal_won/ação launch_onboarding em execute-workflow ou trigger de venda chamando onboarding-launcher.
- **F4222** (Edge function) Fluxo de captura que grave nps_surveys.score_ces ou deprecar a coluna.

### Iniciado e abandonado (9)

- **F0095** (Banco) Produtor de eventos em product_usage_events/product_usage e job que recalcule product_usage_summary; hoje só leitores.
- **F0104** (Banco) Produtor em product_usage_events e agregação periódica em product_usage_summary, ou decisão de remover tabelas/leitores.
- **F3230** (Edge function) Chamador real (cron/edge/RPC) ou drop como código morto.
- **F4223** (Banco) Produtor para account_activities.contact_id/description.
- **F4231** (Banco) Hook/edge/trigger que grave atividades de conta continuamente.
- **F4234** (Banco) Escritor de client_renewals ou unificar com renewals.
- **F4235** (Banco) Escritor de cs_tickets ou trocar leitor por support_tickets.
- **F4237** (Banco) Hook/edge/trigger que calcule e grave lead_churn_risk.
- **F4240** (Banco) Produtor/leitor real ou migration de remoção formal da tabela.

### Implementado com falha (11)

- **N044** [media] (Banco) Revogar EXECUTE de authenticated ou adicionar checagem has_role/auth.uid(): complete_call_recording_ingest_job, increment_v4_callback_metric, declare_step_winner, detect_renewal_risks, schedule_next_qbrs, fn_gc_call_recording_ingest_jobs, upsert_semantic_entr…
- **N080** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N037** [baixa] (Tela/front) Card de previsão de compra mostra '+9' e 3 avatares decorativos fixos e tooltip 'Calculado com base em 128 parâmetros de comportamento' sem lastro.
- **N056** [baixa] (Banco) Agendado duas vezes (diário e semanal); manter um
- **F3219** (Banco) (1) Bug no handler: em chamada do cron, caller fica null e caller!.client.rpc(...) roda sem guarda, gerando TypeError e 500. Pôr a checagem de papel dentro do if(!cronCall). (2) Fazer o deploy: a versão ACTIVE é de 02/12, anterior ao suporte a cron (d9557dba7…
- **F3224** (Banco) Bug: index.ts:36 chama getUserClient(req) sem condição, logo após a linha condicional. No cron (Bearer anon), getUserClient lança Unauthorized e a função responde 401 sempre. Remover a linha 36 e fazer o deploy: a versão ACTIVE é de 02/12, anterior a d9557dba…
- **F3225** (Tela/front) Checar .error das 9 consultas paralelas (hoje viram [] em silêncio); decidir consolidar com customer-success-hub.
- **F3231** (Banco) Dropar ou reescrever sobre sales/accounts; hoje quebraria em runtime.
- **F3232** (Banco) Persistir score (tabela/cron com compute_customer_health_v2), página ler o valor e casar venda por id.
- **F4175** (Tela/front) Ligar a página às tabelas onboarding_journeys/onboarding_steps (existem, RLS on) via hook, remover 'Empresa Alpha'/'Corp Beta' e persistir marcos.
- **F4200** (Tela/front) Persistir tracks em onboarding_journeys/steps e remover dados fictícios.

### Parado ou bloqueado (2)

- **F0092** [dono] (Banco) Configurar FRESHDESK_DOMAIN/FRESHDESK_API_KEY (credencial do dono) e agendar sync. Código (vínculo, paginação, upsert) já corrigido.
- **L2446** [dono] (Banco) PR #973 aberta: crons de Customer Success (renewal-automation, helpdesk-sync) e cron aceito nas expansões

### Não verificável (2)

- **F0085** [dono] (Processo/docs) Confirmar no painel de secrets se ZENDESK*\*/FRESHDESK*\*/INTERCOM_ACCESS_TOKEN existem; indício forte de que não: nenhum ticket externo sincronizado.
- **L2375** (Processo/docs) A7 customer-success-360 account_id

## Dados e banco

### Pela metade (existe, falta ligar) (112)

- **F0123** (Banco) Só falta o catálogo por job (67 hoje) com owner, SLA, timeout, retry e idempotência. Já foram resolvidos o alerta de HTTP diferente de 2xx e os jobs que chamavam functions inexistentes.
- **F0130** (Banco) Documentar owner, timeout e ação de retry para cada um dos 67 jobs, em runbook ou numa tabela de catálogo consumida por detect_stalled_cron_jobs.
- **F0132** (Banco) Falta a regra no check-migrations que proíbe 'CREATE POLICY IF NOT EXISTS'. O arquivo já foi reescrito.
- **F0146** (Banco) Um ADR formal de banco canônico (o número 011 já foi usado por webauthn) que cite IDENTIDADE_BANCO e AGENTS.md §7.
- **F0147** (Edge function) Atualizar ARCHITECTURE.md: a política de migrations deve ser arquivo + auto-apply-migrations.yml, como diz AGENTS.md §7, e as contagens (176 functions) precisam ser corrigidas.
- **F0153** (CI/deploy) Ligar check:data-layer no pr-checks.yml, extrair as 11 queries diretas e limpar 8 entradas obsoletas da baseline.
- **F0156** (Banco) Regra no check-migrations que exija SET search_path e COMMENT ON FUNCTION em SECURITY DEFINER nova.
- **F0161** (Banco) Proibir sufixo UUID em migration nova (NAME_PATTERN com --base). Também não há scripts de rollback.
- **F0162** (Banco) Dar DEFAULT às 3 colunas (ou registrá-las como exceção) e criar regra no gate para boolean sem DEFAULT.
- **F0163** (Banco) Regra no gate que exija created_at/updated_at NOT NULL DEFAULT now() em CREATE TABLE novo, e o legado registrado como exceção.
- **F0164** (Banco) Regra no gate para dinheiro em NUMERIC(15,2) em coluna nova e documentação do legado numeric, (12,2) e (14,2).
- **F0165** (Banco) Migration que ponha ON DELETE SET NULL nas 7 FKs NO ACTION e regra no gate para REFERENCES sem ON DELETE.
- **F0166** (Banco) Documentar as exceções (payloads de auditoria) em SCHEMA_CONVENTIONS.md:19-20 e, se quiser, um gate para jsonb sem DEFAULT.
- **F0167** (Banco) Registrar as exceções de nome ou consolidar objection_library com objections_library e buying_committee com buying_committee_members.
- **F0168** (Banco) Corrigir churn_alert_settings.id (boolean) e os 11 defaults uuid_generate_v4(), ou registrá-los como exceção, e documentar as PKs naturais aceitas.
- **F0170** (Banco) Estender o gate para timestamptz, NUMERIC, trigger de updated_at, SECURITY INVOKER/grants e CONCURRENTLY.
- **F0171** (Banco) Adicionar 'CREATE INDEX CONCURRENTLY' às FORBIDDEN_LITERALS de check-migrations.mjs:33.
- **F0175** (Banco) Linhagem (quem produz e quem consome cada tabela) no dicionário. O COMMENT ON sistemático já foi feito.
- **F0178** (Banco) Corrigir o regex de DROP TABLE (gen-data-dict.mjs:168), regenerar DATA_DICTIONARY.md e ER.md e criar a checagem de drift no CI.
- **F0179** (Banco) Corrigir o regex de gen-data-dict.mjs:168 e regenerar o dicionário, que hoje omite tabelas existentes.
- **F0188** (CI/deploy) Regenerar e commitar ER.md e DATA_DICTIONARY.md e criar o gate de drift no CI.
- **F0190** (Processo/docs) ADR de fonte de verdade das migrations (o ADR-011 foi usado para WebAuthn) e referência no STATUS:138.
- **F0198** (Banco) ADR de migrations em docs/decisions/ referenciado no check-migrations.mjs e no STATUS:138.
- **F0205** (Banco) Lint no check-migrations.mjs que reprove CREATE sem IF NOT EXISTS/OR REPLACE e DROP sem IF EXISTS.
- **F0206** (Banco) Baseline P010 com SHA e contagens exatas registrado no handoff:286.
- **F0207** (Banco) Política/job de retenção para notifications, cron_failure_alerts e cron.job_run_details (ou exclusão documentada).
- **F0211** (Banco) Owner e prazo por tabela vazia (não só as candidatas sem referência).
- **F0213** (Banco) Runbook de manutenção; corrigir/dropar refresh_materialized_views (refere 5 MVs inexistentes) e reindex_tables; cron se desejado.
- **F0214** (Banco) Regenerar supabase/schema.sql da produção e automatizar regeneração/checagem de drift.
- **F0218** (Banco) Só a regra no check-migrations.mjs que barre 'CREATE POLICY IF NOT EXISTS' em arquivo novo.
- **F0221** (Banco) Reescrever ADR-008 com a lista real e revogar anon das que não são pré-auth (has*role, get_user_role, tg*\*).
- **F0226** (CI/deploy) Declarar replay fora de objetivo ou job de replay no CI; classificação por arquivo; corrigir drift ledger×repo (5 arquivos).
- **F0228** (Banco) Corrigir o número 19.493 no relatório e registrar decisão de consolidar ou não.
- **F0229** (Banco) Arquivar migrations antigas com baseline no ledger ou marcar MAINT-03 como substituído por schema.sql.
- **F0234** (CI/deploy) Rollback de schema testado (bloco de reversão no PR template ou migrations down) e corrigir ROLLBACK.md §2.
- **F0239** (Banco) Guardar/neutralizar migrations que tocam deals, notes e users.
- **F0240** (Banco) Replay sem erro ou baseline oficial; schema.sql regenerado automaticamente; migrations fantasmas de deals/notes/users neutralizadas.
- **F0242** (Banco) Owner e prazo por tabela, cobrindo as tabelas vazias.
- **F0246** (Banco) Política/job para notifications, cron_failure_alerts e cron.job_run_details e evidência por conjunto.
- **F0250** (Processo/docs) Owner, prazo e classe para cada tabela vazia.
- **F0252** (Banco) Runbook de manutenção; corrigir/dropar refresh_materialized_views e reindex_tables; refresh agendado de mv_competitive_ranking se necessário.
- **F0253** (Banco) Regenerar schema.sql da produção e automatizar (job ou gate contra snapshot).
- **F0268** (Banco) Documentar como depreciar módulos, hooks, edges e tabelas: marcação, janela com métrica de uso e lote aprovado pelo dono.
- **F0271** (Banco) Alinhar a publicação aos consumidores reais e versionar a lista com owner.
- **F0273** (CI/deploy) Pôr a query n_distinct em scripts/db-audit ou no snapshot, publicar o resultado e criar os índices que faltarem.
- **F0276** (Banco) Exigir 14 dígitos, rejeitar CREATE POLICY IF NOT EXISTS no gate, criar job de replay em Postgres limpo e documentar.
- **F0284** (Banco) Exceção de segurança em ZERO_DOWNTIME_MIGRATIONS.md e checagem de DROP FUNCTION sem DEFAULT em check-migrations.mjs.
- **F0285** [dono] (Processo/docs) Nomear a região secundária. Uma réplica real tem custo.
- **F0286** (Banco) Runbook de manutenção (refresh de MV, VACUUM/ANALYZE) com medições, e decidir entre cron e trigger para refresh_materialized_views.
- **F0287** (Banco) Regra no check-migrations.mjs que rejeite 'CREATE POLICY IF NOT EXISTS'. As 10 policies já foram reescritas.
- **F0294** (Banco) Manifesto versionado com sha256 de schema.sql e do snapshot completo, congelado como baseline (tag ou arquivo).
- **F0295** (Processo/docs) Catálogos de origem e destino normalizados, com digest e assinatura, ou um ADR que tire a origem de escopo.
- **F0296** (Banco) Corrigir docs/STAGING.md:21 para apontar schema.sql, ou sanear as migrations que falham.
- **F0307** (Banco) Falta deployar ai-agent-orchestrator. O fix lead→sales (#937, 8706c7f38, 04/12 06:25) não está em produção: o deploy é de 02/12 02:22. Edge functions não sobem no merge: deploy.yml só roda por dispatch ou tag.
- **F0314** (Tela/front) Checar no CI os contratos das edges contra types.ts. O contracts.test.ts cobre só src.
- **F0315** (Edge function) Eliminar 'as any' em \_shared e marcar a etapa 45.
- **F0320** (CI/deploy) Testes de corrida de cadências, workflows e webhooks no CI com sessão válida. Hoje só quote-to-sale.
- **F0324** (Banco) Tornar public.auto_pause_enrollment SECURITY DEFINER ou documentar a exceção.
- **F0325** (Processo/docs) Alimentar o adapter com um coletor atestado e ligar o reconcile ao fluxo.
- **F0326** (Banco) Atestar o ref usyxfpqlsspldubptrdl no coletor, usar credencial RO de verdade e ligar a saída ao catalog-adapter.
- **F0338** (Banco) SHA-256 por arquivo e assinatura no manifest.json, e ADR sobre a origem rapjswienfhkobhlamxb.
- **F0341** (Banco) O mesmo do F0338: hash e assinatura no manifest, e fechar (ou capturar) a parte de origem.
- **F0349** (Banco) Reconciliar ACL, default ACL, sequences, cron e Vault entre origem e destino (ou ADR de obsolescência) e gravar o SHA-256 dos arquivos de migration.
- **F0351** (Banco) Passo pré-aplicação em apply-migration.yml que exporte o catálogo afetado e grave o SHA do merge e o sha256 da migration como artifact. Confirmar o PITR, que segue pendente do dono por custo (DECISOES_PENDENTES §4).
- **F0353** (Banco) Criar o role snapshot_reader e um secret RO separado para contexto.yml e inventario-estado-semanal.yml, deixando a credencial de escrita só com apply-migration.
- **F0355** (Banco) Migration com ALTER TABLE ... VALIDATE CONSTRAINT nas 3 constraints. Hoje há zero violações, então a validação passa.
- **F0357** (Banco) Doc com EXPLAIN (ANALYZE) das 20 consultas mais caras e decisão por índice nunca usado (manter, ou DROP via migration).
- **F0361** (Banco) Registrar o fechamento das pendências 1-3 e 5-7 com saída de query, ou rodá-las e anexar o resultado.
- **F0362** (Banco) Chamar o reset de pg_stat_statements no fim de supabase/tests/quote-to-sale-stress.sql e dos scripts de carga.
- **F0364** (Banco) VALIDATE CONSTRAINT nos 3 CHECK. Zero violações hoje.
- **F0365** (Processo/docs) Por objeto: telemetria de uso, COMMENT de deprecação, janela de compatibilidade e autorização registrada antes do DROP.
- **F0370** (Banco) Workflow de CI que faça replay das migrations (ou do schema.sql) num Postgres 17 efêmero e falhe em erro.
- **F0381** (CI/deploy) Tornar supabase/migrations/ replayável (neutralizar as relações fantasmas, corrigir divergências ou squash num schema base) e ter um gate de CI.
- **F0389** (Processo/docs) O drill está no código, mas ainda não rodou nenhuma vez. Falta: (1) ter pelo menos uma execução de db-backup.yml com o passo 'DR drill' terminando verde e registrar RTO e contagens no DR_PLAN; (2) corrigir o DR_PLAN.md §4, que diz 'desde 2026-12-02' sem execu…
- **F0391** (Banco) Antes do psql -f em apply-migration.yml, pôr uma guarda de identidade: abortar se SUPABASE_DB_URL não contiver usyxfpqlsspldubptrdl, ou rodar a query das 5 tabelas e exigir 5.
- **F0392** (Banco) Registrar a data e a saída da verificação §9 em MIGRATION_RENAME_MAP.md e atualizar A_planos_execucao.md:429.
- **F0398** (Banco) Revogar EXECUTE de anon nas SECURITY DEFINER restantes que não servem a fluxo anônimo e documentar as que ficam.
- **F0399** (Banco) REVOKE em massa de anon nas tabelas de negócio + ALTER DEFAULT PRIVILEGES FOR ROLE postgres ... FROM anon.
- **F0400** (Banco) Documento de exceções com justificativa por policy e checagem em CI com allowlist.
- **F0403** (Banco) Classificar as policies true restantes (policy, role, cmd, categoria, decisão) e atualizar A_planos_execucao.md:42.
- **F0406** (Banco) Mapa versionado tabela x role x comando (grant e policy efetivos), incluindo FORCE RLS, para todas as tabelas.
- **F0410** (Banco) REVOKE EXECUTE de authenticated em backfill_orders_conversion_seq (e nas demais internas), ou corrigir a matriz §2.
- **F0411** (Banco) Corrigir SECURITY_HARDENING.md §2 e ADR-008 com as funções que de fato são anon, ou dar GRANT a anon se algum fluxo pré-login precisar.
- **F0412** (Banco) Atualizar SECURITY_HARDENING.md §2: award_salesperson_xp hoje não tem EXECUTE para authenticated, get_detailed_kpis não existe e a contagem 113 está defasada.
- **F0413** (Banco) REVOKE EXECUTE de PUBLIC em fn_cron_expected_interval(text) e fn_cron_stalled_threshold(text) via migration; atualizar docs/RLS_AUDIT_QUERIES.md.
- **F0414** (Banco) Versionar as policies vivas de ab_tests/experiments\*/migration_log/security_events e explicar no doc que 20260902221500 só foi marcada no ledger.
- **F0415** (Banco) Policy owner-folder em storage.objects para winloss-reports ou registro de que só service_role usa.
- **F0421** (Banco) Migration idempotente com DROP/CREATE POLICY das policies vivas de experiments, experiment_variants, experiment_assignments, ab_tests, migration_log, webhook_events, security_events, user_2fa_log, error_logs.
- **F0422** (Banco) Versionar policies em drift e checagem de CI pg_policies x migrations.
- **F0434** (Banco) Atualizar ADR-008 com as funções anon reais, rodar o spec no CI (PGHOST) e conferir Security Advisor.
- **F0447** (Processo/docs) Alinhar docs/DATA_DICTIONARY.md às FKs reais ou criar as constraints.
- **F0468** (Banco) Índice em created_at de rate_limit_logs e em captured_at de salesperson_performance_telemetry.
- **F0476** (Banco) Decidir destino do arquivo 20260902221500 e revogar grants amplos de anon nessas tabelas.
- **F0512** (Tela/front) O código está corrigido (lead→sales; score via upsert em lead_scores onConflict sale_id), mas o deploy ativo é anterior ao fix. É preciso reimplantar ai-agent-orchestrator e confirmar que a versão em produção é a nova.
- **F0528** (Banco) Diff por coluna em audit_log_row_change e componente de histórico por campo nas telas de venda/cliente/orçamento.
- **F0529** (Banco) ADR de migrations (convenção de versão, fluxo arquivo→auto-apply, gates). ADR-011 foi usado para WebAuthn; usar ADR-012.
- **F0531** (Banco) Gerar ER do banco real em workflow agendado e versionar.
- **F0532** (Banco) Job que compare definição de funções/views/policies repo×prod e falhe em divergência.
- **F3239** (Banco) Job mensal que exporte os logs para storage frio e registre a execução. Só o purge diário existe.
- **F3242** (Banco) Job em cron.job para dar refresh em mv_competitive_ranking. Hoje o refresh só acontece pelo trigger em sales.
- **F3244** (Banco) Criar a tabela audit_logs_archive e o passo que arquiva antes de apagar.
- **F3249** (Banco) TTL ou particionamento para activities. Já está confirmado audit_log com 365 dias em data_retention_policies.
- **F3252** (CI/deploy) Atribuir as respostas 500 e 404 de net.\_http_response aos destinos chamados por trigger_internal_edge_job.
- **F3282** (Banco) Migration trocando parâmetros de calculate_team_performance para timestamptz.
- **F3296** (Banco) Corrigir docs/soft-delete.md:15 e proteger refs a deals nas migrations se o replay for exigido.
- **F3306** (Banco) 235 de 414 tabelas seguem sem updated_at (sem lista formal de exceções append-only) e 11 tabelas têm a coluna sem trigger (inclui app_config, stage_probabilities, data_retention_policies, supply_outbox, credit_outbox).
- **F3312** (Banco) Teste automatizado real (SQL) de update de unit_price gerando price_history; retenção/idempotência de price_history.
- **F4264** (Banco) Tirar as 5 fn*test*\* de public e revogar authenticated em fn_test_cleanup_dedupe_privileges.
- **F4291** (Tela/front) Usar constante central em useDealProbability.ts:87 e useCloserMetrics.ts:169.
- **F4296** (Tela/front) Capturar ip_address server-side (edge/trigger) ou documentar decisão de deixar nulo.
- **F4335** (Banco) Função já está deployada, mas nada a dispara: criar cron ou chamada na UI de analyze-pipeline-coverage.
- **F4345** (Tela/front) ranking-api já está deployada (bloqueio antigo resolvido), mas a tabela só é alimentada por chamada externa de API que altera score; segue vazia.

### Planejado e não iniciado (65)

- **E004** [media] [dono] (Banco) Versões de migration continuam datadas no futuro (até 20261209000000, e 20261208460000/…530000 com hora 46/53 inválida); o gate exige versão estritamente maior, então quem usar o timestamp de hoje é recusado [depende do dono]
- **E022** [baixa] [dono] (Banco) Três CHECK seguem NOT VALID: quotes_total_value_non_negative, orders_total_non_negative, lead_scores_score_range [depende do dono]
- **E023** [baixa] [dono] (Banco) commissions sem CHECK de valor (aceita negativo) e quote_items sem CHECK de quantidade/preço [depende do dono]
- **E045** [baixa] [dono] (Banco) As duas migrations com BOM UTF-8 continuam com BOM [depende do dono]
- **F0110** (Banco) Tabela genérica de regras de validação com RLS e updated_at, um hook que aplique zod dinâmico nos formulários e uma tela de administração.
- **F0138** (Banco) Cabeçalho 'SUPERSEDED por 20260910153000' no arquivo e registro em MIGRATION_RENAME_MAP.md.
- **F0145** (Banco) Regra no check-migrations que bloqueie DROP/TRUNCATE/DELETE sem WHERE quando não houver marcador de aprovação, e a classificação dos statements históricos.
- **F0158** (Banco) Script que confronte as colunas de .select() com types.ts ou o schema, ligado ao pr-checks. Hoje só existe a proteção do tsc via createClient<Database>.
- **F0177** (Banco) Listar e decidir as 31 relações exclusivas da origem, ou declarar o item obsoleto porque a origem foi rebaixada.
- **F0183** (Banco) Nota de encerramento no topo de CATALOGO_BANCO_ORIGEM_2026-08-26.md citando IDENTIDADE_BANCO_2026-09-13.md:13.
- **F0191** (Processo/docs) Matriz de relações origem×destino ou declarar a etapa 21 obsoleta no STATUS:149.
- **F0192** (Processo/docs) Diff de colunas origem×destino ou declaração de obsoleto no STATUS:150.
- **F0193** (Processo/docs) Diff de constraints ou declaração de obsoleto no STATUS:151.
- **F0194** (Processo/docs) Matriz de índices origem×destino ou declaração de obsoleto no STATUS:152.
- **F0195** (Processo/docs) Diff de enums/extensões/publicações ou declaração de obsoleto no STATUS:157.
- **F0197** (Banco) Reconciliação ACL/cron/Vault/ledger com a origem ou declaração de obsoleto no STATUS:158.
- **F0208** (Processo/docs) Proveniência dos 54 conjuntos ou declarar obsoleto no handoff:311.
- **F0209** (Processo/docs) Matriz de colunas exclusivas do destino ou declarar obsoleto no handoff:312.
- **F0210** (Processo/docs) Levantar colunas null_frac=1 no banco e registrar decisão por coluna (ex. docs/DEAD_COLUMNS.md).
- **F0212** (Banco) Cruzar as 77 tabelas publicadas com assinantes em src/ e migration de DROP ou justificativa por tabela.
- **F0230** (Tela/front) Doc declarando etapas 21-30 obsoletas ou a matriz.
- **F0231** (Processo/docs) Declarar gate 5 obsoleto ou gerar matriz origem×destino×repo.
- **F0241** (Processo/docs) Rodar replay capturando SQLSTATE/statement e versionar a classificação dos 100 erros 'outro'.
- **F0247** (Processo/docs) Documento de proveniência ou declarar obsoleto.
- **F0248** (Processo/docs) Matriz de colunas exclusivas ou declarar obsoleto.
- **F0249** (Processo/docs) Decisão versionada por coluna nula.
- **F0251** (Banco) Revisar as 77 tabelas contra consumidores e reduzir a publication.
- **F0291** (Banco) Envolver os CREATE EXTENSION (pg_net, supabase_vault…) de schema.sql em DO/EXCEPTION.
- **F0312** (Banco) Corrigir as linhas que violam, rodar VALIDATE CONSTRAINT nas 3 e criar o teste SQL convalidated=false.
- **F0318** (Banco) Migration DROP FUNCTION das 8 funções (DDL; PR fica aberta para o dono) e regenerar types.ts.
- **F0319** (Processo/docs) Gerar o diff de rotinas origem×destino, ou ADR declarando a etapa obsoleta (AGENTS.md §7: um banco só).
- **F0321** (Banco) Migration DROP das 5 fn*test*\*, levando a lógica para supabase/tests.
- **F0327** (Banco) Criar role ou credencial Postgres RO auditável e um conector RO.
- **F0342** (Processo/docs) Matriz origem×destino classificada, ou ADR declarando as etapas 21-30 obsoletas (AGENTS.md §7).
- **F0343** (Processo/docs) Diff de colunas origem x destino ou ADR que declare a etapa obsoleta. O conector RO (etapa 11) já existe, então o bloqueio antigo caiu.
- **F0344** (Banco) Diff de constraints origem x destino com severidade, ou ADR de obsolescência.
- **F0345** (Banco) Matriz de equivalência de índices origem x destino, ou ADR de obsolescência.
- **F0346** (Banco) Diff de rotinas origem x destino (965/199), ou ADR de obsolescência.
- **F0347** (Banco) Comparar triggers, views e MVs entre origem e destino, com grafo de impacto, ou ADR de obsolescência.
- **F0348** (Processo/docs) Diff de enums, extensões e publicações entre origem e destino, ou ADR de obsolescência.
- **F0350** (Banco) Processo de deprecação por objeto: REVOKE, medir uso, janela de observação e só então o DROP autorizado.
- **F0354** (Processo/docs) Script que compare as tabelas comuns por PK, contagem e hash, ou ADR de encerramento da etapa.
- **F0356** (Banco) Documento de deprecação por objeto candidato (views e índices duplicados), com REVOKE, telemetria e janela de observação.
- **F0363** (Processo/docs) Script que compare PK, contagem e hash por lote entre origem e destino, ou registro de que a etapa está obsoleta.
- **F0366** (Banco) Quando houver drop: tabela _tomb_<tabela> + migration drop*dead*<tabela>.
- **F0367** (Banco) Profiling do UPDATE por PK em sales (EXPLAIN ANALYZE ou auto_explain), consolidação dos triggers e medição antes e depois.
- **F0393** (Banco) View ou RPC de % de preenchimento e inválidos por campo, página, hook, rota em AppRoutes e entrada no menu.
- **F0407** (Banco) Exportar pg_policies da origem e gerar diff normalizado, ou marcar a etapa como descartada. A dependência da etapa 11 (conector RO) já está resolvida.
- **F0426** (Banco) Lista versionada de exceções USING(true) com justificativa e teste SQL que falhe fora dela.
- **F0457** (Banco) Documento de decisão por tabela e ALTER PUBLICATION DROP TABLE das rejeitadas.
- **F0461** (Processo/docs) Grafo de impacto de triggers/views/MVs a partir do catálogo e pg_depend.
- **F0498** (Processo/docs) Registrar anonymize_data_subject como escritor em DEAD_TABLES.md e tirar call_tracking da lista A.
- **F0525** (Edge function) Incluir tests/migrations no runner Deno ou step test:migrations no pr-checks; remover cópia duplicada em \_shared.
- **F0533** (CI/deploy) Job de PR que aplique migrations do zero (supabase start/db reset).
- **F0535** (CI/deploy) Replay em banco efêmero no CI, após sanear relações fantasmas e divergências de coluna.
- **F0536** (CI/deploy) Mesmo de F0535 + diff final do schema resultante contra o snapshot.
- **F0537** (Banco) Regra no check-migrations.mjs bloqueando DROP/TRUNCATE/DELETE sem WHERE em arquivos novos, com teste.
- **F0538** (Banco) Modo replay em run-sql-tests.sh ou job com Postgres efêmero rodando supabase/tests.
- **F3281** (Banco) updated_at + trigger nas tabelas mutáveis e regra no check:migrations.
- **F3284** (Banco) Metadados de objeto customizado, CRUD genérico, UI e RLS.
- **F3304** (Banco) Migration adicionando created_at às tabelas sem a coluna e padronizando colunas de dinheiro.
- **F4293** (Banco) Decidir RESTRICT vs SET NULL em sales.client_id→clients e aplicar via migration ou registrar a decisão em ADR.
- **F4300** (Banco) Gravar error_message nos jobs de manutenção que falham ou deprecar a coluna.
- **F4366** (Tela/front) Coletor de visitas (script de tracking + endpoint com INSERT) nunca implementado.
- **F4375** (Banco) Trigger BEFORE UPDATE de updated_at em app_config, stage_probabilities, data_retention_policies (e demais 8).

### Iniciado e abandonado (20)

- **F0520** (CI/deploy) Step obrigatório em CI rodando static-contracts.mjs/reconcile-catalog.mjs contra types.ts/snapshot.
- **F0522** (CI/deploy) Mesmo de F0520: gate que falhe em relação/RPC inexistente.
- **F3243** (Banco) Agendar refresh-views/reindex com alvos válidos ou dropar as funções v1 quebradas.
- **F3245** (Banco) Agendar as funções válidas ou dar DROP nas 4 funções v1. Três delas apontam para objetos que não existem.
- **F3255** (Banco) Criar activities_archive ou dropar a função; revogar o authenticated.
- **F3258** (Banco) Dropar as funções do modelo deals ou dar a elas um chamador.
- **F3259** (Banco) Ligar create_version a um trigger ou dropá-la. search_path e anon já foram resolvidos.
- **F3269** (Edge function) Chamador real ou remoção; revogar EXECUTE de anon.
- **F3310** (Banco) CREATE TRIGGER com create_version + UI/hook de entity_versions, ou DROP da função e tabela.
- **F4270** (Edge function) Dar a log_rate_limit um chamador real ou marcá-la como órfã.
- **F4295** (Tela/front) Produtor que grave sales.script_variant (cadência/venda) ou deprecar a coluna e o ScriptABPanel.
- **F4306** (Edge function) Migration de DROP da tabela legada ab_tests ou decisão formal de manter.
- **F4310** (Tela/front) Leitor/escritor real ou DROP/decisão formal (app usa buying_committee_members).
- **F4311** (Tela/front) Leitor/escritor da tabela buying_signals ou DROP; usos atuais são da coluna homônima.
- **F4322** (Banco) Trigger create_version em tabelas reais + leitor de entity_versions, ou DROP da função/tabela.
- **F4325** (Tela/front) Leitor/escritor real ou DROP/decisão formal.
- **F4326** (Tela/front) Leitor/escritor real ou DROP/decisão formal.
- **F4327** (Tela/front) Leitor/escritor real ou DROP/decisão formal (app usa cadence_ab_tests).
- **F4332** (Tela/front) Consumidor real da view ou DROP; feature usa a tabela base.
- **F4336** (Banco) Hook/serviço que grave/leia pipeline_inspections; UI segue com cálculo client-side.

### Implementado com falha (25)

- **N043** [alta] (Banco) log_soft_delete insere colunas inexistentes (changes, reason) e action SOFT_DELETE fora de audit_log_action_check; soft-delete de produto/fornecedor/time sempre falha
- **N042** [media] (Banco) Trigger lê NEW.mood_score mas a coluna é mood_value: todo insert/upsert falha
- **N053** [baixa] (Banco) Mesma função ensure_single_default_filter executada 2x por escrita
- **F0184** (Banco) Corrigir o regex de gen-api-catalog.mjs:177, que trata o schema extensions como nome de função, e regenerar docs/API.md.
- **F0185** (Banco) Ignorar comentários e exigir '(' depois do nome no regex de gen-api-catalog.mjs:177, depois regenerar API.md.
- **F0186** (Banco) Aceitar qualquer prefixo de schema no regex de gen-api-catalog.mjs:177 e regenerar API.md.
- **F0187** (Processo/docs) Corrigir os regex de gen-api-catalog.mjs:177 e :181 e regenerar API.md.
- **F0220** (Banco) Corrigir docs/soft-delete.md para os nomes reais das tabelas.
- **F0223** (Banco) Doc da decisão sobre statements; e reconciliar 5 migrations de 02/12 que estão no repo mas fora do ledger (4 sem efeito em produção).
- **F0233** (Banco) Regra no check-migrations --base que falhe em status M/D de migration existente e registro das exceções.
- **F0254** (Banco) Classificação por arquivo e corrigir nova divergência: 5 migrations de 02/12 no repo sem entrada no ledger.
- **F0259** (Banco) Tirar login_attempts e access_denied_logs de fn_cleanup_stale_logs, ou desativar o cron 7. Hoje a limpeza de 90d anula a política de 180d.
- **F0262** (Banco) Migration: ts_column='captured_at' para salesperson_performance_telemetry, depois validar fn_apply_data_retention.
- **F0281** (Banco) Corrigir ts_column para captured_at, via migration, e validar.
- **F0334** (Banco) Backfill real de sales.stage (a partir de deal_stage_transitions, 1429 linhas) e trigger ou default para vendas novas. O front filtra por stage.
- **F0359** (Banco) Remover ou neutralizar o 'supabase db push --linked' de deploy.yml:156-161. O doc já foi corrigido e o caminho canônico agora é auto-apply-migrations.yml.
- **F0409** (Banco) REVOKE EXECUTE de authenticated em backfill_orders_conversion_seq() e fn_backfill_orders_conversion_seq(), ou corrigir SECURITY_HARDENING.md:68.
- **F0454** (Banco) Remover createBucket best-effort e criar policy em storage.objects para winloss-reports (vendedor usa client JWT e o upload falha, caindo no inline).
- **F0479** (Banco) UPDATE data_retention_policies ts_column='captured_at' p/ salesperson_performance_telemetry + índices temporais faltantes.
- **F0513** (Banco) Remover/mapear 'leads' em report-embed-public:18 e report-builder-execute:22,30,46 e na UI reportBuilderHelpers.ts.
- **F3270** (Banco) Qualificar extensions.hmac em verify_mfa_code e verify_and_enable_totp. Hoje a verificação TOTP quebra em runtime.
- **F3279** (Banco) Corrigir escritas em send-quote-to-client:244-245, generate-loss-coaching:115-118 e calculated_at em deal_health_scores (ou criar colunas).
- **F3301** (Banco) Remover 'leads' dos relatórios (report-embed-public, report-builder-execute, UI); migration e orchestrator já resolvidos.
- **F4359** (Tela/front) Histórico consulta territory_history com sales_territories.id, mas a FK aponta para territories; histórico nunca bate. Corrigir o id ou a origem.
- **F6345** (Banco) Sem token o job ainda sai com success (exit 0), parecendo 'sem drift'.

### Parado ou bloqueado (27)

- **F0155** [dono] (Banco) Retenção de objetos de storage (função + cron sobre storage.objects) e a decisão sobre antivírus, que traz custo ou serviço externo.
- **F0176** [dono] (Processo/docs) Aval do dono para apagar as 22 candidatas (etapa 207). Também falta decisão para as demais tabelas vazias e views fora das 31 órfãs.
- **F0244** [dono] (CI/deploy) Contratar/ativar PITR (add-on pago; decisão de custo). Backup off-site já funciona.
- **F0283** [dono] (Processo/docs) Confirmar tier e PITR (add-on pago) e registrar em DR_PLAN. O backup off-site já opera.
- **F0340** [dono] (Banco) Staging (custo) e ciclo REVOKE→telemetria→janela→DROP para as views e índices duplicados.
- **F0369** [dono] (Processo/docs) O dono decidir entre manter, marcar por flag ou purgar a massa de teste; depois executar a purga ou a flag e excluir esses registros de BI, ranking e metas.
- **F0380** [dono] (Banco) Autorizar e executar o DELETE do registro de sonda e proteger scripts/seed-probe.ts, que ainda grava notes '**probe**'.
- **F0397** (Banco) REVOKE TRUNCATE no default ACL de supabase_admin. Exige superuser/supabase_admin, que o repo não tem (só via suporte Supabase). Constraints ainda NOT VALID.
- **F0404** (Banco) Executar o REVOKE como supabase_admin. Impossível com a credencial postgres; exige suporte Supabase.
- **F0405** (Banco) REVOKE TRUNCATE no default ACL de supabase_admin (via suporte Supabase) e nova coleta do snapshot.
- **F0444** [dono] (Banco) Migration de DROP das 5 fn*test*_ e das tabelas marcadas 'Apagar' (ab_tests, experiments_) após aval do dono.
- **F0448** [dono] (Banco) Parecer por índice e migration DROP INDEX aprovada pelo dono.
- **F0451** [dono] (Banco) Decidir ON DELETE nas 7 FKs → auth.users ou registrar aceite.
- **F0452** [dono] (Banco) Reescrever policies com (select auth.uid()), consolidar permissivas múltiplas, relatório de índices.
- **F0459** [dono] (Banco) Parecer nominal e migration DROP INDEX dos duplicados.
- **F0463** [dono] (Banco) Parecer por índice sem scan e migrations DROP INDEX autorizadas.
- **F0466** [dono] (Banco) Proposta formal por par e DROP INDEX dos duplicados restantes após aval.
- **F0475** [dono] (Banco) Revogar TRUNCATE do default ACL de supabase_admin (exige supabase_admin/suporte Supabase); hoje só mitigado.
- **F0500** [dono] (Banco) Parecer por índice (idx_scan, tamanho, EXPLAIN) e DROP INDEX aprovado.
- **F0501** [dono] (Banco) Medição por grupo e migration DROP INDEX após aprovação.
- **F0505** [dono] (Banco) Lista nominal validada + DROP INDEX aprovado, ou decisão de manter.
- **F0507** [dono] (Banco) Revisão nominal de pg_stat_user_indexes e DROP INDEX aprovado.
- **F3285** [dono] (Banco) Migration de DROP das candidatas 'Apagar' após janela de 30 dias e aval.
- **F4334** [dono] (Tela/front) Provedor real de enriquecimento de pessoa (credencial/contrato) gravando em person_intelligence.
- **L2376** [dono] (Processo/docs) Limpeza resíduo E2E (24 contas)
- **L2457** [dono] (Banco) Repo não reconstrói o banco do zero (\_internal_secrets usada em julho e criada só em novembro; tabela deals fantasma)
- **L2458** (Banco) 5 migrations de 02/12 nunca aplicadas em produção (policy admin page_analytics, TOTP/pgcrypto, giro forjável, replica identity, action items)

### Descomissionar (Bitrix24 sai) (2)

- **F0173** (Processo/docs) Registro mensal datado de count e max(created_at) por candidata, e confirmação de que n8n e Bitrix não escrevem nelas, antes de qualquer DROP.
- **F4298** (Tela/front) ip_address e user_agent continuam sempre nulos; actor_email já é preenchido na maioria das linhas.

## Forecast, BI e relatórios

### Pela metade (existe, falta ligar) (37)

- **N028** [media] (Tela/front) BI Gestor e BI Vendedor não tratam erro: em falha exibem R$ 0 e 0% como se fosse medido.
- **F0542** (Banco) Preencher recency e lastOrders (useClientBI.ts:43,48), derivar confidence (:54) e trocar/rotular recomendações estáticas de industryRecommendations.ts que vão ao PDF (useBIDossierExport.ts:23).
- **F0555** (Tela/front) Trocar ou rotular as recomendações estáticas de src/lib/bi/industryRecommendations.ts exibidas em /ferramentas/bi (BusinessIntelligencePage.tsx:119).
- **F0562** (Edge function) Criar produtor de deal_risk_signals (ex.: detect-at-risk-deals, já ACTIVE) e exibir os sinais no DealHealthHub.
- **F0563** (Tela/front) Rodapé fonte + timestamp em BIMetricCard, PricingKpiCard e demais cards de BI/pricing/SDR.
- **F0571** (Tela/front) Tratar isError em ClosingTimePage e remover o fallback inventado do ClosingTimeChart (:47-53) que a própria página renderiza.
- **F0572** (Tela/front) Passar timeframe ao DealVelocityChart e calcular totalChange/série histórica em useDealAnalyticsVelocity.ts.
- **F0573** (Banco) O deploy em produção não inclui a correção que aceita o cron. Falta redeployar calibrate-win-probability a partir da main (commit d9557dba7). Sem isso, o cron semanal leva 401 e a tabela continua vazia.
- **F0583** (Tela/front) Levar o ranking de vendedores para RPC ou view e eliminar o padrão .map(async nos 5 hooks.
- **F0587** (Tela/front) Emitir um token real e comprovar uma chamada externa ao report-embed-public.
- **F0588** (Banco) O painel já existe. Falta um cron ou edge function que alerte quando all_ok=false.
- **F0597** (Tela/front) report-builder-execute e scheduled-reports-runner já estão publicados. Falta /relatorios-custom no menu (hoje só se chega pelo link do widget) e gerar uso real: as 8 tabelas seguem vazias.
- **F0598** (Banco) A retenção já existe. Falta policy ou RPC de leitura agregada para admin/manager (hoje o admin só vê as próprias linhas) e a coleta de eventos de login.
- **F0600** (Banco) Os crons já existem e as functions aceitam cron. Falta enviar o QBR gerado aos destinatários (só gera notificações internas) e a primeira execução: qbr_reports tem 0 linhas.
- **F0606** (Tela/front) Reordenar os widgets por arrastar e soltar no CustomizableDashboard e salvar a ordem em dashboard_layouts.
- **F0609** (Tela/front) Ações em massa e estado de erro na análise ABC.
- **F0610** (Tela/front) Seletor de métricas comparáveis em /analytics/evolution.
- **F0624** (Tela/front) Ao menos um teste em src/components/bi/ (dashboard agora tem 1).
- **F3330** (Tela/front) Se o critério 'aba do Analytics' valer, adicionar PipelineHealthScore como aba em src/pages/Analytics.tsx.
- **F3335** (Banco) Fazer deploy da versão atual de calibrate-win-probability. A versão em produção ainda exige JWT de usuário, então o cron 258 vai levar 401. Depois, confirmar que deal_probability_scores recebe linhas.
- **F3337** (Banco) Fazer deploy da versão com X-Cron-Secret (#968). deploy.yml só roda em tag ou disparo manual. Depois, confirmar que o cron 259 roda sem 401.
- **F3343** (Banco) Fazer deploy da versão com auth de cron e conferir a primeira execução. win_probability_calibrations e deal_probability_scores continuam vazias, sem produtor em funcionamento.
- **F3349** (Tela/front) A function já está publicada. Continua sem soma/média por grupo (só conta linhas) e não grava em report_executions.
- **F3377** (Tela/front) Adicionar o comentário '// chunked-in-safe: <razão>' acima do .in ou usar chunkedIn.
- **F3378** (Tela/front) Estado de erro em ABCAnalysis.tsx (vazio já existe via emptyIcon nas tabelas).
- **F3390** (Tela/front) Entrada no menu e estado de erro em RelatoriosExecutivos.tsx.
- **F3393** (Tela/front) Link/menu para /relatorios/vendas.
- **F3403** (Banco) goal_type único com CHECK para revenue/deals/calls/meetings/emails e tela que crie metas de cada tipo.
- **F4406** (Tela/front) Tratar o estado de erro de useABCAnalysis em ABCAnalysis.tsx.
- **F4461** (Tela/front) Empty-state explícito em QuotaScenarioChart (renderizado em QuotaAttainmentPredictor.tsx:66 sem guarda). CalibratorBucketCurve não existe (equivalente CalibrationCurveChart já tem vazio).
- **F4469** (Banco) Criar cron para predict-quota-attainment (função já deployada); tabelas seguem vazias.
- **F4475** (Banco) Criar cron periódico para generate-revenue-forecast (já deployada).
- **F4484** (Banco) A calibração já está publicada e agendada. Falta a primeira execução: o job semanal roda na segunda, 07/12, e até lá as tabelas que o painel lê seguem vazias.
- **F4498** (Processo/docs) Fazer deploy de revops-hub. A correção dos outcomes está no repositório, mas não em produção, onde activity_efficiency segue em 0.
- **F4518** (Tela/front) Unificar as duas implementações do hook em uma só.
- **F4588** (Banco) A migration 20261202100000_page_analytics_admin_le_tudo.sql está no main mas NÃO rodou em produção; aplicar (re-disparar apply-migration).
- **F4690** (Tela/front) 3º teste com isError:true em MarginAlertsCard.test.tsx.

### Planejado e não iniciado (16)

- **E048** [media] [dono] (Tela/front) Relatório de atividades da equipe ainda lê activities do período inteiro sem paginação (trunca em 1000 linhas); #803 paginou outros hooks, não este [depende do dono]
- **E011** [baixa] [dono] (Tela/front) Token do relatório público ainda vai na URL (?token=) além do header; a função ainda aceita token por query [depende do dono]
- **E035** [baixa] [dono] (Edge function) view_count do relatório público é lido-somado-gravado (não atômico) [depende do dono]
- **F0548** (Banco) Criar formulário de projeção manual em DemandForecastDashboard.tsx com insert em demand_forecasts (coluna de origem 'manual').
- **F0560** (Tela/front) Implementar drag-and-drop (@dnd-kit) em CustomizableDashboard.tsx atualizando x/y/w/h antes do saveLayout.
- **F0584** (Processo/docs) Endpoint read-only estável para BI (view, RPC, CSV ou OData) autenticado por api_tokens, documentado e testado.
- **F0585** (Processo/docs) O mesmo de F0584.
- **F0586** (Processo/docs) O mesmo de F0584.
- **F0607** (Banco) Métricas de completude de campos (clients/sales/leads) via view/RPC + hook e painel consolidado de qualidade de dados com rota/menu; só existe a deduplicação.
- **F0608** (Banco) Tabela subscriptions com RLS, cálculo MRR/ARR e página com rota/menu (se o negócio de fato precisar de receita recorrente).
- **F0619** (Tela/front) Criar src/hooks/reports/useMonthlySalesBenchmark.test.tsx (sucesso/erro/null).
- **F0623** (Tela/front) Mesmo de F0619: teste do hook useMonthlySalesBenchmark.
- **F3355** (Banco) Tudo: tabela de touchpoints, modelos first/last/linear/U-shape, hook e UI.
- **F3365** (Banco) Tudo: tabela de cronograma de receita, regras ASC 606, hook e UI.
- **F3401** (Banco) ADD COLUMN pessimistic/realistic/optimistic/actual_realized_value/horizon_days em forecast_snapshots e gravar em snapshot-forecast.
- **F4416** (Tela/front) Implementar drag-and-drop/redimensionamento real ou retirar a alegação dos docs.

### Iniciado e abandonado (19)

- **F0564** (Edge function) Hook com mutation resolved_at/resolved_by sobre deal_risk_signals, painel com botão Resolver montado e produtor (edge/cron) dos sinais.
- **F0566** (Banco) Produtor das metas progressivas (trigger/cron chamando increment_goal_progress ou UI de criação).
- **F0611** (Edge function) Conceder EXECUTE a anon e usar a RPC, ou remover função e tabela embedded_report_tokens órfãs e corrigir ADR-008/API.md.
- **F3358** (Edge function) Ligar a RPC a algum chamador ou removê-la.
- **F3359** (Edge function) Ligar a algum chamador ou remover.
- **F3360** (Edge function) A RPC está no schema private, que não é exposto, e não tem chamador; o cohort continua calculado no cliente. Expor e ligar, ou remover.
- **F3361** (Edge function) A RPC da v1 está morta (o embed usa report-embed-public). Remover ou religar.
- **F3362** (Edge function) Ligar a um hook/UI ou remover. A função foi corrigida no banco em 01/12, mas segue sem chamador.
- **F3366** (Edge function) Ligar a algum chamador ou remover.
- **F3367** (Edge function) Ligar a algum chamador ou remover.
- **F4457** (Banco) Criar edge/trigger/job que escreva em performance_impact_factors.
- **F4500** (Edge function) Ligar a um fluxo de BI por fonte de lead ou remover.
- **F4507** (Edge function) Criar um cron ou edge function que chame a função periodicamente. Ela foi corrigida no banco em 01/12, mas segue sem chamador.
- **F4654** (Edge function) Consumidor real ou drop documentado de cohort_analyses.
- **F4657** (Edge function) Dropar/migrar embedded_report_tokens (embed real usa report_embed_tokens).
- **F4670** (Banco) Produtor real (job/trigger) para lead_intelligence_metrics ou remover leitura/tabela.
- **F4682** (Edge function) Escritor para report_executions ou decisão de descontinuar.
- **F4683** (Edge function) Decidir manter ou dropar report_schedules (fluxo real usa scheduled_reports).
- **F4685** (Edge function) Drop ou escritor real para salesperson_performance_telemetry.

### Implementado com falha (40)

- **N020** [alta] (Tela/front) Widget 'Previsão de vendas' do dashboard: pipeline aberto = status NOT IN (completed,lost) inclui won/closed/cancelled; previsão = ponderado + 15% de TODA a receita ganha histórica; confiança = 40 + 0,5 x nº de deals. Usar OPEN_SALE_STATUSES, janela de períod…
- **N068** [alta] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N002** [media] (Tela/front) useWeeklyComparison ignora o .error das 6 consultas do Promise.all e devolve zeros como se fossem medidos; receita usa created_at da venda (não data de fechamento) e select sem paginação.
- **N069** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N070** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N073** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N076** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N081** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N001** [baixa] (Tela/front) Card 'Comparação Semanal' (/analytics aba Semanal) mostra R$ 45.000, 12 vendas, 32% conversão etc. inventados enquanto carrega, quando a consulta falha ou devolve vazio. Trocar o fallback literal por estados loading/erro/vazio.
- **N008** [baixa] (Tela/front) Heatmap de sazonalidade afirma que células quentes têm propensão de fechamento '3.4x maior' que a média: número literal, não calculado da matriz.
- **N019** [baixa] (Tela/front) Card herói do dashboard mostra '94% CONFIDENCE' e tooltip 'IA INSIGHT: alta probabilidade de conversão...' fixos em qualquer valor.
- **N050** [baixa] (Banco) Referencia colunas inexistentes de forecast_snapshots (snapshot_date, horizon_days, realistic_value, actual_realized_value) e de forecast_accuracy (period_start, period_end, forecasted_value, actual_value, deviation_pct)
- **N083** [baixa] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **F0543** (Banco) O cron mensal criado vai responder 401. Falta aceitar a chamada do cron (isAuthorizedCronRequest + X-Cron-Secret) em supabase/functions/snapshot-forecast/index.ts:12-26 e fazer deploy. O botão manual funciona.
- **F0546** (Tela/front) Remover ou marcar 'em breve' os cards fixos intelligenceFeatures (Market Signals, Visitor ID...) de StrategicRecommendations.tsx:8-26/44-72.
- **F0556** (Tela/front) Calcular recency e lastOrders a partir de sales em useClientBI.ts:43,48 e derivar confidence em :54.
- **F3314** (Tela/front) Trocar o fallback fixo de ClosingTimeChart.tsx:47-53 por estado vazio; calcular ciclo created_at→fechamento das vendas ganhas.
- **F3331** (Banco) O cron existe, mas a function exige JWT de usuário e o cron manda a anon key, então toda execução vai dar 401. Falta aceitar chamada de cron (isAuthorizedCronRequest/X-Cron-Secret), como já fazem qbr-generator e calibrate.
- **F3332** (Banco) O cron diário existe, mas generate-executive-briefing exige JWT de admin/manager (getUserClient) e rejeita a chamada do cron (anon + X-Cron-Secret). Falta o caminho de cron na function; executive_briefings tem 0 linhas.
- **F3334** (Banco) O cron mensal snapshot-forecast existe e a function está ACTIVE, mas ela exige JWT de usuário (auth.getUser), e o cron vai receber 401. Falta suportar chamada de cron em snapshot-forecast e em compute-forecast-accuracy.
- **F4435** (Tela/front) Chamar qbr-generator (ACTIVE) para a narrativa ou remover o rótulo 'Narrativa gerada por IA' e o Sparkles.
- **F4442** (Tela/front) Ligar sliders a pipeline/sales_goals reais e calcular confidence/stability.
- **F4449** (Banco) O cron diário vai responder 401: falta aceitar a chamada do cron em compute-forecast-accuracy/index.ts:19-33 e fazer deploy. A tabela de confiança segue vazia.
- **F4459** (Banco) Mesmo fio do F4449: o cron leva 401 na edge compute-forecast-accuracy, que exige JWT de usuário. Também depende de forecast_snapshots, cujo cron também falha (F0543). A tabela segue com 0 linhas.
- **F4471** (Tela/front) Derivar recomendações de products/vendas reais ou remover o bloco 'Recomendações Expert'.
- **F4476** (Edge function) Calcular média de dias e contagem de alertas sobre todos os deals (agregar na edge), não nos 50 retornados.
- **F4480** (Tela/front) Adicionar rótulos PT-BR para won, closed, lead e lost em STATUS_LABEL.
- **F4495** (Banco) Tirar 'leads' das entidades permitidas (não existe tabela nem view public.leads) e guardar o limite de requisições em tabela, não em memória.
- **F4526** (Tela/front) Calcular recency real, preencher lastOrders e topCategories e tirar a confiança fixa em 90.
- **F4573** (Tela/front) Ligar confiança, projeção e gap vs meta a cálculo real ou remover o card.
- **F4577** (Banco) Alimentar category_metrics/daily_metrics (cron/trigger) ou calcular direto de sales.
- **F4585** (Tela/front) Premissas configuráveis/persistidas ou explicitadas na UI do /roi.
- **F4591** (Banco) Restringir SELECT de deal_stage_transitions por dono/time/role.
- **F4592** (Banco) Policy SELECT escopada em deal_velocity_alerts.
- **F4595** (Banco) Policy SELECT escopada em stage_velocity_baselines.
- **F4643** (Tela/front) Mínimo de pontos com estado 'dados insuficientes' e MAPE por holdout em vez de in-sample.
- **F4645** (Tela/front) Recomendações derivadas de dado real do cliente ou remover a seção.
- **F4693** (Tela/front) Reescrever o teste para exercitar useDashboardKPIs via renderHook em vez do mock do rpc.
- **L2447** (Banco) Crons agendados pela #968 chamam funções que exigem JWT de usuário (briefing, forecast accuracy, snapshot)
- **L2464** (Banco) 6 crons da #968 agendados para funções que exigem JWT de usuário (sempre 401): detect-stuck-deals, compute-forecast-accuracy, snapshot-forecast, generate-executive-briefing, calculate-committee-coverage, create-stagnant-tasks

### Parado ou bloqueado (3)

- **L2444** [dono] (Banco) PR #960 aberta: forecast deixa de zerar o score (total_score→score), retenção de cron_failure_alerts e gate de tabela inexistente
- **L2452** [dono] (Banco) Receita ganha 100% composta de dado de teste (excluir por flag ou purgar)
- **L2470** [dono] (Processo/docs) Dados semeados em produção (**aug2026**, Cliente Demo, E2E) continuam presentes

### Não verificável (1)

- **F0602** [dono] (Banco) Falta comprovar uma execução real, como o próprio item exige: linha em scheduled_report_runs e objeto no bucket report-snapshots. Hoje não há nenhum relatório agendado para gerar uma.

## Gamificação e Arena

### Pela metade (existe, falta ligar) (89)

- **F0972** (Tela/front) role=dialog, aria-modal, Escape e foco inicial/focus-trap no LevelUpOverlay/StreakMilestoneOverlay.
- **F0977** (Banco) Job pg_cron que faça refresh de mv_competitive_ranking na virada de período, via migration.
- **F0979** (Tela/front) Vincular chat a batalha (battle_id ou reuso) e integrar o chat dentro de BattleArena.
- **F0987** (Banco) UI específica de alertas de expiração enviados; hoje 0 alertas gravados e só caem na lista genérica de conquistas.
- **F0989** (Banco) Vitrine de badges em destaque no perfil + animação de unlock via realtime; seed de collectible_badges.
- **F0992** (Processo/docs) Bloco 'Mais elogiados' agregando kudos por destinatário.
- **F0993** (Banco) Tabela de prêmios configuráveis + CRUD admin; hoje PRIZE_SLICES fixo no front e no SQL.
- **F0994** (Tela/front) Trilha visual de milestones desbloqueáveis.
- **F0995** (Tela/front) Toast + confetti no handler realtime ao subir de posição.
- **F0996** (Tela/front) Renderizar weekly_matchups em formato bracket.
- **F0997** (Tela/front) Fonte e exibição de prêmios da semana; estado de erro no WeeklyRanking.
- **F0998** (Banco) Confirmar na apuração de 07/12 00:05 que resolve_weekly_matchups grava winner_id agora que xp_history tem dados.
- **F0999** (Banco) Seed/cadastro de leagues e collectible_badges; XP server-side já existe.
- **F1031** (Banco) Trigger em sales/activities chamando sync_challenge_progress para atualizar por evento; corrigir doc que cita useChallengeProgressUpdater.
- **F1032** (Banco) Criar o carro automaticamente ao criar o vendedor (trigger ou RPC ensure_race_car).
- **F1036** (Banco) O produtor foi criado só no cliente: upsert preguiçoso em useMyRival quando o vendedor abre a tela. A tabela continua vazia; falta um produtor no servidor (RPC/cron/process-race-event) ou confirmar que o upsert grava.
- **F1037** (Tela/front) Assinar postgres_changes de salesperson_xp no ranking (useCompetitiveRanking) e corrigir o doc que cita RealtimeXPRanking.
- **F1054** (Banco) Backfill dos ativos sem carro, trigger em salespeople ou cobertura de todos os papéis em start-race-season, e checar erro do insert.
- **F1057** (Banco) Aplicar 20261202150000 (cobre só available_spins; não está no ledger) e incluir DROP 'Insert own spins' + REVOKE DML em prize_wheel_spins.
- **F1063** (Tela/front) Falta ao menos um teste em src/components/race/.
- **F1070** (Banco) O XP já foi entregue. Falta a concessão de giros: UPSERT em available_spins e remover a nota 'disabled' de auto_victory_post e maintain_sales_streaks.
- **F3514** (Banco) Aplicar a migration 20261202160000 (REPLICA IDENTITY FULL); sem ela o level-up nunca dispara (falha fechada).
- **F3519** (Banco) Migration com cron.schedule chamando private.settle_performance_bets.
- **F3520** (Banco) Job cron que dispare start-race-season e auth de cron no handler.
- **F3521** (Banco) Cron de refresh do ranking que o doc afirma (ou corrigir o doc: hoje é só trigger em sales).
- **F3525** (Processo/docs) Reimplantar ranking-api com verify_jwt=false. A versão em produção (v24) é anterior ao fix #956, e o gateway barra o token do integrador com 401 antes de a function rodar. Em consequência, a API e a tela /admin/ranking-api ficam inalcançáveis.
- **F3528** (Tela/front) Aplicar multiplicador de active_power_ups no XP (award_sale_xp) e invalidar queries de XP/achievements no onSuccess da roleta.
- **F3536** (Banco) Teste concorrente/adversarial da roleta (mesmo request_id, saldo 1).
- **F3540** (Banco) Agendar private.settle_performance_bets (cron) ou chamá-la de check_performance_bets_completion.
- **F3542** (Processo/docs) Aplicar combo_tracking.current_multiplier no cálculo de XP (award_sale_xp).
- **F3549** (Banco) Atualizar docs/DOCUMENTACAO_SISTEMA.md (hook inexistente) e parar de engolir erro do RPC no cliente.
- **F3550** (Banco) Conceder conquistas de streak automaticamente (cron/trigger chamando claim_streak_achievements ou chamada no carregamento do dashboard). A página /desafios-diarios agora está no menu, mas a concessão continua manual.
- **F3557** (Banco) A entrada no menu foi resolvida. Falta o mecanismo que concede badges (insert em salesperson_badges); a seção continua sempre vazia.
- **F3562** (Tela/front) Menu, botão ou link que leve a /race-arena/spectator/<seasonId>.
- **F3567** (Edge function) Função/trigger/edge que avalie collectible_badges, insira em salesperson_badges e conceda xp_reward.
- **F4817** (Tela/front) Exibir RaceBadgeShowcase em rota de vendedor e decidir sobre share card.
- **F4831** (Tela/front) Calcular item Pit Stop de dado real e, se exigido, forçar CarCustomizer sem race_car.
- **F4843** (Banco) Cadastrar ligas em produção (seed ou tela admin) para 'Entrar na Liga' funcionar.
- **F4844** (Tela/front) Tooltip glass/border-glow e ícone Star conforme DESIGN_SYSTEM.md, ou corrigir o doc.
- **F4845** (Banco) Tela admin de prêmios/probabilidades; hoje hardcoded.
- **F4857** (Banco) Cron/trigger que detecte mudança de posição e grave notificações.
- **F4870** (Banco) Histórico/alternância de temporadas na UI do vendedor e transição automática.
- **F4871** (Banco) Tela/fluxo de admin para criar time e adicionar membros (o RLS de admin já existe).
- **F4872** (Banco) Função/cron que resolva partidas e gere rodadas seguintes; tratar erro dos updates em startTournament; seeding não aleatório.
- **F4878** (Banco) Popular leagues/league_members (inscrição de vendedores em ligas) para o reset ter efeito.
- **F4898** (Banco) Parar de engolir o resultado/erro da RPC sync_challenge_progress no cliente.
- **F4904** (Banco) Corrigir docs/API.md (função é private, não public) e remover/usar a função SQL órfã private.check_quote_expirations.
- **F4916** (Tela/front) Detectar inatividade (visibilitychange ou eventos de atividade) para pausar ou zerar a contagem.
- **F4946** (Banco) Semear as ligas ou criar um admin de ligas. Sem isso ninguém entra e o reset semanal não tem quem mover.
- **F4950** (Banco) Semear collectible_badges e criar a concessão (trigger/RPC/cron) em salesperson_badges.
- **F4952** (Tela/front) Prêmios configuráveis no ranking semanal e semear as ligas. O ImprovementPlan ganhou ação de exportar, mas os passos continuam fixos.
- **F4953** (Banco) Listar para o gestor os desafios futuros e vencidos, com editar e desativar.
- **F4958** (Banco) Semear as ligas (a aba Ligas segue vazia). O ImprovementPlan já tem ação real (exportar), mas o conteúdo continua fixo.
- **F4961** (Banco) Semear o catálogo e criar a concessão de badges.
- **F4965** (Tela/front) Link, botão ou menu que leve a /race-arena/tv.
- **F4995** (Banco) Coluna updated_at NOT NULL DEFAULT now() + trigger update_feed_comments_updated_at via migration.
- **F4996** (Banco) updated_at + trigger update_feed_reactions_updated_at via migration.
- **F4997** (Banco) updated_at + trigger update_kudos_updated_at via migration.
- **F4999** (Banco) updated_at + trigger em league_history via migration.
- **F5000** (Banco) updated_at + trigger em leagues via migration.
- **F5001** (Banco) updated_at + trigger em mood_entries via migration.
- **F5004** (Banco) updated_at + trigger em race_daily_snapshots via migration.
- **F5005** (Banco) updated_at + trigger em race_overlay_telemetry via migration.
- **F5006** (Banco) updated_at + trigger em race_reactions via migration.
- **F5008** (Banco) updated_at + trigger em race_scoring_rules via migration.
- **F5010** (Banco) updated_at + trigger em race_team_members via migration.
- **F5012** (Banco) updated_at + trigger em race_unlocks via migration.
- **F5013** (Banco) updated_at + trigger em race_user_daily_checkins via migration.
- **F5015** (Banco) updated_at + trigger em rank_change_notifications via migration.
- **F5016** (Banco) updated_at + trigger em ranking_notifications via migration.
- **F5017** (Banco) updated_at + trigger em sales_battles via migration.
- **F5021** (Banco) updated_at + trigger em squad_members via migration.
- **F5023** (Banco) updated_at + trigger em tournament_matches via migration.
- **F5024** (Banco) updated_at + trigger em tournament_participants via migration.
- **F5025** (Banco) updated_at + trigger update_tournaments_updated_at via migration.
- **F5026** (Banco) updated_at ou exceção registrada em SCHEMA_CONVENTIONS para tabela efêmera.
- **F5028** (Banco) updated_at + trigger em weekly_matchups.
- **F5029** (Banco) updated_at ou exceção append-only registrada em SCHEMA_CONVENTIONS.
- **F5033** (Tela/front) Ler {error} do RPC sync_challenge_progress e reportar; trocar console.error por errorTracking em salesRealtimeUtils.
- **F5041** (Banco) updated_at + trigger (ou exceção append-only) em achievements; confirmar conquistas orgânicas.
- **F5042** (Banco) Aplicar multiplier de power-up ativo no crédito de XP; corrigir DATA_DICTIONARY.
- **F5044** (Banco) Aplicar xp_multiplier da temporada no XP; job de encerramento; updated_at; corrigir DATA_DICTIONARY:2055.
- **F5045** (Banco) Só tratar o erro do RPC sync_challenge_progress no front (rotação já funciona).
- **F5046** (Banco) Só falta corrigir docs/DATA_DICTIONARY.md:2271-2275: ainda lista colunas user_id/target/progress/date/completed, que não existem na tabela. A geração dos desafios já funciona.
- **F5047** (Banco) Falta updated_at ou documentar a tabela como append-only. Falta também confirmar a primeira conquista gravada: a tabela ainda tem 0 linhas.
- **F5050** (Banco) Falta cadastrar os 5 tiers em public.leagues via migration de seed. Falta updated_at.
- **F5059** (Banco) Falta cadastrar as ligas em public.leagues. Sem elas o botão de entrar não aparece.
- **F5079** (Banco) Falta o auto-provisionamento (trigger em salespeople ou backfill) para todos os vendedores ativos.
- **F5093** (Banco) Falta teste de integração real (Supabase local ou branch) para roleta, roteamento, portfólio e inbound.

### Planejado e não iniciado (21)

- **E003** [media] [dono] (Banco) award_bonus_if_eligible (SECURITY DEFINER) não confere trigger_condition: qualquer vendedor chama a RPC direto e recebe qualquer prêmio ativo global (status pending, entra na fila de pagamento). O 009 só corrigiu o fallback do navegador [depende do dono]
- **E005** [media] [dono] (Tela/front) Ranking mensal não chega à avaliação de premiação: monthlyRank segue null fixo, toda premiação por rank_top nunca é atingida [depende do dono]
- **E018** [media] [dono] (Tela/front) Premiação conta venda excluída e venda de qualquer status: consulta de sales do mês sem deleted_at e sem filtro de ganho [depende do dono]
- **E058** [media] [dono] (Tela/front) Duas tabelas de nível do vendedor continuam coexistindo (useSalespersonXP vs lib/gamification) [depende do dono]
- **E021** [baixa] [dono] (Tela/front) Total de premiações soma computed_amount de bônus fixos (R$) e percentuais na mesma conta [depende do dono]
- **E041** [baixa] (Tela/front) award_bonus_if_eligible (que grava prêmio na fila de pagamento) não é exercitada por nenhum teste
- **F1001** (Processo/docs) Escrever ADR da Race Arena (ou remover a referência em docs/runbooks/race-arena.md). O ADR-010 duplicado já foi renumerado.
- **F1005** (Banco) Registrar em docs/decisions/ a decisão manter/arquivar o competitivo social (chat, ligas, torneios, apostas, kudos).
- **F1009** (Processo/docs) Criar ADR da Race Arena ou remover a referência no runbook.
- **F1024** (Tela/front) Migrar useWeeklyRanking para RPC/view agregada no servidor e produzir o documento de orçamento de queries por tela.
- **F1044** (Tela/front) Página/rota de streaks com calendário e recordes, no AppRoutes e no menu.
- **F1047** (Banco) Decidir os campos públicos (pseudonimizar), criar view/RPC com acesso anon explícito ou revogar anon, gerador de link expirável, teste anon em e2e e privacy review registrada.
- **F1051** (Banco) REVOKE ALL ON public.race_spectator_view FROM anon (ou view pseudonimizada) versionado em migration, e ajustar o teste de contrato.
- **F1060** (Banco) Falta staging ou branch Supabase e um script versionado de concorrência da roleta (mesmo request_id).
- **F1061** (Tela/front) Falta criar a suíte descrita (raceColors, raceFormatters, useSessionDuration, CheckeredFlag, CarPresetCard, fuzz) ou corrigir o relatório.
- **F1067** (Banco) Falta supabase/tests/prize_wheel_rls_concurrency.sql cobrindo os 5 cenários e a remoção da policy ALL de escrita.
- **F1068** (Banco) Falta versionar o cenário de duas transações com o mesmo p_request_id em supabase/tests e ligá-lo ao CI.
- **F3552** (Tela/front) Hook ou filtro de ranking por papel (SDR/closer) usado por uma página, ou registro formal da remoção.
- **F4885** (Banco) Trigger/job que provisione race_cars para cada vendedor ativo.
- **F4944** (CI/deploy) Comentário // chunked-in-safe: <razão> acima de useRaceReactions.ts:31.
- **F4945** (Tela/front) Comentário // chunked-in-safe: acima de useRaceTeams.ts:51 e :61.

### Iniciado e abandonado (35)

- **F0963** (Tela/front) Montar CompactGamificationCard em alguma tela ou remover arquivo e re-export.
- **F0978** (Banco) Ligar useRaceViewMode/useCalmMode/useRaceSounds/RaceOnboardingChecklist a race_user_preferences.
- **F0985** (Edge function) Formulário admin que grave race_teams/race_team_members.
- **F1038** (Tela/front) Exportar useXPToast e chamar showXP no onSuccess dos claims, ou remover o provider morto.
- **F1050** (Banco) A migration 20261202150000 foi mergeada (#888) mas nunca aplicada: falta aplicá-la. Ela também não trata o 'Insert own spins' de prize_wheel_spins; falta DROP dessa policy e REVOKE de escrita.
- **F1059** (Tela/front) Faltam testes em src/lib/race/ (easings.test.ts) e a atualização do baseline. A lógica de celebração foi para components/gamification.
- **F3529** (Banco) Chamador real (trigger/edge) para alimentar XP semanal da liga; trocar != por IS DISTINCT FROM.
- **F3532** (Banco) Remover increment_combo (código morto duplicado do trigger) ou corrigir a guarda NULL.
- **F3533** (Banco) Chamador (trigger em sales/activities ou RPC no front) para metas progressivas; corrigir guarda NULL.
- **F3534** (Banco) Remover increment_sales_streak ou ligá-la a trigger; streak real é maintain_sales_streaks.
- **F3570** (Banco) Falta ligar notify_sale_completion a um trigger ou removê-la. A parte do sync_sales_statuses foi resolvida de propósito.
- **F4850** (Tela/front) Exportar useXPToast e chamá-lo nos ganhos de XP.
- **F4859** (Banco) Ler/gravar preferências em race_user_preferences.
- **F4868** (Banco) Insert de telemetria a partir das sessões de overlay TV/spectator.
- **F4891** (Banco) Anexar process_performance_bet_event a trigger real (a migration que o cria consta no ledger mas o trigger não existe) ou removê-la.
- **F4893** (Banco) Religar a concessão de giros em available_spins nas funções ativas de vitória/streak.
- **F4895** (Banco) Anexar private.sync_weekly_xp a trigger real ou removê-la.
- **F4897** (Edge function) Conectar private.check_is_first_sale a trigger de sales/clients ou removê-la.
- **F4903** (Banco) Mesma causa de F4891: check_performance_bets_completion só é chamada por process_performance_bet_event, que não tem trigger.
- **F4915** (Banco) Chamar celebrate() em algum fluxo real para que useRecordAchievement grave em achievements.
- **F4933** (Tela/front) Recriar o teste de ordenação de useRaceLeaderboard.
- **F5035** (Edge function) RPC/cron que encerre rodada, grave is_eliminated/eliminated_in_round/final_position e gere próxima rodada; bracket_type na UI.
- **F5039** (Banco) RPC/cron que em ends_at marque completed e grave winner_id.
- **F5049** (Banco) Falta um consumidor (UI ou RPC de histórico de liga) ou o drop. Falta updated_at. Ligas e membros continuam vazios.
- **F5052** (Banco) Falta religar a concessão de giros (trigger que faça UPSERT em available_spins) e restringir a policy ALL a SELECT.
- **F5054** (Banco) Falta repovoar o catálogo e criar a rotina que avalia unlock_condition e grava salesperson_badges.
- **F5060** (Banco) Falta o crédito real de giros (UPSERT em available_spins na venda ou no streak). Hoje a roleta nunca tem giro disponível.
- **F5061** (Edge function) Falta o processo que grava a telemetria de overlay/TV.
- **F5064** (Banco) Falta a UI ou o fluxo que grave em race_team_members.
- **F5065** (Banco) Falta a UI ou o fluxo que crie equipes em race_teams.
- **F5067** (Banco) Falta o trigger ou cron que detecte mudança de ranking e grave rank_change_notifications.
- **F5070** (Banco) Falta semear collectible_badges e criar o mecanismo que grava salesperson_badges.
- **F5071** (Banco) Falta um escritor real de salesperson_leagues.
- **F5088** (Banco) Falta decidir entre ligar o código à tabela (no lugar do localStorage) ou removê-la por migration.
- **F5092** (Tela/front) Falta um consumidor para race_rivalries_view ou a remoção dela. O rival usa race_rivalries_persistent.

### Implementado com falha (35)

- **N013** [media] (Tela/front) Card da arena de metas inventa nível e XP: LVL = floor(progresso/10)+1, barra 'XP' = (progresso % 10)\*10 e texto fixo '+125 XP para o Próximo Nível', sem ler salesperson_xp. (Contador de reações aleatório já catalogado à parte.)
- **N014** [media] (Tela/front) Feed 'Arena Pulse' simula eventos: horários fixos ('LIVE','5m','10m','20m','2m'), evento social 'Recebeu reações da equipe' gerado por index%3 ('social interaction event simulation') e selo '+500 XP Gained' em toda vitória.
- **N009** [baixa] (Tela/front) Heatmap de atividades diz 'Sua consistência está 15% superior à média do ciclo anterior' para todo usuário; percentual literal.
- **N011** [baixa] (Tela/front) Card de ranking de vendedores exibe multiplicador '2.5x' fixo em todos os cards, sem vínculo com power-up/temporada.
- **N015** [baixa] (Tela/front) Duelo de atividades projeta '+N calls para virar o jogo nas próximas 2h' com fator 1.5 e janela de 2h inventados.
- **N016** [baixa] (Tela/front) Missões diárias exibem 'Reseta em 14h 22m' fixo; deveria contar até o próximo reset real (rotate-daily-challenges às 6h).
- **N017** [baixa] (Tela/front) Barra de progresso da temporada ativa fica sempre em 65%; calcular (agora - starts_at)/(ends_at - starts_at).
- **N048** [baixa] (Banco) Pares duplicados com regras divergentes (sync_performance_bets usa deal_status/starts_at; private.update_performance_bet_progress usa status won/completed/created_at)
- **N051** [baixa] (Banco) INSERT em public.xp_transactions, tabela inexistente; agendar (F3519/F3540) sem corrigir vai falhar
- **N054** [baixa] (Banco) Dupla postagem no victory_feed para a mesma venda (Venda Fechada + Fechamento Épico >=5000)
- **F0951** (Tela/front) Trocar 'Players 1,248' fixo e badge 'ONLINE' fixo por contagem/status reais (ou remover).
- **F0969** (Banco) Aplicar current_multiplier do combo no crédito de XP (award_sale_xp/add_salesperson_xp) ou tirar da UI a promessa de multiplicador.
- **F0970** (Tela/front) Tabela de perguntas/respostas com RLS, gravar conclusão e creditar XP via RPC; hoje promete XP e não credita.
- **F0988** (Processo/docs) Reimplantar ranking-api com verify_jwt=false, porque o deploy atual ignora o config.toml. Na página, usar o SUPABASE_URL de env.ts, que tem valor padrão, em vez de import.meta.env com fallback ''.
- **F1002** (Tela/front) Definir keyframes/utility fire-pulse ou trocar os usos por animate-streak-fire.
- **F1029** (Tela/front) Redeployar ranking-api para valer o verify_jwt=false; guardar e comparar o token como hash; responder 401, e não 403, quando falta o token.
- **F1030** (Tela/front) Tabela de perguntas com RLS, registro de tentativa e crédito de XP por RPC; remover QUIZ_BANK fixo.
- **F1056** (Banco) Aplicar DROP POLICY 'Insert own spins' (prize_wheel_spins) e 'Own spins manage' (available_spins) em produção via nova migration e conferir.
- **F3537** (Banco) Dropar de fato 'Insert own spins' e 'Own spins manage' e revogar INSERT/UPDATE de authenticated; a migration consta no ledger mas o efeito não está em prod.
- **F3538** (Banco) Remover/restringir a policy ALL de available_spins (WITH CHECK vazio) para impedir o usuário gravar spins_count.
- **F3554** (Banco) Listar os participantes da temporada e aplicar competitive_seasons.xp_multiplier no crédito de XP. Hoje o multiplicador é só visual.
- **F4815** (Tela/front) Ler conquistas reais via hook, mostrar só as obtidas, estados vazio/loading.
- **F4840** (Tela/front) Remover contador de reações aleatório, persistir 'Arquivar', tendência por série temporal.
- **F4860** (Tela/front) Tabela com RLS para respostas pulse/eNPS e insert ao concluir.
- **F4866** (Banco) Gravação de rivalidade não acontece em produção (0 linhas apesar de 8 carros e temporada ativa); montar RivalryBadge.
- **F4894** (Tela/front) Trocar \_user_league := 'bronze' pela liga real do usuário.
- **F4922** (CI/deploy) Reação atômica: RPC com jsonb_set no servidor ou tabela de reações. O onError já é coberto pelo handler global de mutation.
- **F4951** (Banco) Fazer unlock_race_item usar a liga real do usuário, e não 'bronze' fixo.
- **F4954** (Banco) Usar a liga real do usuário em unlock_race_item.
- **F4959** (Banco) Aplicar o xp_multiplier da temporada ativa nas funções que creditam XP (award_sale_xp e outras).
- **F4963** (Banco) Espectador funcional para anon (RPC ou view definer com campos públicos), link expirável e quem gera esse link.
- **F4964** (Tela/front) Gerador de link seguro e expirável, exposição pública restrita a anon, tratamento de erro e teste como anon.
- **F5019** (Banco) updated_at + trigger; e trocar a policy INSERT 'System can insert badges' (vendedor se autoatribui badge) por escrita só via função SECURITY DEFINER.
- **F5066** (Banco) Corrigir unlock_race_item para ler a liga real do vendedor em vez do valor fixo 'bronze'.
- **F5084** (Banco) Faltam as regras de pontuação das 2 temporadas ativas. process-race-event lê regras por season_id e não encontra nenhuma.

### Parado ou bloqueado (1)

- **L2460** (Banco) Giro de roleta (available_spins) ainda forjável pelo cliente

### Não verificável (1)

- **F5063** (Banco) Comprovar em produção: race_rivalries_persistent continua com 0 linhas depois do merge da PR #928 (04/12). Falta um vendedor com carro abrir /race-arena e aparecer a 1ª linha. A gravação depende só do navegador do vendedor; não existe trigger nem cron.

## IA e coaching

### Pela metade (existe, falta ligar) (44)

- **F1082** (Tela/front) As preferências já são salvas e o Resetar funciona, mas nenhum código lê churnSensitivity/upsellThreshold/pushNotifications. Ligar os limiares aos cálculos/alertas de Purchase Intelligence.
- **F1086** (Tela/front) Incluir ai_sales_coach no DEFAULT_LAYOUT e criar um ramo isError no widget. Hoje, quando dá falha, aparece 'Pipeline saudável'.
- **F1094** (Tela/front) Montar DealChatHistory no detalhe do deal, em /vendas ou /deal-intelligence. Hoje só aparece no /assistente.
- **F1095** (Tela/front) Card de NBA no MainLayout ou em /vendas, /clientes e /atividades. Hoje aparece só em VendedorDashboard, RaceArena, Tarefas e dashboard custom.
- **F1099** (Banco) Falta a retenção dos áudios do bucket call-recordings (fn_apply_data_retention não cobre gravações) e o teste de acesso por role.
- **F1104** (Tela/front) Remover as entradas vencidas ao gravar e apagar a chave 'wl-insight-explain-v1' no signOut.
- **F1111** (Banco) Falta o gatilho inbound (webhook ou cron) que dispare o agente sozinho e envie a resposta pelo canal. Hoje só há disparo manual pela UI, e ai_agent_runs tem 0 linhas.
- **F1114** (Banco) Já deployado e o erro volta no summary. Falta tirar do mapa os tipos note, email_message, whatsapp_message e proposal, cujas tabelas não existem.
- **F1119** (Banco) A edge salesperson-coaching já está publicada. Falta o hook useSalespersonCoaching (card na /analytics) chamar a edge, ou corrigir a doc para 'coaching por regras'.
- **F1143** (Banco) As functions do pipeline já estão publicadas, mas nenhuma tabela recebeu dado real. Falta validar com uma gravação real.
- **F1144** (Banco) O módulo está construído, mas não tem dado real em produção.
- **F1146** (Banco) Functions publicadas e cron ativo. Falta validar upload → call_recordings → call_transcripts com uma gravação real.
- **F1148** (Banco) Criar job pg_cron que chame trigger_internal_edge_job('analyze-skill-gaps') para a avaliação rodar periodicamente.
- **F1153** (Edge function) Valor financeiro do ROI, custo de tokens por chamada (não há tabela de uso) e trocar a constante de 5 min.
- **F1155** (Processo/docs) Biblioteca de vídeo com player, bucket privado e registro de visualização por vendedor.
- **F1157** (Banco) verify_jwt=false já está em produção, mas não há entrada em config.toml, o segredo ainda fica em \_internal_secrets (não em vault) e nenhum disparo foi validado (call_recordings=0).
- **F1164** (Processo/docs) Ao menos um teste vitest em src/components/coaching, revenue-intelligence e forecast.
- **F3577** (Tela/front) A detecção só encadeia no cliente, depois de transcrever pela UI. Falta gatilho no servidor (trigger, cron ou ingest) e uma execução real: call_recordings e call_critical_moments têm 0 linhas.
- **F3578** (Banco) Já deployada, com a relação 'leads' corrigida e chamada pela UI. Falta validar uma execução real: ai_agent_runs e ai_agent_actions estão com 0 linhas.
- **F5108** (Tela/front) Faltam botões que persistam a execução, estado de erro e a troca do selo fixo 'IA Gerativa Live'. O arquivo não mudou desde 19/11.
- **F5116** (Tela/front) Montar NextBestActionCard no layout ou nas telas de pipeline e clientes.
- **F5160** (Tela/front) Renomear um dos dois hooks homônimos e ajustar os imports.
- **F5161** (Tela/front) Manter só a versão de playbooks/usePlaybookMutations, apontar PlaybookExecutionDialog para ela e apagar a cópia.
- **F5163** (Tela/front) Propagar o erro no hook e criar estado de erro em DealChatHistory.
- **F5164** (Tela/front) A function já está publicada. Falta tratar o {error} resolvido pelo invoke e registrar a falha em algum lugar observável.
- **F5165** (Tela/front) Unificar em playbooks/usePlaybookQueries (com parâmetro stage) e remover a cópia.
- **F5173** (Tela/front) Adicionar métrica de valor da IA ao useROIDashboard e uma seção na página.
- **F5179** (Tela/front) As edges já estão publicadas. Falta o painel pessoal persistido do vendedor (rota só para Manager).
- **F5181** (Processo/docs) Functions publicadas. Falta validar ponta a ponta com uma gravação real.
- **F5185** (Tela/front) A criação já existe. Falta unificar os hooks duplicados usePlaybooks e useTogglePlaybookItem.
- **F5192** (Banco) A policy USING true já saiu. Faltam as colunas created_at/updated_at.
- **F5196** (Banco) Coluna updated_at NOT NULL com trigger; created_at NOT NULL.
- **F5200** (Banco) Coluna updated_at.
- **F5201** (Banco) Coluna updated_at + trigger; created_at NOT NULL (tabela também é órfã, ver F5245).
- **F5202** (Banco) Coluna updated_at + trigger update_updated_at_column (tabela tem UPDATE).
- **F5204** (Banco) Colunas created_at/updated_at + trigger; SELECT para o dono via call_recordings.
- **F5209** (Banco) Coluna updated_at.
- **F5210** (Banco) Coluna updated_at.
- **F5214** (Banco) Coluna updated_at + trigger; policy de escrita admin se a UI editar.
- **F5216** (Banco) Colunas created_at/updated_at + trigger.
- **F5242** (Banco) Centralizar leitura da API key e timeout/breaker em ai-gateway.ts; cada function ainda monta Authorization.
- **F5249** (Banco) Consolidar objection_library e objections_library numa só tabela.
- **F5275** (Banco) Leitura/métrica de aceitação dos nudges e tratar erros do insert/update.
- **F5281** [dono] (Tela/front) O deploy foi resolvido, mas a view continua vazia: coaching_sessions tem 0 linhas, nenhuma concluída. O KPI de ROI usa uma constante fixa (10 negócios) em vez de dado real, em coaching-impact-summary/index.ts. As sessões precisam ser registradas e concluídas …

### Planejado e não iniciado (13)

- **E067** [baixa] (Banco) ALTER PUBLICATION … DROP TABLE ainda pode ser lido como DROP de tabela pelo gerador de probes (falsa supressão; impacto zero hoje)
- **F1091** (Banco) Os playbooks existem, mas o versionamento não foi iniciado: falta a tabela playbook_versions com RLS, o trigger por UPDATE e a UI de histórico e restauração.
- **F1097** (Edge function) Tudo: gravador MediaRecorder, upload para bucket, transcrição e armazenamento da nota de voz na atividade.
- **F1113** (Tela/front) Falta endpoint admin que devolva só um booleano de presença de OPENROUTER_API_KEY e ELEVENLABS_API_KEY. ELEVENLABS_API_KEY está ausente nos secrets.
- **F1122** [dono] (Edge function) Integração OAuth e webhook de gravação com Zoom/Meet/Teams. Exige conta e credenciais desses provedores.
- **F1126** [dono] (Edge function) A integração não existe. Exige credenciais de terceiros.
- **F1145** (Banco) Criar tabela de uso de IA/voz com RLS, gravar a cada chamada em elevenlabs-voice/tts e mostrar no Admin.
- **F1150** (Banco) Criar tabelas de cursos/progresso/certificados com RLS, hooks e página roteada.
- **F1161** (Banco) Wrapper comum \_shared/call-ai.ts (gateway+withRetry+breaker+registro de tokens) adotado pelas functions de IA.
- **F1162** (Banco) Tabela de uso/custo de IA por chamada com RLS admin-only, gravada por wrapper comum (F1161).
- **F3593** (Tela/front) Consolidar extract-deal-stakeholders e extract-committee-from-call em uma única function.
- **F3610** (Edge function) Criar callAI único em \_shared e migrar as functions de IA.
- **F3611** (Banco) Tabela ai_usage_log (RLS+updated_at) e gravação nas functions copilot, email composer, NBA, predictive etc.

### Iniciado e abandonado (10)

- **F1102** (Tela/front) A function ai-copilot continua deployada e sem chamador: remover ou dar um chamador. A linha ai_copilot não existe em feature_flags.
- **F3606** (Tela/front) Ligar RelationshipGraph e ScenarioSimulator a dados reais (ou retirá-los) e criar entrada no menu lateral.
- **F5241** (Tela/front) Migrar consumidores para hooks/playbooks/\* e remover o barrel src/hooks/usePlaybooks.ts.
- **F5244** (Edge function) Consumidor real ou migration de DROP (docs/DEAD_TABLES.md:117 recomenda 'Apagar', não executado).
- **F5245** (Edge function) Consumidor real ou migration de DROP (DEAD_TABLES.md:119: substituída por twilio_call_sessions, 'Apagar').
- **F5247** (Edge function) aggregate-coaching-scorecard (ACTIVE) ler os pesos de coaching_scorecard_config, ou remover a tabela.
- **F5267** (Banco) Leitor de call_transcripts (UI/edge) ou remover; checar erro do insert.
- **F5271** (Banco) Expor benchmarks na UI (ou ler como cache) ou remover; checar erro do upsert.
- **F5280** (Edge function) Consumidor da view call_sentiment_summary na UI ou removê-la.
- **F5282** (Edge function) Ligar a view conversation_insights_summary à UI ou removê-la.

### Implementado com falha (30)

- **N003** [alta] (Tela/front) Aba 'Performance' do Sales Enablement é inteira fictícia: KPIs 88% 'Conversão Influenciada' e 'R$ 4.2M Pipeline Acelerado', 'Ciclo acelerado em 4 dias avg' em todo material, conversão (90 - i*4.5)% e impacto R$ (500 - i*45)k calculados pela posição na lista, …
- **N005** [alta] (Banco) Aba 'Live' da Inteligência Conversacional é uma maquete estática: cronômetro fixo 00:12:45, 'NEURAL LINK ACTIVE', sugestão de resposta CAPEX/OPEX fixa com 'Prob. Sucesso: 88%' e battlecard '15 dias vs 6 meses' fixo; nenhuma chamada em andamento é lida. Ligar …
- **N066** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N006** [baixa] (Tela/front) Timeline de sentimento mostra a mesma 'Neural Recommendation' fixa (Proteção de Margem + plano trimestral com 12% off) para toda objeção detectada, independente do conteúdo. Gerar recomendação a partir da objeção (edge analyze-objection-handling) ou remover.
- **N057** [baixa] (Banco) INSERT em activity_audit_logs com colunas inexistentes (event_type, entity_type, entity_id, metadata) dentro de EXCEPTION WHEN OTHERS NULL: auditoria perdida em silêncio
- **N067** [baixa] (Edge function) Chamada interna de extract-committee-from-call usa client service_role → getUserClient rejeita (401) e o erro é engolido; cobertura nunca recalcula por esse caminho
- **F1105** (Tela/front) Trocar o rótulo 'IA' por 'regras' na UI. As 7 functions seguem heurísticas, sem gateway de IA.
- **F1107** (Banco) Nenhuma narrativa foi gerada até hoje: executive_briefings tem 0 linhas. O cron 256 chama a função com anon + X-Cron-Secret, mas getUserClient exige usuário autenticado: vai dar 401. Aceitar isAuthorizedCronRequest.
- **F3603** (Tela/front) Conferir quantas linhas o delete apagou (.select() e data.length) e só confirmar se apagou algo; avisar quando a etapa foi marcada por outro usuário.
- **F5105** (Banco) ScenarioSimulator continua com valores fixos, setTimeout e o selo 'AI Engine v4.2'. RelationshipGraph continua placeholder. O cron do briefing foi criado, mas executive_briefings segue com 0 linhas.
- **F5111** (Tela/front) Derivar pontos fortes e fracos de conversation_analyses ou remover os textos fixos.
- **F5114** (Tela/front) Devolver uma flag quando a chave falta ou a IA falha e mostrar aviso no card. Hoje degrada em silêncio (a chave agora é OPENROUTER_API_KEY).
- **F5118** (Banco) O botão ainda só navega para /atividades e os cards fixos 'Market Signals' e 'Visitor ID' seguem na tela. O cron do briefing existe, mas ainda não gerou nenhum briefing.
- **F5142** (Banco) semantic-search continua buscando por trigram (pg_trgm), não por embeddings. Falta usar pgvector, que já está em semantic_index, ou corrigir os docs.
- **F5146** (Banco) Trocar 'follow_up'::activity_type e 'pending'::activity_outcome por valores que existem no enum, via migration. Hoje toda chamada falha.
- **F5162** (Tela/front) Lançar erro a partir de .error, usar ou remover a query de deal_outcomes e calcular gaps e evolução.
- **F5166** (Banco) Criar policy para admin/gestor em chat_conversations, ou fazer o hook usar o id do próprio usuário. Hoje o insert é negado quando o admin escolhe outro vendedor.
- **F5180** (Tela/front) Estado de erro; matriz e plano de desenvolvimento a partir de skill_assessments; insights calculados em vez de texto fixo.
- **F5191** (Banco) Coluna updated_at NOT NULL com trigger. Policy deve usar get_current_salesperson_id(); hoje compara salespeople.id com auth.uid().
- **F5194** (Banco) Policies com get_current_salesperson_id(); created_at e updated_at NOT NULL.
- **F5197** (Banco) Coluna updated_at + trigger; SELECT restrito por salesperson_id/call_recordings (hoje qualquer vendedor lê scorecards alheios).
- **F5198** (Banco) Coluna updated_at (e created_at); SELECT restrito via call_recordings.
- **F5205** (Banco) Coluna updated_at; SELECT restrito via call_recordings.
- **F5206** (Banco) Colunas created_at/updated_at; SELECT restrito via call_recordings.
- **F5207** (Banco) Coluna updated_at; SELECT restrito via call_recordings.
- **F5213** (Banco) Colunas created_at/updated_at; SELECT restrito por salesperson_id.
- **F5217** (Banco) Colunas created_at/updated_at; SELECT restrito via sales/get_current_salesperson_id.
- **F5279** (Banco) Corrigir policies INSERT/SELECT (JOIN salespeople.auth_user_id=auth.uid()), tratar erro do insert e gravar sender_id; tela leitora.
- **F5285** (Banco) Remover um dos triggers ou criar UNIQUE/trava por recording_id em coaching_actions.
- **L2459** (Banco) create_activities_from_action_items continua com bug 22P02 (botão de action item nunca cria nada)

### Parado ou bloqueado (1)

- **F1101** (Processo/docs) Aguarda o dono decidir o limiar de reprocessamento. Depois, documentar a regra e criar quem a consuma.

### Não verificável (3)

- **F6320** [dono] (Edge function) Confirmar ELEVENLABS_API_KEY no painel de secrets e fazer uma chamada real de voz.
- **L2379** [dono] (Banco) Secrets helpdesk + OPENROUTER (helpdesk-sync, executive-briefing)
- **L2454** (Banco) Dois triggers de coaching em call_recordings, com possível disparo duplo

### Descomissionar (Bitrix24 sai) (1)

- **L2442** [dono] (Banco) PR #965 aberta: pilha de 11 PRs (MFA SMS real, callAi retry/circuit, secrets-health, Bitrix fora do cron, auto-enroll log, etapa 26, gate service_role, loop do CI alert)

## Infra, CI, testes e deploy

### Pela metade (existe, falta ligar) (294)

- **CI-17** [dono] (Banco) Edge Lint, Bundle, Request-Id, Migrations Gate e Security Audit dentro do gate obrigatório
- **CI-41** (Banco) cron-monitoring: service_role só no step + remover --frozen=false
- **CI-46** (Banco) Gate de timestamp de migration crescente/único
- **CI-54** [dono] (CI/deploy) Canal de alerta de falha de CI (N8N/Slack) configurado
- **CI-55** (CI/deploy) ci-failure-alert não monitora inventario-estado-semanal, types-sync, contexto
- **CI-59** (CI/deploy) Concorrência push:main sem descartar run pendente (grupo por SHA)
- **CI-72** (CI/deploy) Smoke pós-deploy que falha de verdade
- **F1165** (Edge function) Botão de reset na UI (/admin/platform-slo) chamando fn_admin_reset_circuit e efeito real no \_shared/circuit-breaker.ts.
- **F1178** (CI/deploy) Documentar os 20 workflows faltantes no README.
- **F1181** (Tela/front) ADR/decisão sobre hooks graphify e alinhar docs/graphify/README.md:75.
- **F1190** (Tela/front) Fallback SUPABASE_URL/ANON_KEY nos 9 testes Deno; atualizar docs/estado/10_EDGE_FUNCTIONS.md.
- **F1196** (CI/deploy) Auditar devDeps (audit sem --omit=dev) e decidir se security-audit entra no ci-gate.
- **F1197** (CI/deploy) Habilitar sha_pinning_required nas configurações do repo.
- **F1198** (Banco) strict=true e decidir checks extras (bundle-size/deno-tests/sql-tests/CodeQL) no gate.
- **F1201** (CI/deploy) README de workflows listar jobs reais e CI Gate como único required check.
- **F1202** (Processo/docs) Subir cobertura real e reduzir teto de warnings de complexidade.
- **F1222** (Tela/front) Corrigir docs/ARCHITECTURE.md:123-125, que ainda diz que não há Sentry. Se o DSN está configurado na Vercel: NÃO VERIFICADO.
- **F1229** (CI/deploy) Reduzir os 882 erros strict do frontend. Corrigir o comentário de pr-checks.yml:323, que diz 58 erros.
- **F1234** (Banco) O runner já está deployado (176/176). O bucket report-exports continua sem gravador: criar um ou remover o bucket. report-snapshots tem 0 objetos.
- **F1242** (Processo/docs) Adicionar ao .gitignore um padrão não ancorado do tipo \*_/graphify-out/_.
- **F1243** (Processo/docs) Reescrever RELEASE_NOTES.md:73,76 e docs/HOTFIX.md:10,35 para Vercel + release-please.
- **F1253** (Processo/docs) Criar o @promo-ops com Write ou remover o handle das linhas 8, 16-18 e 21-22.
- **F1255** (CI/deploy) Provisionar um time real com Write ou remover os handles inválidos.
- **F1257** (Processo/docs) Remover ou provisionar o @promo-ops até codeowners/errors voltar errors: [].
- **F1267** (Edge function) Alinhar docs/DEPLOYMENT.md (169 e 172) e regerar docs/API.md (169). O real é 176.
- **F1268** (Edge function) Corrigir docs/DOCUMENTACAO_SISTEMA.md:1715 e :1740 (173 → 176) e tirar o limite de 100.
- **F1269** (Processo/docs) Corrigir docs/FUNCIONALIDADES_COMPLETAS.md:13, 652 e 724.
- **F1270** (Processo/docs) Corrigir docs/FUNCIONALIDADES_SISTEMA.md:430, 458 e 558.
- **F1272** (CI/deploy) Automatizar a regeneração de docs/API.md (script npm/CI) e regerar o catálogo.
- **F1273** (Processo/docs) Atualizar docs/HOTFIX.md para claude/fix-\*.
- **F1274** (Banco) Pôr a regra do comentário no topo no gate check-migrations.mjs.
- **F1276** (Banco) Adicionar guarda DROP POLICY IF EXISTS (ou aviso) no gate. Migration nova ainda sem guarda.
- **F1277** (CI/deploy) Seções de autorização, risco, rollout/rollback e pendências no template de PR.
- **F1280** (Banco) Registrar o fechamento formal no postmortem. Os critérios já são cumpridos no banco.
- **F1281** (CI/deploy) Expandir o header CSP do vercel.json para espelhar a política da meta tag.
- **F1282** (Processo/docs) Remover o 'url' do .lighthouserc.json e trocar o upload.target.
- **F1302** (Processo/docs) Atualizar docs/DOCUMENTACAO_SISTEMA.md:5 e :137 para React 19.
- **F1304** (Processo/docs) Atualizar docs/DOCUMENTACAO_SISTEMA.md:146 para v7.
- **F1316** (Processo/docs) Atualizar o ADR-009:81 e :98 para Vercel.
- **F1324** (Processo/docs) Formalizar o contrato de achado em docs/auditoria e completar Evidência, Impacto e Descrição no RELATORIO_FALHAS.
- **F1327** (Processo/docs) Mover o arquivo para docs/reports/ ou registrar no AUDIT_2026-07-13 que o canônico é o da raiz.
- **F1329** (Processo/docs) Fazer o gen-api-catalog.mjs emitir a versão e a data de deploy por function e regerar o catálogo.
- **F1331** (Processo/docs) O ESTADO_ATUAL.md já foi declarado obsoleto. Falta marcar docs/estado/README.md:3 como histórico ou remedir.
- **F1336** (CI/deploy) Remover a seção 'Discrepância conhecida' de docs/agentes/vercel-deploy.md:33-40 (o deploy.yml já fala em Vercel) e corrigir o HOTFIX.md.
- **F1339** (CI/deploy) Corrigir os thresholds em CONTRIBUTING.md:49, trocar o SECURITY.md:134 para VITE_SUPABASE_PUBLISHABLE_KEY e criar seção Deploy (Vercel) no README.
- **F1340** (Banco) Comparar corpo/definição de functions/policies/views declaradas × vivas (pg_get_functiondef/pg_policies/pg_views); hoje só existência e versão de ledger.
- **F1363** (Processo/docs) Registrar explicitamente a decisão de manter 0 aprovações com justificativa em github-ci.md.
- **F1365** (CI/deploy) Criar tools/graphify/.python-version com 3.12.
- **F1373** (Tela/front) Documentar conta E2E (role mínimo, rotação trimestral) em docs/RUNBOOK.md.
- **F1375** (Processo/docs) Subir baseline para valor real atual e registrar meta +5 pp/trimestre.
- **F1382** (CI/deploy) Remover label 'automated' do bloco npm.
- **F1385** (Banco) Reescrever README como tabela workflow × gatilho × gates × required × secrets cobrindo os 32 workflows.
- **F1387** (Banco) Remover comentário 'Etapa 18' de cron-monitoring.yml:39.
- **F1389** (Banco) Scorecard com semáforo vermelho/amarelo/verde regenerável por script.
- **F1392** (Banco) Documento único de inventário (ref, região, versões Postgres/PostgREST/GoTrue/Storage) resolvendo contradição de região.
- **F1396** (CI/deploy) Pinar versão do Deno no repo (ex. .dvmrc) e adicionar "nodeModulesDir": "none" em deno.json.
- **F1397** (Processo/docs) ADR registrando npm+package-lock.json canônico e remoção do Bun (ADR-011 foi usado para WebAuthn; criar ADR-012).
- **F1401** (Processo/docs) Registrar em docs/graphify/ decisão formal sobre modo semântico (dispensa ou provedor/custo).
- **F1402** (Tela/front) Matriz requisito→rota→componente→hook→serviço→Edge/RPC→entidade→teste em docs/graphify/ ou declaração formal de que o contexto gerado substitui a etapa.
- **F1405** (Tela/front) Registrar decisão formal MCP (dispensado) e hook (adotado, opt-out) + teste de que falha do graphify não quebra Husky.
- **F1409** (Processo/docs) Seções de incidente de vazamento, rollback de versão e ensaio de desinstalação preservando Husky.
- **F1412** (Processo/docs) Remover a chave url de .lighthouserc.json:4 (conflita com staticDistDir).
- **F1414** (Banco) Testes de acesso por role para os 3 buckets, retenção/expurgo de objetos de storage e decisão sobre antivírus.
- **F1420** (Processo/docs) Só registrar a redução mensurada no manifesto de candidatos; a limpeza de supabase/.temp foi feita.
- **F1421** (Banco) Criar docs/history/ ou cabeçalho de validade/superseded nos docs de 08–09/2026 contraditos.
- **F1423** (Banco) Documentar ~20 workflows ausentes (edge-functions-input-validation, apply-migration, auto-apply-migrations, provisionar-secret-\* etc.) e criar check de sincronia no pr-checks.
- **F1424** (Processo/docs) Incluir no script ci: deno task lint:functions, lint de request-id e git diff --exit-code de package-lock.json/deno.lock.
- **F1427** (Banco) Seção 'Fingerprint' única em docs/agentes/banco-e-mcp.md (ref, região us-east-2, Postgres 17.12, PostgREST, GoTrue, schemas expostos).
- **F1429** (CI/deploy) Alinhar automation-local.yml:35 (node 24) a .nvmrc (22), fixar versão exata do Deno e documentar em CONTRIBUTING.md.
- **F1430** (Processo/docs) ADR registrando npm+package-lock.json (e deno.lock) como canônico.
- **F1431** (Tela/front) Documento de janela/congelamento em docs/execucao/ ou declarar a etapa superseded por AGENTS.md §5.8.
- **F1432** (Banco) ADR de topologia formalizando a identidade do banco (usyxfpqlsspldubptrdl) e destino de rapjswienfhkobhlamxb.
- **F1435** (Processo/docs) Idem F1421: docs/history/ ou cabeçalho superseded nos docs históricos.
- **F1437** (Processo/docs) Logs agora acessíveis; falta inventário de quais das 176 functions executam e triagem dos 5xx.
- **F1440** (Banco) Corrigir STATUS_100_ETAPAS_2026-08-30.md:11 (sa-east-1→us-east-2) e registrar fingerprints atuais num lugar canônico.
- **F1441** (CI/deploy) Reduzir baseline por domínio e promover ao menos uma flag para tsconfig.app.json.
- **F1447** (Processo/docs) Atualizar rótulos de conector em banco-e-mcp.md:18 e ARCHITECTURE.md:113 (observação de 2026-10-18).
- **F1449** (Processo/docs) Ajustar ARCHITECTURE.md:142-145 (graph.json não versionado; precisa graphify update .).
- **F1451** (Processo/docs) Registrar a decisão sobre graphify-out em docs/auditoria/CANDIDATOS_DE_LIMPEZA_2026-08-26.md. Os arquivos já foram regerados.
- **F1452** (Edge function) Atualizar CANDIDATOS_DE_LIMPEZA_2026-08-26.md:12-14 com o estado atual: supabase/functions/graphify-out não existe e graphify-out/ é versionado por política.
- **F1453** (Processo/docs) Criar um ADR em docs/decisions/ sobre o Graphify local-first e um documento formal de modelo de ameaças em docs/graphify/.
- **F1456** (CI/deploy) Criar atualização automática que regere e commite GRAPH_REPORT.md em main, ou corrigir a promessa de auto-sync N8N em docs/agentes/contexto-gerado.md:21.
- **F1459** (Banco) Criar uma matriz única de ambientes (origem/produção/staging/preview, com o estado de cada um) e corrigir docs/DEPLOYMENT.md.
- **F1460** (Banco) Gerar no deploy.yml um manifesto versionado por função (hash, verify_jwt, data, projeto).
- **F1463** (CI/deploy) Adicionar ao PR template checkboxes de backup prévio, dry-run e plano de rollback para migrations.
- **F1464** (Banco) Automatizar a comparação de verify_jwt entre config.toml e produção, com alerta de divergência, e reconciliar as 66 divergências.
- **F1471** (Processo/docs) Reescrever docs/SECURITY_HEADERS.md §1 para Vercel/vercel.json, tirando Lovable, Cloudflare e Nginx.
- **F1479** (CI/deploy) Subir o minScore de performance e tornar o Lighthouse gate obrigatório; a meta 95+ continua só declarativa.
- **F1483** (Processo/docs) Testar arquivo acima de 10 MiB, escopo acima de 200 MiB e mais de 500 arquivos com e sem --allow-large-scope.
- **F1487** (Tela/front) Trocar as 61 comparações literais pelas constantes (criar TASK_STATUS/QUOTE_STATUS) e adicionar regra de lint.
- **F1488** (Processo/docs) Adicionar "packageManager": "npm@x" em package.json e remover dev:bun e build:bun.
- **F1492** (Processo/docs) Atualizar o manifesto com hash e owner por item e marcar o que já foi resolvido (bun.lockb, supabase/functions/graphify-out, supabase/.temp).
- **F1498** (Banco) Documentar formalmente a matriz de verificação por tipo de mudança e adicionar canário/rollback automatizado e dry-run de migration de dados.
- **F1504** (Tela/front) Alinhar o ADR-004 (exemplo 'twilio:call-status') com o nome real 'twilio:calls', ou aplicar o circuito em twilio-call-status.
- **F1508** (Banco) Incluir em scripts.ci (ou num ci:full) format:check, lint:complexity, typecheck:baseline, deps:check, check:migrations, coverage ratchet/ladder e deno.
- **F1509** (Tela/front) Tirar de src/components os helpers que os hooks importam, zerando os avisos hooks-not-to-ui.
- **F1510** (Banco) Pôr owner por alerta/dashboard no runbook, corrigir o 'Agendamento pendente' e confirmar o secret SLACK_CI_WEBHOOK_URL. O cron já foi entregue.
- **F1511** (Tela/front) Trocar Lovable por Vercel (URL e rollback) em docs/runbooks/on-call.md.
- **F1515** (Processo/docs) Marcar o handoff como histórico (superado pelo AGENTS.md §5) e remover a instrução de --no-verify.
- **F1517** (Processo/docs) Alinhar o campo state de graphify.local.json com /.tools/graphify/local-state/, ou ignorar tools/graphify/.venv/ no .gitignore.
- **F1521** (Banco) Criar um documento único que consolide produção, staging (inexistente) e preview.
- **F1522** (CI/deploy) Adicionar ao deploy.yml um passo de manifesto versionado com sha por função.
- **F1525** (CI/deploy) Adicionar itens de backup, dry-run e rollback ao template de PR.
- **F1526** (Banco) Implementar a comparação de verify_jwt entre produção e config.toml com alerta; hoje há 66 divergências reais.
- **F1529** (Processo/docs) Criar índice geral de docs (docs/README.md ou INDEX.md) e marcar relatórios históricos em docs/auditoria, docs/handoff, docs/execucao.
- **F1536** (Processo/docs) TS 7 segue não adotado (decisão técnica pendente) e RELATORIO_FINAL.md:50 ainda lista #254 como 'DECISÃO HUMANA' sem desfecho.
- **F1541** (Tela/front) Entrada no CHANGELOG citando a auditoria/correções dos CRÍTICOs e atualizar 00_PLANO_MESTRE_AUDITORIA.md:139-142 (ainda 'Fases 3–5 pendentes').
- **F1549** (CI/deploy) Ligar debt-report.mjs ao CI como ratchet e unificar números de TYPE_DEBT.md (155) e TECH_DEBT.md (214).
- **F1550** (Tela/front) Promover exhaustive-deps a 'error' e eliminar os 35 disables restantes.
- **F1551** (CI/deploy) Documentar os 20 workflows ausentes do README (ex.: deploy, apply-migration, auto-apply-migrations, db-backup, release-please, provisionar-secret-\*).
- **F1559** (Processo/docs) Criar docs/execucao/STATUS_PLANO_100_ETAPAS.md com as 10 colunas obrigatórias.
- **F1576** (Banco) Seção 'Bootstrap' em cron-failures.md com UPSERT (sem valores) e SELECT de verificação.
- **F1577** (Processo/docs) Criar runbook de bootstrap (INSERT ... ON CONFLICT + SELECT key) — chaves já estão no banco.
- **F1580** (Banco) Adicionar procedimento INSERT/UPSERT + SELECT key em docs/RUNBOOK.md (inserção no banco já feita).
- **F1587** (Banco) Scorecard de prontidão medido no banco canônico não foi reescrito; doc só foi marcado obsoleto e aponta para inventario/estado/\*.json.
- **F1588** (Edge function) Regenerar docs/API.md e/ou gate de CI que falhe se desatualizado.
- **F1619** (Tela/front) Criar os testes da telemetria ou remover a seção 9 do doc (hoje só tem nota de 'backlog').
- **F1636** (Processo/docs) Tirar legacy-peer-deps=true do .npmrc depois de validar que o npm ci roda limpo.
- **F1638** (Processo/docs) Adicionar .env.staging (ou .env.\* com !.env.example) ao .gitignore e documentar o uso em staging no .env.example.
- **F1646** (Edge function) Centralizar via \_shared/deps.ts ou import map; o supabase/functions/README.md ainda cita std@0.168.0.
- **F1670** (Processo/docs) A publicação está completa (176/176), mas o verify_jwt não bate: produção tem 92 functions com verify_jwt=false e config.toml só 27. Em 66 o JWT está desligado só em produção, e em ranking-api é o contrário. Falta alinhar o config.toml ao estado intencional, …
- **F1687** (CI/deploy) Criar o secret N8N_ALERT_WEBHOOK_URL (sem ele o job pula o alerta) e a contagem de falhas consecutivas.
- **F1693** (Banco) O SELECT no banco certo já funciona, mas falta uma credencial ou role realmente somente leitura e auditável. O canal atual tem permissão de escrita.
- **F1729** (CI/deploy) Rodar graphify:docs no contexto.yml e publicar o índice.
- **F1743** (CI/deploy) Ecossistema uv/pip para tools/graphify no dependabot.yml e doc de rollback/licença.
- **F1744** (Processo/docs) Fixtures de arquivo grande (>10 MiB), encoding inválido e conteúdo malicioso em extract-code-only.test.mjs.
- **F1745** (Processo/docs) Fixture Postgres descartável comparando DDL com catálogo normalizado.
- **F1746** (Processo/docs) Suíte de resiliência (interrupção, cache corrompido, lock abandonado, worktrees concorrentes).
- **F1748** (CI/deploy) Matriz documentada lint/typecheck/test/build/deno com falhas preexistentes vs introduzidas.
- **F1750** (CI/deploy) Matriz domínio→fonte→cobertura→owner→estado.
- **F1751** (Processo/docs) Runbook de incidente/rollback/restauração do Graphify.
- **F1752** (Processo/docs) HANDOFF.md com exemplos por perfil, responsáveis e reprodução independente.
- **F1753** (Processo/docs) Relatório final de aceite com operação real (≥3 PRs, 7 dias). SHA do GRAPH_REPORT foi corrigido.
- **F1759** (CI/deploy) Ferramenta de dead-code (knip/ts-prune) no pipeline. Consolidação de edges deixou de ser necessária (deploy dinâmico, 176=176).
- **F1771** (Banco) Deploy de edge functions ainda só por dispatch/tag (não no merge). Migrations agora aplicam no merge.
- **F1780** (Banco) workflow_dispatch em edge-functions-request-id.yml e edge-functions-bundle.yml e registro de 3 runs manuais verdes.
- **F1782** (CI/deploy) Fechar alerta Dependabot aberto #65 (glob 7.2.3 transitivo, medium, aberto 04/12). #62 foi fechado.
- **F1783** (CI/deploy) Contagem de N falhas consecutivas em schedules; fluxo N8N receptor inexistente.
- **F1788** (Processo/docs) Contagem de arquivos com erro no denominador, relatório de custo local e fixtures tests/graphify/.
- **F1790** (CI/deploy) Registrar janela de mudança ou declarar a etapa superada; deploy.yml ainda tem 'supabase db push', proibido pelo AGENTS.md §7.
- **F1791** (Processo/docs) Matriz de cobertura por domínio publicada em contexto/codigo/.
- **F1792** (Banco) Baseline real de 30-90 dias (rotas/RPCs/funções) e inventário de consumidores versionado.
- **F1794** (Processo/docs) Seção de cobertura/limitações por domínio no INDEX/GRAPH_REPORT.
- **F1797** (Processo/docs) Relatório final reconciliando commits/PRs/CI com as 50 etapas.
- **F1799** (Banco) Cron do burn-rate entregue; falta docs/runbooks/slo.md e atualizar alertas-operacionais.md:66 (diz agendamento pendente).
- **F1800** [dono] (CI/deploy) Drill de restore diário foi codado (04/12) mas ainda não rodou; PITR não contratado.
- **F1804** (Processo/docs) Ligar produtor de query_telemetry e acumular 30-90 dias; versionar inventário de consumidores.
- **F1805** (Banco) Burn-rate agendado e job 44 roda; falta docs/runbooks/slo.md e doc defasada.
- **F1806** [dono] (Banco) Primeiro run verde do drill com RTO publicado; PITR, Storage e secrets fora do drill.
- **F1813** (CI/deploy) docs/runbooks/restore.md (passo a passo humano) e registro do primeiro drill executado.
- **F1814** (Processo/docs) Registro de aprovação nominal do dono por item removido, ligado às PRs de limpeza.
- **F1815** (CI/deploy) Seção 'Rollback / reversão' (front, migration, edge) no template de PR.
- **F1818** (Edge function) docs/runbooks/slo.md com owners; consumidor/destino externo dos security_events 'slo_burn_rate'; atualizar alertas-operacionais.md:65 (diz agendamento pendente).
- **F1820** (CI/deploy) Primeira execução do drill de restore (mergeado 04/12 20:13, nenhum run ainda) e ata go/no-go datada.
- **F1833** (CI/deploy) Executar o drill (ainda sem run) e registrar RTO medido; restore em projeto Supabase real depende de custo.
- **F1835** (CI/deploy) Seção 'Rollback / migration reversível' no template de PR.
- **F1838** (Banco) docs/runbooks/slo.md com owners e destino externo para alertas de burn-rate.
- **F1845** (Banco) Expor os security_events 'slo_burn_rate' critical no admin ou em alerta externo.
- **F1848** (Banco) Job com Supabase CLI + Docker rodando supabase start/db reset e registrar resultado.
- **F1849** (Banco) Adotar helper \_shared/retry.ts nas demais functions com chamada externa (hoje 9 de 176).
- **F1850** (CI/deploy) Primeira execução do drill e registro de RTO/RPO medidos.
- **F1851** (CI/deploy) Seção de teste de restore no RUNBOOK.md (procedimento está só no DR_PLAN.md §4) e primeira execução registrada.
- **F1857** (CI/deploy) Ritual mensal de revisão de dependências (workflow abrindo issue de majors) e registro de decisões.
- **F1860** (Tela/front) Trocar corsHeaders (ACAO '_') por getCorsHeaders(req) em rate-limit.ts:217 e http-envelope.ts:27,69; decidir '_' do report-embed-public.
- **F1861** (Tela/front) Mascarar o e-mail na mensagem do smoke.
- **F1871** (Banco) Migrar 3 segredos para Vault (ou documentar decisão) e revogar grants de anon/authenticated em \_internal_secrets.
- **F1873** (Tela/front) Migrar as 120 functions da allowlist para \_shared/validation.ts por lotes.
- **F1882** (Tela/front) Aplicar withEdgeCircuitBreaker nos handlers críticos com chamada externa.
- **F1889** (Processo/docs) Modo incremental (graphify update) no wrapper e teste de equivalência incremental x integral para add/edit/rename/remove.
- **F1891** (Banco) Coletar extensões, buckets, policies e jobs dentro do Graphify, com estados distintos (ausente, sem permissão, desativado).
- **F1892** (Processo/docs) Aliases npm graphify:query, graphify:path e graphify:explain.
- **F1893** (CI/deploy) Criar scripts/ci/check-e2e-env.sh e tirar dos workflows a lógica duplicada de configuração parcial.
- **F1895** (Processo/docs) Resolver aliases e imports lazy dos 5.595 endpoints, ou registrar formalmente isso como limite aceito.
- **F1898** (Tela/front) Helper compartilhado de idempotência em \_shared/ com testes de falha de provedor; timeout e circuit breaker no send-transactional-email.
- **F1901** (Processo/docs) Completar os 4 padrões nos handlers críticos, criar helper de idempotência e registrar a classificação de criticidade das functions.
- **F1909** (Edge function) Rodar o E2E Playwright completo automaticamente, fora do workflow_dispatch.
- **F1910** (Edge function) Rodar no CI os 3 contratos de tests/migrations/\*\_contract_test.ts.
- **F1916** (CI/deploy) Triar as specs Playwright e comprovar um smoke E2E verde; a quarentena hoje serve só ao Vitest.
- **F1917** (Processo/docs) Zerar a baseline de tipos Deno e corrigir o comentário desatualizado em pr-checks.
- **F1919** (Tela/front) Ampliar o sweep para as ~180 rotas, injetar sessão no CI e justificar ou remover as supressões.
- **F1920** (Tela/front) Zerar as 18 falhas só de tipo e tornar o deno check bloqueante.
- **F1921** (Processo/docs) Definir a var K6_TARGET_BASE_URL e alinhar doc e script nas functions-alvo.
- **F1923** (Tela/front) Gate de 85% não atingido; com all:false, o src sem teste fica fora do denominador.
- **F1925** (Processo/docs) Rodar coverage:baseline:update para travar 5% ou mais.
- **F1926** (Banco) Rodar os contratos Deno de tests/migrations e as specs E2E de RLS no CI.
- **F1927** (Tela/front) Atualizar coverage-baseline.json, subir o threshold de lines para 5% ou mais e atualizar o TECH_DEBT.md:9.
- **F1932** (Processo/docs) Todas as functions passando no deno check, sem baseline de erros.
- **F1934** (Processo/docs) Corrigir a credencial das 2 suites puladas e tornar o tier live bloqueante para falha de credencial.
- **F1935** (Tela/front) Regra que pegue módulo zero-incoming com dependências de saída; a regra segue orphan:true.
- **F1936** (Processo/docs) Corpus tests/graphify/ com fixtures TS/TSX, imports Deno, ciclos e overloads, com saídas esperadas revisadas.
- **F1939** (Processo/docs) Snapshot histórico; 'E2E verde em main' segue indemonstrável: job E2E nunca roda (nem em dispatch).
- **F1941** (Tela/front) Specs para roleta, prompt e cadência funcional + matriz CRÍTICO→spec.
- **F1942** (Tela/front) Specs E2E de roleta, prompt e cadência (criar/inscrever/avançar).
- **F1945** (CI/deploy) Testes em src/services/ até ≥40% e subir o piso.
- **F1951** (Processo/docs) Corpus sintético versionado com resultados esperados e mutação por contrato.
- **F1952** (Processo/docs) Casos de encoding inválido, prompt injection e HTML malicioso.
- **F1953** (CI/deploy) Fixture SQL aplicada em Postgres descartável no CI e coletor real validado.
- **F1954** (CI/deploy) Casos de cache corrompido, duas worktrees (equivalência) e downgrade.
- **F1959** (CI/deploy) all:true, upload do relatório de cobertura como artifact e subida dos pisos rumo a 85%.
- **F1960** (Edge function) Testes para as ~127 functions sem teste e cobertura Deno por função.
- **F1962** (CI/deploy) Health check com falha real (HTTP≠200 reprovar) e smoke read-only pós-deploy com evidência.
- **F1964** (CI/deploy) Relatório não-curado (all:true), artifact e plano de subida dos pisos.
- **F1972** (Tela/front) Fuzz de payload malicioso contra handlers reais das Edge de escrita.
- **F1978** (CI/deploy) O tier live não está verde de verdade: race-commentary/index_test.ts (o teste que falhava) e receive-quote-sync/index.test.ts são pulados como 'credencial inválida', enquanto as outras 7 suítes live passam com as mesmas variáveis. Falta corrigir a credencial …
- **F1979** (Banco) Piso/relatório específico para fluxos P0/P1; src/lib/race/ em 0%.
- **F1980** (CI/deploy) Smoke crítico rodando em PR/push e required; triagem dos testes Playwright.
- **F1983** (Tela/front) Remover test-utils.tsx de DOCUMENTACAO_SISTEMA.md:1575 e corrigir 'nunca existiu' em 14_VERIFICACAO_DA_AUDITORIA.md:141.
- **F1985** (CI/deploy) Habilitar job e2e em PR/push e incluí-lo no ci-gate.
- **F1996** (Processo/docs) O mesmo do F1978: race-commentary (que falhava no OPTIONS CORS) não passou; foi pulado como 'Invalid API key' e o resultado ficou mascarado. A correção da P063 não está comprovada nessas 2 suítes live.
- **F1997** (Processo/docs) Cobertura dos fluxos P0/P1 com piso dedicado; services/bi/race baixos.
- **F2000** (Tela/front) Execução automática recente do E2E para reconfirmar contagens.
- **F2013** (Processo/docs) Reconciliar docs com o teto real 132: TECH_DEBT.md diz 131, prod-readiness.md:1056 diz 130.
- **F2021** (Processo/docs) Teste com fixture TS real (alias @/, import() lazy, barrel index.ts).
- **F2022** (Processo/docs) Caso em graphify-local.unit.mjs: renomear/remover arquivo e checar que o nó antigo some.
- **F2025** (Processo/docs) Varredura de segredo em docs-index.mjs com teste de credencial sintética em documento.
- **F2026** (Banco) Job com URL/token no command na fixture e asserção de [REDACTED].
- **F2027** (Processo/docs) Fixture com sync_score em public e private verificando IDs distintos.
- **F2028** (CI/deploy) Promoção ordenada por SHA alvo com dois merges simultâneos, implementada e testada.
- **F2029** (Processo/docs) Relatório explícito de cobertura parcial quando o parser falha no meio do lote.
- **F2032** (Processo/docs) Não existe coletor MCP RO; falta criá-lo e testar 403/erro de conexão → coleta bloqueada sem fallback.
- **F2035** (CI/deploy) Ligar scripts/graphify-local.unit.mjs a um npm script/workflow e adicionar fixture com GRAPH_REPORT antigo sem graph.json.
- **F2041** (Banco) Fazer o job e2e (page-smoke) rodar em PR interna ou schedule.
- **F2043** (Processo/docs) Definir piso mínimo na matriz de cobertura (sql-coverage-matrix.mjs sem limiar) e continuar cobrindo tabelas críticas.
- **F2046** (CI/deploy) Rodar chromium-desktop, page-smoke e mobile em CI e fazer os 5 testes FORBIDDEN executarem.
- **F2053** (CI/deploy) Rodar chromium-desktop, page-smoke e mobile em CI via PR interna ou schedule.
- **F2054** (CI/deploy) Executar job e2e com as credenciais existentes e eliminar os 5 skips FORBIDDEN com conta sem privilégio.
- **F2064** (Banco) Conta E2E sem privilégio, transformar skips em falha no CI e rodar chromium-desktop.
- **F2066** (Edge function) Criar testes para as ~127 pastas de edge function ainda sem _\_test.ts/_.test.ts.
- **F2073** (CI/deploy) Trocar console.warn+return por throw quando credenciais forem obrigatórias no CI.
- **F2086** (CI/deploy) Incluir security-audit no needs do ci-gate se quiser bloquear vulnerabilidade nova.
- **F2093** (CI/deploy) Corrigir os 53 diagnósticos e zerar a baseline.
- **F2095** (Processo/docs) Budget para chunks de página (App/WinLoss) ou teto genérico para untracked.
- **F2096** (Tela/front) Zerar baseline Deno e/ou tratar 'typecheck' como falha no bundler.
- **F2098** (CI/deploy) Baseline vazia para o ratchet equivaler a bloquear qualquer erro.
- **F2102** (Banco) Regra em check-migrations.mjs que falhe em status M de arquivo em supabase/migrations/.
- **F2103** (CI/deploy) Lint que falhe com corsHeaders local e migração das funções para \_shared/cors.ts.
- **F2105** (Banco) Incluir github.sha no concurrency group em push:main dos 6 workflows.
- **F2106** (CI/deploy) Workflow agendado para debt:report e a11y:report com upload-artifact.
- **F2108** (Processo/docs) Zerar 882 (front strict) e 53 (Deno) antes de promover strict.
- **F2115** (Processo/docs) Trocar node-version '22' por node-version-file .nvmrc nos workflows restantes; decidir automation-local (24).
- **F2121** (Edge function) O check Deno já bloqueia pela proteção da branch, mas ainda tolera 53 erros de TS antigos listados na baseline. A Etapa 44 pede reprovar qualquer erro de TS e ter um teste negativo do workflow, e esse teste não existe. O job ainda fica fora do needs do ci-gat…
- **F2123** (Processo/docs) Substituir node-version '22' por node-version-file .nvmrc nos workflows restantes.
- **F2125** (CI/deploy) Habilitar job e2e de pr-checks em PR internas; isolar fixtures em projeto de teste.
- **F2126** (CI/deploy) Adicionar gitleaks e SBOM; tornar security-audit bloqueante ou documentar aceite.
- **F2128** (CI/deploy) Fazer o health check falhar de fato e adicionar check da URL pública do frontend pós-merge.
- **F2130** (CI/deploy) Habilitar e2e de pr-checks em PR internas; isolar fixtures.
- **F2131** (CI/deploy) bundle-size/lighthouse no needs do ci-gate; INP e orçamentos de consulta/memória/PWA.
- **F2134** (Banco) Checar ref usyxfpqlsspldubptrdl em requireSupabaseAdminEnv.ts, apply-migration.yml e contexto.yml.
- **F2135** (CI/deploy) Ambiente de teste isolado para a suíte completa e e2e de pr-checks em pull_request.
- **F2137** (CI/deploy) Budget para chunk WinLoss e bundle-size no needs do ci-gate.
- **F2151** (Banco) persist-credentials: false nos demais workflows; revisar actions: write.
- **F2152** (Banco) Guard real de project ref antes de scripts administrativos e em apply-migration.yml.
- **F2168** (CI/deploy) Nenhum workflow roda `npm run smoke:target`. O smoke que existe em CI é k6 (pr-checks.yml:417-459), que sem K6_TARGET_BASE_URL é pulado.
- **F3616** (Banco) Abrir issue automática em divergência (permissions issues: write + passo de issue).
- **F3621** (Edge function) Nada lê o alerta. Falta um consumidor dos security_events 'slo_burn_rate' severity critical que gravam: notificação ou escalação, como trigger, edge ou tela.
- **F3632** (Edge function) Criar um handler reutilizável \_shared/health.ts com check de DB. O 'health' atual não toca o banco.
- **F3633** (Tela/front) Triar ou fechar os 11 alertas CodeQL high abertos, 5 deles em supabase/functions (cors_test.ts #38/39/52/53, helpdesk-sync #42).
- **F3658** (Processo/docs) Exit codes distintos por tipo de erro, limite de tempo documentado e testado, testes de caminho com espaço e de executável ausente.
- **F3660** (Processo/docs) Entrada por diff git (--base/--diff) e teste do próprio CLI cobrindo a recusa de snapshot obsoleto e o --allow-stale.
- **F3663** (CI/deploy) Rodar smoke:target num workflow, por exemplo no pós-deploy em deploy.yml.
- **F3664** (Processo/docs) Direção das chamadas (select vs insert/update/delete/upsert) com fixtures, schema por referência e RENAME no parser SQL.
- **F3669** (Banco) Job que suba Supabase local (supabase start/db reset com seed.sql) e aponte Playwright/global-setup para ele.
- **F3678** (Tela/front) Teste existe mas com 1 caso (série histórica/tendência); ampliar para cálculo de score e demais retornos do hook.
- **F3684** (Tela/front) Teste cobre só deleteConversation; faltam envio de mensagem, carregamento de conversas e erros do hook.
- **F3691** (CI/deploy) Faltam o workflow actionlint, o zizmor em CI e 'actions' nas linguagens do CodeQL. dependency-review e CodeQL JS/TS existem.
- **F3692** (CI/deploy) O CI principal está verde, mas o E2E ainda só roda por workflow_dispatch e não há execução automática em PR, push ou cron.
- **F3693** (Banco) Falta validar o cabeçalho ou comentário descritivo obrigatório das migrations novas em scripts/check-migrations.mjs.
- **F3694** (CI/deploy) Falta o input function_name: o rollback redeploya todas as functions na ref escolhida. O environment Production não tem regra de aprovação.
- **F3696** (CI/deploy) Não há gatilho push:main com deploy só das functions alteradas. O environment Production não tem required reviewers, então a 'aprovação manual' não existe de fato.
- **F3697** (Banco) O caminho canônico agora é o arquivo mergeado (auto-apply), e AGENTS.md §7 proíbe DDL à mão. Faltam aprovação/environment em apply-migration e tirar o `supabase db push` do deploy.yml.
- **F3699** (Banco) Falta agendar a checagem diária de bundle (ou registrar a decisão de que semanal + por PR basta).
- **F3701** (CI/deploy) Faltam o ecossistema pip no dependabot.yml, gitleaks (.gitleaks.toml + workflow) e SBOM no CI.
- **F3702** (CI/deploy) Faltam gatilho push:main com path filter e deploy por diff. Hoje o deploy dinâmico sobe todas as functions. O token existe e há deploys reais com sucesso.
- **F5286** (Tela/front) RPC que exponha só 'há erro crítico recente' para não-admin; corrigir caminho no doc (atoms, não layout).
- **F5288** (Banco) Seção listando cada circuito e estado atual a partir de circuit_breaker_events.
- **F5347** (Banco) Ligar withEdgeCircuitBreaker ao winloss-webhook-dispatcher e confirmar que alguma transição é gravada.
- **F5355** (Banco) Validar em produção uma linha recente de winloss_webhook_deliveries com request_id preenchido. Não há entrega desde 18/10.
- **F5356** (Banco) Coluna updated_at com trigger, revogar o DML de anon, alinhar policies e doc, confirmar transições gravadas.
- **F5360** (Banco) Retenção real (DELETE periódico em maintenance_log) e, opcionalmente, um leitor admin.
- **F5365** (Banco) Revogar SELECT de authenticated na view e confirmar nos logs da edge que roda sem erro.
- **F5374** (CI/deploy) Job vitest de integração com VITE_SUPABASE_URL/KEY reais e VITE_SUPABASE_TEST_MODE desligado; hoje a suíte é sempre pulada.
- **F5376** (Banco) Rodar specs RLS (projeto chromium-desktop) em PR ou agendado; hoje só via workflow_dispatch.
- **F5383** (Banco) Falta incluir 'actions' nas linguagens, ignorar \*.md, abrir issue em falha agendada ou tornar o CodeQL required, e zerar os alertas.
- **F5384** (CI/deploy) O workflow voltou ao verde. Falta incluir 'Testes das automações de contexto' na lista do ci-failure-alert.yml.
- **F5386** (Banco) O cron.job_run_details já é vigiado no banco a cada 10 min. No workflow faltam remover --frozen=false e passar os valores por env em vez de ${{ }} no run.
- **F5391** (CI/deploy) Falta remover o db push, tornar o health check bloqueante (hoje só ::warning::), fazer deploy por diff e canário, e criar regra de aprovação no environment.
- **F5392** (Edge function) Erro de tipo ainda não bloqueia em edge-functions-bundle, e package-lock.json falta nos paths. O ratchet de tipos Deno do pr-checks (required) cobre parte.
- **F5399** (CI/deploy) Falta reativar o E2E automático, ligar check:domain-boundaries no CI e pôr migrations-gate, sql-tests e bundle no needs do gate.
- **F5400** (CI/deploy) Aplicar a label needs-review após 2 dias úteis. Hoje usa 48h corridas e só comenta.
- **F5401** (CI/deploy) Falta tirar o --no-check, fixar a versão do lhci, fazer o Lighthouse falhar em regressão, dividir em jobs paralelos e abrir issue em falha.
- **F5402** (CI/deploy) Falta ampliar os paths (src/services/**, src/pages/**, src/components/\*\*) e isolar a suíte da base de produção.
- **F6344** (Banco) Etapa que aplique a migration nova em Postgres efêmero antes do merge.
- **F6362** (Edge function) Tornar 'Migrations Gate' required na proteção da main, ou documentar que é informativo.
- **L2471** (Processo/docs) E2E do CI continua gravando pedidos no banco de produção

### Planejado e não iniciado (150)

- **E038** [baixa] (Tela/front) auth-navigation.spec.ts ainda mocka /auth/v1/user e o token com role admin — o teste não prova o guard de rota
- **E042** [baixa] (Tela/front) ImportExport.test.tsx só testa exportação e o accept do seletor; o parser de importação CSV não tem teste
- **E043** [baixa] (Tela/front) Projeto chromium-desktop do Playwright só ignora quote-to-sale: pages-\*.spec e mobile-auth-smoke rodam de novo dentro dele
- **E047** [baixa] [dono] (Edge function) health responde version 'dev' porque nenhum workflow define APP_VERSION; o front não expõe versão [depende do dono]
- **E061** [baixa] (Tela/front) Testes de quórum de aprovação, mapeamento de cotação externa e reabertura de venda não existem (dependem de 046, 044 e 067, também pendentes)
- **E064** [baixa] [dono] (CI/deploy) Deploy Pipeline segue tratando health check != 200 como ::warning:: e terminando verde [depende do dono]
- **CI-14** [dono] (Banco) Ruleset strict_required_status_checks_policy=true / merge queue
- **CI-18** [dono] (Processo/docs) Exigir aprovação / dismiss_stale / linear history / só squash
- **CI-19** [dono] (CI/deploy) CODEOWNERS inválido (@promo-ops inexistente)
- **CI-20** [dono] (Processo/docs) require_code_owner_review para workflows/ e migrations/ + ruleset extra para .github/workflows
- **CI-35** [dono] (CI/deploy) Pinar @lhci/cli (QA semanal instala global 0.14.x sem lock)
- **CI-38** [dono] (Processo/docs) Environment ci-integration com secrets sensíveis restritos por branch
- **CI-42** (CI/deploy) Unificar VITE_SUPABASE_PROJECT_ID em vars. do repo
- **CI-43** [dono] (CI/deploy) Rotação trimestral de secrets com lembrete agendado
- **CI-44** [dono] (CI/deploy) Parar de testar contra produção: banco efêmero (supabase start/db reset) ou staging
- **CI-45** [dono] (Banco) Job 'Migrations apply cleanly' (db reset em PR de migration)
- **CI-49** (Edge function) Quote-to-Sale: paths reais em vez de supabase/functions/\*\* + script compartilhado check-e2e-env.sh
- **CI-50** (CI/deploy) Drift do deno.lock com 'deno install --frozen' (sem mutar)
- **CI-51** (Processo/docs) Lighthouse: tirar temporary-public-storage e o conflito url+staticDistDir
- **CI-52** (CI/deploy) Issue automática quando security-audit/QA/Cron/CodeQL falham
- **CI-53** (CI/deploy) QA semanal: Lighthouse não falha, tsc direto, números fixos, --no-check, job único 30 min
- **CI-56** (CI/deploy) Composite actions setup-node-deps/setup-deno + node-version-file .nvmrc
- **CI-57** (CI/deploy) Build uma vez por PR (dist/ como artifact para Lighthouse e Bundle)
- **CI-58** (CI/deploy) Cache dos browsers Playwright
- **CI-61** (CI/deploy) retention-days 7 e remover step 'Check build size'
- **CI-67** (CI/deploy) Dependabot: cooldown, ignore de majors, ecossistema uv
- **CI-69** (CI/deploy) Workflow stale.yml para PRs paradas
- **CI-76** (CI/deploy) Sticky comment de cobertura/bundle/Lighthouse, badges e taxa de flaky
- **CI-77** (CI/deploy) Schedule diário do edge-functions-bundle (detectar esm.sh/npm quebrado)
- **F1166** (Processo/docs) Gerar e publicar visualização privada do grafo (etapa 35 do plano Graphify).
- **F1170** (CI/deploy) Workflow/fluxo n8n trimestral com actionlint/zizmor e revisão de actions.
- **F1187** (Processo/docs) Seção SLOs no RUNBOOK com os 3 targets e queries.
- **F1200** (Processo/docs) upload.target filesystem e/ou numberOfRuns 1.
- **F1204** (Processo/docs) ADR de topologia/banco canônico (próximo número, ADR-012).
- **F1215** (Tela/front) Criar TelemetryCharts.test.tsx ou remover citações em TELEMETRY_MODULE_DOCS.md:692-756.
- **F1216** (Tela/front) Criar teste de emitTelemetry ou remover :697 e :753-756 do doc.
- **F1217** (Tela/front) Criar telemetry-logic.test.ts ou remover :694 e :704-730 do doc.
- **F1218** (Tela/front) Criar teste de /admin/telemetria ou remover :696 e :755 do doc.
- **F1228** (Processo/docs) Inventário de consumidores reais e baseline de tráfego e erros de 30 a 90 dias, versionado.
- **F1265** (Processo/docs) Registrar a janela de congelamento ou declarar a etapa obsoleta.
- **F1284** (CI/deploy) Criar o @promo-ops ou remover o handle das 6 linhas.
- **F1292** (Processo/docs) Registrar o ADR da migração para React 19/react-leaflet 5 ou marcar o DEP-02 como obsoleto.
- **F1294** (CI/deploy) Adicionar cooldown, ignore de semver-major e um grupo catch-all no dependabot.
- **F1318** (Processo/docs) Reescrever docs/HOTFIX.md:10 e :34-35 para o fluxo de merge → Vercel.
- **F1330** (Processo/docs) Criar docs/auditoria/RELATORIO_E2E.md com a última execução real.
- **F1342** (Tela/front) Tratar string vazia como ausente (`?.trim() || fallback`) em env.ts.
- **F1344** (Processo/docs) Criar environment ci-integration, mover secrets de integração e referenciá-lo nos jobs.
- **F1346** (Processo/docs) Coluna Esforço S/M/L e seção Quick wins em RELATORIO_FALHAS.md.
- **F1353** (Processo/docs) Criar docs/execucao/STATUS_CI_2026-09.md (workflow × último verde × causa).
- **F1356** (CI/deploy) Documentar regra 'nunca pull_request_target' no README de workflows e justificar exceção.
- **F1360** (Processo/docs) Chave lint-staged para .github/workflows/\*.yml com actionlint e zizmor.
- **F1367** (Processo/docs) ADR do Graphify local-first em docs/decisions/.
- **F1368** (CI/deploy) @lhci/cli em devDependencies e `npx lhci autorun`.
- **F1371** (Processo/docs) Unificar lint e lint:complexity numa só passada de eslint.
- **F1372** (CI/deploy) engines.npm e check de versão do npm vs lockfileVersion no setup.
- **F1381** (CI/deploy) cooldown 7 dias para majors e versioning-strategy increase.
- **F1384** (CI/deploy) Ecossistema uv (tools/graphify) no Dependabot.
- **F1390** (CI/deploy) Criar docs/estado/CI*ESTADO*<data>.md com matriz workflow × gatilho × required × secrets × custo.
- **F1398** (Processo/docs) allow_merge_commit=false, allow_rebase_merge=false no repo e allowed_merge_methods=['squash'] no ruleset (decisão do dono, §5.8).
- **F1403** (Processo/docs) docs/graphify/BACKLOG*ACHADOS*<data>.md deduplicado com hipótese, reprodução e responsável.
- **F1407** (Processo/docs) docs/graphify/MANUTENCAO.md com responsável, cadência, licença, teste lado a lado e rollback de versão.
- **F1408** (Processo/docs) docs/graphify/MATRIZ_DOMINIOS.md domínio→fonte→cobertura→owner→estado.
- **F1410** (Processo/docs) docs/graphify/HANDOFF.md com exemplos, limites de confiança, política de acesso e reprodução por terceiro.
- **F1415** (CI/deploy) Badges de status (pr-checks, deploy, codeql, migrations-drift) no topo do README.md.
- **F1416** (Banco) strict_required_status_checks_policy=true (ou merge queue) no ruleset main-protection; decisão do dono (§5.8).
- **F1418** (CI/deploy) Bloco ignore de majors arriscadas (vitest/vite/react-router etc.) no ecosystem npm.
- **F1419** (CI/deploy) Grupo catch-all minor-and-patch (patterns ['*'], update-types ['minor','patch']) no npm.
- **F1422** (CI/deploy) package-ecosystem 'uv' (ou pip) com directory '/tools/graphify' no dependabot.
- **F1438** (Processo/docs) Reescrever FAQ_TROUBLESHOOTING.md:58 e :61 para Vercel.
- **F1455** (Processo/docs) Criar em docs/graphify/ um conjunto de 20 ou mais perguntas de negócio, com respostas de referência e métricas.
- **F1458** (Processo/docs) Versionar o registro de congelamento (período, exceções, critério P0/P1) ou marcar P001 como descartado no handoff.
- **F1467** (Processo/docs) Criar docs/README.md como índice geral e arquivar ou marcar como HISTÓRICO os relatórios antigos.
- **F1469** (Processo/docs) Criar .husky/pre-push com typecheck e testes relacionados, ou adicionar tsc ao lint-staged.
- **F1491** (CI/deploy) Criar script que leia os logs de invocação das edge functions via Management API/analytics e integrá-lo ao workflow de contexto.
- **F1518** (Banco) Adicionar o header Permissions-Policy aos blocos de headers do vercel.json.
- **F1520** (Processo/docs) Criar em docs/execucao/ o registro formal da decisão de congelamento, ou descartar a etapa.
- **F1531** (Processo/docs) Adicionar tabela etapa|status|evidência|data ao plano graphify.
- **F1542** (CI/deploy) Seção backup/dry-run/rollback no template de PR para migration/infra.
- **F1560** (Processo/docs) Registro 'Conclusão P0nn' padronizado por etapa.
- **F1563** (Processo/docs) Rodar bateria E2E dirigida e publicar docs/auditoria/RELATORIO_E2E.md.
- **F1589** (Processo/docs) Remover scripts sem chamador do package.json ou ligá-los a CI.
- **F1634** (Processo/docs) Criar o registro de UAT (roteiro, data, executor, resultado) em docs/uat/.
- **F1647** (CI/deploy) Criar uma forma privada de ver o grafo (artifact de CI com graph.html, por exemplo).
- **F1706** (Processo/docs) Conjunto de avaliação com pelo menos 20 perguntas, respostas de referência, fontes e métricas.
- **F1707** (Processo/docs) ADR local-first do Graphify em docs/decisions.
- **F1713** (Banco) Criar tests/graphify/ com corpus persistente e resultados esperados versionados.
- **F1742** (CI/deploy) Observar PRs reais e calibrar limiares e exceções antes de qualquer gate de métricas do grafo.
- **F1747** (Processo/docs) Corpus de perguntas com gabarito e medição de acerto/tempo.
- **F1749** (Processo/docs) Piloto em PR real documentado e reproduzido.
- **F1775** (CI/deploy) Dividir src/components em lotes <500 arquivos e rodar baseline por lote.
- **F1784** (CI/deploy) Workflow/script de limpeza de caches com teto de 5 caches Deno.
- **F1785** (CI/deploy) Relatório mensal de minutos de Actions (repo ou N8N).
- **F1795** (CI/deploy) Observar ≥3 PRs e documentar limiares dos gates do grafo.
- **F1796** (Processo/docs) Piloto de graphify query/impact em PR pequena documentado.
- **F1811** (Banco) Marcar/filtrar rollbacks de stress test no alerta de baseline.
- **F1817** (CI/deploy) Mecanismo de canário/rollout parcial (ex.: Rolling Releases Vercel) com comparação contra baseline.
- **F1819** (Processo/docs) docs/uat/<modulo>.md com casos reais e aceite de negócio.
- **F1821** (CI/deploy) Rollout gradual + janela de estabilidade documentada com métricas x SLO.
- **F1824** (CI/deploy) Idem F1821.
- **F1832** (Processo/docs) Idem F1821.
- **F1837** (CI/deploy) Canário + comparação contra baseline.
- **F1839** (Processo/docs) docs/uat/<modulo>.md por módulo.
- **F1840** (Processo/docs) docs/runbooks/release.md com checklist go/no-go e ata datada em docs/execucao/. (Secret do db-backup já confirmado correto.)
- **F1842** (CI/deploy) Workflow trimestral que abra issue de revisão dos 33 workflows.
- **F1843** (Banco) Registros datados por rotina (docs/execucao/checklists/), lembrete agendado e monitor de circuit breaker/DLQ; PITR depende de add-on pago.
- **F1847** (Banco) Rodar o stress em schema/banco descartável ou só via workflow manual.
- **F1906** (Banco) Particionamento RANGE por tempo das tabelas de telemetria.
- **F1938** [dono] (CI/deploy) Ambiente isolado (staging/branch Supabase ou supabase start no runner) para o E2E; hoje roda contra produção.
- **F1943** [dono] (Banco) Banco staging/efêmero e troca de URL/secrets nos jobs e2e e quote-to-sale.
- **F1944** (CI/deploy) deno test --coverage + deno coverage --lcov no job deno-tests; cobertura para tests/.
- **F1949** (Processo/docs) ≥20 perguntas com resposta de referência, fonte e métrica.
- **F1955** (Processo/docs) Benchmark reproduzível grafo vs gabarito com tempo frio/quente.
- **F2023** (CI/deploy) Pipeline de artefato por ref e teste que recuse promover artefato de outra ref para main.
- **F2030** (Processo/docs) Teste com rótulo/documento contendo <script> e instrução de prompt, verificando texto inerte e nenhum subprocesso.
- **F2033** (Banco) Comparação migration × supabase_migrations.schema_migrations emitindo achado sem reparo, com teste.
- **F2069** (Processo/docs) Criar knownDeviceService.test.ts e clientService.test.ts testando a lógica real.
- **F2075** (Processo/docs) Criar tests/graphify/ com corpus sintético ou registrar decisão de manter fixtures inline.
- **F2100** (CI/deploy) Definir artefato 'pacote de customização' antes de pipeline; nada existe.
- **F2113** [dono] (Banco) Criar \_notify.yml (workflow_call) e o secret de webhook.
- **F2118** (CI/deploy) Job actionlint pinado por SHA em PRs que tocam .github/workflows/\*\*.
- **F2120** (CI/deploy) Criar vars.VITE_SUPABASE_PROJECT_ID e usar nos workflows.
- **F2122** (CI/deploy) Step que abra/atualize issue quando security-audit falhar em push:main.
- **F2127** (CI/deploy) Workflow semanal com taxa de falha/flaky por workflow no Summary.
- **F2138** (Banco) cron-heartbeat.yml \*/15 consultando cron.job_run_details via SUPABASE_DB_URL e alertando.
- **F2157** (Tela/front) Typecheck (e/ou vitest) em pre-commit ou pre-push.
- **F2160** (CI/deploy) Gate de CI que compare contagem 'as unknown' com baseline.
- **F2164** (CI/deploy) scripts/quality-gate.sh não existe. O equivalente funcional é `npm run ci` mais os jobs de pr-checks.yml, mas não há script agregador com Deno, carga e E2E.
- **F2173** (Banco) Criar .github/workflows/\_notify.yml (workflow_call) e migrar para ele os notify-failure inline.
- **F3613** (Banco) cron.schedule('reindex-tables') versionado e ativo, ou corrigir doc que afirma estar versionado.
- **F3615** (Banco) Adicionar schedule cron diário em edge-functions-bundle.yml.
- **F3617** (CI/deploy) Workflow agendado de lembrete de rotação de secrets abrindo issue.
- **F3670** (Processo/docs) Criar teste da lógica de telemetria contra src/components/admin/telemetry/\* ou corrigir o doc.
- **F3671** (Tela/front) Criar teste de TelemetryCharts.tsx (Alertas ao Longo do Tempo).
- **F3672** (Processo/docs) Criar teste de telemetria do external-db-bridge (em src/\*\* ou Deno).
- **F3673** (Tela/front) Criar teste da página AdminTelemetria (UI, filtros, exportação).
- **F3674** (Processo/docs) Criar src/hooks/useDemandForecast.test.tsx.
- **F3675** (Processo/docs) Criar src/hooks/dashboard/useFunnelData.test.ts.
- **F3676** (Processo/docs) Criar src/hooks/gamification/useGamificationData.test.tsx.
- **F3679** (Processo/docs) Criar src/hooks/useNextBestAction.test.ts.
- **F3680** (Processo/docs) Criar src/hooks/usePerformanceComparison.test.ts.
- **F3682** (Processo/docs) Criar src/hooks/useProducts.test.ts.
- **F3683** (Processo/docs) Criar src/hooks/useReportData.test.ts.
- **F3685** (Processo/docs) Criar src/hooks/sales/useSalesData.test.ts.
- **F3687** (Processo/docs) Criar src/hooks/sales/useSalespeople.test.ts.
- **F3688** (Processo/docs) Criar src/hooks/sales/useSalespersonCoaching.test.ts.
- **F3689** (Processo/docs) Criar src/hooks/useSuppliers.test.tsx.
- **F3690** (Processo/docs) Criar src/hooks/useTasks.test.ts.
- **F3698** (Banco) Criar um workflow mensal que consulte o uso de minutos de Actions e publique um relatório.
- **F3700** (CI/deploy) Criar .github/actions/setup-node-deps e setup-deno (composite) e usá-las nos workflows.
- **F3706** (CI/deploy) Criar .github/workflows/stale.yml (actions/stale, mensal, só marca).

### Iniciado e abandonado (68)

- **F1208** (CI/deploy) Corrigir domínio placeholder salespro.com ou marcar arquivo como modelo não usado.
- **F1352** (Processo/docs) Baseline com origin/main, versões das ferramentas e script reprodutível em clone limpo.
- **F1357** (Processo/docs) Doc classificando cada diretório de src/, supabase/functions e scripts por domínio com exclusões.
- **F1417** (Processo/docs) Adicionar sha256, owner e último uso por item; marcar bun.lockb e supabase/.temp como resolvidos.
- **F1425** (Processo/docs) Atualizar a matriz ou declará-la superseded por docs/prod-readiness.md e consolidar scorecard único.
- **F1433** (Processo/docs) Manifesto versionado em docs/execucao/manifesto-candidatos-<data>.md com sha256, owner, último uso.
- **F1436** (CI/deploy) Ligar check:data-layer ao pr-checks/ci, corrigir violações atuais e exigir motivo após '// data-layer-ok'.
- **F1622** (CI/deploy) Gerar de novo o TEST_QUALITY_REPORT.md com a medição atual, ou fazer o CI gerá-lo a partir de coverage-baseline.json.
- **F1625** (Processo/docs) Atualizar o relatório para o escopo de cobertura atual (todo src/, não a whitelist de 16 arquivos).
- **F1644** (Processo/docs) Arquivar ou alinhar o RELEASE_NOTES.md (v2.1.0) à série oficial do release-please.
- **F1662** (Banco) Decidir o destino de cerca de 12 functions sem chamador (admin-conversion-trail, ai-copilot, analyze-pipeline-coverage, elevenlabs-stt, generate-loss-coaching, get-client-ip, new-device-alert, notify-critical-pattern, run-retry-tests, sequence-record-reply, s…
- **F1704** (CI/deploy) Script ou job que regenere a baseline de src/ em clone limpo e compare com BASELINE_AST_SRC_2026-09-11.md.
- **F1705** (Processo/docs) Documento de partição por domínio, com caminhos reais e responsáveis.
- **F1708** (Processo/docs) Documento próprio de política de ameaças e retenção, e limites de CPU/memória no wrapper.
- **F1710** (Processo/docs) Códigos de saída diferentes por tipo de falha, e testes de caminho com espaço e de executável ausente.
- **F1711** (Processo/docs) Testes com segredo sintético em .env.example e em comentário SQL, e decisão registrada sobre tokens.css.
- **F1712** (Processo/docs) Lock por destino de saída e teste com duas worktrees simultâneas.
- **F1714** (Processo/docs) snapshot.json com contagem de arquivos processados, ignorados e com erro, e relatório de custo e tempo do piloto.
- **F1715** (Processo/docs) Resolver aliases e tsconfig paths nos nós do multigraph, com fixture de nomes homônimos.
- **F1717** (Processo/docs) Estado previsto por objeto, com completude e hash do arquivo, e testes de CREATE→DROP, versões duplicadas e RENAME.
- **F1718** (Processo/docs) Operação, direção e confidence em extractCodeReferences, e fixture que separe SELECT, escrita e RPC.
- **F1719** (Processo/docs) Teste de ida e volta do multigraph.json, ids qualificados e fixture de overloads e schemas homônimos.
- **F1720** (Processo/docs) validateEdgeShape exigir origem por aresta, hash do arquivo-fonte e teste de coerência dos totais.
- **F1721** (Processo/docs) Limpeza de staging órfão com teste de interrupção, classificação de autoarestas e checagem de integridade snapshot×multigraph no graphify:verify.
- **F1722** (CI/deploy) Teste de equivalência incremental×integral e alinhar o README com o --force usado no contexto.yml.
- **F1723** (Processo/docs) Matriz de cobertura por domínio (arquivos, símbolos e relações), com exclusões, tempo e recursos.
- **F1724** (Banco) snapshot.py validar o ref usyxfpqlsspldubptrdl e abortar se divergir, e atestação RO consumível pelo adapter.
- **F1725** (CI/deploy) Fixture SQL de constraints e índices, e conversor do snapshot real para o formato do catalog-adapter.
- **F1726** (Banco) Fixture de permissões efetivas e alimentar o adapter com o snapshot real.
- **F1728** (CI/deploy) Matriz única objeto→(código, ledger, observado) e reconcile-catalog rodando com atestação RO.
- **F1731** (Processo/docs) Coluna de requisito, estado por ligação e marcação de mock/flag/DEMO_MODE em rotas.json e modulos.json.
- **F1732** (Processo/docs) Backlog deduplicado a partir dos alertas, com hipótese×confirmado, reprodução e responsável.
- **F1734** (Processo/docs) Wrapper npm de query/path/explain que confira a frescura do grafo, e parar de versionar o GRAPH_REPORT obsoleto ou automatizar sua atualização.
- **F1735** (CI/deploy) Derivar ids do git diff, mapear para testes sugeridos e criar job informativo no graphify.yml.
- **F1737** (Processo/docs) Registrar a decisão sobre o MCP local, remover o \_PINNED fixo do post-commit e testar duas worktrees e falha do binário.
- **F1738** (CI/deploy) Registrar a decisão entre HTML agregado e fallback textual, e criar fixture de escape.
- **F1740** (CI/deploy) Chavear o cache pela versão do uv.lock e pela configuração, rejeitar cache incompatível e escanear a saída antes do upload.
- **F1741** (Processo/docs) Marcar o estado fresco/obsoleto e corrigir ou deixar de versionar graphify-out/GRAPH_REPORT.md.
- **F1862** (Processo/docs) Política de ameaças/conteúdo em docs/graphify/ com testes.
- **F1863** (Processo/docs) Testes de exclusão (segredo em .env.example, comentário SQL, não rastreado) e decisão sobre tokens.css.
- **F1864** (Banco) Ligar snapshot.py ao catalog-adapter com atestação de identidade/RO e abortar em 403.
- **F1865** (Banco) Ponte snapshot.py → JSON do catalog-adapter e fixture de grants/policies.
- **F1885** (Processo/docs) Saída por revisão (.graphify-local/<sha>/) e teste com duas branches.
- **F1886** (Processo/docs) Resolvedor de alias tsconfig/vite e barrels com testes.
- **F1887** (Processo/docs) Nós pasta/handler/config/implantação e arestas de import \_shared/remotos.
- **F1888** (Processo/docs) Exigir provenance.sourceFile ou confidence!=='EXTRACTED' em validateMultiGraphDocument com teste.
- **F1890** (Processo/docs) Coletor real de catálogo (só leitura) contra o Supabase e fixture com FK/UNIQUE/CHECK/EXCLUDE/índices parciais.
- **F1903** (CI/deploy) Remover scripts/ci-check-forbidden.sh ou criar um chamador real (workflow ou hook).
- **F2040** (CI/deploy) Job pós-deploy rodando npm run smoke:target com secrets TARGET\_\*; reescrever ou remover scripts/prod-health-check.ts.
- **F2099** (CI/deploy) Adicionar npm run check:data-layer e check:domain-boundaries em pr-checks.yml.
- **F2116** (CI/deploy) Workflow workflow_run do Deploy que rode npm run smoke:target e falhe/alerte.
- **F2162** (CI/deploy) Nenhum workflow roda scripts/verify-dispatcher-request-id.sh, e o DEFAULT_BASE_URL ainda aponta para outro projeto Supabase (saejqkojleeaxzrslzfg). O workflow novo edge-functions-request-id.yml só faz lint e fuzz offline.
- **F3636** (Banco) Ligar a função a um botão admin ou removê-la. O cron diário usa outra função (fn_cleanup_stale_logs).
- **F3637** (Banco) Criar consumo real (tela admin ou a edge usar o RPC) ou remover a função.
- **F3638** (Edge function) Criar uma tela admin consumindo fn_list_cron_jobs, ou remover a função.
- **F3639** (Banco) Remover do banco de produção o helper de teste fn_test_mark_cron_failure.
- **F3640** (Banco) Criar um chamador (código ou trigger) ou fazer DROP.
- **F3641** (Banco) Agendar archive_old_data ou dar um chamador a ela, ou remover; revisar o grant a authenticated.
- **F3642** (Banco) Agendar ou remover cleanup_old_records; hoje é código morto com grant a authenticated.
- **F3643** (Banco) Ligar o botão Reset da UI a supabase.rpc('fn_admin_reset_circuit') ou remover a função.
- **F3650** (CI/deploy) Ligar lint-ratchet.mjs e typecheck-ratchet.mjs a package.json ou a um workflow, ou removê-los; corrigir docs/AUTOMACAO_LOCAL.md:68,71.
- **F3652** (CI/deploy) Step em pr-checks.yml para check:data-layer e check:domain-boundaries, ou removê-los.
- **F3655** (Banco) Reescrever com checagem real de RLS e storage e exit code, depois agendar; ou remover.
- **F3656** (CI/deploy) Alias, documentação de uso e execução verificada dos seeds contra um projeto de teste.
- **F3662** (Banco) Registrar a decisão de ativar (alias e doc) ou remover; verificar a execução contra o banco.
- **F5336** (Banco) Criar o cron.schedule('reindex-tables') ou outro chamador real, ou remover a função.
- **F5361** (Edge function) Uso vivo ou decisão única de drop, resolvendo a contradição DEAD_TABLES x F_banco_dados.
- **F5367** (Processo/docs) Consumidor da view ou drop por duplicar v_web_vitals_p75; revogar o DML de anon.

### Implementado com falha (52)

- **N040** [critica] (Banco) Recompor a allowlist com a união de 20261208300000 + 20261208530000 + 20261208460000; 17 jobs levantam internal_edge_job_not_allowed
- **E026** [alta] [dono] (Banco) Despachante de cron voltou a ser fire-and-forget: a versão viva de trigger_internal_edge_job faz net.http_post direto e não registra em edge_retry_events, então retry_pending_internal_edge_jobs não vê nada e o job sai 'succeeded' com qualquer resposta HTTP [d…
- **N052** [baixa] (Banco) Cada tabela tem set*updated_at (handle_updated_at) + update*\*\_updated_at (update_updated_at_column); saved_filters tem 3; remover duplicatas
- **CI-11** (CI/deploy) dependabot-fix-lockfile.yml: startup_failure em 100% das runs desde 03/12
- **CI-16** (CI/deploy) CI Gate aprova job cancelado/timeout (só conta 'failure')
- **CI-39** [dono] (Banco) Remover secret SUPABASE_DB_URL
- **CI-47** (Banco) Types Drift em PR compara com produção (falso vermelho em PR com migration)
- **CI-63** (CI/deploy) E2E de PR nunca roda (só workflow_dispatch)
- **CI-65** (Processo/docs) Cobertura base real e teto de complexidade ratchet
- **CI-70** [dono] (CI/deploy) Deploy de edge functions com aprovação no environment Production
- **CI-71** [dono] (CI/deploy) deploy.yml ainda contém 'supabase db push --linked' (proibido pelo AGENTS §7)
- **F1185** (Tela/front) Remover 'src/lib/schemas/' do script e regenerar baseline.
- **F1211** (Tela/front) Corrigir ARCHITECTURE.md:123 para Sentry condicional via VITE_SENTRY_DSN.
- **F1250** (Tela/front) Criar janela deslizante de 30s e zerar o contador no sucesso, ou corrigir o ADR-004:16.
- **F1376** (Processo/docs) Ratchet automático de complexidade com teto decrescente até 100; teto atual sobe em vez de cair.
- **F1377** (Banco) DEPLOYMENT.md ainda diz migrations/edge 'manual', contradizendo auto-apply-migrations.yml e AGENTS.md §7; alinhar tabela e §3.
- **F1383** (CI/deploy) Restringir auto-merge a patch/minor de devDependencies (fetch-metadata update-type/dependency-type).
- **F1393** (Banco) Corrigir default do script para usyxf e publicar matriz ambiente → ref/URL/vars.
- **F1428** (Processo/docs) Trocar scripts/verify-dispatcher-request-id.sh:18-22 para o ref canônico sem JWT anon embutido e registrar matriz ambiente→ref.
- **F1439** (Tela/front) Flag ligada só faz console.warn e continua devolvendo service_role; deve trocar para getUserClient. Depende também de FUNCTION_NAME, que o runtime Supabase pode não definir.
- **F1477** (Banco) Consertar inventario-estado-semanal.yml: as 2 últimas execuções agendadas falharam. Depois regenerar e commitar rotas.json, porque o `--check` falha de novo no HEAD.
- **F1553** (Edge function) Trocar a remissão para AGENTS.md §6 / docs/agentes/mapa-do-sistema.md.
- **F1554** (Processo/docs) Atualizar on-call.md para Vercel/domínio atual.
- **F1555** (Processo/docs) Corrigir DEFAULT_BASE_URL para usyxfpqlsspldubptrdl.
- **F1570** (CI/deploy) Reescrever ROLLBACK.md §1/§4 para Vercel (Env Vars + Redeploy) e Supabase Secrets.
- **F1614** (Processo/docs) Atualizar 10_EDGE_FUNCTIONS.md §2 (diz 3 funções/10 linhas/rapjs); doc já marcado obsoleto no topo.
- **F1615** (Processo/docs) Corrigir 03_DOMINIO_SDR_CADENCIAS.md:219-221 (inbound-email-webhook e multichannel-status-webhook estão no config.toml; email-unsubscribe não é a única).
- **F1626** (CI/deploy) Reduzir os warnings e baixar o teto. Ele voltou a subir (131 -> 132) contra a regra 'o teto só desce', e o docs/TECH_DEBT.md:10,22 ainda diz 131.
- **F1639** (Tela/front) Corrigir o doc para classificar VITE_SUPABASE_PROJECT_ID como variável de E2E/CI, não do frontend.
- **F1655** (Edge function) Fazer round robin real, com ponteiro persistido, em auto-reassign-inactive.
- **F1663** (Banco) Corrigir scripts/ai-context/gerar.mjs para considerar cron/SQL e invocações multilinha: hoje 34 aparecem como órfãs, mas 14 têm cron e várias têm chamador no front.
- **F1730** (Processo/docs) ADR sobre o enriquecimento semântico. Além disso, o graphify-out/GRAPH_REPORT.md versionado foi gerado com tokens de LLM, contra a regra de que o modo semântico fica desligado.
- **F1761** (Banco) Policy INSERT só admin/manager barra gravação de vendedores (insert fire-and-forget falha calado); mover para service_role ou alinhar policy; corrigir doc.
- **F1789** (Banco) Manifest por ambiente (local/origem/destino) e, antes, consertar o inventário semanal que falha desde 23/11.
- **F1948** (CI/deploy) Run verde do precheck; o job e2e não executa nem via dispatch porque depende de lint-and-typecheck, pulado quando detect-changes não vê código.
- **F1967** (Tela/front) Smoke real ponta a ponta sem dado fictício, habilitado em PR/push; smoke.spec.ts verifica título errado.
- **F1975** (Banco) Corrigir docs que ainda citam 99,93% de cobertura; real ~4,6%.
- **F1998** (CI/deploy) Execução real do smoke Playwright; dispatch não dispara o job porque lint-and-typecheck é pulado.
- **F2018** (CI/deploy) rotas.json desatualizado de novo; o check só roda em PR que toque scripts/inventario ou inventario/estado, não em mudança de rotas.
- **F2036** (Banco) grants/defaultGrants/policies ausentes devem virar null (não observado), não lista vazia; ajustar teste da tabela parcial.
- **F2048** (Edge function) Trocar o return silencioso no 401 por ignore/falha e alinhar o secret SUPABASE_SERVICE_ROLE_KEY do CI com o da edge.
- **F2049** (Banco) Alinhar secret service_role do CI e fazer 401 reprovar ou virar ignore explícito.
- **F2050** (Banco) Substituir os 2 return (index.test.ts:308/:337) por skip explícito ou falha e corrigir o secret de service_role.
- **F2094** (Processo/docs) Ativar strict na proteção clássica ou corrigir docs/agentes/github-ci.md:23.
- **F2170** (CI/deploy) O teto subiu de novo, agora para 132. Falta reduzir para 126 e criar um guard de CI que impeça o teto de subir.
- **F3695** (CI/deploy) Falta dependabot/fetch-metadata e restringir o auto-merge a patch/minor. Hoje o auto-merge é habilitado também para major.
- **F5335** (Banco) Agendar refresh_materialized_views no pg_cron. anonymize_data_subject (lgpd r3:727-729) diz que existe 'agenda' de reprocessamento, mas ela não existe.
- **F5368** (Tela/front) Trocar os if(isVisible) sem else por expect incondicional ou test.skip explícito.
- **F5371** (Tela/front) Trocar para toHaveTitle(/PROMO CHAMPIONS/i) em tests/e2e/smoke.spec.ts:8.
- **F5389** (CI/deploy) Falta restringir o auto-merge a patch/minor e criar a label needs-e2e.
- **F5396** (Banco) A última execução agendada falhou na checagem de ledger (717 vs 960). Hoje ledger=744 e repo=749, então deve passar, mas falta confirmar no próximo run e incluir o workflow no ci-failure-alert.
- **L2465** (Banco) wal-health-alert falha 500 a cada minuto: view security_invoker chama pg_ls_waldir sem permissão do service_role

### Parado ou bloqueado (82)

- **CI-12** [dono] (CI/deploy) PAT para o laço Dependabot (push do deno.lock não dispara CI Gate)
- **CI-13** (Processo/docs) Inventário semanal do banco falha: SUPABASE_ACCESS_TOKEN ausente
- **F1176** [dono] (CI/deploy) Provisionar conta/segundo admin @promo-ops ou removê-la; refletir em DR_PLAN.md.
- **F1177** [dono] (Processo/docs) Segundo owner real (bus factor 1).
- **F1184** [dono] (CI/deploy) Ligar promochampions.com.br à Vercel ou setar VITE_CANONICAL_URL no domínio real.
- **F1203** [dono] (Banco) Required reviewers no environment Production (exige segundo revisor) e conta @promo-ops.
- **F1207** [dono] (Processo/docs) Decisão de custo: projeto Supabase de staging + secrets.
- **F1221** [dono] (Processo/docs) Ata formal go/no-go assinada pelo dono referenciando prod-readiness e backlog B1-B18.
- **F1262** [dono] (CI/deploy) Criar um projeto Supabase de staging (custo) e referenciá-lo, ou remover o arquivo.
- **F1271** (Processo/docs) O dono preencher os contatos reais de plantão.
- **F1283** (Processo/docs) Decisão do dono sobre strict_required_status_checks_policy (hoje false).
- **F1354** (CI/deploy) Habilitar sha_pinning_required=true (configuração do repo, sem custo).
- **F1359** (Processo/docs) Habilitar secret_scanning_non_provider_patterns e validity_checks.
- **F1361** (CI/deploy) Incluir edge-functions-lint/security-audit/bundle no ci-gate ou formalizar descarte.
- **F1362** (Banco) Ativar strict_required_status_checks_policy no ruleset.
- **F1364** (Processo/docs) Regra required_linear_history e allowed_merge_methods=[squash]; desabilitar merge commit/rebase.
- **F1366** (Processo/docs) Adicionar regra code_scanning ao ruleset main-protection.
- **F1374** (Processo/docs) E2E required no ruleset após 10 runs verdes; hoje E2E é skipped em PRs.
- **F1378** (Banco) Required reviewer no environment Production.
- **F1379** (CI/deploy) Atualizar seção Evidência Pós-Aplicação do template para o fluxo auto-apply (run de apply-migration) em vez de server_time manual.
- **F1388** (Processo/docs) Ativar require_code_owner_review e provisionar/remover @promo-ops.
- **F1391** (CI/deploy) Incluir edge-functions-lint no needs do ci-gate e checks de bundle/withRequestId no ruleset.
- **F1394** (Processo/docs) Remover @promo-ops do CODEOWNERS ou criar a conta; codeowners/errors vazio.
- **F1395** [dono] (Processo/docs) Corrigir CODEOWNERS (owner @promo-ops inválido) e ativar require_code_owner_review por path (.github/workflows/**, supabase/migrations/**) com 1 aprovação; exige 2º revisor humano.
- **F1462** [dono] (CI/deploy) Provisionar a conta @promo-ops ou removê-la do CODEOWNERS, e criar catálogo de owner e criticidade por ativo em mapa-do-sistema.md.
- **F1496** [dono] (CI/deploy) Provisionar um projeto Supabase de staging (custo), preencher o ref em docs/STAGING.md e criar o deploy de staging no CI.
- **F1502** [dono] (Processo/docs) Cadastrar o monitor de uptime num provedor externo e registrar o link no RUNBOOK.
- **F1512** [dono] (Processo/docs) Dono informar os nomes e canais reais da escala de contatos.
- **F1524** [dono] (CI/deploy) Provisionar @promo-ops e criar catálogo de owner, criticidade e SLA para tabelas, jobs, buckets e integrações.
- **F1543** [dono] (CI/deploy) Projeto Supabase de staging (custo) + env de Preview na Vercel apontando para ele.
- **F1546** [dono] (Processo/docs) Provisionar projeto promo-champions-staging (custo/decisão) e referenciá-lo em config.staging.toml/STAGING.md/workflows.
- **F1566** [dono] (Tela/front) Apagar scripts/seed-probe.ts e entradas em automation.config.json:714/AUTOMACAO_LOCAL.md:122; remover a linha **probe** de activities em produção (deleção de dado).
- **F1575** [dono] (Banco) Dono decidir/aplicar strict=true, >=1 aprovação e code owners no ruleset 22148182 (exige 2º revisor, ver F1603).
- **F1585** [dono] (CI/deploy) Decisão de custo: Supabase Branching ou projeto staging; apontar e2e para ele.
- **F1598** [dono] (Banco) Criar secrets opcionais SLACK*CI_WEBHOOK_URL, N8N_ALERT*_, AWS*BACKUP*_ (credenciais de terceiros) para alertas/backup S3; SUPABASE_DB_PASSWORD ausente mas o passo faz skip.
- **F1603** [dono] (CI/deploy) Criar segunda conta admin (GitHub e Supabase), convidar e ajustar CODEOWNERS/DR_PLAN.
- **F1608** [dono] (Banco) Configurar VITE_SENTRY_DSN na Vercel e cadastrar monitor externo (conta de terceiro), registrando link em RUNBOOK.md:118. Cron e health já resolvidos.
- **F1609** [dono] (CI/deploy) Criar status page no provedor de uptime (conta externa) e registrar link no RUNBOOK; function health já deployada.
- **F1617** [dono] (CI/deploy) Ativar sha_pinning_required=true (config de CI, regra 5.8: dono).
- **F1666** (CI/deploy) Corrigir os 28 arquivos da baseline e esvaziá-la, para o deno check limpo deixar de depender do ratchet.
- **F1673** (Processo/docs) Zerar os 53 diagnósticos TS das edge functions que ficaram na baseline.
- **F1674** (CI/deploy) Zerar as falhas TS das edge functions (53 diagnósticos/28 arquivos).
- **F1675** (Processo/docs) Corrigir as 28 edge functions que ainda têm typecheck quebrado e passam só por tolerância.
- **F1679** (CI/deploy) Idem F1675: esvaziar a baseline de 28 arquivos.
- **F1686** [dono] (Processo/docs) Configurar VITE_SENTRY_DSN na Vercel (conta Sentry) e um monitor de uptime externo. O 'health' já está publicado.
- **F1688** [dono] (CI/deploy) Dar ao token do conector MCP Vercel acesso ao projeto promo-champions-v2-1 no team juca1.
- **F1691** [dono] (CI/deploy) Criar o secret SLACK_CI_WEBHOOK_URL ou N8N_ALERT_WEBHOOK_URL no repo (precisa de webhook Slack/N8N do dono). O código já está pronto.
- **F1694** [dono] (CI/deploy) Igual ao F1691: cadastrar SLACK_CI_WEBHOOK_URL ou N8N_ALERT_WEBHOOK_URL.
- **F1699** [dono] (CI/deploy) O dono criar a conta/DSN do Sentry e definir VITE_SENTRY_DSN no projeto Vercel de produção.
- **F1700** [dono] (Tela/front) Criar o monitor externo (F1697) e registrar o link da status page em RUNBOOK.md.
- **F1716** (Processo/docs) Cruzar edge-functions.json com a lista de functions implantadas (Management API) e gerar o subgrafo Deno a partir de deno.json/import_map.
- **F1757** [dono] (Edge function) Heartbeat externo, ambiente staging e registro do teste de alerta ≤15 min.
- **F1758** [dono] (Banco) Projeto Supabase de staging e aplicação prévia nele. Hoje migrations vão direto ao canônico via auto-apply-migrations.yml.
- **F1793** (Processo/docs) Alimentar reconcile-catalog.mjs com catálogo real atestado e publicar matriz código×ledger×catálogo.
- **F1801** [dono] (CI/deploy) Staging/canário com rollback automático.
- **F1802** [dono] (Processo/docs) Ata go/no-go após drill e canário.
- **F1803** (Banco) Manifest do ambiente 'origem' (Lovable) ou registro de fora de alcance; inventário semanal falhando.
- **F1807** [dono] (Banco) Aprovação nominal do dono para o lote de remoção (etapa 207) e drop.
- **F1808** [dono] (CI/deploy) Igual F1801: canário com rollback automático.
- **F1816** [dono] (CI/deploy) Projeto/branch Supabase de staging real e workflow de dry-run de migrations/deploy.
- **F1836** [dono] (Processo/docs) Provisionar staging e workflow de dry-run.
- **F1852** [dono] (Banco) Login supervisionado via recovery code e registro em docs/postmortems/.
- **F1853** [dono] (Processo/docs) Decisão de contratar add-on PITR ou formalizar substituição pelo drill do dump.
- **F1854** [dono] (Processo/docs) Restore em projeto Supabase de staging real (custo); substituto em container ainda sem execução.
- **F1896** (Banco) Demonstrar equivalência incremental x integral antes de habilitar o graphify update com snapshot externo.
- **F1897** (Processo/docs) Cache incremental integrado ao staging/snapshot. Segue bloqueado pelo contrato da CLI pinada e sem alternativa implementada.
- **F1986** (CI/deploy) Definir a variável K6_TARGET_BASE_URL (alvo de carga); sem ela o job pula.
- **F2052** (Tela/front) Segunda conta E2E sem bypass de ownership (ou seed via service_role) para os 5 cenários FORBIDDEN executarem.
- **F2065** (Tela/front) race-commentary (e receive-quote-sync) não executam no tier live: corrigir credencial do CI e então validar o CORS.
- **F2097** [dono] (CI/deploy) Criar secrets N8N_ALERT_WEBHOOK_URL e/ou SLACK_CI_WEBHOOK_URL (webhook externo).
- **F2146** [dono] (CI/deploy) Configurar SLACK_CI_WEBHOOK_URL (webhook externo); jobs já existem.
- **F2147** [dono] (CI/deploy) Configurar o secret de webhook para o step if: failure() notificar.
- **F2165** [dono] (Banco) Criar o secret SLACK_CI_WEBHOOK_URL. Sem ele, os jobs notify-failure só registram no log e não enviam nada.
- **F3627** [dono] (CI/deploy) A function foi publicada e responde 200. Falta configurar o monitor de uptime externo (conta UptimeRobot/BetterStack).
- **F5348** [dono] (Tela/front) Projeto Supabase de staging ou banco efêmero, com VITE*SUPABASE*\* de não-produção no Preview e nos E2E. Depende de custo e decisão do dono.
- **F5387** [dono] (CI/deploy) Criar os secrets AWS*BACKUP*\* e as vars de bucket (custo e credencial AWS). Até lá o backup fica só como artifact de 7 dias.
- **F6346** [dono] (CI/deploy) Colocar crédito no Vercel Agent ou desligar o app. Não bloqueia merge.
- **L2365** [dono] (CI/deploy) Laço do Dependabot sem CI Gate (PAT)
- **L2373** [dono] (Tela/front) Alerta Slack + cobertura de testes
- **L2445** [dono] (Banco) PR #969 aberta: alerta de WAL que nunca dispara (pg_ls_waldir sem permissão + pg_size_pretty→NaN), resgate da #919
- **L2462** (CI/deploy) Edge functions corrigidas após 04/12 02:51 UTC não deployadas (deploy só por tag/manual)
- **L2463** (Banco) Crons email-engagement-scorer, engagement-score-recompute, send-time-optimizer recebem 401 (fix #968 não deployado)

### Não verificável (28)

- **CI-06** [dono] (CI/deploy) Deploy automático disparado por tag do release-please (PAT)
- **CI-10** (Processo/docs) Vitest pool vmThreads para crash de worker em cloud
- **CI-40** [dono] (Processo/docs) SUPABASE_ACCESS_TOKEN dedicado de escopo mínimo
- **F1169** [dono] (Processo/docs) Acesso aos painéis n8n/Zapier do dono para confirmar ausência de agendador externo.
- **F1206** [dono] (Processo/docs) Listar nomes de secrets do projeto (Management API) para confirmar ALERT_FROM_EMAIL.
- **F1209** [dono] (CI/deploy) Dono confirmar no painel Lovable a desativação do app legado.
- **F1223** (CI/deploy) Confirmar a lista de backups diários pela Management API. AGENTS.md §7 já registra o plano Pro (2026-12-02), que inclui backup diário, mas a lista não foi lida.
- **F1224** [dono] (Processo/docs) Confirmar o PITR e os backups pela API. Ligar o PITR é um add-on pago e depende do dono.
- **F1338** [dono] (CI/deploy) Acesso ao painel Lovable para desligar ou redirecionar championgifts.lovable.app.
- **F1350** (Processo/docs) Rodar job E2E (precheck) com os secrets atuais e registrar resultado.
- **F1448** (Banco) Egress mensal só no Dashboard Usage; registrar revisão trimestral em docs/SIZING.md (não feita).
- **F1500** [dono] (Banco) Dono confirmar no painel (Edge Functions → Secrets) se METRICS_INGEST_URL existe.
- **F1503** (CI/deploy) Fixar engines.node em '22.x' ou conferir a versão de Node no painel da Vercel.
- **F1519** [dono] (Processo/docs) Dono confirmar no painel do Supabase se o PITR está ativo; é add-on pago.
- **F1571** (CI/deploy) Testar rollback com CLI autenticada; doc deve incluir --project-ref usyxfpqlsspldubptrdl (a allowlist de deploy.yml foi removida, nota não é mais necessária).
- **F1572** (CI/deploy) Confirmar Redeploy/Promote no painel Vercel e remover 'Lovable' de ROLLBACK.md:5-7.
- **F1573** (CI/deploy) Confirmar Instant Rollback no projeto Vercel promo-champions-v2-1.
- **F1599** (Processo/docs) Listar secrets de Edge Functions (painel) e invocar elevenlabs-tts/semantic-search verificando 200.
- **F1600** (Processo/docs) Confirmar RESEND_API_KEY e BULK_EMAIL_FROM nos secrets do projeto.
- **F1604** [dono] (CI/deploy) Confirmar VITE_SENTRY_DSN em Production na Vercel e chegada de eventos (conta Sentry).
- **F1696** [dono] (Banco) Testar db_query pelo gateway com token válido e confirmar que o token colado no chat em 13/11 foi revogado. As duas coisas exigem o token ou o painel do Worker.
- **F1697** [dono] (CI/deploy) Criar a conta no provedor de uptime e cadastrar os 3 monitores. O pré-requisito da function health já está pronto.
- **F1702** [dono] (CI/deploy) Conta no provedor de uptime e cadastro dos monitores. A health já está publicada e responde 200.
- **F1940** (CI/deploy) Rodar playwright chromium-desktop com E2E_TEST_EMAIL/PASSWORD válidos e anexar relatório; nenhum run real desde 19/11.
- **F2092** (CI/deploy) Nenhum step roda actionlint; afirmação continua sem prova em CI.
- **F3622** [dono] (Processo/docs) Acesso à máquina local do dono para checar repo-maintenance.timer.
- **L2381** [dono] (Tela/front) E2E_TEST_EMAIL/PASSWORD
- **L2382** [dono] (Processo/docs) Copilot Code Review App

### Regressão (voltou a quebrar) (1)

- **E001** [critica] (Banco) A migration de crons de customer success (#973) recriou trigger_internal_edge_job com net.http_post direto e allowlist menor, aplicada depois da #967 (post_internal_edge_job com retry): 17 crons falham com internal_edge_job_not_allowed (supply/credit dispatch…

### Descomissionar (Bitrix24 sai) (3)

- **F2019** (Tela/front) A suíte scripts/ci/\*.unit.mjs está vermelha na main: inventario/estado/rotas.json desatualizou de novo (rota /bitrix24). Falta rodar node scripts/inventario/gerar-rotas.mjs, commitar e fazer o gate pegar o desvio em todo PR, não só quando mudam os paths filtr…
- **F5375** (Tela/front) Testes para webauthn, external-db-bridge, receive-quote-webhook, twilio-_, elevenlabs-_, bitrix24-oauth.
- **L2472** (Banco) Alerta de cron só olha cron.job_run_details: falhas reais da edge function ficam invisíveis

## Integrações e webhooks

### Pela metade (existe, falta ligar) (31)

- **N041** [media] (Banco) Popular webhook_allowed_domains (ou UI de cadastro); hoje bloqueia todo host
- **CI-26** [dono] (Banco) persist-credentials: false em todos os checkouts
- **CI-27** [dono] (Banco) Remover actions: write desnecessário e permissions mínimas por job
- **CI-28** (Banco) Interpolação ${{ github.event_name }} dentro de run:
- **F2180** (Banco) Guardar só o hash do token (hoje a coluna token é texto puro) e mostrar o token uma única vez. O deploy do ranking-api já foi resolvido.
- **F2205** (Tela/front) Publicar um openapi.yaml real. O ranking-api, que valida api_tokens, já está deployado.
- **F2219** (Processo/docs) Documentar a proteção alternativa de todas as 27 functions com verify_jwt=false. docs/API.md só marca 17 como 'verify_jwt off'.
- **F2257** (Banco) Só o teste live de receive-quote-sync no CI, que segue excluído. O deploy e o cron já estão resolvidos.
- **F2259** (Banco) twilio-\* e whatsapp-inbound-webhook já estão deployadas. Falta um cron para helpdesk-sync (hoje só roda pelo botão HelpdeskConnectorPanel) e a revisão da documentação sobre SendGrid.
- **F2276** (Banco) No Win/Loss já está tudo deployado. Falta DLQ e retry no dispatch-webhook genérico, que hoje só manda test.ping.
- **F2277** (CI/deploy) workflow-executor já está deployada e executa as ações (#850). Falta unificar os 3 builders (/workflows, /workflow-builder, /automacoes).
- **F2286** (Banco) Os crons 37 e 42 já rodam com as functions deployadas. Falta alerta para circuit_breaker_events (nenhum cron, trigger ou function alerta).
- **F2291** (Banco) Retry com backoff ou fila de reentrega para webhook_deliveries com success=false.
- **F2293** (Banco) Disparar dispatch-webhook a partir de eventos reais de venda/cotação.
- **F2294** (Banco) Gatilhos de negócio (sale.created, quote.won etc.) que invoquem dispatch-webhook.
- **F2305** (Tela/front) Validação de schema no body das ~75 edge functions restantes.
- **F3709** (Banco) O painel do /admin lê quote_sync_logs, que tem 0 linhas: nenhum parceiro chama o receive-quote-webhook. O fluxo real grava em quote_sync_inbound_log. Apontar o painel para essa tabela ou remover a duplicata.
- **F3732** (Edge function) Adotar getUserClient (ou cron/internal-service-auth) nas ~56 functions restantes; 16 sem nenhum helper de auth reconhecível.
- **F5405** (Banco) Assinar o realtime de automation_runs ou usar refetchInterval.
- **F5409** (Tela/front) Juntar as duas telas de feature flags numa só e remover ou redirecionar a duplicata.
- **F5420** (Banco) Ligar eventos reais do sistema ao dispatch-webhook e criar o reprocessamento com backoff.
- **F5421** (Banco) Criar um disparador automático (trigger ou cron). As ações já foram implementadas.
- **F5433** (Banco) Disparador automático (trigger/cron) para os gatilhos; ações já foram implementadas.
- **F5440** (Banco) Coluna updated_at + trigger em public.api_tokens.
- **F5460** (Edge function) Emissor que, ao abrir proposta/clicar em preço, busque automation_workflows ativos e chame execute-workflow.
- **F5461** (Tela/front) Produtor ativo: receive-quote-webhook já deployada mas nunca usada; nenhum formulário preenche external_reference.
- **F5467** (Tela/front) Leitor da trilha (lista no DeadLetterIngestPanel) ou doc declarando tabela só de auditoria.
- **F5470** (Banco) test-integration-connection já está deployada; falta cron de health check periódico.
- **F5473** (Tela/front) Uso real do mapa (receive-quote-webhook deployada mas sem tráfego) e UI admin para revisar mapeamentos.
- **F5478** (Banco) Produtor por evento de negócio que acione dispatch-webhook (histórico de entregas já existe na UI).
- **F5483** (Tela/front) Disparo por evento de negócio (ver F5478) e corrigir ER/dicionário (user_id → created_by).

### Planejado e não iniciado (30)

- **E028** [media] [dono] (Tela/front) Assinaturas de webhook Win/Loss: listagem faz select('\*') (segredo vai para o navegador) e a criação pela tela não grava secret → entregas sem assinatura [depende do dono]
- **E029** [media] [dono] (Banco) webhook_allowed_domains (allowlist fail-closed das entregas de webhook) continua vazia e sem tela: entrega de webhook a domínio de cliente só liga por SQL manual [depende do dono]
- **E030** [baixa] [dono] (Banco) Dois crons de retenção da deduplicação de webhook com janelas diferentes (30 dias e função de 90) [depende do dono]
- **CI-23** [dono] (CI/deploy) sha_pinning_required=true no repositório
- **CI-25** [dono] (CI/deploy) actionlint + zizmor em PR/pre-commit
- **CI-29** [dono] (CI/deploy) CodeQL analisando a linguagem 'actions' (os próprios workflows)
- **CI-30** [dono] (CI/deploy) CodeQL separar security-extended (bloqueante) de quality + regra code_scanning no ruleset
- **CI-33** [dono] (Processo/docs) Secret scanning non-provider patterns + validity checks
- **CI-36** (CI/deploy) npm audit de devDeps (nível critical) além de prod
- **F2185** (Banco) Criar a tabela api_usage, registrar cada request no ranking-api e montar o painel.
- **F2189** (Processo/docs) Publicar um openapi.json próprio e gerar o SDK.
- **F2200** (Processo/docs) Criar em docs/API.md a seção com a chave de idempotência de cada edge function pública.
- **F2245** (Banco) Habilitar pg_graphql (ou outro endpoint GraphQL) e documentar.
- **F2258** [dono] (Edge function) Tudo: conector ERP, credenciais, mapeamento, cron e UI.
- **F2260** (Edge function) Tudo: marketplace, Zapier/Make e ERP.
- **F2261** (Processo/docs) Tudo: nenhum dos conectores existe.
- **F2270** (Edge function) Tudo: OAuth Google/Microsoft, sync de e-mail e calendário, tabelas e UI.
- **F2274** (Edge function) Tudo: OAuth e sync de e-mail e calendário.
- **F2275** (Tela/front) App Zapier/Make e o dispatch de eventos de negócio reais. dispatch-webhook só envia test.ping.
- **F2278** (Processo/docs) Tudo: SDKs JS/Python/Ruby e a publicação deles.
- **F2280** (Banco) Tabela api_request_logs com RLS e tela de métricas por token e endpoint. ranking-api já está deployada.
- **F2296** (Banco) Tabela api_request_logs e tela de analytics por token/endpoint.
- **F2298** (Tela/front) Documento de threat model (STRIDE) por endpoint externo.
- **F2311** (CI/deploy) Extrair a resolução login→salespeople.id para função testável e cobrir com teste.
- **F2313** (CI/deploy) Job de CI rodando scripts/gen-api-catalog.mjs + git diff --exit-code docs/API.md; regenerar API.md.
- **F3717** (Banco) Criar uma RPC transacional única (status + engajamento + dedupe) e usá-la nos webhooks.
- **F5424** (CI/deploy) Renomear uma das definições, por exemplo para useCreateApprovalWorkflow.
- **F5425** (CI/deploy) Unificar ou renomear um dos hooks useExecuteWorkflow (dois motores: execute-workflow e workflow-executor).
- **F5426** (Tela/front) Renomear um deles, por exemplo para useWinlossWebhookDeliveries.
- **F5458** (Edge function) Documento de threat model dos endpoints externos (webhook-auth, oauth-state, cron-request-auth, rate-limit).

### Iniciado e abandonado (12)

- **N034** [baixa] (Tela/front) Componente Bitrix24Tab (110 linhas) não é importado por nenhum arquivo. Como o Bitrix24 sai do ecossistema, remover junto com o restante do descomissionamento.
- **F2196** (Edge function) Criar um código que grave ou leia o bucket report-exports, ou documentar a descontinuação e remover o bucket.
- **F2233** (Tela/front) Nenhum sistema externo consome a bridge; o único chamador é o botão de teste do admin.
- **F5431** (Edge function) Executor das regras de workflow_rules (trigger/cron/edge) ou migrar /automacoes para outro motor.
- **F5449** (Edge function) Job/edge + cron que crie e atualize integration_autotest_jobs; coluna updated_at.
- **F5463** (Banco) Preencher external_name no auto-map ou registrar decisão de deprecar.
- **F5464** (Banco) Gravar updated_by = auth.uid() (hook ou trigger) ou decidir remover a coluna.
- **F5468** (Edge function) Edge function + cron de autoteste que grave em integration_autotest_jobs.
- **F5474** (Edge function) Linha singleton (seed/upsert) e job agendado que use interval_minutes e failure_window_minutes.
- **F5479** (Banco) Criar produtor/consumidor ou decidir drop; reconciliar COMMENT deny-all com a policy ALL existente.
- **F5481** [dono] (Banco) Executar drop com snapshot _tomb_ (aval do dono, irreversível) ou registrar decisão de manter.
- **F5482** (Tela/front) Decidir drop/manter (doc diz 'Manter (planejada)' sem produtor) e corrigir DATA_DICTIONARY.md:6652 (webhook_event_id inexistente).

### Implementado com falha (11)

- **N087** [baixa] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **F2226** (CI/deploy) Criar um sync automático real que commite o GRAPH_REPORT, ou corrigir docs/agentes/contexto-gerado.md:23, que promete auto-sync N8N em 15 min.
- **F2262** (Tela/front) A api_key do N8N vai em texto puro no config jsonb. O teste chama /healthz, que não valida a chave. Não há chamada real do CRM ao N8N.
- **F2282** (Edge function) Criar um executor para workflow_rules ou remover a tela. Há 23 regras gravadas em produção que nunca rodam.
- **F2287** (Banco) O cron 264 (winloss-webhook-dispatcher-5min) chama o dispatcher sem payload: dá 400 a cada 5 min e o pg_cron registra 'succeeded'. Precisa removê-lo (o drain 127 já alimenta o dispatcher) ou fazê-lo mandar o event. O fluxo sales→outbox→drain→dispatcher nunca …
- **F5422** (Tela/front) Devolver ao cliente um erro genérico e deixar o detalhe só no log. O uso real ainda não existe (query_telemetry=0).
- **F5459** (Processo/docs) Redeployar ranking-api com verify_jwt=false (fix #956 em config.toml ainda não chegou à produção) e ter consumidor real.
- **F5462** (Tela/front) Alinhar status de logInbound ao CHECK (ou ampliar CHECK), gravar not_found e checar o error do insert.
- **F5465** (CI/deploy) behavioral-analysis: usar status válido e workflow_id real (ou outra tabela) e tratar o error do insert.
- **F5472** (Processo/docs) Redeploy de ranking-api com verify_jwt=false para tokens externos funcionarem; tabela ainda vazia.
- **L2466** (Tela/front) Cron winloss-webhook-dispatcher-5min chama o dispatcher sem evento → 400 em toda execução

### Parado ou bloqueado (7)

- **F2216** [dono] (Processo/docs) Fluxo real não funciona: todo POST em receive-quote-sync volta 401 e nenhum sync foi gravado. Conferir/alinhar QUOTE_SYNC_WEBHOOK_SECRET/PROMOGIFTS_WEBHOOK_SECRET com o emissor; listagem de secrets não verificável nesta sessão.
- **F2218** [dono] (Tela/front) Cadastrar V4_CALLBACK_URL e V4_CALLBACK_API_KEY (credencial do parceiro V4).
- **F2246** [dono] (Tela/front) Twilio e elevenlabs-stt já estão deployadas. Falta cadastrar credenciais Twilio (channel_credentials está vazio) e decidir o provedor de assinatura digital, que segue desabilitada.
- **F2253** [dono] (Processo/docs) test-integration-connection já está deployada. Falta cadastrar uma conexão com um Supabase externo real (credenciais) e registrar uma chamada bem-sucedida.
- **F2264** [dono] (Tela/front) Marcar P080 no checklist. Faltam credenciais Twilio e a decisão sobre o provedor de assinatura digital. Twilio e elevenlabs-stt já estão deployadas.
- **F2265** [dono] (Tela/front) As duas funções estão deployadas, mas a sincronização de cotações nunca deu certo. receive-quote-sync recusa todo POST (401 HMAC ou 405) e receive-quote-webhook não recebe nenhum POST. Falta alinhar QUOTE_SYNC_WEBHOOK_SECRET/API_KEY e o método/URL com o siste…
- **L2440** [dono] (Edge function) PR #967 aberta: webhooks de saída com produtor real (fila webhook_outbox), resgate da #884

### Não verificável (6)

- **F2188** (Tela/front) Confirmar no painel Supabase Secrets se ALERT_FROM_EMAIL está definido. A API /secrets respondeu 'No access token provided'.
- **F2211** (Tela/front) A rajada de 503 acabou porque o código tornou o Slack opcional. Ainda falta confirmar no painel se SLACK_WEBHOOK_URL existe.
- **F2215** (Edge function) Confirmar os secrets EXTERNAL*SUPABASE*\* no painel. Hoje só o external-db-bridge os lê, e query_telemetry tem 0 linhas (sem uso real).
- **F2217** (Edge function) Listar os secrets SLACK\_\* no painel. Hoje 6 arquivos leem esses secrets (o doc diz 3).
- **F2234** [dono] (Tela/front) Conferir no painel se EVOLUTION*\*, N8N_API_KEY e VAPID*\* estão cadastrados. As functions de push já estão deployadas.
- **F6322** [dono] (Tela/front) Confirmar SLACK_ALERT_WEBHOOK_URL e SLACK_WEBHOOK_URL e uma notificação real.

### Regressão (voltou a quebrar) (1)

- **E054** [media] (Edge function) Reenvio do webhook genérico foi entregue por fora (#967: outbox com backoff e dead após 5 tentativas), mas o cron webhook-outbox-drain-5min falha desde 05/12 com internal_edge_job_not_allowed — nada é drenado

### Descomissionar (Bitrix24 sai) (25)

- **N086** [baixa] [dono] (Edge function) Ramo de teste do Bitrix24 chama bitrix24-oauth com anon key — sai junto com o Bitrix [secrets: EXTERNAL_SUPABASE_ANON_KEY]
- **F2199** [dono] (Banco) O dono precisa cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET (credencial do Bitrix24) ou desligar o cron bitrix24-sync-hourly.
- **F2208** [dono] (Processo/docs) Cadastrar o secret BITRIX24_CLIENT_ID (credencial do app Bitrix24 do dono).
- **F2209** [dono] (Processo/docs) Cadastrar o secret BITRIX24_CLIENT_SECRET.
- **F2210** [dono] (Banco) Cadastrar o secret BITRIX24_DOMAIN.
- **F2214** [dono] (Processo/docs) Cadastrar BITRIX24_CLIENT_ID/SECRET/DOMAIN. Os dois leitores não rodam sem eles.
- **F2227** [dono] (Tela/front) Só o OAuth Bitrix24: cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET e autorizar o app para gravar tokens. whatsapp-inbound-webhook e send-push-notification já estão deployadas.
- **F2228** [dono] (Banco) Faltam os secrets BITRIX24\_\* e a autorização OAuth (tokens em portfolio_settings); também falta algum log com status success.
- **F2230** (Edge function) PKCE (code_verifier/code_challenge) no bitrix24-oauth. O state assinado já existe.
- **F2232** [dono] (Processo/docs) Credenciais Bitrix24 em produção para a sync preencher bitrix_id.
- **F2237** [dono] (Processo/docs) Secrets BITRIX24\_\* e um token persistido e renovado.
- **F2247** [dono] (Banco) Credenciais Bitrix24 em produção e uma sync bem-sucedida.
- **F2249** [dono] (Tela/front) Credenciais Bitrix24 para o OAuth fechar; opcionalmente uma entrada no menu lateral.
- **F2250** [dono] (Processo/docs) Secrets BITRIX24\_\* e logs com status de sucesso.
- **F2251** [dono] (Processo/docs) Secret configurado e uma chamada real bem-sucedida ao Bitrix24.
- **F2290** (Banco) Ação de retry/reprocesso em bitrix24-sync lendo bitrix24_sync_logs com erro, botão no histórico e/ou cron de reprocesso.
- **F2304** (Tela/front) Guardar tokens Bitrix24 em Vault/pgcrypto e ler por função segura em bitrix24-oauth/sync.
- **F3716** (Edge function) Criar uma edge function de webhook de entrada do Bitrix24 (eventos ONCRM\*) que valide o application_token. Depende das credenciais do Bitrix24 para operar.
- **F3730** (Tela/front) Expor o erro real do status (hoje vira 'desconectado' em silêncio); entrada no menu lateral.
- **F5427** (Tela/front) Guardar o interval e o timeout em useRef e limpar no cleanup de um useEffect.
- **F5437** (Banco) Policy USING(true) já removida; falta cifrar tokens Bitrix24 (Vault/pgcrypto) e teste por persona.
- **F6321** [dono] (Banco) Cadastrar os secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET. Confirmado que continuam ausentes.
- **L2377** [dono] (Processo/docs) Secrets BITRIX24_DOMAIN/CLIENT_ID/CLIENT_SECRET
- **L2448** (Tela/front) PR #904 largada: Bitrix24 grava o token renovado sem conferir o resultado
- **L2467** [dono] (Processo/docs) bitrix24-sync falha 100% por secret BITRIX24_DOMAIN ausente

## Outros

### Pela metade (existe, falta ligar) (8)

- **E057** [baixa] [dono] (CI/deploy) continue-on-error saiu do job mas continua no step do release-please: falha da automação de release segue sem alarme [depende do dono]
- **E068** [baixa] (Tela/front) Dos 101 consumidores que engoliam erro de leitura, ~31 seguem sem isError na desestruturação (heurística por arquivo:linha); 3 dos 17 de dinheiro: DealPreviewCard, ChurnHistoryChart e AdminQuoteSyncInboundPage:55. O onError global só registra, sem avisar o us…
- **E069** [baixa] (Tela/front) As 24 chamadas listadas foram protegidas (#727-#729), mas restam exclusões com confirm() nativo fora da lista (excluir temporada da corrida, temporadas competitivas, consultas, reprocessar todos os callbacks)
- **F2314** (Banco) Atualizar docs/ARCHITECTURE.md:13,36,96 para 749 migrations e 176 edge functions (ou datar como snapshot e apontar para inventario/estado).
- **F2322** (Edge function) Regenerar docs/GAPS_CLASSE_MUNDIAL.md:282 e atualizar FUNCIONALIDADES_COMPLETAS.md:12-16 (185 rotas, 176 EF; remover 'plano limita a 100 deployadas', falso no plano Pro).
- **F2323** (Processo/docs) Remover o telefone fictício de docs/SECURITY.md:134.
- **F2331** (Tela/front) Corrigir docs/FEATURE_SUMMARY.md:88-89 (feature flags e A/B testing existem).
- **F2336** (Processo/docs) Carimbar também docs/estado/README.md como histórico, com ponteiro para inventario/estado e IDENTIDADE_BANCO.

### Planejado e não iniciado (19)

- **E014** [media] [dono] (Tela/front) Aprovação comercial marca 'approved' mesmo se a escrita da mudança (sales_goals/race_scoring_rules/salesperson_commission_configs) falhar: os três awaits não checam error [depende do dono]
- **E036** [media] [dono] (Tela/front) Importação de CSV ainda faz split(delimiter) ingênuo: campo entre aspas com vírgula desloca as colunas seguintes e grava dado errado no cliente [depende do dono]
- **E020** [baixa] [dono] (Tela/front) Markup médio ainda é média aritmética de percentuais, não ponderada pela receita: venda de R$200 com 300% pesa igual a uma de R$20 mil com 10% [depende do dono]
- **E033** [baixa] [dono] (Tela/front) /vendedor/:id continua só autenticado (sem papel) e o id da URL vai cru para filtros .or() do PostgREST; o painel financeiro de qualquer vendedor depende só da RLS [depende do dono]
- **E049** [baixa] [dono] (Banco) Hooks de BI, closer/vendedor e cliente seguem trazendo sales inteira para agregar no navegador, sem RPC de agregação [depende do dono]
- **E051** [baixa] (Processo/docs) Painéis seguem assinando várias tabelas e refazendo a consulta inteira a cada evento (NÃO VERIFICADO painel a painel nesta sessão)
- **E062** [baixa] (Processo/docs) Verificação consolidada de fechamento das ondas nunca feita: as quatro seções do progresso dizem 'não executada' e a tabela de Medições está toda vazia; o checklist está desatualizado (vários [ ] já feitos por fora, [A] já mergeados)
- **E063** [baixa] [dono] (Banco) enforce_status_transition continua liberando escrita de service_role/cron sem validar transição (escritas de sistema fora da máquina de estados) [depende do dono]
- **E065** [baixa] [dono] (Processo/docs) Bucket avatars continua público; decisão do dono pendente [depende do dono]
- **F2316** (Processo/docs) Fazer o lote de auditoria em nível de arquivo dos 28 domínios de componentes (portfolio, shared, navigation, closer, conversation-intelligence, icp, lead-routing, playbooks, skeletons...).
- **F2318** (Tela/front) Corrigir docs/GAPS_CLASSE_MUNDIAL.md:254 (Conversation Intelligence existe) e anotar :261 Data Enrichment como stub 503 (enrich-lead).
- **F2319** (Tela/front) Reclassificar /auth e /reset-password e ajustar a contagem de 🟨 da seção 5 de docs/estado/01_FRONTEND_ROTAS.md (ou carimbar o doc como histórico).
- **F2320** (Tela/front) Propagar os totais 451/260/44 para docs/estado/README.md (ou carimbar o README como histórico).
- **F2321** (Tela/front) Recontar (185 path= em AppRoutes, 176 EF) ou marcar a tabela de docs/estado/README.md:9-23 como snapshot de 2026-08-16.
- **F2324** (Processo/docs) Preencher o contato real do Lead Dev em docs/RUNBOOK.md:175 (dado a ser informado pelo dono).
- **F2332** (Processo/docs) Corrigir base 38→39 (ou as linhas) em docs/estado/05_DOMINIO_GAMIFICACAO_RACE.md:274-281, ou carimbar o doc como histórico.
- **F2337** (Tela/front) Reclassificar na tabela as rotas 🟦 falso positivo e recalcular a seção 5 de 01_FRONTEND_ROTAS.md (ou carimbar como histórico).
- **F2338** (Processo/docs) Mover para docs/history/ (com cabeçalho de histórico) os relatórios que declaram 10/10, 97,6% ou produção.
- **F2339** (Processo/docs) Criar docs/contexto/regras/manual/regras.md a partir do TEMPLATE; pode reaproveitar docs/pendencias/\_regras-de-negocio.md (regras extraídas do código).

### Iniciado e abandonado (1)

- **F2327** (Tela/front) Carimbar como histórico AUDIT_REPORT.md, auditoria_enterprise_v5.md, BACKEND_ANALYSIS_REPORT.md e RELATORIO_FALHAS.md; remover citação a src/test/test-utils.tsx em DOCUMENTACAO_SISTEMA.md:1575.

### Implementado com falha (1)

- **F2334** (Banco) Corrigir IDENTIDADE_BANCO_2026-09-13.md:75 (o host traz ref Supabase) e decidir se o host sai de ALLOWED_ORIGINS no exemplo de supabase/functions/README.md:107.

### Parado ou bloqueado (5)

- **F2329** (Processo/docs) Produzir ata go/no-go e backlog residual após P0/P1 fechados, CI verde, restore testado; decisão do dono.
- **F2330** [dono] (Processo/docs) Montar o lote de remoção (evidência, impacto, rollback, backup por item) e registrar aprovação/rejeição nominal do dono.
- **L2450** [dono] (Processo/docs) PR #784 (Dependabot leaflet.markercluster 2.0.0) parada há 4 dias com check bloqueado
- **L2451** [dono] (Processo/docs) PR #793 release-please 1.12.0 aberta desde 01/12
- **L2455** (Banco) Cadeia de engajamento nunca alimentada (scores e perfil de horário de envio vazios)

## Pipeline e leads

### Pela metade (existe, falta ligar) (39)

- **N025** [baixa] (Tela/front) Botão 'Atendido' nos alertas de churn de lead só some com o item em estado local e mostra toast 'marcado como atendido'; nada é gravado e o alerta volta ao recarregar.
- **F2357** (Tela/front) Botão 'Novo Lead' ainda só navega para /vendas sem abrir o formulário de nova venda/lead.
- **F2361** (Banco) UI admin de CRUD de pipeline_stages; pipeline padrão segue hardcoded.
- **F2372** (Banco) Assinar postgres_changes de sales no Pipeline invalidando ['pipeline-deals'].
- **F2389** (Banco) Passar o lead ao MQLQualificationForm, gravar BANT em mql_qualifications e adotar status MQL/SQL.
- **F2390** (Banco) O cron chama a edge sem body, então notifyEmail fica vazio e o e-mail nunca sai. Nada é gravado (só email_logs, quando há envio), logo cada execução não tem efeito. Falta: tirar o destinatário de app_config ou gravar as violações numa tabela/notificação, e fa…
- **F3740** (Banco) filter_state não avaliável (sem UF no cliente) e filter_products sem mapeamento; role/job_titles já aplicados.
- **F3741** (Banco) Cron existe, mas stage_velocity_baselines=0 → job roda sem gerar alerta até recompute-stage-baselines-weekly (seg 04:20) rodar.
- **F3742** (Banco) Deploy resolvido; falta cron.schedule para lead-scoring (e incluí-la na allowlist de trigger_internal_edge_job).
- **F3744** (Banco) Edges deployadas e cron criado, mas tabelas do comitê seguem vazias; confirmar 1ª execução do job.
- **F3747** (Banco) Ligar o botão: CriticalDealsTable.tsx:204 não passa latestRecordingId ao BuyingCommitteeCard, então 'Extrair da última call' (BuyingCommitteeCard.tsx:149) nunca aparece. Sem uso real: 0 linhas ai_extracted e 0 call_recordings com transcrição.
- **F3748** (Banco) Deploy e chamador resolvidos; falta score por conta (account_scores não existe) e agendamento.
- **F3751** (Banco) Trigger ligado, mas sem regras cadastradas toda venda falha em silêncio (WARNING); filter_state não avaliável.
- **F3754** (Banco) filter_role mapeado; filter_state segue sem mapeamento pois não há UF no cliente (precisa coluna de UF).
- **F3763** (Banco) Ler estágios/probabilidades de pipeline_stages (7 linhas no banco) em vez do PIPELINE_STAGES fixo e paginar a query de sales.
- **F3765** (Banco) Página /gatilhos-inatividade ainda lista a constante INACTIVITY_RULES em vez das regras de stage_inactivity_rules.
- **F5489** (Banco) Cadastrar playbooks reais; CRUD já existe (rota /playbooks) mas tabelas seguem vazias, modal do DealCard sem conteúdo.
- **F5490** (Banco) Tabelas do comitê, stage_bottleneck_insights, deal_velocity_alerts e win_loss_insights seguem vazias; crons recém-criados ainda não produziram dado.
- **F5493** (Banco) Nenhum cron agenda lead-scoring; score só recalcula quando a tela chama.
- **F5495** (Tela/front) Kanban padrão ainda usa PIPELINE_STAGES hardcoded em vez de pipeline_stages.
- **F5509** (Banco) deal_probability_scores segue 0; produtor é calibrate-win-probability (cron semanal ainda sem execução); deal-probability em si não persiste.
- **F5510** (Banco) detect-at-risk-deals não grava em deal_risk_signals; nenhum produtor da tabela.
- **F5511** (Banco) Persistência implementada, mas sem baselines nenhum alerta é gerado; aguardar/forçar recompute-stage-baselines.
- **F5513** (Banco) Código já faz upsert e é chamado, mas nunca gravou: verificar logs da edge (falha no upsert ou sem uso).
- **F5527** (Tela/front) Unificar ou renomear uma das duas definições de useAccountContacts.
- **F5529** (Tela/front) Unificar ou renomear useStageBottlenecks.
- **F5535** (Banco) Activities já paginadas; falta paginar/limitar a query de sales (957 linhas, estoura 1000 em breve) ou trocar por RPC/view.
- **F5537** (Banco) Remover o N+1 de useSalespersonPerformance (2 queries por vendedor) via agregação/RPC.
- **F5543** (Banco) CRUD de lead_source_configs (orçamento por fonte) para ROI/custo por lead terem dado real.
- **F5544** (Banco) Exibir na página as regras reais de stage_inactivity_rules (o menu para /admin/regras-inatividade já existe).
- **F5546** [dono] (Banco) O código está ligado (CRUD na UI e trigger ativo), mas falta cadastrar regras reais. Com 0 regras, nenhum lead é atribuído: lead_assignments continua com 0 linhas.
- **F5547** (CI/deploy) Erro da edge lead-scoring ainda é engolido em silêncio (cai no score local sem aviso).
- **F5549** (Banco) Nada gera sla_violations sozinho. A edge check-lead-sla, chamada pelo cron, não lê sla_policies nem grava sla_violations. Só o botão manual de scan chama a RPC check_sla_violations. Falta um cron que chame essa RPC.
- **F5551** (Banco) Policy de INSERT restrita a service_role/RPC e coluna updated_at (ou exceção registrada).
- **F5555** (Tela/front) O botão 'Extrair da última call' só aparece quando o card recebe latestRecordingId. O único lugar que usa o card (CriticalDealsTable:204) não passa esse valor, então o botão nunca aparece e last_interaction_at nunca é gravado.
- **F5561** (Banco) UNIQUE(sale_id) ainda ausente; fluxo já ligado (trigger) mas 0 atribuições porque não há regra.
- **F5576** (Banco) UI/hook para cadastrar orçamento mensal por fonte (insert/update) e policy de escrita.
- **F5578** (Banco) CRUD de etapas de pipeline na UI (policies de escrita já existem).
- **F5579** (Banco) CRUD de pipelines na UI.

### Planejado e não iniciado (25)

- **F2358** (Tela/front) Criar seleção múltipla + ação de transferência em massa de leads entre vendedores (RPC + UI).
- **F2364** (Processo/docs) Criar do zero lead magnets: tabela, landing gated, upload de asset e tracking de download.
- **F2365** (Tela/front) Modal de transferência em massa com preview de carga resultante por vendedor.
- **F2368** (Banco) Decidir e implementar o status da carteira após reatribuição; hoje segue 'inactive' e é reatribuída de novo após min_days.
- **F2369** (Banco) Criar a regra 'Top Performer Premium' com filter_min_value; tabela segue vazia e o trigger de roteamento nunca casa regra.
- **F2370** (Tela/front) Reescrever runbook com os nomes reais de log.
- **F2378** (Edge function) Extensão/integração de captura do LinkedIn.
- **F2384** (Edge function) Tabela de touchpoints, cálculo multi-touch e tela.
- **F2386** (Edge function) Script de tracking com consentimento + endpoint público gravando em website_visitor_logs.
- **F2388** (Banco) Idem F2386: coletor com consentimento e endpoint público.
- **F2398** (Edge function) Forms builder, tabela de submissões e roteamento automático.
- **F2399** (Tela/front) Formulários públicos de captura.
- **F2400** (Edge function) Rotas públicas de forms/landing com RLS anon e anti-spam.
- **F2401** (Edge function) Construtor de landing pages inteiro: tabela com RLS, editor, rota pública, publicação.
- **F2403** (Tela/front) Inbox dedicada 'Deals Esquecidos' com ações em massa; hoje só o botão de gerar follow-up em Tarefas.
- **F2404** (Edge function) Construtor de formulário público + landing com roteamento (tabelas forms/submissions, rota pública, edge de captura ligada a auto_assign_lead).
- **F2410** (Processo/docs) Suíte SQL reproduzindo os 8 cenários de roteamento (idempotência, concorrência, negação anon).
- **F2411** (Tela/front) E2E isolados (mocks) para roteamento/portfólio, passkeys e estados vazio/erro/detalhe de pedidos.
- **F2412** (Banco) Teste de carga de automações sobre 50+ leads simultâneos.
- **F3761** (Tela/front) Corrigir docs/DOCUMENTACAO_SISTEMA.md, que ainda lista o hook inexistente useDeals.ts.
- **F3766** [dono] (Edge function) Base pesquisável de empresas/contatos (tabela RLS, hook, tela) — exige fonte de dados externa paga.
- **F5503** (Tela/front) Modal/ação de transferência em massa com preview de carga.
- **F5556** (Banco) Corrigir docs/DATA_DICTIONARY.md:6244 para FK → territories(id).
- **F5580** (Banco) Migration com UNIQUE(sale_id) em lead_assignments (tabela vazia, sem dedup necessário).
- **L2368** [dono] (Processo/docs) UF do cliente para roteamento

### Iniciado e abandonado (17)

- **N047** [baixa] (Banco) Dois históricos de estágio paralelos (deal_stage_history e deal_stage_transitions, 1429 linhas cada); escolher um e deprecar o outro
- **F2363** (Edge function) Produtor (landing/webhook/edge) que grave em website_visitor_logs.
- **F2376** [dono] (Banco) Fonte externa de intent/news + edge com cron gravando em buying_signals + UI por conta.
- **F2396** (Edge function) Coletor e endpoint com consentimento; hoje só existe a tabela com colunas LGPD.
- **F3752** (Banco) Função SQL sem chamador; substituída pela edge calculate-deal-health sem registro formal nem drop.
- **F3753** (Edge function) private.calculate_deal_risk_score segue sem chamador; ligar ou dropar.
- **F3755** (Edge function) Dar um chamador real a calculate_deal_health_score ou dropá-la (duplica calculate_deal_health e a edge calculate-deal-health).
- **F3756** (Banco) Dar um chamador real a update_lead_score ou dropá-la.
- **F5514** (Edge function) Função calculate_lead_distribution continua sem chamador; ligar ou dropar.
- **F5516** (Edge function) private.enrich_lead_data segue sem chamador; ligar ou dropar.
- **F5554** (Banco) Gravar auth.uid() em transitioned_by no trigger/RPC ou deprecar a coluna.
- **F5557** (Banco) Fluxo que grave lead_status/mql_qualified_at/qualification_score em activities e UI que mostre, ou deprecar; valores atuais são seed.
- **F5558** (Edge function) Escritor e leitor de deal_risk_signals, ou remover a tabela.
- **F5560** (Banco) Persistir enriquecimento em enriched_company_intelligence e exibir, ou remover a tabela.
- **F5566** (Banco) MQLQualificationForm gravar em mql_qualifications ou aplicar o drop.
- **F5577** (Banco) Gatilho (cron/botão) para analyze-pipeline-coverage e tela que leia as recomendações.
- **F5581** (Banco) Agendar analyze-pipeline-coverage e criar hook/página que leia v_pipeline_coverage_summary.

### Implementado com falha (14)

- **N021** [media] (Tela/front) Widget 'Funil de Pipeline' do dashboard conta won/closed/cancelled como etapas do pipeline aberto (filtro NOT IN (completed,lost)), ordena por quantidade e, sem isError, mostra 'Pipeline limpo' em falha.
- **N022** [media] (Tela/front) SLA de deals usa tabela fixa no front que inclui 'won' (168h) e 'lost' (240h): negócio ganho/perdido vira 'SLA estourado' após 7/10 dias; filtro só exclui 'closed'. Também ignora sla_policies (usada por /sla-tracking). Ler sla_policies e excluir status finais.
- **N012** [baixa] (Tela/front) Avatar do closer no card do deal é gerado pelo DiceBear a partir do id e o tooltip diz 'Closer: Responsável Direto (Carga 85%)' fixo; não mostra nome nem carga real do closer.
- **N018** [baixa] (Tela/front) No detalhe do lead scoring com score do servidor, cada fator (labels) exibe barra Progress fixa em 70, sem relação com o valor do fator.
- **F2371** (Tela/front) Corrigir total_score→score em predictive-intelligence e parar de engolir erro do lead-scoring; deploy já feito.
- **F2387** (Banco) Cron agendado mas a edge exige JWT de admin e rejeita o Bearer anon do cron (401); aceitar X-Cron-Secret. Alinhar limiar (default 14 vs doc 5+).
- **F2395** (Banco) O cron diário vai receber 401: create-stagnant-tasks só aceita JWT de usuário admin; precisa aceitar o X-Cron-Secret.
- **F3764** (Tela/front) No desmarcar, conferir linhas afetadas (.select()/count) e avisar quando RLS bloqueia (etapa de outro usuário).
- **F3769** (Banco) Migration trocando calculated_at por computed_at em private.trigger_recalculate_deal_health.
- **F5492** (Banco) health_score do Follow-up continua fórmula local; deveria ler deal_health_scores (900 linhas). follow_up_settings vazio.
- **F5496** (Banco) DEFAULT_PIPELINE_ID não existe no banco; seletor inicia num id inexistente e o pipeline real fica no caminho dinâmico.
- **F5539** (CI/deploy) Implementar batch_recent em analyze-conversation (ou apontar a ação para outra function); generate-revenue-forecast já está deployada.
- **F5550** (Banco) Remover/restringir em produção a policy de UPDATE do vendedor (status só pela RPC) e corrigir o nome da policy DELETE no dicionário.
- **F5574** (Banco) callFeedbackService enviar created_by; TodaysCadenceTasks gravar client_id real (não sale_id) e checar error.

### Parado ou bloqueado (7)

- **F2375** [dono] (Edge function) Contratar/integrar fornecedor de base de empresas/LinkedIn.
- **F2377** [dono] (Edge function) Edge de verificação de e-mail com provedor externo e status no contato.
- **F2379** [dono] (Edge function) Contratar fornecedor (com base legal LGPD), trocar o 503 pela chamada real e gravar em enriched_company_intelligence.
- **F2380** [dono] (Edge function) Integração oficial LinkedIn Sales Navigator (contrato).
- **F2381** [dono] (Edge function) Fornecedor de people intelligence, tabela de mudança de cargo e alertas.
- **F2382** [dono] (Edge function) Edge com Twilio Lookup (custo por consulta) chamada ao salvar contato.
- **F2397** [dono] (Edge function) Coletor + provedor de reverse-IP para resolver empresa e popular website_visitor_logs.

### Descomissionar (Bitrix24 sai) (1)

- **F5545** (Banco) Descobrir por que bitrix24-sync não grava icp_data (cron roda 'succeeded') ou permitir criar icp_data na UI; ICP segue sem dados.

## SDR, cadências e e-mail

### Pela metade (existe, falta ligar) (19)

- **F2425** (Tela/front) Limite de rejeição continua só em localStorage do navegador; nenhuma tabela/config nem function de backend o lê.
- **F2450** (Processo/docs) Título do runbook ainda diz '(Resend / SendGrid)'; deixar explícito que SendGrid é só verificação de inbound.
- **F2471** (Processo/docs) Ainda não há envio real de send-transactional-email nem de email-bulk-send. O provedor funciona, mas o fluxo comercial nunca foi exercido.
- **F2486** (Banco) Criar um cron de recálculo do lead-scoring. Hoje ele só recalcula quando a tela é aberta.
- **F2495** (Banco) sequence-enroll está deployada, mas useEnrollContacts não tem chamador na UI: SequencesPage só importa useTriggerSequenceRunner. Não há botão ou fluxo para inscrever contatos. Falta ligar a UI; sequence_enrollments continua 0.
- **F2511** (Tela/front) Documentar que purpose='transactional' pula o filtro de opt-out por desenho. O código está certo.
- **F3774** (Tela/front) Tela geral de remetente/domínio com verificação DNS; hoje só email_from do churn e env BULK_EMAIL_FROM.
- **F3814** (Tela/front) Falta entrada no menu principal. O acesso é só pelo link interno em FollowUpHeader.
- **F3817** (Tela/front) Falta entrada de /follow-up no menu principal. O acesso é só pela busca semântica ou digitando a URL.
- **F3818** (Tela/front) Falta entrada no menu principal. O acesso é só pelo link dentro de /follow-up.
- **F5610** (Tela/front) Backend que retenha mensagens de passos needs_approval, fila lida do banco e ações aprovar/rejeitar.
- **F5617** (Tela/front) Fila de aprovação sem backend (ver F5610); tabelas de cadência ainda vazias.
- **F5619** (Tela/front) Widget de progresso de metas (activity_goals) no SDRDashboard.
- **F5629** (Tela/front) Painel de deliverability agregado por sequência.
- **F5686** (Banco) Falta incluir sdr_alert_history na publication supabase_realtime. A edge já foi deployada e grava, mas o hook nunca recebe o INSERT.
- **F5793** (Banco) Só falta corrigir docs/DATA_DICTIONARY.md:5557+, que ainda lista alert_type/actual_value (inexistentes) e '0 policies'.
- **F5795** (Banco) UI de inscrição que monte useEnrollContacts. A function sequence-enroll já está deployada.
- **F5796** (Banco) UI de inscrição (useEnrollContacts) para o runner ter o que executar. Os deploys já foram feitos.
- **F5797** (Banco) Botão/diálogo de inscrição usando useEnrollContacts.

### Planejado e não iniciado (37)

- **E037** [baixa] [dono] (Tela/front) Duas versões do funil de prospecção continuam coexistindo com recortes diferentes [depende do dono]
- **F2427** (Tela/front) Orquestração multi-contato por conta com pausa cruzada entre contatos da mesma conta.
- **F2428** (Tela/front) Segmentação de público por conta nas campanhas/sequences.
- **F2431** (Edge function) UI de configuração/verificação de domínio de envio (SPF/DKIM) em /admin/conexoes.
- **F2433** (Edge function) Guia de SPF/DKIM/DMARC e lógica de warm-up/limite diário.
- **F2437** (Banco) Tela de verificação DNS SPF/DKIM/DMARC e tabela sending_domains.
- **F2438** (Edge function) Tela em /admin/conexoes que oriente/valide SPF/DKIM/DMARC.
- **F2441** (Tela/front) Tela geral de remetente e domínio de e-mail com verificação.
- **F2444** (Processo/docs) Gravação/upload de vídeo com link rastreável, tabela, storage e UI.
- **F2445** (Processo/docs) Fluxo guiado com verificação automática via API Resend Domains em /admin/conexoes.
- **F2466** [dono] (Edge function) Tudo: OAuth Google/Microsoft, functions de sync e armazenamento de tokens.
- **F2480** (Processo/docs) Tudo: não existe rampa automática de volume (warm-up).
- **F2496** (Banco) Criar o gatilho evento de comportamento → workflow/enrollment automático. execute-workflow e workflow-executor só rodam por ação manual.
- **F2501** (Banco) Criar um processo agendado de reativação de leads frios. Hoje a reativação é manual em FollowUpInteligente.
- **F2503** (Tela/front) Implementar retry com backoff em send-transactional-email.
- **F2509** (Edge function) Construir o painel de entregabilidade por sequência: entregues, abertos, clicados, bounces e descadastros.
- **F2515** (Tela/front) Teste E2E: cria sequence, inscreve, invoca sequence-runner e confere sequence_step_executions/outbound_messages.
- **F2517** (Tela/front) Testes em components/multichannel, components/engagement e nos hooks de sequences/engagement/multichannel.
- **F2518** (Banco) Rodar e documentar o smoke de produção do motor de sequências.
- **F2519** (Banco) Migration com regra padrão em cadence_enrollment_rules e log persistente do caso 'sem regra'.
- **F5733** (Banco) created_at/updated_at NOT NULL DEFAULT now(), ou exceção append-only em SCHEMA_CONVENTIONS.
- **F5735** (Banco) created_at/updated_at NOT NULL, ou exceção append-only documentada.
- **F5736** (Banco) created_at/updated_at NOT NULL, ou exceção append-only documentada.
- **F5737** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (e created_at NOT NULL).
- **F5739** (Banco) created_at/updated_at SET NOT NULL e remover um dos dois triggers duplicados.
- **F5742** (Banco) updated_at, ou exceção append-only documentada.
- **F5744** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE.
- **F5746** (Banco) updated_at, ou exceção append-only documentada.
- **F5747** (Banco) created_at/updated_at SET NOT NULL, ou dropar a tabela morta (ver F5794).
- **F5748** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE (o perfil é recalculado via upsert).
- **F5750** (Banco) created_at/updated_at, ou exceção documentada.
- **F5751** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE.
- **F5752** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE.
- **F5753** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE.
- **F5754** (Banco) updated_at NOT NULL DEFAULT now() + trigger BEFORE UPDATE.
- **F5755** (Banco) updated_at NOT NULL DEFAULT now() + trigger, e created_at NOT NULL.
- **F5756** (Banco) updated_at, ou exceção de versões imutáveis documentada.

### Iniciado e abandonado (10)

- **F2434** (Edge function) UI que grave sdr_performance_settings e function de alerta que leia os limites.
- **F3797** (Edge function) private.assign_cadence_variant continua sem nenhum chamador. Falta ligá-la à matrícula com A/B ou removê-la.
- **F3799** (Edge function) bulk_update_deal_stages continua sem chamador. Falta ligá-la à ação em massa do pipeline ou removê-la.
- **F3800** (Edge function) get_bulk_job_summary continua sem chamador no BulkComposer ou em useBulkComposer.
- **F3820** (Banco) Ligar cadence_id (FK + uso em FollowUpTerritoryRules) ou removê-lo via migration.
- **F5584** (Banco) Ligar inscrição em cadência a private.assign_cadence_variant gravando cadence_ab_assignments.
- **F5695** (Tela/front) Backend de aprovação (reter ações com needs_approval + aprovar/rejeitar) ou remover a aba 'Fila de Aprovação' do CadenceTemplateManager.
- **F5696** (Tela/front) Fila de aprovação real (flag/tabela lida pelo runner + ações aprovar/rejeitar) ou remover o painel.
- **F5765** (Edge function) Executar o drop planejado em DEAD_TABLES.md:118, ou criar produtor e leitor.
- **F5794** (Banco) Migration de drop (planejada em DEAD_TABLES.md:135), ou uma tela/hook que use a tabela.

### Implementado com falha (18)

- **N074** [alta] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N075** [alta] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N004** [media] (Tela/front) Página Email Intelligence exibe funil fixo (Entregues 100%, Abertos 24.5%, Clicados 3.2% com barra de 13.1%) e insight fixo 'assuntos com pergunta abrem 40% mais'. Calcular de email_logs/eventos de tracking ou remover os dois cards.
- **N024** [media] (Edge function) Limiar de dias consecutivos do SDR: leitura pega linha arbitrária (.limit(1).single()), sincronização usa useState como efeito (nunca atualiza o input), gravação faz update sem filtro de usuário (.neq id zero) e com RLS só altera a própria linha; sem linha, n…
- **N007** [baixa] (Tela/front) Mapa preditivo do SDR afirma 'Baseado em 2.4k interações' e '+24% conversão esperada' com texto fixo; o resto do card usa useHourlySuccessProbability. Exibir a contagem real e o ganho calculado ou remover.
- **N082** [baixa] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **F2485** (Processo/docs) Os crons existem, mas as 3 functions respondem 401 em produção. A correção da #968 (04/12 23:14 UTC) não foi deployada: versões de 02/12. Falta deployar e confirmar 200 e linhas nas tabelas.
- **F3772** (Banco) Cron criado mas responde 401: a correção de auth (#968, 04/12) não foi deployada; contact_engagement_score segue com 0 linhas.
- **F3775** (Banco) Cron existe mas recebe 401: deployar a versão de main com isAuthorizedCronRequest (#968).
- **F3777** (Banco) Cron existe mas recebe 401: deployar a versão atual de engagement-score-recompute.
- **F3778** (Banco) Function já deployada e cron criado, mas resposta 401; redeploy com o fix de auth de cron.
- **F3786** (Banco) Já deployada e com cron, mas a chamada do cron dá 401; redeploy com fix de auth; contact_send_time_profile=0.
- **F3824** (Banco) Tirar 'task' das opções do front (ou mapear para 'other'), ou incluir 'task' no CHECK do banco.
- **F5674** (Banco) Revogar o EXECUTE de authenticated ou checar user_owns_sequence_step no corpo, registrando a DDL em migration. Hoje a função SECURITY DEFINER contorna a RLS de sequence_step_variants.
- **F5694** (Banco) O sequence-runner continua aceitando qualquer JWT, sem checar papel. A UI dispara o runner direto em vez de só enfileirar.
- **F5759** (Tela/front) Substituir merge tags no backend (process-cadence-tasks e sequence-runner) com o conjunto de src/lib/mergeTags.ts.
- **F5760** (Banco) generate_cadence_tasks usar a data em America/Sao_Paulo; a mutation de inscrição usar data com TZ explícita.
- **F5789** (Banco) O cron chama a function, mas ela falha. send-time-optimizer/index.ts:79 usa caller!.client quando a chamada vem do cron, e nesse caso caller é null, o que dá TypeError e 500. Além disso, post_internal_edge_job só manda {scheduled_at} e a function exige sale_i…

### Parado ou bloqueado (8)

- **F2469** [dono] (Tela/front) Ligar no painel do Resend o tracking de abertura e clique e a assinatura do webhook. O código já trata os eventos.
- **F2470** [dono] (Processo/docs) Mesmo de F2469: o webhook do provedor nunca entregou evento.
- **F2482** (Processo/docs) O gatilho existe, mas não há cadência nem regra cadastrada. Falta cadastrar a configuração de negócio.
- **F2483** (Processo/docs) Cadastrar ao menos 1 regra ativa em cadence_enrollment_rules, com cadência.
- **F2493** (Processo/docs) O domínio segue dormente. Só email_logs tem dado, e são só alertas internos. Faltam uso real e a configuração do tracking no Resend.
- **F3793** [dono] (Edge function) Continua sem redirecionador próprio e sem reescrita de links. O clique depende do click tracking do Resend, que tem de ser ligado no painel. email_tracking_events segue com 0 linhas.
- **L2367** [dono] (Banco) Cadências: zero cadência/regra (conteúdo dos toques)
- **L2371** [dono] (Banco) Mapeamento lead→sales no sequence-runner

### Não verificável (5)

- **F2453** [dono] (Tela/front) Secret configurado, mas falta confirmar a entrega real. O SDK resend@2 devolve {data,error} sem lançar exceção, e o código ignora o retorno e grava 'sent' sempre. Conferir no painel do Resend ou checar o error.
- **F2455** (Processo/docs) Confirmar no painel Auth > SMTP Settings se o SMTP custom do Resend está ativo.
- **F2475** [dono] (Tela/front) Falta prova de envio real. O código grava status 'sent' sem conferir o retorno {data,error} do resend@2, que não lança exceção em erro de API. Não há id do provedor salvo. É preciso checar o retorno ou o painel do Resend.
- **L2378** [dono] (Processo/docs) BULK_EMAIL_FROM / ALERT_FROM_EMAIL
- **L2456** [dono] (Tela/front) Rastreio de clique/abertura da Resend não ligado no painel

## Segurança, LGPD e acesso

### Pela metade (existe, falta ligar) (144)

- **E007** [media] [dono] (Banco) deal_health_history já está escopada; faltam deal_probability_scores, deal_stage_transitions, forecast_snapshots e forecast_accuracy (SELECT USING true para todo autenticado) [depende do dono]
- **F2532** (Edge function) O login funciona. Ninguém se cadastra sozinho (decisão de produto), mas também não existe tela de admin nem edge function para criar ou convidar usuário (auth.admin.createUser/inviteUserByEmail).
- **F2544** (Tela/front) O menu admin já existe. Falta o portal em que o próprio titular faz a solicitação, fora do /admin.
- **F2545** (Tela/front) UI para editar os valores de salesperson_custom_field_values por vendedor.
- **F2546** (Tela/front) Campo para nomear ou renomear a passkey (o parâmetro \_friendlyName é ignorado) e onboarding depois do login.
- **F2557** (Banco) Atualizar docs/estado/IDENTIDADE_BANCO_2026-09-13.md: a anon_key também fica em \_internal_secrets. O secret ANON_KEY do worker continua sem verificação.
- **F2559** (Banco) Regenerar docs/API.md (scripts/gen-api-catalog.mjs). O banco já está corrigido.
- **F2570** (Tela/front) Corrigir docs/RUNBOOK.md:49, que ainda descreve o fallback '\*'. O valor do secret no painel segue sem verificação.
- **F2576** (CI/deploy) Entregar a CSP completa por header HTTP em vercel.json. Hoje ela só chega pela <meta>.
- **F2577** (Processo/docs) Restringir connect-src a https://usyxfpqlsspldubptrdl.supabase.co e wss://usyxfpqlsspldubptrdl.supabase.co.
- **F2579** (CI/deploy) Ligar sha_pinning_required=true. allowed_actions já está como selected.
- **F2581** (Tela/front) Atualizar contagens do SEC-08 e 08_ADMIN_SEGURANCA (doc ainda diz ~122/~50); implementar o gate de CI (SEC-08:82 segue ⏳) e migrar as funções priorizadas (:80 ⏳).
- **F2593** (CI/deploy) Criar workflow agendado ou issue recorrente de lembrete trimestral e citá-lo no doc.
- **F2596** (Tela/front) Remover 'unsafe-inline' de style-src e parar de persistir NLQResponse completo em sessionStorage.
- **F2599** (Tela/front) Mesmo de F2596: tirar 'unsafe-inline' de style-src e não persistir payload NLQ.
- **F2609** (Banco) Adicionar header Permissions-Policy em vercel.json.
- **F2617** (Processo/docs) Revisar manualmente a auth por function e adicionar coluna de escopo.
- **F2618** (Banco) Versionar matriz função→papel exigido.
- **F2620** (Processo/docs) Regenerar API.md com coluna 'implantado' e conciliar declarado×deployado.
- **F2623** (CI/deploy) Criar script de anonimização de dump prod→staging ou corrigir STAGING.md:62.
- **F2629** (Processo/docs) Matriz única declarado×implantado×exigido com divergências classificadas; API.md regenerado.
- **F2630** (Processo/docs) Colunas recurso/owner/escopo, resolver 69 'nenhuma detectada', criar docs/security/edge-auth-matrix.md.
- **F2634** (Tela/front) Matriz por endpoint dos itens do protocolo e correção das 69 sem auth detectada.
- **F2644** (Banco) Ampliar RLS_MATRIX.md além de 10 tabelas.
- **F2645** (Banco) Incluir as tabelas com policy USING(true) na matriz.
- **F2659** (Banco) Consolidar na matriz as concessões pós-11/07, incluindo as 4 novas de trigger (credit/supply/winloss/primeira_venda) e is_email_opted_out/record_failed_login_attempt.
- **F2679** (CI/deploy) Matriz função->papel->escopo e guarda nas funções service-role sem verificação de identidade reconhecível.
- **F2682** (Edge function) Atualizar ADR (agora ADR-011) para 14.0.3.
- **F2684** (Banco) Nenhum registro de passkey concluído em produção.
- **F2689** (Edge function) Aplicar helpers de \_shared (getUser/has_role/segredo interno) nas funções service-role sem guarda.
- **F2690** (Edge function) Matriz formal função->papel->escopo e testes de autorização para as funções que escrevem via service-role.
- **F2691** (Edge function) Igual a F2690: matriz formal e testes de authz para a maioria das funções que escrevem.
- **F2696** (Tela/front) Migrar as funções priorizadas para getUserClient (ondas 6a-6f pendentes); canário existe mas não troca o client (ver F2680).
- **F2697** (Edge function) Reduzir/justificar por função o uso direto de service_role.
- **F2698** (Tela/front) Bloco [functions.webauthn] coerente com as rotas pré-login e rate limit no handler.
- **F2706** (Banco) Atualizar ADR-008 com o conjunto real e revogar anon das trigger functions e das não justificadas.
- **F2708** (Banco) Revogar EXECUTE anon/authenticated das SECURITY DEFINER de trigger criadas depois (regressão nova) e de is_email_opted_out.
- **F2709** (Banco) Igual a F2706.
- **F2716** (Banco) Configurar os secrets VAPID\_\* (não verificável daqui) e validar uma entrega real. A allowlist já não existe e as funções estão deployadas.
- **F2720** (Banco) Ligar anonymize_jsonb_pii ao anonymize_data_subject ou ao fluxo de /admin/solicitacoes-titular. Hoje a varredura existe sem chamador.
- **F2725** (Processo/docs) Módulo de segurança avançada segue sem uso em produção: nenhuma linha de 2FA, WebAuthn, dispositivo conhecido ou IP bloqueado. Falta adoção ou decisão sobre o MFA customizado, que está incompleto.
- **F2736** (Tela/front) A portabilidade não gera export real dos dados. Hoje o botão 'Concluir' só muda o status manualmente, e não existe edge function lgpd-export.
- **F2740** (Banco) Auditar em audit_logs as mudanças em feature flags, IPs bloqueados, whitelist e geo-bloqueio.
- **F2753** (Processo/docs) Registrar o /security-review pós-correção e dar status aos achados ALTO, MÉDIO e BAIXO no RELATORIO_FINAL.md.
- **F2765** (Banco) Só falta a parte de documentação do item: docs/LGPD.md:132 ainda cita a migration 20261013163000_lgpd_consent_e_optout_por_telefone.sql, mas o arquivo real é 20261018120000. docs/LGPD.md:5 ainda diz que a aplicação em produção está pendente, e o banco mostra …
- **F2766** (Banco) Migration com REVOKE ALL ON public.\_internal_secrets FROM anon, authenticated.
- **F2773** (Edge function) Checagem de papel nas ~98 edge functions restantes que não chamam is_admin_or_manager/has_role nem usam auth de cron/webhook; inventário por função.
- **F2774** (Tela/front) Migrar as functions que ainda leem SUPABASE_SERVICE_ROLE_KEY cru para getUserClient quando agem em nome do usuário.
- **F2775** (Banco) Revisão handler a handler das 27 functions verify_jwt=false (só 5 amostradas) e atualizar docs/PROCESSOS.md (diz 13).
- **F2776** (Tela/front) Mesma métrica de F2774: reduzir uso cru de service_role.
- **F2778** (Banco) Revisar se as 273 SECURITY DEFINER precisam sê-lo (converter a INVOKER onde possível).
- **F2785** (Banco) Diff automatizado nome-a-nome DATA_DICTIONARY x pg_policies e regenerar o dicionário (desatualizado).
- **F2788** (Banco) Reconciliar a doc (7) com o real e fechar EXECUTE de anon onde não é helper deliberado.
- **F2798** (Banco) REVOKE FROM PUBLIC, anon nas DEFINER restantes que não são helpers (inclui triggers anon-executáveis).
- **F2800** (Banco) Policy explícita (ou deny-all documentado) em webhook_dispatch_rate.
- **F2806** (Banco) Revogar anon dos defaults postgres (r: anon=arwdxtm; S: anon=rwU) e dos existentes; supabase_admin via suporte.
- **F2807** (Banco) Classificação formal das 102 USING true / 7 CHECK true e testes por policy.
- **F2810** (Tela/front) Validar project ref usyxfpqlsspldubptrdl, modo dry-run, gitleaks limpo registrado.
- **F2813** (Banco) Mesma ação de F2806.
- **F2814** (Processo/docs) Mesma ação de F2807.
- **F2820** (Processo/docs) REVOKE SELECT nas colunas de custo de public.sales para authenticated ou mecanismo configurável.
- **F2822** (Banco) Gate de CI comparando DEFINER expostas a anon/authenticated com lista auditada.
- **F2829** (CI/deploy) gitleaks (ou equivalente) no CI com allowlist documentada, cobrindo JWT anon.
- **F2830** (Banco) Revogar INSERT/TRIGGER/REFERENCES de anon nas tabelas existentes e no default ACL.
- **F2831** (Banco) Grants mínimos por tabela e suíte de autorização ampla.
- **F2835** (Banco) Redução sistemática de grants existentes e defaults; suíte verde registrada.
- **F2837** (Banco) Incluir get_current_salesperson_id no teste anon.
- **F2841** (Banco) Matriz de posse para as tabelas com policy authenticated USING true e segmentação.
- **F2842** (Tela/front) MFA continua opcional (só desafia quem já tem TOTP) e a coluna totp_secret segue em produção; falta exigir aal2 para papéis definidos e dropar/criptografar totp_secret.
- **F2853** (Processo/docs) REVOKE de grants anon (começando por \_internal_secrets), tirar TRUNCATE do default ACL supabase_admin, suíte de autorização verde contra produção.
- **F2866** (Tela/front) Lockout no servidor (Auth hook/edge), limiter persistente; check_rate_limit segue existindo sem uso claro.
- **F2867** (Banco) Auditar as policies USING(true) restantes contra o RBAC.
- **F2871** (Edge function) Migrar functions chamadas pela UI para client com JWT do usuário, reservando service_role a cron.
- **F2881** (Banco) Auditoria completa das policies por tabela do domínio CRM ainda não feita.
- **F2886** (Banco) REVOKE de anon/authenticated em \_internal_secrets e avaliar migração para vault.
- **F2902** (Processo/docs) Revogar EXECUTE das SECURITY DEFINER desnecessárias, fixar search_path nas 3 restantes, ligar leaked password protection.
- **F2904** (Tela/front) Revogar EXECUTE de authenticated em record_login_attempt(text,inet,boolean) ou dropá-la.
- **F2905** (Tela/front) Migrar tokens Twilio/Meta para integration_secret_refs/Vault e tirar SELECT de manager em channel_credentials.
- **F2914** (Tela/front) --dry-run nos scripts/seed-\*.ts e run-win-loss-analysis.ts e recusa se SUPABASE_URL não bater com o project ref esperado.
- **F2915** (Edge function) Migrar check-quote-expiration, twilio-call-status, twilio-call-twiml para getCorsHeaders ou documentar exceção server-to-server.
- **F2917** (Tela/front) Sanitizar (maskFreeText) no interceptor de errorTracking ou proibir console.error/warn fora do logger e migrar os 65 arquivos.
- **F2933** (Banco) Asserção genérica de SECURITY DEFINER (prosecdef) com allowlist; secret SUPABASE_DB_URL do tier remoto não verificado.
- **F2936** (Banco) Teste da matriz completa tabela×app_role (admin/manager/salesperson); o arquivo de helpers já entrou.
- **F2938** (Processo/docs) O mesmo do F2933: asserção de SECURITY DEFINER e confirmação do secret SUPABASE_DB_URL.
- **F2942** (Banco) Rodar tests/migrations (deno task test:migrations) em algum workflow.
- **F2944** (Tela/front) Ampliar os testes Vitest de admin, settings e security.
- **F2948** (Tela/front) Helper central de auditoria de export aplicado a todos os exports (CSV/Excel/PDF), com tratamento de falha.
- **F2952** (CI/deploy) Adicionar persist-credentials: false aos 34 checkouts restantes.
- **F2953** (CI/deploy) Usar 'permissions: {}' no topo e declarar permissões mínimas por job.
- **F2955** (Banco) Guarda head.repo.full_name nos jobs com secrets (deno-tests, sql-tests, gen-types-drift, migrations-drift, types-sync, codeql); auditar dependabot-fix-lockfile.
- **F2958** (Tela/front) Padrões de URL postgres com senha e de hex solto, mais teste de regressão.
- **F2959** (Tela/front) O mesmo do F2958.
- **F2961** (Tela/front) Detectar hex de 40+ caracteres em qualquer literal (com allowlist) e adicionar teste de regressão.
- **F2962** (Tela/front) Gate de CI com allowlist ratchet e migração das functions para getServiceClient.
- **F2963** (Banco) Varredura genérica de pg_proc prosecdef executável por anon fora da allowlist do ADR-008; confirmar o secret SUPABASE_DB_URL.
- **F3832** (Tela/front) O aviso existe, mas aparece 1 min antes, não 5. Além disso há dois relógios de inatividade em paralelo (useIdleTimeout e SessionIdleGuard) que convém unificar.
- **F3868** (CI/deploy) Corrigir docs/LGPD.md:89-93 (channel_interactions não casa por nome) e incluir buying_committee na query residual.
- **F3871** (Banco) Guarda auth.uid()=check_user_id OR is_admin_or_manager em is_mfa_enabled, ou DROP.
- **F3876** (Banco) Aplicar em produção a migration 20261202150000, que faz o REVOKE e ficou fora do ledger. Hoje authenticated ainda consegue forjar tentativas de login.
- **F3881** (Tela/front) Registrar o evento de visibilidade como tipo próprio, tratar o erro do insert e corrigir o doc.
- **F3885** (Tela/front) Aplicar o bloqueio de IP no login (fluxo de auth ou edge) e implementar ou remover a whitelist.
- **F3900** (Tela/front) Validar SUPABASE_URL contra project-ref esperado; dry-run nos scripts.
- **F3910** (Banco) Teste em supabase/tests com SET ROLE anon asserindo 0 linhas em clients/activities/sales/leads.
- **F5820** (Banco) A edge function já está deployada (176=176). Falta o fluxo em que o usuário cria a solicitação de reset: nada insere em password_reset_requests.
- **F5821** (Banco) usePermissions já lê role_permissions via get_user_permissions, mas nenhum guard chama hasPermission/canAccess. Editar a matriz ainda não muda acesso a nada.
- **F5822** (Tela/front) Tirar o <ProtectedRoute> de dentro das páginas: hoje são 14, eram 11. Também monta SessionIdleGuard em dobro.
- **F5828** (Tela/front) Corrigir docs/estado/08_ADMIN_SEGURANCA.md:157, que ainda atribui channel_credentials ao componente, ou implementar a gravação.
- **F5833** (Tela/front) has_active_consent (consentimento por e-mail) segue sem uso em guard ou edge. Falta também uma UI que grave consentimento por e-mail. O consentimento por telefone ganhou fluxo, mas consent_records continua vazio.
- **F5844** (Tela/front) A RPC é chamada, mas nenhuma tela usa o resultado para liberar ou bloquear acesso. Falta ligar hasPermission/canAccess a algum guard, menu ou ação. Sem isso, o que se grava em Configurações > Permissões (role_permissions) não muda nada.
- **F5849** (Banco) Chamar log_audit_event nas demais ações administrativas (papéis, exclusões, configurações). Dropar a sobrecarga trigger órfã, que já não tem EXEC.
- **F5870** (Tela/front) Tirar do localStorage os filtros por cliente e avaliar o 'unsafe-inline' em style-src.
- **F5872** (Tela/front) Auditar as exportações em src/utils/csvExport.ts e csvExporter.ts, ou em cada exportador de PII.
- **F5877** (Tela/front) Resolver o papel por precedência explícita. user.id já está na queryKey.
- **F5880** (Tela/front) Guarda contra a dupla criação de sessão: o efeito de checagem (semSessao) e o efeito de login chamam createSession ao mesmo tempo.
- **F5881** (Tela/front) Parar de fabricar o papel 'salesperson' no cliente e separar o timeout ou erro do caso 'sem papel'.
- **F5884** (Banco) Aplicar em produção a migration 20261202100000_page_analytics_admin_le_tudo, que está escrita mas fora do ledger.
- **F5889** (Banco) Auditar as exportações. A RLS e a guarda já estão alinhadas.
- **F5893** (Edge function) Aplicar is_country_blocked no login ou nas edge functions: o bloqueio geográfico é só cadastro. Encerrar uma sessão isolada também só marca active_sessions.
- **F5911** (Tela/front) O hook lê a matriz, mas nenhuma tela ou rota consulta a lista de permissões: hasPermission/canAccess/hasAnyPermission não têm nenhum chamador. Editar a matriz continua sem efeito no app. Falta ligar as checagens de UI e de rota a hasPermission.
- **F5935** (Banco) Coluna updated_at + trigger em notifications; consolidar policies duplicadas de INSERT/SELECT.
- **F5937** (Banco) updated_at (ou exceção append-only documentada) e remover policy SELECT duplicada.
- **F5939** (Banco) Coluna updated_at e trigger em role_permissions.
- **F5940** (Banco) updated_at ou exceção append-only documentada.
- **F5942** (Banco) updated_at ou exceção documentada; consolidar policies deny (caíram de 11 para 8, ainda redundantes).
- **F5944** (Banco) Coluna updated_at e trigger.
- **F5946** (Banco) Coluna updated_at e trigger.
- **F5947** (Banco) updated_at ou exceção append-only documentada.
- **F5955** (Edge function) Contador compartilhado (tabela/KV) no lugar do Map em memória por isolate.
- **F5962** (Banco) FK user_id→auth.users (ou corrigir dicionário) e consolidar 3 policies INSERT duplicadas.
- **F5968** (Edge function) Chamar is_ip_blocked no login/edge e negar acesso.
- **F5970** (Edge function) Consumidor (painel/relatório) e cobertura de leituras/outras tabelas, ou decisão registrada.
- **F5973** (Edge function) Chamar is_country_blocked no login/edge e gravar geo_access_logs.
- **F5974** (Edge function) Aplicar whitelist no fluxo de acesso.
- **F5978** (Banco) Lockout por tentativas ou UI de auditoria, ou drop junto com MFA custom.
- **F5980** (CI/deploy) Ponto de entrada do usuário que cria o pedido em password_reset_requests.
- **F5981** (Tela/front) Consumir hasPermission para gatear rotas/ações; hoje nada restringe pela matriz.
- **F5986** (Tela/front) Entrada de menu para /follow-up em sidebarMenuData.ts.
- **F5991** (Tela/front) Aplicar as permissões lidas do banco na UI/rotas (hasPermission sem consumidor).
- **F5994** (Edge function) Consumidor (UI/alerta) de security_events e escrita de access_denied pelo app, ou drop.
- **F6007** (Banco) Asserts de policies USING/WITH CHECK com simulação de papel em sales/orders/quotes.
- **F6008** (Tela/front) Casos para race\_\* e salesperson_xp e cenários autenticados.
- **F6009** (CI/deploy) Definir PGHOST/PGUSER/PGPASSWORD (pooler) num job de CI.
- **F6012** (Banco) Cobrir INSERT em sales no audit_business_changes e registrar a substituição de audit_sales_changes.
- **F6013** (Banco) Migrar tasks para audit_log_row_change com INSERT/UPDATE/DELETE e remover o trigger legado.

### Planejado e não iniciado (72)

- **E060** [media] (Banco) Nenhum teste executado contra o banco prova escopo por papel nas tabelas de desempenho nem na cadeia de dinheiro (commissions, commission_bonus_awards, sales, quotes, orders)
- **E006** [baixa] [dono] (Banco) entity_versions segue com SELECT USING(true) para autenticado: snapshot inteiro de registros versionados legível por qualquer vendedor [depende do dono]
- **E008** [baixa] [dono] (Banco) quota_attainment_forecasts/predictions/alerts/actions continuam legíveis por qualquer autenticado (atingimento de meta de cada colega) [depende do dono]
- **E009** [baixa] [dono] (Banco) Avaliação individual (call_coaching_scorecards, coaching_opportunities, call_conversation_metrics, skill_assessments, salesperson_coaching_aggregates) legível por qualquer autenticado [depende do dono]
- **E012** [baixa] [dono] (CI/deploy) SUPABASE_SERVICE_ROLE_KEY segue no env do job deno-tests inteiro, exposta aos steps que rodam código da PR (deno install e suítes unit) [depende do dono]
- **E046** [baixa] [dono] (Banco) portfolio_settings ainda protege segredo por lista de nomes proibidos (NOT ILIKE '%token%'…); chave nova com outro nome vaza para qualquer autenticado [depende do dono]
- **F2555** (Tela/front) Documentar ALLOWED_ORIGINS em docs/SECRETS_ROTATION.md e em .env.example.
- **F2575** (CI/deploy) Adicionar o header Content-Security-Policy-Report-Only em vercel.json.
- **F2584** (Processo/docs) Criar o template de DPA (docs/legal ou seção em LGPD.md).
- **F2585** (Banco) Abrir o registro de incidente de credenciais com owners, horário e cadeia de custódia.
- **F2586** (Processo/docs) Criar ruleset de push com file_path_restriction para .github/workflows/\*\*.
- **F2587** (CI/deploy) Ligar sha_pinning_required=true (e fixar actions por SHA antes).
- **F2590** (Processo/docs) Criar Environment ci-integration com os secrets sensíveis e deployment branch policy.
- **F2591** (CI/deploy) Migrar os workflows que usam SUPABASE_DB_URL e então remover o secret.
- **F2592** [dono] (Tela/front) Gerar token Supabase de escopo mínimo no painel do dono e documentar escopo em SECRETS_ROTATION.md.
- **F2594** [dono] (Processo/docs) Runbook e janela de expurgo do histórico; execução exige autorização do dono (reescreve histórico de repo público).
- **F2597** (CI/deploy) Adicionar cooldown: { default-days: 3-7 } em cada entrada updates.
- **F2608** [dono] (Processo/docs) Ligar 'Prevent use of leaked passwords' no Auth (painel ou Management API; GET config/auth deu 401 nesta sessão).
- **F2613** [dono] (Tela/front) Registrar as rotações na tabela §4 (data, motivo, downtime); executar rotação real dos secrets de CI.
- **F2614** (Banco) Criar docs/postmortems/<data>\_credenciais.md com timeline, causa, remediação, owners.
- **F2624** [dono] (Processo/docs) Ativar HIBP (leaked password protection) no Auth.
- **F2632** [dono] (Processo/docs) Ativar proteção contra senha vazada no Auth.
- **F2650** (Processo/docs) Escrever runbook de expurgo do histórico git.
- **F2651** (Processo/docs) Criar docs/runbooks/webauthn.md (inclusive WEBAUTHN_RP_IDS novo).
- **F2658** (Banco) Rodar a re-auditoria e publicar a contagem atual em docs/SECURITY_HARDENING.md.
- **F2674** (CI/deploy) Sessão em cookie httpOnly ou CSP restritiva (script-src) como mitigação documentada.
- **F2714** [dono] (Processo/docs) Criar uma edge function de envio de SMS de MFA (Twilio, custo por SMS) e chamá-la após setup_sms_mfa.
- **F2727** (Processo/docs) Fazer a investigação de uso indevido (logs de Auth, Edge e PostgREST) e versionar um relatório de impacto.
- **F2728** (Processo/docs) Abrir e versionar o registro do incidente de credenciais.
- **F2729** (Banco) Produzir o mapa deny/allow comparando RLS e FORCE RLS entre o banco de origem e o de destino. Pode exigir acesso ao banco de origem.
- **F2730** (Banco) Produzir o diff normalizado de policies entre origem e destino.
- **F2731** (Processo/docs) Criar o runbook de expurgo de histórico com git-filter-repo.
- **F2732** (Processo/docs) Idêntico a F2727: falta a investigação de uso indevido com o relatório LGPD.
- **F2733** (Edge function) Criar um job ou edge function que exporte os logs em CSV para storage frio antes da purga.
- **F2737** (Processo/docs) Produzir o relatório da linha do tempo de acesso à migrate-helper. Os logs da época provavelmente já saíram da retenção do Supabase, então a etapa pode estar inviável.
- **F2738** (Processo/docs) Idêntico a F2727.
- **F2739** (Processo/docs) Idêntico a F2737.
- **F2744** (Processo/docs) Idêntico a F2737.
- **F2751** (Processo/docs) Rodar v_security_definer_exposure contra os grants atuais e registrar o resultado datado.
- **F2754** (CI/deploy) Abrir e fechar a issue trimestral com o checklist e adicionar gitleaks no histórico completo (talvez com um template de issue).
- **F2755** (Processo/docs) Mesmo item de F2754.
- **F2802** (Banco) Criptografia por campo, templates DPA e dashboard de compliance.
- **F2819** (Processo/docs) Criptografar totp_secret, tokens OAuth e PII em repouso.
- **F2846** (Banco) Policy deny-all explícita ou exceção documentada em public.webhook_dispatch_rate.
- **F2863** (Tela/front) Regex das 4 classes nos schemas de senha e password_requirements no GoTrue.
- **F2903** (Tela/front) Mecanismo genérico de FLS (tabela de permissões por campo + hook); só sales_with_markup ad hoc.
- **F2909** (Banco) Policy deny-all explícita/documentada em webhook_dispatch_rate.
- **F2913** (Processo/docs) Módulo WebCrypto de cifra de campos PII aplicado em escrita/leitura.
- **F2935** (Tela/front) Criar service_role_lint_test.ts que rejeite SUPABASE_SERVICE_ROLE_KEY fora de getServiceClient.
- **F2937** (Banco) Spec Playwright que falhe em securitypolicyviolation/console CSP; registrar a execução na ADR-009.
- **F2945** (Processo/docs) Spec que escute securitypolicyviolation em login, dashboard, export e IA; registrar na ADR-009.
- **F2950** (CI/deploy) Versionar .gitleaks.toml e criar job gitleaks com versão fixada; fechar a D-03.
- **F2951** (CI/deploy) Criar workflow ou step zizmor com versão fixada.
- **F2956** (Banco) Regra em check-migrations.mjs que exija search_path e REVOKE (ou allowlist) para SECURITY DEFINER novo; ligar o spec ao CI com PGHOST.
- **F2957** (CI/deploy) Versionar .gitleaks.toml e rodar gitleaks com versão fixada no pr-checks.
- **F2960** (Tela/front) Regex de postgres(ql)://user:senha@ ignorando placeholder <senha>, mais teste positivo e negativo.
- **F3831** (Processo/docs) Componente que mostra a força da senha no reset e na troca de senha.
- **F3889** (Tela/front) Criar um dashboard de evidências e controles de compliance (SOC 2, ISO 27001).
- **F3908** (Banco) Criar view v_products_public (projeção mínima) ou corrigir os docs.
- **F5899** (Tela/front) Checar has_active_consent antes de e-mail/WhatsApp em send-multichannel-message.
- **F5925** (Banco) Coluna updated_at + trigger update_updated_at_column.
- **F5926** (Processo/docs) updated_at ou exceção append-only documentada em SCHEMA_CONVENTIONS.md.
- **F5927** (Banco) Trigger BEFORE UPDATE update_updated_at_column.
- **F5928** (Processo/docs) Restringir SELECT (hoje USING true) e adicionar updated_at.
- **F5929** (Processo/docs) SELECT restrito, INSERT user_id=auth.uid(), updated_at.
- **F5930** (Banco) Coluna updated_at e trigger.
- **F5931** (Processo/docs) updated_at ou exceção append-only documentada.
- **F5932** (Processo/docs) Remover policies true, limitar SELECT/INSERT, adicionar updated_at.
- **F5933** (Banco) Coluna updated_at e trigger.
- **F5958** (Banco) Decidir criar papel viewer ou registrar inexistência e limpar migration/doc.
- **L2370** (CI/deploy) CSP também como header no vercel.json
- **L2383** (Tela/front) Validação Zod de valores numéricos em AdminComercial

### Iniciado e abandonado (60)

- **N059** [baixa] (Edge function) Sem trigger, cron, policy, RPC no src nem edge; remover ou ligar
- **N060** [baixa] (Banco) Órfã; gera segredo com random() e grava em texto puro; remover
- **F2540** (Banco) Criar UI para registrar e revogar consentimento e fazer os envios consultarem has_active_consent antes de disparar.
- **F2541** (Banco) Página de lixeira para admin (rota, menu e listagem com deleted_at) chamando restore_deleted_record/hard_delete_record.
- **F2770** (Banco) Sem grant a anon e sem nenhum fluxo de 'esqueci minha senha' que chame as funções. Ligar ou remover, e corrigir o ADR.
- **F2771** (Banco) Sem grant a anon e sem uso no login ou no trusted-device (known_devices tem 0 linhas).
- **F2865** (Processo/docs) Corrigir docs/SECURITY.md (SPA+Bearer dispensa CSRF) ou implementar; doc continua afirmando CSRF por token.
- **F2911** (Edge function) Chamar private.assign_cadence_variant/gravar cadence_ab_assignments na inscrição; ligar ab_tests/experiment_variants a um hook ou dropá-las.
- **F3833** (Banco) A função está deployada, mas nada a dispara. Falta chamá-la no login de dispositivo novo (front, edge ou trigger).
- **F3851** (Banco) Revogar anon fora da allowlist e ligar v_security_definer_exposure/fn_admin_security_definer_exposure a tela admin ou checagem recorrente.
- **F3854** (Edge function) Chamador no fluxo 2FA ou DROP.
- **F3855** (Banco) Chamador ou DROP; alinhar com ADR-008 (lista para anon, mas anon não executa).
- **F3856** (Banco) Remover a função legada (DROP em migration) ou documentar.
- **F3857** (Banco) Usar no lockout ou DROP.
- **F3858** (Edge function) Consumidor: painel admin (/seguranca) ou job de CI.
- **F3859** (Banco) Chamador vivo ou DROP.
- **F3862** (Banco) Aplicar o bloqueio geográfico em algum fluxo e revisar EXECUTE anon.
- **F3863** (Banco) DROP ou guarda auth.uid()=check_user_id OR admin.
- **F3864** (Edge function) Chamador real (front/edge) e teste negativo.
- **F3865** (Edge function) UI/hook de restauração da lixeira que chame a RPC.
- **F3866** (Edge function) .rpc('update_own_sale') no front ou DROP.
- **F3872** (Edge function) Agendar a purga em pg_cron, ou apagar a função. search_path e o REVOKE de anon já foram resolvidos.
- **F3873** (Edge function) Dar um chamador real ou fazer DROP em migration.
- **F3874** (Edge function) Dar um chamador real ou fazer DROP em migration.
- **F3875** (Edge function) Dar um chamador real ou fazer DROP em migration.
- **F3877** (Edge function) Chamar .rpc('update_own_profile') no front ou fazer DROP.
- **F3878** (Edge function) Fazer DROP do resíduo do TOTP custom, que aceita segredo em texto claro.
- **F3897** (Tela/front) Lib de fingerprint e caminho que grave device_fingerprint; chamar new-device-alert no login.
- **F3912** (Banco) Drop da versão trigger de log_audit_event, que é código morto.
- **F3913** (Banco) Drop da função órfã public.audit_trigger.
- **F5813** (Edge function) Aplicar is_ip_blocked no login ou na edge. Hoje o CRUD de blocked_ips não tem efeito nenhum.
- **F5814** (Banco) Checar o país no login ou na edge com is_country_blocked e gravar geo_access_logs.
- **F5816** (Edge function) Aplicar ip_whitelist no login ou na edge. A função validate_ip_access_control continua sem existir.
- **F5824** (Banco) Fazer \_shared/rate-limit.ts ler rate_limit_settings (ou tirar a edição da tela) e semear a tabela.
- **F5839** (Banco) log_security_event continua sem chamador: ligar ou remover. audit_trigger e log_audit_event() continuam órfãs, sem trigger; dropar.
- **F5842** (Tela/front) Criar o hook e a tela de lixeira que chamem get_deleted_records.
- **F5845** (Banco) Dar um chamador real ou remover. Também fazer REVOKE de anon.
- **F5846** (Tela/front) Criar a UI de lixeira para admin que use hard_delete_record.
- **F5851** (Banco) Criar a tela de lixeira com restore_deleted_record e agendar cleanup_deleted_records. O EXEC de anon já foi revogado.
- **F5853** (Tela/front) Ligar soft_delete_record aos fluxos de exclusão e criar a tela de lixeira.
- **F5862** (Edge function) Usar is_ip_blocked num fluxo real (login ou edge) ou remover o hook morto.
- **F5863** (Tela/front) Usar is_ip_whitelisted num fluxo real ou remover.
- **F5871** (Tela/front) Chamar checkIP em algum fluxo (login, ProtectedRoute, edge) ou remover o hook.
- **F5897** (Tela/front) Ligar is_ip_blocked/get-client-ip ao login; hoje só CRUD admin.
- **F5903** (Tela/front) Ligar is_country_blocked ao fluxo de login.
- **F5904** (Tela/front) Consultar ip_whitelist/blocked_ips no login.
- **F5910** (Banco) Gravar hash a cada troca de senha e checar reuso das últimas N.
- **F5964** (Edge function) Consumidor real para activities_active (hook/página/RPC) ou decisão de drop.
- **F5976** (Tela/front) Chamar new-device-alert no login (ou trigger) e UI de listagem de login_alerts.
- **F5979** (Edge function) Ligar à troca de senha (impedir reuso) ou aplicar drop planejado.
- **F5985** (Banco) Escritor real no bloqueio de duplicidade ou drop; tela lê tabela vazia.
- **F5989** (Tela/front) Seed/UI de criação e fazer o limitador ler rate_limit_settings.
- **F5995** (Edge function) Ligar escritor/leitor ou registrar a decisão e fazer drop por migration.
- **F5996** (Edge function) Drop da tabela legada user_2fa por migration e corrigir o dicionário (backup_codes_used/verified_at).
- **F5997** (Banco) Drop da tabela legada ou criar consumidor real.
- **F5998** (Banco) Criar escritor real de tentativas 2FA ou fazer drop junto com o 2FA custom; check_2fa_failed_attempts segue sem chamador.
- **F6000** (Banco) Hook, página ou função que consuma a view, ou drop.
- **F6001** (Tela/front) Consumidor real ou drop.
- **F6002** (CI/deploy) Tela admin ou alerta por cron consumindo fn_admin_security_definer_exposure; alinhar o doc às colunas reais.
- **L2453** (Banco) Endurecimento pendente: \_internal_secrets com grant para anon e is_country_blocked definer executável por authenticated

### Implementado com falha (54)

- **N049** [baixa] (Banco) EXCEPTION WHEN undefined_column engole erro: known_devices/login_alerts sem user_agent (ip_address nunca anonimizado), audit_log sem ip_address/user_agent; reporta 0
- **F2562** (Tela/front) A flag não troca o client. Com USE*USER_CLIENT*<FN> ligada, getServiceClient só faz console.warn e devolve o client de service_role do mesmo jeito. Também depende de Deno.env FUNCTION_NAME, que nenhuma função define. Falta usar usaClientDoUsuario para devolve…
- **F2582** (Banco) Registrar a decisão sobre os warns no SECURITY_HARDENING.md e pôr guard ou revogar EXECUTE de authenticated nas RPCs SECURITY DEFINER sem guard.
- **F2631** (Edge function) Corrigir docs/PROCESSOS.md:40 (diz 13) para referência ao config.toml (hoje 27).
- **F2633** [dono] (Processo/docs) Ativar no Auth e corrigir RELEASE_NOTES.md:11 que afirma ativado.
- **F2639** (Banco) Migration REVOKE EXECUTE de anon/PUBLIC em is_email_opted_out e nas demais SECDEF com anon.
- **F2641** [dono] (Processo/docs) Decisão do dono sobre visibilidade; corrigir CHANGELOG.md:306 que afirma repo privado.
- **F2648** (Tela/front) Runbook citar access_denied_logs em vez de security_events.
- **F2649** (Tela/front) Runbook citar security_alert_settings e limite 5.
- **F2653** (Processo/docs) Corrigir ERROR e recategorizar WARNs; atualizar ADR-008.
- **F2655** (Processo/docs) Trocar nomes inexistentes pelos reais no SEC-08.
- **F2670** [dono] (Banco) Reconciliar ADR-007 com enforce_telemetry_retention (apaga audit_logs 90d e activity_audit_logs 30d) e definir política para sale_notifications_audit/quote_conversion_audit.
- **F2673** (Processo/docs) Ainda há 401 nas chamadas banco->edge; identificar quais jobs mandam token expirado e corrigir.
- **F2677** (Processo/docs) Redeployar ranking-api: config.toml diz verify_jwt=false (#956, 04/12) mas produção segue true.
- **F2680** (Tela/front) O canário só faz console.warn e continua devolvendo client service_role; não troca para getUserClient. Também depende de env FUNCTION_NAME, que o runtime não define por padrão.
- **F2692** [dono] (Banco) Provedor de SMS (Twilio etc., custo/credencial) ou retirar a opção SMS da UI.
- **F2700** (Edge function) Não devolver hashed_token/action_link do magic link administrativo ao cliente.
- **F2715** [dono] (Tela/front) Trocar por supabase.auth.signInWithOAuth e habilitar o provider Google (client_id/secret do Google), ou remover o botão.
- **F2718** [dono] (CI/deploy) Migrar para supabase.auth.signInWithOAuth com o Google habilitado e validar uma identity google.
- **F2719** [dono] (Banco) Substituir src/integrations/lovable/index.ts por supabase.auth.signInWithOAuth, habilitar o Google e confirmar um login real.
- **F2768** (Banco) Corrigir ADR-008:13 e SECURITY_HARDENING.md:34 (afirmam grant a anon) e aposentar ou religar as funções órfãs.
- **F2769** (Banco) Corrigir ADR-008 e SECURITY_HARDENING e decidir se a função órfã é removida.
- **F2772** (Banco) O ADR-008:18 afirma grant a anon, que não existe. Corrigir o doc ou dar o grant (sem chamador, o caminho mais simples é corrigir o doc).
- **F2795** (Banco) Hash dos códigos, gen_random_bytes no lugar de random(), aceitar backup code no desafio de login, decidir destino de user_2fa_backup_codes.
- **F2843** (Tela/front) Bloquear navegação até aal2: useEffect redireciona assim que user existe (sessão aal1); nenhum guard de rota/AuthContext checa AAL.
- **F2857** (Processo/docs) Alinhar policy (has_role admin) ou corrigir doc; manager ainda apaga telemetria.
- **F2858** (Banco) Alinhar nome/condição da policy com doc ou corrigir doc.
- **F2859** (Processo/docs) WITH CHECK (user_id = auth.uid()) em query_telemetry INSERT.
- **F2912** (Tela/front) Corrigir docs/SECURITY_HARDENING.md:108 (getClaims → getUserClient/getUser) e auditar functions sem helper de auth.
- **F2916** (Tela/front) Rate limit por usuário só após getUser (user.id validado) e teste negativo com Bearer forjado.
- **F3837** (Tela/front) login-options ainda devolve allowCredentials por e-mail sem autenticação (enumeração) e usa listUsers perPage 1000.
- **F3853** [dono] (Banco) Provedor real de SMS e código com gen_random_bytes, ou desativar SMS na UI.
- **F3903** (Banco) Corrigir docs/runbooks/access-denied.md:9 (tabela security_alert_settings, default 5); ver também F5992 (tabela vazia).
- **F5807** (Banco) Fazer MFAVerification usar auth.mfa.challenge/verify nativos. Hoje verifica pelo RPC legado, incompatível com o cadastro (enroll) nativo.
- **F5815** [dono] (Banco) O mapa falso saiu, mas o painel novo tem o sentido invertido. O GeoBlockingManager trata as linhas ativas de geo_blocked_regions como países permitidos (modo whitelist), e o BlockedRegionsPanel mostra essas mesmas linhas como 'regiões bloqueadas'. Além disso,…
- **F5818** (Banco) A aba de SMS continua sem enviar SMS (setup_sms_mfa é stub): enviar de verdade ou remover a aba. Também alinhar MFAVerification ao MFA nativo.
- **F5852** [dono] (Banco) Criar uma edge function que envie o SMS por um provedor (custo por SMS), ou tirar a opção SMS da UI.
- **F5854** (Banco) O logout falso foi corrigido, mas createSession roda duas vezes no mesmo mount: checkSession em :303-304 e o efeito em :372-375. Cada login grava duas linhas em active_sessions. Também falta validate_session checar se a sessão é do próprio usuário (auth.uid()…
- **F5858** (Banco) Fazer um REVOKE EXECUTE FROM PUBLIC, anon que tenha efeito em fn_cron_expected_interval(text).
- **F5859** (Banco) Fazer um REVOKE EXECUTE FROM PUBLIC, anon que tenha efeito em fn_cron_stalled_threshold(text).
- **F5868** [dono] (Processo/docs) Enviar o SMS de verdade (edge com provedor). Sem isso, verify_and_enable_sms nunca recebe código.
- **F5869** (Banco) Validar o TOTP pelo supabase.auth.mfa (challenge/verify) no login. Além disso, aplicar a migration 20261202140000, que está fora do ledger.
- **F5873** (Tela/front) Calcular as tentativas restantes com currentLockout e tratar erros que não sejam Zod.
- **F5874** (Tela/front) Aplicar allowed_roles com o papel do usuário.
- **F5876** [dono] (Banco) Provedor de SMS real (custo) e verificação TOTP pelo MFA nativo no login.
- **F5885** (Banco) A rota /audit-logs está certa, mas o mesmo hook useAuditLogs alimenta ActivityAuditTrail, que aparece no painel do SDR (pages/SDRDashboard.tsx:662 e components/sdr/SDRDashboard.tsx:380). A RLS só libera SELECT para admin, então para o SDR o widget sempre vem …
- **F5891** (Tela/front) Aplicar allowed_roles no hook. Hoje o campo editado na tela não tem efeito.
- **F5966** (Banco) Repontar log_soft_delete, overload antigo de log_audit_event e audit_trigger_func para audit_logs; deprecar audit_log.
- **F5987** (Tela/front) Gravar estágio anterior real, checar erro do insert e implementar/remover retry.
- **F5992** (Banco) Seed de 1 linha por migration ou upsert na UI.
- **F6004** (Processo/docs) Alinhar o nome da action, criar consumidor e revogar os grants de anon.
- **F6015** (Banco) Reescrever process_audit_log usando actor_id/entity_type/entity_id em vez de changed_by e validar com INSERT real em api_tokens.
- **F6307** [dono] (Edge function) A gestão completa fica em /configuracoes, mas é só tela. Nenhuma edge function ou login consulta geo_blocked_regions nem is_country_blocked, então bloquear um país não tem efeito. O switch de whitelist é estado local (useState) e não fica salvo. A lista COUNT…
- **L2372** (Banco) Credenciais de canal legíveis por gestor + GRANT a anon

### Parado ou bloqueado (42)

- **F2548** [dono] (Processo/docs) Reescrever o histórico (filter-repo/BFG, com force-push na main) ou registrar que as chaves expostas foram rotacionadas. As duas coisas são decisão do dono.
- **F2563** [dono] (Edge function) Widget hCaptcha ou Turnstile mais options.captchaToken no signIn, e provider ativado no painel GoTrue (exige chave de terceiro).
- **F2564** [dono] (Processo/docs) Registrar com data os valores conferidos no painel Auth. O Security Advisor mostra HIBP desligado, contrariando o checklist.
- **F2567** [dono] (Processo/docs) Ligar a proteção contra senha vazada no painel Auth (plano pro). A política de senha e a config de MFA seguem sem verificação.
- **F2573** (Processo/docs) Tirar 'unsafe-inline' do style-src ou registrar a exceção como aceita. O ADR-009 trata isso como adiado.
- **F2578** [dono] (CI/deploy) Criar o Environment ci-integration com política de branch e mover para ele SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL e SUPABASE_ACCESS_TOKEN (é preciso digitar os valores de novo; §5.8).
- **F2625** [dono] (Processo/docs) Relatório de pen test versionado ou registro formal de risco aceito pelo dono.
- **F2672** [dono] (Banco) Renovar token do Worker do gateway MCP e revogar o token colado em 13/11 (painel Supabase Access Tokens/Cloudflare).
- **F2675** [dono] (Processo/docs) Limpeza/registro de PII no histórico do repo público (decisão do dono; reescrever histórico é destrutivo).
- **F2734** [dono] (Processo/docs) Registrar a autorização nominal (gate AUTH-DATA/LGPD) antes de qualquer export de auth.users da origem. É decisão do dono.
- **F2741** [dono] (Tela/front) Rotacionar as chaves nos painéis Stripe, Resend, MailerSend e OpenRouter e registrar na §4.
- **F2743** [dono] (Processo/docs) Contratar um pen test externo e versionar o relatório. Tem custo e depende de fornecedor.
- **F2756** [dono] (Tela/front) Rotacionar a chave fixa que a migrate-helper usava e registrar na §4.
- **F2757** [dono] (Tela/front) Rotacionar a credencial que ficou no histórico Git e documentar.
- **F2758** [dono] (Tela/front) Rotacionar ou desabilitar a service_role legada de usyxfpqlsspldubptrdl, atualizar os secrets, rodar smoke e registrar.
- **F2761** [dono] (Tela/front) Rotacionar a service_role e as chaves antigas e preencher a §4.
- **F2762** [dono] (Tela/front) Revogar os segredos expostos no histórico Git e registrar com data.
- **F2779** (Banco) Ligar a flag security.mfa_enforced (decisão de data do dono, via tela de Feature Flags); capacidade já ligada ponta a ponta.
- **F2784** [dono] (Banco) Confirmar rotação/invalidação das anon keys dos projetos legados (painel externo); allowlist de scanner documentada.
- **F2797** [dono] (Banco) Confirmar rotação dos anon JWTs legados (painel externo); segredos seguem em \_internal_secrets, Vault vazio.
- **F2803** (Banco) Fechar default ACL de supabase_admin (exige suporte Supabase) e revogar grants de anon nas tabelas existentes.
- **F2824** [dono] (Banco) Rotação no projeto legado saejqkojleeaxzrslzfg; allowlist de scanner.
- **F2825** [dono] (Banco) Rotação do token legado; allowlist de scanner.
- **F2826** [dono] (Banco) Rotação no projeto origem rapjswienfhkobhlamxb; allowlist.
- **F2827** [dono] (Banco) Mesma pendência de F2826.
- **F2828** [dono] (Banco) Mesma pendência de F2826.
- **F2836** (Banco) Default supabase_admin em public ainda com TRUNCATE (anon=arwdDxtm); exige suporte Supabase.
- **F2839** [dono] (Banco) Registro da rotação nos projetos legados.
- **F2840** [dono] (Banco) Rotação dos tokens legados; opcional mover anon_key para Vault.
- **F2844** [dono] (Banco) REVOKE TRUNCATE do default ACL de supabase_admin não aplicado (exige suporte Supabase); ledger registra versão sem efeito.
- **F2851** [dono] (Tela/front) Reescrever histórico git (filter-repo) do repo público para remover nomes/e-mails reais dos commits antigos.
- **F2895** [dono] (Tela/front) Rotacionar service_role/desativar JWT legado, registrar em SECRETS_ROTATION.md §4, decidir expurgo do histórico.
- **F2896** [dono] (Tela/front) Rotacionar service_role e registrar; expurgar histórico.
- **F2897** [dono] (Tela/front) Rotacionar service_role e registrar; expurgar histórico.
- **F2898** [dono] (Tela/front) Rotacionar service_role e registrar; expurgar histórico.
- **F2899** [dono] (Tela/front) Rotacionar service_role e registrar; expurgar histórico.
- **F5810** [dono] (Edge function) Widget de captcha (hCaptcha ou Turnstile) no login e provider ativado no painel Auth. Depende de chave de terceiro e do painel.
- **F5959** [dono] (Banco) Migration que dropa totp_secret, backup_codes, backup_codes_generated_at e regenera types.ts (drop de dado em produção).
- **F6006** [dono] (CI/deploy) Criar usuário E2E salesperson e os secrets correspondentes, para os cenários FORBIDDEN rodarem.
- **L2374** [dono] (Banco) Default ACL do supabase_admin dá tudo a anon (PR #570 fechada)
- **L2449** [dono] (Processo/docs) PR #570 bloqueada: revogar o TRUNCATE padrão de supabase_admin exige superusuário
- **L2461** (Banco) MFA TOTP: verify_mfa_code/verify_and_enable_totp sem 'extensions' no search_path (pgcrypto invisível)

### Não verificável (18)

- **F2551** [dono] (Tela/front) Conferir jwt_exp no painel Auth. A Management API /config/auth não respondeu desta sessão.
- **F2556** [dono] (Tela/front) Ler o valor real do secret ALLOWED_ORIGINS no painel (a API de secrets não respondeu). Se não estiver definido, o fallback do código já cobre o domínio Vercel.
- **F2615** [dono] (Processo/docs) Ler jwt_exp no painel Auth/Management API.
- **F2636** [dono] (Processo/docs) Ler rate limits de Auth no painel/Management API.
- **F2637** [dono] (Tela/front) Ler refresh_token_rotation e reuse_interval no painel.
- **F2656** [dono] (Processo/docs) Confirmar no painel (Edge Functions > Secrets) que ELEVENLABS_API_KEY está cadastrado.
- **F2657** [dono] (Banco) Confirmar no painel que LOVABLE_API_KEY está cadastrado (ou invocar função de IA).
- **F2662** [dono] (Processo/docs) Confirmar no painel que ADMIN_NOTIFICATION_EMAIL está cadastrado.
- **F2663** (Edge function) Nada no código; SUPABASE_SERVICE_ROLE_KEY é injetado pela plataforma. Contagem do doc (122) desatualizada: hoje 94 index.ts leem direto.
- **F2665** [dono] (Processo/docs) Checar Authentication > Providers > Email (min length/complexidade) no painel.
- **F2809** [dono] (Edge function) Prova de rejeição da ACCESS_KEY antiga no projeto de origem.
- **F2811** [dono] (Processo/docs) Confirmar no painel que a service_role antiga foi revogada.
- **F2815** [dono] (Processo/docs) Inventário de consumidores e prova de rejeição da chave antiga.
- **F2816** [dono] (Tela/front) Evidência de rotação da service_role no painel.
- **F2833** [dono] (CI/deploy) Evidência de invalidação da ACCESS_KEY no provedor.
- **F2852** [dono] (Tela/front) Confirmar no painel a revogação da chave do migrate-helper e registrar em SECRETS_ROTATION.md §4.
- **F6323** [dono] (Tela/front) Confirmar no dashboard do Supabase Auth que a senha da conta admin exposta foi trocada.
- **L2380** [dono] (Tela/front) Rotação da senha do admin exposta

## Telas e UX (transversal)

### Pela metade (existe, falta ligar) (92)

- **F0628** (Tela/front) EmptyStateGuide corrigido; falta concluir o inventário e tratar botões beco-sem-saída restantes (ex.: NextBestWinLossCard 'Sem conta').
- **F0633** (Tela/front) Sweep a11y sem sessão autenticada (rotas internas puladas) e ~43 Button size=icon sem aria-label/title/sr-only.
- **F0637** (Tela/front) Criar glow-secondary, glow-accent, glow-pulse-accent em buttonVariants ou corrigir docs/DESIGN_SYSTEM.md.
- **F0639** (Tela/front) Só a categoria 'security' é filtrada no servidor. Os alertas sdr_alerts, milestones e urgent_tasks saem pelos hooks do navegador sem ler as preferências nem a janela de silêncio. Nenhum hook visto envia streaks. Falta aplicar as preferências nesses hooks ou l…
- **F0640** (Tela/front) SkeletonShimmer ainda React.FC sem forwardRef; 8 arquivos ui sem displayName.
- **F0643** (Tela/front) Migrar 3 imports de atoms/skeleton, apagar o duplicado e realocar os 5 componentes de atoms/.
- **F0644** (Tela/front) Migrar 3 imports para ui/skeleton e remover atoms/skeleton.tsx.
- **F0645** (Tela/front) OnboardingTracking ainda usa dado fixo local (Empresa Alpha) sem persistência nem banner DEMO; sem modo/selo DEMO.
- **F0647** (Tela/front) Concluir atoms/skeleton→ui/skeleton e registrar formalmente o descarte dos scripts remove-demos.
- **F0650** (Tela/front) Ligar useFormGuard(isDirty) nos formulários de cliente e orçamento.
- **F0655** (Tela/front) animate-bounce condicional no Bell e wiggle-loop no ícone Settings.
- **F0658** (Tela/front) Componente de selo reutilizável e aplicação onde ainda há dado fictício (OnboardingTracking).
- **F0661** (Tela/front) Trocar texto/spinner por Skeleton nas páginas restantes.
- **F0726** (Banco) Renomear na UI (updateFilter) e compartilhar (coluna + policy + UI).
- **F0727** (Tela/front) Virtualizar kanbans (pipeline, ClientKanban) e tabelas Clientes/Vendas até as 10 mais pesadas.
- **F0732** (CI/deploy) Remover/ligar RivalryBadge, TrackWeatherOverlay e useOrderTrackingDetail (só usado em teste); adicionar knip ao CI.
- **F0736** (Tela/front) Criar bounce-attention, wiggle-loop, subtle-pulse em src/index.css ou corrigir docs/DESIGN_SYSTEM.md.
- **F0737** (Tela/front) Criar slide-in/slide-in-right ou documentar nomes reais.
- **F0742** (CI/deploy) Mesmo de F0732: remover residuais exportados sem uso e adicionar knip ao CI.
- **F0743** (Tela/front) Alinhar doc (2 min) ao código (staleTime 1 min global, 5 min via CACHE_TIMES) ou vice-versa.
- **F0746** (Tela/front) Marcar os 17 itens com evidência; converter <div onClick> restantes.
- **F0747** (CI/deploy) Dividir vendor/vendor-excel abaixo de 800 KB e definir budget de precache PWA no CI.
- **F0748** (Tela/front) Criar --card-shadow/shadow-soft ou corrigir docs/DESIGN_SYSTEM.md para --shadow-sm/md.
- **F0750** (Processo/docs) Criar hover-glow-accent ou retirar do doc.
- **F0751** (Processo/docs) Criar hover-border-glow ou apontar doc para border-glow.
- **F0754** (Tela/front) tailwind.config.ts segue morto no Tailwind v4 (sem @config); carregar ou remover e registrar auditoria.
- **F0755** (Processo/docs) Alinhar tailwind.config.ts/components.json ao Tailwind v4 e registrar auditoria.
- **F0763** (CI/deploy) Registrar diagnóstico no plano e tirar o '|| echo' do Lighthouse em qa-exhaustive.yml.
- **F0767** (Tela/front) Migrar hex hardcoded para tokens ou corrigir a afirmação do doc.
- **F0779** (Processo/docs) Criar focus-ring-animated/focus-ring-pulse ou remover do doc e alinhar descrição do focus global.
- **F0780** (Tela/front) Doc diz Plus Jakarta Sans/Space Grotesk; código usa Inter/Sora. Atualizar doc.
- **F0787** (Tela/front) Corrigir docs/ARCHITECTURE.md (remover crm, listar SHARED_DIRS).
- **F0789** (Tela/front) Eliminar aviso de chunk >800 KB do vendor-excel (manualChunks).
- **F0796** (Processo/docs) Criar press-effect/click-bounce ou removê-los do doc.
- **F0797** (Tela/front) Trocar bg-gradient-to-_ por bg-linear-to-_ nas ocorrências restantes.
- **F0800** (Processo/docs) Zerar baseline (882) e ligar noUncheckedIndexedAccess em tsconfig.app.json; corrigir comentário de tsconfig.strict.json:2-3 (aponta check-typecheck-strict.mjs/typecheck-strict-baseline.json inexistentes).
- **F0801** (Tela/front) Migrar para hooks/services os 42 arquivos de components/pages com supabase.from/rpc direto (11 fora da baseline).
- **F0804** (Tela/front) Inventariar integrações sem provedor, dar flag em feature_flags, estados loading/vazio/indisponível/erro e teste 'sem provedor' a cada uma.
- **F0808** (Tela/front) Handler beforeinstallprompt + botão instalar e prompt de atualização (ou tirar do doc :1458-1467); corrigir includeAssets de vite.config.ts.
- **F0816** (Tela/front) Alinhar gcTime (10 min) com ADR-002 (15 min) ou corrigir o ADR.
- **F0819** (Tela/front) Alinhar staleTime (1 min) com ADR-002 (3 min) ou corrigir o ADR.
- **F0821** (CI/deploy) Migrar 260 ocorrências para tokens e criar lint/ratchet anti-regressão.
- **F0824** (Processo/docs) Migrar cores diretas para tokens com lint e usar variant glow-success nos botões salvar/confirmar.
- **F0826** (Tela/front) Corrigir docs/ARCHITECTURE.md:79 para src/routes/AppRoutes.tsx + lazyPages.ts.
- **F0827** (Tela/front) Remover 'as never' de RPCs já tipados em types.ts e comentar os restantes.
- **F0835** (Banco) Confirmar/configurar VAPID nos secrets; ligar new-device-alert a gatilho real (cron/trigger/front) e ter emissor com chamador.
- **F0836** (CI/deploy) Retenção dos .map: SENTRY_AUTH_TOKEN no build Vercel (não verificado) ou upload-artifact no CI.
- **F0837** (Processo/docs) Atualizar docs/ARCHITECTURE.md:11 e AGENTS.md §6 para React 19, Vite 8, Tailwind 4.
- **F0857** (Tela/front) Alinhar docs/DESIGN_SYSTEM.md:1094-1101 com valores atuais de src/index.css.
- **F0859** (Tela/front) Criar .no-transition/[data-no-transition] e alinhar doc (300/150ms) com código (250/200ms).
- **F0861** (Tela/front) Eliminar 3 any e zerar baseline de 882, promovendo flags para tsconfig.app.json.
- **F0862** (CI/deploy) Mover CSP completa de index.html para header em vercel.json (ou registrar no doc que só frame-ancestors vai por header).
- **F0865** (Tela/front) Mover BISDRData para arquivo de tipos e remover exceção pathNot do .dependency-cruiser.cjs.
- **F0870** (Banco) Levar ranking semanal e totais de portfólio para RPC/view SQL; orçamento de queries por tela.
- **F0871** (Tela/front) Mover hooks da raiz para subpastas de domínio ou atualizar ARCHITECTURE.md:28 para organização mista.
- **F0882** (Tela/front) Tipar quotePdfExporter.ts:131 e global.d.ts:10,19 para zerar o any.
- **F0890** (Banco) Fuso horário por usuário: coluna e aplicação nas datas e agendamentos.
- **F0894** (CI/deploy) Incluir check:data-layer no script ci e no pr-checks.yml. O arquivo de baseline não diminuiu.
- **F0897** (Banco) Ligar OnboardingTracking.tsx a onboarding_journeys/onboarding_steps com useQuery e useMutation. Hoje o estado se perde ao recarregar.
- **F0898** (Banco) Visualização de heatmap e de transições de navegação. Hoje só há agregado por rota.
- **F0900** (Tela/front) Restam 3 dangerouslySetInnerHTML de <style> CSS: mover para CSS ou corrigir a doc que diz 0. O BriefingNarrative já foi corrigido.
- **F0901** (Tela/front) Colunas mínimas e range+count em atividades, produtos e ranking. O select('\*') segue espalhado (296).
- **F0904** (Tela/front) Criar src/lib/db com helpers de paginação, ou registrar no ADR-010 que essa camada foi descartada.
- **F0905** (Tela/front) Paginar atividades e ranking com range+count, usar colunas mínimas em produtos e criar src/services/clientService.test.ts.
- **F0906** (Tela/front) Registro de decisão manter/migrar/deprecar por item (nenhum doc em docs/decisions sobre órfãos) e remover/usar export morto useOrderTrackingDetail.
- **F0912** (Tela/front) Trocar import estático de jspdf por await import() nos 4 arquivos e confirmar build sem modulepreload de vendor-pdf.
- **F0915** (Tela/front) Fila persistente de mutations (IndexedDB/persistQueryClient/background-sync) e resolução de conflito no servidor.
- **F0923** (CI/deploy) Ampliar A11Y_ROUTES a partir de AppRoutes, injetar sessão no CI e reduzir ignoreRules.
- **F0924** (CI/deploy) Injetar sessão autenticada de usuário de teste em a11y-sweep.yml/qa-exhaustive.yml para as rotas protegidas deixarem de ser puladas.
- **F0925** (CI/deploy) Injetar sessão (ou reaproveitar E2E_TEST_EMAIL/PASSWORD) no sweep do CI.
- **F0926** (Tela/front) Sweep autenticado, nomear botões icon-only sem rótulo e adicionar eslint-plugin-jsx-a11y.
- **F0929** (Tela/front) Teste de carga limite (milhares de ids via chunkedIn sem 414).
- **F0930** (Tela/front) Ampliar routes.ts, sessão no CI, remover supressões, nomear botões icon-only, teste de teclado.
- **F0931** (Tela/front) Idem F0930.
- **F0932** (CI/deploy) Sessão injetada no CI e routes.ts estendido às rotas críticas.
- **F0933** (CI/deploy) Executar sweep autenticado no CI e cobrir rotas críticas.
- **F0940** (CI/deploy) Bundle-size e lighthouse no ci-gate; budgets de queries e memória.
- **F0942** (CI/deploy) Assert de INP ou TBT como error, budgets de queries/memória, lighthouse/bundle obrigatórios no ci-gate.
- **F0943** (CI/deploy) Rodar graphify:contracts no CI, eliminar casts 'as unknown as' e promover a regra a error com ratchet.
- **F0945** (Tela/front) Promover exhaustive-deps a error e zerar os disables.
- **F0946** (Processo/docs) Zerar baseline (882→0), mover flags para tsconfig.app.json e remover tsconfig.strict.json.
- **F3466** (Tela/front) src/lib/db/pagedQuery não existe. useInfiniteQuery só está nas gravações de ligação, não nas listagens grandes. As consultas sem .range continuam cortando em 1.000 linhas sem aviso.
- **F3482** (Tela/front) Registrar os handlers de busca, nova venda e novo cliente. Hoje os atalhos chamam refs vazias porque ninguém usa o contexto.
- **F3488** (Tela/front) Adotar validador compartilhado nas 120 edge functions legadas da allowlist e esvaziá-la.
- **F3491** (Tela/front) Fila offline do SDR (IndexedDB) com sync ao reconectar; hoje só shell PWA e cache de leitura.
- **F4695** (Tela/front) Ação ou explicação para o botão 'Sem conta' do NextBestWinLossCard.
- **F4724** (Tela/front) A UI e o salvamento existem (user_app_settings com RLS, 4 policies), mas as escolhas não valem para 4 das 5 categorias nem para a janela de silêncio nos alertas locais. Só o push de segurança vindo de new-device-alert é suprimido.
- **F4729** (Tela/front) Quebrar RaceArena.tsx e Speedometer.tsx em subcomponentes/helpers (<400 linhas).
- **F4760** (Tela/front) Aplicar 'theme-config' ao iniciar o app, com um provider ou hook no App ou no MainLayout. Hoje só vale com a aba de skins aberta.
- **F4762** (Tela/front) Falta registrar os handlers de busca, nova venda e novo cliente, e o Escape segue vazio. O atalho de tema foi corrigido.
- **F4773** (Edge function) Falta quem gere as notificações: trigger, função ou edge que insira em rank_change_notifications.
- **F4779** (Tela/front) useSyncedSetting está ok. A segunda afirmação continua falhando porque useQueryPerformance não tem consumidor (ver F4772).

### Planejado e não iniciado (31)

- **F0627** (Processo/docs) Matriz botão→efeito→owner por módulo em docs/ continua inexistente.
- **F0635** (Tela/front) Fila offline persistente (IndexedDB + replay) para atividades com indicação na UI.
- **F0636** (Banco) Tabela de branding por tenant + hook + CSS vars. Observação: docs/qa/01-INVENTARIO.md:21 diz que o sistema não é multi-empresa; dono deve decidir se descarta.
- **F0649** (Banco) tenant_branding com RLS + aplicação no tema. Backlog baixo; sistema declarado não multi-empresa (docs/qa/01-INVENTARIO.md:21).
- **F0652** (Banco) Layout de telas de detalhe por perfil (tabela role+entidade, hook, editor).
- **F0657** (Banco) Tabela de layout de página por perfil (RLS, updated_at), hook, editor e aplicação.
- **F0725** (Tela/front) Componente de tour passo a passo usando data-tour, disparado do OnboardingChecklist.
- **F0728** (Tela/front) Remover alias Task e função legada deprecada migrando consumidores.
- **F0745** (Tela/front) Catálogo por rota sem campos de DoD e defasado (174 vs 185 rotas atuais).
- **F0776** (Tela/front) Criar catálogo DoD por rota (185 rotas atuais) e marcar etapa 70.
- **F0777** (Tela/front) Idem F0776: catálogo DoD por rota.
- **F0791** (Tela/front) Criar constantes TASK/GOAL/ORDER/... STATUS e substituir literais.
- **F0793** (Processo/docs) Produzir matriz botão→efeito (doc ou script).
- **F0838** (Processo/docs) Configurar Storybook ou documentar alternativa formal.
- **F0883** [dono] (Processo/docs) Projeto nativo (Capacitor ou React Native) e publicação nas lojas. Exige conta de desenvolvedor paga, por isso depende do dono.
- **F0884** (Processo/docs) Check-in por geolocalização, notas de voz gravadas, OCR de cartão e rotas. Nada disso existe.
- **F0886** (Processo/docs) Registro dinâmico de mini-apps internos. Não existe.
- **F0888** (Tela/front) Framework de i18n e arquivos de locale. Não existe.
- **F0889** (Processo/docs) Construtor genérico de páginas/apps com arrastar e soltar. Não existe.
- **F0914** (Banco) Coluna de fuso por usuário com RLS + hook aplicando fuso nas datas e agendamentos.
- **F0928** (Processo/docs) Criar suíte chaos (page.route abortando/atrasando Supabase) ou corrigir docs/reports/AUDIT_REPORT.md:53.
- **F3435** (Tela/front) Criar SettingsPanel ou remover a afirmação do doc.
- **F3436** (Tela/front) Criar SlideOverPanel ou remover do doc.
- **F3438** (Banco) Decisão nominal manter/migrar/deprecar dos 5 módulos citados (SmartImage etc.) ou corrigir doc.
- **F3439** (Tela/front) Criar PageErrorBoundary/withErrorBoundary ou corrigir docs (e o comentário que aponta arquivo inexistente).
- **F3440** (CI/deploy) Microinteractions e os demais 12 arquivos ui citados seguem ausentes; criar ou remover dos docs.
- **F3495** (Banco) Migration com as 5 colunas, types.ts, UI de preferências e envios respeitando cada flag.
- **F3496** (Tela/front) Criar src/components/auth/AuthFormCard.test.tsx (toggle de senha, envio, recuperação, erro/loading) e teste de useAuthForm.
- **F4733** (Tela/front) Tour guiado passo a passo para novos usuários continua inexistente; só há o checklist de progresso.
- **F4750** (Tela/front) Virtualizar listas em RankingCompetitivo, Relatorios, RelatorioAtividades e TopProductsRanking.
- **F4803** (Processo/docs) Criar tipo RechartsFormatter em src/types/recharts.ts e usá-lo no lugar de formatter:any, ou corrigir docs/reports/AUDIT_2026-07-13.md:55.

### Iniciado e abandonado (19)

- **F0646** (Processo/docs) Tabela manter/migrar/deprecar por item com owner e atualizar STATUS_100_ETAPAS:257.
- **F0656** (Tela/front) Tour guiado; persistir 'dispensar' do checklist; corrigir DOCUMENTACAO_SISTEMA.md:1299,1303.
- **F0740** (Processo/docs) Voltar a ≤155 ocorrências/122 arquivos e criar gate de teto no CI; regressão piorou.
- **F0744** (Edge function) Reduzir 'as unknown as' para ≤155 em src e ≤20 em functions; promover regra para error.
- **F0794** (CI/deploy) check:data-layer falha (11 arquivos novos com acesso direto, 8 entradas obsoletas) e não roda no pr-checks.yml.
- **F0798** (Tela/front) Corrigir A_planos_execucao.md:91 (sessionHelpers/useSessionManagement ainda existem) e registrar decisão para os ~20 módulos restantes.
- **F0802** (Tela/front) Unificar PipelineBoard em um caminho (remover usePipelineDeals legado) e atualizar docs/estado/02_DOMINIO_CRM_PIPELINE.md:130-148, que cita arquivos apagados.
- **F0851** (Tela/front) Usar --busy/status-busy em indicador de presença real ou remover token.
- **F0854** (Tela/front) Ligar variante Badge 'inactive' a indicador de presença ou remover.
- **F0855** (Tela/front) Ligar variante Badge 'active' a indicador de presença ou remover token/variante.
- **F0907** (Tela/front) Apontar os 3 imports para '@/components/ui/skeleton', apagar src/components/atoms/skeleton.tsx e atualizar STATUS_100_ETAPAS.
- **F0910** (Tela/front) Consumir t() nos textos (menu, páginas); hoje trocar idioma não muda nada na UI.
- **F0911** (Tela/front) Framework (ou locales/\*.json), extração de strings e uso de t() nos componentes.
- **F0913** (Tela/front) Ligar t() aos textos e mover dicionários para locales/<lang>.json.
- **F4704** (Tela/front) Usar NavLink numa tela alcançável ou apagá-lo.
- **F4756** (Tela/front) Ninguém chama useCircuitBreaker, e nenhuma consulta liga circuitBreaker:{enabled:true}. Falta ativar numa chamada real ou apagar o código morto.
- **F4763** (Tela/front) useLogLoginAttempt continua sem consumidor. Falta usá-lo no login ou removê-lo junto com o reexport.
- **F4772** (Tela/front) Ninguém chama useQueryPerformance, então getQueryMetrics no AdminDashboard sempre volta vazio.
- **F4805** (Edge function) Integrar follow_up_notifications (escrita por job/trigger e leitura na UI) ou dropá-la por migration.

### Implementado com falha (21)

- **N033** [media] (Tela/front) 96 arquivos (149 ocorrências) fazem `const { data } = await supabase...` sem ler error: falha de leitura vira lista vazia/zero na tela e não lança para o React Query (o QueryCache global de App.tsx:46 nem chega a ver). Padronizar `if (error) throw error`.
- **N039** [baixa] (Tela/front) Selos de versão/qualidade inventados que sugerem motores inexistentes: 'IA Vision v2.4', 'AI Strategy Copilot v13.0', 'Arena Intel v14.0', 'Engine v4.2 Predictive', 'Scoring Engine v4.0', 'Tracking System v1.2', 'Revenue Intelligence 10/10', '10/10', 'Modo de…
- **F0663** (Tela/front) Usar <main> com <div role=alert> interno em main.tsx.
- **F0738** (Tela/front) Variantes glow-pulse/glow-pulse-success usam animate-pulse em vez de animate-glow-pulse; variante accent inexistente.
- **F0749** (Tela/front) Variant 'depth' aplica classe card-depth sem CSS; definir @utility ou remover.
- **F0784** (Tela/front) Classe glass-hover usada sem definição; definir @utility ou trocar por glass-card-hover.
- **F0785** (Tela/front) Classes gradient-primary/secondary/success/xp usadas sem @utility → elementos sem fundo gradiente.
- **F0822** (CI/deploy) Corrigir os 11 arquivos fora da baseline, limpar baseline e incluir check:data-layer no pr-checks.yml.
- **F0887** (Tela/front) A categoria em usePurchaseHistory ainda é tirada da primeira palavra do nome do produto. O mock do useClientVsIndustry foi resolvido.
- **F0922** (Banco) Para 14 tabelas assinadas fora da publicação: migration ALTER PUBLICATION supabase_realtime ADD TABLE (com RLS conferida) ou remover a assinatura morta.
- **F0927** (Tela/front) Remover fallback body do waitFor e assertar #root > \* visível antes do axe.
- **F3437** (Tela/front) Reaplicar 'theme-config' no boot (provider global); hoje a cor de destaque só vale após abrir /configuracoes.
- **F4720** (Tela/front) Unificar StrictMode e as duas implementações de PerformanceMonitor; corrigir docs (PageErrorBoundary, Devtools).
- **F4736** (Tela/front) Texto da tela diz 6 caracteres, schema exige 8; alinhar.
- **F4738** (Banco) Tabela security_alert_settings sem linha semente: a tela faz select .single() (erro) e o salvar só faz UPDATE por id → 'Settings not found'. Precisa seed/upsert. Histórico segue vazio.
- **F4740** (Tela/front) aria-label fixo 'Tema claro'; torná-lo dinâmico conforme o tema.
- **F4761** (Tela/front) Compartilhar o estado entre o toggle e o lembrete, por contexto ou store. O lembrete Pomodoro nunca dispara.
- **F4776** (Banco) Pôr security_alert_history na publication supabase_realtime (migration) ou trocar por polling. O hook assina eventos que nunca chegam.
- **F4783** (Tela/front) Guardar o SpeechRecognition num useRef e chamar abort() antes de criar outro e no cleanup.
- **F4798** (Tela/front) Criar RATE_LIMITS/TIMEOUTS/VALIDATION em src/constants/index.ts ou corrigir docs/DOCUMENTACAO_SISTEMA.md:1513 que os descreve.
- **F4801** (Tela/front) Corrigir docs/estado/09_HOOKS_SERVICES.md:29 (goalsService não existe) ou criar o serviço.

### Parado ou bloqueado (1)

- **F3489** (Processo/docs) Decidir manter como ferramenta manual documentada ou apagar o codemod one-shot.

### Não verificável (2)

- **F0879** (Banco) O deploy foi resolvido. Falta confirmar os secrets VAPID no painel e testar uma inscrição real: push_subscriptions está com 0 linhas.
- **L2384** [dono] (Processo/docs) Hooks citados que nunca existiram (useAICopilot, usePWA etc.)

## Vendas, cotações, pedidos e comissão

### Pela metade (existe, falta ligar) (54)

- **E040** [media] (Banco) Só a matriz de transição de status de comissão tem teste; cálculo, resolução de regra, split SDR, fallback 5% e consumidores do front seguem sem teste
- **N027** [media] (Tela/front) Página de orçamentos não trata erro (useQuotes, useQuoteSummary, useDealsForQuotes): em falha mostra 'Nenhuma Proposta Ativa'.
- **N029** [media] (Tela/front) Estoque não trata erro das 3 consultas; em falha mostra listas vazias.
- **N031** [baixa] (CI/deploy) Workflows de aprovação sem estado de erro: em falha mostra 'Nenhum workflow cadastrado' / 'Nenhuma solicitação'.
- **F2976** (Tela/front) Falta o upload do documento para gravar digital_signatures.file_url. Também não há ação de baixar.
- **F2980** (Tela/front) Os botões só levam para /agenda e /orcamentos. Não passam o cliente e não criam agendamento nem proposta já preenchidos com o cliente da previsão.
- **F2983** (CI/deploy) Matriz de aprovação multinível, com níveis e aprovadores por nível. Hoje é só um contador.
- **F2990** (Banco) Trocar as comparações que sobraram por WON_SALE_STATUSES: useLeadRouting.ts:124 (['won','completed'], sem 'closed'), TerritoryWars.tsx:28 e EnhancedTVMode.tsx:76 (só 'won'). Hoje essas telas omitem 86 vendas 'closed'.
- **F3007** (Banco) Usar o módulo em produção com dado real (e corrigir o fluxo multi-nível, ver F6069), ou arquivá-lo.
- **F3009** (Banco) Trocar .eq('status','won') por .in('status', WON_SALE_STATUSES) em TerritoryWars.tsx:28 e EnhancedTVMode.tsx:76, as duas usadas em /arena. Hoje elas deixam de fora as 86 vendas em 'closed'.
- **F3013** (Banco) Exercitar aprovações e assinatura com fluxo real, ou decidir arquivar o domínio.
- **F3028** (Banco) Função SQL canônica de venda ganha; migrar edges com listas próprias; fixtures/contract test front+edge+DB.
- **F3030** (Banco) Remover/usar commissions.sdr_commission_amount e padronizar escala numérica (quotes.total_value, sdr_commission_amount sem escala).
- **F3059** (Tela/front) Testes diretos de useSalesData e de useDashboardKPIs.
- **F3934** (Tela/front) Mostrar estado de erro nas queries metricsQ e historyQ de AdminQuoteConversionsPage.tsx.
- **F3936** (Tela/front) Tratar isLoading e isError em src/pages/CommissionRules.tsx.
- **F3937** (Tela/front) Bloco de orçamentos pendentes lendo quotes e estado de erro no CloserDashboard.
- **F3939** (Tela/front) Item de menu ou link para /fornecedores.
- **F3940** (Tela/front) Item na sidebar e estado de erro em Produtos.tsx.
- **F3953** (Banco) Engine (RPC/trigger) que avalie threshold_amount/auto_approve_below/threshold_percentage ao criar approval_request.
- **F3954** (Banco) Múltiplos produtos por venda/deal (deal_products/deal_items).
- **F3956** (Banco) Variante com SET ROLE authenticated, que exercitaria a RLS. Hoje está travada pela falta de grant ao exec-user.
- **F6019** (Tela/front) Ligar a classificação ABC à tela de Estoque, ou corrigir o doc. Hoje ela só existe em /analytics/abc.
- **F6026** (Tela/front) Lista navegável de orçamentos pendentes (enviado/rascunho) no Dashboard Closer. Hoje é só uma contagem.
- **F6030** (Tela/front) Renomear filtro salvo na UI (o hook updateFilter existe e ninguém chama) e compartilhar filtro.
- **F6031** (Tela/front) O texto fixo foi removido, mas o LTV do cliente comparado ao segmento não é calculado: LTVBySegment não recebe currentClientLTV/currentClientAvgTicket e esconde a comparação.
- **F6033** (Tela/front) Os parâmetros são salvos em user_app_settings, mas nenhum motor de churn/upsell lê a chave 'purchase-intelligence.thresholds'. Hoje salvar não muda nenhum resultado.
- **F6073** (Tela/front) E2E Playwright lista→detalhe→volta e redirect de /meus-pedidos.
- **F6078** (Banco) Coluna updated_at NOT NULL DEFAULT now() em quote_conversion_audit, por migration.
- **F6082** (Banco) Colunas created_at/updated_at em approval_decisions (append-only, impacto baixo).
- **F6089** (Banco) Coluna updated_at + trigger update_updated_at_column em document_signers.
- **F6091** (Banco) Coluna updated_at + trigger em order_items.
- **F6092** (Banco) Coluna updated_at (tabela de eventos, impacto baixo).
- **F6093** (Banco) updated_at e created_at NOT NULL em product_stock_log.
- **F6095** (Banco) Coluna updated_at (log append-only).
- **F6096** (Banco) updated_at e created_at NOT NULL.
- **F6097** (Banco) Coluna updated_at + trigger em sales_goals.
- **F6098** (Banco) Coluna updated_at + trigger em status_transitions.
- **F6099** (Banco) Coluna updated_at (append-only).
- **F6100** (Banco) updated_at; policies UPDATE/DELETE se corrigir item for requisito.
- **F6103** (Banco) Coluna updated_at + trigger em supplier_risk_assessments.
- **F6105** (Banco) created_at/updated_at + trigger em v4_callback_alerts.
- **F6115** (Banco) Produtor de orders.cancellation_reason e notes (fluxo de cancelamento) ou decisão de deprecar.
- **F6116** (Banco) Produtor de products.cost_synced_at, default_cost, delete_reason ou decisão de deprecar.
- **F6120** (Tela/front) Produtor ou decisão registrada para ~15 colunas mortas de sales.
- **F6122** (Banco) Campos address, notes e delete_reason no form/mutation de fornecedor ou deprecar.
- **F6127** (Banco) CHECK em quotes.status. O banco aceita valores fora da máquina de estados ('converted', 'won').
- **F6138** (Banco) Decidir a FK orders→profiles e documentar que o lock advisory foi trocado por FOR UPDATE + sequence.
- **F6155** (Tela/front) Só falta tirar a coluna inexistente `annual` do dicionário (DATA_DICTIONARY.md:4654).
- **F6157** (Banco) Descobrir por que o webhook não grava log (o parceiro não chama a URL?) e tirar `payload` do dicionário.
- **F6158** (Tela/front) Investigar a ingestão parada desde julho, resolver quote_sync_logs=0 e versionar a decisão do índice parcial vs global.
- **F6160** (Banco) Criar supplier_ratings (ou tirá-la do doc) e dar a supplier_orders um escritor.
- **F6166** (Banco) Asserts do avanço de orders_conversion_seq e de audit_logs=sales; versionar a simulação das 100 conversões.
- **F6171** (Tela/front) Adicionar expect sobre sales.status após a conversão.

### Planejado e não iniciado (24)

- **E017** [alta] [dono] (Banco) Nenhum gatilho revisa commissions quando a venda muda de valor, é cancelada ou recebe exclusão lógica; comissão pending de venda cancelada segue na fila [depende do dono]
- **E031** [alta] [dono] (Banco) Venda sem regra de comissão continua gerando comissão de 5% com rule_id NULL, sem aviso nem log (closer e SDR) [depende do dono]
- **E013** [media] [dono] (Edge function) receive-quote-webhook ainda mapeia cotação 'expired' para venda 'closed' (= ganho, gera comissão). O caminho da tela foi corrigido (#892: trigger leva expired→cancelled), o do parceiro não [depende do dono]
- **E016** [media] [dono] (Banco) Trigger de comissão faz INSERT sem ON CONFLICT com UNIQUE (sale_id, salesperson_id): refechar venda (ganho→reaberto→ganho) quebra o UPDATE da venda [depende do dono]
- **E025** [baixa] [dono] (Banco) quote_conversion_audit sem FK em quote_id/sale_id/order_id [depende do dono]
- **E044** [baixa] [dono] (Banco) Banco aceita venda de valor 0 (CHECK amount >= 0); só o navegador exige > 0 [depende do dono]
- **F2984** (Processo/docs) Schema, UI e cálculo de co-selling com split de comissão.
- **F2985** (Banco) Modelo de product_bundles e regras de empacotamento aplicadas ao orçamento.
- **F2986** (Tela/front) Motor de regras de preço aplicado ao orçamento.
- **F2989** (Banco) Os buckets privados comprovantes-financeiro, nfe-xml e nfe-certificados não existem. Pode não se aplicar a este projeto: o doc fala de um destino de migração.
- **F2995** (Processo/docs) Atribuir N co-vendedores por venda com percentual configurável e aplicar no cálculo de comissão.
- **F2998** [dono] (Edge function) Integração de faturamento inteira (precisa de decisão do provedor, conta e credencial).
- **F2999** (Tela/front) Módulo de CLM, faturamento e MRR/ARR inteiro.
- **F3008** (Tela/front) Usar currency/exchange_rate em cálculo ou exibição de cotações/vendas.
- **F3011** (Banco) Função/trigger que compare o valor com auto_approve_below e aprove automaticamente.
- **F3022** (Banco) Tudo: tabela deal_rooms com RLS, rota pública com token e UI para o cliente.
- **F3034** (Processo/docs) Spec E2E única lead→deal→orçamento→venda rodando no CI.
- **F3065** (Banco) Rodar e versionar o EXPLAIN ANALYZE do UPDATE de sales (custo por trigger e RLS) e decidir quais triggers consolidar.
- **F3946** (Edge function) Co-selling com múltiplos owners e split de comissão por deal.
- **F3949** (Banco) Tabela de câmbio histórico + job de atualização + conversão em relatórios.
- **F6123** (Banco) Migration ALTER COLUMN TYPE numeric(15,2) em toda a cadeia venda→pedido→comissão.
- **F6128** (Edge function) UI/edge que gravem e apliquem exchange_rate, billing_status e contract_start_date.
- **F6131** (Edge function) Campos de recorrência no formulário de item e cálculo de MRR.
- **F6303** [dono] (Edge function) Emissão e consulta de NF-e de ponta a ponta: tabela/coluna de NF, edge function, provedor fiscal (contrato e credencial), UI e uso do estágio nf_emitida.

### Iniciado e abandonado (12)

- **N035** [baixa] (Tela/front) Modelo de rastreio de pedido em 3 trilhas (operacional: compras→entregue; financeira: nf_emitida→quitado; pós-venda: suporte/nps) com helpers de formatação existe só com teste; /acompanhamento-pedidos não usa. Ligar à tela ou remover.
- **F3922** (Banco) Tela de cadastro de regras e aplicação automática no orçamento. A tabela existe vazia e sem nenhum uso.
- **F3943** (Tela/front) Reporter chamar pack-quote-to-sale-artifacts no onEnd em falha, ou corrigir doc dizendo que é manual.
- **F3951** (Banco) Tabela deal_products e uso real; DealProduct é stub de tipo sem consumidor.
- **F3958** (Banco) DROP FUNCTION notify_sale_completion (código morto).
- **F6111** (Edge function) Lógica e UI para min_mrr_threshold e auto_approve_below_discount.
- **F6132** (Tela/front) Preencher ou deprecar commissions.sdr_commission_amount e mostrar o split SDR/closer na UI.
- **F6140** (Banco) Decidir entre dar à tabela produtor (UI) e uso real em check*price_threats, ou dropá-la com \_tomb*.
- **F6148** (Edge function) Produtor que grave product_usage, ou decisão de remover a tabela.
- **F6151** (Tela/front) Fluxo de pedido a fornecedor (UI + mutation) que grave supplier_order_items, ou remoção.
- **F6152** (Banco) UI/mutation para criar e atualizar supplier_orders, ou remoção.
- **F6153** (Banco) Botão ou formulário em Fornecedores que chame createRiskAssessment, ou cálculo automático.

### Implementado com falha (24)

- **N084** [critica] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N085** [critica] (Edge function) Pedidos aprovados não chegam ao Promo Supply (supply_outbox acumula) enquanto o cron 125 estiver bloqueado
- **N071** [alta] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **N072** [alta] (Edge function) Análise de crédito da 1ª venda não chega ao Promo Finance (credit_outbox acumula) enquanto o cron 126 estiver bloqueado
- **N045** [media] (Banco) Condição NEW.status='completed' nunca dispara (vendas ganhas usam won/closed); follow-up pós-venda nunca criado em agenda_events
- **F3067** (Processo/docs) Ordenar por COALESCE(salesperson_id = X, false) DESC nos dois SELECTs, desempatar de forma determinística e cobrir com teste SQL.
- **F3928** (Banco) Na RPC, usar auth.uid() em vez de p_actor vindo do cliente e recusar quando quem aprova ou paga é o dono da comissão.
- **F6050** (Banco) Ficar com um único trigger de baixa e estorno em sales. Hoje os 3 descontam e estornam o mesmo estoque. Além disso, eles só olham status 'completed', que tem 0 linhas (as vendas ganhas usam won/closed), então na prática nada é baixado.
- **F6051** (Banco) Consolidar baixa e estorno num só trigger e remover update_product_stock e handle_stock_management. Também alinhar com os status won/closed.
- **F6059** (Tela/front) Propagar o erro em vez de devolver [], e buscar desconto e categoria em dado real (hoje o desconto é sempre 0 e a categoria é a 1ª palavra do nome do produto).
- **F6069** (CI/deploy) Contar as decisões contra required_approvers, avançar current_level e fechar só no último nível, de preferência numa RPC atômica.
- **F6072** (Banco) Unificar a fonte de estoque (inventory_levels × products.stock_quantity), ligar as vendas a ela e tornar a movimentação atômica com checagem de erro.
- **F6079** (Banco) Policy SELECT de quote_items via EXISTS em quotes; guard na rota /orcamentos; corrigir o DATA_DICTIONARY (admin_delete_quotes).
- **F6080** (Banco) Corrigir/remover a policy 'Users can enrich their own leads' (usar get_current_salesperson_id) e alinhar src/types/index.ts ao enum app_role. A rotação de chave e o gitleaks não foram verificados.
- **F6094** (Banco) Trocar SELECT aberto por EXISTS em quotes; updated_at+trigger; created_at NOT NULL.
- **F6104** (Banco) Trigger BEFORE UPDATE update_updated_at_column em v4_callback_alert_settings.
- **F6112** (Banco) Enviar currency no insert; câmbio/job; conversão. Hoje o Select de moeda é ignorado.
- **F6113** (Banco) Enum/CHECK canônico; remover deal_status; lead-scoring ainda usa 'fechado'; 'closed' conta como ganha.
- **F6117** (Banco) Produtor de billing_period; e product_id não está sendo gravado de fato.
- **F6119** (Banco) Enviar subscription_type no insert; produtor de contract_start/end_date ou deprecar.
- **F6121** (Banco) Gravar performed_by/reference_id; consolidar estoque em 1 trigger (hoje 3 triggers em sales baixam estoque).
- **F6139** (Banco) Corrigir check_price_threats (usar new_price, tirar a coluna message) e adicionar updated_at.
- **F6149** (Banco) Job ou trigger que agregue uso real em product_usage_summary, ou trocar os leitores por uma fonte real.
- **L2369** [dono] (Tela/front) Quem vê margem/custo

### Parado ou bloqueado (18)

- **F2993** [dono] (Tela/front) Integrar um provedor real de assinatura (exige contrato e credencial). O envio e o status continuam lançando erro de propósito.
- **F2997** [dono] (Banco) Integrar um provedor real de assinatura (contrato e credencial do provedor).
- **F3002** [dono] (Edge function) Integrar um provedor com callback assinado.
- **F3003** [dono] (Banco) Provedor real com envio por e-mail e callback assinado.
- **F3006** [dono] (Tela/front) Integrar o provedor de assinatura com callback.
- **F3015** (Banco) Retomar o envio do lado emissor (promogifts/V4) para receive-quote-sync; a fila não recebe nada desde julho.
- **F3016** [dono] (Tela/front) Upload do arquivo para um bucket (file_url), envio aos signatários por provedor e registro de signed_at.
- **F3945** [dono] (CI/deploy) Rodar invariantes em CI com secrets fora do environment pr-preview (ex.: job em main/schedule com environment próprio) — decisão do dono sobre secrets/CI.
- **F3955** (CI/deploy) Provar que os specs de concorrência executam de fato, sem skip por HAS_AUTH; hoje dependem dos secrets E2E no environment pr-preview.
- **F6055** [dono] (Edge function) Contratar e integrar um provedor de assinatura (edge function, segredo e callback assinado), ligar sendForSignature/updateSignerStatus e calcular signatureIntegrationConfigured a partir da configuração real.
- **F6070** [dono] (Banco) Provedor de assinatura (edge, segredo e webhook), ligação de envio/assinatura/status e ciclo de vida de contratos.
- **F6134** [dono] (Tela/front) Contratar e integrar um provedor de assinatura que atualize document_signers.status e signed_at.
- **F6136** [dono] (Banco) Bucket dedicado, upload com gravação de file_url e envio real a um provedor de assinatura externo.
- **F6137** [dono] (Tela/front) Ação real de assinar que respeite sign_order e atualize status/signed_at; updated_at com trigger.
- **F6141** [dono] (Banco) Aplicar a migration de drop com _tomb_, que depende de aval do dono, e corrigir o dicionário.
- **F6142** [dono] (Banco) Migration de drop com _tomb_, pendente de aval do dono.
- **F6169** (CI/deploy) Conta E2E de vendedor sem privilégio e troca dos test.skip(true) por asserts.
- **L2441** (Banco) PR #966 aberta: link do PDF do orçamento com host validado e URL assinada, resgate da #905

## WhatsApp, multicanal e voz

### Pela metade (existe, falta ligar) (14)

- **F3069** (Banco) /admin/conexoes continua sem credencial nem teste de canal (o teste fica em /multichannel). invalid_provider_credentials só sai quando o jsonb está malformado; o erro de auth do provedor não é mapeado para ele.
- **F3070** (Banco) Falta um leitor, com realtime, de whatsapp_conversations na UI da venda.
- **F3076** (Tela/front) Falta campo de idioma persistido nas configurações e leitura de relatórios por voz.
- **F3086** (Banco) whatsapp-inbound-webhook já está deployado, mas a ingestão só existe para Evolution (Meta/Twilio/Z-API não têm inbound) e nenhuma UI mostra a resposta. inbound_reply_events tem 0 linhas.
- **F3101** (Tela/front) O callback do provedor não atualiza whatsapp_conversations.status: ele fica sempre 'sent'.
- **F3118** (Tela/front) Mesmo gap de F3101: o callback não atualiza whatsapp_conversations.status.
- **F3129** (Banco) Envios agendados já têm backoff e teto (T15). Faltam: sequence-runner com atraso fixo de 15 min, sem teto, e retry para envios avulsos (useWhatsApp/teste).
- **F3960** (Tela/front) send-multichannel-message não manda StatusCallback/URL do webhook para Twilio/Z-API. A configuração nos consoles não é verificável.
- **F3969** (Banco) O cadastro fica em /multichannel, por vendedor, e não em /admin/conexoes; a RLS é dono ou admin/manager. Corrigir o runbook ou mover a gestão.
- **F3971** (Banco) Allowlist resolvida (twilio-\* deployadas). Faltam restringir a RLS a admin (se for a regra) e levar a gestão a /admin/conexoes; tabela sem credencial Twilio.
- **F3973** (Tela/front) Nada valida a credencial Twilio nem grava verified_at.
- **F6204** (Edge function) Gravar verified_at quando o teste de envio tiver sucesso e exibir o estado na UI.
- **F6206** (Banco) Índice UNIQUE parcial em provider_message_id.
- **F6215** (Banco) O insert ainda ignora o erro; não existe FK created_by; o doc ainda lista template_text.

### Planejado e não iniciado (5)

- **F3100** [dono] (Edge function) Integração OAuth Zoom/Meet/Teams e gravação automática: nada existe.
- **F3120** [dono] (Processo/docs) Integração Zoom inteira: OAuth, importação de gravações e UI.
- **F3127** [dono] (Processo/docs) Tudo: OAuth Zoom/Google/Microsoft, functions de reunião, tabela e UI.
- **F3959** [dono] (Edge function) Edge twilio-inbound-call com TwiML, número Twilio apontado para ela e UI de atendimento.
- **F3968** (Tela/front) Todo o dialer paralelo de 3 a 5 linhas: AMD, passagem da chamada ao vendedor e tela.

### Iniciado e abandonado (3)

- **F3104** (Tela/front) elevenlabs-stt já está deployada, mas não tem nenhum chamador no front.
- **F3123** (Tela/front) O STT ainda usa SpeechRecognition do navegador. Ligar o hook a elevenlabs-stt (já deployada) e confirmar o secret.
- **F6207** (Banco) Ninguém escreve nem lê call_metric_benchmarks. Criar quem escreve e quem lê, ou decidir o drop.

### Implementado com falha (9)

- **F3080** (Processo/docs) Runbook não foi corrigido: ainda chama TWILIO_TWIML_URL de URL pública obrigatória e cita a tabela 'calls', que não existe. A parte da allowlist foi resolvida (twilio-\* deployadas).
- **F3098** (Banco) A UI e o CHECK oferecem MessageBird, mas o envio cai em provider_not_supported. Implementar o case 'messagebird' ou tirar o provedor da UI.
- **F3972** (Processo/docs) A tabela 'calls' não existe e o runbook ainda aponta para ela. Corrigir para twilio_call_sessions/call_logs.
- **F6177** (Banco) Nada grava em channel_interactions: o painel /multichannel sempre mostra zero. Gravar no envio e no webhook, ou ler de outbound_messages.
- **F6202** (Banco) Segredos continuam em jsonb puro e são devolvidos ao navegador via select('\*'). Admin/manager lê, altera e apaga credenciais de qualquer dono.
- **F6203** (Tela/front) Implementar o case 'messagebird' ou remover MessageBird do catálogo, da UI e do CHECK.
- **F6205** (Banco) O doc continua dizendo FK → salespeople.id e não existe FK em analyzed_by. Corrigir o doc ou criar a FK para auth.users.
- **F6209** (Tela/front) Nenhum escritor de channel_interactions; faltam a coluna updated_at e o trigger dela.
- **F6213** [dono] (Banco) O SMS nunca é enviado, mas o toast diz que foi; o código usa random(). Precisa de provedor SMS (custo).

### Parado ou bloqueado (7)

- **F3089** [dono] (Banco) Functions já deployadas. Falta credencial Twilio real em channel_credentials e uma ligação real registrada.
- **F3113** [dono] (Processo/docs) Deploy resolvido. Falta credencial Twilio e uma ligação real.
- **F3119** [dono] (Banco) Cadastrar credencial real de provedor e fazer um envio real. Os crons de multicanal existem.
- **F3124** [dono] (Tela/front) whatsapp-inbound-webhook já deployado. Falta confirmar o secret WHATSAPP_INBOUND_WEBHOOK_SECRET e cadastrar uma credencial real (0 hoje).
- **F3126** [dono] (Banco) Item 1 resolvido (inbound deployado). Faltam o item 2 (credencial cadastrada) e o item 3 (envio real em outbound_messages).
- **F6184** [dono] (Banco) Bloqueio de deploy resolvido. Falta cadastrar a credencial Twilio real e ver uma ligação gravada em twilio_call_sessions/call_logs.
- **F6214** [dono] (Banco) Functions deployadas. Falta credencial Twilio: nenhuma sessão registrada.

### Não verificável (4)

- **F3081** (Processo/docs) Confirmar que o secret ELEVENLABS_API_KEY existe no projeto (precisa do painel ou da API de secrets).
- **F3083** (Processo/docs) Confirmar o secret e logs sem erro de env ausente. As 3 functions agora estão deployadas.
- **F6319** [dono] (Processo/docs) Confirmar secrets TWILIO\_\* e fazer um teste real. As functions agora estão deployadas.
- **L2366** [dono] (Banco) Webhook Z-API: apontar URL com token no console

## Win-Loss e competitivo

### Pela metade (existe, falta ligar) (20)

- **F3140** (Banco) Criar tela ou fluxo de escrita para competitors_pricing (só tem leitura e policy SELECT). A tabela está vazia, então o radar fica sempre vazio.
- **F3147** (Banco) Tratar o erro da consulta (o hook ainda desestrutura só data). Sem nenhum call_insights com sentiment_score, o gráfico continua vazio.
- **F3148** (Banco) Criar um ponto que grave sales.script_variant. Sem isso o painel A/B fica sempre vazio.
- **F3156** (Banco) Adicionar os sinais 'single-threaded' e 'sem decisor' em calculate-deal-health, e usar ou remover deal_risk_signals (tabela existe sem nenhum uso).
- **F3162** (Banco) Functions e produtor já estão ativos. Faltam: remover ou corrigir o cron 264 do dispatcher, que dá 400 a cada 5 min; existir uma assinatura ativa real (a única é de teste e está inativa); calibração e insights saírem de 0.
- **F3165** (Tela/front) Falta estado de erro: com erro do hook, WinLossAnalysis.tsx:40 só faz 'return null'. Hardcode, exportação e filtros já foram resolvidos.
- **F3166** (Banco) Hardcode removido e functions deployadas. Faltam dados reais: win_loss_insights e win_probability_calibrations continuam em 0, e o cron semanal de calibração ainda não rodou nenhuma vez.
- **F3175** (Tela/front) Criar testes em src/components/win-loss (0 de 62 arquivos) e ampliar os de hooks/win-loss.
- **F6216** (Banco) Gerar insights reais (a tabela está vazia e a mineração não roda desde 14/08, sem cron). Passar currentAssigneeName e currentAssigneeAvatar ao popover.
- **F6217** (Banco) Fazer mine-win-loss-patterns rodar (cron ou execução) e produzir insights. Sem insight não há onde comentar.
- **F6219** (Banco) Persistir e editar a largura por widget (a tabela só tem user_id, layout e updated_at). Registrar a decisão sobre o Apêndice A.
- **F6221** (Tela/front) O plano continua em array literal fixo ('Base de Dados Nativa (SINGU)'). Gerar a partir de dados reais ou assumir como conteúdo estático.
- **F6225** (Banco) A captura existe, mas nenhum deal tem concorrente gravado e analyze-win-loss não roda desde 14/08 (sem cron). O card de concorrentes continua vazio.
- **F6229** (Banco) A proteção foi feita (não apaga com lista vazia, checa erro e reporta o motivo). Falta a mineração rodar de fato e gravar insights: não há cron, e a última execução foi em 14/08.
- **F6230** (Banco) A captura do motivo existe, mas não foi usada (0 sales com loss_reason) e as análises não foram recalculadas. Os labels seguem degenerados.
- **F6242** (Banco) Gerar PDF real (application/pdf). O escopo pelo chamador já foi corrigido.
- **F6243** (Banco) Criar cron para mine-win-loss-patterns e fazer a função rodar de novo. Os padrões são de 14/08 e win_loss_insights continua com 0 linhas. A correção dos inserts e do apagar-antes-de-gravar já foi entregue.
- **F6283** (Edge function) Gravar deal_outcomes (motivo/notas) quando a venda é ganha ou perdida. Hoje só há dados de seed.
- **F6291** (Banco) A function está deployada e com cron semanal (job 258, segunda 04:00), mas ainda não houve nenhuma execução com sucesso: a tabela segue com 0. Conferir depois da primeira execução, em 07/12.
- **F6297** (Banco) O dispatcher está deployado e é acionado pelo drain, mas a tabela fica em 0: não há nenhuma assinatura ativa para entregar. Além disso, o cron 264 chama o dispatcher sem evento e recebe 400.

### Planejado e não iniciado (6)

- **F3157** (Edge function) Gravar o score de risco win/loss e as bandas de forecast, para haver histórico auditável. Hoje os dois só são calculados na hora.
- **F6259** (Banco) Migration adicionando updated_at NOT NULL DEFAULT now() e o trigger em public.price_alerts.
- **F6261** (Banco) Adicionar updated_at com trigger e tornar created_at NOT NULL. A tabela continua sem consumidor e com 0 linhas: candidata a remoção.
- **F6262** (Banco) Adicionar updated_at com trigger e tornar created_at NOT NULL. A tabela continua sem consumidor e com 0 linhas.
- **F6266** (Banco) Adicionar updated_at NOT NULL e o trigger em public.win_loss_analyses, que recebe upsert.
- **F6268** (Banco) Adicionar updated_at NOT NULL e o trigger em public.win_loss_insights, que recebe .update em useInsightAssignment.

### Iniciado e abandonado (3)

- **F3168** (CI/deploy) Remover o script ou corrigi-lo: ele aponta para outro projeto e traz um JWT anon de fallback no código.
- **F6288** (Edge function) Criar um produtor para win_calibration_buckets ou remover a tabela, que está órfã.
- **F6292** (Edge function) Criar um produtor para win_probability_deal_calibrations ou remover a tabela, que está órfã.

### Implementado com falha (15)

- **N023** [media] (Tela/front) 'Próximo melhor deal' do Win-Loss exclui só won/lost; vendas completed/closed (ganhas) e cancelled podem ser sugeridas como deal aberto a trabalhar.
- **N089** [media] (Edge function) Cron nunca chega à edge: trigger_internal_edge_job rejeita o nome (allowlist sobrescrita pela última migration aplicada); fila/rotina parada desde ~07:00 de 05/12
- **F3137** (Banco) Trocar o apaga-tudo por upsert/arquivamento: quando há insights novos, ainda apaga todos e source_insight_id das tasks vira NULL. Além disso, ainda não existe nenhum insight para gerar tarefa.
- **F3141** (Banco) Persistir closed_at em win_loss_analyses e usá-lo no hook no lugar de analyzed_at.
- **F3142** (Banco) O produtor existe, mas nenhuma assinatura feita pela UI consegue receber os eventos dele, então a DLQ nunca enche. Falta alinhar ALL_EVENTS do painel com winloss.deal.won/lost (ou fazer um produtor emitir critical_pattern/anomaly/perf_drop). Também falta remo…
- **F3143** (Banco) Usar sales.closed_at (ou closed_at persistido) no eixo de mês do heatmap em vez de analyzed_at.
- **F3149** (Tela/front) Uma assinatura criada na UI não tem efeito: o painel só oferece critical_pattern/anomaly/perf_drop e ninguém envia esses eventos ao dispatcher. O trigger de sales só produz winloss.deal.won/lost e ignora assinaturas que não os contêm. Falta oferecer winloss.d…
- **F3151** (Banco) As funções estão deployadas e as telas ligadas, mas o fluxo não fecha: os eventos que a UI deixa assinar não batem com os produzidos (won/lost), então não há entrega real para DLQ, replay ou timeline. O cron 264 dá 400 a cada 5 min. replay-batch está deployad…
- **F3155** (Banco) O produtor (trigger em sales → outbox → drain) só dispara se houver assinatura com winloss.deal.won/lost, e a UI não oferece esses eventos: nunca dispara. O cron 264 chama o dispatcher sem 'event' e falha (400) a cada 5 min. Nunca houve entrega real: outbox=0…
- **F3158** [dono] (Banco) Remover o cron 264 (winloss-webhook-dispatcher-5min), criado em 20261208300000_agenda_crons_orfaos.sql:80-82, que chama o dispatcher sem evento. Cadastrar uma assinatura ativa para winloss.deal.won/lost e provar uma entrega real.
- **F3975** (Banco) O cron 264 chama o dispatcher com corpo {scheduled_at} e falha com 400 'event required' a cada 5 min. Remover esse job (a entrega real já é feita pelo drain, cron 127) ou fazê-lo ler o outbox.
- **F6218** (Tela/front) Derivar o catálogo de win_loss_patterns, tirar atRiskFixtures do barrel e casar o badge com os padrões que a edge devolve.
- **F6227** (Banco) Carregar forças, fraquezas e objeções do battle card real (competitors_registry ou sales_enablement_assets), ou omitir a seção.
- **F6279** (Tela/front) Trocar DOMINANT_PATTERNS_LIST (fixture estática) por leitura real de win_loss_patterns e tirar o re-export do index.
- **F6302** (Banco) Corrigir NEW.name (coluna inexistente; usar NEW.label) e trocar app.functions_url, que é null, por trigger_internal_edge_job. A function notify-critical-pattern já está deployada.
