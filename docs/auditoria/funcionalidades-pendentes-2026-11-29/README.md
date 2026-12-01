# Funcionalidades planejadas × implementadas — auditoria de 29/11/2026

Esta pasta lista tudo o que a documentação do repositório promete e que o sistema não entrega por inteiro. Cada item traz o que os docs afirmam, de onde veio a afirmação, o que falta e a evidência no código ou no banco.

## Adendo de 01/12/2026 — verificações fechadas

Dos **92 itens `NAO_VERIFICAVEL`**, 78 dependiam de acesso a Supabase/Vercel/GitHub, que
esta auditoria não tinha. Uma sessão posterior com acesso de Management API fechou 17
deles com medição real e registrou a causa exata dos 9 que seguem abertos:

**[17-verificacoes-fechadas-2026-12-01.md](17-verificacoes-fechadas-2026-12-01.md)**

Dois achados de lá mudam o entendimento de itens desta auditoria:

1. **O teto de 100 edge functions não existe** — 175 no repo, 175 deployadas, zero
   divergência. `F1657` e `F1635` deixam de ser pendência.
2. **`version` em `supabase_migrations.schema_migrations` não prova execução neste
   repositório** — `20261117090000` marcou 594 versões como aplicadas sem rodar nenhuma.
   Qualquer item cuja evidência seja "a migration está no ledger" precisa ser
   reverificado olhando o objeto no banco.

## Base da verificação

- **Código:** `main` no commit `90170947d` (19/11/2026).
- **Banco:** snapshot do banco de produção `usyxfpqlsspldubptrdl` da branch `contexto`, coletado em 20/11/2026.
- **Deploy:** só as 100 edge functions da allowlist em `.github/workflows/deploy.yml` rodam em produção.
- **Critério de pronto:** o da seção 3 do `AGENTS.md`, ligado de ponta a ponta, sem mock, stub, dado fixo ou ação que só mostra aviso.

## Método

1. Leitura integral dos 166 arquivos `.md` de `docs/` (26 grupos) e dos 2 arquivos de pendências na raiz do repo (`PENDENCIAS.md`, `RELATORIO_CI.md`), com extração de cada promessa verificável: 11.391 afirmações.
2. Agrupamento das afirmações por artefato (tela, edge function, tabela, cron e afins): 6363 itens únicos.
3. Pré-checagem automática de existência e ligação contra o banco real e os índices de código, para os itens com artefato nomeável.
4. Verificação por agente, com leitura do código, nos itens que exigem julgamento (telas, botões, integrações, processos).
5. Contestação por um agente cético instruído a refutar cada veredito com evidência `arquivo:linha`.
6. Julgamento das disputas por um agente juiz, que releu as evidências dos dois lados.
7. Crítica de completude: 3 agentes independentes buscaram categorias inteiras ou documentos ignorados pelas rodadas 1-6; os itens novos confirmados foram incorporados e passaram pelas mesmas etapas 4-6.

## Números

| Veredito              |    Itens |
| --------------------- | -------: |
| Não implementado      |      569 |
| Parcial               |     2452 |
| Não verificável       |       92 |
| Não aplicável         |      208 |
| Removido de propósito |      282 |
| Implementado          |     2760 |
| **Total**             | **6363** |

| Controle de qualidade                                   | Itens |
| ------------------------------------------------------- | ----: |
| Contestados por cético                                  |  6363 |
| Decididos por juiz após disputa                         |  1563 |
| Em disputa sem juiz (cético refutou, sem decisão final) |     0 |
| Sem contestação cética concluída                        |     0 |
| Sem veredito                                            |     0 |

## Por domínio

