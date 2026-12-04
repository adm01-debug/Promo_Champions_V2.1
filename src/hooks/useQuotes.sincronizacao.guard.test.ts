/**
 * Guarda estática: o caminho de orçamentos NÃO chama `transition_sale_status`.
 *
 * POR QUE
 *
 * `useUpdateQuoteStatus` tinha um segundo mapeamento orçamento→venda, diferente
 * do do banco, seguido de uma chamada à RPC da máquina de estados. O trigger
 * `tr_sync_quote_to_sale` já grava `sales.status` dentro do mesmo UPDATE, então
 * o front disputava com o trigger — e perdia:
 *
 *  • approved: o trigger deixa a venda em 'closed'; o front pedia 'won' e
 *    `is_valid_status_transition('sales','closed','won')` é false, então a RPC
 *    levantava exceção e a tela mostrava "Erro ao atualizar status" — em TODA
 *    aprovação de orçamento vinculado a negócio.
 *  • rejected e expired: `cancelled→lost` e `cancelled→closed` são válidas,
 *    então não dava erro — o front sobrescrevia em silêncio o status correto.
 *
 * Reintroduzir a chamada reabre o bug na hora, e é uma linha fácil de voltar
 * "para garantir a sincronização". Este teste quebra se ela voltar.
 *
 * Lê o fonte sem comentários: a documentação da correção cita o nome da RPC de
 * propósito.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const semComentarios = (fonte: string) =>
  fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');

const fonte = semComentarios(
  readFileSync(join(process.cwd(), 'src/hooks/useQuotes.ts'), 'utf-8')
);

describe('useQuotes — sincronização com o pipeline é do banco', () => {
  it('não chama transition_sale_status', () => {
    expect(fonte).not.toContain('transition_sale_status');
  });

  it('não reintroduz o mapeamento divergente do front', () => {
    // O mapeamento do banco é approved->closed / rejected->cancelled /
    // expired->cancelled. Estes três eram os do front.
    expect(fonte).not.toMatch(/newPipelineStatus\s*=\s*'won'/);
    expect(fonte).not.toMatch(/newPipelineStatus\s*=\s*'lost'/);
    expect(fonte).not.toMatch(/newPipelineStatus/);
  });

  it('segue atualizando a tabela quotes (o conserto não tirou a escrita)', () => {
    expect(fonte).toContain("from('quotes')");
    expect(fonte).toContain('OptimisticLockConflictError');
  });
});
