# Funcionalidades planejadas × implementadas — auditoria de 28–29/11/2026

Esta pasta lista tudo o que a documentação de `docs/` promete e que o sistema não entrega por inteiro. Cada item traz o que os docs afirmam, de onde veio a afirmação, o que falta e a evidência no código ou no banco.

## Base da verificação

- **Código:** `main` no commit `90170947d` (19/11/2026).
- **Banco:** snapshot do banco de produção `usyxfpqlsspldubptrdl` da branch `contexto`, coletado em 20/11/2026.
- **Deploy:** só as 100 edge functions da allowlist em `.github/workflows/deploy.yml` rodam em produção.
- **Critério de pronto:** o da seção 3 do `AGENTS.md`, ligado de ponta a ponta, sem mock, stub, dado fixo ou ação que só mostra aviso.

## Método

1. Leitura integral dos 166 arquivos `.md` de `docs/`, em 26 grupos, com extração de cada promessa verificável: 11.337 afirmações.
2. Agrupamento das afirmações por artefato (tela, edge function, tabela, cron e afins): 6302 itens únicos.
3. Pré-checagem automática de existência e ligação contra o banco real e os índices de código, para os itens com artefato nomeável.
4. Verificação por agente, com leitura do código, nos itens que exigem julgamento (telas, botões, integrações, processos).
5. Contestação por um agente cético instruído a refutar cada veredito com evidência `arquivo:linha`.
6. Julgamento das disputas por um agente juiz, que releu as evidências dos dois lados.

## Números

| Veredito              |    Itens |
| --------------------- | -------: |
| Não implementado      |      591 |
| Parcial               |     2143 |
| Não verificável       |       85 |
| Não aplicável         |      208 |
| Removido de propósito |      280 |
| Implementado          |     2995 |
| **Total**             | **6302** |

| Controle de qualidade                                      | Itens |
| ---------------------------------------------------------- | ----: |
| Contestados por cético                                     |  3880 |
| Decididos por juiz após disputa                            |  1216 |
| Em disputa sem juiz (cético refutou, sem decisão final)    |    35 |
| Sem contestação concluída (limite semanal de uso esgotado) |  2422 |
| Sem veredito                                               |     0 |

## Por domínio

| Domínio                                        | Não impl. | Parcial | Não verif. | Implementado | Arquivo                                                        |
| ---------------------------------------------- | --------: | ------: | ---------: | -----------: | -------------------------------------------------------------- |
| CRM core (clientes, contas, portfólio, agenda) |        17 |      57 |          1 |          184 | [01-crm-core.md](01-crm-core.md)                               |
| Pipeline, leads, scoring e roteamento          |        26 |      82 |          0 |           78 | [02-pipeline-leads.md](02-pipeline-leads.md)                   |
| SDR, cadências, sequências e e-mail            |        37 |     121 |          1 |          213 | [03-sdr-cadencias-email.md](03-sdr-cadencias-email.md)         |
| Vendas, cotações e pedidos                     |        34 |      98 |          0 |          171 | [04-vendas-cotacoes-pedidos.md](04-vendas-cotacoes-pedidos.md) |
| WhatsApp, multicanal e voz                     |         8 |      54 |          2 |           48 | [05-whatsapp-multicanal-voz.md](05-whatsapp-multicanal-voz.md) |
| IA, coaching e assistente                      |        10 |     134 |          5 |          154 | [06-ia-coaching-assistente.md](06-ia-coaching-assistente.md)   |
| Forecast, BI e relatórios                      |        19 |     111 |          0 |          328 | [07-forecast-bi-relatorios.md](07-forecast-bi-relatorios.md)   |
| Gamificação e Race Arena                       |        12 |     153 |          0 |          289 | [08-gamificacao-race.md](08-gamificacao-race.md)               |
| Win-Loss e inteligência competitiva            |         4 |      67 |          0 |           73 | [09-winloss-competitivo.md](09-winloss-competitivo.md)         |
| Customer Success e pós-venda                   |         7 |      36 |          1 |           94 | [10-customer-success.md](10-customer-success.md)               |
| Integrações e plataforma                       |        21 |     119 |         13 |           76 | [11-integracoes-plataforma.md](11-integracoes-plataforma.md)   |
| Segurança, LGPD e administração                |        91 |     313 |         23 |          261 | [12-seguranca-lgpd-admin.md](12-seguranca-lgpd-admin.md)       |
| Dados e banco                                  |        79 |     159 |          3 |          302 | [13-dados-banco.md](13-dados-banco.md)                         |
| Infra, CI, testes e deploy                     |       166 |     490 |         35 |          471 | [14-infra-ci-testes-deploy.md](14-infra-ci-testes-deploy.md)   |
| Frontend transversal e UX                      |        42 |     141 |          0 |          250 | [15-frontend-ux-transversal.md](15-frontend-ux-transversal.md) |
| Outros                                         |        18 |       8 |          1 |            3 | [16-outros.md](16-outros.md)                                   |

## Legenda

- **Não implementado:** nenhum artefato correspondente no código nem no banco real.
- **Parcial:** o artefato existe, mas falta o fio que o liga de ponta a ponta. Exemplos: tela sem rota ou sem menu, function sem chamador ou fora da allowlist, mock ou dado fixo, tabela sem RLS, só backend ou só tela.
- **Não verificável:** depende de acesso que a auditoria não tinha, como painel externo, segredo ou serviço de terceiro.
- **Não aplicável:** a frase do doc não descreve um artefato verificável (métrica, opinião, snapshot histórico). Fica fora das listas.

O arquivo [itens.csv](itens.csv) traz todos os 6302 itens com veredito, para filtrar em planilha.

## Limite da rodada

A contestação por um agente cético e o julgamento de disputas não terminaram para 2422 itens (ficaram só com o veredito do verificador ou da pré-checagem mecânica, sem confirmação por um segundo agente) porque a sessão esgotou o limite semanal de uso da Anthropic no meio da rodada. Esses itens estão marcados "sem contestação cética concluída" ou "em disputa sem juiz" na linha de revisão de cada ficha. Uma nova rodada, quando o limite for renovado, pode fechar essa lacuna sem refazer o trabalho já feito.
