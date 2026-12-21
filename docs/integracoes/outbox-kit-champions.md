# Outbox do kit para o Champions: plano de adoção (só análise)

Tarefa do coordenador de 2026-12-14 19:31. Este documento **não muda código, banco nem deploy**: descreve como o Champions passa a publicar eventos pela outbox do kit `promo-tarefas` e como as 5 filas próprias de hoje migram **sem perder uma linha**.

## 1. O que existe hoje no Champions

| Fila própria | Migration | Dreno (edge function) | Destino (env) |
| --- | --- | --- | --- |
| `supply_outbox` | `20261126090000_champions_supply_outbox.sql` | `supply-dispatch` | `PROMO_SUPPLY_WEBHOOK_URL` / `PROMO_SUPPLY_WEBHOOK_SECRET` |
| `sales_outbox` | `20261211120000_sales_outbox_para_finance.sql` | `sales-dispatch` | `PROMO_FINANCE_VENDA_URL` / `PROMO_FINANCE_WEBHOOK_SECRET` |
| `credit_outbox` | `20261128130000_analise_credito_primeira_venda.sql` | `credit-dispatch` | `PROMO_FINANCE_CREDITO_WEBHOOK_URL` / `_SECRET` |
| `winloss_webhook_outbox` | `docs/WEBHOOKS_SAIDA.md` | `winloss-webhook-drain` | env de win/loss |
| `webhook_outbox` | `20261208530000_webhook_outbox_generico.sql` | `webhook-outbox-drain` → `dispatch-webhook` | tela de Webhooks (9 eventos) |
| `edge_retry_events` | `_shared/retry.ts` | — | telemetria de retry, **não é fila de negócio** |

Todas já fazem claim com `SKIP LOCKED`, backoff exponencial e dead-letter em ~5 tentativas. Assinatura: `X-Webhook-Signature-V2` = `t=<ts>,v1=<hex HMAC-SHA256(segredo, ts + "." + corpo)>`, tolerância de 5 min (`docs/WEBHOOKS_SAIDA.md`).

### Estado real em produção (consultado em 2026-12-14)

```
credit_outbox            delivered      7
supply_outbox            delivered    279
sales_outbox             quarentena   241   (todas created_at 2026-12-07, attempts 0)
webhook_outbox                          0
winloss_webhook_outbox                  0
```

As 241 linhas de `sales_outbox` têm `last_error` uniforme: `historico_anterior_ao_dispatcher: pedido de 07/12/2026 ja tratado pelo Financeiro por fora; liberar individualmente se preciso`. Não foram perdidas: estão paradas de propósito, esperando decisão. **Migração nenhuma pode apagá-las.**

## 2. Divergência encontrada: constraint de `sales_outbox`

Produção aceita `CHECK (status = ANY (ARRAY['pending','processing','delivered','dead','quarentena','historico']))`. O repositório, em `20261211120000_sales_outbox_para_finance.sql:33`, só permite `pending, processing, delivered, dead`.

Consequência: uma migration nova que recrie a tabela (ou que reproduza o repo em ambiente limpo) **falha** ou perde as linhas em `quarentena`. O ledger de migrations está em 893 em produção x 893 no repositório, então a alteração entrou por fora do ledger — o mesmo padrão de DDL direto em produção já reportado ao coordenador.

**Antes de qualquer adoção da outbox do kit**, uma migration de alinhamento (repo → produção) precisa oficializar `quarentena` e `historico` na constraint, com `NOT VALID` + `VALIDATE` para não travar a tabela.

## 3. O que o kit oferece

`sql/promo_eventos_modelo.sql` (main) + `edge/eventos-despachante` + `edge/eventos-inbox`.

| Objeto | Papel |
| --- | --- |
| `evento_destinos` | 1 linha por destino (URL, tipos assinados ou `*`, nome da chave do segredo). Segredo **nunca** no banco: fica em `PROMO_EVENTOS_*`. |
| `outbox` | fato publicado (`tipo`, `versao`, `dados`, `ids`, origem, chave de idempotência). |
| `outbox_entregas` | 1 linha por destino x evento, com `proxima_tentativa_em`. Destino fora do ar não segura os outros. |
| `evento_inbox` | deduplicação do lado de quem recebe. |
| `evento_publicacao_falha` | evento publicado sem destino conhecido (0.19.1) — não perde o fato. |
| `eventos_publicar(tipo, versao, dados, ids, origem, chave)` | **6 argumentos** (a versão antiga tinha 5). Só `service_role`. |
| `eventos_reservar_lote(int)`, `eventos_finalizar(...)`, `eventos_receber(...)`, `eventos_reenfileirar(...)`, `eventos_reprocessar_entrada(uuid)`, `eventos_reenviar_janela(text, timestamptz, timestamptz)` | ciclo completo, todos `revoke` de `public, anon, authenticated`. |
| `eventos-despachante` | cron de 1 min, `x-cron-secret`, backoff 2→64 min, morto em 8 tentativas, reserva parada há 5 min volta para a fila. |

