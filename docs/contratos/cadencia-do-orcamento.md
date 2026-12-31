# Cadência de follow-up escolhida no orçamento

Decisão do dono em 14/12/2026: o vendedor escolhe a cadência antes de enviar. Sem escolha, o Champions
aplica a padrão e abre a tarefa **"Escolher a cadência de follow-up"**.

## No Champions

**Orçamentos → Detalhes**, com o orçamento em rascunho. Grava `quotes.cadencia_id`; o gatilho
`trg_auto_enroll_quote_cadence` a usa no envio. Depois do envio, a troca é em **Cadências de orçamentos**.

## No Promo Gifts

Mesmo endereço e mesma `x-api-key` do envio de orçamento (`receive-quote-webhook`).

1. **Listar:** `{"action": "list_cadences"}` devolve `{"success": true, "cadencias": [{"cadence_id", "nome", "descricao", "passos", ...}]}`,
   só com as ativas que servem a orçamento.
2. **Enviar a escolha:** `quote.champions_cadencia_id` com o `cadence_id` da lista, no `create_or_update_quote`
   de sempre. É opcional: sem ele, nada muda.

Escolha que não dá para aplicar nunca recusa o orçamento: a resposta é 200 com o motivo em `avisos`.

| Situação                                                    | O que acontece                                            |
| ----------------------------------------------------------- | --------------------------------------------------------- |
| Rascunho                                                    | guarda; vale quando for enviado                           |
| Já enviado, nenhum contato feito                            | troca a padrão pela escolhida e fecha a tarefa de escolha |
| Já enviado e o follow-up começou                            | avisa e não troca, para não repetir a primeira mensagem   |
| Já enviado com outra cadência escolhida                     | avisa e não troca                                         |
| Id inválido, cadência fora de uso ou que não é de orçamento | avisa; fica a padrão                                      |

Reenvio do mesmo orçamento precisa de `timestamp` novo, como hoje: repetido, é tratado como duplicado.

**Falta do lado do Gifts:** mostrar a lista ao vendedor e mandar o campo. O kit
`Promo_Tarefas_Integra-o_Sistemas` prevê o mesmo dado em `ids.champions_cadencia_id` de `orcamento.enviado@1`.
