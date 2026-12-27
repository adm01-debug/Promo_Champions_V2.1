# Comissão: percentual vindo do Departamento Pessoal (DP)

Decisão do dono (25/12/2026): 4% para todos, gerenciada por pessoa e por cargo no DP
(precedência pessoa > cargo > padrão, resolvida no DP).

## Situação

**Não há canal que entregue o percentual ao Champions.** Medido em 25/12/2026:

| canal entre os dois                | o que leva                                         | serve?                                               |
| ---------------------------------- | -------------------------------------------------- | ---------------------------------------------------- |
| malha de eventos (`eventos-inbox`) | eventos do kit `promo-tarefas`; nenhum de comissão | só com evento novo                                   |
| `colaboradores-api` do DP (HMAC)   | colaborador, departamento, cargo                   | não leva percentual; o Champions ainda não a consome |
| `calendario-api` do DP (HMAC)      | feriados e horas úteis                             | não                                                  |

A função `comissao_percentual_efetivo(empresa, colaborador, data)` (DP, PRs #2026/#2027,
não aplicada) só é executável dentro do banco do DP.

Por isso o Champions aplica o padrão: `private.fn_commission_rule_for` devolve
`app_config['comissao.percentual_padrao']` (4%) para qualquer vendedor. É a fonte única dos
gatilhos de comissão e das telas. O padrão ainda não tem tela própria.

## O que falta (nada disso existe ainda)

O cálculo no Champions roda em gatilho do banco, que não chama API externa. O DP precisa
**empurrar** o percentual já resolvido.

1. **DP (dono do dado)** publica na malha um evento, proposta
   `comissao.percentual.definido` v1, registrado no kit `Promo_Tarefas_Integra-o_Sistemas`:
   - `ids`: `dp_colaborador_id`, `dp_empresa_id`;
   - `dados`: `percentual`, `vigencia_inicio`, `vigencia_fim` (ou nulo), `origem`
     (`pessoa` | `cargo` | `padrao_empresa` | `padrao_sistema`), `regra_id` (o mesmo na abertura e no
     encerramento: é ele que liga os dois; cancelar = `vigencia_fim` antes do início);
   - quando: regra criada, encerrada ou cancelada, padrão alterado, troca de cargo,
     admissão; e uma carga inicial de todos os ativos.
     Quem decide o formato é o DP; uma ação nova na `colaboradores-api` com busca
     periódica também atende.
2. **Operação**: Champions como destino desses eventos no DP e o mesmo segredo nos dois
   lados (`PROMO_EVENTOS_WEBHOOK_SECRETS` aqui).
3. **Champions**: pronto na migration `20270338000000`. `colaborador.criado`/`atualizado`
   ligam o vendedor pelo `email_corporativo`; `comissao.percentual.definido` fica guardado
   por vigência em `private.comissao_percentual_dp` (só o evento grava, sem tela de edição)
   e `private.fn_commission_rule_for` lê o valor que cobre a data da venda. Só vale evento
   com origem `dp`. Sem vínculo ou sem valor recebido: 4%. Falta só o tipo entrar no kit
   (1) e o destino ser ligado (2).

Comissão aprovada ou paga não muda de percentual (gatilho
`trg_trava_percentual_comissao_fechada`).
