# Vendas, cotações e pedidos

[Voltar ao índice](README.md)

154 itens não implementados, parciais ou não verificáveis neste domínio.

## Não implementado (29)

### F2969 · ClientPurchaseHistory: botão "Ver Nota Fiscal"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:79-79`
- **O que falta:** Adicionar onClick que abra/baixe a NF real do pedido.
- **Evidência:** src/components/purchase-intelligence/ClientPurchaseHistory.tsx:513-515: botão 'Ver Nota Fiscal' sem onClick, diferente do botão 'Fechar' ao lado que tem handler.| cético: src/components/purchase-intelligence/ClientPurchaseHistory.tsx:513-515: <Button size="sm" ...>Ver Nota Fiscal</Button> sem onClick, enquanto o botão 'Fechar' ao lado (508-511) tem onClick={() => setSelectedOrder(null)}.

### F2973 · DuplicateBlockAudit: botões "Filtros" e "Exportar"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botões sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:80-80`
- **O que falta:** Implementar filtro real (onChange + estado) e exportação (geração de arquivo).
- **Evidência:** src/components/purchase-intelligence/DuplicateBlockAudit.tsx:44-57: botões 'Filtros' e 'Exportar' sem onClick; Input de busca (38-41) sem onChange.| cético: src/components/purchase-intelligence/DuplicateBlockAudit.tsx:38-57: Input de busca sem onChange, botões 'Filtros' (44-50) e 'Exportar' (51-57) sem onClick.

### F6303 · Emissão/consulta de Nota Fiscal Eletrônica (NF-e) do pedido

- **Tipo:** Ação/botão
- **O que os docs afirmam:** O fluxo de pedidos referencia nota fiscal em dois pontos, mas nenhum é funcional: (1) botão "Ver Nota Fiscal" em ClientPurchaseHistory.tsx sem onClick/href; (2) estágio 'nf_emitida' definido em orderTracking/stages.ts mas nunca lido/escrito em nenhum outro arquivo. Não há tabela, coluna, edge function ou integração com provedor de NF-e em código ou banco real.
- **Fontes:** `src/components/purchase-intelligence/ClientPurchaseHistory.tsx:511-514`, `src/lib/orderTracking/stages.ts:33,126-129`
- **O que falta:** handler real no botão (onClick/rota), persistência do estágio nf_emitida (tabela/coluna), edge function e integração com provedor fiscal (SEFAZ/NF-e).
- **Evidência:** src/components/purchase-intelligence/ClientPurchaseHistory.tsx:511-514 — botão sem onClick/href; src/lib/orderTracking/stages.ts:33,126-129 — chave 'nf_emitida' nunca lida/escrita fora deste arquivo; grep -ril "nota.fiscal\|nf-?e\|nfse" supabase/functions/ sem resultado; sem tabela/coluna correspondente em docs/contexto/supabase.| cético: src/components/purchase-intelligence/ClientPurchaseHistory.tsx:513-515 — <Button size="sm" className="gap-2..."><ExternalLink/> Ver Nota Fiscal</Button> sem onClick/href/to; src/lib/orderTracking/stages.ts:33 define FinancialStage inclui 'nf_emitida' e :126-129 define o StageDef (label 'Nota Fiscal Emitida'), mas é só metadado de UI — grep -rn "nf_emitida" src/ fora de stages.ts não mostra leitura/escrita real de status; grep -ril "nota.fiscal\|nf-?e\|nfse" supabase/functions/ → 0 resultados; nenhuma tabela/coluna de nota fiscal nos snapshots reais do …

### F2974 · EmptyStateGuide: "Começar Configuração" e "Ver Documentação"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botões sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:81-81`
- **O que falta:** Adicionar navegação real (useNavigate/Link).
- **Evidência:** src/components/purchase-intelligence/EmptyStateGuide.tsx:69-78: botões 'Começar Configuração' e 'Ver Documentação' sem onClick nem navegação.| cético: src/components/purchase-intelligence/EmptyStateGuide.tsx:69-78: botões 'Começar Configuração' e 'Ver Documentação' sem onClick e sem <Link>.

### F2977 · Pricing: "Exportar Auditoria" (PricingHealthBanner)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:84-84`
- **O que falta:** Implementar geração/download real do arquivo de auditoria.
- **Evidência:** src/components/pricing/PricingHealthBanner.tsx:68-70: botão 'EXPORTAR AUDITORIA' sem onClick.| cético: src/components/pricing/PricingHealthBanner.tsx:68-70: <Button>EXPORTAR AUDITORIA</Button> sem onClick.

### F2978 · Pricing: "Exportar Sugestões" (ProductRecommenderCard)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:84-84`
- **O que falta:** Implementar exportação real.
- **Evidência:** src/components/pricing/ProductRecommenderCard.tsx:99-104: botão 'Exportar Sugestões de Tabela de Preço' sem onClick.| cético: src/components/pricing/ProductRecommenderCard.tsx:99-103: botão 'Exportar Sugestões de Tabela de Preço' sem onClick.

### F2979 · Pricing: "Ver Ranking" (TopDiscountersCard)

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botão sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:84-84`
- **O que falta:** Adicionar navegação real para tela/rota com ranking completo.
- **Evidência:** src/components/pricing/TopDiscountersCard.tsx:101-106: botão 'Ver Ranking Completo de Erosão' sem onClick nem Link.| cético: src/components/pricing/TopDiscountersCard.tsx:101-105: botão 'Ver Ranking Completo de Erosão' sem onClick nem Link.

### F2980 · PurchasePredictionCard: botões "Agendar" e "Proposta"

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: botões sem ação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:78-78`
- **O que falta:** Implementar criação real de agendamento/proposta persistidos no banco.
- **Evidência:** src/components/purchase-intelligence/PurchasePredictionCard.tsx:292-304: botões 'Agendar' e 'Proposta' sem onClick.| cético: src/components/purchase-intelligence/PurchasePredictionCard.tsx:291-303: botões 'Agendar' e 'Proposta' sem onClick.

### F2984 · Co-selling com split de comissão

- **Tipo:** Componente
- **O que os docs afirmam:** Múltiplos donos de deal e split de comissão; ausente (co_selling, commission_split, deal_split = 0).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:26`
- **O que falta:** Toda a funcionalidade (schema, UI, cálculo com split) está ausente.
- **Evidência:** grep -rln por 'commission_split','deal_split','co_selling' em src/, supabase/ e nos snapshots de tabelas do banco retorna vazio; não existem essas tabelas/colunas no banco real.| cético: grep -rln 'commission_split\|deal_split\|co_selling' em src/ e supabase/ retorna vazio; snapshot de tabelas do banco (docs/contexto/supabase/tables/public/) não lista essas tabelas/colunas.

### F2985 · CPQ avançado (regras de produto, bundling)

- **Tipo:** Componente
- **O que os docs afirmam:** Falta configure-price-quote avançado.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:104`
- **O que falta:** Modelar product_bundles e implementar regras de empacotamento; hoje é só rótulo de UI.
- **Evidência:** Não existe public.product_bundles no snapshot de tabelas (só quote_items/quotes/quotes_inbound). src/pages/Orcamentos.tsx usa 'CPQ'/'bundles' apenas como texto de título/descrição da tela (248-269), sem lógica de regra de produto ou bundling.| cético: grep 'product_bundles' em src/ e supabase/migrations retorna vazio; src/pages/Orcamentos.tsx:248-269,529 usa 'CPQ'/'bundles' apenas como texto de título ('Quote-to-Cash (CPQ)', 'CPQ READY'), sem lógica de regra/bundling.

### F2986 · CPQ e regras de preço

- **Tipo:** Componente
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Implementar motor de regras de preço aplicado ao orçamento.
- **Evidência:** Mesma base de F2985: não há motor de regras de preço aplicado à cotação (grep por pricing_rule/price_rule em Orcamentos.tsx vazio); a própria fonte do item já classifica como 'Não iniciado', sem artefatos_esperados.| cético: Mesma base de F2985 — src/pages/Orcamentos.tsx só exibe texto 'CPQ' sem motor de regras de preço aplicado; a própria fonte do item classifica como 'Não iniciado'.

### F2989 · Buckets privados comprovantes-financeiro, nfe-xml e nfe-certificados no destino

- **Tipo:** Doc/config
- **O que os docs afirmam:** Buckets existentes no destino: comprovantes-financeiro, nfe-xml e nfe-certificados, todos privados.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:510-510`
- **O que falta:** Criar os 3 buckets privados no projeto Supabase oficial usyxfpqlsspldubptrdl; hoje nenhum existe.
- **Evidência:** storage.md (snapshot 20/11/2026) lista só avatars, call-recordings, quote-pdfs, report-exports, report-snapshots, winloss-reports. Nenhum bucket comprovantes-financeiro/nfe-xml/nfe-certificados existe. O doc citado (AUDITORIA_EXAUSTIVA_2026-08-26...:510) descreve um 'destino' de migração, não o Supabase oficial usyxfpqlsspldubptrdl.| cético: contexto/supabase/storage.md (snapshot 20/11/2026): tabela de buckets lista só avatars, call-recordings, quote-pdfs, report-exports, report-snapshots, winloss-reports. Nenhuma linha com comprovantes-financeiro, nfe-xml ou nfe-certificados.

### F2995 · Co-selling com split de comissão

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Não iniciado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Implementar atribuição de N co-vendedores por venda com percentual configurável; split SDR/Closer existente é outra coisa.
- **Evidência:** ausente: grep -rln 'co_seller\|co-seller\|coSeller\|co_selling' src supabase → 0 resultados. Existe split SDR/Closer fixo (migration 20261013130000_comissao_regras_e_split_sdr.sql:17-90), mas é regra estrutural de papel, não co-selling configurável.| cético: ausente: grep -rln 'co_seller\|co-seller\|coSeller\|co_selling\|coSelling' src supabase → 0 resultados. supabase/migrations/20261013130000_comissao_regras_e_split_sdr.sql implementa split fixo SDR/Closer (dois papéis estruturais pré-definidos via sales.sdr_id/closer_id), não atribuição configurável de múltiplos co-vendedores.

### F3925 · Editar preço de produto do fornecedor atualiza o painel de alertas de preço (#437)

- **Tipo:** Hook
- **O que os docs afirmam:** Falha de severidade baixa registrada pela validação adversarial, sem correção nesta rodada.
- **Fontes:** `docs/prod-readiness.md:1006`
- **O que falta:** Adicionar queryClient.invalidateQueries({ queryKey: ['price-alerts'] }) no onSuccess de update/delete em src/hooks/suppliers/useSupplierMutations.ts:125-129,148-152.
- **Evidência:** hook useSupplier ausente (hooks.json e arquivos src/)| cético: O hook existe (a pré-checagem errou o nome): src/hooks/suppliers/useSupplierMutations.ts:115-129 atualiza supplier_products e no onSuccess invalida só ['supplier-products'] e ['price-history'] (:127-128; idem :150-151). O painel lê ['price-alerts'] (src/hooks/usePriceHistory.ts:66) e o alerta é criado no banco pelo trigger record_price_history (triggers.md:344). Nenhuma invalidação de 'price-alerts' na mutation: a correção do #437 não foi feita.

### F3929 · Hook useConversionAnalysis.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useConversionAnalysis.ts` — análise de conversão.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:281`
- **O que falta:** Recriar o hook ou registrar formalmente a remoção; a análise de conversão hoje vive em outros componentes (ex.: src/components/analytics/ConversionFunnel.tsx), não neste hook.
- **Evidência:** hook useConversionAnalysis ausente (hooks.json e arquivos src/)| cético: ausente: grep -rnw useConversionAnalysis src → 0. O arquivo src/hooks/useConversionAnalysis.ts foi apagado no commit 4199914a3 ('Add quote detail export', bot gpt-engineer), sem registro de remoção deliberada.

### F3930 · Hook useSalesForecast.ts

- **Tipo:** Hook
- **O que os docs afirmam:** Doc lista o hook `useSalesForecast.ts` — previsão de vendas.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:281`
- **O que falta:** Recriar o hook ou documentar a remoção; a previsão hoje usa outros componentes (ex.: src/components/dashboard/SalesForecast.tsx).
- **Evidência:** hook useSalesForecast ausente (hooks.json e arquivos src/)| cético: ausente: grep -rnw useSalesForecast src → 0. O arquivo src/hooks/useSalesForecast.ts (233 linhas) foi apagado no commit 97749530e ('Add QuoteDetailDialog export', bot), sem registro de remoção deliberada.

