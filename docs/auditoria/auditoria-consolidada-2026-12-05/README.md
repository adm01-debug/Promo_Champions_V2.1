# Auditoria consolidada — o que falta para concluir o sistema (05/12/2026)

Esta pasta junta, num lugar só, tudo o que foi planejado para o Promo Champions e ainda não funciona
por inteiro. A base são todos os planos, auditorias, relatórios e manifestos anteriores, conferidos
contra o código da `main` (`8996590`) e o banco de produção.

## Resumo

- **2.598 itens abertos.** São 2.468 herdados da reverificação de hoje cedo, mais **130 novos**,
  achados nas frentes que nenhuma auditoria anterior tinha coberto.
- **Produção está quebrada agora.** Desde ~07:00 UTC de hoje, 17 crons falham a cada execução, entre
  eles o envio de pedidos ao Promo Supply e a análise de crédito no Promo Finance. A causa é a
  migration da PR #973, que sobrescreveu a lista de funções liberadas. Detalhe em
  [quebrado-agora.md](quebrado-agora.md).
- **335 itens dependem do dono.** São decisões, credenciais de terceiros, custo ou aprovações de
  migration. Lista em [decisoes-do-dono.md](decisoes-do-dono.md).
- **O plano de QA de 22/11 (255 etapas) está 43% feito.** 109 etapas estão concluídas, 14 delas por
  fora do checklist, e 145 continuam pendentes. Até hoje nenhuma auditoria tinha lido esse plano.
- **Telas com números inventados.** Várias telas mostram números fixos como se fossem dados reais,
  por exemplo "R$ 4.2M", "88%", "1,248 Players" e "94% confidence". Em 149 consultas, uma falha de
  leitura aparece como "zero" ou "lista vazia".

## Quebrado agora em produção

| O quê                                                                                    | Efeito no negócio                                                                                                           | Situação                                                                               |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Lista de funções liberadas para cron sobrescrita pelas migrations da #973 e da #967      | Pedidos não chegam ao Supply, crédito não chega ao Finance, webhooks de saída e win-loss não saem, forecast e scorers param | **Quebrado desde ~07:00 de 05/12.** A PR #965 corrige, com risco de ordem de aplicação |
| Retry dos crons perdido na mesma regravação                                              | A falha some: o cron sai "succeeded" e nada é reenviado                                                                     | Quebrado                                                                               |
| 7 funções chamadas por cron exigem login de usuário                                      | Mesmo depois de liberadas, vão responder 401                                                                                | Quebrado; a #965 não resolve                                                           |
| Três triggers de estoque em `sales` só olham o status `completed`, que nenhuma venda usa | O estoque nunca baixa nem volta                                                                                             | Quebrado                                                                               |
| `transition_commission_status` aceita o autor vindo da tela                              | Quem mexe na comissão pode registrar outra pessoa como aprovador                                                            | Quebrado                                                                               |
| `merge_clients` atualiza tabelas que não existem                                         | Mesclar clientes duplicados dá erro                                                                                         | Quebrado                                                                               |
| 5 migrations de 02/12 nunca aplicadas                                                    | O giro da roleta pode ser forjado, a verificação de MFA por app pode falhar e o admin não vê o analytics de páginas         | Quebrado                                                                               |
| Arquivar produto, fornecedor ou time                                                     | Sempre dá erro: o log grava colunas que não existem                                                                         | Quebrado (novo)                                                                        |
| Widget de humor                                                                          | Nunca grava: o trigger lê uma coluna com nome errado                                                                        | Quebrado (novo)                                                                        |
| Lista de domínios liberados para webhook vazia e sem tela                                | Nenhum webhook de win-loss sai                                                                                              | Quebrado (novo)                                                                        |
| E2E do CI grava pedidos na base de produção                                              | A receita "ganha" é toda de dado de teste                                                                                   | Quebrado                                                                               |
| `qbr-scheduler` agendado duas vezes                                                      | QBR duplicado                                                                                                               | Quebrado (novo)                                                                        |

