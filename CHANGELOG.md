# Changelog

## [1.23.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.22.2...promo-champions-v2-v1.23.0) (2027-01-02)


### Funcionalidades

* **comissao:** resgata o destino DP que se perdeu com o fechamento da [#1957](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1957) ([#1983](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1983)) ([d18bdf3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d18bdf358a888d43e3375c47082c0b741747ea0c))
* **crm:** disjuntor da criacao de venda existe e nasce desligado ([#1979](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1979)) ([571b9fc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/571b9fca7a0073fb870713d453d249f945047486))
* **db:** carteira do cliente segue o responsavel que o Singu define (E263) ([#2039](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2039)) ([2241461](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2241461509f625911a3cef8ae2a2a2c340c07b82))
* **db:** destinos do Supply e da logistica para pedido.formalizado, desligados (E732) ([#2035](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2035)) ([00ff951](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/00ff95120ada7437abb9b0e69805ec109f6d2c61))
* **db:** devolução ou troca do cliente, do registro ao desfecho (E491) ([#2046](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2046)) ([b8b5f6d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b8b5f6d78ce14c6f50b24a7efb9f879ee3b9fd3b))
* **db:** liga Supply e Logística ao pedido formalizado e cria um pedido de teste (E270) ([#2049](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2049)) ([21eb1a2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/21eb1a2a9bfd01afb223e5caf63cbbedcbe738da))
* **db:** lote A de 5 correcoes de banco em versoes seguidas (20270407..20270411) ([#2021](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2021)) ([db18816](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/db18816cad8dfffc62caf9421c3f911c57a89ef2))
* **db:** lote B de 4 correcoes de banco em versoes seguidas (20270412..20270415) ([#2022](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2022)) ([11d064a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/11d064ad3ebe07fba4463736390bc99fd75d913f))
* **db:** pedido abaixo do mínimo só passa com o Coordenador Comercial ou o Financeiro (E715) ([#2051](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2051)) ([58cab96](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/58cab963272657f1eae22447b7bd11d6b1a906ba))
* **db:** sinal pago pelo Financeiro e envio parcial com faturar parcial (E378 + E376) ([#2043](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2043)) ([4be5cbd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4be5cbda4c0a585e70860c8b04d056106fb3dede))
* **pedido:** barra a producao sem sinal pago e sem modo fiscal (E378) ([#1974](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1974)) ([968be4b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/968be4bb0f85f9b7bc82283270aeb0a605338ebb))
* **roteamento:** aba Capacidade da Equipe na pagina de roteamento ([#1975](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1975)) ([6f76475](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6f764754f617dc3b7e6ca049e97caa8b5ef04b35))


### Correções

* **banco:** devolve a guarda que barra a conferencia quando falta funcao ([#1971](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1971)) ([b0542ef](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b0542efd275635509b3bf71061f226951fe85235))
* **banco:** devolve ao repositorio a funcao create_channel_credential que so existia em producao ([#1969](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1969)) ([920b7e4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/920b7e417f0974a99eab6bced783cc28bde470f0))
* **bi:** as cinco funcoes de BI param de somar venda de teste ([#1992](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1992)) ([da1a200](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/da1a200552466839f1ca9b09556da288ac719c54))
* **bi:** benchmark historico para de somar venda de teste ([#2003](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2003)) ([d9c8466](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d9c8466ea0f1fbc51106da5c0591dd77b7030268))
* **bi:** curva ABC para de somar venda de teste ([#1987](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1987)) ([098f2f7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/098f2f7c2f399c9db5c1b14df9baf2128cb119f8))
* **eventos:** Supply recebe o pedido formalizado com origem champions (E270) ([#2044](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2044)) ([447d920](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/447d9206024d03c95f671291e8264aba29f5b34f))
* falha de consulta aparece como erro nas telas da E442 ([#2028](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2028)) ([604986f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/604986f4fcb5d12f4b97ca12ad7bcf46700b9a3e))
* lote 2 sem banco - seis correcoes de front em uma verificacao ([#2014](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2014)) ([7acc494](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7acc4945a859c7dec83c55f03066d967ec47c3f1))
* lote 3 de design - fontes, espacamento e cabecalho unico em uma verificacao ([#2015](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2015)) ([14a90ab](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/14a90ab2ac050c68bfebc65be0b0d1c2563f0cd2))
* lote 4 sem banco - taxa de ganho, entradas de parceiros e cadencia de follow-up ([#2016](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2016)) ([b14b24e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b14b24e2956d9b5bc6f4bb61eb579e0e4c5e2392))
* lote sem banco - guard de paginacao, hooks paginados e deps (substitui [#2007](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2007)) ([#2019](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2019)) ([5a46cf1](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5a46cf1547d900550faa8ee34c0e3667b4f6c1ef))
* relatorio de motivos de perda conta orcamento perdido sem venda (E390) ([#2029](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/2029)) ([906841c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/906841cd0c1bb874c7aebc285994088e28300f21))
* **teste:** o simulador do Freshdesk aceita so o dominio que o teste configura (E376) ([#1977](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1977)) ([34b8116](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/34b81163d77acfef337ce67bdaab6c3085e4d43d))
* **teste:** resgata o teste do envio parcial que sobrou fora da main (E376) ([#1976](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1976)) ([84a4a5d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/84a4a5d71543b1369184de87aab35ad7dfda5d1a))
* traz o que só existia em branches antigas antes da limpeza ([#1980](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1980)) ([b77e517](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b77e517d2b077ba9133c1e366d92d4394ec432bb))

## [1.22.2](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.22.1...promo-champions-v2-v1.22.2) (2026-12-30)


### Correções

* **xp:** cadencia grava historico e reset da liga aceita o papel do servidor ([#1932](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1932)) ([cf9ac1c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cf9ac1ce856f8efa3cc0c67a3bf34be0e6f09b7d))

## [1.22.1](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.22.0...promo-champions-v2-v1.22.1) (2026-12-29)


### Correções

* **orcamentos:** cortesia marcada pela gestao chega ao pedido tambem quando a linha nasce depois ([a1e7a83](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a1e7a83405663aaa92f224f27b43aefad09b7c8c))

## [1.22.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.21.0...promo-champions-v2-v1.22.0) (2026-12-29)


### Funcionalidades

* **crm:** alerta da regra de desfecho chega ao vendedor responsavel ([#1845](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1845)) ([afc0f78](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/afc0f7861f1123f4f9bad7f4f7df75de679b08c4))
* **eventos:** banco sobe para o kit 0.23.0 ([ec36d98](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ec36d98e5b3ed64afe576d0949978c9f5695161f))
* **eventos:** copia do kit promo-tarefas 0.23.0, com trava, e segredo de destino tambem pelo cofre ([2a4748e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2a4748e1703812dcb9c49f7f8d0d770eda09f684))
* **eventos:** kit promo-tarefas 0.23.1, copia e banco ([5be8250](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5be8250eb61928b04aeae8b72973422e443d0d84))
* main igual ao banco e regras do pedido ligadas de ponta a ponta ([#1857](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1857)) ([abd922b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/abd922b1473160ad6977b8b366c49ead7bdd3bf2))
* **pedidos:** avisos dos outros setores mudam a etapa do pedido ([a8f97c3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a8f97c34409ebf5607cc3ef1530d507e5b317b6a))
* **pedidos:** pedido formalizado sai completo para os setores ([d8902a6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d8902a6875804b4fd6e74a9fbe2d05c374a05b9f))


### Correções

* **comissao:** venda de teste fora da comissao, do bonus, da meta e dos avisos externos ([19df633](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/19df6339d18e466e571ba2c6825a49d0c1eac126))
* **comissao:** venda que deixa de ser teste paga fechador e SDR pela regra de sempre ([bf5b2fe](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bf5b2fe5abe15b02009083fdb9771e2d1f6d0cbf))
* **db:** funções internas deixam de ser executáveis por usuário logado (DDL — não mergear sem o dono) ([#1822](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1822)) ([a0a0eca](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a0a0ecabb3c0a88e3d4fa1bbe034ede6dd60d427))
* **edge:** rotinas diárias de engajamento e expansão voltam a rodar ([#1861](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1861)) ([f30cddf](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f30cddfa1e13170315af27f64d57ed4b0fc2f24f))
* **gamificacao:** rotina das ligas volta a fechar a semana ([56cc852](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/56cc852fe8584a076804424811c719523b50562d))
* **hooks:** alerta de padrão crítico de ganho/perda passa a ser enviado ([#1826](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1826)) ([1d6d1a2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1d6d1a2ad241a45d23c562336940142e3622c64a))
* libera champions.gift.app.br no CORS das edge functions ([#1894](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1894)) ([9c7e97c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9c7e97cfa07562572e915d77663b316230aaf623))
* **pedidos:** filas levam o vendedor do pedido e pedido de teste nao sai ([5ef50f3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5ef50f3c927cd5057442afd540c88d01baa7c57e))
* **pedidos:** linha do Gifts ate o item, soma conferida e data ruim sem perder o bloco ([e100e1c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e100e1c62d04e6e0056257f984ebdac5ac81a4d9))
* **pedidos:** orcamento em reais, encerramento avulso do DP e cobranca reativada ([678ab0f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/678ab0f302a18e0061409f79f309c387d3aa33a3))
* **pedidos:** prefixo de teste so vale sem vendedor e pedido retido aparece para a gestao ([015fd5a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/015fd5aeb9dfc525777a344fbe057a098100b1cf))
* **pedidos:** produto e frete do item vem sempre do orcamento ([6a16dfa](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6a16dfac7852db5c7835009aeee783ee25bc4e7c))
* **pedidos:** remessa repetida conta uma vez e aviso sem pedido aparece para a gestao ([17be28f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/17be28fb67b3252813eccac3186fc62af7123089))
* reatribuição automática pede confirmação e token de time só vê o próprio time ([#1839](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1839)) ([17a95e9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/17a95e9a5d65ebfa149b71545dc7b0f7b23dbe29))

## [1.21.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.20.0...promo-champions-v2-v1.21.0) (2026-12-25)


### Funcionalidades

* **pedidos:** data do evento do cliente e comissao com a taxa cadastrada ([#1766](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1766)) ([a57e98a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a57e98a83d3789176aef2b4f2a3a9e23ecbdbc2b))


### Correções

* **ci:** gate aceita migration legada do ledger como ja aplicada ([#1801](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1801)) ([da7b22d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/da7b22dbfba161fb6115c10c64df0b2811b4bd63))
* **ci:** gate de schema confunde ADD CONSTRAINT com coluna ([#1800](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1800)) ([dd10f92](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/dd10f923cd84d0bdd16205a8cf64388536b112d3))
* **ci:** regra 9 do Migrations Gate para de comparar a PR com ela mesma ([#1787](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1787)) ([cfb4028](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cfb402817874ab37f77cc16af05a58db4e2b4ac4))
* **db:** auditoria de conversao recusa orcamento inexistente ([#1798](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1798)) ([4aa4116](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4aa411625fbc3946aab5e1d8f561ba311c4f88aa))
* **db:** reset de liga semanal passa a exigir admin ou gestor ([#1785](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1785)) ([6174a9c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6174a9c6c8a859c6e403df0fb58f23d528b69def))
* **db:** sales_outbox aceita quarentena e historico tambem no repo ([#1791](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1791)) ([fe7be4b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fe7be4b3d3a1cb0f42edfd3ab86cd26b0e8e5e1a))
* **db:** saved_filters para de rodar o gatilho de filtro padrao duas vezes ([#1788](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1788)) ([0e6abf5](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0e6abf5c5f52cb1d0b661a52794e9590711a9dd0))

## [1.20.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.19.0...promo-champions-v2-v1.20.0) (2026-12-24)


### Funcionalidades

* **indicadores:** marca venda de teste e tira do calculo de negocio ([#1767](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1767)) ([a322fbc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a322fbc3864fae85143026cf36db5ad96377b14b))
* **indicadores:** porta indicadores-360 do Champions para o Promo 360 ([#1764](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1764)) ([425e992](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/425e9920e1d017bd8ba2534b22f70577b2bf910b))


### Correções

* **db:** isentar migration cujo objeto ja esta no schema.sql com corpo identico ([#1762](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1762)) ([d7c6c20](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d7c6c20776224af1873809119e207a75d704a918))
* **gate:** isenta migration cujos objetos ja estao no schema.sql ([#1770](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1770)) ([4f86e2a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4f86e2aff57216d693b4e6a385dd9a5d456882a8))

## [1.19.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.18.0...promo-champions-v2-v1.19.0) (2026-12-23)


### Funcionalidades

* **eventos:** pedido.criado do supply_outbox leva o vinculo do Singu ([#1756](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1756)) ([52f06a6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/52f06a63d2840b0a56a3c5195fe16b0342ee8955))


### Correções

* aplica as 12 primeiras etapas de refinamento de design ([#1754](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1754)) ([aa0d9a7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/aa0d9a719cae9c49c79cc9c6a14746fcf462daa6))

## [1.18.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.17.0...promo-champions-v2-v1.18.0) (2026-12-23)


### Funcionalidades

* **coaching:** mostra na tela a régua do time que a edge já calculava ([#1647](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1647)) ([4e7ddef](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4e7ddef7d91cf863dfe963790970a73205431a3e))
* **db:** aplica as 11 migrations resgatadas das PRs travadas na fila do CI ([#1736](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1736)) ([c35614f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c35614f3d4d8b336dadd9fa0575deb49e78fbf09))
* **db:** gate de DDL respeita migrations (resgate da [#1616](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1616)) ([#1723](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1723)) ([dc44bf2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/dc44bf2f55846d2bf8fe435b816d188121c35058))
* **db:** liga o produtor do auto-teste de integrações, que gravava em tabela sem escritor ([#1674](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1674)) ([18de8e7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/18de8e73414df27aff2956095edde105072191cb))
* **db:** pedido formalizado avisa o Singu pelo barramento (pedido.formalizado) ([#1711](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1711)) ([4fe8490](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4fe8490f33209a97557835ce73f51e3a687d44b9))
* **ia:** o chat das funções passa da OpenRouter para o DeepSeek ([#1712](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1712)) ([7321c24](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7321c2453c560c9c6b7497c5ebcffbfd92665b23))
* **produto:** integra o codigo dos resgates 1612 1626 1665 1675 1678 1679 1681 1682 ([#1737](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1737)) ([1b98d7c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1b98d7ce0466623d8eb8113609b8cd9c1448d5f3))
* **seguranca:** aviso de e-mail de login em dispositivo novo (resgate 1616/1666) ([#1733](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1733)) ([3d3e8a3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3d3e8a3952f48d5521c2f15cb596224c53d8db31))
* **ui:** cadastro de pedido de compra, o escritor que faltava aos painéis de fornecedor ([#1625](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1625)) ([4d7fd19](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4d7fd19cab79e5624d88876febbbfcb7323a6c6d))


### Correções

* **ci:** gate de migrations passa a recusar versão já ocupada por PR aberta ([#1677](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1677)) ([15eab07](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/15eab07ac4f84d7e1a9a5d46e2483b0836c47df6))
* **ci:** main volta a passar no SQL Suites (asserção por nome + snapshot de policies) ([#1743](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1743)) ([62fcd16](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/62fcd1684eac3a8a8a095ebfd253f17848ce8c86))
* **dashboard:** ROI por Vendedor usa a taxa de comissao que o banco paga ([#1661](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1661)) ([97cd6fc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/97cd6fc194d97916cec4fc27c56f2c15e1faa641))
* **db:** botão PDF do Win/Loss passa a entregar PDF de verdade ([#1619](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1619)) ([f17b97e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f17b97e1e42d35941e81ebb289ccb0de7a511671))
* **db:** devolve a saída da etapa de cadência, arquivando em vez de excluir ([#1622](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1622)) ([d15339e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d15339e3f796740627ffa40db62293019385159b))
* **db:** editor rápido de valor no card do Pipeline passa a gravar ([#1653](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1653)) ([74e62ad](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/74e62adcc44326710e3a22dca1dc0a5da3813603))
* **db:** exceção comercial passa a registrar quem decidiu ([#1614](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1614)) ([61ebda2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/61ebda21e3550b71be619177452b8be01410152f))
* **db:** exclusao de orcamento leva junto a prova da RN-24 e a cadencia ([#1746](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1746)) ([cefdb48](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cefdb48802f7bd7bafc15439d699b2b24183cc15))
* **db:** limita UPDATE da auditoria de follow-up a status e retry_count ([#1627](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1627)) ([5af6e94](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5af6e945b75634d64f1c4da172b4ca4e61b345e6))
* **db:** link de relatório passa a recusar origem fora dos domínios permitidos ([#1645](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1645)) ([931b021](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/931b021e098a1dd32e0d09d1c622d12fa750c4aa))
* **db:** reaplica a guarda de papel do import de feriado, que ficou só no repo ([#1591](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1591)) ([da1d2b0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/da1d2b007c0b97e7d36a85725407509950687f0c))
* destrava o aviso de conta bloqueada na tela de login ([#1592](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1592)) ([1ee4aac](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1ee4aac532b720f8e85da7aef9875b74a1e49580))
* **hooks:** horário de silêncio do push passa a valer para o aviso do navegador ([#1650](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1650)) ([26c6195](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/26c619563acbfa15b3461a231a587b4810c03102))
* **ui:** botão de timestamp da Inteligência Conversacional passa a mover o áudio ([#1652](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1652)) ([7be1f23](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7be1f231d43bdb10b48c1c8cb7d8d2b3507f3574))
* **ui:** limiar de alerta do SDR passa a ser lido e comparado com a taxa real ([#1657](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1657)) ([e4b69ef](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e4b69ef30e9443abfcca513147ce9a0dfa6d99e7))

## [1.17.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.16.0...promo-champions-v2-v1.17.0) (2026-12-17)


### Funcionalidades

* **cadencias:** resgata versao imutavel, historico, regras de parada e arquivamento ([#1554](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1554)) ([a027778](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a027778204aba3bcd733979e01d1c5a0ca679707))
* **cadencias:** versao, historico append-only e regras de parada ([#1504](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1504)) ([183d9c4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/183d9c48b6da785170a5daca704de1d609ce021e))
* **comercial:** alcada de desconto parametrizada com fila de aprovacao ([#1506](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1506)) ([#1541](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1541)) ([8220d5c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8220d5cf72702ce59de5855a718260f8d9953ee1))
* **comissao:** provisao na formalizacao e comissao firme em 15 dias ([#1508](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1508)) ([#1543](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1543)) ([846ed08](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/846ed086058cac344a425b225bcc8314825054e4))
* **crm:** admin enxerga evento de win/loss que saiu sem assinante ([#1576](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1576)) ([e7a8856](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e7a8856ce9d6cb4ddbc60919bb803754466daff5))
* **crm:** calendário de feriados ganha tela e fecha a importação para vendedor ([#1586](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1586)) ([e7394e2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e7394e24356e514c7926703ea52b121a4ce76a24))
* **crm:** detalhe do orçamento avisa se o desconto cabe na alçada do vendedor ([#1569](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1569)) ([38705e3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/38705e32789da8b53aacd422de434a97aee750d1))
* **crm:** exceção comercial ganha porta de entrada no pedido e fila de frete ([#1578](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1578)) ([0611d50](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0611d50d7c1ef284d9dcbed8fbcdeddd566d9584))
* **crm:** fila de excecoes de prazo mostra quem decidiu e o que mudou ([#1575](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1575)) ([113dc4b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/113dc4b307e5ee2a42024d6d1882faa3ccb91e0d))
* **frete:** política de frete ao cliente com versão imutável, motor de regras e simulador ([#1505](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1505)) ([78d51f0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/78d51f06a07fd0deca4ce1e78a57ec675db0576f))
* **integracao:** receptor do barramento de eventos do ecossistema ([#1538](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1538)) ([bc26504](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bc2650463ec1fba66622153abda6a7074bec6f4a))
* **integracoes:** recebe sinal "pode fechar" do Zapp e abre tarefa para o vendedor ([#1509](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1509)) ([7f21a3f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7f21a3fa170d01830585305f5d5224e2a0970060))
* **pedidos:** item do pedido nasce completo com tecnica, cor e local do orcamento ([#1507](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1507)) ([#1542](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1542)) ([4e8c935](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4e8c935e3c536b2ae026c2ae08a687370f0cf345))


### Correções

* **admin:** reiniciar estatisticas de queries passa a avisar quando falha ([#1524](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1524)) ([26d2f4e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/26d2f4ec84a81f3b6135cdbd787010b6cce65982))
* **alertas:** falta de RESEND_API_KEY alerta uma vez por execucao, nao a cada chamada ([#1526](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1526)) ([21c33fe](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/21c33fea0dee7ec94370af696b3fe4e233530243))
* **ci:** schema.sql e types.ts acompanham a D080 e destravam o gate ([#1534](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1534)) ([a61219b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a61219b5674d04b2b3e180ac614ae9382db9ebb0))
* **clientes:** cadastro importado passa a aparecer no CRM local ([#1530](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1530)) ([3a438fc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3a438fca8b2b7887715eaa0aa04f858a49127892))
* **db,auth,tests:** reconcilia ledger, devolve EXECUTE do lockout ao anon e conserta as suites SQL ([#1580](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1580)) ([2feb019](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2feb01944e3f466e5a60082a0815421ff20c9292))
* **db:** ALTER TYPE do coordenador_comercial depois da criacao do app_role ([#1539](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1539)) ([6a7925d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6a7925d9b30c52af240bf0c3ac511e657156e156))
* **db:** auditoria e registro de integracao deixam de ser apagados por idade ([#1540](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1540)) ([75371ba](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/75371ba77b8b58b3c0bbed5483b3416c06bb78f1))
* **db:** fecha a consulta anônima do lockout de login ([#1559](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1559)) ([be7e561](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/be7e56156a91e887410d0275d96b0c4f52f25fb9))
* **db:** restaura GRANT de get_login_lockout_status para anon ([#1581](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1581)) ([93ad059](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/93ad059aceb87de0ef0b83e490d2b71c228c4250))
* destrava o SQL Suites (snapshot de policies + assercao do lockout) ([#1585](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1585)) ([38b3290](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/38b3290f57ff85f063ec4497a6641571824bbd4f))
* **edge:** receive-catalog-sync recusa estoque negativo e nunca grava negativo ([#1521](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1521)) ([eb7d7c2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/eb7d7c2a4ffddf88bfc5b4490ced9514615912fd))
* **edge:** remove any do admin em decideCaller e torna o teste independente do runner ([#1536](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1536)) ([6ddf85b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6ddf85b3c18cca3716b79384abf565ab5e66b0ea))
* **gate:** funcao publicada fechada nao e mais erro de superficie ([#1527](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1527)) ([5315861](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/53158617ecdf6d9526b9a395d5c63b573a8a2821))
* **gate:** REVOKE TRUNCATE e trigger ON TRUNCATE deixam de reprovar migration ([#1528](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1528)) ([96b93a0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/96b93a00b800fe53bb126e320a65664704775aef))
* **inventario:** regenera rotas.json apos as rotas novas da main ([#1544](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1544)) ([29b0c39](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/29b0c39b6f5ff160d14d0f418b57b68f0b1d324a))
* limpa o lint herdado da main, conserta o gerador do schema e divide AlcadaDesconto ([#1553](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1553)) ([61393be](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/61393bebbf509a76a04729c12b955cc8b9589148))
* **pipeline:** mover em massa para Perdido exige motivo da perda ([#1522](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1522)) ([1ca6ce2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1ca6ce2dbe9748591430bb12f50d46bd8d3ec9c1))
* **premiacao:** premio de rank_top passa a usar a regra do ranking da tela ([#1531](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1531)) ([64d6a43](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/64d6a4312e3816775a2f2c20b7b22b0bb7933278))
* **quotes:** item invalido na cotacao do Gifts vira 400 em vez de derrubar a sincronizacao ([#1523](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1523)) ([918bb60](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/918bb608d073bdad30bc2216dfde08aa8f7db63f))
* **schema:** schema.sql restaura numa base vazia (D075) ([#1532](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1532)) ([42cdab9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/42cdab95c3afa833f3fb5749c80d6c3b50f58293))
* **security:** allowlist de JWT anon fica restrita as 5 migrations historicas ([#1529](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1529)) ([6e87191](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6e8719114d076fcca7a43c3501d7a9daafb79d5d))
* **ui:** telas de frete e prazo passam no lint e nos tipos da main ([#1537](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1537)) ([19bb0db](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/19bb0db5e6b7745096dd4b0f2344f321abe2acc3))
* **v4-callback:** dispatcher aceita CRM_CALLBACK_API_KEY quando falta V4_CALLBACK_API_KEY ([#1533](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1533)) ([8ff51e6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8ff51e6e985d62f5575ef715790714aa9346c8be))
* **winloss:** cron diario de win/loss deixa de levar 401 e passa a rodar ([#1525](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1525)) ([6e34a06](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6e34a064f53ae0fe1ce540cbfff3be54fa1a4c65))

## [1.16.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.15.0...promo-champions-v2-v1.16.0) (2026-12-14)


### Funcionalidades

* onda G consolidada sobre a main (212 arquivos, fontes unicas) ([#1495](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1495)) ([cc67390](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cc673907e0be0a698ae6133498560b89b5ef782b))


### Correções

* **ci:** ubuntu-latest nos runners; ubuntu-24.04 nao aloca maquina ([#1487](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1487)) ([8dd6552](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8dd6552f79cdbdced047080fc0dd89c376b852ee))
* **deps:** volta typescript para 6.x (o 7 removeu a API JS usada por codemod e eslint) ([#1493](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1493)) ([5ec0279](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5ec027982e86b5a8c123dc99ae9a94c607af14d7))
* **vendedor:** vinculo do vendedor do Gifts pela chave que o CRM usa ([#1491](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1491)) ([9e99579](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9e99579633936bf1b9c29c5cbe943d2e0e093e09))

## [1.15.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.14.1...promo-champions-v2-v1.15.0) (2026-12-14)


### Funcionalidades

* **comissao:** fonte unica para a taxa que a tela estima e o banco paga (etapa 042) ([#1311](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1311)) ([adad0e1](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/adad0e169be38e577360598143ba6ccbf3079338))
* **gamification:** aviso +XP na tela quando o vendedor ganha XP ([#1427](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1427)) ([4964789](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/496478988a1a3bd57ed06c0d08d278b629132502))
* **hooks:** card Performance Queries do /admin passa a medir as consultas reais ([#1429](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1429)) ([ba5bf01](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ba5bf01ccff8ddbe843949c109f9f555d51837b2))
* mostra a condicao da pista em toda tela que monta a Arena ([#1380](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1380)) ([bd61168](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bd6116882f34111c5a6481a669c03a06fbfa5a27))
* **qa:** verifica a superficie publica contra o config.toml (etapa 161) ([#1326](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1326)) ([1ac0a65](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1ac0a659f849b4519a707ece5aaffc91fed78524))
* **ui:** tela para inscrever contatos em sequências ([#1428](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1428)) ([b5821bd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b5821bd50c50bc454fbcde092a73d6946938ab11))


### Correções

* **banco:** restricoes de valor em commissions e quote_items (etapa 079) ([#1283](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1283)) ([04f23bb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/04f23bbed5367de87abda1b5d2dcbcf0c92092ec))
* **ci:** deno.lock do Dependabot volta a ser regenerado (etapa 254) ([#1333](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1333)) ([362acab](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/362acab72b61f2b055e53b8ddb73a587414b5519))
* **ci:** webauthn importa a versao do lockfile e registra check-public-surface ([#1398](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1398)) ([39b1ea7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/39b1ea741addce434e04f42ec8a434dbce4abae1))
* **dispatcher:** devolve o timeout por funcao ao post_internal_edge_job ([#1287](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1287)) ([a0fce19](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a0fce1957c289920702084efc2e228173720bff4))
* **e2e:** guard de rota com sessão real e types.ts sincronizado com o banco ([#1289](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1289)) ([7f11570](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7f1157007e9e0748392bebd50e5ace753a1bba06))
* **edge:** alinha a versao do simplewebauthn na funcao webauthn com o package.json ([#1404](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1404)) ([e0555f4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e0555f4adb6cafc859cdb3b2587ec77e17841d7a))
* **quotes:** aceita status converted no quotes_status_check ([#1312](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1312)) ([56bb01a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/56bb01a8a7b7ee34306e94686100109621596cdc))
* restaura verificacao real nos fluxos centrais (etapa 143 / A-142) ([#1423](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1423)) ([88e21c0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/88e21c0414bd18aec20f6a7fd97ca4bee4c09f4a))
* **types:** remove colunas duplicadas de commissions no types.ts ([#1308](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1308)) ([ee9cf92](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ee9cf92b1e6b44e4634f6b5e259ca37f7a43fc44))
* **types:** remove needs_review/review_reason duplicados no types.ts ([#1288](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1288)) ([7fc8013](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7fc8013077fa94f6bebbb5ea99dc10b689b1384b))
* **vendedor:** recusa id que nao e UUID antes de montar o filtro ([#1295](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1295)) ([2b7d17b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2b7d17b928008e713c2b61bfddc71af4780a921e))


### Performance

* **painel:** coalescer as invalidações em tempo real do KPI (etapa 170) ([#1334](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1334)) ([d6c20dd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d6c20dd2cb2cd74e1ad25d5eeb34db2f479cce1e))

## [1.14.1](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.14.0...promo-champions-v2-v1.14.1) (2026-12-12)


### Correções

* desarma o DROP das tabelas orfas classificadas ([#1278](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1278)) ([f6f859c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f6f859cc8e8c8a2906589261c4bfc3d5d3f0f4cd))
* torna aplicavel a FK da trilha de conversao de orcamento ([#1275](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1275)) ([f1515fb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f1515fb434e5f0d107061204f5f7fbc85f5435ba))
* **types:** types.ts descreve commissions.needs_review e review_reason ([#1301](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1301)) ([d8d94a8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d8d94a80cf9dafda2fc3a137071edf37b8b24e5b))

## [1.14.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.13.0...promo-champions-v2-v1.14.0) (2026-12-11)


### Funcionalidades

* **cadences:** aplica as regras de frequencia no envio ([#1159](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1159)) ([ac54226](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ac54226d667b8f32162c599fac5610d22554c5dd))
* dá uso real às tabelas e funções órfãs (UI, hooks e regras) em vez de descartá-las ([#1165](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1165)) ([abc98dc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/abc98dc9bf6c28ed5dd098bf5e933b7796abd8bf))
* **db:** resgata as migrations que nunca chegaram a main ([#1157](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1157)) ([e57c3a2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e57c3a2c762f36f4069f202d6ac7a68b99a3924d))
* **schema:** resgata guarda e gerador do schema.sql da [#1127](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1127) ([#1181](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1181)) ([cd40b73](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cd40b7343b507e8e611268688ecb69da4f5a8303))
* **sync:** espelha catalogo do Gifts V4 e cadastro de cliente no Singu ([#1161](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1161)) ([8265494](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8265494e5d4b37e7e64dd22749812a184fd581d2))


### Correções

* **ci:** deno test do receive-catalog-sync precisa de --allow-net ([#1228](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1228)) ([6927d0f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6927d0fd79272dc5d17d28f8b9f155d01199047c))
* **ci:** registra check-migrations.test.mjs no automation.config.json (corrige PR [#1222](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1222)) ([#1233](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1233)) ([4d0ff21](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4d0ff21124a02e2154fe56ed284ee7ef04d18a10))
* **ci:** workflow do dependabot deixa de falhar em toda PR (etapa 254) ([#1134](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1134)) ([5b13e33](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5b13e33bdad36c840cebe0b9bdd66d213b87703a))
* **db:** agenda o cron que drena a fila de vendas para o Finance ([#1150](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1150)) ([bfe7f31](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bfe7f319beef15f61de06d75ca9d37f8e9932eb0))
* **db:** allowlist de cron reconcilia a tabela, nao a ancora morta ([#1178](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1178)) ([29da585](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/29da585a3b997bea71dabf224589b80e723e2b82))
* **db:** cadence_tasks_status_check aceita processing/failed (EX-05) ([#1226](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1226)) ([ec8b895](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ec8b8957e41011e7e51a71bebdd6e3f1379e65c6))
* **db:** consolida 24 PRs travadas por colisao de versao monotonica das migrations ([#1232](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1232)) ([ad16d64](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ad16d6487f26adc8f968ad6a87632f5c403dcf48))
* **db:** finaliza as automacoes que nunca chegaram ao cron ([#1151](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1151)) ([1e3cee4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1e3cee426d94cc221b17139f27b74642c36a7eb4))
* **db:** nao apaga update_lead_score, funcao viva chamada pela UI e pelo agente ([#1174](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1174)) ([7eba520](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7eba520a3a6943422791da253aa5cd8bccd21f05))
* **db:** papel anonimo perde acesso a cadeia de orcamento e pedido (etapa 026) ([#1139](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1139)) ([e928db1](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e928db127c2721ed45aea467571bf7db515fc55a))
* **db:** rejeição de orçamento grava motivo em sales.loss_reason (EX-07) ([#1225](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1225)) ([b13b32e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b13b32eb5259bcee1c9dcde35e368225a3970a5a))
* **db:** remove funcoes quebradas e fecha a guarda nula da gamificacao ([#1011](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1011) [#1012](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1012) [#1016](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1016)) ([#1074](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1074)) ([3d59037](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3d5903783c6e30e19eeb7a4cc57716df98d960b7))
* **db:** renumera migrations das PRs [#1214](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1214) e [#1215](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1215) (colisao de versao) ([#1231](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1231)) ([b4187d0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b4187d0e0b2a5063b96885be6ddd42de6ddd6d2f))
* destrava os dois gates que estavam vermelhos na propria main ([#1164](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1164)) ([f28693a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f28693a863ff0b0e3e6f3fed94f97a2a2c8173f4))
* nome acessível no slider de simulação do ticket médio ([#1169](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1169)) ([7879c85](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7879c8522c2ab192c4afb933a709f02734c2d85d))
* recupera Etapas 034/011/037 de agentes anteriores (alerta de e-mail, ranking mensal, gate schema.sql) ([#1273](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1273)) ([47fd568](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/47fd5685bf42e25f2301ae196d5cdafe0ac3dac0))
* relatório público recusa origem fora da lista e limita acessos de forma persistente (etapas 030 + 031, contém DDL) ([#1168](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1168)) ([e9cb6df](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e9cb6dfa77562ef7e08ce226cc213838b7eef5fa))
* **rls:** migration remove policies permissivas de nps_surveys e commercial_approval_requests ([#1230](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1230)) ([aa3f3cb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/aa3f3cba49f51bd25e3895a3f2f1bb9a77de36c0))
* sincroniza types.ts com o banco real e esvazia PENDENTES_DE_MIGRATION ([#1180](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1180)) ([f329ae6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f329ae6f7a1e0d7798db6e15d3382a07ac2ea132))

## [1.13.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.12.0...promo-champions-v2-v1.13.0) (2026-12-06)


### Funcionalidades

* **admin:** painel mostra entregas travadas e religa integração bloqueada ([#1069](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1069)) ([8c6ef7f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8c6ef7fc8953f83b4b305ac01dc41912f7cd50c6))
* **bi:** comparativo com o período anterior nos relatórios ([#1024](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1024)) ([6a38e46](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6a38e46604630376977b3cd51f6c451beebf14bd))
* **crm:** vendedor corrige cliente e produto do negócio próprio ([#1023](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1023)) ([ef5a51e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ef5a51e771e18d40ecd6ea532dce20d8d603ef12))
* **hooks:** ditado por voz funciona em navegadores sem SpeechRecognition ([#1019](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1019)) ([f72c2c5](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f72c2c542ac87700dadb4ef8bde5640cfcc031c1))
* **menu:** 21 telas prontas ganham entrada no menu lateral ([#1059](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1059)) ([545c732](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/545c732db82b123b34a217ae79f63240133a5905))
* taxa de conversao por mes deixa de ser zero e ganha tela no BI ([#1056](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1056)) ([ec97b30](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ec97b306014975d1ae64fef75e2459c2430d0e54))
* **ui:** resumo de entrega por lote no histórico do Composer IA ([#1021](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1021)) ([ce6969e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ce6969ecb011a32bd04c15a3a481f676f444bdb9))
* **ui:** tela dos domínios liberados para webhook de saída ([#1025](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1025)) ([50b6aae](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/50b6aae81c518a5cf2557593f2c382498d3d1343))


### Correções

* agenda separa falha de leitura de dia sem compromisso ([#1050](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1050)) ([f95ff42](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f95ff42691227fc2ecc9ed52b407cc3e39288a4c))
* analise de performance do pedido usa dado do cliente ([#1044](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1044)) ([c454313](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c45431304d2189bcb267c579c92eb53a555ff42e))
* bi deixa de contar venda excluida como faturamento ([#1060](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1060)) ([0bc37fc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0bc37fc87ead537ea274489267a7c3d599573586))
* cadencias separa falha de leitura de lista vazia ([#1068](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1068)) ([448df68](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/448df68223a86f7ce64185d126b53b6b15c02f69))
* card da arena usa XP real e deixa de sortear reacoes ([#1045](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1045)) ([bcf68a0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bcf68a03acc5c4c321c16de15819614d664b3372))
* catalogo de produtos separa falha de leitura de catalogo vazio ([#1051](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1051)) ([884bf5c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/884bf5c6bee1d2d69fe8423962d205760feb125a))
* **db:** remove a funcao auxiliar actor_autenticado e destrava o Types Drift ([#1000](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1000)) ([5e849cd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5e849cd1ab94a49deb04aa5f1b1d08140105b112))
* **edge:** relatório agendado só consulta entidade da allowlist ([#1061](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1061)) ([4916ea3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4916ea3137458a879ad1a1ca971af11f7c64389a))
* falha de leitura nao vira premiacao vazia no admin ([#1058](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1058)) ([e9ab140](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e9ab140b6c279b460476d0cb07b7bc73a7fa320f))
* funil de e-mail usa taxas reais em vez de valores de maquete ([#1037](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1037)) ([d458729](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d458729b5f383285093f6d8694ff51d947827f2e))
* funil do BI passa a contar oportunidade em lead e prospecting ([#1052](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1052)) ([0e3657c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0e3657c737439ddd7ed610af8350774a7a4f4be5))
* historico de alertas SDR separa falha de leitura de periodo vazio ([#1048](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1048)) ([c1ea178](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c1ea178b64debe47fa88089a58ec5478b6217d05))
* **hooks:** comparativo semanal mede receita pela data de fechamento ([#1035](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1035)) ([b4fe49b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b4fe49b9bf0c47feea06e9d281d56fd09c27c7a3))
* log de atividades separa falha de leitura de dia sem registro ([#1053](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1053)) ([7980c09](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7980c0980058593738a146b5943a534f453067cc))
* ltv por segmento ignora venda apagada e avisa falha de leitura ([#1072](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1072)) ([871a9b8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/871a9b810b85aa1f53db22c57a4051f0382d4579))
* mapa do comite usa stakeholders reais no resumo ([#1047](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1047)) ([6235c05](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6235c05374ae70df642b551fac71ebf2ee34955c))
* notificacoes separa falha de leitura de lista vazia ([#1065](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1065)) ([5006eee](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5006eee60a1bc9be8fc8872ce241b0a68c0ef925))
* paineis de atividade nao mostram zero quando a leitura falha ([#1054](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1054)) ([90ffbb6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/90ffbb624b3960b65cec423534441ccaaad9a67e))
* painel de nps avisa quando a leitura falha ([#1070](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1070)) ([bfc22d2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bfc22d2eee05f6eaf451473336f89ee9a0793485))
* painel de SLA conta so negocio aberto, sem ganho nem perdido ([#1042](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1042)) ([018af19](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/018af19ce1320d189304c7bf609cf5d9223ca01c))
* painel de SLA usa os prazos da tabela sla_policies ([#1046](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1046)) ([a5e62e0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a5e62e07f762554fd3e1a4c03385b6cc90059f9d))
* **race:** rivalidades voltam a aparecer na arena ([#1073](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1073)) ([e0ce927](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e0ce9272fd336d7282e7b17f6c392cab78c5b495))
* relatorio executivo nao mostra numero inventado ([#1066](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1066)) ([14cec7c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/14cec7cb26ce71da09c2b1fff3f02c8d0119c338))
* roi por vendedor nao mostra numero zerado nem venda apagada ([#1071](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1071)) ([9a79259](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9a79259ed02185b528f3b766682ca91c08ca6b31))
* tela de Clientes distingue falha de consulta de base vazia ([#1038](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1038)) ([ade68c2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ade68c2b8777368475313719dd62fde2d896464b))
* tela de contas estrategicas separa falha de leitura de base vazia ([#1041](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1041)) ([6ca13ea](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6ca13ea9d142b89da6f1b8a8d659845491456f8b))
* tela de Estoque distingue falha de leitura de estoque zerado ([#1040](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1040)) ([6eccf13](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6eccf134becbce652171c99d8c2627c28c356e85))
* tela de Orcamentos distingue falha de carga de lista vazia ([#1039](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1039)) ([51e1389](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/51e13890f62a838f77e73e28a67eccf586262122))
* telas de BI nao mostram zero quando a consulta falha ([#1049](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1049)) ([96bd6a8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/96bd6a8f6f85e08a531325d33e271546757b0988))
* tendencia do periodo separa falha de leitura de periodo sem venda ([#1067](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1067)) ([8004feb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8004feb4900c099a757fbe119e35d2e3e15215b6))
* **ui:** aba Performance do Sales Enablement usa dados reais ([#1026](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1026)) ([f5bd642](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f5bd6423396c8336bce5fc0b6bb94b9af6e46713))
* **ui:** barra da temporada usa as datas reais da temporada ([#1027](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1027)) ([b630f37](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b630f37801fbd3e0d112f272b43c20791b511241))
* **ui:** comparativo semanal mostra carregando e erro em vez de numeros fixos ([#1030](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1030)) ([89251fd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/89251fd8f4bea1ca8a64b762cb0ac381922926b2))
* **ui:** funil do dashboard mostra so etapa aberta e na ordem do funil ([#1036](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1036)) ([b14e26c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b14e26c2aa698e8dc650d5aab20d2d0f8c83e677))
* **ui:** heatmap de sazonalidade calcula o pico em vez de afirmar 3.4x ([#1029](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1029)) ([65559be](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/65559be451d49d8408b3cd819eeb9526c1521a4b))
* **ui:** previsao de vendas usa pipeline aberto e acuracia medida ([#1033](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1033)) ([641f132](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/641f132eb08842c791f14ff54defb3dd288a72b4))
* **ui:** pulso da Arena para de inventar horário e evento social ([#1028](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1028)) ([6fa0cba](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6fa0cbab802c0c8f761e466010b852200f7e6c1f))
* **ui:** remove selos de versao e nota 10/10 inventados ([#1032](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/1032)) ([c845752](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c8457524c19336ac1fb130cf1d753af42afd74de))

## [1.12.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.11.0...promo-champions-v2-v1.12.0) (2026-12-05)


### Funcionalidades

* **admin:** botão para reexecutar o backfill da sequence de conversão ([#921](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/921)) ([cf3d2c2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cf3d2c2ecb98e17b0526c27b6756adf5f000106a))
* **crm:** registra o motivo da perda, a entrada que faltava no win/loss ([#889](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/889)) ([d3f027e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d3f027e11fda56791f1e1bc00a8b0457c0ee6cfa))
* **crons:** agenda crons de Customer Success e aceita cron nas expansões ([#973](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/973)) ([0f9639f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0f9639fdef6216719a51da71506c6fb72372fde7))
* **db:** resgata as 18 automacoes orfas da [#940](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/940) (agendadas e dentro do baseline de lint) ([#968](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/968)) ([d9557db](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d9557dba709054e3757cc030a67dfdf782045d9a))
* **gamificação:** grava a rivalidade da temporada ao escolher o rival ([#928](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/928)) ([3f6da4d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3f6da4d309fa3aa0cfede26cf4a78c53c87b5a73))
* **lgpd:** varredura automatica de PII em JSONB livre (F2720) ([#958](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/958)) ([7bf60af](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7bf60afae1ee928fee78e615be2e76b9e7d7f626))
* resgata a pilha de 11 PRs do agente (MFA SMS, ai-gateway, secrets-health, Bitrix fora do cron, etapa 26) ([#965](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/965)) ([b7d0d38](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b7d0d3819b6de853bec318b5dd0b6ee612674d3f))
* **sec:** canario USE_USER_CLIENT_ passa a existir de verdade (SEC-08) ([#957](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/957)) ([27551fb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/27551fb66b15c9909e7869f4fae253e3aca1bd70))
* **segurança:** timeout de inatividade de 30 minutos valendo em todo o app ([#924](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/924)) ([21e6cb3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/21e6cb3671c6144a3515fc928fba338fd7304b56))
* **services:** resgata os webhooks de saida com produtor real (fila webhook_outbox) da [#884](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/884) ([#967](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/967)) ([d5e21f8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d5e21f8e8963cf1e372d2d18736d50c540f89b2f))
* **ui:** botoes Log Call/Email/Social do SDR abrem o registro de atividade ([#943](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/943)) ([025787c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/025787cf76b179edd152e78b978bf7de206bdbc3))
* **ui:** importa XLSX e exporta em XLSX/JSON na tela de import-export ([#942](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/942)) ([60885cf](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/60885cfc49a45fe971b1b0e5a457c632f6d51905))


### Correções

* **auth:** matriz de permissoes passa a ter efeito de verdade ([#902](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/902)) ([9ea7d75](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9ea7d75aaacb5d604a6b3213f542a741c19ce061))
* **bi:** ciclo de vendas e objecoes param de afirmar numero inventado ([#887](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/887)) ([21dbb55](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/21dbb555e86942351a5753b949cfe17f7f426643))
* **bitrix24:** so anuncia autorizado quando o par de tokens novo foi gravado ([#978](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/978)) ([9ebb847](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9ebb847edd66bd4c9479220225deada043bd3aaf))
* **ci:** destrava o Lint & Type Check que bloqueia todas as PRs (TS2550 + ratchet) ([#959](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/959)) ([b37e628](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b37e628fa9c189909a99a5822782d790026eb9ea))
* **ci:** drift de types aceita migration marcada como pre-migration ([#975](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/975)) ([324ed86](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/324ed8639fccbfb584c06765c4147dbe4ff167ab))
* **crm:** aprovar orcamento para de dar erro vermelho na tela ([#892](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/892)) ([9cc7ea8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9cc7ea8dfc44ce9bd4a2df0b44a98ea2fb42dadb))
* **cron:** agenda os 6 crons que as branches de agente nunca agendaram ([#976](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/976)) ([d39ef2b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d39ef2b7c44d8ac6080258916ca821194b70d65d))
* **cron:** deal-risk-digest deixa de responder 401 ([#922](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/922)) ([a434ca8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a434ca893fd6118752c97aba9896afa34531e265))
* **db:** action item da gravacao vira tarefa e para de estourar 22P02 ([#900](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/900)) ([8b4076a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8b4076aa7fd3c52a5942bf14394a00169ca44b40))
* **db:** conquista, coaching e território param de ignorar a venda closed ([#962](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/962)) ([a8a28dc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a8a28dc6e4bcc343684354c311319dc817749444))
* **db:** corrige rpcs que apontavam para deals/activities_archive inexistentes ([#938](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/938)) ([adc1191](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/adc119118cb859132e6bc11846ba3f066c2d678a))
* **db:** crons de risco e retry passam pelo dispatcher com auth ([#918](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/918)) ([9bcaf09](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9bcaf09d12a44887c16ad82c2403b4492511fbe4))
* **db:** vendedor para de escrever o proprio saldo de giros e de forjar login ([#888](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/888)) ([7d676be](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7d676be3a8ac8a7203b3b7b60f8a8aa9448ce13c))
* **db:** verificacao de TOTP volta a enxergar a pgcrypto ([#885](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/885)) ([717733a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/717733a7e4d3c0849b26206851c937fcb15ce3b7))
* **edges:** job de cron anonimo nao consulta o banco antes de negar auth ([#964](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/964)) ([83ac509](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/83ac509eba0ef6c7bf4ac2985fcb6a2bf315e2cd))
* **gamificação:** evita setState depois de desmontar nas animações de celebração ([#926](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/926)) ([5a022e4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5a022e4a0d46180320d6345b84c729cb3ed59b92))
* **gamification:** overlay de level-up so aparece quando o nivel sobe ([#890](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/890)) ([eba102d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/eba102dc43784d64e136a0a34b05eb5babef365f))
* **helpdesk:** migration de unique de tickets usa versao livre e nao colide ([#963](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/963)) ([46f2b39](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/46f2b392efc84f6ac2ccceb75b090fab0222ec04))
* **hooks:** tarefa de cadencia pausada sai da lista e do contador do SDR ([#897](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/897)) ([416c00d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/416c00dd00afaea25dd9c98b25e6b505194eb741))
* **sales:** forecast deixa de zerar o score e gate novo barra tabela inexistente ([#960](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/960)) ([d748c39](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d748c39b4d3733704f732bc8325a12e72b537b9c))
* **seguranca:** resgata auditoria que engolia falha e revoga anon em DDL novo (ex-[#947](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/947)) ([#970](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/970)) ([0d58dec](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0d58dec521832f85aa35197dc2bb7533c4f188af))
* **services:** helpdesk-sync para de jogar todo ticket na primeira conta ([#877](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/877)) ([6c88fbf](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6c88fbfc505f9c4dd554a579384e06dc812acb16))
* **services:** ranking-api volta a ser alcancavel pelo proprio token (verify_jwt=false) ([#956](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/956)) ([babc17c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/babc17cd2d6261dd6a0af1a70fb06134d1f00ebd))
* **services:** resgata o link do PDF do orcamento (host validado + URL assinada) da [#905](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/905) ([#966](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/966)) ([1b8de8b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1b8de8b252e2b4edbd2c2aed4638961a898d5863))
* **suppliers:** painel de alertas de preco deixa de ficar desatualizado ([#920](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/920)) ([651ed5a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/651ed5a43f60e4110de2dbd7d985fd42ffb0efb1))
* **ui:** hub de precificacao volta a passar as props apagadas pela [#217](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/217) ([#896](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/896)) ([ec595f7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ec595f7d42f630bd240e19473b0e38fb3fbeabab))

## [1.11.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.10.1...promo-champions-v2-v1.11.0) (2026-11-28)

### Funcionalidades

- análise de crédito da 1ª venda — estado aguardando_credito, outbox e callback do Finance ([#761](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/761)) ([a751303](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a7513039cc1abaac13d3f2c8146b1e09af1694fb))
- convite para criar a primeira passkey apos o login ([#771](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/771)) ([41e6e0e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/41e6e0e219d0cd8644f3d824ec7bb9f9c98aa04a))
- playground da ranking-api para integradores ([#773](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/773)) ([c46e5af](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c46e5afa093cfbe6a7c85b78c7b45fa27261801b))
- preferencias de push (categorias e horario de silencio) ([#770](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/770)) ([dc8ce3c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/dc8ce3cbc3b966578be08ea8e09e54d42b6f47ac))
- tela admin da fila de análise de crédito da 1ª venda ([#766](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/766)) ([d1aa531](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d1aa531f96ab33123f0acbd7325a535c0f3bb161))
- tela de Momentos Críticos para os alertas de chamada ([#751](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/751)) ([fd3079d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fd3079d658744f8370f7bb8c697cbefea4a987c0))

### Correções

- conserta contratos do front que consultavam relacoes inexistentes ([#755](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/755)) ([d2fad00](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d2fad00f44d3e757ea14b43c5cfb71546199ce76))
- da rota e link ao hub de insights conversacionais ([#768](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/768)) ([4f2fc32](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4f2fc32d8cb1893cb2e751e0e136e797ff16ff28))
- desafios do vendedor logado e religa paginas sem caminho no menu ([#753](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/753)) ([fd79e14](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fd79e14efabba7cc720b1291db3cf85ae21d47c0))
- estabiliza guard-rail de soft-delete de activities no CI ([#760](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/760)) ([9504215](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/95042153465a41f06a9320a6beff7434f3d0c53f))
- painel de integracao le os logs reais de email ([#758](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/758)) ([bae0352](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bae0352ac66f134078cb944790e2c68d2c15071f))
- painel de integracao so aparece para quem pode ler os logs ([#759](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/759)) ([b224603](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b2246034b146c0e19cca729227a2b611d4537856))
- relatorios de funil e cohort em rotas proprias ([#769](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/769)) ([4dbfb77](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4dbfb77c6862050db5bd49ec3bb6417200b396b9))
- religa no menu 9 paginas de gestao e admin sem caminho na UI ([#754](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/754)) ([c69ce04](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c69ce04334314763108ed04953211ac8ef5c9107))
- restaura escrita bloqueada por RLS (cadencia, follow-up, conversas e error_logs) ([#756](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/756)) ([c720950](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c72095095217bc55427854b9c5666b556c8d3113))
- tira a escrita de log e de tendencia do navegador (etapas 052 e 053) ([#757](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/757)) ([5f1c0cd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5f1c0cdbe239affbd4eaecb679b0f48ecff44d0c))
- tira a leitura anonima das metricas de conversao e do SLO ([#763](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/763)) ([42e1045](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/42e104500c0a795a8caaa88563a8de623dd30932))
- tolera concorrencia no invariante de sequencia do stress de conversao ([#762](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/762)) ([736d7cc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/736d7cc3569a17a757ab3b3f8688f754eccd74d1))

## [1.10.1](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.10.0...promo-champions-v2-v1.10.1) (2026-11-26)

### Correções

- doc de integracoes descreve o throw que nao existe mais no notify-v4-quote-status ([#749](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/749)) ([b564fa6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b564fa6a44e77bd32a09eefe8062f2fb21cee322))

## [1.10.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.9.0...promo-champions-v2-v1.10.0) (2026-11-25)

### Funcionalidades

- enfileira no Supply os pedidos pendentes que ficaram fora do gatilho ([#743](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/743)) ([d7d7f73](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d7d7f739bc65a3ceee5d77676709a8365fe059e0))

### Correções

- restaura timeouts de DNS lento derrubados pela 20261127000000 ([#742](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/742)) ([4565034](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/456503415639eadafe23010d05805c26c1061119))
- timeout de 60s para o cron supply-dispatch ([#736](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/736)) ([a4084fb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a4084fb5b2e15144e907f17897ec46f2bba83ee6))

## [1.9.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.8.0...promo-champions-v2-v1.9.0) (2026-11-24)

### Funcionalidades

- aciona o Supply quando o orçamento vira pedido ([#731](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/731)) ([669c8a0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/669c8a0686c5626e5c38a7c84404062ecbd52c13))

## [1.8.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.7.4...promo-champions-v2-v1.8.0) (2026-11-24)

### Funcionalidades

- acoes do modulo de inteligencia de compras passam a funcionar (QA-104) ([#713](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/713)) ([66ebe3f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/66ebe3f60e29255e1a6459b54ffb1db7043ce63c))
- botao de exportar auditoria de pricing passa a gerar CSV real (QA-103) ([#712](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/712)) ([e514cbc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e514cbc7b1e9e7ac2ab8a8a73f6a3652a31ca694))
- botoes de exportacao e filtros da analise de ganhos e perdas passam a funcionar (QA-101) ([#709](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/709)) ([97e44d8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/97e44d8a8e92127b8d8202fc6465faaf798633db))
- botoes do guia de estado vazio levam a configuracao e a documentacao (QA-105) ([#714](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/714)) ([22f284a](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/22f284a5707a9b3e55589cb63636bc70825d6e48))
- dialogo "Configurar IA" passa a salvar os limiares de verdade (QA-107) ([#715](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/715)) ([83bacfb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/83bacfbc1acae0dd996eeb246bd9c84c11bdbf19))
- filtro e exportacao do historico de auditoria comercial passam a funcionar (QA-102) ([#711](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/711)) ([b48da88](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b48da889288547218935f6088b291ec1117bb4c7))
- mostra na UI quando a probabilidade de ganho e estimativa local (QA-117) ([#703](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/703)) ([aab4737](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/aab47375a6b63267d65d7398212c51515deb9a71))
- telas de alerta de webhook ganham entrada no Acesso Rapido (QA-110) ([#707](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/707)) ([06ff5fe](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/06ff5fe80d2d7c68922d527ea3b8151f0c3ea30b))
- telas de conformidade (LGPD e supressao de e-mails) entram no menu e no Acesso Rapido (QA-111) ([#710](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/710)) ([5c0431f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5c0431f79892366d337d7d41da0b2e35990f9093))

### Correções

- busca da auditoria de duplicados nao filtrava e erro da consulta virava lista vazia (QA-106) ([#708](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/708)) ([7291cdd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7291cdd869ffe6e2cbbb78f3e6b92212cdff6986))
- card de premiacoes mostra erro em vez de 'nao atingido' e chave de clientes sem filtro morto (QA-058, QA-061) ([#691](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/691)) ([f0b094b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f0b094b90d4c3cf5a8a75b8c880a42ca4e7e16d5))
- comissao sem vendedor e cliente nao some mais na busca vazia (QA-154) ([#701](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/701)) ([01dd7e3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/01dd7e3fe4ab1e06d58adde7653c86934f85a248))
- confirma exclusao de flag, conversa, token e supressao (QA-177) ([#727](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/727)) ([bf7fc73](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bf7fc73c56c502c51cb858d057f1dc87018865ad))
- confirma exclusoes P2 com dialogo acessivel (QA-257) ([#729](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/729)) ([dd14171](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/dd14171eb0bc2b665eb6852ebc7df69babc37673))
- escopa leitura de entidade e limita busca semantica por usuario (QA-213) ([#696](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/696)) ([78beba2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/78beba22b2e57869bb1e220beddb5780b0b51ad0))
- exige identidade antes do gateway de IA nas 4 funcoes pagas (QA-217) ([#693](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/693)) ([fccaef3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fccaef3c82d77bf89f388e5ee55d6156e4dabb3a))
- exige identidade antes do limite e le com RLS nas funcoes de previsao (QA-214) ([#697](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/697)) ([6598301](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/659830120d94b8e1e383173dc4b561dd14a5375b))
- inscricao em liga vai para o cache com o identificador do usuario (QA-139) ([#716](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/716)) ([312d10e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/312d10e5b11305cd54b36b7f3675afcb11bc8bff))
- inventario nao confunde pagina cheia de edges com ausencia de deploy (QA-229) ([#690](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/690)) ([812f690](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/812f690274e4e194164f2e2fff6ecbe9c17fd3f9))
- meta e ranking ignoram venda excluida logicamente (QA-069) ([#692](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/692)) ([a35b9ea](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a35b9ea8ac318690a37d5b5b18da8c8358fd4859))
- modo calmo assina o evento uma vez por consumidor com provider (QA-135) ([#720](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/720)) ([ceeefa8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ceeefa8d6f0a2dfa649354fc1a691d9e64502e7c))
- precedencia explicita de papeis no useUserRoles (QA-251) ([#684](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/684)) ([e84935e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e84935ef49e90478c9606677ecfc1320688ee947))
- ratchet de typecheck falha explicito quando o tsc nao roda (QA-245) ([#682](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/682)) ([27e826b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/27e826bc2342b1d53f59799c86ef3e7625c6d775))
- restringe status do Bitrix24 e simulate-load a admin/gestor (QA-216) ([#695](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/695)) ([41972be](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/41972be665cb1c6f375414a9df41385757fbb32e))
- sincroniza types.ts com a tabela designs_inbound do banco (drift) ([#687](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/687)) ([99efd08](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/99efd08c9b8bdeab44d6c5caaa5103c351da11d6))
- troca confirm nativo por dialogo acessivel nas 6 exclusoes (QA-258) ([#728](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/728)) ([7b75ef8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7b75ef89a8535f32253cabc48051cdb09f3b0cfe))
- valida colunas pedidas no external-db-bridge contra allowlist (QA-219) ([#694](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/694)) ([554eb39](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/554eb3911fc4cb3e80f3c4dfab11f5dbe7a19384))

## [1.7.4](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.7.3...promo-champions-v2-v1.7.4) (2026-11-22)

### Correções

- timeout do pg_net para funcoes com DNS lento medido ([#618](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/618)) ([fc6f8f9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fc6f8f9a9eb6610c4375653b36c89868a36fc346))

## [1.7.3](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.7.2...promo-champions-v2-v1.7.3) (2026-11-22)

### Correções

- bitrix24-sync responde 503 quando credenciais faltam ([#619](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/619)) ([8ed528b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8ed528beae80d3a1e37521719c218ea9f4ada21a))

### Performance

- elimina seq scan de cron.job_run_details em detect_stalled_cron_jobs ([#620](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/620)) ([48c711b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/48c711b564653a41fc86a92a7ffe6070507e779d))

## [1.7.2](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.7.1...promo-champions-v2-v1.7.2) (2026-11-22)

### Correções

- adiciona retry em trigger_internal_edge_job quando o pg_net falha no DNS ([#609](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/609)) ([a8961ba](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a8961baf9fca307914e5f75d8f0e14514eb09723))
- desambigua embed salespeople e expoe 503 quando falta secret de email ([#614](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/614)) ([fe3bf20](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fe3bf20e32510b782c49c47bb694f5db02c896c0))
- guard 503 explicito quando RESEND_API_KEY ausente nestas 3 funcoes ([#615](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/615)) ([b80439c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b80439c4668bb55fc989c8c3e3ed91099263c10b))
- nao re-enfileira 5xx por secret ausente ([#613](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/613)) ([fef4c7e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fef4c7e47012a51197b23747e3c183369438cf68))
- reconcilia retry do pg_net em transacao separada ([#612](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/612)) ([67dc32e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/67dc32ec63ec6f8438187f0cdfc3db0cec4ba7e8))
- timeout do pg_net por funcao no dispatcher de crons ([#616](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/616)) ([88f8cde](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/88f8cde54f3b803b227b4aee3d6c01f535e0c7e6))

## [1.7.1](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.7.0...promo-champions-v2-v1.7.1) (2026-11-21)

### Correções

- busca semantica retornando zero resultados e login quebrado (500) ([#608](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/608)) ([06e4384](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/06e43846c8468f39622ced1d9540530365160677))
- embeddings via OpenRouter e cron de reindexacao semantica ([#606](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/606)) ([bff6aa6](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bff6aa63a8e78a1a4882ec77db881721ce18d005))

## [1.7.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.6.2...promo-champions-v2-v1.7.0) (2026-11-21)

### Funcionalidades

- troca IA de chat do Lovable para OpenRouter ([#603](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/603)) ([b20af81](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b20af8177071b50c06561afdfb659ed38eb96229))

### Correções

- corrige chave de chat e search_path da busca semantica ([#604](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/604)) ([6e92a51](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6e92a516b02f4c98318ad7d6648180527bc2bf14))

## [1.6.2](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.6.1...promo-champions-v2-v1.6.2) (2026-11-21)

### Correções

- escapa ampersand em texto JSX no CompetitorBattleCardModal ([#598](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/598)) ([de31d24](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/de31d242328a82b5fb758ada0431d6d6970a1f33))

## [1.6.1](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.6.0...promo-champions-v2-v1.6.1) (2026-11-21)

### Correções

- adiciona --yes no deploy de edge functions para CI ([#578](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/578)) ([9f4dba8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9f4dba8ad6cbbabe90ccf867e9226e4aa06e768f))
- **ci:** deploy de edge functions por allowlist (100) em vez de todas (171) ([#581](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/581)) ([d7af709](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d7af70945f69f96835b541f311c5d58e6a29a579))
- curva de evolução omite o dia atual em TZ a oeste de UTC ([#586](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/586)) ([7bf29f5](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7bf29f54a0362eb82ecce8abe1fb05ce273b6757))
- **db:** dropa policies permissive de sales/activities (USING true) ([#582](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/582)) ([9017094](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/90170947dd61c137feaf860c2ecb28add9bfaa84))
- **db:** gerador de probes materializa DDL dinamico DO..EXECUTE ([#583](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/583)) ([de515ef](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/de515efb235710c321983479cd420779556f2333))
- endurece anti prompt injection no personal-assistant-stream (A5) ([#594](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/594)) ([2ac2520](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2ac2520d7eb4db50ad93d78dc76703bb757c24d0))
- grava path do PDF de quote em bucket privado ([#590](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/590)) ([76bcae8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/76bcae837dac1265ad6a22bd5d357aca715c0bd1))
- restringe export-winloss-pdf ao escopo do usuario (A3) ([#591](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/591)) ([be50d67](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/be50d67a3a33585e5c422477a1e27cfc21d0744b))
- retry com backoff nos envios agendados e CHECK de status quebrado (T15) ([#596](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/596)) ([f26c873](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f26c87381ce97773d14255b80d1c590eadae8a0c))
- testes de CORS alinhados ao SEC-07 (allowlist, nunca *) ([#597](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/597)) ([d5e7079](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d5e70798da27cb0816b32805550665bb900019b3))

## [1.6.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.5.0...promo-champions-v2-v1.6.0) (2026-11-18)

### Funcionalidades

- dependency review nos PRs ([#576](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/576)) ([cc8d2d2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cc8d2d2cfad73fef4442b875bf8442f739fc8968))

## [1.5.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.4.0...promo-champions-v2-v1.5.0) (2026-11-18)

### Funcionalidades

- **bi:** ações recomendadas na curva ABC a partir da classificação real ([#545](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/545)) ([133abff](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/133abff3e734a9418ff8a797cca523f459ce45fd))
- **bi:** painel de mudança de classe ABC com dado real ([#568](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/568)) ([de87a0c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/de87a0c6326a36d33c3da59f163e61ef399d1019))
- **db:** auditoria nas duas tabelas de webhook ([#551](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/551)) ([2a3a8ca](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2a3a8ca1d012ec66efc58a54f6524a0876ecc345))
- **db:** bloqueia SSRF e limita taxa nos webhooks de saída ([#530](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/530)) ([007a6c4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/007a6c454429caa68faddb8d724a8cd30c3b6da2))
- **email:** clique e abertura de e-mail alimentam o score de engajamento ([#558](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/558)) ([beed109](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/beed1098a97bbae374e0160a49cdaffc9f43540b))
- **email:** resposta de e-mail passa a gravar sinal de engajamento ([#561](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/561)) ([d2460a9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d2460a9602cf2e69efe03afe6ebbe44da9fbf422))
- **engagement:** entrada para o recálculo em lote do engajamento de contato ([#557](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/557)) ([ba21ed9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ba21ed98ab64e88a6e112a4d5b22aae6def69e3e))
- **pipeline:** histórico do negócio direto do card, para negócio em aberto ([#573](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/573)) ([8a0bc94](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8a0bc946dd3d428b530e563c96ae5b113b395f6a))
- **sequências:** melhor horário de envio por contato na inscrição da sequência ([#574](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/574)) ([58dbc25](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/58dbc2530cc3cbbbd9b6868f9982749fcc42d156))
- **tarefas:** vendedor vê e submete as tarefas que o gestor atribuiu ([#571](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/571)) ([5afc278](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5afc27862f26e55de43afcd1a0afaa0d28a73853))
- **xp:** extrato de XP do vendedor, lendo a tabela que já era gravada ([#572](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/572)) ([eedadeb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/eedadebcabd86dec4fbe5560479222c1939c287f))

### Correções

- **bi:** agrupa curva ABC por cliente real, nao por client_name ([#541](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/541)) ([1bcb694](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1bcb6947fe563b431ff713ac0fc300f2ec097853))
- **bi:** remove promessa de retorno que a curva ABC nao sustenta ([#547](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/547)) ([f94042e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f94042e2dfe0bb42f1e4a81082bc202658a2ac86))
- **cadências:** 500 em process-cadence-tasks — cria cadence_tasks.updated_at ([#553](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/553)) ([62ddfbe](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/62ddfbe10c2e9270e67f153e5ccb48d9c355f31f))
- **ci:** gate passa a rodar os 17 testes do gerador de probes ([#569](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/569)) ([9591c26](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9591c26bd38a366b6c534671bfea8670e63da87b))
- **db:** 403 ao gravar error_logs — INSERT só existia para anon ([#554](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/554)) ([0b645fb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0b645fb99174959cc6ee541d3708cc0f5940d066))
- **db:** 403 na tela de Webhooks — remove policy morta que lê auth.users ([#552](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/552)) ([c4f4e3b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c4f4e3bc664658d711bb977fab30c5c9c1f9bc98))
- **db:** aperta os grants das tabelas de webhook que eu criei ([#533](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/533)) ([f49fcbc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f49fcbcedd3d8da43a34a6c97c89e144c70d47af))
- **db:** cadastra no papel admin as permissões que ele já exerce ([#526](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/526)) ([a32e9b7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a32e9b76e5773f7e82fd7da134c45febbe4611ef))
- **db:** completa o conserto da sazonalidade, agora o cast de EXTRACT ([#527](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/527)) ([dd0137c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/dd0137cc0c6d20a6f1afe5d95841adec65ab1acd))
- **db:** conserta as duas funções de sazonalidade quebradas em produção ([#525](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/525)) ([68ffc4f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/68ffc4fd7cdffe52ad05a1169990db453cd8998e))
- **db:** cria _internal_secrets antes de usa-la na migration de 15/07 ([#542](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/542)) ([cf25752](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/cf25752e788d245a1422ec6b7106c170f769b003))
- **db:** match_reply_to_enrollment consultava sales.email, coluna inexistente ([#562](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/562)) ([f0d43dc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f0d43dce82a9e9126832a384bf890dd5c4e8bbd9))
- **db:** reconcilia 11 objetos de producao sem arquivo de migration ([#538](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/538)) ([d6521a4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d6521a48fe4bdd9e4d7574857469ce5ff52f4ce1))
- **db:** registra no ledger as 594 migrations ja aplicadas no schema ([#543](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/543)) ([a45b9ed](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/a45b9ed7c4353f17e30a541f15781f59fdc1e4a4))
- **db:** remove do ledger as 241 versoes de migration sem arquivo local ([#540](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/540)) ([31ed35d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/31ed35da36b9a0800509f3056a57f0f77d8617b0))
- **db:** resgata as constraints de integridade que faltavam de verdade ([#529](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/529)) ([56e7a51](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/56e7a51f72457d689fb1b4f71d0a834a67bd8916))
- índice do contexto carimba a data absoluta da coleta ([#566](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/566)) ([25f5950](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/25f5950373652e625bc85c24262a6fda1a0d39e4))
- match_reply_to_enrollment reconhece contato de conta ([#565](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/565)) ([8fc1c8c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8fc1c8c53c1b3fb7dc5be831f185cc9eca71f1d8))
- sinal de resposta independe da busca de inscrição ([#563](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/563)) ([6417fc3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6417fc362d9f7738bb8c525b290407ec10e8c8a1))
- SLA de revisão deixa de cobrar PR de bot ([#567](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/567)) ([54a8628](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/54a86288aa65db7f5f8b501e1140d6da392ea05d))

## [1.4.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.3.0...promo-champions-v2-v1.4.0) (2026-11-14)

### Funcionalidades

- editar e arquivar materiais no Sales Enablement ([#433](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/433)) ([7ab97e0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7ab97e01e7ad92e0cc7181504c2c4ca40c4db6bc))
- editar e cancelar batalhas de vendas ([#431](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/431)) ([b68acd2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b68acd2b2d4e0743c20de4080699758f3a902d40))
- editar e desativar desafios semanais ([#432](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/432)) ([1f60080](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1f60080cc6cbace9f740ad8e82dc13f35e7f147b))
- editar e excluir contas no Account-Based Selling ([#426](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/426)) ([21eae42](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/21eae42a81259886458779fa5f31c1fee0f656bc))
- editar e excluir filas do Power Dialer ([#435](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/435)) ([4e0bb00](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4e0bb0027dbd429dec86b045e78a959f9c6de156))
- editar e excluir produto do fornecedor no comparador de preços ([#437](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/437)) ([7bc13e2](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7bc13e25a6e36e3b7610cd9e136c44abe6f45d7f))
- editar e excluir workflows no Automation Builder ([#430](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/430)) ([9d3c316](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9d3c316eac7a49bede04e12dd209182463ea6cd7))
- editar e remover signatários na assinatura digital ([#428](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/428)) ([5d2f222](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5d2f222306a05820320574ab510ba90c68fffc58))
- editar, ativar/desativar e excluir fluxos de aprovação ([#436](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/436)) ([2c36718](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2c36718033f0e336dc9794c8703e25404ce8ac0a))

### Correções

- aba Market Intel da /arena mostra concorrentes reais em vez de matriz fixa ([#455](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/455)) ([fb51238](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fb51238cd7206081390a4e746203490a73a0b39e))
- apontar APP_URL para o domínio de produção na Vercel ([#439](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/439)) ([05eca38](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/05eca381531e708c5e13a648c2df4ede971aed41))
- Call Rápida e Email Rápido gravam no vendedor do formulário, não no primeiro da lista ([#481](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/481)) ([d03b42e](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d03b42e6a8bffb08ba23c180163c389f5126246d))
- campo Vendedor do registro de atividade vem com o vendedor logado ([#471](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/471)) ([9bf39de](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/9bf39de0f9235b0f8ea11c3ea1431f2aefad80c0))
- card do pipeline não inventa saúde 50 nem recomendação para deal sem score ([#483](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/483)) ([31447ff](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/31447ff16118284d0f0ae6fbf57fb80695041ac4))
- corrigir vendedor e outcome nas ações do execute-workflow ([#476](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/476)) ([ceaddbf](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ceaddbf823ddb236d773808817f2d6dfd6968e26))
- desabilita entrada na liga enquanto não há ligas cadastradas ([#443](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/443)) ([824a372](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/824a372bc23c834856139a846b492f53794085ec))
- Elite Analytics de cadências mostra taxa real e remove score e números fictícios ([#454](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/454)) ([bb623b7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/bb623b7e109b47d0b691d8617715cfb3365ca73f))
- enviar completed_by ao marcar item do playbook no pipeline ([#470](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/470)) ([d21dcd1](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d21dcd1524d25b725cdd7a2c7698f8d56bbfe1e8))
- enviar user_id ao criar preferência de notificação ([#474](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/474)) ([3044064](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3044064dc780f9970210b07a9842a2b099e1998a))
- etapa do playbook grava o vendedor certo em completed_by ([#479](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/479)) ([39cb90c](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/39cb90c0e438e48f3f91fccdc672d06466fb647f))
- grava pesquisa NPS no vendedor logado ([#473](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/473)) ([e399094](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e3990945df3e11a6b365b273c6a86fa9890bb61e))
- grava vendedor logado como dono ao criar conta no ABM ([#475](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/475)) ([52ad2f4](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/52ad2f4057c69d1331632e65fd2084c5b298cd51))
- **hooks:** plano de conta ABM envia created_by ao criar ([#467](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/467)) ([56b4d2b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/56b4d2b8f1f7436f95dd704f0995b77a9bfbb31c))
- liga a recuperação de clientes da Arena às vendas críticas reais ([#447](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/447)) ([914a813](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/914a813e48b105f843757a0601a8b695f10ca869))
- metas de atividades sem indicadores e ações fictícias ([#444](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/444)) ([749babe](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/749babe33860a05d65554bbe34b343c4497c586f))
- permite gestor inscrever participantes ao criar batalha ([#478](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/478)) ([b97dd91](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b97dd9195cec7f1d835fbfa2a0cc393fe39bc637))
- pipeline sem saúde/decisores inventados e status nas colunas certas ([#457](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/457)) ([84c7cad](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/84c7cad953200eb24b7843eead3a951178245b20))
- plano de conta do ABM deixa de duplicar (um plano por conta, visível ao dono) ([#482](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/482)) ([2c56590](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2c565905a7675354240cd13515ed7fb45908cc8a))
- preencher vendedor logado ao criar venda ([#468](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/468)) ([6a1d1c3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6a1d1c31c85ea6b3325414440ce164ada4e24dab))
- qbr-scheduler grava QBR como meeting/pending e não engole erro ([#477](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/477)) ([3cf041b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3cf041b47cadb2cdcacb8219e13098980a6e397e))
- regras de contato gravam via upsert e avisam erro de verdade ([#456](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/456)) ([37fafa5](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/37fafa508d94551113726549602fa90af2471898))
- relatório de cadências passa a usar dados reais do banco ([#449](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/449)) ([c82f9b3](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/c82f9b3b30246e242373527597b7643a91514694))
- remove ações e previsões falsas do Cliente 360 ([#441](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/441)) ([0915aab](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/0915aab8564fff8dde969d42c0deae6ddf5a93da))
- remove presença fictícia do pipeline e liga vendas ganhas reais ([#453](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/453)) ([01cd315](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/01cd31563d69a0bada1666fff1e8567fc2ca6d46))
- remover dados e automações fictícios da análise ABC ([#446](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/446)) ([64382cb](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/64382cb9494868b4cd84ec7ea42ccb2748cf828a))
- remover fila de aprovação fictícia das cadências ([#440](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/440)) ([3f027d1](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3f027d173dc40a2ac638f0c6a5705ac5cd2a2b04))
- remover tendências fixas dos KPIs de conversas ([#451](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/451)) ([389ba61](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/389ba6185a8f6423e46cb5dd2f7469dd95f8e5b3))
- restringe DELETE de accounts a gestor na RLS ([#460](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/460)) ([12b6200](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/12b6200f5043af677b628267190fc54b6e798917))
- simulador de cenarios usa receita ganha real e remove plano falso ([#450](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/450)) ([d0da8ad](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d0da8ade8235cff4a22097ae07eced7d3e311600))
- tarefa sem responsável passa a ficar com o vendedor logado ([#469](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/469)) ([f2155e8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f2155e8e9d09b6a7f7984b4b4cdd15a7e98f7e3a))
- troca valores fixos de inteligência por dados reais ou estado vazio ([#442](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/442)) ([2ed73dc](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2ed73dc88a7ef1a5b0c8d7aae8ccd322bd4d5455))
- troca vendedores fictícios do analytics por dados reais ([#438](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/438)) ([3c77d1d](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/3c77d1d82401cbe24fa191eac096d4ad2cbcc397))

## [1.3.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.2.0...promo-champions-v2-v1.3.0) (2026-11-12)

### Funcionalidades

- editar e excluir stakeholders da conta ABM ([#427](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/427)) ([d51e633](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d51e6339eee5046bdca46c1a378552fa2c704ecc))

## [1.2.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.1.0...promo-champions-v2-v1.2.0) (2026-11-12)

### Funcionalidades

- migra recharts 2-&gt;3 (v3.10.1) typecheck/lint verdes ([#422](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/422)) ([e6a7784](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e6a77847b0a63cef8ae4867a0c3483e12d6a373f))
- migra tailwind 3-&gt;4 (v4.3.5) ([#423](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/423)) ([f5e1a4f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f5e1a4f86dc5992550e6d4c10823032400a9aabf))
- workflow auto-corrige deno.lock em PRs do Dependabot ([#368](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/368)) ([d95348f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d95348f78b81a6ab56b37e50b69cabf2ed6d3cd5))

### Correções

- corrige relatório de impacto do graphify ([#390](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/390)) ([b80e879](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/b80e8790c3041637c5156967c4953d87916675de))
- corrige restore incondicional no hook de grafo e typo no count de workflows ([042d3e7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/042d3e7f7116a11fe5abb5f3ebe7967a1bdd89c1))
- corrigir migrations_no_repo para contar apenas .sql do repo (~669) ([09ee2d8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/09ee2d8ed3457591c9dd24e34bbca799c9cc2b99))
- corrigir timeout da seção grants no snapshot do banco ([#417](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/417)) ([31f6e2b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/31f6e2b2c4f96d7be7570979f680b4a87876e28a))
- k6-smoke mira funções não deployadas e health sem chave ([#388](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/388)) ([7535bb0](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/7535bb0ff75a1a606f66d4bf4584a5e49748615d))
- probe de tabela filtra table_type='BASE TABLE' ([#381](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/381)) ([fa27151](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/fa271519296988d072d3357c9a9a52234a841563))
- protege a saída do snapshot e o trabalho local na publicação do contexto ([37bccd8](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/37bccd899e8d973619d0b2f21b265958fdb06cc6))
- surfaçar migrations_no_repo em banco.json.resumo ([#413](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/413)) ([4f31f1f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4f31f1f07f797f738175f7d3d60ef9ce1713e4cf))

## [1.1.0](https://github.com/adm01-debug/Promo_Champions_V2.1/compare/promo-champions-v2-v1.0.0...promo-champions-v2-v1.1.0) (2026-11-07)

### Funcionalidades

- automações de contexto, inventário e types-sync para agentes de IA ([#362](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/362)) ([ef80740](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ef8074050be40b374e6bc628c978ad4b56d9edac))
- supressão de DROP + filtro cmd em policies no gerador de probes de migrations ([#375](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/375)) ([82ee984](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/82ee984faa28944f2993f07a98b9e193f20ceb63))

### Correções

- bump eslint-plugin-react-refresh 0.5.7, jsdom 30.1.3, lint-staged 17.6.0 + regenera deno.lock ([6c6df6f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/6c6df6fb055c01c1e83d8b43078c1594de2217e3)), closes [#298](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/298) [#358](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/358) [#360](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/360)
- check-migrations — reset lastIndex e strippedContent no RLS check ([#364](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/364)) ([5abf273](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5abf2731d842eaa52daa9cd24e92a4cb8d2c0a44))
- confere contagem do ledger apenas quando banco esta no topo do repo ([#382](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/382)) ([195e4fd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/195e4fd7845c08a9d2a9ba9003114f3a9d4fed8d))
- **config:** CI Failure Alert só dispara em conclusões na main + RELATORIO_CI/PENDENCIAS ([#336](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/336)) ([e461580](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/e46158001dc72c167613e139fd6e08d586208d10))
- corrige 3 workflows autônomos com falha repetida ([#363](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/363)) ([aba5965](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/aba5965f5e64ef48c856e383bee4d9ab288ced4d))
- corrige typo LEDGER_TOLERA8CIA -&gt; LEDGER_TOLERANCIA em conferirOrigem ([#379](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/379)) ([13d4b86](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/13d4b861d468b5d7ab313d76f9c174cad1253942))
- **crm:** remediacao r3 de integracoes (bitrix24-sync, whatsapp-inbound, reply log) ([#343](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/343)) ([2d9f938](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2d9f9384ef7917ef6882f8e5a5ace7c18508e987))
- **db:** canonizar vocabulário de sales.status em RPCs e edge functions ([#335](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/335)) ([5d22ecd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/5d22ecd3b7cb62671172b69afa046090784f801e))
- **db:** corrigir achados R3 da canonização de sales.status ([#341](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/341)) ([4b7905f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/4b7905f9619796b69ef2e3d7f361d2fe25e3bea9))
- **db:** remediacao r3 lgpd/gamificacao — cobertura da anonimizacao, telefone canonico, guarda de payload e xp com posse ([#342](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/342)) ([8d6274f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/8d6274f42869e6cd1a46d5b5de87566f5a2ecd82))
- **db:** restringe RPCs de agent_runs, retoma aprovações e valida JWT/embed ([#334](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/334)) ([1e3a191](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/1e3a191b26504af202a587703385466c16611108))
- **db:** trava escrita direta em agent_runs/actions e idempotencia da retomada ([#340](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/340)) ([839645f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/839645f2409495213588d8174d9f3c5534eaa0b0))
- desabilita gate e2e em PRs ([#374](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/374)) ([4606224](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/460622417d808c24b22775783abdc023cf5a6789))
- **gamification:** endurecer RPCs de XP/corrida, sync de desafios e anonimizacao LGPD ([#306](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/306)) ([d8fcd7b](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/d8fcd7bddd9634ef7154dff6a9d9b6b92e1f5e2d))
- parsers de linha toleram CRLF em checkouts Windows ([#384](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/384)) ([f6010c9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/f6010c9683f79fd87ba92218ad30c17d645af48c))
- r3 — briefing jsonb coagido na borda, realtime sem remount morto, alerta de deploy por tag ([#339](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/339)) ([2aa90b9](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/2aa90b96fec954d1bb1ab3d04bd563964a8b164d))
- release-please com continue-on-error para não reprovar status da main ([aeb70d7](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/aeb70d7271001e6e5c2ae03b17b1cbe41e82cdf2))
- remover check contagens_ok em conferirOrigem (drift Lovable) ([#370](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/370)) ([ae24e8f](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/ae24e8f0c47542918f761470f2d47427e12f5af9))
- **services:** integrações — JID com device, reply de protocolo/reação e lease+paginação no bitrix24-sync ([#333](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/333)) ([afb1f35](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/afb1f35e2bfbd7ab15b46d850acabdc136d6e446))
- **ui:** tópicos realtime únicos por mount, embed salespeople e guard recommended_actions ([#332](https://github.com/adm01-debug/Promo_Champions_V2.1/issues/332)) ([98ce4dd](https://github.com/adm01-debug/Promo_Champions_V2.1/commit/98ce4dd183ce2c1dcb2bc0241fb1fd1211133678))

## 2026-09-03 — Auditoria 20 dimensões: Quick Wins + Sprint 1 (PR #90)

### 🔒 Segurança

- Repositório tornado privado (expunha código completo + PII de funcionários) e flag de template removida;
  **[correção de 2026-12-02: o repositório está PÚBLICO hoje — `gh api repos/adm01-debug/Promo_Champions_V2.1 --jq .visibility` → `public`.**
  **Não se sabe quando voltou a ser público; a decisão de fechá-lo de novo está em `docs/DECISOES_PENDENTES_DO_DONO.md` §8.**
  **Trate tudo neste repositório como visível para qualquer pessoa: nenhum segredo em código, commit, PR ou comentário.]** ruleset `main-protection` ativo (PR obrigatório + checks required + sem force-push); Dependabot security updates ligado
- `twilio-call-status` e `twilio-call-twiml` agora verificam `X-Twilio-Signature` (token do tenant e/ou `TWILIO_AUTH_TOKEN`, fail-closed) — o twiml era um oráculo público de telefone de agente via `?owner_id`
- Wrapper `withRequestId` deixou de vazar `err.message` no corpo das respostas 500 (170 functions); `ranking-api`, `report-embed-public`, `twilio-click-to-call` e `calculate-deal-health` com erros opacos + detalhe só no log estruturado
- CORS: 132 functions migradas do `corsHeaders` estático (`*`) para `getCorsHeaders(req)` — allowlist SEC-07 ativa ao configurar `ALLOWED_ORIGINS` (sem a env, comportamento inalterado)
- `twilio-click-to-call`: normalização E.164 (BR) do destino + rate limit 10/min; rate limit também em `ranking-api` (60/min), `multichannel-status-webhook` (300/min) e webhooks de voz (240/min)
- `ranking-api`: validação de `name`/`email`/`role` no `user/create` e aceite de `Authorization: Bearer <token>`
- Migration `20260902221500`: RLS + REVOKE nas 8 tabelas descobertas sem RLS (inclui `security_events` e `user_permissions_cache`) e `SET search_path` em 3 SECURITY DEFINER regredidas (aplicação no banco pendente)
- QR do TOTP gerado localmente (lib `qrcode`) — o segredo não sai mais para `api.qrserver.com`; `MFASetup` exposto em `/seguranca` (enrollment funcional)
- Token de embed aceito via header `X-Embed-Token` (query mantida por compat)

### ⚡ Performance

- `manualChunks`: preload-helper do Vite fixado em `vendor-core` e subgrafo markdown unificado — `vendor-pdf` (591 KB) e `vendor-markdown` saíram do caminho crítico do entry
- Ícones do mapa self-hosted em `public/map/` (fim de `raw.githubusercontent.com`/cdnjs em runtime)
- Janela explícita (`.limit`) em `useQuotes`, `useTasks` e `useInventoryLevels` (truncamento silencioso do PostgREST)

### 🔧 CI/Tooling

- Pipelines consolidados em `pr-checks.yml` (lint+types+secrets-scan+audit, testes com gate de coverage, `deno lint` das functions, e2e chromium+webkit, notificação de falha); `lint.yml`, `enterprise-quality.yml` e `generate-audit-pdf.yml` removidos
- Falsos verdes eliminados: secrets ausentes em `schedule`/`push`/PR interna agora falham em vez de skipar
- Lockfile único (`package-lock.json`); `bun.lock`/`bun.lockb` removidos; `lint-staged` declarado; `deno.json` migrado ao formato Deno 2 com lint zerado (31 findings corrigidos)
- Dependabot: `ignore` de majors do vitest até o upgrade coordenado
- Limpeza: relatório de qualidade fabricado, `quality-gate.sh`, `.eslintrc.json` legado, `migrate-helper/`, `deployed.txt`/`local.txt`, 5 variantes `remove-demos*` e `bundle-stats/` commitado removidos

### 🧪 Testes

- Novo `webhook-auth_twilio_any_test.ts` (6 casos — assinatura HMAC real, multi-token/multi-URL, GET, tamper); suíte `_shared` 115/115; contrato `withRequestId` 169/169 sem drift

## 2026-05-30 — Audit & Hardening Sprint

### 🔒 Security

- Added Row Level Security (RLS) policies for all tables
- Added missing foreign key indexes to prevent sequential scans
- PWA service worker now uses NetworkFirst for API calls
- Production guards suppress console.log and catch unhandled rejections

### 🐛 Bug Fixes

- **activityService**: `clientId` filter now applied + input validation
- **biService**: Fixed race condition (moved streak query into Promise.all)
- **bi-helpers**: Corrected ABC Pareto classification algorithm
- **LevelBadge**: Fixed LevelUpNotification showing wrong title/emoji
- **use-toast**: Fixed useEffect dependency causing listener churn
- **AudioContext**: Memoized context value to prevent unnecessary re-renders
- **AuthContext**: Wrapped callbacks in `useCallback` for stability
- **button / ripple-button**: Fixed haptic feedback lost in `asChild` mode
- **alert**: Fixed forwardRef element type mismatch
- **breadcrumb**: Fixed typo in BreadcrumbEllipsis displayName
- **types/activity**: Replaced hardcoded fields with generic Record<>

### 🧪 Testing

- Implemented real regression tests (was empty stubs)
- Added vitest coverage thresholds (70% lines, 60% branches)
- Playwright configured with retries and parallel workers

### 🛠 Developer Experience

- Added ErrorBoundary component for graceful error handling
- Added useAbortController and useMountedRef hooks
- ESLint now warns on `no-explicit-any` and `no-console`
- tsconfig tightened with `noImplicitAny`, `noUncheckedIndexedAccess`
- commitlint configured with project-specific scopes
- Lighthouse CI thresholds made realistic
- Added style guide, a11y checklist, and component guidelines
- Updated README with full setup instructions

### ⚡ Performance

- RLS policies and FK indexes added for database performance
- Context memoization prevents unnecessary re-renders
- Code splitting via manual chunks in vite config
- PWA runtime caching configured for Supabase API