### F2998 · Billing/Invoicing integration (Stripe, Recurly)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Falta integração de faturamento.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:108`
- **O que falta:** Implementar integração de faturamento; nenhum artefato de billing existe hoje.
- **Evidência:** ausente: grep -rn 'stripe\\b' src supabase -i → só falso-positivo em RaceCar.tsx:38 (comentário sobre faixa visual); grep 'recurly' → 0 resultados.| cético: grep -i 'stripe' em src/supabase bate só em src/components/race/*.ts(x) e src/lib/bi/dossierPdfGenerator.ts/useBIDossierExport.ts com theme:'striped' (tabela com zebra striping do jspdf-autotable) — nada ligado a Stripe/billing. grep 'recurly' → 0 resultados.

### F2999 · CLM, faturamento, reconhecimento de receita, MRR/ARR

- **Tipo:** Integração externa
- **O que os docs afirmam:** Nenhuma integração de contratos/faturamento/assinatura (stripe, recurly, contract_lifecycle, subscription_).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:33`
- **O que falta:** Construir módulo de CLM/faturamento/MRR-ARR; não existe nenhum artefato de domínio.
- **Evidência:** ausente: grep -rln 'contract_lifecycle\|subscription_plan\|subscription_billing' src supabase → único hit é winloss-webhook-dispatcher (subscription de webhook, falso positivo).| cético: ausente: grep -rln 'contract_lifecycle\|subscription_plan\|subscription_billing\|mrr_\|arr_' src supabase (.ts/.tsx/.sql) → só supabase/functions/winloss-webhook-dispatcher/index.ts, que é 'subscription' de webhook (assinatura de evento), falso-positivo semântico.

### F3008 · Multi-moeda com FX

- **Tipo:** Outro
- **O que os docs afirmam:** Multi-moeda com taxa de câmbio; só aparece em src/test/factories.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:34`
- **O que falta:** Usar currency/exchange_rate em algum cálculo ou exibição real de cotações/vendas.
- **Evidência:** quotes.exchange_rate existe no banco (migration 20260513180157...:18) mas grep -rln 'exchange_rate' src fora de test/factories.ts e types.ts gerado → 0 resultados; nenhuma lógica de negócio usa.| cético: ausente: grep -rn 'exchange_rate\|fx_rate' src --include='_.ts' --include='_.tsx' excluindo test/factories.ts e types.ts gerado → 0 resultados; a coluna quotes.exchange_rate existe no schema (migration 20260513180157...) mas nenhuma lógica de UI/hook a lê ou usa.

### F3011 · Auto-aprovação abaixo de limite

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Pedidos abaixo do threshold aprovam automaticamente.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:256-256`
- **O que falta:** Implementar trigger/função SQL que compare o valor ao limite e aprove automaticamente; hoje não há nenhuma rotina que leia a coluna.
- **Evidência:** approval_workflows.auto_approve_below existe (schema.sql:835) mas ausente: nenhuma trigger/função SQL a lê/compara; useApprovalWorkflows.ts:15 só declara o tipo. Tabela com 0 linhas (stats.md:342).| cético: coluna approval_workflows.auto_approve_below existe (supabase/schema.sql:835), mas ausente: grep -rn 'auto_approve_below' no dump de funções reais do banco (contexto/supabase/functions/) → 0 resultados, e contexto/supabase/triggers.md não cita nenhum trigger sobre essa coluna; src/hooks/admin/useApprovalWorkflows.ts:15 só declara o campo no tipo TS, sem lógica de comparação; tabela approval_workflows com 0 linhas (stats.md:342).

### F3022 · Deal rooms (espaço compartilhado com cliente)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Falta deal room para cliente.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:143`
- **O que falta:** tudo: tabela deal_rooms com RLS, rota pública com token, UI de proposta/documentos ao cliente.
- **Evidência:** grep -rn 'deal_room' src supabase (case-insensitive) → 0 resultados; nenhuma tabela deal_rooms no schema; nenhuma rota pública tokenizada em AppRoutes.tsx.| cético: ausente: grep -rni 'deal.\?room\\|dealroom\\|sala de negocia' src supabase/functions supabase/migrations → 0 resultados; nenhuma tabela deal_room* em tables/public. A única rota pública tokenizada é /embed/report/:token (AppRoutes.tsx:222, relatório embed, não espaço de negociação).

### F3946 · Co-selling com split de comissão

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta múltiplos owners por deal com split.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:141`
- **O que falta:** co-selling com múltiplos owners e split de comissão por deal continua inexistente; commission_rules suporta só 1 vendedor por regra.
- **Evidência:** coluna co_owners ausente em tables/public/sales.md (tabela existe)| cético: tables/public/sales.md não tem coluna co_owners (grep -n 'co_owner' tables/public/sales.md → 0 resultados). tables/public/commission_rules.md:17-30 mostra que commission_rules tem apenas `salesperson_id` (uuid, singular) — não há estrutura de múltiplos donos/split por deal. ausente: ls tables/public \| grep -E 'co_owner\|split' → 0 resultados.

### F6123 · Dinheiro em NUMERIC(15,2) na cadeia venda→pedido→comissão (77 colunas fora do padrão)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** 77 colunas monetárias fora de NUMERIC(15,2) (só 6 conformes): sales.amount numeric(12,2), sales.total_cost/margin_amount numeric(14,2), quotes.total_value numeric, quotes.subtotal decimal(12,2), orders.total numeric(12,2), commissions.commission_amount numeric(12,2), commissions.sdr_commission_amount numeric, products.price decimal(12,2), revenue_forecasts.*_amount numeric.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:191,300`
- **O que falta:** Migration ALTER COLUMN TYPE numeric(15,2) em toda a cadeia venda→pedido→comissão, aplicada em produção.
- **Evidência:** Confirmado via tables/public/_.md: sales.amount numeric(12,2), total_cost/margin_amount numeric(14,2); quotes.total_value/subtotal numeric sem escala; orders.subtotal/total numeric(12,2); commissions.commission_amount numeric(12,2), sdr_commission_amount numeric; products.price numeric; revenue_forecasts.__amount numeric. Nenhuma coluna da cadeia está em numeric(15,2) e não existe migration de padronização (grep 'ALTER COLUMN.*TYPE numeric' em supabase/migrations → 0 resultados). O estado alegado (padronização em NUMERIC(15,2)) simplesmente não existe em nenhum ponto da cadeia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3949 · Multi-currency com conversão histórica

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta conversão histórica de moeda.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:161`
- **O que falta:** não existe tabela de taxas de câmbio históricas nem aplicação por data em relatórios; só uma coluna de taxa pontual em outra entidade.
- **Evidência:** tabela/view "exchange_rates" ausente do banco real (tables.md, views.md)| cético: ausente: grep -niE 'currency\|exchange\|moeda\|cambio' tables.md views.md → 0 resultados; ls tables/public \| grep -i exchange → 0 resultados. O único achado é uma coluna `exchange_rate` (singular, não histórica) referenciada em src/integrations/supabase/types.ts:14103/14148/14193, pertencente a outra tabela já existente — não uma tabela `exchange_rates` com série histórica por data.

### F3951 · Tabela deal_products (produtos do deal)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Produtos associados ao deal com quantidade, preço unitário, desconto e total.
- **Fontes:** `docs/FUNCIONALIDADES_SISTEMA.md:111-111`
- **O que falta:** DealProduct é um stub de tipo nunca consumido por hook/componente/tabela real; produtos de uma venda continuam sendo 1 único product_id/product_name na própria linha de sales, não uma lista de itens.
- **Evidência:** tabela/view "deal_products" ausente do banco real (tables.md, views.md)| cético: ausente: grep -i 'deal_products' em tables.md/views.md/tables/public/* → 0 resultados (sem tabela deal_products ou deal_items no banco real). src/types/index.ts:109-117 define uma interface `DealProduct` (quantity, unit_price, discount, total) e a usa em Deal.products? (linha 31), mas é o único uso: grep -rn 'DealProduct\|deal_products' src → só essas 2 linhas, sem hook, componente ou chamada real que a povoe.

### F3058 · Testes das edge functions financeiras (comissões/premiações, email-bulk-send)

- **Tipo:** Teste
- **O que os docs afirmam:** Doc aponta ~16% das functions com teste, zero cobertura Deno, financeiras sem teste; ação: portar padrão de run-retry-tests para email-bulk-send e comissões.
- **Fontes:** `docs/auditoria/AUDITORIA_TECNICA_EXAUSTIVA_2026-09-02.md:368,374`
- **O que falta:** Testes Deno de supabase/functions/email-bulk-send/index.ts e testes do cálculo de comissão (trigger private.handle_sale_commissions, sem teste).
- **Evidência:** ausente: find supabase/functions/email-bulk-send -iname '_test_' → 0 resultados. ausente: find supabase/functions -iname '*commission*test*' -o -iname '*comiss*test*' → 0 resultados. Não há edge function de comissão/premiação (ls supabase/functions| grep -iE 'commission\|comiss\|premi' → 0); cálculo de comissão é trigger SQL, não edge function. email-bulk-send está na allowlist (.github/workflows/deploy.yml:144) mas sem teste. \| cético: ls supabase/functions/email-bulk-send/ → só index.ts. ls supabase/functions \| grep -iE 'commis\|bonus\|premi\|award' → 0. Único teste que cita email-bulk-send é supabase/functions/send-transactional-email/callers_test.ts:38 — checa estaticamente que process-cadence-tasks NÃO chama email-bulk-send; não testa a function. supabase/tests/rls_test_suite.sql:30 só cobre RLS de commission_rules/commissions, não o cálculo.

### F3956 · Variante quote-to-sale-stress-service.sql com SET LOCAL request.jwt.claim.sub

- **Tipo:** Teste
- **O que os docs afirmam:** P1: criar variante que impersona user via SET LOCAL role authenticated + request.jwt.claim.sub para rodar standalone.
- **Fontes:** `docs/reports/QUOTE_TO_SALE_QA_REPORT.md:93-128`
- **O que falta:** nem o arquivo -service.sql nem o padrão SET LOCAL role authenticated + request.jwt.claim.sub foram criados, nem como arquivo novo nem incorporados ao quote-to-sale-stress.sql existente.
- **Evidência:** arquivo de teste quote-to-sale-stress-service.sql ausente| cético: ausente: find . -iname 'quote-to-sale-stress-service.sql' -not -path './node_modules/*' → 0 resultados. Só existe supabase/tests/quote-to-sale-stress.sql (arquivo base, sem a variante). Dentro desse arquivo base: ausente: grep -n 'SET LOCAL\|request.jwt.claim.sub\|role authenticated' supabase/tests/quote-to-sale-stress.sql → 0 resultados — o padrão de impersonação de usuário via SET LOCAL também não foi incorporado ao arquivo existente.

### F3065 · Profiling do UPDATE lento de sales (388 ms)

- **Tipo:** Trigger
- **O que os docs afirmam:** A.9 Hardening P.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:384`
- **O que falta:** Rodar e versionar o profiling: EXPLAIN ANALYZE do UPDATE de sales, medindo o custo de cada trigger e da RLS. Depois, decidir quais triggers consolidar.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:384 e docs/execucao/HARDENING_CANONICO_2026-08-31.md:85-87 registram que o UPDATE de `sales` tem custo em triggers/RLS (388 ms médios, PK já indexada) e que isso 'deve ser tratado em profiling próprio'. Busca por qualquer artefato de profiling (find -iname "_profil_" fora node_modules/dist/coverage; grep -rli "388 ms\\|388ms\\|profiling.*sales" docs/ scripts/) só retorna os dois docs que ORIGINAM o achado — nenhum script, query ou relatório de resultado. O snapshot real (.../contexto/docs/contexto/supabase/triggers.md:258-290) confirma que `public.sales` ainda tem ~20+ triggers AFTER/BEFORE UPDATE ativos (audit_business_changes, tr_handle_sale_commissions, tr_handle_stock_on_sale, tr_sync_territory, tr_update_client_ltv etc.), ou seja, a carga que gerou o 388 ms continua e nenhum diagnóstico foi feito.| cético: Sem…

### F3066 · Quote→Sale: falha de audit_logs registrada em edge_call_failures (não EXCEPTION NULL)

- **Tipo:** Trigger
- **O que os docs afirmam:** PARCIAL (aceito): mitigado por tests/e2e/quote-to-sale-audit-log.spec.ts.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:351`
- **O que falta:** Trocar o 'EXCEPTION WHEN OTHERS THEN NULL' de fn_convert_quote_to_sale (linha 139) por um INSERT em public.edge_call_failures que registre o erro. Cobrir com um teste que force a falha do INSERT de audit_logs.
- **Evidência:** docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:351 aceita o achado como PARCIAL alegando mitigação por tests/e2e/quote-to-sale-audit-log.spec.ts. Mas o teste (tests/e2e/quote-to-sale-audit-log.spec.ts:27-121) só verifica que o INSERT em audit_logs grava com as colunas corretas no caminho feliz (reuso, criação, idempotência) — nenhum caso força uma falha do INSERT. A função real de produção (.../contexto/docs/contexto/supabase/functions/public/fn_convert_quote_to_sale__7014f3da0d296da6.sql:133-139, idêntica a supabase/migrations/20260710142606_502f6e24-0b43-463f-9cc3-202ff44796a6.sql:134-139) ainda tem `BEGIN INSERT INTO public.audit_logs (...) ... EXCEPTION WHEN OTHERS THEN NULL; END;` — qualquer falha no INSERT de auditoria continua sendo engolida silenciosamente. grep -rl "edge_call_failures" supabase/migrations/ src/ supabase/functions/ mostra que essa tabel…

## Parcial (125)

### F2966 · Botão "Enviar" cotação dispara envio real ao cliente

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Doc: o botão só muda status para `sent`; a edge `send-quote-to-client` existe e nada no front a chama, então a cotação não chega ao cliente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:13-13`
- **O que falta:** Incluir 'send-quote-to-client' na allowlist ACTIVE de deploy.yml e confirmar deploy/entrega real.
- **Evidência:** src/components/quotes/QuoteCard.tsx:58-92 (handleSend) já invoca supabase.functions.invoke('send-quote-to-client') de verdade (claim antigo do doc, de que só muda status, está desatualizado); supabase/functions/send-quote-to-client/index.ts:238-244 só marca status 'sent' após envio com sucesso real (email/whatsapp via edges). Mas 'send-quote-to-client' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (string ausente), logo não é deployada em produção e a chamada do front falha.| cético: src/components/quotes/QuoteCard.tsx:61 chama supabase.functions.invoke('send-quote-to-client') de fato (não é mais só onUpdateStatus). .github/workflows/deploy.yml:45 (bloco ACTIVE, comentário linha 144) não contém 'send-quote-to-client' na allowlist — grep confirma ausência.

### F2967 · Botão Enviar da cotação chama send-quote-to-client

- **Tipo:** Ação/botão
- **O que os docs afirmam:** O "Enviar" em QuoteCard.tsx:113-120 só faz onUpdateStatus(sent); send-quote-to-client não tem chamador.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:118`
- **O que falta:** Adicionar à allowlist e verificar entrega real pós-deploy.
- **Evidência:** Mesma evidência de F2966: QuoteCard.tsx:61 chama send-quote-to-client de fato (não é mais só onUpdateStatus(sent)). Gap atual é a function estar fora da allowlist de deploy.yml:144, então não roda em produção.| cético: Mesma evidência de F2966: QuoteCard.tsx:61 chama a function; deploy.yml allowlist (linha 45, comentário em 144) não inclui 'send-quote-to-client'.

### F2975 · Envio de orçamento ao cliente (send-quote-to-client) plugado em /orcamentos

- **Tipo:** Ação/botão
- **O que os docs afirmam:** send-quote-to-client não tem chamador real (só authz_test/cors_lint_test). DIVERGENTE.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:133`
- **O que falta:** Incluir na allowlist de deploy e validar entrega real.
- **Evidência:** Claim do doc ('sem chamador real') desatualizado: QuoteCard.tsx:61 chama a function de fato; docs/contexto/codigo/edge-functions.json confirma 'chamada_pelo_front':['src/components/quotes/QuoteCard.tsx']. Gap atual: function fora da allowlist ACTIVE de deploy.yml:144, não deployada em produção.| cético: QuoteCard.tsx:61 chama send-quote-to-client de fato (claim do doc de 'sem chamador' está desatualizado); porém deploy.yml allowlist (linha 45) não inclui a function, logo não roda em produção.

### F2976 · Faltam handlers para visualizar/baixar assinatura

- **Tipo:** Ação/botão
- **O que os docs afirmam:** Faltam handlers para visualizar e baixar assinatura digital.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:234-234`
- **O que falta:** Implementar upload real que popule file_url; não há ação separada de download.
- **Evidência:** AssinaturaDigital.tsx:412-434: botão Eye abre doc.file_url em nova aba quando existe; disabled com aria-label quando não. Mas nenhum fluxo grava file_url: useDigitalSignatures.ts (handleCreateDocument) só grava title/description/status, sem upload — grep 'file_url' em src/ nunca aparece em INSERT/UPDATE de digital_signatures. Logo o botão nunca tem o que abrir na prática; não há ação separada de 'baixar'.| cético: AssinaturaDigital.tsx:412-429: botão Eye abre doc.file_url condicionalmente, mas src/hooks/useDigitalSignatures.ts:74-83 (createDocument) insere apenas title/description/status/created_by — nunca grava file_url; grep 'file_url' em useDigitalSignatures.ts só aparece na tipagem (linha 21).

### F2983 · Approval matrix visual (existe básico)

- **Tipo:** Componente
- **O que os docs afirmam:** Existe aprovação básica; falta matriz visual.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:106`
- **O que falta:** Construir matriz visual multi-nível; hoje é apenas um contador de aprovadores.
- **Evidência:** Rota /aprovacoes com CRUD completo (ver F2970), mas só tem campo numérico 'required_approvers' exibido como texto (ApprovalWorkflowsPage.tsx:543); não há matriz visual multi-nível (níveis distintos com aprovadores por nível, visualização em grade) — grep por 'level'/'multi-nível' não mostra tal UI.| cético: src/pages/ApprovalWorkflowsPage.tsx:422-426,543 trata 'required_approvers' como campo numérico simples exibido como texto ('N aprovador(es)'); não há estrutura de níveis distintos nem visualização em grade/matriz.

### F6019 · Compliance ABC de estoque

- **Tipo:** Componente
- **O que os docs afirmam:** Classificação ABC do estoque.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:477-477`
- **O que falta:** Classificação ABC não está integrada à página de Estoque como o doc descreve; existe como funcionalidade separada em Analytics (/analytics/abc).
- **Evidência:** grep -in 'abc' src/pages/Estoque.tsx → 0 resultados; não há classificação ABC na tela de Estoque. A classificação ABC real existe em src/components/analytics/ABCAnalysis.tsx + src/hooks/bi/useABCAnalysis.ts, montada em src/pages/ABCAnalysisPage.tsx e registrada em src/routes/AppRoutes.tsx:114,567,570 sob a rota /analytics/abc, não /estoque.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6026 · Componente/tela CloserDashboard (5 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Gráfico de evolução do pipeline ao longo do tempo.| Dashboard do Closer (métricas/ranking/evolução). UI: src/pages/CloserDashboard.tsx:28,182. Hook/Service: src/hooks/useCloserMetrics.ts:74,83,156,210,256. Tabela/Function: salespeople, sales. Linhas no banco: 18 / 954. Sem lacuna declarada. \| Handoffs SDR → Closer. UI: src/pages/CloserDashboard.tsx:166 → CloserHandoffs.tsx:29,37,52. Hook/Service: inline. Tabela/Function: salespeople, sales (sdr_id). Linhas no banco: 954. Sem lacuna declarada. \| Comparação de receita entre períodos no dashboard Closer. \| Lista de orçamentos pendentes.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:67-67`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:82-82`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:83-83`, `docs/FUNCIONALIDADES_COMPLETAS.md:65-65`, `docs/FUNCIONALIDADES_COMPLETAS.md:68-68`
- **O que falta:** Não existe lista navegável de orçamentos pendentes (por status enviado/rascunho) no Dashboard Closer — apenas um número agregado (CloserStatCard) e uma barra no funil de pipeline, ambos derivados da tabela sales, não de uma listagem de cotações.
- **Evidência:** src/pages/CloserDashboard.tsx:163-169 mostra um CloserStatCard 'Orçamentos Pendentes' e src/hooks/useCloserMetrics.ts:112,122,189 calculam apenas uma contagem (inProposal = sales.filter(status==='proposal').length) e um bucket agregado no funil de pipeline — não é uma lista de orçamentos individuais com status enviado/rascunho. (O grep do cético 'orcamento\|Orcamento' sem cedilha deu 0 resultados por falha de encoding, mas a leitura confirma que não existe lista, só contagem/agregado.) As demais 4 sub-afirmações (ranking, evolução de receita, comparação de receita, handoffs) são reais.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6030 · Componente/tela Vendas (4 afirmações nos docs)

- **Tipo:** Componente
- **O que os docs afirmam:** Tela de gestão de filtros salvos com renomear, excluir e compartilhar; só existe SavedFiltersBar em Vendas e QuoteCadenceFilters.| Lista + busca + CRUD de vendas. UI: src/pages/Vendas.tsx:64,188,280. Hook/Service: src/hooks/sales/useSalesData.ts:18 → src/services/salesService.ts. Tabela/Function: sales. Linhas no banco: 954 (upd. máx. 2026-08-14). Sem lacuna declarada. \| Dashboard de Vendas com métricas, leads e conversões com IA integrada; arquivo src/pages/Vendas.tsx e hook useSalesData. \| Página Vendas.tsx exibe lista/grid de vendas com filtros.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:19`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:41-41`, `docs/reports/AUDIT_REPORT.md:6-29`, `docs/DOCUMENTACAO_SISTEMA.md:274-279`
- **O que falta:** Não há ação de renomear nem de compartilhar filtro salvo — só salvar, aplicar (clique no chip) e excluir existem.
- **Evidência:** src/components/filters/SavedFiltersBar.tsx (115 linhas, lido integralmente): usa useSavedFilters apenas para saveFilter.mutate (linha 29) e deleteFilter.mutate (linha 62); 0 ocorrência de 'rename' ou 'share'/'compartilhar' no arquivo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6031 · Insight de LTV do PurchaseIntelligenceHub

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: "LTV 15% acima do segmento" e "+R$ 12.400" fixos.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:77-77`
- **O que falta:** Insight de LTV e o insight de 'Queda de Ticket Médio' (linhas 158-165) são textos/valores fixos no código, não calculados a partir dos dados reais do cliente.
- **Evidência:** src/components/purchase-intelligence/PurchaseIntelligenceHub.tsx:152-165: quando clientId está selecionado, customAlerts injeta objeto com texto literal fixo 'O LTV deste cliente está 15% acima da média do seu segmento de atuação.' e impact '+R$ 12.400' — valores hardcoded, não calculados a partir do cliente selecionado, no caminho principal (tab Cliente).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6032 · IntelligenceAlerts com alertas reais

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: `staticAlerts` ("5 clientes VIP atingiram 85%").
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:76-76`
- **O que falta:** Alertas estáticos fictícios (ex. 'Empresa XPTO') sempre aparecem, inclusive misturados com alertas reais; não vêm de consulta/edge real.
- **Evidência:** src/components/dashboard/modules/IntelligenceAlerts.tsx:25-50: staticAlerts é array hardcoded ('5 clientes VIP...', 'Empresa XPTO realizou 12 interações...') e a linha 52-58 mescla [...customAlerts, ...staticAlerts].slice(0,5) quando há customAlerts, ou retorna staticAlerts puro quando não há — dado fictício sempre presente no caminho principal.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6033 · IntelligenceSettings: Switch, "Resetar" e "Salvar Alterações"

- **Tipo:** Componente
- **O que os docs afirmam:** Doc: `Switch defaultChecked` sem estado; "Resetar" e "Salvar Alterações" sem ação; nenhuma configuração é salva.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:75-75`
- **O que falta:** Todos os controles são decorativos (sem estado) e os botões Resetar/Salvar não têm handler — nada é lido ou persistido em tabela.
- **Evidência:** src/components/purchase-intelligence/IntelligenceSettings.tsx (115 linhas, lido integralmente): Slider (linhas 54,67) usa defaultValue, Select (linha 77) usa defaultValue, Switch (linha 101) usa defaultChecked — todos não controlados, sem onChange/estado/useState; botões 'Resetar' (linhas 105-107) e 'Salvar Alterações' (linhas 108-110) sem onClick.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3914 · Expiração automática de cotações por SQL (check_quote_expirations) agendada

- **Tipo:** Agendamento (cron)
- **O que os docs afirmam:** check_quote_expirations foi movida para private e nunca agendada; o edge check-quote-expiration também não está agendado. Cotações nunca expiram automaticamente.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:87,157,175,292`
- **O que falta:** Publicar check-quote-expiration (incluir na allowlist deploy.yml:144) ou trocar o job 80 para `SELECT private.check_quote_expirations()`; hoje o cron chama uma edge não publicada e as cotações não expiram.
- **Evidência:** cron.md:43 job 80 'check-quote-expiration-daily' `0 8 * * *` ativo → trigger_internal_edge_job('check-quote-expiration'); cron-runs.md:322 registra execuções. Mas check-quote-expiration está fora da allowlist (deploy.yml:144, grep -cx → 0). A função SQL private.check_quote_expirations existe (functions.md:38; corpo UPDATE quotes SET status='expired' … valid_until < now(), check_quote_expirations__12ae32cb1ec02d01.sql:8-12), porém nenhum job a chama (grep check_quote_expirations cron.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F2987 · Bucket quote-pdfs privado com URL assinada

- **Tipo:** Doc/config
- **O que os docs afirmam:** receive-quote-webhook/index.ts:253 usa getPublicUrl; PDFs de orçamento acessíveis por URL.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:150`
- **O que falta:** Trocar getPublicUrl() por createSignedUrl() em receive-quote-webhook/index.ts:285.
- **Evidência:** Bucket quote-pdfs É privado em produção (storage.md: 'quote-pdfs| não \| 20.0 MB \| application/pdf'). QuoteDetailDialog.tsx:103-124 e send-quote-to-client/index.ts:143-158 já extraem o path e usam createSignedUrl com expiração. Mas receive-quote-webhook/index.ts:279-288 ainda chama getPublicUrl() (não signed) ao salvar quotes.pdf_url, e send-quote-to-client/index.ts tem fallback que usa a URL pública direto se a extração do path falhar. \| cético: docs/contexto/supabase/storage.md:9 confirma bucket quote-pdfs privado ('não' em público); supabase/functions/send-quote-to-client/index.ts:152 usa createSignedUrl; porém supabase/functions/receive-quote-webhook/index.ts:285 ainda usa getPublicUrl() ao salvar pdf_url.

### F2990 · Etapa canônica 26/08 nº 60: Unificar semântica de venda ganha (completed/won/closed)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Etapa canônica 60 (plano 26/08, matriz de status 30/08, estado 🔶): KPIs/LTV/Edge/DB; contrato e fixtures canônicas.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:205-205`
- **O que falta:** Centralizar a semântica (ex. view/constante única) e trocar as comparações hardcoded em LTVBySegment.tsx e useLeadRouting.ts.
- **Evidência:** src/components/analytics/LTVBySegment.tsx:45 usa .eq('status','completed'); src/hooks/useLeadRouting.ts:124 usa ['won','completed']; migration 20260830000000_fix_race_leaderboard_status.sql:1-25 é patch pontual na view, não unificação de semântica.| cético: src/components/analytics/LTVBySegment.tsx:45 filtra só .eq('status','completed'); src/hooks/useLeadRouting.ts:124 usa .in('status',['won','completed']); a função de produção fn_convert_quote_to_sale (functions/public/fn_convert_quote_to_sale__7014f3da0d296da6.sql, linha do INSERT INTO sales) grava status='won'. Três fontes com semânticas diferentes de 'venda ganha' coexistindo.

### F2992 · Webhook externo receive-quote-webhook ausente do config.toml (verify_jwt=true por padrão)

- **Tipo:** Doc/config
- **O que os docs afirmam:** Função com papel "webhook externo (valida QUOTE_SYNC_API_KEY)" não está em supabase/config.toml, logo fica com verify_jwt=true e rejeitaria 401 chamadores externos sem JWT Supabase. Doc marca como pendente de correção.
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:67-74`
- **O que falta:** Adicionar receive-quote-webhook à allowlist ACTIVE de deploy.yml:144.
- **Evidência:** supabase/config.toml:46-47 já tem [functions.receive-quote-webhook] verify_jwt=false e o handler (index.ts:95-106) valida x-api-key — gap específico do doc já corrigido. Mas a função não está na allowlist ACTIVE de deploy.yml:144 (grep → 0), logo não é deployada em produção de qualquer forma.| cético: supabase/config.toml:46-47 já tem [functions.receive-quote-webhook] verify_jwt = false; o handler (supabase/functions/receive-quote-webhook/index.ts, bloco 'Auth obrigatória') valida x-api-key contra QUOTE_SYNC_API_KEY. Mas .github/workflows/deploy.yml:144 (string ACTIVE) não contém 'receive-quote-webhook' — função não é deployada em produção.

### F2993 · Assinatura digital: criação de rascunho mantida, envio/status desabilitados

- **Tipo:** Edge function
- **O que os docs afirmam:** digital signatures mantém criação de rascunho, mas envio/status estão honestamente desabilitados.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:242-242`
- **O que falta:** Integrar provedor real de assinatura (hoje envio/confirmação são stubs que lançam erro proposital).
- **Evidência:** src/hooks/useDigitalSignatures.ts:65-106 cria rascunho real; linhas 123-146 (sendForSignature/updateSignerStatus) lançam DIGITAL_SIGNATURE_INTEGRATION_MESSAGE sem chamar provedor — desabilitado honestamente. Rota /assinatura-digital montada (AppRoutes.tsx:62,411) e no menu.| cético: src/hooks/useDigitalSignatures.ts:36-37 define DIGITAL_SIGNATURE_INTEGRATION_MESSAGE; linhas 65-121 (createDocument) criam rascunho real no banco; linhas 123-134 (sendForSignature) e 136-147 (updateSignerStatus) só fazem 'throw new Error(DIGITAL_SIGNATURE_INTEGRATION_MESSAGE)'. Rota /assinatura-digital montada em src/routes/AppRoutes.tsx (import linha 62, <Route> ~409-413) e no menu sidebarMenuData.ts:176.

### F3915 · Edge function check-quote-expiration (9 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** 88 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linhas em produção): notifications(6), quotes(301). Classificação do doc: MORTO_OU_ABANDONADO (sem chamador).| PARCIAL (14/24 ainda órfãs): check-quote-expiration segue com 0 chamadores. \| 14 functions acionadas por cron mantêm service_role. \| Catálogo API.md lista a edge function `check-quote-expiration` na categoria "CRM / Pipeline" com auth "nenhuma detectada no handler · verify_jwt", método "qualquer", payload "—" e resposta "JSON {error, success, processed, request_id}". \| Cotações: expiração automática via check-quote-expiration (cron, sem chamador de navegador). \| Doc classifica como ÓRFÃ. Chamador(es): …
- **Fontes:** `docs/estado/10_EDGE_FUNCTIONS.md:339-339`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/SEC-08_SERVICE_ROLE_AUDIT.md:27-28`, `docs/API.md:63-63`, `docs/agentes/mapa-do-sistema.md:14`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:68-68` e mais 3
- **O que falta:** Publicar a function (allowlist deploy.yml:144, respeitando o limite de 100) ou apontar o job 80 para a SQL private.check_quote_expirations e remover a edge.
- **Evidência:** supabase/functions/check-quote-expiration/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/check-quote-expiration/index.ts existe (UPDATE status 'expired' em :102-103). A pré-checagem errou ao dizer 'sem chamador em SQL/cron': cron.md:43 job 80 chama trigger_internal_edge_job('check-quote-expiration') e a função está na allowlist interna de trigger_internal_edge_job. Mas a edge está FORA da allowlist .github/workflows/deploy.yml:144 (grep → 0), logo não roda em produção.

### F3917 · Edge function receive-quote-webhook (20 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** Outros contratos de provider/callback/iframe/pré-login continuam atrás do JWT padrão embora tenham autenticação própria ou precisem ser públicos.| Doc classifica como REAL. Chamador(es): webhook externo (gift_store, x-api-key). QUOTE_SYNC_API_KEY. \| Recebe orçamentos da GIFT STORE via webhook. \| receive-quote-webhook é contrato de provider/iframe/pré-login mas permanece com verify_jwt padrão, o que bloqueia o uso legítimo; torná-lo público sem assinatura criaria escrita forjável. \| Superior. \| Etapa canônica 47 (plano 26/08, matriz de status 30/08, estado ⬜): JWT, HMAC/provider signature, state/PKCE, anti-replay, rate limit; modelagem de ameaças e testes negativos. \| Catálogo API.md li…
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:190-190`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:153-153`, `docs/FUNCIONALIDADES_COMPLETAS.md:240-240`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:184-186`, `docs/benchmark/RAMPER_2026-07.md:131`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:187-187` e mais 14
- **O que falta:** Incluir receive-quote-webhook na allowlist deploy.yml:144 (ou desativar o contrato GIFT STORE formalmente); sem deploy nenhum orçamento externo entra por esse caminho.
- **Evidência:** supabase/functions/receive-quote-webhook/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; ÓRFÃ: nenhum chamador no front, em edges ou em SQL/cron (edge-functions.json)| cético: supabase/functions/receive-quote-webhook/index.ts existe e usa a RPC atômica (index.ts:191 rpc sync_quote_from_webhook; functions.md:348); config.toml:46-47 já está verify_jwt=false. Mas está FORA da allowlist .github/workflows/deploy.yml:144 (grep → 0) → não publicada em produção.

### F3918 · Edge function send-quote-to-client (14 afirmações nos docs)

- **Tipo:** Edge function
- **O que os docs afirmam:** PARCIAL (14/24 ainda órfãs): send-quote-to-client segue com 0 chamadores.| Doc: sem UI e com cara de feature: send-quote-to-client, ai-copilot, generate-loss-coaching, generate-coaching-actions, analyze-pipeline-coverage, elevenlabs-stt, ranking-api, deal-risk-digest, send-push-notification. \| Catálogo API.md lista a edge function `send-quote-to-client` na categoria "CRM / Pipeline" com auth "JWT do usuário (RLS) + papel admin/gestor · verify_jwt", método "só POST", payload "quote_id, channels, custom_message" e resposta "JSON {error, success}". \| Envio da cotação ao cliente por e-mail via edge function. \| 174 linhas; chamador: **nenhum**; verify_jwt true (default); tabelas tocadas (linh…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:267`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:196-197`, `docs/API.md:81-81`, `docs/agentes/mapa-do-sistema.md:14`, `docs/estado/10_EDGE_FUNCTIONS.md:449-449`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:180-180` e mais 8
- **O que falta:** Publicar send-quote-to-client (allowlist deploy.yml:144) e comprovar um envio real (e-mail/WhatsApp) com status persistido.
- **Evidência:** supabase/functions/send-quote-to-client/index.ts existe; FORA da allowlist de deploy (.github/workflows/deploy.yml:144) → não roda em produção; chamada por: src/components/quotes/QuoteCard.tsx| cético: Chamador real: src/components/quotes/QuoteCard.tsx:61 invoke('send-quote-to-client'), QuoteCard montado em src/pages/Orcamentos.tsx. As dependências send-transactional-email e send-multichannel-message estão na allowlist e são invocadas em send-quote-to-client/index.ts:193,208. Porém send-quote-to-client está FORA da allowlist .github/workflows/deploy.yml:144 (grep → 0) → o botão Enviar falha em produção (404).

### F3919 · S-08 BOLA no envio de orçamento: validar ownership/tenant no servidor

- **Tipo:** Edge function
- **O que os docs afirmam:** Doc: fluxo de envio de orçamento não comprova ownership completo do recurso.
- **Fontes:** `docs/auditoria/SIMULACAO_CENARIOS_ONDA_0_2026-08-26.md:33`
- **O que falta:** Publicar send-quote-to-client (allowlist deploy.yml:144) e confirmar em produção que usuário sem acesso recebe 404.
- **Evidência:** A validação existe em supabase/functions/send-quote-to-client/index.ts:24-40 (getUserClient valida JWT) e :60-82 (SELECT em quotes com o cliente do usuário sob RLS; sem acesso → 404; service_role só criado depois, :84-86). Chamada pelo front em src/components/quotes/QuoteCard.tsx:61. Porém send-quote-to-client está fora da allowlist deploy.yml:144 (grep -cx → 0), então não roda em produção.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3920 · atomic_quote_sync_rpc e remoção do trg_convert_quote_to_order

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** L184/L190 P: 20261001200000_atomic_quote_sync_rpc.sql; trigger legado mantido (:22); total do webhook sem reconciliação.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:265-266`
- **O que falta:** Remover/neutralizar trg_convert_quote_to_order para haver um só caminho quote→sale e publicar receive-quote-webhook.
- **Evidência:** RPC atômica existe no banco real: functions.md:348 public.sync_quote_from_webhook (grant só service_role), usada em supabase/functions/receive-quote-webhook/index.ts:188-192. Trigger legado NÃO removido: triggers.md:230 trg_convert_quote_to_order AFTER INSERT OR UPDATE OF status ON quotes enabled (função functions.md:141); a migration o mantém de propósito (supabase/migrations/20261001200000_atomic_quote_sync_rpc.sql:22-24). receive-quote-webhook está fora da allowlist deploy.yml:144.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F6038 · Função SQL/RPC backfill_orders_conversion_seq (2 afirmações nos docs)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Três funções de backfill/consulta de sequência de conversão de pedidos sem chamador.| API.md lista a function SQL `backfill_orders_conversion_seq` com última definição em 20260708134149_43dd5c32-2363-4663-8718-3469140ad8fd.sql, grants "service_role" e uso no front "—".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:87`, `docs/API.md:497-497`
- **O que falta:** Nenhum chamador de produção (front/edge/cron) para backfill_orders_conversion_seq; só é referenciada por outra função SQL interna, por tipos gerados e por teste e2e — função sem fio real para produção, conforme o próprio critério do item.
- **Evidência:** grep -rn 'backfill_orders_conversion_seq' em src/ supabase/ scripts/ tests/: únicos resultados são tipos gerados (src/integrations/supabase/types.ts:23839,24245), a chamada interna de fn_backfill_orders_conversion_seq→backfill_orders_conversion_seq dentro do próprio banco (supabase/schema.sql:14926, migrations), e um teste e2e (tests/e2e/quote-to-sale-backfill.spec.ts:52,87) que chama o wrapper via client.rpc em contexto de teste, não produção. Nenhum .rpc('backfill_orders_conversion_seq'...) em front, edge function ou cron.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3922 · Pricing rules engine (volume, tier, contrato)

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** Falta motor de regras de preço.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:105`
- **O que falta:** Tela de cadastro de regras e aplicação automática das regras (volume/tier/contrato) no cálculo do orçamento.
- **Evidência:** Tabela existe: tables.md:249 public.pricing_rules (RLS sim, 1 policy), vazia (stats.md:385 → 0 linhas). Nada a lê nem aplica: grep -rln pricing_rules src supabase/functions → só src/integrations/supabase/types.ts; nenhuma função SQL/view a referencia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3923 · RPC/função SQL `fn_backfill_orders_conversion_seq`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_backfill_orders_conversion_seq` com última definição em 20260708134842_fd3e5f78-b315-4078-8bb1-315778671975.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/API.md:573-573`
- **O que falta:** Chamador operacional (botão admin ou runbook) ou decisão de deixá-la só como ferramenta de manutenção; hoje é usada apenas pelo e2e.
- **Evidência:** função public.fn_backfill_orders_conversion_seq existe no banco real (functions.md); sem referência em código, cron, triggers ou outras funções (coluna de uso vazia)| cético: Existe no banco: functions.md:177 public.fn_backfill_orders_conversion_seq (SECURITY DEFINER, exige admin via has_role, chama backfill_orders_conversion_seq). Correção à pré-checagem: há uma referência em código, mas só em teste: tests/e2e/quote-to-sale-backfill.spec.ts:52,87. Nenhum chamador em src/, edge ou cron (coluna cron vazia).

### F6047 · RPC/função SQL `fn_get_orders_conversion_seq_last`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `fn_get_orders_conversion_seq_last` com última definição em 20260708134842_fd3e5f78-b315-4078-8bb1-315778671975.sql, grants "authenticated, service_role" e uso no front "—".
- **Fontes:** `docs/API.md:581-581`
- **O que falta:** Único uso real é em scripts de verificação/teste (scripts/verify-quote-to-sale-invariants.ts, tests/e2e/helpers/quote-to-sale-helpers.ts); nenhum chamador de produção (front/edge/cron/trigger) encontrado, conforme o próprio critério do item.
- **Evidência:** grep -rn 'fn_get_orders_conversion_seq_last' em src/ supabase/ scripts/ tests/: resultados são tipos gerados (types.ts:24277), a allowlist de migração 20260711134320:18 (lista de nomes, não chamada), definição SQL (schema.sql:15367) e dois chamadores reais — scripts/verify-quote-to-sale-invariants.ts:126 e tests/e2e/helpers/quote-to-sale-helpers.ts:235 — ambos scripts de verificação/teste.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6050 · RPC/função SQL `manage_stock_on_sale`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `manage_stock_on_sale` com última definição em 20260513192406_ef2d75ae-77a0-44d8-be60-b4f1a6aba82b.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:676-676`
- **O que falta:** Manter um único trigger de baixa/estorno de estoque em sales (remover tr_update_product_stock e tr_handle_stock_on_sale ou consolidar) para cada venda descontar 1 unidade.
- **Evidência:** Função existe e roda: functions.md:281; triggers.md:265 (tr_manage_stock BEFORE INSERT OR UPDATE em sales). Corpo manage_stock_on_sale__12ae32cb1ec02d01.sql:8-15 desconta 1 de products.stock_quantity e marca stock_reduced. Mas sales tem mais 2 triggers que descontam o mesmo estoque sem olhar stock_reduced: triggers.md:277 tr_update_product_stock (update_product_stock__12ae32cb1ec02d01.sql:7-10) e triggers.md:264 tr_handle_stock_on_sale (handle_stock_management__12ae32cb1ec02d01.sql:8-14). Resultado: -2 por venda no INSERT com status 'completed' e -3 no UPDATE para 'completed'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6051 · RPC/função SQL `update_product_stock`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `update_product_stock` com última definição em 20260513191959_5056e64f-3123-42f4-b84c-03035d301fa5.sql, grants "—" e uso no front "—".
- **Fontes:** `docs/API.md:780-780`
- **O que falta:** Consolidar baixa e estorno de estoque de sales num único trigger e remover os redundantes.
- **Evidência:** Função existe e está ligada: functions.md:382; triggers.md:277 (tr_update_product_stock AFTER INSERT OR UPDATE em sales). update_product_stock__12ae32cb1ec02d01.sql:7-10 desconta 1 sem checar stock_reduced, duplicando a baixa de manage_stock_on_sale (triggers.md:265; manage_stock_on_sale__12ae32cb1ec02d01.sql:8-15) e de handle_stock_management (triggers.md:264; handle_stock_management__12ae32cb1ec02d01.sql:8-14). Estorno em :11-14 (+1) soma com o estorno de handle_stock_management.sql:17-23 (+1), e stock_reduced não volta a false.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6052 · RPC/função SQL `upsert_client_from_quote`

- **Tipo:** Função SQL/RPC
- **O que os docs afirmam:** API.md lista a function SQL `upsert_client_from_quote` com última definição em 20260706160203_849fd5c0-44df-47ae-8fe5-96a9dddd27e7.sql, grants "service_role" e uso no front "—".
- **Fontes:** `docs/API.md:785-785`
- **O que falta:** Deployar receive-quote-webhook (incluir na allowlist de deploy.yml:144, liberando vaga no limite de 100) ou ligar a criação de cliente ao caminho que roda (receive-quote-sync); hoje nada executa a função em produção.
- **Evidência:** Função existe no banco (functions.md:386). Único chamador no banco: public.sync_quote_from_webhook (grep upsert_client_from_quote em functions/_/_.sql → só sync_quote_from_webhook__5c0ece810b481c61.sql). Essa RPC só é chamada por supabase/functions/receive-quote-webhook/index.ts:192 (functions.md:348). receive-quote-webhook está fora da allowlist ACTIVE (.github/workflows/deploy.yml:144: grep quote na lista → só notify-quote-conversion, notify-v4-quote-status, receive-quote-sync). Sem cron/trigger chamando (grep em cron.md e triggers.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3928 · Hook useCommissions (2 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useCommissions seta status/approved_by/paid_by client-side; manager-vendedor pode auto-aprovar.| L743 C.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:743-746`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:316`
- **O que falta:** Na RPC, usar auth.uid() como aprovador/pagador e recusar quando o aprovador for o vendedor dono da comissão.
- **Evidência:** arquivo src/hooks/useCommissions.ts existe mas hook não consta em hooks.json (não exportado/indexado)| cético: O hook mudou: src/hooks/useCommissions.ts:91-103 não grava mais status/approved_by no cliente; chama a RPC transition_commission_status. Mas a RPC (functions/public/transition_commission_status__*.sql) grava approved_by = COALESCE(p_actor, approved_by), com p_actor vindo do cliente (useCommissions.ts:94,100), em vez de auth.uid(). Também não há verificação contra aprovar a própria comissão: só exige is_admin_or_manager (linha 22), então um gestor-vendedor ainda aprova a própria comissão.

### F6055 · Hook useDigitalSignatures (4 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** useDigitalSignatures.ts e AssinaturaDigital.tsx mudam status e declaram envio sem provedor/entrega real.| useDigitalSignatures.ts:123-146 sempre lança "integração indisponível"; signatureIntegrationConfigured: false fixo (l.220). Não há provedor de assinatura (B11). \| Doc lista o hook `useDigitalSignatures.ts` — assinaturas digitais. \| Etapa 55 P: useDigitalSignatures.ts:123-146 retorna indisponível.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:225-225`, `docs/prod-readiness.md:117`, `docs/DOCUMENTACAO_SISTEMA.md:834,1267-1272`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:59`
- **O que falta:** Integrar provedor de assinatura (edge function + segredo + callback assinado), ligar sendForSignature/updateSignerStatus e derivar signatureIntegrationConfigured da configuração real.
- **Evidência:** src/hooks/useDigitalSignatures.ts:123-126 sendForSignature só faz throw new Error(DIGITAL_SIGNATURE_INTEGRATION_MESSAGE); :136-139 updateSignerStatus idem; :290 signatureIntegrationConfigured: false fixo. ls supabase/functions| grep -iE 'sign\|docusign\|clicksign\|zapsign\|autentique' → só auto-reassign-inactive (nenhum provedor). CRUD de documentos/signatários é real (digital_signatures e document_signers em tables.md:137-138).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6059 · Hook usePurchaseHistory (4 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** Etapa 56 NI: usePurchaseHistory.ts:54-60 com cast.| `src/hooks/orders/usePurchaseHistory.ts:76` `// Mocking some fields…`; consumido por ClientPurchaseHistory.tsx. \| PARCIAL (cosmético): usePurchaseHistory.ts:76-78 discount_amount \|\| 0 e category = 1ª palavra do produto. \| usePurchaseHistory força uma associação orders → profiles:user_id que não consta no contrato gerado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:60`, `docs/estado/09_HOOKS_SERVICES.md:361`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:244`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:239-239`
- **O que falta:** Trocar o embed por relação com FK (salespeople via salesperson_id), remover o cast, propagar o erro e buscar desconto/categoria de dado real.
- **Evidência:** src/hooks/orders/usePurchaseHistory.ts:54 cast (supabase as unknown as PurchaseHistoryQuery); :60 embed profiles:user_id(display_name), mas orders só tem FKs client_id, quote_id, salesperson_id (tables/public/orders.md:41-45), então o embed falha; :66-70 engole o erro (console.error + return []); :76 comentário '// Mocking some fields'; :77 discount_amount não é coluna de orders (grep discount em orders.md → 0); :78 categoria = 1ª palavra do nome do produto.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6060 · Hook useQuotes (6 afirmações nos docs)

- **Tipo:** Hook
- **O que os docs afirmam:** O soft delete está aplicado em useQuotes.ts:266 e tasks/useTaskQueries.ts:29.| Doc lista o hook `useQuotes.ts` — orçamentos (CRUD + status). \| Novo módulo standalone testável duplicando parseConvertQuoteError de useQuotes.ts. \| 29 unit tests cobrem 7 códigos de erro, prefixos, mensagens PT-BR e tolerância ±R$0,02 (100.02, 3×33.33 etc.). \| L196 C. \| useUpdateQuoteStatus faz UPDATE quotes e UPDATE sales sem transação e sem checar error do 2º; mapeia approved→'won' enquanto trigger DB mapeia approved→'closed'.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:22`, `docs/DOCUMENTACAO_SISTEMA.md:682,1223-1227`, `docs/reports/QUOTE_TO_SALE_QA_REPORT.md:46-106`, `docs/reports/QUOTE_TO_SALE_QA_REPORT.md:13-29`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:316`, `docs/auditoria/RELATORIO_FALHAS.md:196-200`
- **O que falta:** Unificar o mapeamento de status quote→sale num só lugar (alinhar o trigger ou remover a sincronização do front) e tornar a mutação atômica (RPC única).
- **Evidência:** Soft delete ok: src/hooks/useQuotes.ts:97,121,286 .is('deleted_at', null) e :266 update deleted_at. Mas o mapeamento quote→sale diverge: useQuotes.ts:221-224 (sent→proposal, approved→won, rejected→lost, expired→closed) × trigger tr_sync_quote_to_sale (triggers.md:227) em sync_quote_to_sale_status__12ae32cb1ec02d01.sql:25-30 (approved→closed, rejected→cancelled, expired→cancelled). As duas escritas (UPDATE quotes em :214 dispara o trigger; depois RPC transition_sale_status em :228-235) ocorrem fora de uma transação única.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F2997 · Assinatura digital integrada a provedor

- **Tipo:** Integração externa
- **O que os docs afirmam:** Doc: envio e confirmação de assinatura lançam `DIGITAL_SIGNATURE_INTEGRATION_MESSAGE`; falta integrar provedor de assinatura.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:18-18`
- **O que falta:** Integrar provedor real; mesmo gap de F2993/F3006.
- **Evidência:** useDigitalSignatures.ts:33-34,123-146 lança DIGITAL_SIGNATURE_INTEGRATION_MESSAGE em vez de chamar provedor; AssinaturaDigital.tsx roteado (AppRoutes.tsx:62,411).| cético: Mesma evidência de F2993: useDigitalSignatures.ts:123-134/136-147 lançam DIGITAL_SIGNATURE_INTEGRATION_MESSAGE em vez de chamar provedor; AssinaturaDigital.tsx roteado (AppRoutes.tsx:62,~411) e no menu.

### F3001 · Edge function receive-quote-webhook sem functions.invoke literal no front

- **Tipo:** Integração externa
- **O que os docs afirmam:** Uma das 64/168 funções sem invocador literal em src/. Grupo: Webhook de entrada (INFERIDO). Classificação por grupo deduzida do nome; pg_cron/config.toml não verificados.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:291-311`
- **O que falta:** Adicionar receive-quote-webhook à allowlist de deploy.yml:144.
- **Evidência:** Função e config.toml:46-47 (verify_jwt=false) existem, mas 'receive-quote-webhook' ausente da allowlist ACTIVE de deploy.yml:144 (grep → 0) — não deployada em produção. Sem invocador literal em src/ (esperado, é webhook externo).| cético: supabase/config.toml:46-47 tem verify_jwt=false para receive-quote-webhook, mas deploy.yml:144 (ACTIVE) não contém 'receive-quote-webhook' — não é deployada em produção mesmo existindo e configurada.

### F3002 · Etapa 55 do plano: Consertar assinatura digital

- **Tipo:** Integração externa
- **O que os docs afirmam:** Integrar provedor/e-mail, callbacks assinados e estado verificável; não declarar envio antes da entrega. Saída esperada: fluxo E2E em staging. Gate: custo/provedor.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:726-726`
- **O que falta:** Integrar provedor com callback assinado.
- **Evidência:** Mesma evidência de F2993/F3006: useDigitalSignatures.ts:123-146 sem provedor integrado; sem callback assinado; sem fluxo E2E em staging.| cético: Mesma evidência de F2993/F3006: useDigitalSignatures.ts:123-134/136-147 sem provedor integrado; sem callback assinado; sem fluxo E2E em staging.

### F3003 · Etapa canônica 26/08 nº 55: Consertar assinatura digital (provedor/e-mail, callbacks assinados)

- **Tipo:** Integração externa
- **O que os docs afirmam:** Etapa canônica 55 (plano 26/08, matriz de status 30/08, estado 🔒): estado verificável; fluxo E2E em staging.
- **Fontes:** `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:200-200`
- **O que falta:** Mesma pendência de provedor real.
- **Evidência:** Idêntico a F3002: useDigitalSignatures.ts:123-146 sem provedor; tabelas digital_signatures e document_signers com 0 linhas (stats.md:271-272) — nunca exercitado em produção.| cético: Idêntico a F3002: useDigitalSignatures.ts:123-147 sem provedor; stats.md:271-272 confirma public.digital_signatures e public.document_signers com 0 linhas cada — nunca exercitado em produção.

### F3004 · Integração externa: Promogifts / quote sync (webhooks)

- **Tipo:** Integração externa
- **O que os docs afirmam:** 3 funções; 2/3 publicadas; receive-quote-webhook indisponível. Chamada real ao provedor não exercida (B4).
- **Fontes:** `docs/prod-readiness.md:868`
- **O que falta:** Deployar receive-quote-webhook (adicionar à allowlist); chamada real ao provedor externo não verificável sem acesso a logs de terceiros.
- **Evidência:** receive-quote-sync e notify-quote-conversion estão na allowlist ACTIVE (deploy.yml:144); receive-quote-webhook não está (grep → 0) — exatamente 2/3 publicadas, como o doc afirma.| cético: deploy.yml:144 (ACTIVE) contém 'receive-quote-sync' e 'notify-quote-conversion', mas não contém 'receive-quote-webhook' — exatamente 2 das 3 funções publicadas, como o doc afirma.

### F3006 · Provedor de assinatura digital

- **Tipo:** Integração externa
- **O que os docs afirmam:** Envio e confirmação de assinatura bloqueados (useDigitalSignatures.ts:123-146); sem provedor.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:137`
- **O que falta:** Integrar provedor com callback de assinatura.
- **Evidência:** useDigitalSignatures.ts:123-146 confirma exatamente o citado pelo doc: send/confirm bloqueados, sem provedor.| cético: useDigitalSignatures.ts:123-134/136-147 confirma exatamente o citado pelo doc: send/confirm bloqueados, sem provedor.

### F3007 · Gap "classe mundial" já existente: Aprovações

- **Tipo:** Outro
- **O que os docs afirmam:** Doc afirma que o gap "Aprovações" de GAPS_CLASSE_MUNDIAL já existe no código.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:208`
- **O que falta:** Nunca foi usado em produção; falta dado real ou decisão de arquivar o módulo.
- **Evidência:** useApprovalWorkflows.ts:36-60 e AdminComercial.tsx (roteada, AppRoutes.tsx:179,1024) são reais, mas approval_workflows/approval_requests/approval_decisions têm 0 linhas no banco real (stats.md:178,243,342) — falha o critério 'com dados reais'.| cético: src/hooks/admin/useApprovalWorkflows.ts:37 é hook real; AppRoutes.tsx:515 monta <Route path="/aprovacoes" element={<ApprovalWorkflows />}/> e sidebarMenuData.ts:177 tem item 'Aprovações'/aprovacoes. Porém stats.md:342 (approval_workflows=0), :178 (approval_requests=0) e :243 (approval_decisions=0) mostram 0 linhas — falha o critério 'com dados reais'.

### F3009 · Status de venda ganha diverge entre completed/won/closed

- **Tipo:** Outro
- **O que os docs afirmam:** Status de venda ganha diverge entre completed/won/closed e filtros que consideram somente completed.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:250-250`
- **O que falta:** Corrigir LTVBySegment.tsx:45 e centralizar semântica de venda ganha.
- **Evidência:** Idêntico a F2990: LTVBySegment.tsx:45 só conta 'completed'; migration 20260830000000...:2 admite explicitamente 'o banco só usa won em sales.status' — confirma desalinhamento ainda presente.| cético: Idêntico a F2990: LTVBySegment.tsx:45 só conta 'completed'; a função de produção fn_convert_quote_to_sale grava sales.status='won' — confirma desalinhamento 'completed' vs 'won' ainda presente no código ativo.

### F3012 · Ciclo de cotação completo (expiração automática + envio ao cliente)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Doc top-6: check-quote-expiration e send-quote-to-client órfãs; cotação não expira e envio pela function nunca é usado.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/E_edge_functions.md:348-348`
- **O que falta:** Adicionar check-quote-expiration e send-quote-to-client à allowlist ACTIVE de deploy.yml:144.
- **Evidência:** Cron ativo (cron.md:43, check-quote-expiration-daily, 0 8 * * *) e botão wired (QuoteCard.tsx:61, invoke('send-quote-to-client')), mas nenhuma das 2 functions está na allowlist ACTIVE de deploy.yml:144 (grep → 0 para ambas) — não deployadas, cron e botão falhariam em produção.| cético: contexto/supabase/cron.md:43 confirma job ativo 'check-quote-expiration-daily' (0 8 * * *, chamando trigger_internal_edge_job); src/components/quotes/QuoteCard.tsx:61 chama supabase.functions.invoke('send-quote-to-client', ...); ambas as functions existem em supabase/functions/, mas nenhuma das duas aparece na string ACTIVE de deploy.yml:144 — cron e botão apontam para functions não deployadas em produção.

### F3013 · Domínio dormente: Aprovações / assinatura digital (7 tabelas zeradas)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Agrupamento funcional com 7 tabelas todas com 0 linhas; indica módulo construído e nunca usado.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:221-233`
- **O que falta:** Exercitar o módulo com fluxo real em produção, ou decisão de negócio para arquivá-lo.
- **Evidência:** stats.md:178,243,258,271,272,342 confirma 0 linhas em approval_workflows, approval_requests, approval_decisions, commercial_approval_requests, digital_signatures e document_signers — domínio dormente confirmado. UI/hooks reais existem (useApprovalWorkflows.ts, AdminComercial.tsx, useDigitalSignatures.ts) mas sem dado real.| cético: stats.md confirma 0 linhas em public.approval_workflows (:342), approval_requests (:178), approval_decisions (:243), commercial_approval_requests (:258), digital_signatures (:271) e document_signers (:272) — domínio dormente confirmado nas 6 tabelas verificáveis do grupo. UI/hooks reais existem (useApprovalWorkflows.ts, rota /aprovacoes, useDigitalSignatures.ts, rota /assinatura-digital) mas sem nenhum dado real.

### F3015 · Fila/integração quotes_inbound com tráfego (154 linhas, último 2026-07-19 03:30:05)

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Uma das 7 (de 36) tabelas de fila/integração que já receberam registro; último em 2026-07-19 03:30:05.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:554-554`
- **O que falta:** prova de entrada recente (max(received_at)/updated_at em quotes_inbound) e retomada do envio pelo caminho promogifts; contagem estável em 154 desde julho sugere fila sem tráfego novo.
- **Evidência:** quotes_inbound é upsert por quote_id (UNIQUE, tables/public/quotes_inbound.md:21), alimentado por receive-quote-sync/index.ts:371-396. Contagem estável (~150, stats.md:45) é esperada num upsert, não prova nem refuta fluxo recente. Sem acesso a max(received_at) real na tabela.| cético: Mantido, com evidência adicional de que o fluxo parece parado: stats.json quotes_inbound est_rows=154, dead_rows=15 — exatamente as mesmas 154 linhas registradas em 19/07/2026 (docs/estado/11_DADOS_BANCO.md:554). Como a tabela é upsert por quote_id (indexes.md:904 quotes_inbound_quote_id_key UNIQUE; receive-quote-sync/index.ts:371-396), nenhum quote_id novo entrou pelo caminho promogifts em 4 meses; os 15 dead tuples indicam no máximo updates esporádicos. O tráfego do log (F3014) vem do caminho v4 (index.ts:208-257 grava em quotes, não em quotes_inbound).

### F3016 · Fluxo de assinatura: upload de arquivo + envio a signatários

- **Tipo:** Processo automatizado
- **O que os docs afirmam:** Assinatura digital com file_url, signatários ordenados (sign_order) e status por signatário; implica storage e envio de e-mail.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:829-845`
- **O que falta:** upload de arquivo para bucket de storage (file_url), provedor/edge de envio de e-mail aos signatários e registro de signed_at; hoje envio e confirmação estão bloqueados por design.
- **Evidência:** src/hooks/useDigitalSignatures.ts:36-37,123-147,290: sendForSignature e updateSignerStatus sempre lançam erro (DIGITAL_SIGNATURE_INTEGRATION_MESSAGE); signatureIntegrationConfigured:false. src/pages/AssinaturaDigital.tsx:412-420 só mostra file_url se existir, sem upload. document_signers.sign_order funciona como CRUD real (linhas 88-101,174-201).| cético: Confirmado: src/hooks/useDigitalSignatures.ts:36-37 define DIGITAL_SIGNATURE_INTEGRATION_MESSAGE; :123-133 sendForSignature e :136-147 updateSignerStatus só fazem throw + toast destrutivo. Nenhuma edge function de assinatura (ls supabase/functions \| grep -i sign → só 'auto-reassign-inactive'); storage.md sem bucket de assinatura (grep 'signature' → 0). Rota /assinatura-digital existe e está no menu (rotas.json: tabelas digital_signatures, document_signers), logo CRUD de rascunho real.

### F3932 · /inteligencia-compras: PurchaseIntelligence.tsx wrapper de PurchaseIntelligenceHub

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Wrapper fino; probe não achou camada de dados em 2 níveis.
- **Fontes:** `docs/estado/01_FRONTEND_ROTAS.md:322-322`
- **O que falta:** Trocar KPIs do cabeçalho e gráfico mensal por dados reais (get_purchase_intelligence_summary) e remover o hasData fixo.
- **Evidência:** Rota AppRoutes.tsx:699-701 /inteligencia-compras → PurchaseIntelligence; menu sidebarMenuData.ts:276. Hooks leem RPC real (src/hooks/purchase-intelligence/usePurchaseIntelligence.ts:52,79). Mas o Hub tem dado fixo: KPIs '88.4', '92%', '+4.2% mês' (src/components/purchase-intelligence/PurchaseIntelligenceHub.tsx:75,87,92), gráfico mensal com array fixo Jan-Jun (:199-206) e hasData fixo em true 'Toggle to test empty state' (:32).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3021 · Comparador de preços com dado operacional (6 fornecedores, 41 SKUs, 200 preços, 18 alertas)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Uma das poucas features com dado genuíno.
- **Fontes:** `docs/estado/ESTADO_ATUAL.md:253-254`
- **O que falta:** Entrada de UI para /comparador-precos (item em src/components/layout/sidebar/sidebarMenuData.ts e/ou CommandPalette); hoje só se chega digitando a URL.
- **Evidência:** Rota /comparador-precos registrada (src/routes/AppRoutes.tsx:423-429, wrapper Manager; lazy em src/routes/lazyPages.ts:104-105); página src/pages/ComparadorPrecos.tsx:34-36 monta src/components/comparador/{PriceAlertsPanel,PriceHistoryTable,SupplierProductActions}.tsx; hook lê dado real (src/hooks/usePriceHistory.ts:37 price_history, :69/:90/:103 price_alerts); tabelas existem no banco real com RLS habilitado (supabase/tables.md:246,247,351,353; tables/public/{suppliers,supplier_products,price_history,price_alerts}.md 'RLS habilitado| sim'); sem mock/TODO/Math.random nos arquivos da tela (grep → 0). Porém nenhuma entrada de navegação: grep -rn 'comparador-precos' src → só src/components/navigation/Breadcrumbs.tsx:70 e AppRoutes.tsx:424; sidebarMenuData.ts só tem '/evolucao-precos' (linha 286), nada do comparador. Pasta esperada src/components/price-comparator/ não existe (a real é src/c…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3934 · Rota /admin/quote-conversions (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200. Status no doc: OK| Rota /admin/quote-conversions (AppRoutes.tsx:277) renderiza src/pages/admin/AdminQuoteConversionsPage.tsx; role: admin. Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: link src/components/admin/AdminQuickLinks.tsx:68 · sb=1 useQuery=1 mut=0 (árvore 7 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| API.md declara a rota `/admin/quote-conversions` renderizando o componente AdminQuoteConversionsPage com acesso "admin".
- **Fontes:** `docs/prod-readiness.md:90`, `docs/estado/01_FRONTEND_ROTAS.md:195-195`, `docs/API.md:436-436`
- **O que falta:** Mostrar estado de erro (isError) nas duas queries de AdminQuoteConversionsPage.tsx.
- **Evidência:** rota /admin/quote-conversions → src/pages/admin/AdminQuoteConversionsPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: A pré-checagem errou ao dizer 'só por URL': há link em src/components/admin/AdminQuickLinks.tsx:68, montado em src/pages/AdminDashboard.tsx:28 (/admin no menu, sidebarMenuData.ts:354). A rota tem guarda <Admin> (AppRoutes.tsx:988-994) e lê dado real (views v_quote_conversion_metrics_daily e v_quote_conversion_history em views.md:1158,1193; RPC fn_admin_conversion_trail). Falta estado de erro: só trata isLoading (AdminQuoteConversionsPage.tsx:228,285); uma query que falha mostra gráfico e tabela vazios.

### F3935 · Rota /admin/quote-sync-inbound (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO (20/20): rota /admin/quote-sync-inbound existe mas sem link/menu; só mapas de título/prefetch.| Rota registrada em AppRoutes.tsx com acesso "admin", GET em produção 200. Status no doc: OK \| Rota /admin/quote-sync-inbound (AppRoutes.tsx:276) renderiza src/pages/admin/AdminQuoteSyncInboundPage.tsx; role: admin. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=3 useQuery=2 mut=2 (árvore 10 arq.) \| API.md declara a rota `/admin/quote-sync-inbound` renderizando o componente AdminQuoteSyncInboundPage com acesso "admin".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/prod-readiness.md:91`, `docs/estado/01_FRONTEND_ROTAS.md:194-194`, `docs/API.md:435-435`
- **O que falta:** Link em AdminQuickLinks ou no menu admin, ou remover a rota.
- **Evidência:** rota /admin/quote-sync-inbound → src/pages/admin/AdminQuoteSyncInboundPage.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em AppRoutes.tsx:981-986 com guarda <Admin>. Não há link para ela: grep de '/admin/quote-sync-inbound' em src fora de AppRoutes, lazyPages, títulos e prefetch → 0; não aparece em AdminQuickLinks nem em sidebarMenuData.ts.

### F3936 · Rota /admin/regras-comissao (3 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK| Rota /admin/regras-comissao (AppRoutes.tsx:168) renderiza src/pages/CommissionRules.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: link src/pages/AdminComissoes.tsx:119 · sb=2 useQuery=2 mut=2 (árvore 13 arq.) \| API.md declara a rota `/admin/regras-comissao` renderizando o componente CommissionRules com acesso "admin ou gestor".
- **Fontes:** `docs/prod-readiness.md:93`, `docs/estado/01_FRONTEND_ROTAS.md:97-97`, `docs/API.md:338-338`
- **O que falta:** Tratar isLoading e isError em src/pages/CommissionRules.tsx.
- **Evidência:** rota /admin/regras-comissao → src/pages/CommissionRules.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Há navegação (a pré-checagem errou): link em src/pages/AdminComissoes.tsx:119, que está no menu (sidebarMenuData.ts:356); guarda <Manager> em AppRoutes.tsx:442-447; CRUD real em src/hooks/useCommissionRules.ts:27,41,60 (commission_rules com RLS, tables.md:93). Falta estado de loading e de erro: CommissionRules.tsx:43 só usa `data: rules = []`, e uma falha aparece como 'Nenhuma regra configurada.' (:124-130).

### F6069 · Rota /aprovacoes (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Superior: approval_workflows.| Aprovações em múltiplos níveis. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK \| Rota /aprovacoes (AppRoutes.tsx:178) renderiza src/pages/ApprovalWorkflowsPage.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=2 (árvore 14 arq.) \| API.md declara a rota `/aprovacoes` renderizando o componente ApprovalWorkflows com acesso "autenticado".
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:99`, `docs/FUNCIONALIDADES_COMPLETAS.md:252-254`, `docs/prod-readiness.md:116`, `docs/estado/01_FRONTEND_ROTAS.md:106-106`, `docs/API.md:347-347`
- **O que falta:** Contar decisões de approval_decisions contra required_approvers, avançar current_level e fechar só no último nível, de preferência via RPC atômica.
- **Evidência:** Rota src/routes/AppRoutes.tsx:515 e menu sidebarMenuData.ts:177 ok; CRUD real em src/hooks/admin/useApprovalWorkflows.ts. Mas useDecideApproval (useApprovalWorkflows.ts:104-133) grava uma decisão e já fecha a solicitação (status final + resolved_at) na 1ª decisão, ignorando required_approvers (configurável em src/pages/ApprovalWorkflowsPage.tsx:226) e current_level (grep current_level em src fora de types.ts → nenhum uso em aprovações). Nenhum trigger no banco além de updated_at (triggers.md:30-33).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6070 · Rota /assinatura-digital (8 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Superior: digital_signatures.| Falta gestão de ciclo de vida de contratos. \| Gestão de documentos a assinar. \| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: BLOQUEADO: enviar/assinar documento não existem: `useDigitalSignatures.ts:123-146` sempre lança 'integração indisponível', `signatureIntegrationConfigured: false` fixo (l.220) — B11 \| Rota /assinatura-digital (AppRoutes.tsx:162) renderiza src/pages/AssinaturaDigital.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 14 arq.) \| A rota /assinatura-digital está entre as 26 classificadas como parc…
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:95`, `docs/GAPS_CLASSE_MUNDIAL.md:107`, `docs/FUNCIONALIDADES_COMPLETAS.md:242-244`, `docs/DOCUMENTACAO_SISTEMA.md:829-832`, `docs/prod-readiness.md:118`, `docs/estado/01_FRONTEND_ROTAS.md:91-91` e mais 3
- **O que falta:** Integrar provedor de assinatura (edge + segredo + webhook de retorno) e ligar enviar/assinar/status; gestão de ciclo de vida de contratos (versões, vigência, renovação) também ausente.
- **Evidência:** Rota src/routes/AppRoutes.tsx:408 e menu sidebarMenuData.ts:176 ok; cadastro de documentos/signatários persiste. Envio e confirmação de assinatura não existem: src/hooks/useDigitalSignatures.ts:123-126 e :136-139 só lançam 'integração indisponível'; :290 signatureIntegrationConfigured: false fixo; ls supabase/functions| grep -i sign → só auto-reassign-inactive.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3937 · Rota /closer (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** API.md declara a rota `/closer` renderizando o componente CloserDashboard com acesso "autenticado".| Doc declara a rota `/closer` servida pela página `CloserDashboard.tsx` (acesso: Todos). Dashboard Closer. \| Rota /closer é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts. \| Dashboard específico para Closer. \| Dashboard Closer com métricas de fechamento, pipeline em andamento, orçamentos pendentes e receita gerada. \| Rota /closer (AppRoutes.tsx:114) renderiza src/pages/CloserDashboard.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=5 useQuery=5 mut=2 (árvore 24 arq.)
- **Fontes:** `docs/API.md:291-291`, `docs/DOCUMENTACAO_SISTEMA.md:587-590`, `docs/prod-readiness.md:137`, `docs/testes/suites-ci.md:102-104`, `docs/FUNCIONALIDADES_COMPLETAS.md:63-63`, `docs/FUNCIONALIDADES_SISTEMA.md:61-66; docs/FUNCIONALIDADES_SISTEMA.md:475-475` e mais 1
- **O que falta:** Bloco de orçamentos pendentes lendo quotes e estado de erro em src/pages/CloserDashboard.tsx.
- **Evidência:** Rota AppRoutes.tsx:256 /closer → CloserDashboard; menu sidebarMenuData.ts:87. useCloserMetrics lê dado real (src/hooks/useCloserMetrics.ts:73,83,157,164: salespeople/sales). Porém não há orçamentos pendentes (grep -c quote em useCloserMetrics.ts e CloserDashboard.tsx → 0) e não há estado de erro (CloserDashboard.tsx:33 usa só isLoading).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3938 · Rota /comparador-precos (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO (20/20): rota /comparador-precos existe mas sem link/menu; só mapas de título/prefetch.| Rota /comparador-precos é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts. \| Análise comparativa de preços de fornecedores. \| Doc declara a rota `/comparador-precos` servida pela página `ComparadorPrecos.tsx` (acesso: Admin/Manager). Comparador de preços de fornecedores. \| Rota /comparador-precos (AppRoutes.tsx:164) renderiza src/pages/ComparadorPrecos.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=2 useQuery=2 mut=2 (árvore 12 arq.) \| Doc: só aparece em breadcrumb, sem item de menu. \| API.md declara a r…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/testes/suites-ci.md:102-104`, `docs/FUNCIONALIDADES_COMPLETAS.md:248-250`, `docs/DOCUMENTACAO_SISTEMA.md:773-776`, `docs/prod-readiness.md:140`, `docs/estado/01_FRONTEND_ROTAS.md:93-93` e mais 2
- **O que falta:** Item de menu ou link interno para /comparador-precos (ou remover a rota).
- **Evidência:** rota /comparador-precos → src/pages/ComparadorPrecos.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em AppRoutes.tsx:424-429 com guarda <Manager>; dado real via useSuppliers (ComparadorPrecos.tsx:31); e2e em pages-critical-routes.spec.ts:77,86. Nenhum link: grep '/comparador-precos' em src fora de rotas, prefetch e títulos → 0; ausente do sidebarMenuData.ts e do CommandPalette.

### F6072 · Rota /estoque (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Visualização de níveis de estoque.| Rota registrada em AppRoutes.tsx com acesso "admin_ou_gestor", GET em produção 200. Status no doc: OK \| Rota /estoque (AppRoutes.tsx:254) renderiza src/pages/Estoque.tsx; role: admin ou manager. Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=2 useQuery=2 mut=1 (árvore 13 arq.) \| API.md declara a rota `/estoque` renderizando o componente Estoque com acesso "admin ou gestor".
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:473-475`, `docs/prod-readiness.md:166`, `docs/estado/01_FRONTEND_ROTAS.md:176-176`, `docs/API.md:417-417`
- **O que falta:** Unificar a fonte de estoque (inventory_levels × products.stock_quantity), ligar as vendas a ela e tornar a movimentação atômica (RPC) com checagem de erro.
- **Evidência:** Rota src/routes/AppRoutes.tsx:900 e menu sidebarMenuData.ts:301 ok. src/pages/Estoque.tsx:93-98,423 usa inventory_levels.current_stock (src/hooks/useInventory.ts:39-41), mas as vendas dão baixa em products.stock_quantity (triggers.md:264,265,277); handle_stock_on_sale (único que mexe em inventory_levels, functions.md:245) não tem trigger (grep inventory em triggers.md → só updated_at, :169-170). useInventory.ts:81-97 atualiza inventory_levels sem checar erro, sem transação e não cria nível quando inexistente (if (inv)).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3939 · Rota /fornecedores (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** NÃO INICIADO (20/20): rota /fornecedores existe mas sem link/menu; só mapas de título/prefetch.| Gestão de fornecedores. \| Doc declara a rota `/fornecedores` servida pela página `Fornecedores.tsx` (acesso: Admin/Manager). Fornecedores. \| Rota /fornecedores (AppRoutes.tsx:163) renderiza src/pages/Fornecedores.tsx; role: admin ou manager. Classificação do doc: MORTO_OU_ABANDONADO. Evidência: SEM link/menu em todo src/ · sb=0 useQuery=0 mut=0 (árvore 12 arq.) \| API.md declara a rota `/fornecedores` renderizando o componente Fornecedores com acesso "admin ou gestor".
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:52`, `docs/FUNCIONALIDADES_COMPLETAS.md:479-481`, `docs/DOCUMENTACAO_SISTEMA.md:766-769`, `docs/prod-readiness.md:174`, `docs/estado/01_FRONTEND_ROTAS.md:92-92`, `docs/API.md:333-333`
- **O que falta:** Item de menu ou link para /fornecedores.
- **Evidência:** rota /fornecedores → src/pages/Fornecedores.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Rota em AppRoutes.tsx:416-421 com guarda <Manager>; dado real via useSuppliers (Fornecedores.tsx:25 → src/hooks/suppliers/useSupplierQueries.ts). Sem link: só aparece no mapa de prefetch src/components/navigation/NavLink.tsx:37 e no mapa de títulos src/hooks/useMobileNavigation.ts:33; ausente do sidebarMenuData.ts e do CommandPalette.

### F6073 · Rota /meus-pedidos (7 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Doc: 6 links quebrados; `/404` cai no catch-all (Index.tsx:147), aceitável.| A rota /meus-pedidos/:id navega de volta para /meus-pedidos, rota que não existe em AppRoutes. \| Criar /meus-pedidos ou ajustar retorno/produtores de links; separar acompanhamento real de demo. Saída esperada: E2E de lista→detalhe→volta. Gate: nenhum. \| Etapa canônica 58 (plano 26/08, matriz de status 30/08, estado ⬜): separar real de demo; E2E lista→detalhe→volta. \| Doc: link para `/meus-pedidos`, mas só existe `/meus-pedidos/:id`. \| Link para /meus-pedidos mas só existe /meus-pedidos/:id (OrderDetailPage.tsx:49). \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc:…
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:184-184`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:248-248`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:729-729`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:203-203`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/D_frontend.md:23-23`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:181` e mais 1
- **O que falta:** Criar E2E Playwright lista→detalhe→volta (/acompanhamento-pedidos → /acompanhamento-pedidos/:id → voltar) e cobrindo o redirect de /meus-pedidos.
- **Evidência:** Link corrigido: src/routes/AppRoutes.tsx:1103-1106 (/meus-pedidos → Navigate /acompanhamento-pedidos) e src/pages/OrderDetailPage.tsx:37,52 apontam para rota válida. Mas a saída exigida (E2E lista→detalhe→volta) não existe: grep -rln 'meus-pedidos\|acompanhamento-pedidos' tests e2e → só tests/e2e/pages-reports-hubs.spec.ts, que em :284-290 apenas carrega /acompanhamento-pedidos e confere o h1.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6074 · Rota /meus-pedidos/:id (4 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200. Status no doc: OK| Rota /meus-pedidos/:id (AppRoutes.tsx:293) renderiza src/pages/OrderDetailPage.tsx; role: autenticado (explícito). Classificação do doc: IMPLEMENTADO_PARCIAL. Evidência: link src/pages/OrderDetailPage.tsx:39 · sb=1 useQuery=1 mut=0 (árvore 13 arq.) · somente leitura — nenhuma mutação/persistência na árvore \| A rota /meus-pedidos/:id está entre as 26 classificadas como parciais: existe ligação estática, mas a auditoria não a considera pronta (dados mock, ações sem efeito ou contrato quebrado). \| API.md declara a rota `/meus-pedidos/:id` renderizando o componente OrderDetailPage com acesso "au…
- **Fontes:** `docs/prod-readiness.md:193`, `docs/estado/01_FRONTEND_ROTAS.md:209-209`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:203-205`, `docs/API.md:450-450`
- **O que falta:** Transformar em redirect para /acompanhamento-pedidos/:id (como já feito com /meus-pedidos) ou criar um produtor de link para ela.
- **Evidência:** Rota existe (src/routes/AppRoutes.tsx:1107-1114, ProtectedRoute) e src/pages/OrderDetailPage.tsx:8 usa useOrder (src/hooks/orders/useOrder.ts:41), dado real. Mas nada leva a ela: grep -rn 'meus-pedidos/' src supabase (excluindo AppRoutes e testes) → 0 resultados; o link de detalhe real aponta para /acompanhamento-pedidos/${id} (src/components/order-tracking/OrderTrackingCard.tsx:26); sem entrada no menu. Rota órfã que duplica AcompanhamentoPedidoDetalhe (AppRoutes.tsx:1133).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6075 · Rota /orcamentos (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Superior: quotes (301 linhas).| Gestão de orçamentos com 5 status. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions notify-quote-conversion, send-quote-to-client. Status no doc: BLOQUEADO: edge send-quote-to-client indisponível \| Rota /orcamentos (AppRoutes.tsx:161) renderiza src/pages/Orcamentos.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 16 arq.) \| Módulo de orçamentos com status Rascunho/Enviado/Aprovado/Rejeitado/Expirado e dados quote_number, subtotal, discount_amount, itens JSONB. \| API.md declara a rota `/…
- **Fontes:** `docs/benchmark/RAMPER_2026-07.md:94`, `docs/FUNCIONALIDADES_COMPLETAS.md:234-236`, `docs/DOCUMENTACAO_SISTEMA.md:661-664`, `docs/prod-readiness.md:199`, `docs/estado/01_FRONTEND_ROTAS.md:90-90`, `docs/FUNCIONALIDADES_SISTEMA.md:116-120; docs/FUNCIONALIDADES_SISTEMA.md:480-480` e mais 1
- **O que falta:** Deployar send-quote-to-client (incluir na allowlist de deploy.yml:144, liberando vaga no limite de 100) e unificar o mapeamento de status quote→sale.
- **Evidência:** Rota src/routes/AppRoutes.tsx:406, menu sidebarMenuData.ts:89, CRUD real via useQuotes e PDF real (src/components/quotes/QuoteDetailDialog.tsx:26,134 generateQuotePDF). Mas o envio em src/components/quotes/QuoteCard.tsx:61 (montado em src/pages/Orcamentos.tsx) chama supabase.functions.invoke('send-quote-to-client'), que existe no repo mas está fora da allowlist ACTIVE (.github/workflows/deploy.yml:144; grep quote na lista → só notify-quote-conversion, notify-v4-quote-status, receive-quote-sync): falha em produção. Status quote→sale com mapeamento divergente do trigger (useQuotes.ts:221-224 × sync_quote_to_sale_status__12ae32cb1ec02d01.sql:25-30).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3940 · Rota /produtos (5 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /produtos é uma das 8 cobertas por tests/e2e/pages-critical-routes.spec.ts.| Catálogo de produtos. \| Doc declara a rota `/produtos` servida pela página `Produtos.tsx` (acesso: Todos). Grid/lista de produtos. \| Rota /produtos (AppRoutes.tsx:123) renderiza src/pages/Produtos.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=1 useQuery=1 mut=1 (árvore 24 arq.) \| API.md declara a rota `/produtos` renderizando o componente Produtos com acesso "autenticado".
- **Fontes:** `docs/testes/suites-ci.md:102-104`, `docs/FUNCIONALIDADES_COMPLETAS.md:123-125`, `docs/DOCUMENTACAO_SISTEMA.md:317-320`, `docs/prod-readiness.md:207`, `docs/estado/01_FRONTEND_ROTAS.md:56-56`, `docs/API.md:297-297`
- **O que falta:** Item na sidebar e estado de erro em Produtos.tsx.
- **Evidência:** rota /produtos → src/pages/Produtos.tsx (AppRoutes.tsx); sem entrada no menu (sidebarMenuData.ts) → só acessível por URL| cético: Correção à pré-checagem: não é 'só por URL'. Há entrada de navegação no CommandPalette (src/components/command/CommandPalette.tsx:241-247, montado em src/App.tsx:15). A rota está em AppRoutes.tsx:266, com dado real via useProducts (Produtos.tsx:10,53). Faltam o item na sidebar (grep '/produtos' em sidebarMenuData.ts → 0) e o estado de erro (Produtos.tsx só usa isLoading, :53,135,151).

### F3941 · Rota /vendas (6 afirmações nos docs)

- **Tipo:** Rota/tela
- **O que os docs afirmam:** Rota /vendas testada no smoke Playwright (HTTP 200, 0 erros reais).| Página de vendas com CRUD de deals. \| Rota registrada em AppRoutes.tsx com acesso "autenticado", GET em produção 200, chamando as edge functions ai-email-composer, process-race-event, semantic-index-entity, send-multichannel-message, send-transactional-email. Status no doc: BLOQUEADO: edge semantic-index-entity indisponível \| Rota /vendas (AppRoutes.tsx:121) renderiza src/pages/Vendas.tsx; sem role explícito (só autenticação global). Classificação do doc: IMPLEMENTADO_TOTAL. Evidência: menu (sidebarMenuData.ts) · sb=5 useQuery=6 mut=4 (árvore 36 arq.) \| Listagem e registro de vendas/deals com vinculação a cliente e vend…
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:47-47`, `docs/FUNCIONALIDADES_COMPLETAS.md:117-119`, `docs/DOCUMENTACAO_SISTEMA.md:269-272`, `docs/prod-readiness.md:244`, `docs/estado/01_FRONTEND_ROTAS.md:54-54`, `docs/FUNCIONALIDADES_SISTEMA.md:105-110; docs/FUNCIONALIDADES_SISTEMA.md:479-479` e mais 1
- **O que falta:** Publicar semantic-index-entity ou remover a chamada; hoje a indexação semântica de vendas nunca acontece.
- **Evidência:** Rota AppRoutes.tsx:263 /vendas; menu sidebarMenuData.ts:91. Criação de venda real (src/hooks/sales/useSalesData.ts:52-54, salesService.createSale). Edges ai-email-composer, process-race-event, send-multichannel-message e send-transactional-email estão na allowlist, mas semantic-index-entity não (deploy.yml:144, grep -cx → 0); é chamada em src/hooks/semantic/useIndexEntity.ts:11 e falha em silêncio (console.warn :13-15).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3024 · Function `receive-quote-webhook` autenticada por API key

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Catálogo marca `receive-quote-webhook` como 'API key · verify_jwt' recebendo action, quote, pdf_base64, timestamp.
- **Fontes:** `docs/API.md:76-76`
- **O que falta:** incluir receive-quote-webhook na allowlist de deploy.yml:144 ou registrar formalmente sua substituição por receive-quote-sync.
- **Evidência:** Código correto: receive-quote-webhook/index.ts:9,102-106 compara x-api-key com QUOTE_SYNC_API_KEY (401 se inválido). PORÉM 'receive-quote-webhook' NÃO está na allowlist ACTIVE de .github/workflows/deploy.yml:144 (0 ocorrências) — não roda em produção apesar de existir no repo.| cético: Código valida x-api-key contra QUOTE_SYNC_API_KEY com safeEqual e 401 (supabase/functions/receive-quote-webhook/index.ts:102-108) e há bloco em supabase/config.toml:46, mas a função NÃO está na allowlist ACTIVE (.github/workflows/deploy.yml:144: só notify-quote-conversion, notify-v4-quote-status, receive-quote-sync casam 'quote'). Snapshot edge-functions.md não lista deployadas (Management API desabilitada). webhook_inbound_log est_rows=0 (stats.md:133): sem tráfego registrado.

### F6078 · RLS da tabela quote_conversion_audit (2 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Doc conta "Idempotência quote→sale" entre os ~8 itens de segurança/ADR implementados.| Tabela quote_conversion_audit existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:209`, `docs/prod-readiness.md:700`
- **O que falta:** Coluna updated_at NOT NULL DEFAULT now() em public.quote_conversion_audit. A tabela é de auditoria append-only, então o risco é baixo: é falha de convenção, não de segurança.
- **Evidência:** snapshot supabase/tables/public/quote_conversion_audit.md:7 RLS habilitado=sim; policies.md:652 'admins can read conversion audit' SELECT has_role(auth.uid(),'admin'). Colunas: só created_at (quote_conversion_audit.md:35); grep updated_at tables/public/quote_conversion_audit.md → 0. O critério exige 'coluna updated_at presente conforme SCHEMA_CONVENTIONS' (docs/SCHEMA_CONVENTIONS.md:11-12: created_at/updated_at NOT NULL em toda tabela).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6079 · RLS da tabela quotes (5 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Apenas Closers (criadores) e Admin/Manager acessam orçamentos; RLS "Creator or admin/manager".| O dicionário nomeia a policy "Admins can delete quotes" na tabela `quotes`; não consta em pg_policies no snapshot real (policies.md). Provavelmente substituída/renomeada por migration de hardening posterior sem que o gerador processe DROP POLICY. \| Orçamentos exclusivo para Closers com restrição de acesso por perfil. \| Cotações restritas ao criador; itens herdam. \| Tabela quotes existe em produção com RLS on e 6 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:680,1079`, `docs/DATA_DICTIONARY.md:4694`, `docs/FUNCIONALIDADES_SISTEMA.md:118-118; docs/FUNCIONALIDADES_SISTEMA.md:123-123`, `docs/RLS_MATRIX.md:22`, `docs/prod-readiness.md:704`
- **O que falta:** Trocar a policy SELECT de quote_items (policies.md:656) por EXISTS em quotes, como já fazem INSERT/UPDATE em 654-655. Pôr guard closer/admin/manager na rota /orcamentos (AppRoutes.tsx:406). Atualizar o DATA_DICTIONARY com o nome real admin_delete_quotes.
- **Evidência:** policies.md:661-666: quotes tem SELECT/INSERT/UPDATE com is_admin_or_manager OR created_by=get_current_salesperson_id() e DELETE admin_delete_quotes (666). A policy 'Admins can delete quotes' citada no DATA_DICTIONARY não existe. updated_at presente (tables/public/quotes.md:36) com trigger set_updated_at (quotes.md:176). Porém policies.md:656 'Quote items are viewable by authenticated users' USING (auth.role()='authenticated'): os itens NÃO herdam de quotes no SELECT. Além disso, src/routes/AppRoutes.tsx:406 '<Route path="/orcamentos" element={<Orcamentos />} />' não tem guard de papel, ao contrário da vizinha <Manager> em :399-401.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6080 · RLS da tabela sales (8 afirmações nos docs)

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** O dicionário nomeia a policy "Users can delete own sales" na tabela `sales`; não consta em pg_policies no snapshot real (policies.md). Provavelmente substituída/renomeada por migration de hardening posterior sem que o gerador processe DROP POLICY.| Enum app_role tem só admin/manager/salesperson; src/types/index.ts:66 ainda tipa sales_rep\|sales_ops. DIVERGENTE. \| Admin: acesso total (config, relatórios, equipes, segurança); Manager: gestão de equipe, relatórios, metas, pipeline, playbooks; Sales Rep: dashboard individual, pipeline, atividades, metas pessoais. \| O doc afirma que scripts/seed-august-sales.ts contém a mesma chave service_role do projeto usyxfpqlsspldubptrdl hardcoded e ainda…
- **Fontes:** `docs/DATA_DICTIONARY.md:5202`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:154`, `docs/DOCUMENTACAO_SISTEMA.md:74-80`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:105-113`, `docs/prod-readiness.md:1025`, `docs/RLS_MATRIX.md:16` e mais 2
- **O que falta:** Corrigir ou remover a policy 'Users can enrich their own leads' para usar get_current_salesperson_id(). É DDL que depende de decisão do dono. Alinhar src/types/index.ts:66 ao enum app_role. Atualizar o DATA_DICTIONARY sobre o DELETE de sales. Rotação da chave antiga e gitleaks: NÃO VERIFICADO, exigem acesso externo.
- **Evidência:** RLS em sales com 13 policies (policies.md:730-742) e updated_at com trigger (tables/public/sales.md:27, :322). O seed lê credencial de env (scripts/seed-august-sales.ts:3-5, requireSupabaseAdminEnv). Pendências confirmadas: (1) policies.md:739 'Users can enrich their own leads' UPDATE USING (auth.uid() = salesperson_id), que compara o uid de login com salespeople.id e nunca casa; (2) src/types/index.ts:66 role 'admin'\|'manager'\|'sales_rep'\|'sales_ops' diverge do enum real em src/integrations/supabase/types.ts:25329 (admin\|manager\|salesperson); (3) não existe policy 'Users can delete own sales'. O DELETE é só admin_delete_sales (policies.md:742), e o doc não foi atualizado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6082 · Tabela public.approval_decisions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela approval_decisions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:462`
- **O que falta:** Colunas created_at/updated_at NOT NULL DEFAULT now(). A tabela é append-only, então o impacto é baixo.
- **Evidência:** tables/public/approval_decisions.md:7 RLS=sim; policies.md:57 INSERT (is_admin_or_manager AND approver_id=auth.uid()) e :58 SELECT via EXISTS approval_requests. A única coluna de tempo é decided_at (approval_decisions.md:25): grep -E 'created_at\|updated_at' tables/public/approval_decisions.md → 0 colunas. O critério exige updated_at (SCHEMA_CONVENTIONS.md:11-12).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6089 · Tabela public.document_signers com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela document_signers existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:573`
- **O que falta:** Coluna updated_at mais trigger BEFORE UPDATE update_updated_at_column em public.document_signers.
- **Evidência:** tables/public/document_signers.md:7 RLS=sim; 4 policies em policies.md:333-336, incluindo UPDATE (335), ou seja, a tabela é mutável. Colunas de tempo: signed_at (:24) e created_at (:26); grep updated_at → 0. Seção Triggers '_nenhum_' (document_signers.md:90-92). Viola SCHEMA_CONVENTIONS.md:11-12 e 31-38.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6091 · Tabela public.order_items com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela order_items existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:656`
- **O que falta:** Coluna updated_at mais trigger em public.order_items.
- **Evidência:** tables/public/order_items.md:7 RLS=sim; policies.md:524 ALL admin/manager, :525 INSERT e :526 SELECT via EXISTS orders. A tabela é mutável. Só created_at (order_items.md:24); grep updated_at → 0; Triggers '_nenhum_' (order_items.md:76-78).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6092 · Tabela public.order_status_events com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela order_status_events existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:657`
- **O que falta:** Coluna updated_at. A tabela é de eventos append-only, então o impacto é baixo.
- **Evidência:** tables/public/order_status_events.md:7 RLS=sim; policies.md:527-528 SELECT admin/manager e dono via EXISTS orders. Só created_at (order_status_events.md:23); grep updated_at → 0. O critério exige updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6093 · Tabela public.product_stock_log com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela product_stock_log existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:685`
- **O que falta:** Coluna updated_at, e created_at como NOT NULL. A tabela é um log append-only.
- **Evidência:** tables/public/product_stock_log.md:7 RLS=sim; policies.md:609 SELECT USING (auth.role()='authenticated'). created_at é nullable (product_stock_log.md:23, 'sim'); grep updated_at → 0. Viola SCHEMA_CONVENTIONS.md:11-12.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6094 · Tabela public.quote_items com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela quote_items existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:701`
- **O que falta:** Policy SELECT herdando de quotes via EXISTS, no lugar da policy aberta a todo authenticated. Coluna updated_at mais trigger. created_at como NOT NULL.
- **Evidência:** tables/public/quote_items.md:7 RLS=sim; policies.md:653 DELETE admin/manager, :654-655 INSERT/UPDATE via EXISTS quotes. Mas :656 SELECT 'Quote items are viewable by authenticated users' USING (auth.role()='authenticated') deixa qualquer logado ler todos os itens. created_at nullable (quote_items.md:29); grep updated_at → 0; Triggers '_nenhum_' (quote_items.md:93-95), mesmo com UPDATE permitido.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6095 · Tabela public.quote_sync_logs com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela quote_sync_logs existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:703`
- **O que falta:** Coluna updated_at. A tabela é um log append-only, então o impacto é baixo.
- **Evidência:** tables/public/quote_sync_logs.md:7 RLS=sim; policies.md:658 INSERT admin/manager e :659-660 SELECT admin. Só created_at (quote_sync_logs.md:26); grep updated_at → 0. O critério exige updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6096 · Tabela public.sale_notifications_audit com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sale_notifications_audit existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:732`
- **O que falta:** Coluna updated_at, e created_at como NOT NULL. A tabela é uma auditoria append-only.
- **Evidência:** tables/public/sale_notifications_audit.md:7 RLS=sim; policies.md:729 SELECT admin/manager via user_roles. created_at nullable (sale_notifications_audit.md:29); grep updated_at → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6097 · Tabela public.sales_goals com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela sales_goals existe em produção com RLS on e 4 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:736`
- **O que falta:** Coluna updated_at mais trigger em public.sales_goals.
- **Evidência:** tables/public/sales_goals.md:7 RLS=sim; policies.md:747-750 DELETE/INSERT/UPDATE admin/manager e SELECT do próprio ou admin. A tabela é mutável. Só created_at (sales_goals.md:24); grep updated_at → 0; Triggers '_nenhum_' (sales_goals.md:90-92).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6098 · Tabela public.status_transitions com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela status_transitions existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:781`
- **O que falta:** Coluna updated_at mais trigger em public.status_transitions.
- **Evidência:** tables/public/status_transitions.md:9 RLS=sim; policies.md:868 ALL admin/manager, :869 SELECT authenticated USING true. A tabela é mutável. Só created_at (status_transitions.md:24); grep updated_at → 0; Triggers '_nenhum_' (status_transitions.md:64-66).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6099 · Tabela public.stock_movements com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela stock_movements existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:782`
- **O que falta:** Coluna updated_at. A tabela é append-only, então o impacto é baixo.
- **Evidência:** tables/public/stock_movements.md:7 RLS=sim; policies.md:870 SELECT e :871 INSERT admin/manager. Só created_at (stock_movements.md:26); grep updated_at → 0. O critério exige updated_at.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6100 · Tabela public.supplier_order_items com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela supplier_order_items existe em produção com RLS on e 2 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:783`
- **O que falta:** Coluna updated_at. Policies UPDATE/DELETE admin/manager, se corrigir itens de pedido a fornecedor for requisito de negócio.
- **Evidência:** tables/public/supplier_order_items.md:7 RLS=sim; policies.md:872 SELECT e :873 INSERT admin/manager. Não há UPDATE nem DELETE. Só created_at (supplier_order_items.md:25); grep updated_at → 0.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6103 · Tabela public.supplier_risk_assessments com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela supplier_risk_assessments existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:786`
- **O que falta:** Coluna updated_at mais trigger em public.supplier_risk_assessments.
- **Evidência:** tables/public/supplier_risk_assessments.md:7 RLS=sim; policies.md:882 SELECT, :883 INSERT e :884 UPDATE admin/manager. A tabela é mutável. Só created_at (supplier_risk_assessments.md:30); grep updated_at → 0; Triggers '_nenhum_' (:83-85).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6104 · Tabela public.v4_callback_alert_settings com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela v4_callback_alert_settings existe em produção com RLS on e 1 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:808`
- **O que falta:** Trigger BEFORE UPDATE update_updated_at_column em public.v4_callback_alert_settings.
- **Evidência:** tables/public/v4_callback_alert_settings.md:7 RLS=sim; policies.md:952 ALL admin/manager; coluna updated_at existe (v4_callback_alert_settings.md:28). Mas Triggers '_nenhum_' (:61-63). O app faz .update(input) sem setar updated_at (src/hooks/admin/useV4Callbacks.ts:311-314), então updated_at fica congelado no valor do INSERT. SCHEMA_CONVENTIONS.md:31-38 exige o trigger em tabela mutável.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6105 · Tabela public.v4_callback_alerts com RLS e policies

- **Tipo:** Segurança/RLS
- **O que os docs afirmam:** Tabela v4_callback_alerts existe em produção com RLS on e 3 policies (snapshot contexto 2026-11-12). OK.
- **Fontes:** `docs/prod-readiness.md:809`
- **O que falta:** Colunas created_at/updated_at mais trigger em public.v4_callback_alerts.
- **Evidência:** tables/public/v4_callback_alerts.md:7 RLS=sim; policies.md:953 UPDATE (ack) e :954 SELECT admin/manager, :955 INSERT só service_role. A tabela é mutável. Colunas de tempo: só fired_at (:22) e acknowledged_at (:23); sem created_at/updated_at. Triggers '_nenhum_' (:76-78).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3028 · Etapa 60 do plano: Unificar semântica de venda ganha

- **Tipo:** Service/lib
- **O que os docs afirmam:** Centralizar completed/won/closed e adaptar KPIs/LTV/Edge/DB. Saída esperada: contrato e fixtures canônicas. Gate: decisão de negócio.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:731-731`
- **O que falta:** função SQL canônica de venda ganha, migrar edges remanescentes para _shared/sale-statuses.ts e fixtures/contract test compartilhados front+edge+DB.
- **Evidência:** Centralização parcial no frontend (WON_SALE_STATUSES, ver F3027), mas sem contrato/fixtures canônicas cross-stack: nenhuma função SQL equivalente, nenhum arquivo de fixtures; Edge functions Deno e a migration 20261013130000_comissao_regras_e_split_sdr.sql:31 continuam com listas próprias hardcoded ('completed','won').| cético: Mais centralizado do que o verificador disse: existe espelho para edge em supabase/functions/_shared/sale-statuses.ts:15-33 (WON/LOST/OPEN + helpers), importado por 15 arquivos. Mas continua incompleto: listas próprias divergentes em supabase/functions/predictive-intelligence/index.ts:191-201 e calibrate-win-probability/index.ts:24 (['completed','won'], sem 'closed'); no banco sync_quote_to_sale_status usa ('won','completed','cancelled'); nenhuma função SQL canônica; único teste src/test/sale-status.test.ts cobre só o front, sem fixtures canônicas nem contrato cro…

### F3943 · scripts/pack-quote-to-sale-artifacts.ts invocado por tests/e2e/helpers/quote-to-sale-failure-reporter.ts

- **Tipo:** Service/lib
- **O que os docs afirmam:** Empacota artefatos de falha do fluxo quote→sale; chamado só pelo reporter Playwright.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:304`
- **O que falta:** Fazer o reporter chamar o script no onEnd em caso de falha, ou corrigir o doc dizendo que a execução é manual.
- **Evidência:** scripts/pack-quote-to-sale-artifacts.ts existe mas nenhum import encontrado (grep)| cético: O script existe (scripts/pack-quote-to-sale-artifacts.ts) e o reporter está registrado em playwright.config.ts:23. Mas o reporter não chama o script: grep -n pack tests/e2e/helpers/quote-to-sale-failure-reporter.ts → 0. O script só aparece como 'legado sem chamador literal', de execução manual, em scripts/automation.config.json:616-621. A afirmação 'invocado pelo reporter' é falsa.

### F3945 · Service/lib verify-quote-to-sale-invariants (2 afirmações nos docs)

- **Tipo:** Service/lib
- **O que os docs afirmam:** Diagnóstico do exit 2.| Script de invariantes quote→sale, auto-pula sem secret (linhas 55-58 do workflow).
- **Fontes:** `docs/estado/PLANO_CI_WORKFLOWS_2026-10-01.md:103`, `docs/estado/12_INFRA_CI_TESTES.md:295`
- **O que falta:** o script existe e está plugado no workflow, mas nunca roda de fato em CI porque pr-preview nunca tem os 4 secrets exigidos (política do próprio AGENTS.md) — continua sem execução real, só sem ser por falta de 'import'.
- **Evidência:** scripts/verify-quote-to-sale-invariants.ts existe mas nenhum import encontrado (grep)| cético: scripts/verify-quote-to-sale-invariants.ts:1-14 existe e documenta as 4 invariantes. .github/workflows/quote-to-sale-e2e.yml:97 invoca `npx tsx scripts/verify-quote-to-sale-invariants.ts` (o script roda via CLI em CI, não via import de módulo — a evidência original 'nenhum import encontrado' é imprecisa nesse ponto, mas a conclusão PARCIAL se mantém). quote-to-sale-e2e.yml:85-96 mostra o guard que seta `n=0` e dá `exit 0` com warning '[...] SKIPPED' quando nenhum secret está configurado; AGENTS.md §8 declara 'Environment pr-preview nunca recebe secrets', e o job usa `environment: pr-preview` (linha 65), então esse check sempre é pulado na prática.

### F6111 · Aprovação automática por desconto/MRR (approval_workflows.min_mrr_threshold, auto_approve_below_discount)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas de auto-aprovação (mig/20260513180157:37) sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:206`
- **O que falta:** Lógica (hook/edge/trigger) que leia os dois limiares e auto-aprove abaixo deles, mais UI para configurá-los.
- **Evidência:** approval_workflows.min_mrr_threshold e auto_approve_below_discount existem no banco (tables/public/approval_workflows.md:31-32), mas grep -rn em src e supabase/functions (fora de types.ts) não encontra nenhuma referência às duas colunas; confirmado por mim que não há lógica de leitura/aprovação automática em nenhum arquivo .ts/.tsx do repositório.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6112 · Coluna quotes.currency (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Falta multi-moeda com câmbio automático.| Não iniciado; colunas multimoeda em quotes sem uso.
- **Fontes:** `docs/GAPS_CLASSE_MUNDIAL.md:109`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:171`
- **O que falta:** Enviar currency no insert do orçamento; criar tabela/câmbio e job de atualização de taxa; aplicar a conversão nos valores.
- **Evidência:** quotes.currency existe com default 'BRL'. Confirmado em src/pages/Orcamentos.tsx: há Select de moeda (linhas ~294-305) e exibição em labels (linhas 461-521), mas handleCreate (linhas 190-211) não inclui 'currency' no payload enviado a createQuote.mutate — apenas client_name, title, description, total_value, external_reference, valid_until, notes, sale_id, created_by, subtotal, discount_amount, discount_percent, items. Nenhuma tabela exchange_rates ou cron de câmbio existe.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6113 · Coluna sales.status (6 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Definir enum/vocabulário canônico e migrar filtros/fixtures/constraint. Saída esperada: testes de cada funil. Gate: decisão de negócio e possível DDL.| Etapa canônica 46 (plano 26/08, matriz de status 30/08, estado 🔶): migrar filtros/fixtures/constraint; testes de cada funil. \| Etapa 46 P: 20261001220100 (deal_status GENERATED); DROP adiado. \| group by status confirma ausência do valor completed filtrado por views/RPCs. \| Enum de status de venda com 9 valores. \| sales.status tem 15 usos fora da constraint em nove funções, incluindo open, closed_won, closed_lost, fechado, Perdido, Vendido, in_progress e negotiating.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:714-714`, `docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:186-186`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:50`, `docs/estado/14_VERIFICACAO_DA_AUDITORIA.md:102`, `docs/FUNCIONALIDADES_SISTEMA.md:109-109`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:244-244`
- **O que falta:** Unificar enum/CHECK canônico; remover deal_status; migrar os filtros das edges (closed_won, fechado) e corrigir mapeamento expired→closed para não contar como vitória.
- **Evidência:** sales_status_check (sales.md:87) lista 11 valores em CHECK, não 9. deal_status continua como coluna GENERATED (sales.md:68) com enum de 6 valores. Confirmado: supabase/functions/analyze-stage-conversion/index.ts:22 usa 'closed_won'; supabase/functions/lead-scoring/index.ts:101 usa 'fechado'; src/hooks/useQuotes.ts:224 mapeia expired→'closed'; src/constants/index.ts:69 define WON_SALE_STATUSES=['completed','won','closed'], ou seja 'closed' conta como venda ganha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6115 · Colunas integralmente nulas em orders: cancellation_reason, notes, user_id

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia orders: cancellation_reason, notes, user_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Produtor de cancellation_reason (fluxo de cancelamento) e de user_id, ou decisão registrada de deprecar.
- **Evidência:** Confirmado em convert_quote_to_order__12ae32cb1ec02d01.sql (linhas ~52-75): o INSERT em public.orders grava order_number, status, subtotal, shipping, total, quote_id, client_id, salesperson_id, notes, metadata — não inclui user_id nem cancellation_reason. cancellation_reason só é lido (src/hooks/orders/useOrderTracking.ts:42,66; supabase/functions/customer-success-360/index.ts:63). Nenhum .update/.insert em 'orders' grava essas colunas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6116 · Colunas integralmente nulas em products: cost_synced_at, default_cost, delete_reason, deleted_at...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia products: cost_synced_at, default_cost, delete_reason, deleted_at, deleted_by. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Produtor para products.cost_synced_at, default_cost e delete_reason, ou decisão de deprecar registrada.
- **Evidência:** Confirmado: deleted_at/deleted_by têm produtor (src/hooks/useProducts.ts:195-201, mutation de soft-delete). default_cost só é lido em supabase/functions/pricing-intelligence/index.ts:263-279 (SELECT/uso em cálculo, nunca gravado). cost_synced_at só aparece em sales (src/services/salesService.ts:34,134,160), não em products. delete_reason: grep em src/supabase/functions retorna apenas src/test/factories.ts:98.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6117 · Colunas integralmente nulas em quote_items: billing_period, product_id

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia quote_items: billing_period, product_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Produtor de quote_items.billing_period ou decisão de deprecar registrada.
- **Evidência:** Confirmado em sync_quote_from_webhook__5c0ece810b481c61.sql:111-128: product_id tem produtor via JOIN/INSERT. billing_period: grep em src, supabase/functions (.ts/.tsx/.sql) fora de types.ts não retorna nenhum resultado.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6119 · Colunas integralmente nulas em quotes: approved_at, contract_end_date, contract_start_date, external_reference...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia quotes: approved_at, contract_end_date, contract_start_date, external_reference, external_seller_id, notes, pdf_url, rejected_at, rejection_reason, sent_at, subscription_type. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Gravar subscription_type no insert; produtor de contract_start_date/contract_end_date em quotes, ou decisão de deprecar.
- **Evidência:** Confirmado: sent_at/approved_at/rejected_at/rejection_reason têm produtor (src/hooks/useQuotes.ts:202-207); external_reference/notes (Orcamentos.tsx handleCreate); external_seller_id/pdf_url (edge functions). contract_start_date/contract_end_date: grep retorna só src/test/factories.ts:129-130; a única referência real a 'contract_end_date' em src/pages/ClientHealthScore.tsx:362 é da tabela client_renewals, não de quotes. subscription_type tem Select na UI (Orcamentos.tsx:308-321) mas handleCreate (linhas 190-211) não o envia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6120 · Colunas integralmente nulas em sales: account_id, approved_at, approved_by, buyer_persona_id...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia sales: account_id, approved_at, approved_by, buyer_persona_id, campaign_id, churn_reason, churned_at, cnae_code, contract_renewal_date, cost_center_id, external_seller_id, lost_reason, loss_reason_id, municipality_code, payment_method, product, proposal_probability, proposal_template_id, quote_id, receipt_url, referral_code, won_reason. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Produtor ou decisão registrada (manter/deprecar) para as ~15 colunas de sales sem nenhuma referência no código.
- **Evidência:** Confirmado por grep individual de cada uma das 15 colunas citadas (buyer_persona_id, campaign_id, churn_reason, churned_at, cnae_code, contract_renewal_date, cost_center_id, loss_reason_id, municipality_code, payment_method, proposal_probability, proposal_template_id, receipt_url, referral_code, won_reason) em src e supabase/functions, fora de types.ts/factories/testes: zero resultados em todas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6121 · Colunas integralmente nulas em stock_movements: performed_by, reference_id

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia stock_movements: performed_by, reference_id. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Preencher performed_by (auth.uid) e reference_id nos inserts manuais, ou ligar handle_stock_on_sale a um trigger real.
- **Evidência:** Confirmado em handle_stock_management__12ae32cb1ec02d01.sql (função real ligada ao trigger tr_handle_stock_on_sale, triggers.md:264): o corpo só faz UPDATE em public.products (stock_quantity/sales_count), nunca insere em stock_movements. A função handle_stock_on_sale, que grava reference_id, existe mas não está ligada a nenhum trigger. Inserts manuais em src/hooks/useInventory.ts:72-76 e src/hooks/useDemandForecast.ts:184-189 não incluem performed_by nem reference_id.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6122 · Colunas integralmente nulas em suppliers: address, cnpj, delete_reason, deleted_at...

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas totalmente nulas na tabela não vazia suppliers: address, cnpj, delete_reason, deleted_at, deleted_by, notes, phone. Sinal de contrato não exercitado (fluxo sem produtor), não prova de lixo.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:775-821`
- **O que falta:** Campos address, notes e delete_reason no formulário/mutation de fornecedor, ou decisão de deprecar.
- **Evidência:** Confirmado em src/hooks/suppliers/useSupplierMutations.ts:11-23: createSupplier aceita cnpj; deleted_at/deleted_by são gravados em soft-delete (linhas ~67-68, não lidas integralmente mas presentes). address, notes e delete_reason aparecem só no type (src/hooks/suppliers/types.ts:7,16-17); grep em src/pages/Fornecedores.tsx e src/components/fornecedores não retorna nada para address/delete_reason.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6127 · Máquina de status do orçamento: draft→sent→approved/rejected/expired

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Status do orçamento segue Rascunho → Enviado → Aprovado / Rejeitado / Expirado (draft, sent, approved, rejected, expired).
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:666-670,688`
- **O que falta:** CHECK em quotes.status com os valores válidos; incluir check-quote-expiration na allowlist de deploy; corrigir o mapeamento expired→closed para não contar como vitória.
- **Evidência:** Confirmado: não há CHECK constraint em quotes.status (seção Constraints de quotes.md só lista as de subtotal/total_value) nem trigger de transição de status em quotes. O cron check-quote-expiration-daily (cron.md:43) chama a edge check-quote-expiration, que não aparece na allowlist ACTIVE do .github/workflows/deploy.yml (lista de 100 funções) — logo não é deployada. src/hooks/useQuotes.ts:224 mapeia expired→'closed', que src/constants/index.ts:69 trata como WON_SALE_STATUS (venda ganha).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6128 · Multimoeda/faturamento/contrato recorrente em cotações (quotes.exchange_rate, billing_status, contract_start_date)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas planejadas na cotação sem nenhum uso em código ou SQL vivo (types.ts:14001).
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:204`
- **O que falta:** UI e edge functions que gravem e apliquem exchange_rate, billing_status e contract_start_date de fato.
- **Evidência:** Colunas exchange_rate, billing_status, contract_start_date existem em quotes (quotes.md:52-56). Confirmado: grep por esses três nomes em src e supabase/functions retorna apenas src/test/factories.ts:124,130,137 — nenhuma UI, hook ou edge function real as lê ou grava.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6131 · Receita recorrente (MRR) em itens de cotação (quote_items.is_recurring, billing_period)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Colunas de recorrência nunca implementadas.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:205`
- **O que falta:** Formulário de item com campos de recorrência/período e cálculo de MRR em relatórios usando essas colunas.
- **Evidência:** quote_items.is_recurring e billing_period existem no schema. Confirmado: grep por 'is_recurring' e 'billing_period' em src, supabase/functions (.ts/.tsx/.sql) fora de types.ts retorna zero resultados — nenhum formulário grava recorrência, nenhum relatório calcula MRR a partir dessas colunas.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3030 · Split de comissão do SDR em uso

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Split de comissão do SDR existe só como coluna sem uso; dinheiro em 4 precisões na cadeia venda→pedido→comissão.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/README.md:180`
- **O que falta:** padronizar escala numérica na cadeia venda→pedido→comissão e remover ou passar a usar commissions.sdr_commission_amount.
- **Evidência:** Migration 20261013130000 l.77-98 cria linha de comissão separada para o SDR (sale_id, NEW.sdr_id) com regra e cálculo próprios quando há ativação — split está em uso, não é coluna morta (doc-fonte é anterior à migration de 13/10). Precisão numérica ainda inconsistente: quotes.total_value numeric sem escala, sales.amount/commissions numeric(12,2), commissions.sdr_commission_amount numeric sem escala, margin_amount numeric(14,2).| cético: Split ocorre por linha separada (handle_sale_commissions__12ae32cb1ec02d01.sql:64-85, sales.sdr_id preenchido por CreateSaleDialog.tsx:104), mas a coluna commissions.sdr_commission_amount (commissions.md:34, numeric sem escala) segue morta: grep -rn 'sdr_commission_amount' src supabase/functions (sem types.ts) → só src/test/factories.ts:206; nenhuma função no banco a referencia. Precisão ainda mista: base_amount/commission_amount numeric(12,2) (commissio…

### F6132 · Split de comissão SDR/closer (commissions.sdr_commission_amount)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Coluna (mig/20260517132342:5) sem uso.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:210`
- **O que falta:** Preencher commissions.sdr_commission_amount (ou deprecá-la formalmente) e exibir o split SDR/closer na UI de comissões.
- **Evidência:** Confirmado em handle_sale_commissions__12ae32cb1ec02d01.sql: o split SDR/closer é implementado como duas linhas separadas em public.commissions (INSERT do closer e INSERT do SDR, cada um especificando sale_id, salesperson_id, rule_id, base_amount, percentage, commission_amount, status, is_first_sale) — nenhum dos dois INSERTs preenche a coluna sdr_commission_amount. grep por 'sdr_commission_amount' em src/supabase/functions retorna só src/test/factories.ts:206.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6134 · Status individual por signatário

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Cada signatário tem status próprio.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:246-246`
- **O que falta:** Integração real de assinatura que atualize document_signers.status e signed_at.
- **Evidência:** Confirmado: document_signers.status é exibido na UI (AssinaturaDigital.tsx). Em src/hooks/useDigitalSignatures.ts:136-138, updateSignerStatus é mutationFn que apenas 'throw new Error(DIGITAL_SIGNATURE_INTEGRATION_MESSAGE)' (mensagem definida na linha 35-36: 'indisponíveis até que uma integração de assinatura seja configurada e validada'). Nenhum código atualiza status/signed_at de fato — status nunca sai de 'pending'.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6136 · Tabela digital_signatures (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** digital_signatures (title, description, status, file_url, created_by, signed_at, expires_at) → document_signers (name, email, status, sign_order, signed_at).| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Documentos para assinatura com campos citados, criado por vendedor específico. \| Doc lista a tabela `digital_signatures` (assinaturas digitais) com RLS: Auth read/insert/update, admin delete.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:836-845,1052-1053`, `docs/estado/11_DADOS_BANCO.md:178-178`, `docs/FUNCIONALIDADES_SISTEMA.md:319-319; docs/FUNCIONALIDADES_SISTEMA.md:322-322`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`
- **O que falta:** Upload de arquivo para um bucket dedicado, gravação de file_url e integração real de envio para assinatura externa.
- **Evidência:** Tabela, RLS (4 policies) e rota /assinatura-digital existem. Confirmado em src/hooks/useDigitalSignatures.ts:65-83: createDocument insere apenas title, description, status:'draft', created_by — sem file_url. sendForSignature (linhas ~123-125) é 'throw new Error(DIGITAL_SIGNATURE_INTEGRATION_MESSAGE)', um stub fixo. storage.md confirma que não existe bucket para assinatura (apenas avatars, call-recordings, quote-pdfs, report-exports, report-snapshots, winloss-reports).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6137 · Tabela document_signers (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).| Ordem de assinatura entre signatários. \| Signatários com ordem de assinatura e status por signatário. \| Doc lista a tabela `document_signers` (signatários) com RLS: Auth read/insert/update, admin delete.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:178-178`, `docs/FUNCIONALIDADES_COMPLETAS.md:245-245`, `docs/FUNCIONALIDADES_SISTEMA.md:320-321`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`
- **O que falta:** Ação real de assinatura que atualize status e signed_at respeitando sign_order; se necessário, adicionar updated_at com trigger.
- **Evidência:** Tabela com RLS e 4 policies confirmada. sign_order é gravado em createDocument (useDigitalSignatures.ts: signersToInsert com sign_order: index+1). updateSignerStatus (linhas 136-138) é stub que só lança erro, não atualiza status/signed_at. document_signers.md:90-92 confirma seção Triggers = '_nenhum_' (sem coluna updated_at acionada por trigger).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6138 · Tabela orders (4 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Resolver auth_users_view e orders→profiles, regenerar tipos e remover casts de bypass. Saída esperada: testes de Configurações e histórico. Gate: possível DDL.| Nunca deve haver order_number duplicado; se houver, mesclar order_items e investigar bypass do lock advisory. \| orders.quote_id não deve repetir. \| Censo count(*) real em 2026-08-16: 267 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-26_PLANO_100_ETAPAS.md:727-727`, `docs/RUNBOOK.md:319-326`, `docs/RUNBOOK.md:338-345`, `docs/estado/11_DADOS_BANCO.md:77-77`
- **O que falta:** Criar auth_users_view ou trocar FollowUpTerritoryRules.tsx:61/83 para profiles e remover o cast da linha 29; decidir FK orders→profiles; regenerar types.ts; registrar que o lock advisory foi substituído por FOR UPDATE + sequence.
- **Evidência:** orders existe com RLS/4 policies (tables.md:224), UNIQUE orders_order_number_key (tables/public/orders.md:42,66) e índice único parcial ux_orders_quote_id (orders.md:68). Porém auth_users_view não existe no banco nem em types.ts (grep -rln auth_users_view supabase/*.md e types.ts → 0) e o código a consulta via cast de bypass: src/components/settings/FollowUpTerritoryRules.tsx:29,61,83. FKs de orders só para clients/quotes/salespeople (orders.md:41,44,45), sem orders→profiles. fn_convert_quote_to_sale usa FOR UPDATE (linhas 25,83) + nextval orders_conversion_seq (linha 104), sem pg_advisory_xact_lock (grep -i advisory → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6139 · Tabela price_alerts (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Alertas de preço por produto/fornecedor com flag is_read.| Doc lista a tabela `price_alerts` (alertas de preço) com RLS: RLS habilitada (política não detalhada). \| Censo count(*) real em 2026-08-16: 18 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/DOCUMENTACAO_SISTEMA.md:796-799,1075`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`, `docs/estado/11_DADOS_BANCO.md:101-101`
- **O que falta:** Corrigir check_price_threats para as colunas reais de price_alerts (sem message, com new_price); adicionar updated_at + trigger.
- **Evidência:** Gerador 1 ok: trigger trigger_record_price_history em supplier_products (triggers.md:344) → record_price_history insere em price_alerts com colunas reais; UI lê em src/hooks/usePriceHistory.ts:69,90,103 (PriceEvolution AppRoutes.tsx:755, ComparadorPrecos :427). Gerador 2 quebrado: check_price_threats (trigger on_competitor_price_update, triggers.md:105) insere coluna `message` inexistente e omite new_price NOT NULL (tables/public/price_alerts.md:19-27) → INSERT em competitors_pricing falha; pricing-intelligence está na allowlist (deploy.yml:144). Sem coluna updated_at em price_alerts.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6140 · Tabela price_protection_rules (5 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Doc pede verificar se price_protection_rules e pricing_rules são redundantes com as regras CPQ antes de drop.| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: precificação; verificar redundância vs regras CPQ. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3). \| Quatro tabelas comerciais só são tocadas por SQL interno; sem leitor no app. \| Classificado MORTO: `price_protection_rules` (0 linhas) só em `types.ts:11796`, sem consumidor.
- **Fontes:** `docs/DEAD_TABLES.md:38-39`, `docs/DEAD_TABLES.md:38`, `docs/estado/11_DADOS_BANCO.md:194-194`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:69`, `docs/estado/07_DOMINIO_WINLOSS_COMPETITIVE.md:226`
- **O que falta:** Decidir: criar produtor (UI de regras) e usar a regra em check_price_threats, ou aplicar migration drop_dead_price_protection_rules com snapshot _tomb_ e atualizar DEAD_TABLES.md.
- **Evidência:** Tabela existe (tables.md:248), 0 linhas (stats.md:384). Sem leitor/escritor no app: grep -rnw price_protection_rules src supabase/functions (sem types.ts) → 0. Único uso SQL: check_price_threats lê min_margin_pct em v_min_margin e nunca usa o valor. Listada como candidata a drop em docs/DEAD_TABLES.md:38; ls supabase/migrations| grep -i 'drop_dead\|tomb' → 0. Remoção não executada, então não é REMOVIDO_INTENCIONALMENTE.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6141 · Tabela pricing_rules (8 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| O dicionário lista a coluna `tier_pricing` (tipo "product_id UUID") em `pricing_rules`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "product_id UUID" não é tipo SQL). \| pricing_rules e price_protection_rules não têm produtor nem leitor. \| NÃO VERIFICADO (não reexaminado). \| Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: precificação; idem. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenh…
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/DATA_DICTIONARY.md:4322`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/B_funcionalidades_docs.md:32`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/C_estado_runbooks.md:200`, `docs/DEAD_TABLES.md:39`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:44` e mais 2
- **O que falta:** Produtor (UI) e leitor (cálculo de preço) ou migration drop_dead_pricing_rules + _tomb_ + doc; corrigir o dicionário (tier_pricing não existe).
- **Evidência:** Tabela existe (tables.md:249), 0 linhas (stats.md:385). grep -rnw pricing_rules src supabase/functions (sem types.ts) → 0; grep -rlw pricing_rules nas functions SQL do snapshot → 0; triggers.md/cron.md/views.md → 0. Candidata a drop em docs/DEAD_TABLES.md:39; nenhuma migration drop_dead_* no repo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6142 · Tabela product_stock_log (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Remoção planejada (lista A — zero referência em código e zero escritor SQL interno). Origem/nota do doc: estoque; verificar redundância vs stock_movements. Estado real 2026-11-20: tabela ainda existe no banco com 0 linhas (stats.md); nenhuma migration drop_dead_* no repo.| O doc lista product_stock_log entre as 36 tabelas sem nenhum uso (código, edge, SQL vivo, view ou cron). Redundante com stock_movements; trigger fn handle_stock_on_sale nunca anexada. \| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DEAD_TABLES.md:40`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:45`, `docs/estado/11_DADOS_BANCO.md:195-195`
- **O que falta:** Registrar decisão de redundância vs stock_movements e aplicar migration drop_dead_product_stock_log com _tomb_, ou dar escritor real.
- **Evidência:** Tabela existe (tables.md:251), 0 linhas (stats.md:386). grep -rnw product_stock_log src supabase/functions (sem types.ts) → 0; functions SQL do snapshot → 0; triggers/cron/views → 0. Candidata a drop em docs/DEAD_TABLES.md:40 (redundância vs stock_movements); nenhuma migration drop_dead_* no repo.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6148 · Tabela public.product_usage criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:195-195`
- **O que falta:** Produtor que grave product_usage (edge/trigger/cron ligado a fluxo) ou decisão de remoção.
- **Evidência:** Tabela existe (tables.md:252), 0 linhas (stats.md:387). Só leitor: src/pages/ClientHealthScore.tsx:449. Nenhum escritor: grep -rnw product_usage src supabase/functions → só essa leitura; functions SQL, triggers.md e cron.md → 0. Tela sempre vazia.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6149 · Tabela public.product_usage_summary populada (100 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Censo count(*) real em 2026-08-16: 100 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:89-89`
- **O que falta:** Job/trigger com cron que agregue uso real em product_usage_summary, ou trocar os leitores por fonte real.
- **Evidência:** Tabela existe (tables.md:254), ~100 linhas (stats.md:114). Só leitores: supabase/functions/customer-success-360/index.ts:58, expansion-detector/index.ts:124 (ambas na allowlist) e private.compute_customer_health_v2 (SELECT, linha 41). Nenhum escritor: grep -rniE '(insert into\|update\|upsert).{0,20}product_usage_summary' src supabase/functions e functions SQL → 0; triggers/cron → 0. As 100 linhas são estáticas (seed, doc 11_DADOS_BANCO.md:89).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6151 · Tabela public.supplier_order_items criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:209-209`
- **O que falta:** Fluxo de criação de pedido a fornecedor (UI + mutation) que grave supplier_order_items, ou remoção.
- **Evidência:** Tabela existe (tables.md:349), 0 linhas (stats.md:401). Único uso: leitura em src/hooks/bi/useBITopClients.ts:55. Nenhum escritor em src, supabase/functions, functions SQL, triggers ou cron (grep -rnw supplier_order_items → só useBITopClients).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6152 · Tabela public.supplier_orders criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:209-209`
- **O que falta:** UI/mutation para criar e atualizar pedidos a fornecedor, ou remoção da tabela e da leitura no BI.
- **Evidência:** Tabela existe (tables.md:350), 0 linhas (stats.md:326). Único uso: leitura em src/hooks/bi/useBITopClients.ts:54. Triggers só de updated_at (triggers.md:341-342). Nenhum escritor em src, supabase/functions, functions SQL ou cron.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6153 · Tabela public.supplier_risk_assessments criada e vazia (0 linhas)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/estado/11_DADOS_BANCO.md:210-210`
- **O que falta:** Botão/formulário em Fornecedores que chame createRiskAssessment, ou cálculo automático por edge/cron.
- **Evidência:** Tabela existe (tables.md:352), 0 linhas (stats.md:402). Mutation createRiskAssessment existe (src/hooks/suppliers/useSupplierMutations.ts:158, insert :178, export :211), mas grep -rn createRiskAssessment src → só essas 2 linhas: nenhum componente chama. Leitura em useSupplierQueries.ts:43. Nenhum escritor SQL/cron.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6155 · Tabela quote_items (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Uma das 110/432 tabelas de public sem `.from()` em src/ (comm -13). Pode ser escrita só por edge function/trigger; não prova código morto.| O dicionário lista a coluna `annual` (tipo "created_at TIMESTAMP WITH TIME ZONE") em `quote_items`; não existe no banco. Provável artefato do parser do gerador (CHECK/constraint ou enum interpretado como coluna — tipo "created_at TIMESTAMP WITH TIME ZONE" não é tipo SQL). \| Censo count(*) real em 2026-08-16: 900 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100.
- **Fontes:** `docs/estado/09_HOOKS_SERVICES.md:321-336`, `docs/DATA_DICTIONARY.md:4654`, `docs/estado/11_DADOS_BANCO.md:65-65`
- **O que falta:** Escritor vivo em produção (deployar receive-quote-webhook ou mover a escrita para receive-quote-sync) e remover `annual` do dicionário.
- **Evidência:** Tabela com RLS/4 policies (tables.md:267), ~1.1k linhas (stats.md:44). Único INSERT SQL: sync_quote_from_webhook (linha 111), chamado por supabase/functions/receive-quote-webhook/index.ts, que está FORA da allowlist de .github/workflows/deploy.yml:144 (grep -x → 0; receive-quote-sync = 1). Nenhum .from('quote_items') em src. Coluna `annual` não existe (tables/public/quote_items.md: grep annual → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6157 · Tabela quote_sync_logs (2 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** O dicionário lista a coluna `payload` JSONB em `quote_sync_logs`; não existe no snapshot real (tables/public/quote_sync_logs.md). Pode ter sido renomeada/dropada por migration posterior não refletida pelo gerador.| Tabela existe em produção com RLS, policies e índices e nenhum registro — indício de feature dormente (doc 11 §1.3).
- **Fontes:** `docs/DATA_DICTIONARY.md:4690`, `docs/estado/11_DADOS_BANCO.md:197-197`
- **O que falta:** Incluir receive-quote-webhook na allowlist ou apontar o painel para outra fonte de log; corrigir o dicionário (payload).
- **Evidência:** Tabela existe (tables.md:269), 0 linhas (stats.md:211). Escritor único supabase/functions/receive-quote-webhook/index.ts:153,300,323, fora da allowlist deploy.yml:144. Leitor src/components/admin/QuoteSyncLogsPanel.tsx:15 montado em src/pages/AdminDashboard.tsx:182 (sempre vazio). Coluna payload não existe (grep payload tables/public/quote_sync_logs.md → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6158 · Tabela quotes_inbound (9 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Ingestão de orçamentos externos chega em quotes_inbound (últ. 2026-07-19), quote_sync_logs=0; consumidor pode estar em bitrix/ ou páginas admin. (ver também docs/estado/02_DOMINIO_CRM_PIPELINE.md linhas 241-243)| Ingestão de orçamentos externos. UI: — (sem UI no escopo). Hook/Service: —. Tabela/Function: quotes_inbound. Linhas no banco: 154 (últ. 2026-07-19). O que falta: Dados chegam, mas quote_sync_logs = 0 e não há tela dedicada nos diretórios auditados \| Fila canônica do handoff (onda 3): Investigar diferença 155→154 em quotes_inbound. Todas as etapas começam pendentes; 0 de 100 executadas na data do handoff. Gate(s) conforme §13. \| Fila canônica do handoff (onda 5): Decidir índice pa…
- **Fontes:** `docs/estado/02_DOMINIO_CRM_PIPELINE.md:55-55`, `docs/estado/02_DOMINIO_CRM_PIPELINE.md:49-49`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:308-308`, `docs/handoff/HANDOFF_CLINE_EXECUCAO_PLANO_100_ETAPAS_2026-08-30.md:341-341`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:357-359`, `docs/auditoria/AUDITORIA_EXAUSTIVA_2026-08-30_ATUALIZACAO_PLANO_100_ETAPAS.md:674-674` e mais 3
- **O que falta:** Resolver fluxo quote_sync_logs, versionar decisão índice parcial vs global, registrar a investigação 155→154 e pôr /admin/quote-sync-inbound no menu admin.
- **Evidência:** Núcleo existe: tabela com RLS (tables.md:271), ~150 linhas (stats.md:45), escritor receive-quote-sync/index.ts:371-389 (upsert, na allowlist deploy.yml:144), tela AdminQuoteSyncInboundPage em /admin/quote-sync-inbound (AppRoutes.tsx:981-984). Pendências declaradas seguem abertas: quote_sync_logs = 0 (stats.md:211, escritor fora do deploy), idx_quotes_inbound_source_status global sem decisão versionada (tables/public/quotes_inbound.md:61), página fora do menu (grep quote-sync sidebarMenuData.ts → 0).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6160 · Tabela supplier_products (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Entidades vinculadas ao fornecedor.| Censo count(*) real em 2026-08-16: 41 linhas. Doc nota assinatura de seed sintético nos blocos 900/600/500/100. \| Doc lista a tabela `supplier_products` (produtos de fornecedores) com RLS: RLS habilitada (política não detalhada).
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:482-482`, `docs/estado/11_DADOS_BANCO.md:94-94`, `docs/DOCUMENTACAO_SISTEMA.md:1026-1083`
- **O que falta:** Criar supplier_ratings (ou tirá-la do doc) e fluxo de escrita para supplier_orders.
- **Evidência:** supplier_products completo: RLS/4 policies (tables.md:351), updated_at com triggers (tables/public/supplier_products.md:28,105,107), CRUD em src/hooks/suppliers/useSupplierMutations.ts:89,116,138, tela ComparadorPrecos (AppRoutes.tsx:427). Mas o critério 'três tabelas existem e a UI as usa' falha: supplier_ratings não existe (grep supplier_ratings tables.md e src → 0) e supplier_orders não tem escritor (só leitura em useBITopClients.ts:54).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6162 · Tabela v_quote_to_sale_invariants (3 afirmações nos docs)

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** View expõe duplicate_order_numbers, orphan_sales, quotes_with_multiple_orders, orders_conversion_seq_last, max_orc_suffix, sequence_gap, all_ok.| count(*) real em 2026-08-16: 1 linhas. \| View de invariantes contínuas (duplicatas, órfãos, gap de sequence) com all_ok=true em produção.
- **Fontes:** `docs/reports/QUOTE_TO_SALE_QA_REPORT.md:32-42`, `docs/estado/11_DADOS_BANCO.md:262-262`, `docs/reports/BACKEND_DEEP_AUDIT_2026-07-11.md:118-118`
- **O que falta:** Consumidor contínuo da view: cron/alerta lendo all_ok, card admin, ou o script de invariantes consultar a view.
- **Evidência:** View existe com security_invoker=true (views.md:1221-1227), colunas duplicate_order_numbers…all_ok, sequence orders_conversion_seq (sequences.md:6). Nenhum consumidor: grep -rln v_quote_to_sale_invariants src supabase/functions tests e2e scripts .github → só types.ts; cron.md e functions SQL → 0. O script scripts/verify-quote-to-sale-invariants.ts (rodado em quote-to-sale-e2e.yml:97) consulta orders/sales/quotes direto (linhas 49,77,85), não a view.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3953 · Thresholds de aprovação por valor/desconto

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Limites que acionam aprovação.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:255-255`
- **O que falta:** colunas e UI de configuração existem com CRUD real, mas nenhuma RPC/trigger avalia threshold_amount/auto_approve_below/threshold_percentage ao criar uma approval_request de fato — é configuração administrativa sem engine de avaliação automática.
- **Evidência:** tables/public/approval_workflows.md:21-23,28 lista threshold_amount, threshold_percentage e auto_approve_below (numeric), com CRUD real em src/pages/ApprovalWorkflowsPage.tsx e src/hooks/admin/useApprovalWorkflows.ts. Confirmei: grep -rn 'threshold_amount\|auto_approve_below\|threshold_percentage' supabase/functions supabase/migrations → só 2 ocorrências, ambas DDL (CREATE/ALTER TABLE). triggers.md:32-33 e functions.md:246/384 mostram que os únicos triggers em approval_workflows são os genéricos de updated_at; não há RPC/trigger que avalie esses campos.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3954 · Vinculação deal → cliente + vendedor + produtos

- **Tipo:** Tabela/view/coluna
- **O que os docs afirmam:** Deal referencia cliente, vendedor e itens de produto.
- **Fontes:** `docs/FUNCIONALIDADES_COMPLETAS.md:121-121`
- **O que falta:** vinculação cliente+vendedor funciona ponta a ponta (via tabela sales); falta suporte a múltiplos produtos por venda/deal (sem deal_products/deal_items — só 1 produto por registro de sales).
- **Evidência:** tables/public/sales.md confirma client_id e salesperson_id como FKs reais (sales_client_id_fkey → clients, sales_salesperson_id_fkey → salespeople). Uso real em src/components/sales/CreateSaleDialog.tsx (schema zod, defaultValues, onSubmit e form field usando client_id). Confirmei que não existe deal_products nem deal_items em tables/public/ (só deal_committee_coverage, deal_stakeholders, deal_velocity__, deal_stage__, deal_health_*, deal_outcomes, deal_probability_scores, deal_risk_signals, deal_chat_history). sales.md mostra apenas product_id/product_name singulares por linha.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3955 · Concorrência segura: dedupe webhooks, transition_expected_version, specs quote-to-sale

- **Tipo:** Teste
- **O que os docs afirmam:** Etapa 77 P: 20260827000001, 20261002010100, 6 specs E2E; faltam cadências/workflows.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/A_planos_execucao.md:78`
- **O que falta:** migrations e specs de concorrência existem (mais numerosos que o citado), mas continuam sem executar de fato em CI por falta de secrets no environment pr-preview, que por política nunca os recebe.
- **Evidência:** Confirmei `ls supabase/migrations| grep 202610020` → 20261002010100_transition_expected_version.sql, cujo corpo implementa p_expected_version/optimistic_lock_conflict em transition_sale_status. 20260827000001_harden_webhooks_portfolio_and_idempotency.sql também existe. `ls tests/e2e \| grep -i quote-to-sale` → 23 specs, incluindo quote-to-sale-concurrent.spec.ts, -concurrent-won.spec.ts, -concurrent-x5.spec.ts, -race-trigger-vs-rpc.spec.ts, -race-approved-plus-ui.spec.ts. Porém .github/workflows/quote-to-sale-e2e.yml:106 usa environment: pr-preview e o passo de validação (118-131) pula o job quando nenhum secret está configurado; AGENTS.md §8 e .github/ENVIRONMENTS.md confirmam que pr-preview nunca recebe secrets — logo o job não roda de fato em CI.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F3034 · E2E jornada de venda do lead ao fechamento

- **Tipo:** Teste
- **O que os docs afirmam:** Jornada de venda validada do lead ao fechamento com persistência de estado.
- **Fontes:** `docs/reports/STRESS_TEST_REPORT.md:9-9`
- **O que falta:** Spec E2E único que crie lead, converta em deal no pipeline, gere orçamento e feche a venda, verificando persistência de estado entre etapas (ex.: tests/e2e/lead-to-sale-journey.spec.ts) e rodando no CI.
- **Evidência:** Não há spec da jornada completa lead→fechamento: grep -rli 'lead' tests/e2e → só pages-admin-config.spec.ts, pages-reports-hubs.spec.ts, rls-scope-salesperson.spec.ts e README.md (navegação/RLS, nenhum cria lead). Existem specs que cobrem segmentos: tests/e2e/pipeline-flows.spec.ts:17-78 (board /pipeline e painéis Risco/SLA/Inativos, só UI) e tests/e2e/quote-to-sale-won-path.spec.ts:25-77 (orçamento→venda won via RPC). O relatório-fonte docs/reports/STRESS_TEST_REPORT.md:9 é narrativo e não cita nenhum arquivo de teste.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Não implementado.

### F6166 · Spec E2E quote-to-sale-race-trigger-vs-rpc.spec.ts

- **Tipo:** Teste
- **O que os docs afirmam:** Cenário de concorrência trigger × RPC coberto por spec e simulação psql (/tmp/ex5.sql, 100 conversões).
- **Fontes:** `docs/RUNBOOK.md:275-288`
- **O que falta:** Asserts de avanço de orders_conversion_seq e de audit_logs = sales no spec; versionar a simulação de 100 conversões.
- **Evidência:** Spec existe (tests/e2e/quote-to-sale-race-trigger-vs-rpc.spec.ts, 111 linhas, 1 teste na :59) e valida 1 order por quote (:88), status converted/sale_id (:96-97), 1 venda (:103), order_number único (:109). Não valida avanço da sequence nem audit_logs = sales (grep 'seq\|audit' no spec → 0). A simulação /tmp/ex5.sql (docs/RUNBOOK.md:283) não está versionada (supabase/tests só tem quote-to-sale-stress.sql).
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6169 · Teste quote-to-sale-api-forbidden.spec.ts (2 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** quote-to-sale-api-forbidden.spec.ts:46,84; quote-to-sale-forbidden.spec.ts:47,74; quote-to-sale-error-payload-ui.spec.ts:111,127; quote-to-sale-backfill.spec.ts:44 contêm test.skip(true) dentro de branch.| 8 test.skip(true, ...) em quote-to-sale-api-forbidden.spec.ts:56,95, quote-to-sale-forbidden.spec.ts:57,86, quote-to-sale-error-payload-ui.spec.ts:132,151, quote-to-sale-seq-no-advance.spec.ts:114, quote-to-sale-backfill.spec.ts:54: a conta de CI é privilegiada e a negação de acesso nunca é testada.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:197`, `docs/auditoria/funcionalidades-pendentes-2026-10-12/G_infra_ci_integracoes.md:81`
- **O que falta:** Uma conta E2E de vendedor sem privilégio (secret e sessão no global-setup), e trocar os test.skip(true) condicionais por asserts. Assim [FORBIDDEN], o backfill não-admin e o seq-no-advance passam a rodar de fato no CI.
- **Evidência:** Os specs existem, mas todo cenário de negação de acesso termina em skip condicional: tests/e2e/quote-to-sale-api-forbidden.spec.ts:56,95 (linhas 94-96: `if (status === 200) { test.skip(true, 'Sessão E2E tem bypass de ownership...') }`); quote-to-sale-forbidden.spec.ts:57,86; quote-to-sale-error-payload-ui.spec.ts:132,151; quote-to-sale-seq-no-advance.spec.ts:101,114; quote-to-sale-backfill.spec.ts:54 ('Usuário E2E não é admin.'). O CI só passa uma conta: .github/workflows/quote-to-sale-e2e.yml:82,124,150 (E2E_TEST_EMAIL/E2E_TEST_PASSWORD). Não há conta de vendedor: grep -rnE "SALESPERSON\|E2E_SELLER\|E2E_VENDEDOR" .github/workflows tests/e2e → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F6171 · Teste quote-to-sale.spec.ts (3 afirmações nos docs)

- **Tipo:** Teste
- **O que os docs afirmam:** 27 dos 37 specs abrem com test.skip(!HAS_AUTH, …): todos tests/e2e/quote-to-sale-*, pipeline-flows, auth-logout, sales-markup-rls-salesperson.| Spec #21 principal: happy path completo. \| tests/e2e/quote-to-sale.spec.ts valida quotes.status='converted' e sale_id, mas nunca sales.status.
- **Fontes:** `docs/estado/12_INFRA_CI_TESTES.md:85,194`, `docs/reports/QUOTE_TO_SALE_QA_REPORT.md:81-81`, `docs/auditoria/RELATORIO_FALHAS.md:213-216`
- **O que falta:** Adicionar expect sobre sales.status (ex.: 'won') após a conversão em tests/e2e/quote-to-sale.spec.ts, depois da linha 121. A execução real no CI depende dos secrets E2E (NAO VERIFICADO).
- **Evidência:** tests/e2e/quote-to-sale.spec.ts:27 abre com test.skip(!HAS_AUTH), e HAS_AUTH vem de tests/e2e/helpers/auth.ts:32. 36 de 48 specs têm o mesmo skip (grep -ln "test.skip(!HAS_AUTH" tests/e2e/_.spec.ts| wc -l → 36). O workflow de PR fornece credenciais: .github/workflows/quote-to-sale-e2e.yml:12,124,150. O spec confere quotes.status='converted' e sale_id (linhas 114-115) e só conta as vendas (linhas 117-121, select('_',{count,head:true})), sem assert sobre sales.status: grep -n "won" tests/e2e/quote-to-sale.spec.ts → 0 resultados.
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3059 · Testes Vitest de useSalesData, useProductRecommendations, useDashboardKPIs

- **Tipo:** Teste
- **O que os docs afirmam:** Vitest cobre hooks useSalesData, useProductRecommendations, useDashboardKPIs.
- **Fontes:** `docs/reports/QA_ONDA_L_FINAL.md:31-32`
- **O que falta:** Testes diretos de src/hooks/sales/useSalesData.ts e src/hooks/dashboard/useDashboardKPIs.ts.
- **Evidência:** useProductRecommendations testado de fato: src/hooks/useProductRecommendations.test.tsx:76,91 (renderHook do hook real). useDashboardKPIs NÃO tem teste próprio: src/hooks/dashboard/**tests**/useDashboardKPIs.contract.test.ts:1-30 testa só o contrato da RPC get_dashboard_kpis (sem importar o hook); o teste que importa um hook de dashboard é useDashboardKPIsPeriod.test.tsx:4, hook distinto. useSalesData NÃO tem teste próprio: ausente busca por tests em src/hooks/sales/; único hit é src/components/tasks/CreateTaskDialog.test.tsx:19, que apenas faz vi.mock('@/hooks/sales/useSalesData', ...) (mocka, não testa).| cético: src/hooks/useProductRecommendations.test.tsx existe. src/hooks/dashboard/**tests**/useDashboardKPIs.contract.test.ts só mocka supabase.rpc e importa o client (:46,70,97), nunca importa o hook useDashboardKPIs; useDashboardKPIsPeriod.test.tsx:4 testa outro hook. useSalesData: …