## O que falta, por módulo

Lista completa, item a item, em [por-modulo.md](por-modulo.md). Legenda das colunas:

- **Falha:** implementado com falha.
- **Metade:** existe, mas falta ligar de ponta a ponta.
- **Não inic.:** planejado e nunca iniciado.
- **Abandon.:** iniciado e abandonado.
- **Parado:** paralisado ou bloqueado.
- **Descom.:** Bitrix24, que sai do ecossistema por decisão do dono de 28/11.
- **Dono:** depende do dono.

| Módulo                               | Abertos | Falha | Metade | Não inic. | Abandon. | Parado | Regressão | Não verif. | Descom. | Dono | Novos hoje |
| ------------------------------------ | ------: | ----: | -----: | --------: | -------: | -----: | --------: | ---------: | ------: | ---: | ---------: |
| Infra, CI, testes e deploy           |     678 |    52 |    294 |       150 |       68 |     82 |         1 |         28 |       3 |   90 |         10 |
| Segurança, LGPD e acesso             |     390 |    54 |    144 |        72 |       60 |     42 |         0 |         18 |       0 |   80 |         10 |
| Dados e banco                        |     251 |    25 |    112 |        65 |       20 |     27 |         0 |          0 |       2 |   28 |          7 |
| Gamificação e Arena                  |     182 |    35 |     89 |        21 |       35 |      1 |         0 |          1 |       0 |    5 |         16 |
| Telas e UX (transversal)             |     166 |    21 |     92 |        31 |       19 |      1 |         0 |          2 |       0 |    2 |          2 |
| Vendas, cotações, pedidos e comissão |     132 |    24 |     54 |        24 |       12 |     18 |         0 |          0 |       0 |   23 |         16 |
| Integrações e webhooks               |     123 |    11 |     31 |        30 |       12 |      7 |         1 |          6 |      25 |   38 |          8 |
| Forecast, BI e relatórios            |     116 |    40 |     37 |        16 |       19 |      3 |         0 |          1 |       0 |    7 |         17 |
| Pipeline e leads                     |     103 |    14 |     39 |        25 |       17 |      7 |         0 |          0 |       1 |   11 |          6 |
| IA e coaching                        |     102 |    30 |     44 |        13 |       10 |      1 |         0 |          3 |       1 |    6 |          7 |
| SDR, cadências e e-mail              |      97 |    18 |     19 |        37 |       10 |      8 |         0 |          5 |       0 |   11 |          7 |
| Clientes, contas e agenda            |      86 |    21 |     22 |        28 |       12 |      3 |         0 |          0 |       0 |    4 |          5 |
| Customer Success                     |      52 |    11 |     23 |         5 |        9 |      2 |         0 |          2 |       0 |    4 |          5 |
| Win-Loss e competitivo               |      44 |    15 |     20 |         6 |        3 |      0 |         0 |          0 |       0 |    1 |          2 |
| WhatsApp, multicanal e voz           |      42 |     9 |     14 |         5 |        3 |      7 |         0 |          4 |       0 |   14 |          0 |
| Outros                               |      34 |     1 |      8 |        19 |        1 |      5 |         0 |          0 |       0 |   11 |         12 |
| **Total**                            |   2.598 |   381 |  1.042 |       547 |      310 |    214 |         2 |         70 |      32 |  335 |        130 |

Por camada, são 1.036 itens no banco, 603 nas telas, 311 em CI/deploy, 210 em edge functions e 438
em processo ou documentação. A camada foi deduzida da evidência de cada item.

### Pontos centrais de cada módulo

**Vendas, cotações, pedidos e comissão**

- A regra de comissão tem três fontes de taxa: 10% na tela de Metas e 5% gravado no banco. Venda sem
  regra cadastrada gera 5% sem aviso.
