/**
 * Regra do dono (29/12/2026): guardar tudo, para sempre. Ninguem troca nem
 * anonimiza dado de pessoa, nem administrador. A tela nao pode mais executar a
 * anonimizacao; ela informa que a execucao esta desligada e que o pedido
 * continua registrado, em aberto, com data e responsavel.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const fonte = readFileSync(resolve(__dirname, 'AdminSolicitacoesTitular.tsx'), 'utf8');

describe('AdminSolicitacoesTitular: execucao desligada', () => {
  it('informa que a execucao esta desligada e que o pedido segue registrado', () => {
    expect(fonte).toContain('Esta execução está desligada');
    expect(fonte).toContain('continua registrado e em aberto');
    expect(fonte).toContain('com data e responsável');
  });

  it('nao executa mais a anonimizacao do titular', () => {
    expect(fonte).not.toContain('void handleAnonymize()');
    expect(fonte).not.toContain('void _handleAnonymize()');
  });
});
