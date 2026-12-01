# IA, coaching e assistente

[Voltar ao índice](README.md)

170 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (11)

### F6308 · Sugestão de Battle Card ao detectar shift de sentimento é não-funcional (battleCardId hardcoded)

- **Tipo:** Componente
- **O que os docs afirmam:** O componente que sugere battle card ao detectar shift de sentimento usa um battleCardId fixo (hardcoded), não um lookup real baseado no sentimento/competidor detectado.
- **Fontes:** `itens_adicionais da crítica de completude (agente a22ddf2df487b771f)`
- **O que falta:** lookup real do battleCardId a partir do sentimento/competidor detectado no shift (hoje é a string fixa 'mock-id', que nunca resolve a um asset real — o componente fica sempre invisível nesse fluxo).
- **Evidência:** battleCardId hardcoded no componente de sugestão (sem lookup dinâmico); ver relatório do agente crítico a22ddf2df487b771f| cético: src/components/conversational/SentimentTimelineChart.tsx:232-235 — '<BattleCardSuggestion battleCardId="mock-id" competitorName="Concorrente Direto" />' dentro do bloco 'selectedShift' (exatamente o fluxo de shift de sentimento, linhas 211-238); BattleCardSuggestion.tsx:21-33 faz query '.eq("id", battleCardId)' e :35 'if (isLoading \|\| !asset) return null' — como 'mock-id' nunca bate com um UUID real em sales_enablement_assets, o componente nunca renderiza nada; é literal string fixa, não lookup dinâmico por sentimento/competidor. (Nota: há outro uso legítimo e funcional em CompetitorMentionsCard.tsx:92-95 com group.battleCardId real, mas esse NÃO é o fluxo de 'shift de sentimento' reivindicado pelo item.)

### F1097 · Voice notes com transcrição

- **Tipo:** Componente
- **O que os docs afirmam:** Falta notas de voz transcritas.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:118`
- **O que falta:** Gravador de áudio (MediaRecorder) em atividade/nota, upload para bucket privado, função de transcrição deployada (na allowlist deploy.yml:144) e texto transcrito salvo na atividade (coluna/tabela com RLS).
- **Evidência:** ausente: grep -rn 'MediaRecorder\\|getUserMedia' src/ → 0 resultados; grep -rni 'voice_note\\|voiceNote\\|nota de voz\\|audio_note' src/ supabase/functions → 0. O que existe é SpeechRecognition do browser para navegação/assistente por voz (src/hooks/useVoiceNavigation.ts:50-69, src/hooks/useElevenLabsVoice.ts:200) e transcrição apenas de gravações de chamada já enviadas como arquivo (src/hooks/conversational/useTranscribeRecording.ts:10 → transcribe-call-recording, que está fora da allowlist .github/workflows/deploy.yml:144). docs/GAPS_CLASSE_MUNDIAL.md:118 continua listando como gap.| cético: Confirmado. ausente: grep -rln 'MediaRecorder\\|getUserMedia' src → 0 resultados; grep -rli 'voice_note\\|voicenote\\|nota de voz\\|audio_note\\|voice-note' src supabase → 0. SpeechRecognition só aparece em src/hooks/useVoiceNavigation.ts e src/hooks/useElevenLabsVoice.ts (navegação/assistente por…

### F1101 · Decisão reprocess_confidence=0.4 a formalizar

- **Tipo:** Doc/config
- **O que os docs afirmam:** Formalizar decisão reprocess_confidence=0.4 (decisão de negócio avulsa).
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:284-284`
- **O que falta:** O dono decide a regra (limiar de confiança para reprocessar), ela é documentada e um consumidor é implementado (constante/coluna lida por diarize-call-recording ou process-call-recording-ingest).
- **Evidência:** ausente: grep -rn reprocess_confidence src supabase scripts → 0 resultados; única ocorrência é docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:286 ('Aguarda operador'). Nenhuma função ou constante consome o valor 0.4 (grep '0\.4' em diarize-call-recording e process-call-recording-ingest → 0).| cético: Busca em todo o repo: grep -rn 'reprocess_confidence\\|reprocessConfidence\\|REPROCESS_CONF' → só docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:286 ('Aguarda operador'). Nenhum limiar 0.4 de confiança em functions ou src (grep -rnE 'confidence.{0,40}0\.4' → 0). Também não aparece em tables.md nem functions.md do banco real.

### F3593 · Extração de stakeholders única

- **Tipo:** Edge function
- **O que os docs afirmam:** Duas extrações de stakeholders.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:136`
- **O que falta:** Falta consolidar as duas extrações em uma única function.
- **Evidência:** pasta supabase/functions/extract-stakeholders/index.ts ausente| cético: A unificação não foi feita. Continuam existindo duas functions separadas: supabase/functions/extract-deal-stakeholders (invocada em src/hooks/deal-intelligence/useDealStakeholders.ts:143) e supabase/functions/extract-committee-from-call (invocada em src/hooks/deal-intelligence/useCommitteeCoverage.ts:163).

### F1113 · Health-check de secrets de IA (LOVABLE_API_KEY, ELEVENLABS_API_KEY)

- **Tipo:** Edge function
- **O que os docs afirmam:** NÃO VERIFICÁVEL: cofre fora do repo; função health existe em config.toml:77.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:174`
- **O que falta:** Endpoint protegido (admin) que diga se LOVABLE_API_KEY e ELEVENLABS_API_KEY existem (só booleano, nunca o valor), incluído na allowlist.
- **Evidência:** supabase/functions/health/index.ts:17-27 retorna apenas {status, version, timestamp}; comentário :4-7 'Sem auth e sem acesso a banco'. ausente: grep 'LOVABLE_API_KEY\\|ELEVENLABS_API_KEY' supabase/functions/health/ → 0. config.toml:88-89 registra health com verify_jwt=false, mas health está FORA da allowlist deploy.yml:144.| cético: supabase/functions/health/index.ts:17-22 retorna só {status, version, timestamp}, e :4-7 diz 'Sem auth e sem acesso a banco'. ausente: grep -rn '!!Deno.env.get\\|Boolean(Deno.env.get' supabase/functions → 0 (nenhuma função reporta presença de env). health também está fora da allowlist de deploy.yml:144.

### F1122 · Gravação automática de reuniões Zoom/Meet/Teams

- **Tipo:** Integração externa
- **O que os docs afirmam:** zoom/meet/graph.microsoft = 0; ingestão só por upload (useUploadCallRecording) e gravação Twilio.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:78`
- **O que falta:** Nenhum artefato de integração com Zoom/Meet/Teams existe no código; seria preciso edge function OAuth+webhook de gravação na allowlist deploy.yml:144.
- **Evidência:** ausente: grep -rniE 'zoom\.us\|api\.zoom\|graph\.microsoft\|meet\.google\|google ?meet\|microsoft ?teams' src supabase scripts .github → 0 resultados. Única ingestão é upload manual: src/hooks/conversational/useUploadCallRecording.ts:40-49 (storage call-recordings) e :62-67 (insert call_recording_ingest_jobs); bucket existe (snapshot storage.md:8).| cético: Confirmado nesta sessão: grep -rniE 'zoom\|meet\|teams\|graph.microsoft' em src/supabase não achou conector; ls supabase/functions não tem pasta zoom/meet/teams. Único caminho de ingestão é upload manual: src/hooks/conversational/useUploadCallRecording.ts:1-85 (storage.from('call-recordings').upload + insert em call_recording_ingest_jobs + invoke process-call-recording-ingest). Nenhuma menção a OAuth/webhook de reunião em nenhum arquivo do repo.

### F1126 · Integrações Zoom/Meet/Teams

- **Tipo:** Integração externa
- **O que os docs afirmam:** Não iniciadas.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:214`
- **O que falta:** Integração inexistente, confirma veredito original.
- **Evidência:** ausente: grep -rniE 'zoom\.us\|api\.zoom\|graph\.microsoft\|meet\.google\|microsoft ?teams' src supabase scripts .github → 0 resultados; ls supabase/functions| grep -iE 'zoom\|meet\|teams' → 0. Doc docs/GAPS_CLASSE_MUNDIAL.md:29,56 lista como gap. \| cético: Mesma ausência de F1122: nenhum diretório ou referência a zoom/meet/teams em supabase/functions ou src.

### F1145 · Medição de consumo ElevenLabs

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Sem medição de consumo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:137`
- **O que falta:** Criar tabela de uso (ex.: ai_usage_logs) e gravar por chamada em elevenlabs-voice/index.ts e elevenlabs-tts/index.ts; expor em Admin.
- **Evidência:** ausente: grep -nE 'eleven\|tts_usage\|voice_usage\|ai_usage\|api_usage' snapshot tables.md → 0 tabelas de consumo. supabase/functions/elevenlabs-voice/index.ts (a function chamada pela UI, useElevenLabsVoice.ts:125) não registra consumo (grep -iE 'usage\|consum\|credit\|insert' → 0). Só elevenlabs-tts/index.ts:82 tem ctx.log('tts_generate', {text_len}) — log efêmero, e elevenlabs-tts não tem chamador em src (grep → 0).| cético: Nenhuma tabela/log de consumo de IA/voz existe no snapshot (grep -nE 'eleven\|usage\|consum' tables.md → 0). supabase/functions/elevenlabs-voice/index.ts (chamado pela UI real em useElevenLabsVoice.ts) não grava uso (grep usage/consum/credit/insert → 0). CORREÇÃO ao veredito original: elevenlabs-tts TEM chamador real em src/components/settings/AIAssistantSettings.tsx:76-77 (botão 'testar voz'), ao contrário do que a evidência original disse ('elevenlabs-tts não t…

### F1150 · LMS integrado (cursos, certificações)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta LMS.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:194`
- **O que falta:** Criar tabelas de cursos/módulos/progresso/certificações com RLS, hooks e página roteada com progresso por vendedor e emissão de certificado (pode reaproveitar skill_development_tracks como trilha).
- **Evidência:** ausente: ls tables/public/| grep -iE 'course\|certif\|lms\|learning\|lesson\|curso' → 0 resultados; grep -rln -iE '\bcourses?\b\|certifications?\|lms' src/ (excl. types.ts) → só falsos positivos de telemetria (TelemetryTopOffenders.tsx, TelemetryCharts.tsx, useGhostCar.ts); grep -iE 'course\|certif\|training' src/routes/AppRoutes.tsx → 0 resultados. O mais próximo é sales_enablement_assets com categoria 'training' (SalesEnablementHub.tsx:75), sem progresso nem certificação. \| cético: Confirmado: ls tables/public \| grep -iE 'course\|certif\|lms\|lesson\|quiz\|academ' → 0 resultados; grep -rn -iE 'quiz\|certif' src/components/enablement → 0. O artefato mais próximo é public.skill_development_tracks (tables/public/skill_development_tracks.md: skill, current_level, target_level, milestones jsonb, ai_plan) exibido em src/components/coaching/skills/SkillTrackCards.tsx, mas é plano de desenv…

### F3610 · Wrapper callAI único em _shared com withRetry + circuit breaker para 46 functions de IA

- **Tipo:** Service/lib
- **O que os docs afirmam:** Doc aponta 46 functions de IA sem breaker nem retry; ação: helper callAI em _shared migrando os 46 call sites.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:290,295,576`
- **O que falta:** Criar o wrapper callAI em _shared combinando ai-gateway.ts, withRetry e circuit-breaker, e migrar as ~45 functions de IA para ele.
- **Evidência:** arquivo callAI ausente em src/| cético: O mecânico procurou em src/ (lugar errado), mas o veredito se mantém no lugar certo: não há callAI em supabase/functions/_shared (grep -rn 'callAI' supabase/functions/_shared → 0). supabase/functions/_shared/ai-gateway.ts:4-9 só centraliza a URL (importado por 39 index.ts), sem retry nem breaker. _shared/retry.ts e _shared/circuit-breaker.ts existem, mas das 45 functions que chamam o gateway de IA só forecast-narrative/index.ts:7 usa withRetry e nenhuma usa o circuit breaker. Há callAI/callAi locais e duplicados (ai-agent-orchestrator/index.ts:124, analyze-stage-conversion/index.ts:53).

### F3611 · Log mínimo de uso para saídas efêmeras de IA

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** NÃO INICIADO: sem tabela de log (copilot, email composer, NBA, predictive, scoring-explain, salesperson-coaching).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:179`
- **O que falta:** Tabela ai_usage_log (com RLS e updated_at) e gravação de cada chamada nas functions copilot, email composer, NBA, predictive, scoring-explain e salesperson-coaching.
- **Evidência:** tabela/view "ai_usage_log" ausente do banco real (tables.md, views.md)| cético: Nenhuma tabela de log de uso de IA no banco real: tables.md só tem ai_agent_actions, ai_agent_runs, ai_narrative_cache e ai_sales_insights (linhas 21-24), nenhuma de uso/chamada; grep -rln 'ai_usage\|ai_call_log\|ai_request_log\|llm_usage' supabase/functions src → 0. As functions citadas não gravam nada: ai-copilot, ai-email-composer, next-best-action, predictive-intelligence e salesperson-coaching têm 0 .insert/.upsert; predictive-scoring-explain só faz upsert em lead_score_explanations (index.ts:212), que é resultado e não log de uso.

## Parcial (152)