- Nenhum gatilho revisa a comissão quando a venda muda de valor ou é cancelada. Refechar uma venda
  quebra o update, porque o INSERT não tem ON CONFLICT.
- Arquivar um negócio conta como venda ganha. Cotação expirada que chega pelo webhook também vira
  venda "closed".
- A premiação (`award_bonus_if_eligible`) não confere a condição do prêmio. Hoje não existe prêmio
  cadastrado, então o risco é latente.
- NF-e e assinatura digital não existem. Ambas dependem de contratar um provedor.

**Forecast, BI e relatórios**

- O widget "Previsão de vendas" conta vendas ganhas e canceladas como pipeline aberto e soma 15% de
  toda a receita histórica.
- O funil do pipeline inclui won, closed e cancelled.
- O funil de e-mail mostra 24,5% de abertura fixo.
- O relatório de atividades corta em 1.000 linhas.
- `reconcile_forecast_accuracy` usa colunas que não existem.

**Gamificação e Arena**

- A Arena mostra "1,248 Players / ONLINE" fixo.
- O quiz diário não credita XP.
- A barra da temporada fica sempre em 65%.
- A premiação por ranking nunca é atingida, porque `monthlyRank` é sempre null.
- Existem duas tabelas de nível diferentes.
- A liquidação de apostas grava numa tabela que não existe.

**IA e coaching**

- A aba "Performance" do Sales Enablement é inteira inventada: 88%, R$ 4.2M.
- A aba "Live" da Inteligência Conversacional é uma maquete com cronômetro fixo 00:12:45.
- A integração com Zoom, Meet e Teams não existe.

**Segurança, LGPD e acesso**

- O cadastro público está aberto e dá papel de vendedor.
- O MFA por SMS é stub, e a verificação usa o RPC legado.
- 14 RPCs SECURITY DEFINER gravam sem checar quem chama.
- O bloqueio geográfico tem o sentido invertido.
- A anonimização LGPD falha em silêncio.
- O environment Production não exige aprovador.

**Integrações e webhooks**

- O Supply e o Finance estão parados pela quebra dos crons.
- 37 edge functions dependem de secret não cadastrado, entre eles e-mail de alerta, helpdesk, Twilio e
  OpenRouter.
- O callback de status do multicanal responde 503 por falta de secret.
- O Bitrix24 (2 functions, 1 cron, 4 secrets e 1 tela) entra como **descomissionar**.

**SDR, cadências e e-mail**

- Não existe nenhuma cadência cadastrada.
- O rastreio de abertura e clique do Resend não está ligado.
- O envio grava "sent" mesmo quando o provedor recusa.
- Os scorers de engajamento estão parados pela quebra dos crons.

**Clientes e contas**

- `merge_clients` está quebrado.
- A importação de CSV desloca as colunas quando um campo tem vírgula.
- A lista de clientes mostra "Nenhum cliente" quando a consulta falha.
- Mentions, ABM e sync de calendário não foram iniciados.

**Dados e banco**

- 112 tabelas têm trigger de `updated_at` duplicado.
- Existem dois históricos de estágio paralelos.
- Três triggers que dependem de `completed`: follow-up pós-venda, ativação de cliente e estoque.
- Existem tabelas mortas.
- Três CHECK continuam NOT VALID.

**Infra, CI e testes**

- As versões de migration estão datadas no futuro, o que trava a criação de novas.
- A aplicação de migrations em lote pode cancelar execuções pendentes; isso já aconteceu.
- Não existe teste real de RLS por papel, nem de comissão ou premiação.
- 26 dos 49 E2E nunca rodam.

## Plano para concluir, em ondas

1. **Onda 0, hoje.**
   - Destravar os 17 crons com uma migration única com a união das três listas, ou mergear a #965
     depois de corrigir a ordem.
   - Liberar as 7 functions para o cron.
   - Reaplicar as 5 migrations de 02/12.