### F3067 · Regras de comissão: especificidade do vendedor vence a global

- **Tipo:** Trigger
- **O que os docs afirmam:** OR salesperson_id IS NULL + ORDER BY priority DESC sem critério de especificidade/tie-break.
- **Fontes:** `docs/auditoria/RELATORIO_FALHAS.md:690-693`
- **O que falta:** Nova migration redefinindo private.handle_sale_commissions com '(salesperson_id IS NOT NULL) DESC' (ou COALESCE(salesperson_id = X, false) DESC) nos dois SELECTs (closer e SDR) e desempate determinístico (ex.: created_at ASC, id ASC) após priority DESC; teste SQL cobrindo regra específica vs. global com mesma prioridade.
- **Evidência:** Função real em produção (snapshot) contexto/docs/contexto/supabase/functions/private/handle_sale_commissions__12ae32cb1ec02d01.sql:43 filtra 'salesperson_id = v_target_closer_id OR salesperson_id IS NULL' e :47-50 ordena por '(salesperson_id = v_target_closer_id) DESC, (category IS NOT NULL) DESC, priority DESC'. Para a regra global (salesperson_id NULL) a expressão vale NULL, não FALSE; no Postgres ORDER BY ... DESC usa NULLS FIRST por padrão, então a global é ordenada antes da específica (TRUE) e vence o LIMIT 1 (:51). Mesmo defeito no ramo do SDR (:68, :72-75) e na migration supabase/migrations/20261013130000_comissao_regras_e_split_sdr.sql:58,62-65 e :83,87-90 (cujo comentário :7 diz justamente corrigir a global vencendo a específica). Não há '(salesperson_id IS NOT NULL) DESC' nem desempate determinístico (id/created_at) após 'priority DESC'. Trigger ativo: triggers.md:263 (tr_hand…
- **Revisão:** decidido pelo juiz após contestação; veredito inicial era Implementado.

### F3958 · Trigger notify_sale_completion removido (substituído por broadcast_sale_completed)

- **Tipo:** Trigger
- **O que os docs afirmam:** notify_sale_completion nunca anexada; substituída por broadcast_sale_completed.
- **Fontes:** `docs/auditoria/funcionalidades-pendentes-2026-10-12/F_banco_dados.md:88`
- **O que falta:** notify_sale_completion deveria ter sido dropada e continua existindo como código morto no banco; broadcast_sale_completed, por outro lado, está anexada e genuinamente funcional.
- **Evidência:** função notify_sale_completion existe mas nenhum trigger a executa (triggers.md)| cético: functions.md:294 confirma que notify_sale_completion continua no banco sem nenhum trigger associado (não foi dropada, contradizendo o status_declarado 'removido' do critério 'função dropada'). Em compensação, triggers.md:283 confirma o trigger real `trg_broadcast_sale_completed AFTER INSERT OR UPDATE OF status, deal_status, salesperson_id ON sales EXECUTE FUNCTION broadcast_sale_completed()`, e functions/public/broadcast_sale_completed__12ae32cb1ec02d01.sql:1-28 mostra lógica funcional real (checa deal_status='completed', idempotência via broadcast_sent_at, chamada net.http). Então metade do critério está OK (substituto anexado e funcional) e metade não (função antiga não foi de fato removida/dropada do banco).