Versão de referência: **0.19.1** (branch `claude/fix-evento-sem-destino-guarda-payload-261214-2000`, 133 testes de banco verdes).

## 4. Os 5 eventos que o Champions passa a publicar

Contratos em `contratos/eventos/*/v1.json` do kit.

| Evento | ids obrigatórios | dados |
| --- | --- | --- |
| `pedido.criado/v1` | `champions_pedido_id`, `champions_item_id`, `singu_empresa_id` | `numero`, `valor_total`, `prazo_dias`, `item` |
| `os.aberta/v1` | `champions_pedido_id`, `champions_item_id` | `prazo`, `observacoes`, `tecnica` |
| `pedido.alterado/v1` | idem `pedido.criado` | `fase_em_que_cancelou`, `motivo`, `custo_incorrido`, `destino_do_sinal`, `alterado_para` |
| `pedido.cancelado/v1` | **contrato idêntico** a `pedido.alterado` | idem |
| `champions.pedido.status/v1` | `champions_pedido_id` (+ `singu_empresa_id`, `champions_item_id`, `zapp_conversa_id` opcionais) | `etapa`, `prazo_situacao` (`normal\|risco\|atrasado`), `previsao_entrega`, `atualizado_em` |

Situação hoje no código (`git grep` em `origin/main`):

- já emitidos por fila própria: `pedido.criado` (14 refs), `venda.aprovada` (4), `orcamento.aprovado` (5), `credito.solicitado` (4), `credito.decidido` (1), `winloss.deal.won` (3), `winloss.deal.lost` (3);
- **não existem** em lugar nenhum: `os.aberta`, `pedido.alterado`, `pedido.cancelado`, `champions.pedido.status`.

## 5. Mapa fila própria → evento do kit

| Fila própria | Evento equivalente no kit | Observação |
| --- | --- | --- |
| `supply_outbox` (`event = 'pedido.criado'`) | `pedido.criado/v1` | falta incluir `singu_empresa_id` nos `ids` |
| `credit_outbox` (`pedido.criado` para análise de crédito) | `pedido.criado/v1` com destino separado | mesmo tipo, destino diferente → 2 linhas em `evento_destinos` |
| `sales_outbox` | `venda.aprovada`, `orcamento.aprovado`, `pedido.alterado`, `pedido.cancelado` | **contrato de saída muda**: o Financeiro hoje recebe o formato do `sales-dispatch`; o kit manda o envelope RB-004 |
| `winloss_webhook_outbox` | `winloss.deal.won/lost` | idem, formato muda |
| `webhook_outbox` (genérica, 9 eventos: `deal.*`, `client.created`, `task.completed`, `approval.*`, `test.ping`) | mantém como está na fase 1 | é a tela de Webhooks do cliente, cadastro livre — migrar por último |

### 5.1 O ponto que impede a troca hoje: o dialeto de assinatura

O kit assina `sha256=<hex>` sobre `${x-timestamp}.${corpo}` com cabeçalhos `x-webhook-signature` e `x-timestamp`. O Champions usa `X-Webhook-Signature-V2: t=<ts>,v1=<hex>`.

Mesma HMAC-SHA256, **embalagem diferente**. Quem recebe (Finance, Supply) confere com o dialeto do Champions. Se o Champions passar a mandar pelo kit sem ajuste, **todo evento é rejeitado** por assinatura inválida.

O kit já resolveu isso: `edge/_shared/promo-tarefas/assinatura.ts` tem `conferirAssinaturaCompativel` com modos (kit / transição / produção), e `assinatura.compativel.test.ts` prova os dois dialetos. Só que isso é do **lado receptor**. Do lado emissor, ou o Champions passa a usar o dialeto do kit (e os receptores aceitam em modo transição), ou o despachante precisa de emissor compatível com o formato V2. **Decisão de contrato com o coordenador — não pode ser tomada só pelo Champions.**

## 6. Plano de migração sem perder linha

Fase 0 — pré-requisitos (migration, exige aprovação do dono)
1. Aplicar `sql/promo_eventos_modelo.sql` 0.19.1 no banco do Champions.
2. Migration de alinhamento da constraint de `sales_outbox` (seção 2), sem recriar tabela.
3. Deploy do `eventos-despachante` (cron `x-cron-secret`, `verify_jwt = false`) e criar os segredos `PROMO_EVENTOS_*`.
4. Cadastrar em `evento_destinos` um destino por receptor real (Supply, Finance-venda, Finance-crédito, win/loss) apontando para as **URLs atuais** — nenhum consumidor precisa mudar de endereço.