2. **Onda 1: dinheiro e acesso.**
   - Comissão: uma fonte de taxa, revisão em cancelamento, ON CONFLICT, autor vindo do servidor.
   - Premiação conferida no servidor.
   - Arquivar e cotação expirada deixam de contar como venda.
   - Estoque e triggers de `completed`.
   - Cadastro público fechado.
   - RPCs SECURITY DEFINER sem checagem de quem chama.
   - Aprovador no environment Production.
   - E2E fora da base de produção e limpeza do dado de teste.
3. **Onda 2: números verdadeiros na tela.**
   - Remover os dados fixos das telas de Sales Enablement, Inteligência Conversacional, funil de
     e-mail, card herói, Arena e afins.
   - Corrigir os widgets de forecast e funil.
   - Estado de erro nas 149 consultas que hoje mostram zero.
4. **Onda 3: integrações.**
   - Cadastrar os secrets que o dono fornecer.
   - Domínios de webhook com tela.
   - Rastreio do Resend.
   - Descomissionar o Bitrix24.
5. **Onda 4: lacunas funcionais.**
   - Os 547 itens "planejado e não iniciado" e os 1.042 "pela metade", por módulo, seguindo
     [por-modulo.md](por-modulo.md).
   - Os que dependem de fornecedor (NF-e, assinatura, Zoom/Meet, enriquecimento de dados) só depois
     da decisão do dono.

## Decisões que só o dono toma

São 335 itens, todos em [decisoes-do-dono.md](decisoes-do-dono.md). Os que destravam mais coisa:

1. Aprovar as migrations da Onda 0 e da Onda 1 (regra 8 do AGENTS.md).
2. Definir a taxa de comissão padrão e o que acontece com a comissão de venda cancelada.
3. Decidir o que conta como venda ganha: won, closed, arquivado, expirado.
4. Fechar ou não o cadastro público e restringir por domínio de e-mail.
5. Credenciais: Resend (alertas), Twilio, Z-API/Meta, helpdesk e OpenRouter.
6. Provedores pagos: NF-e, assinatura digital, enriquecimento de dados e PITR do banco.
7. Apagar o dado de teste da base de produção e as tabelas mortas candidatas.

## Como foi feito

1. **Ponto de partida.** A reverificação de hoje cedo
   ([reverificacao-2026-12-05](../reverificacao-2026-12-05/README.md)), feita sobre a auditoria de
   29/11, que leu 166 documentos e 11.391 afirmações. Ela ainda não refletia as 10 PRs mergeadas
   depois dela.
2. **Delta.**
   - Cada PR mergeada depois da reverificação foi lida no diff e cruzada com a base: 3 itens
     fechados, 27 parciais e 48 sem mudança ([delta-merges-05-12.csv](delta-merges-05-12.csv),
     [fechados-hoje.csv](fechados-hoje.csv)).
   - A PR #965, ainda aberta, fecha 16 itens.
3. **Quatro varreduras a partir do código e do banco, e não dos documentos.** As auditorias
   anteriores partiam das promessas escritas e deixavam passar o que nenhum documento cita.
   - **Telas:** todo o `src/`. Dado fictício sem rótulo, handlers vazios, órfãos, chamadas a
     tabela, RPC ou function inexistente, e estados de erro.
   - **Banco:** tabelas, colunas, constraints, índices, RLS, funções (corpo inteiro), triggers,
     views, enums, extensões, privilégios, crons, filas, storage e migrations × objetos.
   - **Edge functions:** as 177, uma a uma: quem chama, autenticação, secrets, stubs e formato de
     erro ([inventario-edge-functions.csv](inventario-edge-functions.csv)).
   - **Planos que nenhuma auditoria leu:**
     - `docs/qa/`, com 151 achados e o plano de 255 etapas
       ([plano-qa-255-etapas.csv](plano-qa-255-etapas.csv));
     - `analise-prs/`;
     - os documentos `docs/agentes/*-261117`;
     - as issues e as PRs fechadas sem merge.
