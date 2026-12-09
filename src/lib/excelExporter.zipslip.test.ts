/**
 * Regressao de seguranca: exceljs le .xlsx via `unzipper`, e as versoes
 * <= 0.12.3 tem Zip Slip (escrita arbitraria de arquivo por bypass de
 * validacao de caminho com prefixo irmao) -- advisory high do `npm audit`.
 *
 * exceljs@4.4.0 declara `unzipper: ^0.10.11`, que resolve para 0.10.14 e cai
 * dentro do range vulneravel. A correcao que o `npm audit fix --force`
 * ofereceria e exceljs@1.7.0, um downgrade de major que quebraria o
 * excelExporter inteiro. Em vez disso o package.json fixa
 * `overrides.unzipper`, e este teste garante duas coisas de uma vez:
 *
 *   1. a versao resolvida continua fora do range vulneravel;
 *   2. a leitura de .xlsx continua funcionando com essa versao -- um override
 *      que passe o audit mas quebre o import de planilha seria pior que o bug.
 *
 * Se alguem remover o override, o item 1 falha aqui antes de o gate
 * `Security Audit (production deps)` ficar vermelho no CI.
 */
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { createRequire } from 'node:module';

const require_ = createRequire(import.meta.url);

/** `<=0.12.3` e vulneravel; a primeira versao corrigida e 0.12.4. */
const PRIMEIRA_VERSAO_CORRIGIDA = [0, 12, 4] as const;

function compararSemver(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < 3; i += 1) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

describe('exceljs / unzipper — Zip Slip (advisory high)', () => {
  it('resolve unzipper fora do range vulneravel (<=0.12.3)', () => {
    const { version } = require_('unzipper/package.json') as { version: string };
    const partes = version.split('.').map(n => Number.parseInt(n, 10));

    expect(partes.every(n => Number.isInteger(n))).toBe(true);
    expect(
      compararSemver(partes, PRIMEIRA_VERSAO_CORRIGIDA),
      `unzipper resolvido em ${version}, que e vulneravel a Zip Slip. ` +
        'Restaure "overrides": { "unzipper": "^0.12.5" } no package.json.'
    ).toBeGreaterThanOrEqual(0);
  });

  it('continua lendo de volta um .xlsx que acabou de escrever', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Vendas');
    ws.columns = [
      { header: 'Cliente', key: 'c', width: 24 },
      { header: 'Valor', key: 'v', width: 12 },
      { header: 'Data', key: 'd', width: 14 },
    ];
    // Acentuacao cobre a decodificacao UTF-8 das sharedStrings, que e onde um
    // unzipper incompativel costuma falhar silenciosamente.
    ws.addRow({
      c: 'Acentuação ção ã é',
      v: 1234.56,
      d: new Date('2026-12-09T00:00:00Z'),
    });
    ws.addRow({ c: 'Cliente 2', v: -98.7, d: new Date('2026-01-31T00:00:00Z') });
    ws.getCell('B2').numFmt = '#,##0.00';

    const buffer = await wb.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(1024);

    const lido = new ExcelJS.Workbook();
    await lido.xlsx.load(buffer); // <- caminho que usa unzipper
    const planilha = lido.getWorksheet('Vendas');
    expect(planilha).toBeDefined();

    const cabecalho = (planilha!.getRow(1).values as unknown[]).slice(1);
    const linha2 = (planilha!.getRow(2).values as unknown[]).slice(1);
    const linha3 = (planilha!.getRow(3).values as unknown[]).slice(1);

    expect(cabecalho).toEqual(['Cliente', 'Valor', 'Data']);
    expect(linha2[0]).toBe('Acentuação ção ã é');
    expect(linha2[1]).toBeCloseTo(1234.56, 10);
    expect(linha2[2]).toBeInstanceOf(Date);
    expect(linha3[1]).toBeCloseTo(-98.7, 10);
    expect(planilha!.getCell('B2').numFmt).toBe('#,##0.00');
  });
});
