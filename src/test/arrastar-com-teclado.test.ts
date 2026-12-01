import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guard-rail: superfície de arrastar-e-soltar precisa aceitar teclado.
 *
 * O `PointerSensor` do dnd-kit só responde a mouse/toque. Sem o
 * `KeyboardSensor` registrado no mesmo `useSensors`, quem navega por teclado
 * alcança o cartão e ouve "arrastável" (os `attributes` do useSortable trazem
 * role e tabIndex), aperta Espaço — e nada acontece.
 *
 * Medido em 01/12/2026: das 4 superfícies de arrastar do app, 3 já tinham o
 * par certo (TaskQueue, PlaybookCard, DashboardLayoutEditor) e só o
 * PipelineBoard não tinha — justamente onde se move negócio de etapa, a ação
 * central do CRM.
 *
 * O par canônico é `PointerSensor` + `KeyboardSensor` com
 * `coordinateGetter: sortableKeyboardCoordinates`.
 */
const RE_USE_SENSORS = /useSensors\s*\(/;

function arquivosTsx(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    if (nome.startsWith('.') || nome === 'node_modules') continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivosTsx(p, saida);
    else if (p.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(p)) saida.push(p);
  }
  return saida;
}

describe('arrastar com teclado', () => {
  it('toda superfície de arrastar registra KeyboardSensor', () => {
    const semTeclado = arquivosTsx('src').filter(arquivo => {
      const src = readFileSync(arquivo, 'utf8');
      if (!RE_USE_SENSORS.test(src)) return false;
      return !src.includes('KeyboardSensor');
    });

    expect(semTeclado).toEqual([]);
  });

  it('o KeyboardSensor recebe o coordinateGetter de lista ordenável', () => {
    const semGetter = arquivosTsx('src').filter(arquivo => {
      const src = readFileSync(arquivo, 'utf8');
      if (!src.includes('KeyboardSensor')) return false;
      return !src.includes('sortableKeyboardCoordinates');
    });

    expect(semGetter).toEqual([]);
  });
});
