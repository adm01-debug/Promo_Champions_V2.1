# Pedido completo: `pedido.formalizado` v2

Contrato do kit `Promo_Tarefas_Integra-o_Sistemas` (0.23.1). O Champions publica **uma vez por
pedido**, só quando está completo, para Compras, Financeiro, Arte, Logística e Estoque abrirem o
registro sem redigitar. Faltando dado, publica `pedido.dados_incompletos` com a lista, mostra ao
vendedor em **Acompanhamento de pedidos → pedido → Dados para os setores** e tenta de novo quando ele
completa ou, a cada 30 minutos, quando o dado chega de outro sistema.

## De onde vem cada dado

| No aviso                                                                       | Guardado em                                                                 | Quem fornece                                               |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `singu_empresa_id`, `singu_contato_id`                                         | `orders`                                                                    | Gifts, no orçamento                                        |
| `dp_colaborador_id`                                                            | `private.vendedor_dp`                                                       | DP, em `colaborador.criado`/`atualizado`                   |
| `meio`, `email_corporativo`                                                    | `quote_client_approval_evidence`                                            | e-mail de aceite                                           |
| `cliente` (faturamento)                                                        | `orders.cliente_razao_social`, `cliente_cnpj`, `cliente_inscricao_estadual` | Gifts, cadastro do cliente ou vendedor                     |
| `entregas`                                                                     | `orders.entregas`                                                           | Gifts ou vendedor                                          |
| `tipo`                                                                         | `orders.tipo_pedido`                                                        | Gifts ou vendedor; vazio, sai de data do evento e urgência |
| `prazo`                                                                        | `orders.prazo_prometido`, `prioridade_producao`, `data_evento`              | avaliação de prazo                                         |
| `pagamento.condicao`                                                           | `orders.condicao_pagamento`                                                 | Gifts ou vendedor (opcional)                               |
| `pagamento.sinal_percentual`, `pagamento.sinal_valor`, `pagamento.modo_fiscal` | `orders.sinal_percentual`, `sinal_valor`, `modo_fiscal`                     | Financeiro, na aprova??o do cr?dito; campo vazio n?o vai   |
| falta `condicoes_do_financeiro`                                                | `orders.credit_status`, `credit_decided_at`                                 | some quando o Financeiro decide o cr?dito                  |
| `itens[]`: produto, variante, tamanho, NCM, `fornecimento`, gravações          | `order_items`                                                               | Gifts, no item; `fornecimento` também pelo vendedor        |

A linha de frete do Gifts (`gifts_tipo: "frete"`) vira `valor_frete`; não vai como item.

## O que o Gifts precisa mandar

`quote-sync-promo-champions` → `receive-quote-webhook`, dentro de `quote`.

**Já manda ou vai mandar com a PR #6023 do Gifts** (nada a mudar): `singu_empresa_id`,
`singu_contato_id`, `client_company`, `client_cnpj` e, por item, `gifts_produto_id`, `gifts_item_id`,
`gifts_variante_id`, `tamanho`, `ncm`, `fornecimento` (`liso` | `fabricado`) e `personalizations` com
`gifts_tecnica_id` e `gifts_area_id`.

**Falta**, em um bloco novo e opcional `quote.pedido` (sem ele, o vendedor completa no Champions):

```json
{
  "pedido": {
    "tipo": "padrao | evento | urgente | amostra | reposicao",
    "data_evento": "2027-02-10",
    "entregas": [
      {
        "singu_endereco_id": "...",
        "logradouro": "Rua Exemplo",
        "numero": "100",
        "complemento": "Sala 2",
        "bairro": "Centro",
        "cidade": "São Paulo",
        "uf": "SP",
        "cep": "01000-000",
        "itens": [{ "gifts_item_id": "...", "quantidade": 60 }]
      }
    ],
    "cliente": { "razao_social": "...", "cnpj": "...", "inscricao_estadual": "ISENTO" },
    "pagamento": { "condicao": "28 dias" }
  }
}
```

- `itens` dentro da entrega só quando há mais de um endereço; a soma por item tem de dar o total.
- Endereço incompleto é aceito e aparece como falta. `tipo` fora da lista é recusado com o nome do
  campo. `data_evento` que não existe é ignorada, o resto entra, e a resposta traz `avisos`.
- `gifts_item_id` por linha é obrigatório na prática: é ele que separa duas cores do mesmo produto.
- Nunca nome, e-mail ou telefone de contato: a pessoa vai só pelo `singu_contato_id`.

## Destinos

Nenhum destino é ligado pela migration. Estoki e Loggi esperam a regra do dono. Ao ligar um destino,
não reenviar o acumulado (`p_desde` em `private.champions_outbox_enfileirar_sem_entrega`).
