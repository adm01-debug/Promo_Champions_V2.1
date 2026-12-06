/**
 * Contrato: nenhuma consulta de `sales` do biService pode contar venda
 * apagada por soft delete.
 *
 * Sem `.is('deleted_at', null)` o painel do gestor e o do vendedor somavam
 * no faturamento, na meta e no pipeline negócios que o time já excluiu —
 * número inflado em cima do qual se decide comissão e meta.
 *
 * Varredura estática do arquivo: cada cadeia que começa em
 * `.from('sales')` tem de filtrar `deleted_at` antes de terminar.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BI_SERVICE = path.resolve(__dirname, '../services/biService.ts');

/** Cada bloco de linhas que começa em `.from('sales')` até o fim da cadeia. */
function cadeiasDeSales(source: string): { linha: number; corpo: string }[] {
  const linhas = source.split('\n');
  const cadeias: { linha: number; corpo: string }[] = [];

  linhas.forEach((linha, i) => {
    if (!linha.includes(".from('sales')")) return;
    const corpo: string[] = [];
    for (let j = i + 1; j < linhas.length; j++) {
      const atual = linhas[j] ?? '';
      // A cadeia termina quando a linha deixa de ser um `.metodo(...)`.
      if (!atual.trim().startsWith('.')) break;
      corpo.push(atual);
    }
    cadeias.push({ linha: i + 1, corpo: corpo.join('\n') });
  });

  return cadeias;
}

describe('biService ignora venda excluída', () => {
  const source = fs.readFileSync(BI_SERVICE, 'utf8');
  const cadeias = cadeiasDeSales(source);

  it('encontra as consultas de sales do arquivo', () => {
    expect(cadeias.length).toBeGreaterThanOrEqual(9);
  });

  it('toda consulta de sales filtra deleted_at is null', () => {
    const semFiltro = cadeias
      .filter(c => !c.corpo.includes(".is('deleted_at', null)"))
      .map(c => `biService.ts:${c.linha}`);

    expect(semFiltro).toEqual([]);
  });
});