| Domínio                                        | Não impl. | Parcial | Não verif. | Implementado | Arquivo                                                        |
| ---------------------------------------------- | --------: | ------: | ---------: | -----------: | -------------------------------------------------------------- |
| CRM core (clientes, contas, portfólio, agenda) |        17 |      82 |          1 |          159 | [01-crm-core.md](01-crm-core.md)                               |
| Pipeline, leads, scoring e roteamento          |        26 |      96 |          0 |           64 | [02-pipeline-leads.md](02-pipeline-leads.md)                   |
| SDR, cadências, sequências e e-mail            |        29 |     135 |          2 |          207 | [03-sdr-cadencias-email.md](03-sdr-cadencias-email.md)         |
| Vendas, cotações e pedidos                     |        29 |     125 |          0 |          151 | [04-vendas-cotacoes-pedidos.md](04-vendas-cotacoes-pedidos.md) |
| WhatsApp, multicanal e voz                     |         9 |      66 |          3 |           35 | [05-whatsapp-multicanal-voz.md](05-whatsapp-multicanal-voz.md) |
| IA, coaching e assistente                      |        11 |     152 |          7 |          137 | [06-ia-coaching-assistente.md](06-ia-coaching-assistente.md)   |
| Forecast, BI e relatórios                      |        19 |     168 |          0 |          272 | [07-forecast-bi-relatorios.md](07-forecast-bi-relatorios.md)   |
| Gamificação e Race Arena                       |        13 |     188 |          0 |          254 | [08-gamificacao-race.md](08-gamificacao-race.md)               |
| Win-Loss e inteligência competitiva            |         4 |      81 |          0 |           59 | [09-winloss-competitivo.md](09-winloss-competitivo.md)         |
| Customer Success e pós-venda                   |         7 |      59 |          1 |           71 | [10-customer-success.md](10-customer-success.md)               |
| Integrações e plataforma                       |        21 |     119 |         15 |           76 | [11-integracoes-plataforma.md](11-integracoes-plataforma.md)   |
| Segurança, LGPD e administração                |        79 |     325 |         24 |          262 | [12-seguranca-lgpd-admin.md](12-seguranca-lgpd-admin.md)       |
| Dados e banco                                  |        80 |     186 |          3 |          282 | [13-dados-banco.md](13-dados-banco.md)                         |
| Infra, CI, testes e deploy                     |       166 |     501 |         35 |          497 | [14-infra-ci-testes-deploy.md](14-infra-ci-testes-deploy.md)   |
| Frontend transversal e UX                      |        41 |     161 |          0 |          231 | [15-frontend-ux-transversal.md](15-frontend-ux-transversal.md) |
| Outros                                         |        18 |       8 |          1 |            3 | [16-outros.md](16-outros.md)                                   |

## Legenda

- **Não implementado:** nenhum artefato correspondente no código nem no banco real.
- **Parcial:** o artefato existe, mas falta o fio que o liga de ponta a ponta. Exemplos: tela sem rota ou sem menu, function sem chamador ou fora da allowlist, mock ou dado fixo, tabela sem RLS, só backend ou só tela.
- **Não verificável:** depende de acesso que a auditoria não tinha, como painel externo, segredo ou serviço de terceiro.
- **Não aplicável:** a frase do doc não descreve um artefato verificável (métrica, opinião, snapshot histórico). Fica fora das listas.

O arquivo [itens.csv](itens.csv) traz todos os 6363 itens com veredito, para filtrar em planilha.

## Lacunas verificadas e descartadas pela crítica de completude

Além dos itens já listados nas tabelas acima (que nasceram desta crítica), 3 agentes independentes buscaram categorias inteiras, documentos e artefatos que as rodadas anteriores poderiam ter deixado escapar. O que eles verificaram e **não** gerou item novo:

- Nenhuma categoria inteira está ausente: todos os 16 domínios pedidos (crm_core, pipeline_leads, sdr_cadencias_email, vendas_cotacoes_pedidos, whatsapp_multicanal_voz, ia_coaching_assistente, forecast_bi_relatorios, gamificacao_race, winloss_competitivo, customer_success, integracoes_plataforma, seguranca_lgpd_admin) têm entre 120 e 1229 itens no consolidado.json (6302 itens totais).
- Exportação de relatório (PDF/Excel/CSV), assinatura digital (desabilitada por design), webhook de saída (dispatch-webhook), dialer/voz (Twilio/ElevenLabs), N8N, Bitrix24, lead scoring, aprovação por alçada de desconto, estoque/inventário e sync de calendário Google/Outlook já aparecem cobertos com veredito explícito — não são lacunas.
- A única lacuna real e verificável encontrada por grep no código e no espelho do banco real foi NF-e/nota fiscal eletrônica do pedido: existe só como UI decorativa (botão sem onClick, estágio 'nf_emitida' nunca lido/escrito), sem tabela, função ou integração com provedor fiscal — não constava no consolidado.json porque as buscas por 'nfe' nele retornavam apenas falsos positivos (substrings de 'confere', 'conferir' etc.).
- docs/auditoria/funcionalidades-pendentes-2026-11-28/ (README.md + 16 arquivos de domínio = 17 arquivos) é a própria saída desta auditoria (base: commit 90170947d de 19/11, banco de 20/11, pasta datada de 28-29/11/2026) e explica exatamente a diferença 183 (find docs) vs 166 (corpus distribuído aos grupos G01-G26); ela não é um doc de planejamento a comparar contra o código e não deveria ser reingerida como entrada em rodadas futuras, sob risco de auditar a própria auditoria.
- docs/ci-trigger.txt contém só o timestamp '2026-11-06T02:47Z' usado para disparar CI; não tem nenhuma afirmação verificável para extrair.
- docs/execucao/catchup-migrations-2026-10-20/probe-desde-20260825.txt e probe-pos-apply.txt (citados em G21 como 'só listados', nunca lidos linha a linha) foram lidos agora linha a linha: confirmam que os 14 objetos que continuam 'false' após o catch-up de 20/10 são todos índices de performance da migration 20261014000002 (ausência confirmada em contexto/docs/contexto/supabase/indexes.md), o que já embasa o item F0481 mas sem a granularidade linha-a-linha do probe — ver item novo abaixo.
- docs/graphify/revisao-20260911/reproduzir.mjs e resultados.json (citados em G21 como 'apenas referenciados como artefatos', nunca lidos) foram lidos agora: os resultados (vários 'conforme: false' para symlink intermediário, versão parcial e validação de grafo vazio) são a evidência bruta por trás de G-01/G-02/G-03/G-04 já extraídos em F1866/F1867/F3658 e das correções de F1874; o código atual (scripts/graphify/graphify-utils.mjs:74-91 e :203-225) confirma que essas correções estão de fato no main hoje — não gera item novo, só corrobora os existentes.
- A auditoria original não incluiu PENDENCIAS.md nem RELATORIO_CI.md (arquivos na raiz, fora de docs/) como fontes de promessas/pendências, embora ambos declarem explicitamente itens pendentes com causa raiz e passo de resolução.
- RELATORIO_CI.md (86KB) não foi lido integralmente por esta crítica nem, aparentemente, pela auditoria principal — pode conter achados adicionais de CI/infra.
- A varredura por 'mock'/'placeholder' na auditoria parece ter se limitado a correspondências textuais explícitas; dados fictícios sem a palavra 'mock' no comentário (valores estáticos, arrays hardcoded sem rótulo) tendem a escapar — os 4 achados de componentes de BI/segurança/conversational só foram localizados porque o próprio comentário citava 'mock' ou 'placeholder'.
- Não há verificação cruzada, nesta passada, entre o número de edge functions no repositório (173 diretórios) e as efetivamente deployadas em produção (limite de 100 citado em AGENTS.md §7 e PENDENCIAS.md) — isso exigiria MCP do Supabase, fora do escopo de leitura estática de código.
- PENDENCIAS.md data de 2026-10-27, mais de um mês antes da data de hoje (2026-11-29); não foi possível confirmar via GitHub/Supabase se os secrets e permissões citados já foram configurados desde então, pois esta crítica teve acesso apenas ao código local, não às ferramentas MCP de GitHub/Supabase.