Fase 1 — dupla escrita (nenhuma fila antiga é desligada)
5. Cada trigger que hoje insere em `supply_outbox`, `sales_outbox`, `credit_outbox`, `winloss_webhook_outbox` **também** chama `eventos_publicar(...)` na mesma transação, com a chave de idempotência = o mesmo id que a fila própria usa.
6. Convivência por janela medida (proposta: 7 dias) comparando, por tipo, contagem na fila própria x `outbox` x `outbox_entregas` com status `entregue`. Critério de igualdade: mesma quantidade, mesmos ids, mesma janela.

Fase 2 — corte, fila por fila
7. Liga o destino no kit para aquele tipo e desliga o dreno próprio **daquele tipo só** (feature flag por fila, não por deploy).
8. Antes de desligar, `select count(*)` da fila própria com status diferente de `delivered` = 0. A tabela não é apagada.
9. `sales_outbox` é a última das operacionais: as **241 linhas em `quarentena` ficam intocadas**. Elas não entram na outbox do kit (já foram tratadas por fora, em 07/12) e não podem ser republicadas sem decisão explícita do dono — republicar geraria venda duplicada no Financeiro. Elas continuam legíveis na tabela antiga até alguém liberar ou arquivar individualmente.

Fase 3 — limpeza
10. Depois de 30 dias com `outbox_entregas` sem pendência e fila própria parada, renomeia a tabela antiga para `<nome>_legado_2026` (não apaga). Documenta em `docs/WEBHOOKS_SAIDA.md`.

Rollback: cada fase é reversível — desligar `eventos_publicar` do trigger e religar o dreno próprio devolve o estado anterior, porque a fase 1 nunca para de gravar na fila antiga.

## 7. O que não está resolvido

1. **Dialeto de assinatura** (seção 5.1): depende de acordo com o coordenador e com os receptores. Bloqueia a fase 2.
2. **Formato do envelope**: o kit manda RB-004; os receptores do Champions esperam o formato do `sales-dispatch`/`supply-dispatch`. Precisa contrato acordado antes da fase 2.
3. **`champions.pedido.status`**: produtor criado em `20270217000000_produtor_status_do_pedido_no_barramento.sql` (trigger em `orders`). `previsao_entrega` nasce de `orders.prazo_prometido`; `prazo_situacao` sai `atrasado` quando o prazo prometido passou e o pedido não foi entregue nem cancelado, senão `normal`. **Continua aberto:** o valor `risco` não é emitido, porque não existe regra de "prazo em risco" no Champions (decisão do dono).
4. **`os.aberta`**: o Champions hoje emite `pedido.criado` para a Supply; a OS é um segundo fato, hoje implícito. Publicar `os.aberta` exige identificar a transição exata no fluxo.
5. **Destino do `eventos-despachante`**: no Champions, quem cria cron hoje não é padronizado entre as filas; o deploy do despachante precisa de decisão de infra (item da regra 8).

## 8. Evidência

- Contagens: consulta à Management API do projeto `usyxfpqlsspldubptrdl` em 2026-12-14.
- Constraint: `pg_get_constraintdef` de `sales_outbox_status_check` x `20261211120000_sales_outbox_para_finance.sql:33`.
- Ausência das tabelas do kit no Champions: consulta a `information_schema.tables` retornou vazio para `outbox`, `outbox_entregas`, `evento_inbox`, `evento_destinos`, `evento_publicacao_falha`.
- Eventos emitidos: `git grep` em `origin/main` em `supabase/`.
- Objetos e assinatura do kit: `sql/promo_eventos_modelo.sql`, `edge/_shared/promo-tarefas/assinatura.ts`, `README.md` (main).
## 9. Item do pedido completo (TAREFA 179 [2], 2026-12-17)

A migration `20261230210000_item_do_pedido_completo.sql` faz o item do pedido levar consigo o que foi vendido, não só nome, quantidade e preço:

| Onde | O que ganha | De onde vem |
| --- | --- | --- |
| `order_items` | `color_name`, `tecnica`, `local_aplicacao`, `quantidade_personalizada`, `personalizacao` (snapshot jsonb), `gifts_item_id`, `total_price` | `quotes.items[]` do orçamento do pedido: pelo `gifts_item_id` do item (chave forte, separa cor); sem ele, por nome + quantidade + preço |
| `supply_outbox.payload` (`pedido.criado`) | `tecnica`, `cor`, `local`, `quantidade_personalizada` | `order_items` do item da OS |

Regras: técnica e local saem em pares `tecnica @ local` (`Laser @ Peito + Silk @ Costas`), então não desalinham; `local` continua a lista de lugares (`Costas + Peito`). `quantidade_personalizada` é peça personalizada (a quantidade do item), não a soma das gravações — 2 aplicações na mesma peça são 1 peça. Item que não casa (zero ou mais de 1 candidato) **não chuta e não passa em silêncio**: abre tarefa alta para o vendedor e guarda os candidatos em `order_items.personalizacao`. Chave só entra no payload quando o dado existe (quem não tem personalização continua com o payload de antes). O consumidor (Supply) ignora chave desconhecida até passar a lê-la.