4. **Checagem cética.**
   - Cada achado novo foi entregue a dois agentes independentes, com lentes diferentes (código e
     impacto/duplicidade), para tentar refutá-lo.
   - Dos 158 achados novos: 102 confirmados, 44 contestados (mantidos e marcados como tal) e 12
     refutados ([refutados.csv](refutados.csv)). 16 duplicatas da base saíram da lista.
5. **Regras de negócio.** Nove áreas foram cruzadas entre front, edge, banco e documentos:
   comissão, ciclo de venda, gamificação, metas e forecast, leads, preço e desconto, clientes,
   acesso e comunicação/LGPD. Essa frente ainda está em execução e entra nesta pasta como itens
   `R…` assim que terminar.

## Limites desta auditoria

- **Banco ao vivo.** A API do Supabase respondeu 401 nesta sessão. O banco foi lido pelo snapshot
  oficial da branch `contexto`, gerado hoje às 11:45 UTC, depois de todos os merges. O snapshot não
  traz dados de linha (só contagem aproximada) nem `net._http_response` e `edge_retry_events`.
  Por isso o status HTTP real das functions ficou **NÃO VERIFICADO**.
- **Deploy de edge function.** Não é verificável por aqui: o `deploy.yml` só roda por tag ou disparo
  manual. Fix de edge feito hoje conta como "parcial" até o deploy ser comprovado.
- **Variáveis da Vercel.** As variáveis de produção, como Sentry e e-mail de alerta, não foram
  conferidas.
- **Itens herdados.** Os itens `F…` vêm da reverificação e não têm severidade. Os novos (`N…`
  telas/banco/edge, `E…` planos, `R…` regras) têm severidade ajustada pelos céticos.

## Arquivos

| Arquivo                                                        | Conteúdo                                                                           |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [itens.csv](itens.csv)                                         | Os 2.598 itens abertos (colunas abaixo)                                            |
| [por-modulo.md](por-modulo.md)                                 | Os mesmos itens, uma linha cada, por módulo e categoria                            |
| [decisoes-do-dono.md](decisoes-do-dono.md)                     | Os 335 itens que dependem do dono                                                  |
| [quebrado-agora.md](quebrado-agora.md)                         | Reconferência do que está quebrado em produção, com evidência e o risco da PR #965 |
| [plano-qa-255-etapas.csv](plano-qa-255-etapas.csv)             | Estado de cada etapa pendente do plano de QA de 22/11                              |
| [inventario-edge-functions.csv](inventario-edge-functions.csv) | Uma linha por edge function: chamador, autenticação, secrets e problema            |
| [delta-merges-05-12.csv](delta-merges-05-12.csv)               | O que cada PR mergeada depois da reverificação fechou                              |
| [fechados-hoje.csv](fechados-hoje.csv)                         | Itens da base fechados hoje                                                        |
| [refutados.csv](refutados.csv)                                 | Achados derrubados pelos céticos, com o motivo                                     |

Colunas de `itens.csv`:

| Coluna            | Conteúdo                                                                     |
| ----------------- | ---------------------------------------------------------------------------- |
| `id`              | `F…`/`L…` da base; `N…`, `E…` e `R…` novos                                   |
| `modulo`          | Módulo de negócio                                                            |
| `camada`          | Banco, Tela/front, Edge function, CI/deploy ou Processo/docs                 |
| `categoria`       | Uma das categorias da tabela por módulo                                      |
| `severidade`      | Só nos itens novos                                                           |
| `depende_do_dono` | `sim` ou `nao`                                                               |
| `verificacao`     | Como o item foi conferido                                                    |
| `o_que_falta`     | O que falta para o item ficar pronto                                         |
| `evidencia`       | `arquivo:linha` ou `contexto:docs/contexto/supabase/...` (snapshot do banco) |
| `fonte`           | Auditoria ou varredura de origem                                             |
| `observacao`      | Mudança de hoje, motivo dos céticos ou reclassificação Bitrix                |