### F1076 · Botão "Ver Timeline" do RelationshipHealthGraph

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:107-107`
- **O que falta:** Dar onClick real ao 'Ver Timeline' (RelationshipHealthGraph.tsx:306), abrindo as atividades do stakeholder ou do deal, ou remover o botão.
- **Evidência:** src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx:306-311: `<Button size="sm" ...><Search/> Ver Timeline</Button>` sem onClick/asChild/Link — botão morto permanece. Componente montado em src/pages/DealIntelligence.tsx:22,101 → AppRoutes.tsx:703 (/deal-intelligence).| cético: Confirmado: src/components/deal-intelligence/committee/RelationshipHealthGraph.tsx:306-311 tem <Button size="sm" className=...><Search/> Ver Timeline</Button>, sem onClick, asChild nem Link.

### F1080 · Botões/comandos sem handler real em ImprovementPlan

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo ImprovementPlan.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Dar handler real ao botão (ImprovementPlan.tsx:215), por exemplo criar tarefas a partir dos itens do plano, ou remover o botão.
- **Evidência:** src/components/competitive/ImprovementPlan.tsx:215-217: `<Button ...>Iniciar Transformação Digital</Button>` sem onClick — botão morto. Montado em src/pages/ArenaCompetitiva.tsx:62,373 → AppRoutes.tsx:807 (/arena).| cético: Confirmado: src/components/competitive/ImprovementPlan.tsx:215-217 tem <Button className=...><Sparkles/> Iniciar Transformação Digital</Button>, sem onClick. O componente está montado em src/pages/ArenaCompetitiva.tsx:62,373.

### F1082 · Botões/comandos sem handler real em IntelligenceSettings

- **Tipo:** Ação/botão
- **O que os docs afirmam:** A auditoria confirmou botões/comandos visíveis sem handler real no módulo IntelligenceSettings.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Persistir as preferências (Select e Switch) e implementar 'Salvar' e 'Resetar', ou marcar o dialog como 'em breve'.
- **Evidência:** src/components/purchase-intelligence/IntelligenceSettings.tsx: `<Switch defaultChecked />` :101 sem onCheckedChange, botões 'Resetar' :105-107 e 'Salvar Alterações' :108-110 sem onClick; grep -c "useState\\|useMutation\\|supabase\\|onValueChange\\|onCheckedChange" → 0 — nada é persistido. Montado em PurchaseIntelligenceHub.tsx:23,97 → src/pages/PurchaseIntelligence.tsx:7 → AppRoutes.tsx:701.| cético: Confirmado em src/components/purchase-intelligence/IntelligenceSettings.tsx: <Select defaultValue="realtime"> (:77) sem onValueChange, <Switch defaultChecked /> (:101) sem onCheckedChange, e os Buttons 'Resetar' (:105-107) e 'Salvar Alterações' (:108-110) sem onClick. O dialog está montado em PurchaseIntelligenceHub.tsx:23,97.

### F1086 · AI Sales Coach widget com Next Best Action no dashboard

- **Tipo:** Componente
- **O que os docs afirmam:** Widget dinâmico no dashboard com sugestões de "Next Best Action".
- **Fontes:** `docs/reports/AUDIT_REPORT.md:13-13`
- **O que falta:** Incluir 'ai_sales_coach' no DEFAULT_LAYOUT (src/hooks/dashboard/useDashboardLayout.ts:124) ou no dashboard principal. Criar um ramo isError em AISalesCoachWidget.tsx, em vez de mostrar 'Pipeline saudável' quando der falha. Tratar o error das queries do fallback local e sinalizar quando a sugestão vier do fallback (src/hooks/useNextBestAction.ts).
- **Evidência:** O widget existe e lê dado real. src/components/dashboard/widgets/AISalesCoachWidget.tsx:3,10 usa useNextBestActionQuery. Está registrado em src/components/dashboard/CustomizableDashboard.tsx:39,52. Rota: src/routes/AppRoutes.tsx:258 (/dashboard-custom). Menu: sidebarMenuData.ts:157. O hook src/hooks/useNextBestAction.ts:42-48 invoca a edge 'next-best-action', que está na allowlist (.github/workflows/deploy.yml:144) e existe em supabase/functions/next-best-action/index.ts. Faltam três fios. (1) O DEFAULT_LAYOUT em src/hooks/dashboard/useDashboardLayout.ts:124-185 não inclui 'ai_sales_coach', que aparece só no catálogo opcional (:115); o widget só surge no dashboard se o usuário o adicionar manualmente. (2) Não há estado de erro: o widget lê apenas {data,isLoading} (AISalesCoachWidget.tsx:10) e, em falha, mostra 'Pipeline saudável. Nenhuma ação crítica detectada agora.' (:78-82). (3) useN…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5098 · Coaching Impact (view coaching_impact_metrics)

- **Tipo:** Componente
- **O que os docs afirmam:** CoachingMetricsTable lê view coaching_impact_metrics (0).
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:191`
- **O que falta:** Nenhuma tela lê coaching_impact_metrics em produção: incluir coaching-impact-summary na allowlist ou ler a view direto em CoachingMetricsTable/CoachingImpactTracker.
- **Evidência:** src/components/analytics/coaching/CoachingMetricsTable.tsx:7,31-33 recebe só rankedData: CoachingData[] (useSalespersonCoaching), não lê a view. View existe (supabase/views.md:126). Único leitor: supabase/functions/coaching-impact-summary/index.ts:42, chamada por src/hooks/coaching/useCoachingImpact.ts:40; coaching-impact-summary ausente da allowlist (.github/workflows/deploy.yml:144, grep -cx → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5102 · Componente PlaybooksManager.tsx

- **Tipo:** Componente
- **O que os docs afirmam:** Doc lista o componente `PlaybooksManager.tsx` — gerenciador completo de playbooks.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:704-706`
- **O que falta:** Ligar onCreate em PlaybooksManager.tsx:187 a useCreatePlaybook (com diálogo de criação); hoje a tela vazia não permite criar playbook.
- **Evidência:** Montado em src/pages/Playbooks.tsx:2,24. src/components/playbooks/PlaybooksManager.tsx:187-191 renderiza PlaybookEmptyState sem onCreate; botão Criar só aparece com onCreate (PlaybookEmptyState.tsx:101-103). useCreatePlaybook (src/hooks/playbooks/usePlaybookMutations.ts:52) só é reexportado em src/hooks/usePlaybooks.ts:17, sem consumidor em componente. playbooks tem 0 linhas (stats.md:300).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5103 · Componente StuckDealsPanel ("Deals Presos") em Deal Intelligence

- **Tipo:** Componente
- **O que os docs afirmam:** Painel de Deal Intelligence lista deals presos pela lente de velocidade.
- **Fontes:** `docs/DEAL_RISK_CRITERIA.md:18`
- **O que falta:** Deployar recompute-stage-baselines (ou outro escritor de baselines) e agendar recompute + detect-stuck-deals via pg_cron; hoje o painel fica sempre vazio.
- **Evidência:** detect-stuck-deals na allowlist (deploy.yml:144), mas supabase/functions/detect-stuck-deals/index.ts:51-55,74-76 depende de stage_velocity_baselines; sem baseline p75=0 → classify 'watch' (:21-24) → continue. stage_velocity_baselines 0 linhas (stats.md:227), deal_velocity_alerts 0 (stats.md:192). Escritor recompute-stage-baselines fora da allowlist (grep -cx → 0); predict-deal-velocity só lê (index.ts:51-61). cron.md: grep -i 'stuck\|baseline\|velocity' → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5105 · Componente/tela IntelligenceCockpit (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** IntelligenceCockpit.tsx e LiveIntelligenceFeed.tsx exibem cards, feed e ações estáticas.| Doc: estatísticas fixas ("94%", "78%", "+22% menções") e 3 botões sem ação.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:222-222`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:62-62`
- **O que falta:** Ligar ScenarioSimulator a dados reais ou rotulá-lo como simulador manual, implementar/remover RelationshipGraph, trocar o feed mock e agendar generate-executive-briefing.
- **Evidência:** IntelligenceCockpit.tsx:28-36 usa useLatestBriefing/useDashboardKPIsPeriod (real), mas monta ScenarioSimulator (:180) com valores fixos 70/25/15 (ScenarioSimulator.tsx:31-33), simulação por setTimeout e multiplicadores fixos (:69-85) e badge 'AI Engine v4.2' (:103); RelationshipGraph (:316) é placeholder sem dado (RelationshipGraph.tsx:26-35); badge fixo 'Real-time Analysis' (:191). LiveIntelligenceFeed segue mock (ver F5106). executive_briefings 0 linhas (stats.md:276); cron.md grep -i briefing → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5106 · Componente/tela LiveIntelligenceFeed (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Fila canônica do handoff (onda 8): Separar LiveIntelligenceFeed em modo real e demo rotulado. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13.| Doc: "Simulation of live detection" com insights fixos ("Concorrente Detectado: SalesForce"). \| LiveIntelligenceFeed injeta insights fixos de Salesforce, objeção e sentimento após um timer, mas mostra REAL-TIME FEED. \| P073 NI: LiveIntelligenceFeed.tsx:21,50. \| Etapa 73 do plano de 100 etapas (auditoria 30/08; = P073 do handoff): Produção nunca apresenta feed fixo como evento ao vivo.
- **Fontes:** `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:384-384`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:102-102`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:194-210`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:166`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:740-740`
- **O que falta:** Alimentar o feed com eventos reais (call_critical_moments, detect-competitor-mentions) ou separar modo demo rotulado; hoje exibe insights inventados como tempo real.
- **Evidência:** src/components/conversational/LiveIntelligenceFeed.tsx:19 '// Simulation of live detection', :21-25 mockInsights fixos ('Concorrente Detectado: SalesForce'), :49-50 setTimeout injeta mock, :83 'REAL-TIME FEED'; sem hook/tabela. Montado em ConversationalIntelligenceHub.tsx:40,409.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5108 · Componente/tela NextBestActionPanel (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: "Concluir" e "Executar Play" sem ação; playbook com "case da TechCorp" fixo e fallback "65% de chance" (/deal-intelligence).| Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:106-106`, `docs/prod-readiness.md:1006`
- **O que falta:** Botões que persistam conclusão/execução, conteúdo de next-best-action (ou documentar a troca) e estado de erro quando a consulta falha.
- **Evidência:** src/components/deal-intelligence/NextBestActionPanel.tsx:2,13 lê só useDealHealth (deal_health_scores), não next-best-action; sem Button/onClick no arquivo (grep → 0); trata só isLoading (:15), falha cai em 'Sem recomendações para este deal ainda.' (:55); badge fixo 'IA Gerativa Live' (:48).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5111 · Componente/tela SDRConversationInsights (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Etapa 54 P: ApprovalQueue.tsx:54, SDRConversationInsights.tsx:6, LiveIntelligenceFeed.tsx:21, ArenaAITips.tsx:27, Speedometer.tsx:288, EliteCadenceAnalytics.tsx:95,112, useClientBI.ts:54.| Doc: sentimento 65/25/10 e objeções fixas ("Mock data for the demonstration"). \| SDRConversationInsights.tsx e ArenaAITips.tsx apresentam dados demo e tendência aleatória como inteligência. \| Sentimento 65/25/10 e objeções ("Preço muito alto" 14, "Sem tempo" 9…) fixos; renderizado em SDRDashboard.tsx:364 → /sdr. \| NÃO INICIADO: SDRConversationInsights.tsx:8,14 fixo; carregado em SDRDashboard.tsx:69-70.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:58`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:50-50`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:219-219`, `docs/estado/01_FRONTEND_ROTAS.md:345-345`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:63`
- **O que falta:** Derivar pontos fortes/fracos de conversation_analyses ou remover os dois textos fixos (linhas 34 e 40).
- **Evidência:** src/components/sdr/SDRConversationInsights.tsx:4,7 usa useConversationInsights (dado real) com estado vazio, mas :34 'Clareza na proposta de valor inicial.' e :40 'Lidar com hesitação de preço.' são textos fixos exibidos como insight sempre que há dado. conversation_analyses 0 linhas (stats.md:106).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5112 · Componente/tela VoiceControls (2 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Suporte a texto e voz no assistente com controles de voz integrados.| Doc lista o componente `VoiceControls.tsx` — controles de voz.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:186-186; docs/FUNCIONALIDADES_SISTEMA.md:193-193`, `docs/DOCUMENTACAO_SISTEMA.md:855-861`
- **O que falta:** STT via elevenlabs-stt com MediaRecorder (deployar a function) ou documentar STT do navegador como oficial; trocar isApiConfigured=true por detecção real.
- **Evidência:** STT usa SpeechRecognition do navegador (src/hooks/useElevenLabsVoice.ts:200-218); grep -rn 'MediaRecorder\|elevenlabs-stt' src → 0; elevenlabs-stt fora da allowlist (deploy.yml:144). useElevenLabsVoice.ts:75 'const isApiConfigured = true' hardcode; VoiceControls.tsx:39 ignora a prop (_isApiConfigured). TTS via elevenlabs-voice (na allowlist).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6309 · IntentTracker do resumo de chamada usa timestamps fabricados, não os reais da gravação

- **Tipo:** Componente
- **O que os docs afirmam:** O IntentTracker exibido no resumo de chamada usa timestamps fabricados/estimados em vez dos timestamps reais extraídos da gravação/transcrição da chamada.
- **Fontes:** `itens_adicionais da crítica de completude (agente a22ddf2df487b771f)`
- **O que falta:** extrair timestamp_sec real da gravação/transcrição (ex.: via metadata da transcrição IA) em vez da fórmula fixa 120+idx*45 e do valor fixo 300.
- **Evidência:** IntentTracker usa timestamps fabricados em vez dos reais da gravação; ver relatório do agente crítico a22ddf2df487b771f| cético: src/components/conversational/RecordingSummaryDrawer.tsx:42-50 — derivedIntents mapeado de objections_summary com ':47 timestamp_sec: 120 + idx * 45, // mock timestamp' (comentário explícito confirmando fabricação) e :52-60 segundo intent fixo com ':57 timestamp_sec: 300'; esses derivedIntents são passados para IntentTracker (:108) e SentimentTimelineChart (:112), que apenas exibem o valor recebido (IntentTracker.tsx:113-118 só formata o número, não calcula).

### F5114 · Narrativa IA do Forecast (ForecastNarrativeCard)

- **Tipo:** Componente
- **O que os docs afirmam:** ForecastNarrativeCard usa revenue-forecast-ai (index.ts:112-170) com LOVABLE_API_KEY; sem chave degrada para narrative="" silenciosamente.
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:118`
- **O que falta:** Retornar flag/erro quando a chave falta ou a IA falha e exibir aviso no card (critério exige erro visível).
- **Evidência:** supabase/functions/revenue-forecast-ai/index.ts:143 narrative='' e :147 só chama IA se LOVABLE_API_KEY existir, sem sinalizar ausência; erro da IA engolido em :218-219 (console.error). src/components/forecast/ForecastNarrativeCard.tsx:14 retorna null quando vazio — nenhum erro visível.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5115 · NLQ Widget no Dashboard

- **Tipo:** Componente
- **O que os docs afirmam:** DashboardNLQWidget.tsx usa useNLQ → nlq-query; mesma causa.
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:228`
- **O que falta:** Incluir nlq-query na allowlist (trocando outra, limite 100) para o widget responder perguntas em produção.
- **Evidência:** DashboardNLQWidget montado em src/components/dashboard/modules/AnalyticsModule.tsx:1,15; src/hooks/nlq/useNLQ.ts:53 invoke('nlq-query'); supabase/functions/nlq-query existe mas está fora da allowlist (deploy.yml:144, grep -cx nlq-query → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5116 · Próxima melhor ação (NextBestActionCard) persistente em todas as telas

- **Tipo:** Componente
- **O que os docs afirmam:** useNextBestAction tem 4 consumidores; não aparece em todas as telas operacionais.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:80`
- **O que falta:** Montar o card no layout principal ou nas telas operacionais (pipeline, clientes, tarefas).
- **Evidência:** NextBestActionCard tem um único consumidor: src/pages/VendedorDashboard.tsx:27,416; grep NextBestActionCard em src/components/layout → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1091 · Shared playbooks com versionamento

- **Tipo:** Componente
- **O que os docs afirmam:** Falta playbooks compartilhados versionados.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:142`
- **O que falta:** Tabela playbook_versions (playbook_id, version, snapshot jsonb, created_by, created_at) com RLS e updated_at; trigger que grave uma versão a cada UPDATE em playbooks ou playbook_items; UI de histórico e restauração em src/pages/Playbooks.tsx.
- **Evidência:** Os playbooks compartilhados existem. No banco real, tables/public/playbooks.md:7 mostra RLS ligada, com policy de SELECT USING true (:87) e escrita restrita por is_admin_or_manager (:57,:77). Leitura em src/hooks/sales/useSalesEnablement.ts:75-79 (from('playbooks') + playbook_items), usada em src/pages/Playbooks.tsx, src/components/pipeline/DealPlaybookModal.tsx e src/components/pipeline/DealCard.tsx. O versionamento está ausente. As colunas de playbooks.md:19-24 não têm versão. ls tables/public| grep playbook → expansion_playbooks, playbook_items, playbook_progress, playbooks (nenhuma playbook_versions). grep -rln 'playbook_version' src supabase → 0 resultados. grep -rn version src/hooks/playbooks src/components/playbooks → 0 resultados. useDuplicatePlaybook (src/hooks/playbooks/usePlaybookMutations.ts:79-97) só cria uma cópia '(Cópia)', sem histórico.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5118 · StrategicRecommendations: recomendações e "Execute Action"

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: recomendações fictícias (Acme, Global Tech, "SDR João") e "Execute Action" sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:64-64`
- **O que falta:** Botão que execute a recomendação (criar tarefa/ação ligada ao módulo), remover/rotular cards fixos e agendar generate-executive-briefing.
- **Evidência:** src/components/intelligence/StrategicRecommendations.tsx:6,31 lê executive_briefings via useLatestBriefing (0 linhas, stats.md:276; cron.md grep -i briefing → 0); botão de cada recomendação só faz navigate('/atividades') (:121); cards fixos intelligenceFeatures 'Market Signals'/'Enterprise' e 'Visitor ID'/'Real-time' (:8-27) de funcionalidades sem rota/edge.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1094 · UI useDealChatHistory: timeline de coaching no detalhe do deal

- **Tipo:** Componente
- **O que os docs afirmam:** Falta timeline de coaching no detalhe do deal para useDealChatHistory (UI atual: 4 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:56`
- **O que falta:** Montar a timeline de coaching (DealChatHistory) no card ou drawer do deal em /vendas (SaleHUDCard) ou em /deal-intelligence.
- **Evidência:** Hook usado: src/components/assistant/SalesAssistantChat.tsx:18 importa useDealChatHistory; componente src/components/assistant/DealChatHistory.tsx montado em DealPreviewCard.tsx:27,279 → SalesAssistantChat.tsx:21,309 → src/pages/Assistente.tsx → AppRoutes.tsx:946. Porém grep -rn "useDealChatHistory\\|DealChatHistory" src/pages/DealIntelligence.tsx src/components/deal-intelligence → 0 resultados: não há timeline de coaching no detalhe do deal, só dentro do assistente.| cético: DealChatHistory (src/components/assistant/DealChatHistory.tsx:34-50) tem estados de loading e vazio, lê deal_chat_history (useDealChatHistory.ts:34-35) e só é importado em DealPreviewCard.tsx:27, dentro do assistente. Não há tela de detalhe do deal: AppRoutes.tsx:1117-1120 redireciona /vendas/:id para /vendas. grep DealChatHistory em src/pages/DealIntelligence.tsx e em src/components/deal-intelligence → 0 resultado…

### F1095 · UI useNextBestAction: card persistente em todas as telas operacionais

- **Tipo:** Componente
- **O que os docs afirmam:** Falta card persistente em todas as telas operacionais para useNextBestAction (UI atual: 2 imports).
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:58`
- **O que falta:** Card compacto de Next Best Action no MainLayout ou nas telas /vendas, /clientes e /atividades, com loading, erro e vazio.
- **Evidência:** useNextBestAction é importado por 4 componentes (grep -rln "from '@/hooks/useNextBestAction'" src): ai/NextBestActionCard.tsx (montado em src/pages/VendedorDashboard.tsx), race/NextRaceActionCard.tsx (src/pages/RaceArenaHub.tsx), tasks/NextBestAction.tsx e dashboard/widgets/AISalesCoachWidget.tsx (DashboardCustom, AppRoutes.tsx:258); NextBestActionPanel em src/pages/DealIntelligence.tsx. grep -rn "NextBestAction" src/components/layout → 0: não há card persistente no layout/telas operacionais (Vendas, Clientes, Atividades).| cético: useNextBestAction é importado só por NextBestActionCard (VendedorDashboard.tsx:27), tasks/NextBestAction (Tarefas.tsx:3), race/NextRaceActionCard e AISalesCoachWidget. grep 'NextBestAction' em src/components/templates, src/components/layout, src/pages/Vendas.tsx, Clientes.tsx e Atividades.tsx → 0 resultados. Não há card persistente.

### F3573 · Agendamento (cron) generate-coaching-actions (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** NÃO INICIADO: X-Cron-Secret sem cron; 0 refs em migrations.| cron.job tem 11 jobs, nenhum chama função de IA; generate-coaching-actions tem auth X-Cron-Secret mas não há cron.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:175`, `docs/estado/06_DOMINIO_IA_COACHING.md:206-208`
- **O que falta:** Não há cron periódico, só disparo por trigger, e call_recordings está vazia em produção. Não verifiquei se public._internal_secrets tem 'coaching_cron_secret' e 'functions_base_url'. Sem essas chaves o trigger só emite WARNING (trigger_auto_coaching_on_recording:34) e não chama a function.
- **Evidência:** Não existe job pg_cron: grep -i coaching cron.md → 0 resultados. A function está deployada: allowlist em .github/workflows/deploy.yml:144, item 63 = generate-coaching-actions. O disparo acontece por evento, com dois triggers no banco real em public.call_recordings: triggers.md:64 (trg_auto_coaching_after_summary → trigger_auto_coaching_on_recording) e triggers.md:65 (trg_recording_generate_coaching). Os corpos fazem net.http_post para '/generate-coaching-actions' com X-Cron-Secret lido de public._internal_secrets: functions/public/trigger_auto_coaching_on_recording__12ae32cb1ec02d01.sql:29-43 e trg_recording_generate_coaching__12ae32cb1ec02d01.sql:22-34. O handler valida X-Cron-Secret contra coaching_cron_secret em supabase/functions/generate-coaching-actions/index.ts:49-65.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3574 · Agendamento (cron) semantic-reindex-batch (2 afirmações nos docs)

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** semantic-reindex-batch é edge batch sem cron e sem auth de cron; não tem invoke nenhum (nunca roda).| NÃO VERIFICÁVEL/provável NÃO INICIADO: reindex só pelo painel admin SemanticReindexPanel.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:167`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:173`
- **O que falta:** Falta deployar semantic-reindex-batch (hoje o painel manual recebe 404 em produção). Falta criar um job em pg_cron com auth de cron, ou decidir que o reindex é só manual. Falta popular semantic_index.
- **Evidência:** Sem agendamento: grep -i 'semantic\|reindex' cron.md → 0 resultados. Sem auth de cron: grep -ci cron supabase/functions/semantic-reindex-batch/index.ts → 0. A function está fora da allowlist: .github/workflows/deploy.yml:144 não contém semantic-reindex-batch. O único gatilho é manual: src/hooks/semantic/useReindexBatch.ts:26 invoca 'semantic-reindex-batch', e SemanticReindexPanel está montado em src/pages/AdminDashboard.tsx:29,207. A tabela public.semantic_index existe com RLS (tables.md:325).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3575 · Cron de cleanup_expired_narrative_cache

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** Limpeza de cache de narrativa sem cron nem chamador.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:89,177`
- **O que falta:** Falta o cron.schedule chamando public.cleanup_expired_narrative_cache() (migration e job em pg_cron).
- **Evidência:** A função existe no banco real: functions.md:129 (public.cleanup_expired_narrative_cache, retorna integer, grant service_role). O corpo faz DELETE FROM public.ai_narrative_cache WHERE expires_at < now() (functions/public/cleanup_expired_narrative_cache__12ae32cb1ec02d01.sql). A tabela existe com RLS (tables.md:23). Não há agendamento: grep -i narrative cron.md → 0 resultados. Não há chamador: grep -rn cleanup_expired_narrative_cache src supabase/functions → só types.ts. Nas migrations aparece apenas a criação e o grant (20260712222949:45, 20260831130000:645-647).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1099 · Bucket call-recordings usado pelo código e ausente no destino

- **Tipo:** Doc/config
- **O que os docs afirmam:** O código usa o bucket call-recordings (gravações de chamadas (upload/transcrição)), que não existe no destino.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:512-512`
- **O que falta:** Retenção dos áudios em call-recordings (cron ou função que apague os objetos vencidos e as linhas ligadas a eles) e teste de upload e leitura por role (o próprio vendedor, outro vendedor, manager).
- **Evidência:** O bucket existe no banco real: contexto/supabase/storage.md:8 (call-recordings, privado, 100 MB, MIME de áudio/vídeo). Policies por pasta auth.uid() ou admin/manager: policies.md:1028-1030. Código usa o bucket: src/hooks/conversational/useUploadCallRecording.ts e supabase/functions/transcribe-call-recording/index.ts, entre outras. A parte 'ausente no destino' está desatualizada. O critério também pede retenção e teste de upload por role, e os dois faltam. Retenção: o cron gc-call-recording-ingest-jobs (cron.md:15) chama fn_gc_call_recording_ingest_jobs (functions/public/fn_gc_call_recording_ingest_jobs__12ae32cb1ec02d01.sql:11-22), que só apaga linhas de public.call_recording_ingest_jobs, nunca objetos do storage. fn_apply_data_retention (fn_apply_data_retention__12ae32cb1ec02d01.sql:42,58) só faz DELETE FROM public.%I. Teste: supabase/tests/canonical_post_migration_assertions.sql:156,1…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1100 · Camada IA/coaching: análise/diarização de chamadas, copiloto, forecast, BI por papel, NLQ

- **Tipo:** Doc/config
- **O que os docs afirmam:** ARCHITECTURE descreve análise/diarização de chamadas, coaching intelligence, copiloto/assistente, forecast e BI por papel (BISDR/BICloser/BIVendedor/BIGestor) e busca semântica (NLQ).
- **Fontes:** `docs/ARCHITECTURE.md:44-46`
- **O que falta:** Colocar nlq-query, process-call-recording-ingest e transcribe-call-recording/summarize-call-recording na allowlist deploy.yml:144, liberando vagas (ex.: ai-copilot órfã), ou tirar /perguntar e o cron. Confirmar LOVABLE_API_KEY nos secrets.
- **Evidência:** BI por papel: rotas /bi-vendedor, /bi-sdr, /bi-closer, /bi-gestor em src/routes/AppRoutes.tsx:622-626; useBISDR.ts:86-106 lê sales/activities reais. Busca semântica: /busca AppRoutes.tsx:950, semantic-search NA allowlist. Coaching: useCoachingIntelligence.ts:36 → coaching-intelligence NA allowlist. Chamadas: analyze-call (useCallRecordings.ts:180) e diarize-call-recording (useDiarizeRecording.ts:9) NA allowlist. Lacunas: nlq-query FORA da allowlist deploy.yml:144 embora /perguntar (AppRoutes.tsx:948) a invoque em src/hooks/nlq/useNLQ.ts:53; ai-copilot FORA da allowlist e sem chamador (grep 'ai-copilot' src/ → 0); process-call-recording-ingest FORA da allowlist mas cron a cada minuto a invoca (cron.md:29 process-call-recording-ingest-1min); transcribe-call-recording e summarize-call-recording FORA da allowlist. Chave LOVABLE_API_KEY: NÃO VERIFICADO (cofre fora do repo).| cético: Confirma…

### F1102 · Feature flag ai_copilot liga PersonalAssistantDrawer (personal-assistant-stream)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc: MainLayout.tsx:81 depende de `feature_flags` (`ai_copilot`); useRaceSmartNotifications.ts:38 idem; edge `ai-copilot` sem chamador, drawer usa `personal-assistant-stream`.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:170-170`
- **O que falta:** Remover supabase/functions/ai-copilot (órfã) ou dar a ela um chamador. Opcional: criar a linha ai_copilot em feature_flags para deixar o estado explícito.
- **Evidência:** src/components/templates/MainLayout.tsx:81 useFeatureGate('ai_copilot') e :213-217 monta <PersonalAssistantDrawer/>; src/hooks/useFeatureFlags.ts:110 fallback=true (ligado por padrão sem linha). Banco: feature_flags tem RLS e 1 linha (contexto/supabase/stats.md:148), seed é race_smart_notifications (migrations.md:637) → não há linha ai_copilot, estado = default ligado. Drawer invoca personal-assistant-stream (src/hooks/assistant/usePersonalAssistant.ts:12,28,50 SSE) que ESTÁ na allowlist deploy.yml:144. useRaceSmartNotifications.ts:36 usa race_smart_notifications, não ai_copilot (doc incorreta). ai-copilot: sem chamador (grep src/ → 0) e FORA da allowlist — nem usada nem removida.| cético: Confirmado. src/components/templates/MainLayout.tsx:81 chama useFeatureGate('ai_copilot') e :213-217 monta <PersonalAssistantDrawer/>. src/hooks/useFeatureFlags.ts:110-117 usa fallback=true, ou seja, …

### F1104 · NLQ e explicações win/loss armazenadas no browser

- **Tipo:** Doc/config
- **O que os docs afirmam:** Perguntas/respostas de NLQ e explicações win/loss são armazenadas no browser (localStorage).
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:197-197`
- **O que falta:** Apagar as entradas vencidas ao gravar ou ao carregar, em src/hooks/win-loss/useInsightExplanation.ts, e remover a chave 'wl-insight-explain-v1' no signOut (src/contexts/AuthContext.tsx:130).
- **Evidência:** NLQ está ok: sessionStorage com no máximo 10 itens (src/hooks/nlq/useNLQ.ts:6-7,17,28). Win/loss não: a chave 'wl-insight-explain-v1' fica em localStorage (src/hooks/win-loss/useInsightExplanation.ts:5,16,23). O TTL de 24h só filtra na leitura (:31-37). Ao gravar (:52-54), o código relê o cache inteiro, inclusive as entradas vencidas, e regrava tudo. Não há poda nem removeItem dessa chave (grep -rn 'wl-insight-explain' src → só a linha 5). O signOut (src/contexts/AuthContext.tsx:130-142) limpa o estado e caches.delete('api-cache'), mas não essa chave, então as explicações de IA continuam no navegador sem prazo e passam para o próximo usuário.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1105 · Rotulagem de funções heurísticas como regras (não "IA")

- **Tipo:** Doc/config
- **O que os docs afirmam:** DIVERGENTE (rótulo): metrics, question-quality, objection-handling, competitor-mentions, coaching-intelligence, automation-suggestions, coaching-impact.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:178`
- **O que falta:** Trocar 'IA' por 'regras'/'análise automática' nos textos da UI (CoachingIntelligenceHub.tsx:77 e cards relacionados), ou ligar essas funções ao gateway.
- **Evidência:** Confirmado heurístico: grep LOVABLE em coaching-intelligence, analyze-objection-handling, analyze-conversation-metrics, analyze-question-quality, detect-competitor-mentions, automation-suggestions, coaching-impact-summary → 0 resultados. Docs já rotulam: docs/estado/06_DOMINIO_IA_COACHING.md:233-247 ('Sem provedor — heurística'). UI ainda rotula como IA: src/components/coaching/CoachingIntelligenceHub.tsx:77 'priorização automática por IA' (hook coaching-intelligence sem provedor). Sidebar/menus mantêm 'Inteligência de Chamadas' (sidebarMenuData.ts:151).| cético: Confirmado. Nenhum dos 7 index.ts (coaching-intelligence, analyze-objection-handling, analyze-conversation-metrics, analyze-question-quality, detect-competitor-mentions, automation-suggestions, coaching-impact-summary) tem referência a LOVABLE, ai-gateway ou callAI (grep → none). A UI ainda chama de IA: src/components/coaching/…

### F1109 · Webhook externo twilio-call-status ausente do config.toml (verify_jwt=true por padrão)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Função com papel "callback Twilio" não está em supabase/config.toml, logo fica com verify_jwt=true e rejeitaria 401 chamadores externos sem JWT Supabase. Doc marca como pendente de correção.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:67-77`
- **O que falta:** Colocar as 3 funções Twilio na allowlist deploy.yml:144, ou declarar o módulo inativo e esconder o click-to-call.
- **Evidência:** Gap do doc já corrigido: supabase/config.toml:79-80 `[functions.twilio-call-status] verify_jwt = false`; função valida X-Twilio-Signature (supabase/functions/twilio-call-status/index.ts:3,113,121-131 → 401 invalid_signature). Porém twilio-call-status, twilio-call-twiml e twilio-click-to-call NÃO estão na allowlist .github/workflows/deploy.yml:144 → não deployadas em produção.| cético: supabase/config.toml:79-80 tem [functions.twilio-call-status] verify_jwt = false, e a assinatura é validada em supabase/functions/twilio-call-status/index.ts:129-131 (401 invalid_signature). Mas twilio-call-status, twilio-call-twiml e twilio-click-to-call estão FORA da allowlist de deploy.yml:144 (conferido), e mesmo assim src/hooks/dialer/useClickToCall.ts:46 invoca twilio-click-to-call. Nenhuma doc registra que o Twilio foi desligado de propósito (docs/agentes/mapa-do-sistema.md:76 ainda o lista como int…

### F1110 · Webhook externo twilio-call-twiml ausente do config.toml (verify_jwt=true por padrão)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Função com papel "callback Twilio (retorna TwiML)" não está em supabase/config.toml, logo fica com verify_jwt=true e rejeitaria 401 chamadores externos sem JWT Supabase. Doc marca como pendente de correção.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:67-78`
- **O que falta:** Mesma ação de F1109: entrar na allowlist ou declarar o Twilio inativo.
- **Evidência:** Gap do doc já corrigido: supabase/config.toml:82-83 `[functions.twilio-call-twiml] verify_jwt = false`; assinatura validada em supabase/functions/twilio-call-twiml/index.ts:3,112,118-128 (401 invalid_signature). URL é montada por twilio-click-to-call/index.ts:204. As três funções Twilio estão FORA da allowlist deploy.yml:144.| cético: supabase/config.toml:82-83 tem [functions.twilio-call-twiml] verify_jwt = false, e a assinatura é validada em supabase/functions/twilio-call-twiml/index.ts:11,126-127. A função está FORA da allowlist de deploy.yml:144.

### F1111 · AI agents autônomos (respondem leads sozinhos)

- **Tipo:** Edge function
- **O que os docs afirmam:** Falta agentes IA autônomos.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:170`
- **O que falta:** Deployar ai-agent-orchestrator, criar um gatilho inbound (webhook WhatsApp/email ou cron) que inicie a execução com auto_execute e enviar a resposta pelo canal, com log em ai_agent_actions.
- **Evidência:** Existe supabase/functions/ai-agent-orchestrator/index.ts (SYSTEM_PROMPT 'agente de vendas autônomo' :110; requires_approval/auto_execute só admin-manager :183-197), hooks src/hooks/agents/useStartAgentRun.ts:22 e useApproveAgentRun.ts:17, página /agentes (src/routes/AppRoutes.tsx:951 → AIAgents.tsx), tabelas ai_agent_runs/ai_agent_actions com RLS (tables/public/ai_agent_runs.md) e 0 linhas (stats.md:177). Mas: ai-agent-orchestrator FORA da allowlist deploy.yml:144 (não deployada), sem cron (cron.md → 0), e nenhum gatilho inbound chama IA (whatsapp-inbound-webhook sem LOVABLE, também fora da allowlist). Não há agente que responda lead sozinho.| cético: Existem supabase/functions/ai-agent-orchestrator, os hooks src/hooks/agents/useStartAgentRun.ts:18 e useApproveAgentRun.ts:13 (invoke), a rota /agentes (src/routes/AppRoutes.tsx:951) e as tabelas ai_agent_runs/ai_agent_actions com RLS (tab…

### F3576 · B8 ai-hardening prompt injection (PR #268)

- **Tipo:** Edge function
- **O que os docs afirmam:** LEDGER: EM VOO, PR #268 OPEN fix/hermes-908799-prompt-injection-ai-fns.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/LEDGER_EXECUCAO_2026-10-14.md:17`
- **O que falta:** Das 6 functions endurecidas, só sales-assistant-chat está deployada. As outras 5 estão fora da allowlist de deploy.yml:144. As demais functions de IA não receberam a delimitação instrução/dado: grep -rln untrusted supabase/functions → só sales-assistant-chat. O ledger que mostra a PR como 'EM VOO/OPEN' está desatualizado.
- **Evidência:** A PR #268 foi mergeada: commit 485ac7bf0 (14/10/2026) é ancestral de HEAD (git merge-base --is-ancestor → ok). Mensagem: 'fix(auth): separa instrução de dado nas functions de IA e restringe papéis/auto_execute (A5 + #18) (#268)'. Ela tocou ai-agent-orchestrator, ai-copilot, generate-loss-coaching, run-retry-tests, sales-assistant-chat e stress-test-contracts. A delimitação está viva em supabase/functions/sales-assistant-chat/index.ts:351-385 (untrustedDataBlock, <dados_vendedor>, regra 'DADO não confiável'). sales-assistant-chat está na allowlist (deploy.yml:144, item 90).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3577 · Detecção de momentos-chave (preço, concorrente, objeção, próximo passo)

- **Tipo:** Edge function
- **O que os docs afirmam:** Falta detecção automática de momentos-chave em calls.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:32`
- **O que falta:** A cadeia automática depende de transcribe-call-recording, que está fora da allowlist (deploy.yml:144). Em produção, então, a detecção só roda pelo botão manual e se já houver transcript. call_recordings está vazia, então nunca rodou. Também não há trigger nem cron no banco chamando detect-critical-moments.
- **Evidência:** A detecção existe em supabase/functions/detect-critical-moments/index.ts. O enum moment_type (linhas 33-43) cobre objection, price_mention, competitor, next_step e outros, com timestamp_sec. A function grava em call_critical_moments (linhas 183-202). Ela ESTÁ na allowlist (deploy.yml:144, item 40), o que corrige o cético. A tabela existe com RLS (tables.md:55; tables/public/call_critical_moments.md:7). Na UI, src/hooks/conversational/useCriticalMoments.ts:73 invoca a function. O botão manual está em CriticalMomentsList.tsx:20, montado via RecordingSummaryDrawer.tsx:117 → ConversationalIntelligenceHub.tsx:541. O feed CriticalMomentsFeed está em src/pages/BIGestor.tsx:466. O disparo automático fica em useTranscribeRecording.ts:61, encadeado após a transcrição.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5120 · Edge function aggregate-coaching-scorecard (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `aggregate-coaching-scorecard` na categoria "Coaching" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error}".| 200 linhas; chamador: FE src/hooks/conversational/useCoachingScorecard.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_coaching_scorecards(0), salesperson_coaching_aggregates(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useCoachingScorecard.ts:70, useTranscribeRecording.ts:99. Erro de tipo legado (deno-typecheck-baseline.json). \| supabase/functions/aggregate-coaching-scorecard existe no repo (citada em …
- **Fontes:** `docs/API.md:108-108`, `docs/estado/10_EDGE_FUNCTIONS.md:311-311`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:40-40`, `docs/prod-readiness.md:266`, `docs/estado/06_DOMINIO_IA_COACHING.md:238`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:263-265` e mais 1
- **O que falta:** Deployar transcribe-call-recording (ou outro escritor de call_recordings.transcript) para o pipeline ter insumo.
- **Evidência:** aggregate-coaching-scorecard na allowlist e chamada por useCoachingScorecard.ts:66-70, mas só agrega call_conversation_metrics/call_question_analysis/call_objection_analysis/call_sentiment_timeline (aggregate-coaching-scorecard/index.ts:72-79), todos dependentes de diarização; diarize-call-recording/index.ts:197 exige transcript; único escritor de transcript é RPC update_call_recording_transcript chamada só por transcribe-call-recording (functions.md:373; transcribe-call-recording/index.ts:91), fora da allowlist. Insert do front não grava transcript (useCallRecordings.ts:166-175). call_coaching_scorecards 0 linhas (stats.md:180).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3578 · Edge function ai-agent-orchestrator (16 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Só com aprovação humana (parcial); auto_execute=false.| ai-agent-orchestrator exige aprovação humana (requires_approval); existe /agentes. \| Dialog em AgentLauncherDialog.tsx:30 via useStartAgentRun.ts:18. Edge function ai-agent-orchestrator; Lovable Gateway (index.ts:9,117). Nenhum run registrado. \| .from('leads') em ai-agent-orchestrator/index.ts:300 aponta para tabela inexistente. \| L531 P: ai-agent-orchestrator/index.ts:177-181. \| Com auto_execute=true, add_note/schedule_followup/update_lead_score executam via service role sem clamp 0-100 nem checagem de propriedade. \| Conjunto de edge functions do assistente/copilot de vendas. \| Catálogo API.md lista a edge function `ai-agent-orc…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:214`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:79`, `docs/estado/06_DOMINIO_IA_COACHING.md:223`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:100`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:275`, `docs/auditoria/RELATORIO_FALHAS.md:531-535` e mais 10
- **O que falta:** Falta deployar a function (fora da allowlist, então o front recebe 404). Falta trocar a relação 'leads' por uma tabela existente. Falta validar runs gravando em ai_agent_runs e ai_agent_actions.
- **Evidência:** supabase/functions/ai-agent-orchestrator/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/ai-agent-orchestrator/index.ts existe e está FORA da allowlist (deploy.yml:144). Ao contrário do que diz o veredito inicial, não é órfã: src/hooks/agents/useStartAgentRun.ts:22 e useApproveAgentRun.ts:17 invocam 'ai-agent-orchestrator'. O index.ts:294 faz .from('leads'), e public.leads não existe no banco real (`grep 'public.leads' tables.md` → 0).

### F3579 · Edge function ai-copilot (16 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** FAB em AICopilotFab.tsx:21 via useAICopilot.ts:68,124,161. Edge function ai-copilot; Lovable Gateway com LOVABLE_API_KEY (index.ts:114,201). Efêmero; secret NAO_VERIFICADO; zero rastro de uso.| ai-copilot aceita anônimo e consulta salespeople por salespersonId controlado pelo atacante usando service_role. \| context.page/context.extra concatenados no systemPrompt sem delimitação. \| Bons contraexemplos: ai-copilot e dispatch-webhook fazem getUser + checagem de ownership. \| ai-copilot órfã; copiloto real é personal-assistant-stream. \| Chamadas de IA sem cache geram custo repetido; recomenda cache por hash de contexto com TTL. \| ai-copilot tem 0 chamadores em src; useAICopilot não existe; …
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:220`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:277-302`, `docs/auditoria/RELATORIO_FALHAS.md:543-546`, `docs/auditoria/RELATORIO_FALHAS.md:384`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:212`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:751-766` e mais 11
- **O que falta:** A function é código morto (sem chamador e não deployada). Falta remover ou religar a uma UI, e corrigir os docs.
- **Evidência:** supabase/functions/ai-copilot/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/ai-copilot/index.ts existe e está FORA da allowlist (deploy.yml:144). Não tem chamador: `grep -rln "'ai-copilot'" src supabase/functions supabase/migrations` → 0. O hook useAICopilot e o AICopilotFab foram removidos no commit 9e4b2231a (PR #217). O copiloto real é PersonalAssistantDrawer (src/components/assistant/PersonalAssistantDrawer.tsx:22).

### F5121 · Edge function analyze-call (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Página ConversationalIntelligence.tsx via useCallRecordings.ts. Edge function analyze-call; Lovable Gateway (index.ts:30,58). Tabela vazia.| Pipeline de análise de gravações de chamada (transcrição, diarização, análise). \| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useCallRecordings.ts:180. Sobreposição com analyze-conversation/summarize-call-recording. LOVABLE_API_KEY. \| supabase/functions/analyze-call existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Doc: duas análises de IA da mesma ligação. \| 135 linhas; chamador: FE src/hooks/conversational/useCallRecordings.ts; verify_jwt true (default); tabelas tocadas (linha…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:229`, `docs/agentes/mapa-do-sistema.md:22,52`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:44-44`, `docs/prod-readiness.md:270`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:331-331`, `docs/estado/10_EDGE_FUNCTIONS.md:315-315` e mais 2
- **O que falta:** Deployar transcribe-call-recording e summarize-call-recording ou fazer analyze-call gravar call_recordings.transcript; checar erro nos inserts.
- **Evidência:** analyze-call funciona com transcript colado: useCallRecordings.ts:180 → analyze-call/index.ts:37-38 (erro sem chave), :58 call_transcripts, :114 call_insights (inserts sem checagem de erro). Mas pipeline transcrição→diarização→análise quebrado: useTranscribeRecording.ts:9-10 chama transcribe-call-recording e summarize-call-recording (:30), ambas fora da allowlist; analyze-call não grava call_recordings.transcript, então diarize-call-recording falha (index.ts:197).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5123 · Edge function analyze-conversation-metrics (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 162 linhas; chamador: FE src/hooks/conversational/useConversationMetrics.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_conversation_metrics(0). Classificação do doc: PARCIAL.| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useConversationMetrics.ts:85, useTranscribeRecording.ts:70. Heurística determinística (sem IA). \| supabase/functions/analyze-conversation-metrics existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Card ConversationMetricsCard.tsx:7 via useConversationMetrics.ts. Edge function analyze-conversation-metrics; sem provedor, heurística (index.ts:125). Não é IA; tabela vazia. \| C…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:317-317`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:46-46`, `docs/prod-readiness.md:272`, `docs/estado/06_DOMINIO_IA_COACHING.md:231`, `docs/API.md:259-259`
- **O que falta:** Origem de transcript/diarização em produção (deployar transcribe-call-recording).
- **Evidência:** Na allowlist e chamada por useConversationMetrics.ts:81-85; cálculo usa só call_recordings.diarization (analyze-conversation-metrics/index.ts:42,52); diarização depende de transcript gravado só por transcribe-call-recording (functions.md:373), fora da allowlist. call_conversation_metrics 0 linhas (stats.md:248).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5124 · Edge function analyze-objection-handling (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 261 linhas; chamador: FE src/hooks/conversational/useObjectionAnalysis.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_objection_analysis(0), call_objections(0), objection_library(0). Classificação do doc: PARCIAL.| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useObjectionAnalysis.ts:114, useTranscribeRecording.ts:89. Heurística por regex (sem IA). \| supabase/functions/analyze-objection-handling existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Cinco edge functions de análise de qualidade comercial. \| Card ObjectionHandlingCard.tsx:7 via useObjectionAnalysis.ts. Edge function analyze-object…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:318-318`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:47-47`, `docs/prod-readiness.md:273`, `docs/agentes/mapa-do-sistema.md:23`, `docs/estado/06_DOMINIO_IA_COACHING.md:233`, `docs/API.md:227-227`
- **O que falta:** Deployar transcribe-call-recording (ou outra origem de transcript/diarização).
- **Evidência:** Na allowlist e chamada por useObjectionAnalysis.ts:110-114; sem diarização devolve 'No diarization available' (analyze-objection-handling/index.ts:162-167); transcript só via transcribe-call-recording (functions.md:373), fora da allowlist. call_objection_analysis 0 linhas (stats.md:350).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5125 · Edge function analyze-question-quality (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 195 linhas; chamador: FE src/hooks/conversational/useQuestionAnalysis.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_question_analysis(0), call_questions(0). Classificação do doc: PARCIAL.| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useQuestionAnalysis.ts:117, useTranscribeRecording.ts:79. Heurística por listas de palavras (index.ts:13-17). \| supabase/functions/analyze-question-quality existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Card QuestionQualityCard.tsx:9 via useQuestionAnalysis.ts. Edge function analyze-question-quality; sem provedor (index.ts:155,163). Não é IA; tabelas vazias…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:320-320`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:49-49`, `docs/prod-readiness.md:275`, `docs/estado/06_DOMINIO_IA_COACHING.md:232`, `docs/API.md:228-228`
- **O que falta:** Deployar transcribe-call-recording ou outra origem de transcript e diarização.
- **Evidência:** Na allowlist e chamada por useQuestionAnalysis.ts:113-117; usa call_recordings.diarization (analyze-question-quality/index.ts:81,87); transcript/diarização dependem de transcribe-call-recording (functions.md:373), fora da allowlist. call_question_analysis 0 linhas (stats.md:182).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5126 · Edge function analyze-sentiment-timeline (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 251 linhas; chamador: FE src/hooks/conversational/useSentimentTimeline.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_sentiment_timeline(0). Classificação do doc: PARCIAL.| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useSentimentTimeline.ts:28, useTranscribeRecording.ts:53. LOVABLE_API_KEY. \| supabase/functions/analyze-sentiment-timeline existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 200. Status no doc: OK. \| Chart SentimentTimelineChart.tsx:64 via useSentimentTimeline.ts:27. Edge function analyze-sentiment-timeline; Lovable Gateway (index.ts:91,102). Tabela vazia. \| Falta análise de sentimento em tempo real. \…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:321-321`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:50-50`, `docs/prod-readiness.md:276`, `docs/estado/06_DOMINIO_IA_COACHING.md:234`, `docs/GAPS_CLASSE_MUNDIAL.md:33`, `docs/API.md:229-229`
- **O que falta:** Deployar transcribe-call-recording ou outra origem de transcript e diarização.
- **Evidência:** Na allowlist e chamada por useSentimentTimeline.ts:23-27; sem diarização retorna 'no diarization available' (analyze-sentiment-timeline/index.ts:88-92); pré-requisito depende de transcribe-call-recording (functions.md:373), fora da allowlist. call_sentiment_timeline 0 linhas (stats.md:351).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5127 · Edge function analyze-skill-gaps (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Summary SkillGapSummary.tsx:6 via useSkillGapAnalyzer.ts:106. Edge function analyze-skill-gaps; Lovable Gateway (index.ts:88,29). Tabelas vazias.| Catálogo API.md lista a edge function `analyze-skill-gaps` na categoria "Ops / Outros" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {assessments, error}". \| 187 linhas; chamador: FE src/hooks/coaching/useSkillGapAnalyzer.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): skill_assessments(0), skill_development_tracks(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/coaching/useSkillGapAnalyzer.ts:131. LOVABLE_API_KEY. \| supabase/func…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:242`, `docs/API.md:230-230`, `docs/estado/10_EDGE_FUNCTIONS.md:322-322`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:51-51`, `docs/prod-readiness.md:277`
- **O que falta:** Erro explícito sem LOVABLE_API_KEY, marcar plano de fallback em vez de salvar template como plano de IA e não gerar score 100 sem evidência.
- **Evidência:** Na allowlist, chamada por useSkillGapAnalyzer.ts:127-131 (rota /coaching-inteligente). analyze-skill-gaps/index.ts:172 Deno.env.get('LOVABLE_API_KEY')! sem checagem; :125-136 fallback com plano/milestones fixos persistido como ai_plan (:285-291); :220-225 score 100 quando não há coaching_opportunities (0 linhas, stats.md:143). skill_assessments/skill_development_tracks 0 linhas (stats.md:129,164).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3580 · Edge function calculate-committee-coverage (11 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc classifica como REAL. Chamador(es): FE hooks/deal-intelligence/useCommitteeCoverage.ts:193, useDealStakeholders.ts:107 (+1); FN extract-committee-from-call, extract-deal-stakeholders. Só SUPABASE_*.| supabase/functions/calculate-committee-coverage não passa no parser do Deno: byte U+0001. \| supabase/functions/calculate-committee-coverage existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| calculate-committee-coverage, calibrate-win-probabilities, calibrate-win-probability e coaching-impact-summary existem localmente mas não estão implantadas em nenhum projeto. \| calculate…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:61-61`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:281-281`, `docs/prod-readiness.md:287`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:307-307`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:249-261`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:181-181` e mais 5
- **O que falta:** Falta deployar a function: hoje recebe 404 e deal_committee_coverage fica vazia.
- **Evidência:** supabase/functions/calculate-committee-coverage/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/deal-intelligence/useCommitteeCoverage.ts, extract-committee-from-call, extract-deal-stakeholders| cético: supabase/functions/calculate-committee-coverage existe e está FORA da allowlist (deploy.yml:144). Tem chamadores reais: src/hooks/deal-intelligence/useCommitteeCoverage.ts, src/hooks/deal-intelligence/useDealStakeholders.ts, extract-committee-from-call/index.ts e extract-deal-stakeholders/index.ts.

### F3581 · Edge function coaching-impact-summary (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `coaching-impact-summary` na categoria "Coaching" com auth "Bearer manual · verify_jwt", método "só POST", payload "—" e resposta "JSON {error, summary}".| 115 linhas; chamador: FE src/hooks/coaching/useCoachingImpact.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): coaching_impact_metrics(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/coaching/useCoachingImpact.ts:40. Só agrega coaching_impact_metrics (RLS do usuário). \| supabase/functions/coaching-impact-summary não passa no parser do Deno: byte U+0001. \| supabase/functions/coaching-impact-summary existe no repo (citada em src/: sim); sonda…
- **Fontes:** `docs/API.md:109-109`, `docs/estado/10_EDGE_FUNCTIONS.md:341-341`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:70-70`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:285-285`, `docs/prod-readiness.md:295`, `docs/estado/06_DOMINIO_IA_COACHING.md:244` e mais 1
- **O que falta:** Falta deployar a function e popular coaching_impact_metrics.
- **Evidência:** supabase/functions/coaching-impact-summary/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/coaching/useCoachingImpact.ts| cético: supabase/functions/coaching-impact-summary existe e está FORA da allowlist (deploy.yml:144). O chamador é src/hooks/coaching/useCoachingImpact.ts.

### F3582 · Edge function elevenlabs-stt (16 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Há functions no repo não publicadas em produção; exemplo citado: elevenlabs-stt responde 404.| Existe no repo, mas health retorna 404 em produção. \| supabase/functions/elevenlabs-stt existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| elevenlabs-stt sem chamador e não deployada (docs/runbooks/elevenlabs.md:10-14). \| NÃO INICIADO. \| 0 chamadores (src, migrations e functions). DIVERGENTE. \| FAQ cita 404 por function não deployada. \| Speech-to-Text e Text-to-Speech via ElevenLabs para o assistente. \| PARCIAL (14/24 ainda órfãs): elevenlabs-stt segue com 0 chamadores. \| Catá…
- **Fontes:** `docs/RUNBOOK.md:43-44`, `docs/runbooks/elevenlabs.md:10-14,29,46-48`, `docs/prod-readiness.md:320`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:137`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:176`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:77` e mais 12
- **O que falta:** Falta deployar e ligar a uma UI de voz, ou remover. Não deu para verificar o secret ELEVENLABS_API_KEY.
- **Evidência:** supabase/functions/elevenlabs-stt/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/elevenlabs-stt existe e está FORA da allowlist (deploy.yml:144). Não tem chamador: `grep -rln "'elevenlabs-stt'" src supabase/functions supabase/migrations` → 0.

### F5138 · Edge function generate-coaching-actions (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Só via useAICopilot.ts:153. Edge function generate-coaching-actions; Lovable Gateway (index.ts:31,130); auth X-Cron-Secret. Sem cron agendado e sem UI própria.| Catálogo API.md lista a edge function `generate-coaching-actions` na categoria "Coaching" com auth "segredo interno (cron/service_role) + JWT do usuário · verify_jwt", método "só POST", payload "—" e resposta "JSON {error, ok}". \| Doc classifica como ÓRFÃ. Chamador(es): FN ai-copilot/index.ts:106. Diz ser chamada "por trigger via pg_net" — trigger não existe em migrations; só ai-copilot (órfã) chama. Duplica extract-coaching-actions. \| 218 linhas; chamador: DB trigger; edge: ai-copilot:98; verify_jwt true (default); tabelas tocada…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:240`, `docs/API.md:113-113`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:113-113`, `docs/estado/10_EDGE_FUNCTIONS.md:384-384`, `docs/prod-readiness.md:338`, `docs/estado/09_HOOKS_SERVICES.md:291-311` e mais 1
- **O que falta:** deployar ai-copilot na allowlist de deploy.yml ou dar a generate-coaching-actions um chamador alcançável em produção; hoje a cadeia é inalcançável.
- **Evidência:** supabase/functions/generate-coaching-actions está na allowlist ACTIVE (.github/workflows/deploy.yml:144). Único chamador: supabase/functions/ai-copilot/index.ts:106. 'ai-copilot' NÃO está na allowlist ACTIVE (confirmado por parse do bloco) nem aparece em src/ (grep -rn "ai-copilot" src/ → 0 resultados).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3583 · Edge function generate-loss-coaching (13 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `generate-loss-coaching` na categoria "Coaching" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "salesperson_id" e resposta "JSON {error, skipped}".| 94 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): coaching_sessions(0). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador). \| Doc classifica como ÓRFÃ. Chamador(es): nenhum. Sem chamador. Usa service_role sem checar papel/posse do analysis_id (index.ts:26-27). \| supabase/functions/generate-loss-coaching existe no repo (citada em src/: não); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 1…
- **Fontes:** `docs/API.md:114-114`, `docs/estado/10_EDGE_FUNCTIONS.md:386-386`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:115-115`, `docs/prod-readiness.md:340`, `docs/estado/09_HOOKS_SERVICES.md:291-311`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:189` e mais 7
- **O que falta:** Falta um chamador e o deploy, ou a remoção da function.
- **Evidência:** supabase/functions/generate-loss-coaching/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/generate-loss-coaching existe e está FORA da allowlist (deploy.yml:144). Não tem chamador: `grep -rln "'generate-loss-coaching'" src supabase/functions supabase/migrations` → 0.

### F3584 · Edge function nlq-query (17 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** supabase/functions/nlq-query não passa no parser do Deno: import aninhado/quebrado.| JÁ RESOLVIDO. \| Catálogo API.md lista a edge function `nlq-query` na categoria "IA / Forecast" com auth "JWT do usuário (RLS) · verify_jwt", método "só POST", payload "question, conversation" e resposta "JSON {error, answer, data, tool_calls, period, start}". \| Citada como função de consulta em linguagem natural que chama o gateway de IA. \| 665 linhas; chamador: FE src/hooks/nlq/useNLQ.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): activities(2228), sales(954), salespeople_public(0). Classificação do doc: IMPLEMENTADO_TOTAL. \| Doc classifica como REAL. Chamador(es): FE hooks/nlq/us…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:286-286`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:123`, `docs/API.md:171-171`, `docs/reports/BACKEND_ANALYSIS_REPORT.md:751-751`, `docs/estado/10_EDGE_FUNCTIONS.md:398-398`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:129-129` e mais 11
- **O que falta:** Falta deployar a function (o NLQ do front recebe 404).
- **Evidência:** supabase/functions/nlq-query/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/nlq/useNLQ.ts| cético: supabase/functions/nlq-query existe e está FORA da allowlist (deploy.yml:144). O chamador é src/hooks/nlq/useNLQ.ts.

### F3585 · Edge function process-call-recording-ingest (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 145 linhas; chamador: FE src/hooks/conversational/useUploadCallRecording.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): call_recordings(0). Classificação do doc: PARCIAL.| Doc classifica como REAL. Chamador(es): cron 1min (mig 20260910153000:94); FE hooks/conversational/useUploadCallRecording.ts:85. Depende de _internal_secrets. \| supabase/functions/process-call-recording-ingest existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| Uploader em CallRecordingUploader.tsx:14 via useUploadCallRecording.ts. Edge function process-call-recording-ingest; sem IA, st…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:412-412`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:143-143`, `docs/prod-readiness.md:368`, `docs/estado/06_DOMINIO_IA_COACHING.md:225`, `docs/API.md:266-266`, `docs/FAQ_TROUBLESHOOTING.md:13` e mais 1
- **O que falta:** Falta deployar a function: hoje o cron e o upload chamam um endpoint inexistente.
- **Evidência:** supabase/functions/process-call-recording-ingest/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: A function existe e está FORA da allowlist (deploy.yml:144). Ao contrário do veredito inicial, não é órfã: src/hooks/conversational/useUploadCallRecording.ts:85 a invoca, e há cron no banco real (cron.md:29, job 39 'process-call-recording-ingest-1min' via trigger_internal_edge_job, rodando segundo cron-runs.md:204). Como a function não está deployada, o cron dispara contra um endpoint que dá 404.

### F3586 · Edge function salesperson-coaching (7 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** SalespersonCoaching.tsx:16 via useSalespersonCoaching.ts:41 e CoachingComparison.tsx:22. Edge function salesperson-coaching; Lovable Gateway (index.ts:133,167). Efêmero; secret NAO_VERIFICADO.| Catálogo API.md lista a edge function `salesperson-coaching` na categoria "Coaching" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, salesperson, id, name, avatar_url}". \| Doc lista a edge function `salesperson-coaching` (#20) — coaching inteligente. Auth: JWT. \| Coaching personalizado baseado em padrões de win/loss via IA. \| 287 linhas; chamador: FE src/components/analytics/CoachingComparison.tsx; verify_jwt true (default); tabelas toc…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:246`, `docs/API.md:115-115`, `docs/FUNCIONALIDADES_COMPLETAS.md:381-381`, `docs/FUNCIONALIDADES_SEM_UI.md:98`, `docs/DOCUMENTACAO_SISTEMA.md:992-1021`, `docs/FUNCIONALIDADES_SISTEMA.md:189-189; docs/FUNCIONALIDADES_SISTEMA.md:528-528` e mais 3
- **O que falta:** Falta deployar a function.
- **Evidência:** supabase/functions/salesperson-coaching/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/analytics/CoachingComparison.tsx| cético: supabase/functions/salesperson-coaching existe e está FORA da allowlist (deploy.yml:144). Os chamadores são src/hooks/sales/useSalespersonCoaching.ts, src/components/analytics/SalespersonCoaching.tsx e src/components/analytics/CoachingComparison.tsx.

### F3587 · Edge function semantic-coverage (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Painel SemanticReindexPanel.tsx:22 via useSemanticCoverage.ts:17. Edge function semantic-coverage; sem provedor, RPC get_semantic_coverage. Sempre 0%.| Catálogo API.md lista a edge function `semantic-coverage` na categoria "IA / Forecast" com auth "JWT do usuário (RLS) · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, ok}". \| Doc classifica como REAL. Chamador(es): FE hooks/semantic/useSemanticCoverage.ts:20. Só SUPABASE_*. \| 44 linhas; chamador: FE src/hooks/semantic/useSemanticCoverage.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: SUGERIDO_OU_INICIADO (esqueleto). \| supabase/functions/semantic-coverage existe no…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:251`, `docs/API.md:181-181`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:170-170`, `docs/estado/10_EDGE_FUNCTIONS.md:439-439`, `docs/prod-readiness.md:394`, `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Falta deployar a function e popular semantic_index.
- **Evidência:** supabase/functions/semantic-coverage/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/semantic-coverage existe e está FORA da allowlist (deploy.yml:144). Ao contrário do veredito inicial, não é órfã: src/hooks/semantic/useSemanticCoverage.ts:20 a invoca, e o painel está montado em src/pages/AdminDashboard.tsx:29.

### F3588 · Edge function semantic-index-entity (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `semantic-index-entity` na categoria "IA / Forecast" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, skipped, ok}".| 173 linhas; chamador: FE src/hooks/semantic/useIndexEntity.ts; edge: semantic-reindex-batch:88; verify_jwt true (default); tabelas tocadas (linhas em produção): semantic_index(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/semantic/useIndexEntity.ts:11; FN semantic-reindex-batch/index.ts:89. Embeddings via gateway Lovable /v1/embeddings. \| supabase/functions/semantic-index-entity existe no repo (citada em src/: sim); sonda OPTIONS em pro…
- **Fontes:** `docs/API.md:182-182`, `docs/estado/10_EDGE_FUNCTIONS.md:440-440`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:171-171`, `docs/prod-readiness.md:395`, `docs/estado/06_DOMINIO_IA_COACHING.md:249`, `docs/estado/06_DOMINIO_IA_COACHING.md:196-202`
- **O que falta:** Falta deployar a function e popular semantic_index.
- **Evidência:** supabase/functions/semantic-index-entity/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: semantic-reindex-batch| cético: supabase/functions/semantic-index-entity existe e está FORA da allowlist (deploy.yml:144). Os chamadores são src/hooks/semantic/useIndexEntity.ts:11 e semantic-reindex-batch. O hook só faz console.warn quando dá erro (useIndexEntity.ts:14).

### F3589 · Edge function semantic-reindex-batch (5 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Catálogo API.md lista a edge function `semantic-reindex-batch` na categoria "IA / Forecast" com auth "papel admin/gestor + JWT do usuário · verify_jwt", método "qualquer", payload "entity_types, only_missing, batch_size, concurrency" e resposta "JSON {error, ok}".| 149 linhas; chamador: FE src/hooks/semantic/useReindexBatch.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): semantic_index(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/semantic/useReindexBatch.ts:26. Só SUPABASE_*. \| supabase/functions/semantic-reindex-batch existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limit…
- **Fontes:** `docs/API.md:183-183`, `docs/estado/10_EDGE_FUNCTIONS.md:441-441`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:172-172`, `docs/prod-readiness.md:396`, `docs/estado/06_DOMINIO_IA_COACHING.md:250`
- **O que falta:** Falta deployar a function e criar um cron.
- **Evidência:** supabase/functions/semantic-reindex-batch/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/semantic-reindex-batch existe e está FORA da allowlist (deploy.yml:144). Ao contrário do veredito inicial, não é órfã: src/hooks/semantic/useReindexBatch.ts:26 a invoca, e o painel está em AdminDashboard.tsx:29. Não há cron (cron.md → 0).

### F5142 · Edge function semantic-search (11 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** SmartSearch.tsx:45 via useSemanticSearch.ts:32 (fetch direto). Edge function semantic-search; Lovable Gateway só para parse de keywords (index.ts:49,53); RPC search_products_semantic (index.ts:145); sem embeddings. Rotulado semantic indevidamente.| Busca por significado chamada da UI SmartSearch. \| Busca semântica e consulta em linguagem natural. \| Catálogo API.md lista a edge function `semantic-search` na categoria "IA / Forecast" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error}". \| Busca por significado (embeddings). \| 176 linhas; chamador: FE src/hooks/useSemanticSearch.ts(url); verify_jwt true (default); tabelas tocadas (l…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:252`, `docs/FUNCIONALIDADES_COMPLETAS.md:130-130`, `docs/agentes/mapa-do-sistema.md:30,81`, `docs/API.md:184-184`, `docs/FUNCIONALIDADES_COMPLETAS.md:389-389`, `docs/estado/10_EDGE_FUNCTIONS.md:442-442` e mais 5
- **O que falta:** implementar embeddings reais (pgvector) para esta function, ou corrigir a documentação que a descreve como 'busca semântica/por significado (embeddings)'.
- **Evidência:** supabase/functions/semantic-search/index.ts não contém 'embedding' nem 'vector' (grep sem resultado); chama RPC search_products_semantic (index.ts:199). Corpo real em produção (search_products_semantic__2244ad44d29271b6.sql:25-37) usa apenas similarity() (pg_trgm) e ILIKE — busca por trigrama/texto, não vetorial/semântica.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3590 · Edge function semantic-search-universal (8 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Superior.| SemanticSearchDialog.tsx:24 e CommandPalette.tsx:90 via useSemanticSearch.ts:20. Edge function semantic-search-universal; Lovable embeddings text-embedding-004 (index.ts:22,86). Índice vazio → busca retorna nada. \| Catálogo API.md lista a edge function `semantic-search-universal` na categoria "IA / Forecast" com auth "JWT do usuário (RLS) · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error}". \| 145 linhas; chamador: FE src/hooks/semantic/useSemanticSearch.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/semantic/useSemanticSearch.ts:26. Busca vetoria…
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:123`, `docs/estado/06_DOMINIO_IA_COACHING.md:248`, `docs/API.md:185-185`, `docs/estado/10_EDGE_FUNCTIONS.md:443-443`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:174-174`, `docs/prod-readiness.md:398` e mais 2
- **O que falta:** Falta deployar a function e popular semantic_index.
- **Evidência:** supabase/functions/semantic-search-universal/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/semantic-search-universal existe e está FORA da allowlist (deploy.yml:144). Ao contrário do veredito inicial, não é órfã: src/hooks/semantic/useSemanticSearch.ts:26 a invoca.

### F3591 · Edge function summarize-call-recording (6 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 219 linhas; chamador: FE src/hooks/conversational/useSummarizeRecording.ts +1; verify_jwt true (default); tabelas tocadas (linhas em produção): call_recordings(0), clients(100), sales(954). Classificação do doc: IMPLEMENTADO_TOTAL.| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useSummarizeRecording.ts:10, useTranscribeRecording.ts:30. LOVABLE_API_KEY. \| supabase/functions/summarize-call-recording existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 funções do plano). Status no doc: BLOQUEADO. \| Botão SummarizeButton.tsx:12 via useSummarizeRecording.ts. Edge function summarize-call-recording; Lovable Gatew…
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:459-459`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:191-191`, `docs/prod-readiness.md:415`, `docs/estado/06_DOMINIO_IA_COACHING.md:228`, `docs/API.md:267-267`, `docs/agentes/mapa-do-sistema.md:52`
- **O que falta:** Falta deployar a function.
- **Evidência:** supabase/functions/summarize-call-recording/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/conversational/useSummarizeRecording.ts, src/hooks/conversational/useTranscribeRecording.ts| cético: supabase/functions/summarize-call-recording existe e está FORA da allowlist (deploy.yml:144). Os chamadores são src/hooks/conversational/useSummarizeRecording.ts e useTranscribeRecording.ts.

### F3592 · Edge function transcribe-call-recording (12 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: chamadas apenas por hooks/componentes inalcançáveis.| Transcrição, diarização, sentimento, objeções, momentos críticos e scorecards a partir de gravações. \| 157 linhas; chamador: FE src/hooks/conversational/useTranscribeRecording.ts; verify_jwt true (default); tabelas tocadas (linhas em produção): call_recordings(0). Classificação do doc: PARCIAL. \| Doc classifica como REAL. Chamador(es): FE hooks/conversational/useTranscribeRecording.ts:10. Áudio inteiro em base64 para Gemini via gateway Lovable (index.ts:136-164). \| supabase/functions/transcribe-call-recording existe no repo (citada em src/: sim); sonda OPTIONS em produção: OPTIONS → 404 NOT_FOUND (não publicada; limite de 100 fun…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:198-198`, `docs/benchmark/RAMPER_2026-07.md:181`, `docs/estado/10_EDGE_FUNCTIONS.md:462-462`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:194-194`, `docs/prod-readiness.md:418`, `docs/benchmark/RAMPER_2026-07.md:120` e mais 6
- **O que falta:** Falta deployar a function e ter o pipeline gerando scorecard persistido.
- **Evidência:** supabase/functions/transcribe-call-recording/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/hooks/conversational/useTranscribeRecording.ts| cético: supabase/functions/transcribe-call-recording existe e está FORA da allowlist (deploy.yml:144). O chamador é src/hooks/conversational/useTranscribeRecording.ts.

### F5143 · Edge function visual-search (9 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** VisualSearchButton.tsx:73 fetch direto. Edge function visual-search; Lovable visão + embeddings (index.ts:26,33,143). Depende do índice vazio.| Busca por imagem. \| Catálogo API.md lista a edge function `visual-search` na categoria "IA / Forecast" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, results, count}". \| Edge function visual-search declarada como "Ativa". \| 201 linhas; chamador: FE src/components/search/VisualSearchButton.tsx(url); verify_jwt true (default); tabelas tocadas (linhas em produção): nenhuma. Classificação do doc: PARCIAL. \| supabase/functions/visual-search existe no repo (citada em src/: sim); sonda OPTI…
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:253`, `docs/FUNCIONALIDADES_COMPLETAS.md:131-131`, `docs/API.md:187-187`, `docs/FUNCIONALIDADES_SEM_UI.md:103`, `docs/FUNCIONALIDADES_COMPLETAS.md:390-390`, `docs/estado/10_EDGE_FUNCTIONS.md:466-466` e mais 3
- **O que falta:** incluir semantic-index-entity na allowlist de deploy.yml e popular o índice; sem isso visual-search sempre retorna vazio em produção.
- **Evidência:** visual-search/index.ts gera embedding real e faz busca vetorial, mas depende de public.semantic_index, que tem 0 linhas em produção (stats.md). A única function capaz de popular semantic_index é semantic-index-entity/index.ts (upsert_semantic_entry), que NÃO está na allowlist ACTIVE de deploy.yml (confirmado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1114 · Reindexador semântico lista notes, email_messages, whatsapp_messages, proposals ausentes de tipos/migrations e engole erro

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: reindexador monta lista dinâmica incluindo tabelas inexistentes e captura o erro seguindo sem candidatos.
- **Fontes:** `docs/auditoria/MATRIZ_FORENSE_BANCOS_E_CONTRATOS_2026-08-26.md:296-298`
- **O que falta:** Tirar os 4 tipos sem tabela de TABLE_BY_TYPE, devolver o erro no summary e colocar semantic-reindex-batch na allowlist.
- **Evidência:** supabase/functions/semantic-reindex-batch/index.ts:24-27 TABLE_BY_TYPE inclui notes, email_messages, whatsapp_messages, proposals — nenhuma existe no banco real (contexto/supabase/tables/public/ sem notes.md, email_messages.md, whatsapp_messages.md, proposals.md). DEFAULT_TYPES (:33) usa só tabelas existentes. Erro engolido: :100-104 'table might not exist — skip gracefully' zera o resumo sem reportar; :41 pMap ignora falhas individuais. mark_entity_for_reindex existe no banco (functions.md:284) sem chamador no código. Função chamada por src/hooks/semantic/useReindexBatch.ts:26 via SemanticReindexPanel (AdminDashboard.tsx), mas semantic-reindex-batch está FORA da allowlist deploy.yml:144.| cético: supabase/functions/semantic-reindex-batch/index.ts:24-27 mapeia notes, email_messages, whatsapp_messages e proposals, e nenhuma tem arquivo em contexto/supabase/tables/public/ (ls → 0). Em :99…

### F5145 · Função SQL/RPC append_agent_step (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Funções de agent run em produção checam propriedade pelo auth.uid().| API.md lista a function SQL `append_agent_step` com última definição em 20260417150930_73c2611e-f064-4b26-94d2-c4095e49076d.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/agentes/branches-encerradas-261117.md:43`, `docs/API.md:471-471`
- **O que falta:** deployar ai-agent-orchestrator na allowlist de deploy.yml; sem isso a function SQL não tem chamador alcançável em produção.
- **Evidência:** append_agent_step só é chamada em ai-agent-orchestrator/index.ts:542. 'ai-agent-orchestrator' NÃO está na allowlist ACTIVE de deploy.yml (confirmado); grep em src/ só encontra tipos gerados (types.ts), nenhuma chamada real.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5146 · Função SQL/RPC create_activities_from_action_items (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Usa 'follow_up'::activity_type e 'pending'::activity_outcome, valores inexistentes nos enums de produção → sempre falha. Dono escolhe tipo/resultado; depois migration.| API.md lista a function SQL `create_activities_from_action_items` com última definição em 20260417122626_dc9224cc-f218-47fe-8306-93dcad7150f4.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/prod-readiness.md:1023`, `docs/API.md:541-541`
- **O que falta:** corrigir os literais do enum na function (usar valores existentes) ou criar os valores nos enums; hoje a function sempre falha no caminho principal.
- **Evidência:** Corpo real em produção (create_activities_from_action_items__8199d3bb4f8b12f4.sql:46-58) faz INSERT ... VALUES ('follow_up'::activity_type, 'pending'::activity_outcome, ...). Enums reais (types-enums.md): activity_type={call,email,meeting,linkedin,whatsapp,other,note}; activity_outcome={connected,no_answer,scheduled,voicemail,busy,callback,not_interested,qualified,bad_timing,wrong_person,unsubscribed}. Nem 'follow_up' nem 'pending' existem — o INSERT sempre lança erro de enum inválido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5147 · Função SQL/RPC get_semantic_coverage (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPC (44 linhas) existe; sempre reportará 0% com índice vazio.| API.md lista a function SQL `get_semantic_coverage` com última definição em 20260417155732_08d9a90e-f30b-4744-8c96-8f455d1b5a03.sql, grants "authenticated" e uso no front "—".
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:169,251`, `docs/API.md:629-629`
- **O que falta:** deployar semantic-coverage na allowlist; hoje a function SQL não tem chamador alcançável em produção.
- **Evidência:** get_semantic_coverage só é chamada em semantic-coverage/index.ts:28. 'semantic-coverage' NÃO está na allowlist ACTIVE de deploy.yml (confirmado); também depende de public.semantic_index (0 linhas, stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5148 · Função SQL/RPC match_semantic (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPC existe em produção com a assinatura indicada.| API.md lista a function SQL `match_semantic` com última definição em 20260417123624_68ec9996-f000-46cf-958d-418554185750.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:165-167`, `docs/API.md:681-681`
- **O que falta:** deployar semantic-search-universal na allowlist; hoje a function SQL fica sem chamador alcançável em produção.
- **Evidência:** match_semantic só é chamada em semantic-search-universal/index.ts:112. 'semantic-search-universal' NÃO está na allowlist ACTIVE de deploy.yml (confirmado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5151 · Função SQL/RPC upsert_semantic_entry (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** RPC (_entity_type, _entity_id, _salesperson_id, _content, _embedding, _metadata) existe.| API.md lista a function SQL `upsert_semantic_entry` com última definição em 20260417123624_68ec9996-f000-46cf-958d-418554185750.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:168`, `docs/API.md:786-786`
- **O que falta:** deployar semantic-index-entity; sem isso upsert_semantic_entry nunca roda e o índice semântico permanece vazio.
- **Evidência:** upsert_semantic_entry só é chamada em semantic-index-entity/index.ts:261. 'semantic-index-entity' NÃO está na allowlist ACTIVE de deploy.yml (confirmado) — explica por que semantic_index tem 0 linhas (stats.md).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5152 · RPC/função SQL `approve_agent_run` (usada no front: 1 arquivo(s))

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `approve_agent_run` com última definição em 20260417150930_73c2611e-f064-4b26-94d2-c4095e49076d.sql, grants "—" e uso no front "1 arquivo(s)".
- **Fontes:** `docs/API.md:472-472`
- **O que falta:** deployar ai-agent-orchestrator na allowlist de deploy.yml; hoje approve_agent_run tem UI/rota/menu, mas nunca há runs reais para aprovar nem a retomada funciona em produção.
- **Evidência:** approve_agent_run é chamada diretamente via RPC em src/hooks/agents/useApproveAgentRun.ts:9. A rota /agentes está registrada (AppRoutes.tsx:951) E aparece no menu (sidebarMenuData.ts:166,236,267) — nesse ponto o parecer cético está errado, o menu existe. Porém useApproveAgentRun.ts:16 e useStartAgentRun.ts:18 chamam supabase.functions.invoke('ai-agent-orchestrator', ...) para criar/retomar runs, e create_agent_run só é chamada em ai-agent-orchestrator/index.ts:442. 'ai-agent-orchestrator' NÃO está na allowlist ACTIVE de deploy.yml (confirmado) — toda invocação recebe 404 em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5154 · RPC/função SQL `complete_agent_run`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `complete_agent_run` com última definição em 20260417150930_73c2611e-f064-4b26-94d2-c4095e49076d.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:529-529`
- **O que falta:** deployar ai-agent-orchestrator na allowlist de deploy.yml; sem isso a function fica sem chamador alcançável em produção.
- **Evidência:** complete_agent_run só é chamada em ai-agent-orchestrator/index.ts:426 e 566. 'ai-agent-orchestrator' NÃO está na allowlist ACTIVE de deploy.yml (confirmado).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5155 · RPC/função SQL `create_agent_run`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `create_agent_run` com última definição em 20260417150930_73c2611e-f064-4b26-94d2-c4095e49076d.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:542-542`
- **O que falta:** deployar ai-agent-orchestrator na allowlist de deploy.yml; hoje toda a funcionalidade 'Agentes IA' (criar/aprovar/completar run) é inalcançável em produção.
- **Evidência:** create_agent_run só é chamada em ai-agent-orchestrator/index.ts:442. O frontend (useStartAgentRun.ts:18) chama supabase.functions.invoke('ai-agent-orchestrator', ...), mas essa edge function NÃO está na allowlist ACTIVE de deploy.yml (confirmado) — em produção a chamada recebe 404 antes de chegar ao RPC.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5159 · Hook de 2º grau useCreatePlaybook (usado só por outros hooks)

- **Tipo:** Hook
- **O que os docs afirmam:** Definido em `src/hooks/playbooks/usePlaybookMutations.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:237`
- **O que falta:** Ligar useCreatePlaybook a uma UI (onCreate + diálogo 'Novo playbook' em PlaybooksManager.tsx) ou remover o export morto.
- **Evidência:** src/hooks/playbooks/usePlaybookMutations.ts:52 define useCreatePlaybook. O único outro uso é o reexport em src/hooks/usePlaybooks.ts:17 (grep -rn 'useCreatePlaybook\b' src → 2 linhas). src/components/playbooks/PlaybooksManager.tsx:187-191 monta PlaybookEmptyState sem onCreate, e PlaybookEmptyState.tsx:101 só mostra o botão de criar quando onCreate existe.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5160 · Hook duplicado useBriefingHistory definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: src/hooks/assistant/ e src/hooks/executive-briefing/. AMBOS: assistant/ → BriefingHistoryTimeline.tsx:9; executive-briefing/ → BriefingHub.tsx:9.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:415`
- **O que falta:** Unificar ou renomear um dos hooks homônimos (ex.: usePersonalBriefingHistory × useExecutiveBriefingHistory) e ajustar os imports.
- **Evidência:** Há duas definições vivas. src/hooks/assistant/useBriefingHistory.ts:21 (recebe salespersonId) é consumida em src/components/assistant/BriefingHistoryTimeline.tsx:12,79. src/hooks/executive-briefing/useBriefingHistory.ts:8 (recebe limit) é consumida em src/components/executive-briefing/BriefingHub.tsx:9,20.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5161 · Hook duplicado useTogglePlaybookItem definido em 2+ arquivos

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: playbooks/usePlaybookMutations.ts e sales/useSalesEnablement.ts. Mesma situação de usePlaybooks.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:423`
- **O que falta:** Manter só playbooks/usePlaybookMutations.ts, apontar PlaybookExecutionDialog.tsx para ela e apagar a cópia em sales/useSalesEnablement.ts:257.
- **Evidência:** Há duas definições vivas. src/hooks/playbooks/usePlaybookMutations.ts:6 é usada via barrel (usePlaybooks.ts:16) em DealPlaybookModal.tsx:23,44. src/hooks/sales/useSalesEnablement.ts:257 é usada em src/components/enablement/PlaybookExecutionDialog.tsx:17-20,35.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5162 · Hook useCompetencyData (mapa de competências por vendedor)

- **Tipo:** Hook
- **O que os docs afirmam:** Hook completo para skills, gaps e evolução por vendedor, com 0 imports no frontend.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:14`
- **O que falta:** Tratar .error (throw) em useCompetencyData.ts:39-40, usar ou remover a query de deal_outcomes e calcular gaps/evolução (ex.: a partir de skill_assessments).
- **Evidência:** O hook é usado em src/pages/Competencias.tsx:2,32 e em IntelligenceModule.tsx:7,16. src/hooks/useCompetencyData.ts:20-37 faz Promise.all de 3 queries mas desestrutura só 2: o resultado de deal_outcomes é descartado. As linhas :39-40 leem .data sem checar .error, então uma falha vira radar zerado. O hook só devolve 6 notas de radar (:104-111), sem gaps nem evolução. skill_assessments e skill_development_tracks existem no banco (tables.md:334-335) e não são lidas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5163 · Hook useDealChatHistory (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Backend/hook pronto para histórico de Q&A IA por deal; UI atual: 4 imports.| Doc lista o hook `useDealChatHistory.ts` — histórico de chat do deal.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:56`, `docs/DOCUMENTACAO_SISTEMA.md:863,1251-1259`
- **O que falta:** Propagar o erro em useDealChatHistory.ts:41-45 e exibir estado de erro em DealChatHistory.tsx.
- **Evidência:** A tabela deal_chat_history existe com RLS (tables.md:122). O hook é consumido por SalesAssistantChat.tsx:18,72 e por DealChatHistory.tsx:14-36, montado em DealPreviewCard.tsx:279. Porém src/hooks/useDealChatHistory.ts:41-45 engole o erro: só faz console.error em DEV e retorna []. DealChatHistory.tsx:35-38 só trata isLoading e não tem estado de erro.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5164 · Hook useIndexEntity (4 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Definido em `src/hooks/semantic/useIndexEntity.ts`; consumido apenas por 1 hook (useIndexEntity por 3; useSupplierMutations 1 + barrel). Vivo somente se o hook-pai for vivo.| NÃO INICIADO: useIndexEntity.ts:9-16 ignora {error}; semantic-index-entity throw se sem LOVABLE_API_KEY. \| useIndexEntity.ts:9-16 invoca semantic-index-entity com .catch → console.warn; falha invisível. \| useIndexEntity.ts:9-16 ignora o erro; cobertura da busca universal fica em 0.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:238`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:172`, `docs/estado/06_DOMINIO_IA_COACHING.md:182-194`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:215`
- **O que falta:** Publicar semantic-index-entity (allowlist deploy.yml:144) ou indexar via trigger/fila; tratar {error} e registrar a falha em tabela/log observável.
- **Evidência:** src/hooks/semantic/useIndexEntity.ts:10-15 invoca 'semantic-index-entity' só com .catch→console.warn; o {error} resolvido é ignorado. Consumidores: useSalesData.ts:52, useClients.ts:48,67 e useActivities.ts:426. semantic-index-entity está ausente da allowlist em .github/workflows/deploy.yml:144 (grep → 0). A function lança erro sem LOVABLE_API_KEY (supabase/functions/semantic-index-entity/index.ts:189-190). public.semantic_index tem 0 linhas (stats.md:25), e cron.md não tem job de reindexação semantic.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5165 · Hook usePlaybooks (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Definições: playbooks/usePlaybookQueries.ts e sales/useSalesEnablement.ts. playbooks/ vence via barrel de compatibilidade src/hooks/usePlaybooks.ts, usado por PlaybooksManager.tsx:3 e Playbooks.tsx:3.| Doc lista o hook `usePlaybooks.ts` — playbooks.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:422`, `docs/DOCUMENTACAO_SISTEMA.md:708`
- **O que falta:** Unificar em playbooks/usePlaybookQueries.ts (com parâmetro stage), apontar SalesEnablementHub.tsx para ela e remover a cópia em sales/useSalesEnablement.ts:70.
- **Evidência:** A tabela playbooks existe com RLS, mas há duas definições vivas do hook. src/hooks/playbooks/usePlaybookQueries.ts:33 é usada via barrel em Playbooks.tsx:3 e PlaybooksManager.tsx:3,23. src/hooks/sales/useSalesEnablement.ts:70 é usada em src/components/enablement/SalesEnablementHub.tsx:9,396.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5166 · Hook useSalesAssistant (4 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** P0 residual #: .in('id') com array convIds sem cap explícito; decisão: aceitar e adicionar comentário de tolerância.| Policy de chat_conversations só "self"; gestor escolhendo outro vendedor não cria conversa. DDL — decisão do dono. \| Listado entre os 29 call-sites blindados que usam o helper chunkedIn (.in('id', chunk)). \| Doc lista o hook `useSalesAssistant.ts` — assistente de vendas.
- **Fontes:** `docs/reports/FRONTEND_IN_AUDIT.md:62-62`, `docs/prod-readiness.md:1025`, `docs/reports/FRONTEND_IN_AUDIT.md:33-33`, `docs/DOCUMENTACAO_SISTEMA.md:863,1251-1259`
- **O que falta:** Decisão do dono (DDL): policy INSERT/SELECT para admin/manager em chat_conversations, ou o hook passar a usar o próprio id do usuário e mostrar mensagem de bloqueio.
- **Evidência:** O uso de chunkedIn e a âncora estão ok (src/hooks/sales/useSalesAssistant.ts:348 '// chunked-in-safe'). Porém SalesAssistantChat.tsx:45-47 deixa admin/gestor escolher qualquer vendedor e passa esse id ao hook (:69). createConversation insere salesperson_id = vendedor escolhido (useSalesAssistant.ts:113-115). A policy real 'Users can insert own chat_conversations' exige salesperson_id = get_current_salesperson_id() (tables/public/chat_conversations.md:61-69). O erro é engolido com console.error e o hook retorna null (useSalesAssistant.ts:122-124), sem mensagem ao usuário.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3603 · Hook useSalesEnablement (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.| useSalesEnablement.ts:272 enviava id de login, FK aponta para salespeople; corrigido (#479), vitest 15/15.
- **Fontes:** `docs/prod-readiness.md:1006`, `docs/prod-readiness.md:981`
- **O que falta:** Conferir o resultado real do delete (ex.: .select() após delete e checar data.length) e só confirmar quando algo foi apagado, ou avisar que a etapa foi marcada por outro usuário; verificar em produção com usuário vendedor.
- **Evidência:** arquivo src/hooks/sales/useSalesEnablement.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: Correção da FK presente no main: src/hooks/sales/useSalesEnablement.ts:269-279 busca rpc('get_current_salesperson_id') e grava completed_by = salespeople.id (RPC existe no banco: functions.md:218); docs/prod-readiness.md:984 registra #479 mergeada em 39cb90c. Mas a falha baixa registrada em docs/prod-readiness.md:1012 ('Desmarcar etapa marcada por outro usuário não apaga nada e mesmo assim confirma') continua no código: o delete em useSalesEnablement.ts:282-288 não confere linhas afetadas e onSuccess em :292 mostra toast 'Etapa desmarcada' mesmo com 0 linhas apagadas pela RLS. Comportamento em produção com vendedor real: NÃO VERIFICADO (sem acesso a sessão de vendedor).

### F5167 · Hook useSemanticSearch (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** PARCIAL: pares ainda duplicados; 3ª cópia de useRevenueForecast removida.| Definições: src/hooks/semantic/useSemanticSearch.ts e src/hooks/useSemanticSearch.ts. AMBOS rodam: semantic/ → CommandPalette.tsx:46, SemanticSearchDialog.tsx:8; raiz → SmartSearch.tsx:9. Duas buscas semânticas em telas diferentes. \| Nota positiva: semantic/useSemanticSearch usa reqIdRef para descartar respostas antigas.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:247`, `docs/estado/09_HOOKS_SERVICES.md:413`, `docs/auditoria/RELATORIO_FALHAS.md:281`
- **O que falta:** Remover ou renomear uma das cópias; publicar semantic-search-universal ou apontar a cópia semantic/ para semantic-search, que está publicada.
- **Evidência:** Há duas definições vivas. src/hooks/semantic/useSemanticSearch.ts:9 é usada em CommandPalette.tsx:46 e SemanticSearchDialog.tsx:8. src/hooks/useSemanticSearch.ts:26 é usada em src/pages/SmartSearch.tsx:9. reqIdRef existe (semantic/useSemanticSearch.ts:13,21,30). A cópia semantic/ invoca 'semantic-search-universal' (:25), que está ausente da allowlist deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5169 · Hook useTranscribeRecording (3 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useTranscribeRecording.ts chama 10 funções em sequência (linhas 9,26,32,40,48,56,65,74,84,94) a partir de um clique; nunca executou (call_recordings 0).| Doc afirma transcrição, análise de sentimento e momentos críticos em chamadas. \| onSuccess encadeia ~12 functions.invoke().then() sem .catch final → unhandled rejection.
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:212-213`, `docs/auditoria_enterprise_v5.md:40`, `docs/auditoria/RELATORIO_FALHAS.md:249-252`
- **O que falta:** Publicar transcribe-call-recording e summarize-call-recording (allowlist deploy.yml:144); adicionar .catch final com toast na cadeia (useTranscribeRecording.ts:103-108).
- **Evidência:** src/hooks/conversational/useTranscribeRecording.ts:9-10 invoca 'transcribe-call-recording', e :30 invoca 'summarize-call-recording'. As duas estão ausentes da allowlist deploy.yml:144. A cadeia .then (:26-108) termina sem .catch final. call_recordings tem 0 linhas (stats.md:96). O hook é consumido por TranscribeButton, montado em src/pages/ConversationalIntelligence.tsx:262.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5170 · Hooks conversational não alcançados (coaching, diarização, transcrição, upload)

- **Tipo:** Hook
- **O que os docs afirmam:** O grafo de imports a partir de src/main.tsx não alcança: src/hooks/conversational/useCoachingProgress.ts, src/hooks/conversational/useDiarizeRecording.ts, src/hooks/conversational/useTranscribeRecording.ts, src/hooks/conversational/useUploadCallRecording.ts. Candidatos a validação, não lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:257-258`
- **O que falta:** Publicar process-call-recording-ingest e transcribe-call-recording (allowlist deploy.yml:144); remover o .catch(() => {}) silencioso em useUploadCallRecording.ts:86.
- **Evidência:** Os 4 hooks agora são alcançáveis. useCoachingProgress chega via CoachingProgressCard em src/pages/VendedorDashboard.tsx:36,326. Diarização, transcrição e upload chegam via DiarizeButton/TranscribeButton/CallRecordingUploader em src/pages/ConversationalIntelligence.tsx:29-36,121,262,276, roteada em /conversational-intelligence/gravacoes (AppRoutes.tsx:352-353; lazyPages.ts:74-75). Porém useUploadCallRecording.ts:84-86 invoca 'process-call-recording-ingest' com .catch(() => {}), e o cron 39 chama a mesma function (cron.md:29). Ela e transcribe-call-recording estão fora da allowlist deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5171 · Hooks useStartAgentRun/useApproveAgentRun invocam edge ai-agent-orchestrator

- **Tipo:** Hook
- **O que os docs afirmam:** useStartAgentRun.ts:22 e useApproveAgentRun.ts:17 chamam a edge ai-agent-orchestrator, não publicada; o inventário estático não captou a chamada.
- **Fontes:** `docs/prod-readiness.md:106`
- **O que falta:** Incluir ai-agent-orchestrator na allowlist deploy.yml:144 (trocando por outra function, por causa do limite de 100) e validar run/aprovação em /agentes.
- **Evidência:** src/hooks/agents/useStartAgentRun.ts:18-22 e src/hooks/agents/useApproveAgentRun.ts:13-17 invocam 'ai-agent-orchestrator'. A pasta supabase/functions/ai-agent-orchestrator existe, mas a function está ausente da allowlist deploy.yml:144 (grep → 0), logo não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1115 · src/hooks/semantic: 0 tabelas/RPC, 4 edge functions via invoke

- **Tipo:** Hook
- **O que os docs afirmam:** 4 arquivos chamando só functions.invoke.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:68`
- **O que falta:** Colocar semantic-index-entity, semantic-reindex-batch e semantic-coverage na allowlist, ou remover os hooks e painéis que dependem delas.
- **Evidência:** src/hooks/semantic/ tem 4 arquivos (useIndexEntity, useReindexBatch, useSemanticCoverage, useSemanticSearch); grep '.from(\\|.rpc(' → 0; só functions.invoke. Confirma a afirmação. Porém das 4 edges invocadas apenas semantic-search está na allowlist deploy.yml:144; semantic-index-entity, semantic-reindex-batch e semantic-coverage estão fora → 3 hooks apontam para funções não deployadas.| cético: Os hooks só usam invoke, como diz a doc. Mas das 4 functions chamadas, só semantic-search está na allowlist de deploy.yml:144; semantic-index-entity, semantic-reindex-batch e semantic-coverage estão FORA (conferido na lista de 100).

### F1119 · Coaching de vendedor com IA (salesperson-coaching)

- **Tipo:** Integração externa
- **O que os docs afirmam:** SalespersonCoaching.tsx + useSalespersonCoaching + edge salesperson-coaching geram coaching inteligente.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:642,657,1020`
- **O que falta:** Colocar salesperson-coaching na allowlist e ligar o hook à edge se o coaching por IA for desejado; senão, corrigir a doc para 'coaching por regras'.
- **Evidência:** src/components/analytics/SalespersonCoaching.tsx montado em src/pages/Analytics.tsx:107 (rota /analytics AppRoutes.tsx:559). Mas src/hooks/sales/useSalespersonCoaching.ts NÃO invoca a edge: lê salespeople/sales/deal_outcomes/activities direto (:40-68; grep 'invoke(' → 0). A edge salesperson-coaching só é chamada por CoachingComparison.tsx:24 e está FORA da allowlist deploy.yml:144 (não deployada). Edge chama gateway (salesperson-coaching/index.ts:173-216, gemini-2.5-flash). Doc 'edge gera coaching inteligente' não corresponde ao fluxo principal.| cético: src/hooks/sales/useSalespersonCoaching.ts:40-72 só faz .from() direto (grep 'invoke\\|fetch\\|functions' → 0). A edge salesperson-coaching só é chamada por src/components/analytics/CoachingComparison.tsx:24 e está FORA da allowlist de deploy.yml:144. Além disso, o hook (:34) e CoachingComparison (:22) usam a mesma queryKey ['salesperson…

### F1121 · Etapa 66 do plano: Completar Conversational Intelligence

- **Tipo:** Integração externa
- **O que os docs afirmam:** Ligar upload, transcrição, diarização, feed e coaching a contratos reais. Saída esperada: chamada→transcrição→insight E2E. Gate: provedor/custo e storage.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:740-740`
- **O que falta:** Colocar process-call-recording-ingest, transcribe-call-recording e summarize-call-recording na allowlist, encadear a transcrição no worker de ingestão e remover ou ligar elevenlabs-stt.
- **Evidência:** Upload: src/hooks/conversational/useUploadCallRecording.ts:39 storage call-recordings + :67 enfileira em call_recording_ingest_jobs (RLS sim); uploader montado em src/pages/ConversationalIntelligence.tsx (rota AppRoutes.tsx:347-350). Worker process-call-recording-ingest tem cron a cada minuto (cron.md:29) MAS está FORA da allowlist deploy.yml:144 → jobs nunca viram call_recordings em produção. transcribe-call-recording e summarize-call-recording FORA da allowlist (chamadas por useTranscribeRecording.ts:10,31); diarize-call-recording e as 9 análises seguintes NA allowlist, encadeadas só por clique (useTranscribeRecording.ts:24-110). elevenlabs-stt: 0 refs em src/. call_recordings e call_recording_ingest_jobs com 0 linhas (stats.md:96,141). Fluxo chamada→transcrição→insight não executa E2E em produção.| cético: Upload para call-recordings em src/hooks/conversational/useUploadCallRecording…

### F1123 · IA integrada: assistente, coaching, next best action, lead scoring

- **Tipo:** Integração externa
- **O que os docs afirmam:** Resumo lista 4 capacidades de IA integradas.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1725`
- **O que falta:** Mesmo do veredito original: incluir salesperson-coaching e lead-scoring na allowlist (ou remover a UI que as chama); lead-scoring não usa IA de fato.
- **Evidência:** sales-assistant-chat: na allowlist (.github/workflows/deploy.yml:144), chamada em src/hooks/sales/useSalesAssistant.ts:191, IA em supabase/functions/sales-assistant-chat/index.ts:428-440. next-best-action: na allowlist, src/hooks/useNextBestAction.ts:42, IA em supabase/functions/next-best-action/index.ts:20,409-417. salesperson-coaching: FORA da allowlist (deploy.yml:144), mas chamada em src/components/analytics/CoachingComparison.tsx:24 e src/hooks/sales/useSalespersonCoaching.ts:34, montada em src/pages/Analytics.tsx:11-12. lead-scoring: FORA da allowlist; edge sem IA (grep LOVABLE_API_KEY supabase/functions/lead-scoring/index.ts → 0); src/hooks/useLeadScoring.ts:111-119 engole o erro e cai em cálculo local.| cético: Confirmei a allowlist ACTIVE em .github/workflows/deploy.yml:144: contém sales-assistant-chat e next-best-action, mas NÃO contém salesperson-coaching nem lead-scoring. sa…

### F1124 · Integração externa: Lovable AI Gateway (IA)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 46 funções leem o segredo; 31/46 publicadas; indisponíveis ai-agent-orchestrator, ai-copilot, analyze-pipeline-coverage, extract-deal-stakeholders, generate-loss-coaching, generate-revenue-forecast, nlq-query, predict-quota-attainment, purchase-intelligence-forecast, qbr-generator, salesperson-coaching, semantic-index-entity, semantic-search-universal, summarize-call-recording, transcribe-call-recording. Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:856`
- **O que falta:** Igual ao original: publicar as functions fora da allowlist; estado do secret no painel Supabase não verificável nesta sessão.
- **Evidência:** grep -rl LOVABLE_API_KEY supabase/functions → 46 arquivos (106 ocorrências); supabase/functions/_shared/ai-gateway.ts:4-9 define URL. Cruzando com ACTIVE em .github/workflows/deploy.yml:144: 31/46 na allowlist; 15 fora (ai-agent-orchestrator, ai-copilot, analyze-pipeline-coverage, extract-deal-stakeholders, generate-loss-coaching, generate-revenue-forecast, nlq-query, predict-quota-attainment, purchase-intelligence-forecast, qbr-generator, salesperson-coaching, semantic-index-entity, semantic-search-universal, summarize-call-recording, transcribe-call-recording) — bate com a doc. Snapshot edge-functions.md:3 'Management API desabilitada', sem lista de secrets.| cético: grep -rl LOVABLE_API_KEY supabase/functions → 46 arquivos, 106 ocorrências (confirmado). Allowlist deploy.yml:144 não contém salesperson-coaching, lead-scoring, semantic-search-universal, summarize-call-recording, transcr…

### F1132 · Voz no assistente (ElevenLabs STT/TTS)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Entrada e saída de voz no assistente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:356-356`
- **O que falta:** Igual ao original: STT real via ElevenLabs nunca é chamado; isApiConfigured hardcoded true.
- **Evidência:** TTS real: src/hooks/useElevenLabsVoice.ts:125 fetch elevenlabs-voice (na allowlist) → supabase/functions/elevenlabs-voice/index.ts:45 (ELEVENLABS_API_KEY) :31 (api.elevenlabs.io/v1/text-to-speech). STT NÃO é ElevenLabs: useElevenLabsVoice.ts:200-206 usa window.SpeechRecognition do navegador; grep -rn elevenlabs-stt src → 0 chamadores e elevenlabs-stt está FORA da allowlist deploy.yml:144. isApiConfigured hardcoded true (useElevenLabsVoice.ts:75). Botão de microfone: src/components/assistant/VoiceControls.tsx:9,64-66 via ChatInputArea (SalesAssistantChat.tsx:24,369).| cético: Confirmado: src/hooks/useElevenLabsVoice.ts:75 'const isApiConfigured = true;' é fixo/hardcoded; o STT real usa window.SpeechRecognition/webkitSpeechRecognition do navegador (useElevenLabsVoice.ts:198-200), não ElevenLabs. grep -rn elevenlabs-stt src → 0 chamadores, e 'elevenlabs-stt' não está na allowlist deploy.ym…

### F1134 · Gap "classe mundial" já existente: Busca semântica

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Busca semântica" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Igual ao original: a entrada de menu 'Busca Semântica' (/busca) chama uma function fora da allowlist e falha em produção.
- **Evidência:** Caminho funcional: src/pages/SmartSearch.tsx:9,45 → src/hooks/useSemanticSearch.ts:34 (semantic-search, na allowlist deploy.yml:144) → supabase/functions/semantic-search/index.ts:84-93 (gateway) :199 rpc search_products_semantic (existe: functions/public/search_products_semantic__2244ad44d29271b6.sql). Caminho quebrado: rota /busca (AppRoutes.tsx:950, menu 'Busca Semântica' sidebarMenuData.ts:164,266) → src/pages/SemanticSearch.tsx:4 SemanticSearchDialog → src/hooks/semantic/useSemanticSearch.ts:26 invoca semantic-search-universal, FORA da allowlist; src/components/command/CommandPalette.tsx também usa esse hook.| cético: Confirmado: a rota /busca usa src/pages/SemanticSearch.tsx → SemanticSearchDialog → src/hooks/semantic/useSemanticSearch.ts:25-28, que invoca 'semantic-search-universal' — função AUSENTE da allowlist ACTIVE (.github/workflows/deploy.yml:144, verificado por grep direto …

### F1138 · Gap "classe mundial" já existente: Resumo de reunião

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Resumo de reunião" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Igual ao original: publicar summarize-call-recording e transcribe-call-recording.
- **Evidência:** Edge existe: supabase/functions/summarize-call-recording/index.ts:12 (LOVABLE_API_KEY), :17 tool extract_meeting_summary, :165-172 fetch gateway, :196 rpc update_call_recording_summary (existe no banco: functions/public/update_call_recording_summary__a3b08e208054d367.sql). UI: src/hooks/conversational/useSummarizeRecording.ts:10, SummarizeButton.tsx, RecordingSummaryDrawer.tsx, encadeado em useTranscribeRecording.ts:30. Porém summarize-call-recording está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144) e depende de transcribe-call-recording, também fora.| cético: Confirmado: 'summarize-call-recording' é chamado em src/hooks/conversational/useTranscribeRecording.ts e useSummarizeRecording.ts, mas AUSENTE da allowlist ACTIVE deploy.yml:144 (verificado por grep direto). Depende também de transcribe-call-recording, igualmente ausente.

### F1140 · Gap "classe mundial" já existente: Talk ratio / sentimento

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Talk ratio / sentimento" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Igual ao original: sem transcribe-call-recording publicado, talk ratio/sentimento nunca é calculado em produção.
- **Evidência:** Backend existe e está publicado: analyze-conversation-metrics (allowlist) calcula seller_talk_ratio/client_talk_ratio em supabase/functions/analyze-conversation-metrics/index.ts:107-111; analyze-sentiment-timeline na allowlist. UI: ConversationMetricsFeed (ConversationalIntelligenceHub.tsx:36), ConversationMetricsCard e SentimentTimelineChart (RecordingSummaryDrawer.tsx:20,23); hooks useConversationMetrics.ts:86, useSentimentTimeline.ts:28. Porém só disparam após transcrição (useTranscribeRecording.ts:53,70) e transcribe-call-recording está FORA da allowlist deploy.yml:144; call_transcripts e call_sentiment_timeline com 0 linhas (stats.md:351-352).| cético: analyze-conversation-metrics e analyze-sentiment-timeline estão na allowlist deploy.yml:144 (confirmado). Mas dependem de transcrição prévia via useTranscribeRecording.ts, e transcribe-call-recording está AUSENTE da allowlist. call_t…

### F1141 · Gap "classe mundial" já existente: Transcrição / diarização

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Transcrição / diarização" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Igual ao original: publicar transcribe-call-recording.
- **Evidência:** transcribe-call-recording existe (supabase/functions/transcribe-call-recording/index.ts:38-39 LOVABLE_API_KEY, :144 fetch gateway), UI TranscribeButton (src/pages/ConversationalIntelligence.tsx:31,262 → useTranscribeRecording.ts:10), mas FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144). diarize-call-recording está na allowlist (useDiarizeRecording.ts:9; useTranscribeRecording.ts:27) mas depende de transcrição prévia. call_transcripts 0 linhas (stats.md:352).| cético: 'transcribe-call-recording' existe em supabase/functions/transcribe-call-recording/index.ts mas está AUSENTE da allowlist ACTIVE deploy.yml:144 (grep direto confirma). 'diarize-call-recording' ESTÁ na allowlist mas depende de transcrição prévia (useTranscribeRecording.ts:27-30, encadeado após diarize, antes de summarize). call_transcripts com 0 linhas (stats.md:352).

### F1142 · Cascata de análises após ingestão de call_recordings

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** PARCIAL: process-call-recording-ingest-1min agendado; demais análises por clique em useTranscribeRecording.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:177`
- **O que falta:** Igual ao original: publicar process-call-recording-ingest e transcribe-call-recording; mover a cascata para o servidor.
- **Evidência:** Cron existe: snapshot cron.md:29 'process-call-recording-ingest-1min' * * * * * → trigger_internal_edge_job('process-call-recording-ingest') (functions/public/trigger_internal_edge_job__f02f045c8b4350ab.sql: net.http_post para /functions/v1/<nome>); cron-runs.md:200-206 'succeeded 1 row' registra apenas o enfileiramento do http_post. A function alvo está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144) → não deployada. A edge de ingestão não encadeia análises (grep -nE 'transcribe\|invoke' supabase/functions/process-call-recording-ingest/index.ts → 0). Cascata é client-side após clique: src/hooks/conversational/useTranscribeRecording.ts:23-115 (diarize→summarize→competitor→coaching→sentiment→critical→metrics→questions→objections→scorecard).| cético: Confirmado: cron 'process-call-recording-ingest-1min' * * * * * existe (cron.md:29). supabase/functions/process-call-recording-i…

### F1143 · Domínio dormente: Call Intelligence / gravação de chamada (18 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 18 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-225`
- **O que falta:** Igual ao original: nenhuma tabela do grupo recebe dado real; publicar as functions faltantes.
- **Evidência:** Tabelas existem com RLS: tables.md:53-67 (call_coaching_scorecards, call_conversation_metrics, call_critical_moments, call_insights, call_objections, call_questions, call_recordings, call_sentiment_timeline, call_transcripts), :366 twilio_call_sessions. Todas 0 linhas: stats.md:96 (call_recordings), :348 (call_insights), :351 (call_sentiment_timeline), :352 (call_transcripts). UI acessível: rotas /conversational-intelligence e /gravacoes (AppRoutes.tsx:348-353), menu sidebarMenuData.ts:152. Topo do funil (process-call-recording-ingest) e transcrição fora da allowlist deploy.yml:144.| cético: Tabelas do grupo (call_recordings, call_insights, call_sentiment_timeline, call_transcripts, etc.) existem com RLS='sim' no snapshot tables.md e todas com 0 linhas confirmado em stats.md (96, 348, 351, 352). UI acessível via rota /conversational-intelligence. Função de topo de funil (process-call-re…

### F1144 · Domínio dormente: Coaching / desenvolvimento (8 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 8 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-232`
- **O que falta:** Igual ao original: módulo construído sem dado real em produção.
- **Evidência:** Tabelas existem com RLS: tables.md:82 coaching_actions, :85 coaching_sessions, :243 playbook_progress, :244 playbooks, :334 skill_assessments. Todas 0 linhas: stats.md:129,144,209,255,300. UI existe: CoachingSessionPlanner em src/components/coaching/CoachingIntelligenceHub.tsx:32 (useCoachingSessions em src/components/coaching/sessions/*), rota /coaching-inteligente (AppRoutes.tsx:397-400); playbooks em /sales-enablement (usePlaybooks.ts). Edges que gravam coaching_actions na allowlist (generate-coaching-actions, extract-coaching-actions).| cético: coaching_actions, coaching_sessions, playbooks, playbook_progress, skill_assessments existem com RLS='sim' em tables.md (linhas 82, 85, 243-244, 334). UI existe (rota /sales-enablement, /coaching-inteligente). generate-coaching-actions e extract-coaching-actions estão na allowlist deploy.yml:144, mas extract-coaching-actions depende de transc…

### F1146 · Pipeline de Call Intelligence ocioso: call_recordings vazia bloqueia ~20 funções

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** call_recordings, call_transcripts, call_insights, call_objections, call_questions, call_sentiment_timeline, call_critical_moments, call_coaching_scorecards, call_conversation_metrics todas com 0 linhas; nada entra pelo topo do funil (process-call-recording-ingest).
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:520-531`
- **O que falta:** Igual ao original: publicar process-call-recording-ingest e transcribe-call-recording na allowlist; validar upload→call_recordings→call_transcripts.
- **Evidência:** Upload: src/components/conversational/CallRecordingUploader.tsx:7 montado em src/pages/ConversationalIntelligence.tsx:29,121 (rota /conversational-intelligence/gravacoes, AppRoutes.tsx:352-353) → src/hooks/conversational/useUploadCallRecording.ts:40-49 (bucket call-recordings existe, storage.md:8) :62-67 insert em call_recording_ingest_jobs (tabela existe RLS sim, tables.md:64; 0 linhas stats.md:141) :85 invoke process-call-recording-ingest. A function está FORA da allowlist ACTIVE (.github/workflows/deploy.yml:144) e o cron de 1min (cron.md:29) aponta para a mesma function → linha nunca chega a call_recordings (0 linhas, stats.md:96); transcrição (transcribe-call-recording) também fora da allowlist.| cético: Fluxo de upload confirmado linha a linha em src/hooks/conversational/useUploadCallRecording.ts: upload no bucket 'call-recordings', insert em call_recording_ingest_jobs, depois inv…

### F1148 · Skill assessments periódicas

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Falta avaliações periódicas de skills.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:199`
- **O que falta:** Agendar a avaliação (job pg_cron via trigger_internal_edge_job('analyze-skill-gaps') ou net.http_post com segredo de cron) para torná-la periódica; hoje só roda pelo botão em src/components/coaching/skills/SkillGapSummary.tsx.
- **Evidência:** Tabela existe: tables/public/skill_assessments.md (RLS sim, 4 policies, colunas skill/score/trend/last_assessed_at). Escrita: supabase/functions/analyze-skill-gaps/index.ts:273 upsert em skill_assessments; function está na allowlist (deploy.yml:144 contém analyze-skill-gaps). UI: src/hooks/coaching/useSkillGapAnalyzer.ts:127-146 useAnalyzeSkillGaps invoca a function sob demanda (botão em src/components/coaching/skills/SkillGapSummary.tsx:14); src/pages/Competencias.tsx roteado em AppRoutes.tsx:798 e menu sidebarMenuData.ts:149. Periodicidade ausente: grep -iE 'skill\|competenc\|gap\|analyze-skill' cron.md → 0 resultados; grep -iE 'schedule\|cron\|periodic' supabase/functions/analyze-skill-gaps/index.ts → 0 resultados. Nota: src/hooks/useCompetencyData.ts:22-33 lê activities/sales/deal_outcomes, não skill_assessments.| cético: Confirmado: cron.md lista 45 jobs e nenhum chama analyze-skil…

### F3606 · /inteligencia: Intelligence.tsx wrapper de IntelligenceCockpit

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Wrapper fino; probe não achou camada de dados em 2 níveis.
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:323-323`
- **O que falta:** Ligar RelationshipGraph e ScenarioSimulator a dados reais (ou retirá-los) e adicionar entrada de menu para /inteligencia.
- **Evidência:** A rota existe: src/routes/AppRoutes.tsx:716 <Route path="/inteligencia" element={<Intelligence />} />; src/pages/Intelligence.tsx:2,17 monta IntelligenceCockpit; IntelligenceCockpit.tsx:28,35-36 usa useLatestBriefing (executive_briefings, tables.md:155, RLS sim) e useDashboardKPIsPeriod, o que atende o critério de dado real. Porém RelationshipGraph.tsx:10-38 é só um estado vazio fixo; ScenarioSimulator.tsx:30-32 parte de valores fixos (70/25/15) e :71 simula localmente com setTimeout. Não há item de menu para /inteligencia (sidebarMenuData.ts:250 aponta para /dashboard/inteligencia).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F5172 · Componente/tela ConversationalIntelligence (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO: ambos ainda existem em src/pages/ sem rota.| Doc: `src/pages/ConversationalIntelligence.tsx` (420 linhas) sem rota; único lugar que monta CallRecordingUploader, TranscribeButton, DiarizeButton, TranscriptViewer, CallRecordingPlayer e CallStatsPanel. A rota /conversational-intelligence usa o Hub, sem upload. \| src/pages/ConversationalIntelligence.tsx não é alcançada a partir de src/main.tsx. \| lazyPages.ts:73-75 importa ConversationalIntelligenceHub, não ConversationalIntelligence.tsx; grep por import do arquivo → 0. Página completa (uploader, transcrição, diarização) sem rota. \| A.13 2.2 D: rota usa ConversationalIntelligenceHub (lazyPages.ts:73-75); TranscribeButton só na …
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:54`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:101-101`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:256-256`, `docs/estado/01_FRONTEND_ROTAS.md:217-223`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:451`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:135`
- **O que falta:** Publicar process-call-recording-ingest e transcribe-call-recording; opcionalmente incluir /conversational-intelligence/gravacoes no menu.
- **Evidência:** A página agora está roteada: lazyPages.ts:74-75 → AppRoutes.tsx:352-353 '/conversational-intelligence/gravacoes'. Há link a partir do Hub (ConversationalIntelligenceHub.tsx:124), mas nenhum item no menu (grep -c gravacoes sidebarMenuData.ts → 0). Upload e transcrição dependem de process-call-recording-ingest (useUploadCallRecording.ts:85) e transcribe-call-recording (useTranscribeRecording.ts:10), ambas fora da allowlist deploy.yml:144. diarize-call-recording está publicada.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5173 · ROIDashboard com métrica de valor da IA

- **Tipo:** Rota/tela
- **O que os docs afirmam:** A.13 P: src/pages/ROIDashboard.tsx genérico.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:454`
- **O que falta:** Adicionar métrica de valor da IA (ex.: deals tocados por IA/assistente, uso × conversão) ao useROIDashboard e uma seção na página.
- **Evidência:** ROIDashboard está roteada em /roi (AppRoutes.tsx:672) e no menu (sidebarMenuData.ts:283). Mas src/hooks/dashboard/useROIDashboard.ts:53,65,77 lê só salespeople, sales e activities. grep -niE '\bIA\b\|ai_\|copilot\|assist' em ROIDashboard.tsx, useROIDashboard.ts e src/components/roi/*.tsx → 0 resultados. Não há métrica de valor da IA.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5174 · Rota /agentes (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions ai-agent-orchestrator. Status no doc: BLOQUEADO: edge ai-agent-orchestrator indisponível; edge `ai-agent-orchestrator` não publicada (chamada por `useStartAgentRun.ts:22` e `useApproveAgentRun.ts:17`; o inventário estático não captou)| Rota /agentes (AppRoutes.tsx:268) renderiza src/pages/AIAgents.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=4 useQuery=4 mut=2 (árvore 19 arq.) \| API.md declara a rota `/agentes` renderizando o componente AIAgents com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:107`, `docs/estado/01_FRONTEND_ROTAS.md:188-188`, `docs/API.md:429-429`
- **O que falta:** Publicar ai-agent-orchestrator (allowlist deploy.yml:144).
- **Evidência:** A rota /agentes está em src/routes/AppRoutes.tsx:951 → AIAgents (lazyPages.ts:281) e no menu em sidebarMenuData.ts:166,236,267. A ação principal usa ai-agent-orchestrator (useStartAgentRun.ts:22, useApproveAgentRun.ts:17), ausente da allowlist deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5177 · Rota /busca (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions semantic-search-universal. Status no doc: BLOQUEADO: edge semantic-search-universal indisponível| Rota /busca (AppRoutes.tsx:267) renderiza src/pages/SemanticSearch.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=0 mut=0 (árvore 7 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| API.md declara a rota `/busca` renderizando o componente SemanticSearch com acesso "autenticado".
- **Fontes:** `docs/prod-readiness.md:131`, `docs/estado/01_FRONTEND_ROTAS.md:187-187`, `docs/API.md:428-428`
- **O que falta:** Publicar semantic-search-universal (allowlist deploy.yml:144) e popular semantic_index (ver F5164).
- **Evidência:** A rota /busca está em AppRoutes.tsx:950 → SemanticSearch (lazyPages.ts:280) → SemanticSearchDialog (src/pages/SemanticSearch.tsx:4) → src/hooks/semantic/useSemanticSearch.ts:25, que invoca 'semantic-search-universal'. Essa function está ausente da allowlist deploy.yml:144, e public.semantic_index tem 0 linhas (stats.md:25). A rota está no menu (sidebarMenuData.ts:164,266).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5179 · Rota /coaching-inteligente (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** salesperson-coaching só como aba do Analytics e em /coaching-inteligente; falta painel pessoal persistente.| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200, chamando as edge functions analyze-skill-gaps, coaching-impact-summary, coaching-intelligence, coaching-session-prep, detect-coaching-opportunities. Status no doc: BLOQUEADO: edge coaching-impact-summary indisponível \| Rota /coaching-inteligente (AppRoutes.tsx:158) renderiza src/pages/CoachingInteligente.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=3 useQuery=2 mut=2 (árvore 14 arq.) \| API.md declara a rota `/coaching-inteligente` r…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:74`, `docs/prod-readiness.md:138`, `docs/estado/01_FRONTEND_ROTAS.md:89-89`, `docs/API.md:330-330`
- **O que falta:** Publicar coaching-impact-summary (e salesperson-coaching, se mantido); criar painel pessoal persistido do vendedor.
- **Evidência:** A rota /coaching-inteligente está em AppRoutes.tsx:397 (guard Manager) → CoachingInteligente.tsx:3,9 → CoachingIntelligenceHub.tsx:33,294, que monta CoachingImpactTracker. Ele usa useCoachingImpact (impact/CoachingImpactTracker.tsx:14,47), que invoca 'coaching-impact-summary' (useCoachingImpact.ts:40), ausente da allowlist deploy.yml:144. 'salesperson-coaching' (CoachingComparison.tsx:24) também está ausente. A rota está no menu (sidebarMenuData.ts:328).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5180 · Rota /competencias (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc lista /competencias entre os itens de FUNCIONALIDADES_SEM_UI resolvidos com página ou consumidor real.| Falta página /competencias consumindo useCompetencyData com radar chart, matriz de skills e plano de desenvolvimento. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| Rota /competencias (AppRoutes.tsx:229) renderiza src/pages/Competencias.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=0 (árvore 8 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| API.md declara a rota `/competencias` renderizando o componente …
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:206`, `docs/FUNCIONALIDADES_SEM_UI.md:14`, `docs/prod-readiness.md:141`, `docs/estado/01_FRONTEND_ROTAS.md:155-155`, `docs/API.md:396-396`
- **O que falta:** Estado de erro; matriz de skills e plano de desenvolvimento a partir de skill_assessments/skill_development_tracks; insights calculados a partir dos dados em vez de texto fixo.
- **Evidência:** A rota /competencias está em AppRoutes.tsx:798 e no menu (sidebarMenuData.ts:149,222,258). A página consome useCompetencyData (Competencias.tsx:2,32). Porém: as recomendações são textos-modelo fixos (Competencias.tsx:34-49); os cards 'Pontos Fortes', 'Atenção Necessária' e 'Treinamentos Sugeridos' são texto estático (Competencias.tsx:194-226); não há estado de erro, porque o hook engole o erro (useCompetencyData.ts:39-40); não há matriz de skills nem plano persistido (skill_assessments e skill_development_tracks, tables.md:334-335, não são usadas).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5181 · Rota /conversational-intelligence (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Análise de gravações de chamadas via IA com sentimento, talk-ratio, tópicos, objeções e dicas de coaching.| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions aggregate-coaching-scorecard, analyze-call, analyze-conversation-metrics, analyze-objection-handling, analyze-question-quality, analyze-sentiment-timeline, calculate-committee-coverage, conversational-intelligence, detect-competitor-mentions, detect-critical-moments, extract-coaching-actions, extract-committee-from-call, summarize-call-recording. Status no doc: BLOQUEADO: edge calculate-committee-coverage, summarize-call-recording indisponível \| Rota /conversational-intelligence…
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:564-567`, `docs/prod-readiness.md:145`, `docs/estado/01_FRONTEND_ROTAS.md:82-82`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:323-323`
- **O que falta:** Publicar process-call-recording-ingest, transcribe-call-recording e summarize-call-recording; validar ponta a ponta com uma gravação real.
- **Evidência:** A rota /conversational-intelligence está em AppRoutes.tsx:348-349 → ConversationalIntelligenceHub (lazyPages.ts:71-72), somente leitura via conversational-intelligence, que está publicada. O fluxo upload→análise depende de /gravacoes, cujo upload, transcrição e resumo chamam process-call-recording-ingest (useUploadCallRecording.ts:85), transcribe-call-recording (useTranscribeRecording.ts:10) e summarize-call-recording (:30). As três estão ausentes da allowlist deploy.yml:144. call_recordings tem 0 linhas (stats.md:96), e a tabela call_analyses não existe (grep call_analyses tables.md → 0). A rota está no menu (sidebarMenuData.ts:152).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3607 · Rota /conversational-intelligence/gravacoes (ConversationalIntelligence.tsx)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions aggregate-coaching-scorecard, analyze-call, analyze-conversation-metrics, analyze-objection-handling, analyze-question-quality, analyze-sentiment-timeline, detect-competitor-mentions, detect-critical-moments, diarize-call-recording, extract-coaching-actions, process-call-recording-ingest, summarize-call-recording, transcribe-call-recording. Status no doc: BLOQUEADO: edge process-call-recording-ingest, summarize-call-recording, transcribe-call-recording indisponível
- **Fontes:** `docs/prod-readiness.md:146`
- **O que falta:** Publicar process-call-recording-ingest, summarize-call-recording e transcribe-call-recording (incluir na allowlist deploy.yml:144, o que exige liberar vagas no limite de 100 functions) para upload, transcrição e resumo funcionarem; hoje o cron de ingestão roda contra function inexistente.
- **Evidência:** rota /conversational-intelligence/gravacoes → src/pages/ConversationalIntelligence.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em src/routes/AppRoutes.tsx:352-353 → ConversationalIntelligenceRecordings = src/pages/ConversationalIntelligence.tsx (lazyPages.ts:74-75). A justificativa 'sem menu' do mecânico está errada: o hub do menu (sidebarMenuData.ts:152 '/conversational-intelligence') tem link em src/components/conversational/ConversationalIntelligenceHub.tsx:124 para /conversational-intelligence/gravacoes. O motivo real do PARCIAL: 3 edges chamadas pelo fluxo estão fora da allowlist ACTIVE de .github/workflows/deploy.yml:144 (process-call-recording-ingest, summarize-call-recording, transcribe-call-recording → 0 ocorrências) e são invocadas por src/hooks/conversational/useUploadCallRecording.ts:85, useTranscribeRecording.ts:10,30 e…

### F3608 · Rota /inteligencia (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/inteligencia` renderizando o componente Intelligence com acesso "autenticado".| Doc: a página inteira é maquete; nenhum componente de `src/components/intelligence/` importa hook de dados nem Supabase. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions generate-executive-briefing. Status no doc: OK \| Rota /inteligencia (AppRoutes.tsx:213) renderiza src/pages/Intelligence.tsx; sem role explícito (só autenticação global). Classificação do doc: SUGERIDO_OU_INICIADO. Evidência: menu (sidebarMenuData.ts) · sb=0 useQuery=0 mut=0 (árvore 7 arq.) · sem nenhuma chamada supabase/useQuery em 2 níveis de imports \| A rot…
- **Fontes:** `docs/API.md:380-380`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:56-58`, `docs/prod-readiness.md:181`, `docs/estado/01_FRONTEND_ROTAS.md:139-139`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:207-207`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:121`
- **O que falta:** Dados reais para RelationshipGraph e ScenarioSimulator, estados de loading/erro/vazio no Cockpit e item de menu apontando para /inteligencia.
- **Evidência:** rota /inteligencia → src/pages/Intelligence.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em src/routes/AppRoutes.tsx:716 (Intelligence, lazyPages.ts:216), dentro da área autenticada. A afirmação dos docs de que é 'maquete' sem nenhum hook está desatualizada: IntelligenceCockpit.tsx:28-36 lê executive_briefings e KPIs; ExecutiveSummaryReport.tsx:21-23 usa useGenerateBriefing (invoke de generate-executive-briefing, na allowlist deploy.yml:144); ActivityPulse.tsx:11-15 e PerformanceTrends.tsx:25-30 consultam 'sales'. Continua PARCIAL: RelationshipGraph.tsx:26-36 é só placeholder fixo; ScenarioSimulator.tsx:31-33 e :71 usa valores fixos e simulação local com setTimeout; o Cockpit não trata loading/erro (só data em :35-36); sem entrada no sidebar (sidebarMenuData.ts:250 vai para /dashboard/inteligencia, que renderiza Index em AppRoutes.ts…

### F5184 · Rota /perguntar (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** AskAnything.tsx + NLQInput, NLQAnswerCard, NLQDataChart via useNLQ.ts:44 → nlq-query (não compila); resolvers em queryResolvers.ts.| Superior. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions nlq-query. Status no doc: BLOQUEADO: edge nlq-query indisponível \| Rota /perguntar (AppRoutes.tsx:265) renderiza src/pages/AskAnything.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=0 mut=0 (árvore 9 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| API.md declara a rota `/perguntar` renderizando o componente AskAnything com …
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:227`, `docs/benchmark/RAMPER_2026-07.md:122`, `docs/prod-readiness.md:201`, `docs/estado/01_FRONTEND_ROTAS.md:185-185`, `docs/API.md:426-426`
- **O que falta:** Publicar nlq-query (allowlist deploy.yml:144) e validar uma pergunta real.
- **Evidência:** A rota /perguntar está em AppRoutes.tsx:948 → AskAnything (src/pages/AskAnything.tsx:6-8: NLQInput, NLQAnswerCard, useNLQ) e no menu (sidebarMenuData.ts:162,265). src/hooks/nlq/useNLQ.ts:53 invoca 'nlq-query', ausente da allowlist deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5185 · Rota /playbooks (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** CRUD de playbooks por estágio de venda.| Rota /playbooks incluída no sweep de acessibilidade autenticado. \| Doc declara a rota `/playbooks` servida pela página `Playbooks.tsx` (acesso: Admin/Manager). Playbooks de vendas. \| API.md declara a rota `/playbooks` renderizando o componente Playbooks com acesso "admin ou gestor". \| Rota /playbooks (AppRoutes.tsx:137) renderiza src/pages/Playbooks.tsx; role: admin ou manager. Classificação do doc: SUGERIDO_OU_INICIADO. Evidência: menu (sidebarMenuData.ts) · sb=0 useQuery=0 mut=0 (árvore 10 arq.) · sem nenhuma chamada supabase/useQuery em 2 níveis de imports \| Playbooks organizados por estágio com DnD.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:290-292; docs/FUNCIONALIDADES_SISTEMA.md:494-494; docs/FEATURE_SUMMARY.md:121-121`, `docs/reports/QA_ONDA_L_FINAL.md:121-121`, `docs/DOCUMENTACAO_SISTEMA.md:699-702`, `docs/prod-readiness.md:203`, `docs/API.md:309-309`, `docs/estado/01_FRONTEND_ROTAS.md:68-68` e mais 1
- **O que falta:** Adicionar a criação de playbook na UI (onCreate + diálogo usando useCreatePlaybook) e unificar os hooks duplicados.
- **Evidência:** A rota /playbooks está em AppRoutes.tsx:305 (guard Manager) → Playbooks.tsx:2,24 → PlaybooksManager, e no menu (sidebarMenuData.ts:342). Há leitura (PlaybooksManager.tsx:23) e edição, exclusão e reordenação via PlaybookCard, mas não há criação: PlaybooksManager.tsx:187-191 monta PlaybookEmptyState sem onCreate, e useCreatePlaybook (usePlaybookMutations.ts:52) não tem consumidor. Os hooks estão duplicados com sales/useSalesEnablement.ts (F5161/F5165).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1153 · Simulação de ROI de IA

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Backlog crítico: demonstrar valor financeiro gerado pelas automações de IA (prioridade alta).
- **Fontes:** `docs/auditoria_enterprise_v5.md:70`
- **O que falta:** Calcular valor financeiro (custo/hora do vendedor, receita influenciada por ações de IA como next-best-action/coaching), registrar custo de tokens por chamada de IA (tabela de uso com RLS, ver F1162), trocar a constante de 5 min/execução em supabase/functions/automation-suggestions/index.ts:74 por medição real e cobrir as functions de IA, não só automation_workflows.
- **Evidência:** Existe ROI de automações roteado com dado real, mas sem valor financeiro e sem IA: rota /automacao-inteligente (src/routes/AppRoutes.tsx:389-392, Manager; menu sidebarMenuData.ts:329) → src/components/automation/AutomationIntelligenceHub.tsx:72,84 ('sugestões de IA e métricas de ROI') com cards de execuções 30d, taxa de sucesso e 'Tempo economizado' em horas (:117-146). Hook src/hooks/automation/useAutomationIntelligence.ts:41 invoca automation-suggestions (allowlist deploy.yml:144), que lê automation_workflows/automation_runs reais (supabase/functions/automation-suggestions/index.ts:64-66; tabelas com RLS em tables.md:34-35), mas o 'valor' é constante fixa: index.ts:74 'timeSavedMinutes = totalRuns * 5'. As sugestões são regras fixas, sem LLM (ausente: grep -nE 'LOVABLE\|ai.gateway\|gemini\|openai' supabase/functions/automation-suggestions/index.ts → 0). Nada de custo ou uso de IA: aus…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F1154 · UI para salesperson-coaching: painel "Meu Coach" com sugestões personalizadas

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta painel "Meu Coach" com sugestões personalizadas.
- **Fontes:** `docs/FUNCIONALIDADES_SEM_UI.md:98`
- **O que falta:** Adicionar salesperson-coaching à allowlist em .github/workflows/deploy.yml:144 (ou trocar a chamada de src/components/analytics/CoachingComparison.tsx por personal-assistant-stream/dados locais) e fazer src/hooks/sales/useSalespersonCoaching.ts usar a function em vez de regras fixas; o painel pessoal já existe em /meu-assistente.
- **Evidência:** Edge function existe: supabase/functions/salesperson-coaching/index.ts (enforceRateLimit :21; lê salespeople/deal_outcomes :47-97). FORA da allowlist: deploy.yml:144 não contém 'salesperson-coaching' (0 ocorrências) → não roda em produção. UI: src/components/analytics/CoachingComparison.tsx:24-29 invoca 'salesperson-coaching' (quebra em prod); src/components/analytics/SalespersonCoaching.tsx:27 usa src/hooks/sales/useSalespersonCoaching.ts, que NÃO chama a function e gera strengths/improvements/actions por regras fixas no cliente (:119-190). Ambas montadas em src/pages/Analytics.tsx:107-108 em visão de gestor (seletor de vendedor), sem painel 'Meu Coach' pessoal (grep -iE 'meu coach' src/ → 0).| cético: Veredito mantido, mas com correção do 'o que falta': o painel pessoal 'Meu Coach' já existe em /meu-assistente (src/routes/AppRoutes.tsx:947; src/pages/MeuAssistente.tsx:63,158) usando p…

### F1155 · Video library (training, demos)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta biblioteca de vídeos.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:197`
- **O que falta:** Biblioteca de vídeos com player embutido, upload para bucket privado de storage com policies e registro de visualização por vendedor.
- **Evidência:** Não há biblioteca dedicada: ausente grep -rn -iE 'training_video\|video_library\|videoLibrary' src/ supabase/ → 0 resultados; storage.md não tem bucket de vídeos de treinamento (só call-recordings aceita video/mp4). Existe genérico: sales_enablement_assets com asset_type 'video' e categoria 'training' (tables/public/sales_enablement_assets.md:23-24 asset_type/file_url; src/components/enablement/SalesEnablementHub.tsx:75,80,169,347) listado em /sales-enablement (AppRoutes.tsx:771), abrindo file_url externo via window.open — sem player, sem upload para storage, sem progresso de visualização.| cético: Confirmado: nenhum player de vídeo no front (grep -rln -iE '<video\|ReactPlayer\|youtube\.com/embed\|vimeo' src → 0); nenhuma rota/menu de treinamento/vídeo (grep -iE 'trein\|training\|video' AppRoutes.tsx sidebarMenuData.ts → 0). Existe apenas filtro por tipo 'Vídeo' e categoria 'Treinamento…

### F1157 · generate-coaching-actions autentica cron via _internal_secrets[coaching_cron_secret]

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** generate-coaching-actions/index.ts:42-49 lê public._internal_secrets["coaching_cron_secret"] (tabela com 1 linha) em vez do Vault.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:208-212`
- **O que falta:** Adicionar [functions.generate-coaching-actions] verify_jwt = false em supabase/config.toml (a function já valida JWT/segredo), redeployar e confirmar em net._http_response que os triggers recebem 200; recomendado mover coaching_cron_secret para vault.secrets.
- **Evidência:** O código lê o segredo da tabela: supabase/functions/generate-coaching-actions/index.ts:49-61 (sem Authorization, busca _internal_secrets['coaching_cron_secret'] e compara com X-Cron-Secret, 401 se divergir). A tabela existe com RLS deny-all (tables.md:7; tables/public/internal_secrets.md:40-48, policy ALL anon/authenticated USING false). A function está na allowlist deploy.yml:144. Porém o caminho de cron fica inalcançável: generate-coaching-actions não tem bloco em supabase/config.toml (grep -c generate-coaching-actions supabase/config.toml → 0), o índice gerado registra 'verify_jwt': true (codigo/edge-functions.json) e o deploy usa 'supabase functions deploy "$FN"' sem --no-verify-jwt (deploy.yml:148). Os chamadores reais são triggers em call_recordings (triggers.md:64-65) que mandam só X-Cron-Secret, sem Authorization: functions/public/trg_recording_generate_coaching__12ae32cb1ec02d0…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5191 · Tabela public.ai_sales_insights com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela ai_sales_insights existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:459`
- **O que falta:** Coluna updated_at NOT NULL + trigger; policy usando get_current_salesperson_id() ou JOIN em salespeople.auth_user_id
- **Evidência:** tables/public/ai_sales_insights.md:7 RLS sim. As colunas terminam em created_at (:24) e 'grep -c updated_at' → 0, mas docs/SCHEMA_CONVENTIONS.md:11-13 exige created_at/updated_at NOT NULL. A única policy é de SELECT (:52) e compara sales.salesperson_id = auth.uid(). Só que sales.salesperson_id é FK para salespeople(id) (sales.md:85), id gerado por gen_random_uuid() (salespeople.md:20) e diferente de auth_user_id (salespeople.md:29). Resultado: o vendedor não casa com a policy.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5192 · Tabela public.automation_runs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela automation_runs existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:469`
- **O que falta:** Coluna updated_at; remover a policy SELECT USING true
- **Evidência:** tables/public/automation_runs.md:7 RLS sim. 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. A policy 'Authenticated users can view runs' (:50-57) é SELECT com USING true e permissiva, o que anula automation_runs_select_admin_manager (:60-67).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5194 · Tabela public.buying_committee com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela buying_committee existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:475`
- **O que falta:** Policies com get_current_salesperson_id(); updated_at/created_at NOT NULL
- **Evidência:** tables/public/buying_committee.md:7 RLS sim. updated_at existe e tem o trigger set_updated_at (:27, :73), mas é nullable (:27), contra docs/SCHEMA_CONVENTIONS.md:11-13. As policies ALL (:55) e SELECT (:65) usam sales.salesperson_id = auth.uid(), e salesperson_id referencia salespeople(id) (sales.md:85), que não é auth_user_id (salespeople.md:20,29). Na prática só admin/manager acessam.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5196 · Tabela public.buying_signals com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela buying_signals existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:477`
- **O que falta:** Coluna updated_at NOT NULL + trigger; created_at NOT NULL
- **Evidência:** tables/public/buying_signals.md:7 RLS sim. 'grep -c updated_at' → 0 e created_at é nullable (:26), contra docs/SCHEMA_CONVENTIONS.md:11-13. A única policy é de SELECT para admin/manager (:55).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5197 · Tabela public.call_coaching_scorecards com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_coaching_scorecards existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:488`
- **O que falta:** Coluna updated_at + trigger; SELECT restrito por salesperson_id/call_recordings
- **Evidência:** tables/public/call_coaching_scorecards.md:7 RLS sim. 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13, embora a tabela seja mutável (policy ALL para admin/manager, :76). O SELECT tem USING true (:66) apesar de haver salesperson_id (:22) e recording_id (:21): qualquer vendedor lê os scorecards dos colegas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5198 · Tabela public.call_conversation_metrics com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_conversation_metrics existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:489`
- **O que falta:** Coluna updated_at; SELECT restrito via call_recordings
- **Evidência:** tables/public/call_conversation_metrics.md:7 RLS sim. 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:63) numa tabela ligada a recording_id (:20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5200 · Tabela public.call_insights com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_insights existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:491`
- **O que falta:** Coluna updated_at
- **Evidência:** tables/public/call_insights.md:7 RLS sim. Só há created_at (:33) e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. As policies de INSERT e SELECT via call_recordings com get_current_salesperson_id (:59-72) estão corretas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5201 · Tabela public.call_intelligence_triggers com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_intelligence_triggers existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:492`
- **O que falta:** Coluna updated_at NOT NULL + trigger; created_at NOT NULL
- **Evidência:** tables/public/call_intelligence_triggers.md:7 RLS sim. Só há created_at, nullable (:24), e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. A única policy é de SELECT com auth.role()='authenticated' (:52).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5202 · Tabela public.call_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_logs existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:493`
- **O que falta:** Coluna updated_at + trigger update_updated_at_column
- **Evidência:** tables/public/call_logs.md:7 RLS sim. Só há created_at (:28) e 'grep -c updated_at' → 0, embora a tabela seja mutável (policy 'Update own call logs', :76-80). docs/SCHEMA_CONVENTIONS.md:33-40 exige updated_at + trigger. As policies por owner_id (:56-90) estão corretas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5204 · Tabela public.call_objection_analysis com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_objection_analysis existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:495`
- **O que falta:** Colunas created_at/updated_at + trigger; SELECT para o dono via call_recordings, se a UI do vendedor ler
- **Evidência:** tables/public/call_objection_analysis.md:7 RLS sim. Não há created_at nem updated_at ('grep -c updated_at' → 0), contra docs/SCHEMA_CONVENTIONS.md:11-13. As policies ALL e SELECT são só para admin/manager (:58, :68), então o vendedor não vê a análise das próprias ligações (recording_id, :20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5205 · Tabela public.call_objections com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_objections existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:496`
- **O que falta:** Coluna updated_at; SELECT restrito via call_recordings
- **Evidência:** tables/public/call_objections.md:7 RLS sim. Só há created_at (:29) e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:68) numa tabela com recording_id (:20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5206 · Tabela public.call_question_analysis com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_question_analysis existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:497`
- **O que falta:** Colunas created_at/updated_at; SELECT restrito via call_recordings
- **Evidência:** tables/public/call_question_analysis.md:7 RLS sim. Não há created_at nem updated_at ('grep -c updated_at' → 0), contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:64) numa tabela com recording_id (:20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5207 · Tabela public.call_questions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_questions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:498`
- **O que falta:** Coluna updated_at; SELECT restrito via call_recordings
- **Evidência:** tables/public/call_questions.md:7 RLS sim. Só há created_at (:26) e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:56) numa tabela com recording_id (:20).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5209 · Tabela public.call_sentiment_timeline com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_sentiment_timeline existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:501`
- **O que falta:** Coluna updated_at
- **Evidência:** tables/public/call_sentiment_timeline.md:7 RLS sim. Só há created_at (:30) e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. As policies estão corretas: ALL para service_role (:62) e SELECT via call_recordings (:72).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5210 · Tabela public.call_transcripts com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela call_transcripts existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:502`
- **O que falta:** Coluna updated_at
- **Evidência:** tables/public/call_transcripts.md:7 RLS sim. Só há created_at (:25) e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. As policies de INSERT e SELECT via call_recordings (:51-64) estão corretas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5213 · Tabela public.coaching_opportunities com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela coaching_opportunities existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:518`
- **O que falta:** Colunas created_at/updated_at; SELECT restrito por salesperson_id
- **Evidência:** tables/public/coaching_opportunities.md:7 RLS sim. Não há created_at nem updated_at ('grep -c updated_at' → 0), contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:64) apesar de haver salesperson_id (:20): qualquer vendedor lê as oportunidades de coaching dos colegas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5214 · Tabela public.coaching_scorecard_config com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela coaching_scorecard_config existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:519`
- **O que falta:** Coluna updated_at + trigger; policy de escrita para admin, se a UI editar a config
- **Evidência:** tables/public/coaching_scorecard_config.md:7 RLS sim. Só há created_at, nullable (:24), e 'grep -c updated_at' → 0, contra docs/SCHEMA_CONVENTIONS.md:11-13. A única policy é de SELECT para authenticated (:50); não há policy de escrita para admin.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5216 · Tabela public.coaching_skill_benchmarks com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela coaching_skill_benchmarks existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:521`
- **O que falta:** Colunas created_at/updated_at + trigger
- **Evidência:** tables/public/coaching_skill_benchmarks.md:7 RLS sim. Não há created_at nem updated_at ('grep -c updated_at' → 0), contra docs/SCHEMA_CONVENTIONS.md:11-13, embora a tabela seja mutável (policy ALL para admin/manager, :63). O SELECT com true (:53) é aceitável para benchmark global.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5217 · Tabela public.committee_coverage_history com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela committee_coverage_history existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:530`
- **O que falta:** Colunas created_at/updated_at; SELECT restrito via sales/get_current_salesperson_id
- **Evidência:** tables/public/committee_coverage_history.md:7 RLS sim. Não há created_at nem updated_at ('grep -c updated_at' → 0), contra docs/SCHEMA_CONVENTIONS.md:11-13. SELECT com USING true (:63) numa tabela com sale_id (:20): qualquer autenticado lê o histórico de cobertura de vendas alheias.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5241 · Barrel de compatibilidade src/hooks/usePlaybooks.ts (refactor não terminado)

- **Tipo:** Service/lib
- **O que os docs afirmam:** `// Re-export from refactored modules for backwards compatibility` — prova documental de refactor parado.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:422,438`
- **O que falta:** Migrar os 7 consumidores para importar direto de src/hooks/playbooks/usePlaybookQueries.ts e usePlaybookMutations.ts e remover o barrel src/hooks/usePlaybooks.ts.
- **Evidência:** src/hooks/usePlaybooks.ts:1-23 — arquivo é só um barrel de re-export (comentário 'Re-export from refactored modules for backwards compatibility') apontando para src/hooks/playbooks/usePlaybookQueries.ts e usePlaybookMutations.ts. Confirmado por grep que 7 consumidores ainda importam do barrel, não dos módulos novos: src/components/pipeline/DealPlaybookModal.tsx, src/components/pipeline/DealCard.tsx, src/components/playbooks/PlaybooksManager.tsx, PlaybookCard.tsx, PlaybookItemRow.tsx, PlaybookAdherenceStats.tsx, src/pages/Playbooks.tsx. Critério do item ('consumidores importam direto de playbooks/ e barrel removido') não cumprido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5242 · Service/lib ai-gateway (3 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Endpoint compatível com OpenAI usado pelas funções de IA.| Camada de acesso a IA com default ai.gateway.lovable.dev configurável. \| L553/L558 P: analyze-win-loss usa fetchWithTimeout; ai-gateway.ts só define URL.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:445-445`, `docs/FUNCIONALIDADES_COMPLETAS.md:708-708`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:302`
- **O que falta:** Centralizar leitura de LOVABLE_API_KEY e o wrapper de timeout/circuit-breaker dentro de ai-gateway.ts; hoje cada edge function duplica essa lógica.
- **Evidência:** supabase/functions/_shared/ai-gateway.ts (9 linhas) só define LOVABLE_AI_CHAT_COMPLETIONS_URL/LOVABLE_AI_EMBEDDINGS_URL a partir de LOVABLE_AI_GATEWAY_URL; não lê LOVABLE_API_KEY nem implementa timeout/circuit-breaker. Confirmado em supabase/functions/analyze-win-loss/index.ts:4 (import fetchWithTimeout de '../_shared/fetch-with-timeout.ts', módulo diferente), linha 7 (import só da URL de ai-gateway.ts), linha 29 (LOVABLE_API_KEY lido localmente via Deno.env.get), linhas 48 e 169 (Authorization montado na própria function).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5243 · Service/lib briefingHelpers (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** L78 NI: briefingHelpers.ts:87-88 regex; BriefingNarrative.tsx:17 dangerouslySetInnerHTML.| briefingHelpers.sanitizeMarkdown usa regex single-pass contornável e injeta via dangerouslySetInnerHTML em BriefingNarrative.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:285`, `docs/auditoria/RELATORIO_FALHAS.md:78-82`
- **O que falta:** Substituir o regex de sanitizeMarkdown por DOMPurify (ou renderer de markdown seguro) antes do dangerouslySetInnerHTML em BriefingNarrative.tsx:17.
- **Evidência:** src/components/executive-briefing/briefingHelpers.ts:137-139 — sanitizeMarkdown faz apenas `md.replace(/<[^>]*>/g, '').replace(/\r\n/g, '\n')`, um regex single-pass (comentário próprio no código já reconhece isso). Confirmado: nenhuma ocorrência de 'DOMPurify' em briefingHelpers.ts nem BriefingNarrative.tsx (grep → 0 resultados). src/components/executive-briefing/BriefingNarrative.tsx:17 injeta o resultado via dangerouslySetInnerHTML (renderMarkdownSafe, briefingHelpers.ts:144).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1161 · Wrapper callAI com retry/breaker

- **Tipo:** Service/lib
- **O que os docs afirmam:** Sprint 2 P: sem wrapper.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:334`
- **O que falta:** Criar supabase/functions/_shared/call-ai.ts combinando fetch ao gateway + withRetry + withEdgeCircuitBreaker + registro de tokens e adotá-lo nas 46 functions de IA.
- **Evidência:** ausente: grep -rn 'callAI' supabase/functions → 0 resultados. supabase/functions/_shared/ai-gateway.ts exporta apenas URLs (:8-9 LOVABLE_AI_CHAT_COMPLETIONS_URL, LOVABLE_AI_EMBEDDINGS_URL), sem wrapper; usado por 39 functions. Primitivas existem isoladas: _shared/retry.ts:151 withRetry, _shared/circuit-breaker.ts:95 withEdgeCircuitBreaker, mas das 46 functions de IA apenas 1 usa withRetry/CircuitBreaker (grep -lE em cada index.ts). Doc A_planos_execucao.md:334 confirma 'sem wrapper callAI com retry/breaker'.| cético: Confirmado: supabase/functions/_shared/ai-gateway.ts:8-9 exporta só URLs; nenhum wrapper callAI (grep -rn callAI supabase/functions → 0). Primitivas isoladas: _shared/retry.ts:151 withRetry, _shared/circuit-breaker.ts:95 withEdgeCircuitBreaker; usadas apenas em 10 functions, quase todas não-IA (bitrix24-oauth, elevenlabs-*, twilio-click-to-call, wal-health-alert...); entre …

### F5244 · Tabela ai_sales_insights (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice C: 43 tabelas e 12 views tipadas (453 colunas) sem ligação literal no front/Edge.| Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto. \| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: insights de IA; sem produtor no repo. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo. \| O doc lista ai_sales_insights entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Insights de IA sem produtor. \| Tabela existe em produção com RLS, policies e índices e nenhum re…
- **Fontes:** `docs/auditoria/MATRIZ_FORENSE_BANCOS_E_CONTRATOS_2026-08-26.md:443-465`, `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/DEAD_TABLES.md:26`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:47`, `docs/estado/11_DADOS_BANCO.md:160-160`
- **O que falta:** Implementar um consumidor real (hook/edge function que grava/lê, ligado a fluxo de UI/cron) ou aplicar a migration de remoção planejada nos próprios docs (drop_dead_ai_sales_insights).
- **Evidência:** Tabela existe no banco com RLS (tables/public/... via tables.md, 1 policy) mas sem consumidor vivo: grep -rn ai_sales_insights src supabase/functions retorna só src/integrations/supabase/types.ts (gerado); docs/contexto/supabase/triggers.md e functions.md sem menção; stats.md:341 confirma 0 linhas e 0 index scans (public.ai_sales_insights| 0 \| ... \| 0). Nenhuma migration drop_dead_ai_sales_insights em supabase/migrations/.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5245 · Tabela call_intelligence_triggers (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O doc lista call_intelligence_triggers entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Gatilhos de Conversation Intelligence nunca implementados.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: gatilhos de CI de chamadas; sem produtor. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:40`, `docs/estado/11_DADOS_BANCO.md:166-166`, `docs/DEAD_TABLES.md:30`
- **O que falta:** Implementar consumidor real (gatilhos de Conversation Intelligence nunca foram ligados a nenhum caller) ou aplicar a migration de remoção planejada.
- **Evidência:** Tabela existe no banco com RLS (tables.md, 1 policy) mas sem consumidor: grep -rn call_intelligence_triggers src supabase/functions retorna só src/integrations/supabase/types.ts (gerado); triggers.md e functions.md sem menção; stats.md:349 confirma 0 linhas e 0 index scans (public.call_intelligence_triggers| 0 \| ... \| 0). Nenhuma migration drop_dead_call_intelligence_triggers no repo. Mesmo padrão de tabela órfã do F5244.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5247 · Tabela coaching_scorecard_config (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O doc lista coaching_scorecard_config entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Configuração de scorecard sem leitor.| Única tabela com config: 4 linhas de pesos. \| Lista B do doc: alimentada por function/trigger/cron das migrations, mas nada em src/ ou supabase/functions/ consome. Revisar utilidade antes de propor drop. Estado real 2026-11-20: existe no banco (4). \| Censo count(*) real em 2026-08-16: 4 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:53`, `docs/estado/06_DOMINIO_IA_COACHING.md:138`, `docs/DEAD_TABLES.md:56`, `docs/estado/11_DADOS_BANCO.md:123-123`
- **O que falta:** Ligar aggregate-coaching-scorecard/index.ts (ou outro consumidor real) para de fato ler coaching_scorecard_config; hoje os pesos existem só como seed sem leitor.
- **Evidência:** Tabela coaching_scorecard_config existe com RLS (docs/contexto/.../tables/public/coaching_scorecard_config.md: RLS sim, 1 policy) e seed de 4 linhas, mas sem leitor: grep -rn coaching_scorecard_config src supabase/functions retorna só types.ts (gerado). O suposto consumidor citado no critério do próprio item ('Config lida por aggregate-coaching-scorecard') não existe: grep -n coaching_scorecard_config supabase/functions/aggregate-coaching-scorecard/index.ts → 0 resultados, apesar da function constar da allowlist ACTIVE em .github/workflows/deploy.yml:144. functions.md e triggers.md também sem menção à tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1162 · Tabela de billing/uso de tokens de IA inexistente

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Não há tabela de billing/uso de tokens no schema; custo não mensurável.
- **Fontes:** `docs/estado/06_DOMINIO_IA_COACHING.md:311`
- **O que falta:** Criar tabela de uso/custo de IA por chamada (function, modelo, tokens, custo, usuário) com RLS admin-only e gravar a partir de um wrapper comum (F1161).
- **Evidência:** ausente: ls tables/public/| grep -iE '^ai_\|llm\|usage' → só ai_agent_actions, ai_agent_runs, ai_narrative_cache, ai_sales_insights, product_usage*, asset_usage_logs (nenhuma de billing/uso de tokens transversal); grep -rln -iE 'ai_usage\|ai_cost\|llm_usage\|token_usage\|ai_billing' supabase/functions src/hooks → 0. Único registro de tokens: supabase/functions/forecast-narrative/index.ts:273,291-302 grava usage.prompt_tokens/completion_tokens em ai_narrative_cache (tables/public/ai_narrative_cache.md:25-26 tokens_input/tokens_output) — só essa function (grep -rln tokens_input supabase/functions → 1 arquivo). Doc 06_DOMINIO_IA_COACHING.md:311 confirma. \| cético: Confirmado: nenhuma tabela de billing/uso de tokens transversal (grep de tokens__/prompt_tokens/cost nas tables/public/_.md → só ai_narrative_cache com tokens; call_insights.md:32, conversation_analyses.md:32, personal_assistant…

### F5249 · Tabela objection_library (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Apêndice B: tabelas public sem linhas no snapshot (grupo O): objection_library, objections_library, onboarding_steps, outbound_messages. Vazio não significa inútil; várias têm código, migrations ou jobs associados.| NÃO INICIADO: analyze-objection-handling vs sales-assistant-chat. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| analyze-objection-handling usa objection_library; sales-assistant-chat usa objections_library. Ambas com 0 linhas — erro de digitação virou schema.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:823-848`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:264`, `docs/estado/11_DADOS_BANCO.md:190-190`, `docs/estado/10_EDGE_FUNCTIONS.md:281-282`
- **O que falta:** Consolidar objection_library e objections_library numa só tabela e apontar analyze-objection-handling e sales-assistant-chat para ela (ou registrar decisão do dono de manter as duas).
- **Evidência:** objection_library existe com RLS (tables.md:218); escrita por analyze-objection-handling/index.ts:352,370 (na allowlist deploy.yml:144); lida em src/hooks/conversational/useObjectionAnalysis.ts:97. Porém a duplicata public.objections_library segue existindo (tables.md:219) e é usada por supabase/functions/sales-assistant-chat/index.ts:184 e src/hooks/useObjectionsLibrary.ts:31-128; a consolidação declarada como NÃO INICIADA nos docs não foi feita.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5254 · Tabela public.ai_agent_runs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:160-160`
- **O que falta:** Incluir ai-agent-orchestrator na allowlist ACTIVE (deploy.yml:144) e deployar, ou registrar a remoção da feature de agentes.
- **Evidência:** Tabela existe com RLS (tables.md:22); lida em src/hooks/agents/useAgentRuns.ts:30 e useAgentRunDetails.ts:45 (rota /agentes em AppRoutes.tsx:951). A única escrita é pela edge ai-agent-orchestrator (supabase/functions/ai-agent-orchestrator/index.ts:306,423), invocada por src/hooks/agents/useStartAgentRun.ts:18-22, mas ela está fora da allowlist: sed -n 144p .github/workflows/deploy.yml| sed 's/\n/\n/g' \| grep -cx ai-agent-orchestrator → 0. Em produção nenhum run é criado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5264 · Tabela public.call_recording_ingest_jobs criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:167-167`
- **O que falta:** Deployar process-call-recording-ingest (incluir na allowlist deploy.yml:144) ou remover cron 39 e fluxo de upload; tratar erro do invoke em useUploadCallRecording.ts:82-84.
- **Evidência:** Fila preenchida pela UI (src/hooks/conversational/useUploadCallRecording.ts:67, CallRecordingUploader montado em src/pages/ConversationalIntelligence.tsx) e lida em src/components/admin/connections/DeadLetterIngestPanel.tsx:61. Cron 39 existe (cron.md:29), mas o worker process-call-recording-ingest está fora da allowlist (grep -cx process-call-recording-ingest na linha 144 de deploy.yml → 0), e o invoke direto engole erro (useUploadCallRecording.ts:82-84 .catch(() => {})). A fila nunca é drenada em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5265 · Tabela public.call_recordings criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:167-167`
- **O que falta:** Deployar process-call-recording-ingest para o upload de áudio gravar em call_recordings.
- **Evidência:** Caminho 'colar transcrição' grava: src/hooks/conversational/useCallRecordings.ts:167 (insert) + analyze-call em :180 (na allowlist). O caminho de upload de áudio só cria a linha via worker supabase/functions/process-call-recording-ingest/index.ts:104-106 (upsert em call_recordings), que está fora da allowlist (linha 144 de deploy.yml → 0 ocorrências). Áudio enviado nunca vira gravação em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5267 · Tabela public.call_transcripts criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:168-168`
- **O que falta:** Ler call_transcripts em alguma tela/edge (ex.: detalhe da gravação) ou remover a tabela; checar erro do insert em analyze-call/index.ts:58.
- **Evidência:** Única referência: escrita em supabase/functions/analyze-call/index.ts:58 (insert sem checar erro). grep -rnw call_transcripts src supabase/functions (sem types.ts) → 1 resultado (o próprio insert). Nenhum leitor na UI ou edge.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5271 · Tabela public.coaching_skill_benchmarks criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:171-171`
- **O que falta:** Expor benchmarks na UI de coaching (ou usá-los como cache lido pela edge) ou remover a tabela; checar erro do upsert.
- **Evidência:** Só escrita: supabase/functions/detect-coaching-opportunities/index.ts:193-202 (upsert sem checar erro; benchmarks usados em memória). grep -rnw coaching_skill_benchmarks src supabase/functions (sem types.ts) → 1 resultado. Edge chamada por src/hooks/coaching/useCoachingOpportunities.ts:95, mas nenhuma tela lê a tabela.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5275 · Tabela public.personal_assistant_nudges criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:192-192`
- **O que falta:** Criar leitura/métrica de aceitação de nudges (tela ou edge) e tratar erros de insert/update em usePersonalAssistant.ts:199-231.
- **Evidência:** Escrita só no front com erro engolido: src/hooks/assistant/usePersonalAssistant.ts:199-211 (insert, catch silencioso) e :226-231 (update de feedback, catch no-op); comentário em :196 promete 'métricas agregadas'. grep -rnw personal_assistant_nudges src supabase/functions (sem types.ts) → só essas 2 linhas. Feedback gravado e nunca consumido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5279 · Tabela public.whatsapp_conversations criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:215-215`
- **O que falta:** Corrigir as policies INSERT e SELECT de whatsapp_conversations para fazer JOIN com salespeople.auth_user_id = auth.uid(). Tratar o erro do insert em src/hooks/useWhatsApp.ts:39 e gravar sender_id. Também não existe tela que leia a tabela.
- **Evidência:** A tabela existe com RLS e 2 policies (tables/public/whatsapp_conversations.md). O código grava nela em src/hooks/useWhatsApp.ts:39-45, depois de send-multichannel-message (item 93 da allowlist em deploy.yml:144). O hook é montado por WhatsAppDialog, que é importado em SaleHUDCard.tsx:25, que por sua vez está em src/pages/Vendas.tsx:16,232. Porém a policy INSERT 'Users can log WhatsApp messages' compara sales.salesperson_id = auth.uid(). Só que sales.salesperson_id é FK para salespeople(id) (sales.md:85), e salespeople.id é gen_random_uuid(), diferente de auth_user_id (salespeople.md:20,29). A própria policy de sales usa salespeople.auth_user_id (sales.md:252). Por isso o INSERT feito pelo vendedor é barrado, e o erro é ignorado: useWhatsApp.ts:39 não lê o { error }. A tabela tem 0 linhas (stats.md:233).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5280 · View public.call_sentiment_summary retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:263-263`
- **O que falta:** Nenhum hook, página, edge ou cron lê a view. Falta um consumidor na UI (ou removê-la) e falta alimentar call_sentiment_timeline.
- **Evidência:** A view existe no banco real (views.md:37). Ninguém a consome: grep -rn 'call_sentiment_summary' src supabase/functions --exclude=types.ts → 0 resultados. A fonte call_sentiment_timeline tem 0 linhas (stats.md:351).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5281 · View public.coaching_impact_metrics retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:264-264`
- **O que falta:** Incluir coaching-impact-summary na allowlist de .github/workflows/deploy.yml:144 (ou ler a view direto pelo front) e alimentar as tabelas de origem.
- **Evidência:** A view existe (views.md:126). O único leitor é a edge supabase/functions/coaching-impact-summary/index.ts:42. Ela é chamada por src/hooks/coaching/useCoachingImpact.ts:40, usado em CoachingImpactTracker.tsx:47, que é montado em CoachingIntelligenceHub.tsx:294. Mas coaching-impact-summary está fora da allowlist ACTIVE: sed -n 144p .github/workflows/deploy.yml| sed 's/\n/\n/g' \| grep -x coaching-impact-summary → 0 resultados. Em produção a chamada falha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5282 · View public.conversation_insights_summary retorna vazio

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** count(*) real em 2026-08-16: 0 linhas. Depende de tabelas zeradas.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:266-266`
- **O que falta:** Nenhum hook, página ou edge lê a view. Falta ligá-la à UI ou removê-la.
- **Evidência:** A view existe no banco real (views.md:268). Ninguém a consome: grep -rn 'conversation_insights_summary' src supabase/functions --exclude=types.ts → 0 resultados. A fonte conversation_analyses tem 0 linhas (stats.md:106).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F1164 · Testes de IA/coaching (coaching 0/23, conversational 0/60, revenue-intelligence 0/43, assistant 0/13, dialer 0/7, forecast 0/7)

- **Tipo:** Teste
- **O que os docs afirmam:** Diretórios sem nenhum teste.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:99`
- **O que falta:** Ao menos um teste vitest (render + estado vazio/erro) em src/components/coaching, revenue-intelligence, assistant, dialer e forecast.
- **Evidência:** Contagem no HEAD (find src/components/<dir> -name '_.test._'): coaching 0/23, conversational 2/59 (ConversationalIntelligenceHub.test.tsx, BattleCardSuggestion.test.tsx), revenue-intelligence 0/37, assistant 0/13, dialer 0/7, forecast 0/7. Apenas conversational cumpre 'ao menos um teste por diretório'.| cético: Recontado no HEAD (find src/components/<dir> -name '_.test._'): coaching 0, conversational 2, revenue-intelligence 0, assistant 0, dialer 0, forecast 0. Testes externos não cobrem: o único que cita components/dialer é src/pages/PowerDialer.test.tsx:47-53, e só com vi.mock dos componentes.

### F5284 · 2 triggers de banco apontam para generate-coaching-actions e nunca dispararam

- **Tipo:** Trigger
- **O que os docs afirmam:** Triggers (trg_recording_generate_coaching / trigger_auto_coaching_on_recording) em call_recordings chamam generate-coaching-actions; call_recordings tem 0 linhas.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:520-531`
- **O que falta:** Deployar process-call-recording-ingest e transcribe-call-recording (incluir em deploy.yml:144). Confirmar coaching_cron_secret e functions_base_url em public._internal_secrets (NÃO VERIFICÁVEL aqui). Provar com um INSERT real que coaching_actions é gravado.
- **Evidência:** Os 2 triggers existem e estão habilitados (triggers.md:64-65). As funções fazem net.http_post para /generate-coaching-actions (trg_recording_generate_coaching___.sql:30-37; trigger_auto_coaching_on_recording___.sql:38-47), e essa edge está na allowlist (deploy.yml:144, item 63). Porém call_recordings tem 0 linhas (stats.md:96). Os caminhos que preenchem transcript ou summarized_at também não rodam em produção: o worker process-call-recording-ingest (upsert em process-call-recording-ingest/index.ts:105-106, cron.md:29, useUploadCallRecording.ts:85) e transcribe-call-recording estão fora da allowlist, ambos com grep -x em deploy.yml:144 → 0 resultados. O único insert direto (useCallRecordings.ts:167-175, chamado por analyze-call) não grava transcript nem summarized_at, então nenhum dos dois triggers dispara.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F5285 · Dois triggers de coaching em call_recordings (trg_auto_coaching_after_summary e trg_recording_generate_coaching)

- **Tipo:** Trigger
- **O que os docs afirmam:** Um dispara por summarized_at, outro por transcript, com guardas diferentes; NÃO VERIFICADO disparo duplo.
- **Fontes:** `docs/agentes/achados-auditoria-261117.md:109-112`
- **O que falta:** Remover um dos triggers (por exemplo trg_recording_generate_coaching) ou criar trava ou constraint de idempotência por recording_id em coaching_actions/generate-coaching-actions.
- **Evidência:** Os dois triggers existem: triggers.md:64 trg_auto_coaching_after_summary (INSERT OR UPDATE OF summarized_at) e triggers.md:65 trg_recording_generate_coaching (INSERT OR UPDATE OF transcript). Um INSERT com transcript de mais de 40 caracteres, summarized_at e salesperson_id preenchidos passa nas guardas das duas funções (trg_recording_generate_coaching___.sql:12-20; trigger_auto_coaching_on_recording___.sql:13-27). Resultado: dois http_post para a mesma edge. A idempotência da edge só consulta antes de inserir (generate-coaching-actions/index.ts:117-128 faz o count; o insert está em 210-212, com a chamada de IA no meio). Não há UNIQUE em recording_id, só o índice não único idx_coaching_actions_recording (coaching_actions.md:52). Por isso a corrida pode gerar coaching duplicado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

## Não verificável (7)

### F1106 · Secret de edge LOVABLE_API_KEY

- **Tipo:** Doc/config
- **O que os docs afirmam:** Doc lista o secret `LOVABLE_API_KEY` — API Key do AI Gateway (IA) — como configurado nas Edge Functions.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:1687-1698`
- **O que falta:** Listar os Edge Function Secrets do projeto usyxfpqlsspldubptrdl (painel ou Management API), ou invocar uma função de IA da allowlist e confirmar que não volta erro de chave ausente.
- **Evidência:** Código lê o secret: grep -l "LOVABLE_API_KEY" supabase/functions/*/index.ts → 46 funções (ex.: sales-assistant-chat/index.ts:428, transcribe-call-recording/index.ts:38). Existência do secret nas Edge Function secrets do projeto usyxfpqlsspldubptrdl não é visível no repo nem nos snapshots (contexto/supabase/vault.md: '_nenhum_'; vault ≠ secrets de edge). Sem MCP deste projeto para listar secrets nesta sessão.| cético: O código lê o secret (46 index.ts com LOVABLE_API_KEY). O snapshot não mostra secrets de edge: contexto/supabase/vault.md:3 '_nenhum_' (vault não é edge secrets), edge-functions.md:3 'Management API desabilitada', e grep -i lovable em errors.md/cron-runs.md/project-config.md → 0.

### F1107 · Secret LOVABLE_API_KEY configurada (narrativas IA)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Não verificável; revenue-forecast-ai/index.ts:112 degrada silenciosamente; generate-executive-briefing/index.ts:32 lança erro.
- **Fontes:** `docs/estado/04_DOMINIO_ANALYTICS_BI.md:461-466`
- **O que falta:** Invocar generate-executive-briefing em produção, ou checar os secrets no painel, e confirmar que a narrativa vem gerada.
- **Evidência:** Comportamento no código confirmado: supabase/functions/revenue-forecast-ai/index.ts:147 `if (includeAI && Deno.env.get('LOVABLE_API_KEY'))` degrada silenciosamente sem narrativa; generate-executive-briefing/index.ts:115-116 lança 'LOVABLE_API_KEY não configurada'. Ambas na allowlist deploy.yml:144. Presença do secret no projeto não é observável no repo/snapshots.| cético: generate-executive-briefing e revenue-forecast-ai estão na allowlist de deploy.yml:144 (conferido). A presença do secret não aparece no repo nem no snapshot (vault.md:3 '_nenhum_'; edge-functions.md:3 Management API desabilitada).

### F1108 · Segredo LOVABLE_API_KEY lido por 45 edge function(s)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Provedor de IA — sem ele, toda a camada de IA falha. Doc extrai via grep de Deno.env.get; não verifica se o segredo está configurado no projeto.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:125-135`
- **O que falta:** Confirmar LOVABLE_API_KEY nos secrets do projeto e rodar uma função da allowlist (ex.: sales-assistant-chat) sem erro de env.
- **Evidência:** Contagem no código: 46 arquivos index.ts leem Deno.env.get('LOVABLE_API_KEY') (doc docs/estado/10_EDGE_FUNCTIONS.md:135 diz 45); 31 dessas estão na allowlist deploy.yml:144. Configuração do secret no projeto: fora do repo e dos snapshots (vault.md vazio).| cético: 46 index.ts leem LOVABLE_API_KEY (grep -rl LOVABLE_API_KEY --include=index.ts supabase/functions \| wc -l → 46). A configuração do secret não é observável (vault.md:3, edge-functions.md:3).

### F1117 · 46 functions dependem de LOVABLE_API_KEY e gateway ai.gateway.lovable.dev

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc: todo o pilar de IA/coaching passa por _shared/ai-gateway.ts:4-9; projeto saiu do Lovable Cloud; sem a chave algumas functions lançam erro (behavioral-analysis, generate-loss-coaching) e outras degradam em silêncio (revenue-forecast-ai). Embeddings (/v1/embeddings, google/text-embedding-004) também pelo gateway.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:18-18, 281-281`
- **O que falta:** Confirmar LOVABLE_API_KEY (e LOVABLE_AI_GATEWAY_URL, se houver) nos secrets e invocar uma função da allowlist para validar a resposta do gateway.
- **Evidência:** supabase/functions/_shared/ai-gateway.ts:4-9 define base https://ai.gateway.lovable.dev com override LOVABLE_AI_GATEWAY_URL; 46 index.ts leem LOVABLE_API_KEY (doc diz 46 — ok), 39 importam ai-gateway.ts. Comportamentos confirmados: behavioral-analysis/generate-executive-briefing lançam erro sem chave (generate-executive-briefing/index.ts:116), revenue-forecast-ai/index.ts:147 degrada em silêncio. Se o secret está configurado e o gateway responde não é observável no repo/snapshots (vault.md vazio).| cético: O código está confirmado (_shared/ai-gateway.ts com override LOVABLE_AI_GATEWAY_URL; 46 leitores da chave). Não dá para observar se o secret está configurado nem se o gateway responde: vault.md:3 '_nenhum_', edge-functions.md:3 'Management API desabilitada'.

### F1129 · LOVABLE_API_KEY / gateway de IA configurado

- **Tipo:** Integração externa
- **O que os docs afirmam:** 46 functions dependem de _shared/ai-gateway.ts:4-9 e LOVABLE_API_KEY; projeto saiu do Lovable Cloud.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:127`
- **O que falta:** Confirmar o secret em Supabase → Edge Functions → Secrets do projeto usyxfpqlsspldubptrdl e uma chamada real com log de sucesso.
- **Evidência:** Código confirmado: supabase/functions/_shared/ai-gateway.ts:4-9 (LOVABLE_AI_GATEWAY_URL opcional, default ai.gateway.lovable.dev), 46 arquivos leem LOVABLE_API_KEY. Snapshot não traz secrets de edge (edge-functions.md:3 'Management API desabilitada'; vault.md sem lovable). Nenhum MCP do projeto usyxfpqlsspldubptrdl disponível nesta sessão para invocar uma function.| cético: Nenhum MCP conectado a este projeto Supabase (usyxfpqlsspldubptrdl) está disponível na sessão — apenas MCPs de outros projetos (Zapp Web V2, Gestão de Clientes/Produtos). Sem acesso ao painel Edge Functions → Secrets nem forma de invocar a function real, a existência/valor do LOVABLE_API_KEY em produção não pode ser confirmada a partir do repositório.

### F6317 · Secret de função LOVABLE_API_KEY ausente — chamadas de IA respondem 503

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sem o secret LOVABLE_API_KEY configurado nas Edge Functions, chamadas reais a funcionalidades de IA (Lovable) respondem 503 em vez de executar. [possível relação com item já auditado F1106 "Secret de edge LOVABLE_API_KEY" — confirme se é o mesmo fato ou um fato adicional/mais recente antes de dar veredito]
- **Fontes:** `PENDENCIAS.md:28`
- **O que falta:** confirmar no Dashboard do projeto usyxfpqlsspldubptrdl.
- **Evidência:** LOVABLE_API_KEY lido via Deno.env em várias functions (personal-assistant-stream/index.ts, semantic-search/index.ts). Sem ferramenta para ler secrets de Edge Functions do projeto nem painel Supabase.| cético: Nenhum dos 3 MCPs Supabase conectados (Gestão de Clientes, Gestão de Produtos/Promo Gifts V4, Zapp Web V2) corresponde ao projeto usyxfpqlsspldubptrdl desta aplicação; nenhuma ferramenta Supabase disponível lista secrets de Edge Functions (só create_edge_function_secret, sem list/get).

### F6320 · Secrets ELEVENLABS_* ausentes — recursos de voz de IA respondem 503

- **Tipo:** Integração externa
- **O que os docs afirmam:** Sem os secrets ELEVENLABS_* configurados, as edge functions que geram voz (coaching/assistente) respondem 503. [possível relação com item já auditado F1599 "Secrets de IA/voz/SMS configurados (LOVABLE_API_KEY, ELEVENLABS_API_KEY, TWILIO_*)" — confirme se é o mesmo fato ou um fato adicional/mais recente antes de dar veredito]
- **Fontes:** `PENDENCIAS.md:28`
- **O que falta:** confirmar secrets ElevenLabs e teste real.
- **Evidência:** ELEVENLABS_* usado em elevenlabs-tts/index.ts, elevenlabs-voice/index.ts, elevenlabs-stt/index.ts. Sem acesso a secrets nem a chamada real de voz.| cético: Mesma limitação de acesso de F6317.
