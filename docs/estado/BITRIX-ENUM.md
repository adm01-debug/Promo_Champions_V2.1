# Valor `bitrix24` do enum `integration_kind` — retirado do tipo

## O que era

O enum `public.integration_kind` nasceu com o valor `bitrix24`, usado por
`integration_connections`. O Bitrix24 saiu do ecossistema e a medição de
24/12/2026 mostrou **0 linhas com `kind='bitrix24'`** — o valor não tem dono.

Uma migration anterior (`20270277000000_bitrix_fora_de_verdade.sql`, PR #1776)
manteve o valor declarado de propósito, com o argumento de que "remover valor de
enum exige recriar o tipo e derrubar dependentes". Esse argumento vale para
tipos com muitas colunas dependentes; `integration_kind` tem **uma**:
`integration_connections.kind`.

A migration `20270278000000_integration_kind_sem_bitrix.sql` (esta PR) recria o
tipo sem `bitrix24`, com `USING col::text::integration_kind_novo` — o caminho
padrão do Postgres para remover valor de enum sem perder linha nenhuma.

## Por que importa

Enquanto o valor existir, uma integração nova pode ser cadastrada como
`kind='bitrix24'` e voltar a criar dependência de um sistema que não usamos
mais. O objetivo do projeto é justamente impedir isso.

## Onde ficou registrado

- Migration: `supabase/migrations/20270278000000_integration_kind_sem_bitrix.sql`
- O comentário da `20270277000000` (item 4) ainda diz que o valor fica. Ele
  descreve **aquela** migration no momento em que ela rodou; a remoção vem
  depois, nesta. Não há contradição: migration é registro histórico.

## Reverter

Recriar o tipo com o valor de volta (`CREATE TYPE ... ('bitrix24')`). Nenhum
dado se perde — não há linha com esse valor.
