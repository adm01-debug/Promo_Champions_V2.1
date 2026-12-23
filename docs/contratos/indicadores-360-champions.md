# Porta `indicadores-360` — Champions

Contrato do Promo 360, decisão Q70 (23/12/2026). Modelo: `Promo_360_V1/docs/contratos/indicadores-360/_modelo.md`.

Função: `public.indicadores_360_champions(p_chave text)`. Somente leitura.
Chave: uma por consumidor em `public.indicadores_360_chaves` (guarda só o hash sha256).
Chave inválida → `42501` (o transporte traduz para **401**).

## Data de estreia

`2027-01-05`. Antes dela a porta devolve `itens: []` — não é falha: não existe dado
real no recorte ainda. O painel mostra "aguardando implantação".

## Indicadores servidos hoje

| Código | Indicador | De onde sai | Entrega |
| --- | --- | --- | --- |
| `P02.F3.I01` | Realizado contra a meta | `orders` (`confirmed`/`preparing`/`shipped`/`delivered`) | sim |
| `P02.F3.I03` | Ticket médio e típico | `orders.total` (média e mediana) | sim |
| `P01.F2.I04` | Meta do mês | `sales_goals.goal_amount` | sim, quando o mês tem meta |
| `P01.F4.I02` | Quantidade na etapa | `orders.status`, um item por etapa | sim |
| `P01.F4.I03` | Valor na etapa | `sum(orders.total)` por etapa | sim |
| `P02.F6.I01` | Desconto concedido | `quotes.discount_amount` | sim |
| `P02.F6.I06` | Comissão | `commissions.commission_amount` | sim |

Sem dado no recorte → o item **não vai** na resposta. Nunca zero no lugar de "sem dado".

## O que ainda não entrega (e por quê)

Medido em produção em 23/12/2026:

| Pede a etapa 116/117 | Estado | Falta |
| --- | --- | --- |
| Motivo de perda obrigatório | `quotes.rejection_reason` existe mas está **0 de 43** rejeitados preenchidos; `orders.cancellation_reason` está **0 de 25** cancelados | tornar obrigatório no fluxo de rejeição |
| Data do evento do cliente | coluna não existe em `orders` nem em `quotes` | coluna nova + obrigatoriedade no pedido |
| Empresa emissora no pedido | `orders.singu_empresa_id` é a empresa **do Singu**, não a emissora do Q54/Q65 | coluna própria |
| Comissão "fica firme em" | `commissions.fica_firme_em` existe, **79 de 944** preenchidos | regra que grava a data |
| Separar venda de teste | não há marcação | coluna/flags |

`P01.F4.I04` (dias na etapa) e `P02.F1.I07` (motivos de perda) dependem dos itens acima.

## Sem dado pessoal

Só viaja a chave do colaborador quando o recorte for por pessoa. Nada de nome, CPF,
telefone ou texto de conversa.

## Avisos

Avisos críticos **não** passam por esta porta: seguem por evento do kit, com carimbo
de hora no fuso de São Paulo (Q77).
