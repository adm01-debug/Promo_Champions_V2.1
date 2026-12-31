// Guard-rail estático: toda leitura de lista numa tabela que JÁ passa do teto de
// 1000 linhas do PostgREST precisa paginar com `fetchAllRows`.
//
// Sem paginação a resposta é truncada em ~1000 linhas SEM erro: a tela soma
// menos do que existe e parece certa. Medido em produção (projeto
// usyxfpqlsspldubptrdl) em 01/12/2026:
//
//   activities ............. 2.229 linhas vivas (1 vendedor tem 2.000)
//   tasks .................. 6.314 linhas vivas (4.760 nos ultimos 2 meses)
//   deal_stage_history ..... 1.437 linhas
//
// ATE 31/12/2026 uma janela de data escapava do guard, por supor que o recorte
// mantinha o resultado abaixo de 1000. Medido no banco, nao mantem: tasks
// nos ultimos 2 meses tem 4.760 e activities desde 2025-01-01 tem 2.229.
// O corte continua silencioso nesses casos, entao a janela deixou de ser
// escape: quem estourar precisa de .limit(), .range(), .single() ou
// // paginacao-safe:<razao medida>.
//
// Caso legítimo escapa com `// paginacao-safe: <razão>` na linha imediatamente
// acima do `.from(...)`. Mesmo mecanismo do guard-rail irmão em
// `all-in-calls.test.ts`, que cobre `.in()` de alta cardinalidade.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Tabelas medidas acima de 1000 linhas em produção. */
const TABELAS_ACIMA_DO_TETO = ['activities', 'tasks', 'deal_stage_history'];

const RE_FROM = new RegExp(
  `\\.from\\(\\s*['"](${TABELAS_ACIMA_DO_TETO.join('|')})['"]\\s*\\)`
);

/** Coluna que restringe a UM registro — aí o volume não é a tabela inteira. */
const RE_EQ_REGISTRO = /\.eq\(\s*['"](id|sale_id|client_id|deal_id|quote_id)['"]/;

/** Janela de data: o recorte já mantém o resultado abaixo do teto. */
// Janela de data NAO e mais escape: medido, `tasks` em 2 meses tem 4.760
// linhas. Restringir a UM registro (.eq('id'|'sale_id'|...)) continua seguro.

/** Encerra a cadeia sem risco de truncar. */
const RE_SEGURO =
  /\.range\(|\.limit\(|\.single\(|\.maybeSingle\(|head:\s*true|count:\s*'exact'/;

/** Escrita, não leitura de lista. */
const RE_ESCRITA = /\.(update|insert|upsert|delete)\(/;

function arquivosFonte(dir: string, out: string[] = []) {
  for (const nome of readdirSync(dir)) {
    if (nome === 'node_modules' || nome === '__generated' || nome.startsWith('.'))
      continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivosFonte(p, out);
    else if (/\.tsx?$/.test(p) && !/\.(test|spec)\.tsx?$/.test(p)) out.push(p);
  }
  return out;
}

/** Há `// paginacao-safe:` no bloco de comentário imediatamente acima? */
function temEscape(linhas: string[], i: number): boolean {
  for (let k = i - 1; k >= 0; k--) {
    const t = (linhas[k] ?? '').trim();
    if (t === '') continue;
    if (!t.startsWith('//')) return false;
    if (/paginacao-safe:/i.test(t)) return true;
  }
  return false;
}

/** Texto da cadeia, do `.from(...)` até o primeiro `;`. */
function cadeiaDesde(linhas: string[], i: number): string {
  const trecho: string[] = [];
  // O runner de fetchAllRows fecha no `.range(from, to)`, que vem depois do
  // `;` do callback; a leitura para no fim da sentenca, nao no `;`.
  for (let k = i; k < Math.min(i + 20, linhas.length); k++) {
    const linha = linhas[k] ?? '';
    trecho.push(linha);
    const fim = linha.indexOf(';');
    if (fim >= 0) {
      if (/\breturn\b|\.range\(\s*from\s*,/.test(linha.slice(0, fim))) break;
      // `;` do callback: so continua se o MESMO runner fecha em `.range`.
      // Senao a outra sentenca e outra consulta e nao pode ser colada aqui.
      const fechaNoRunner = linhas
        .slice(k + 1, Math.min(k + 6, linhas.length))
        .some(l => /\.range\(\s*from\s*,/.test(l));
      if (!fechaNoRunner) break;
      continue;
    }
    if (/\.range\(\s*from\s*,/.test(linha)) break;
  }
  return trecho.join('\n');
}

/** A cadeia lê a tabela inteira e pode ser truncada em 1000 linhas? */
function leTabelaInteira(txt: string): boolean {
  if (!txt.includes('.select(')) return false;
  if (RE_ESCRITA.test(txt)) return false;
  if (RE_SEGURO.test(txt)) return false;
  if (RE_EQ_REGISTRO.test(txt)) return false;
  return true;
}

function infratoresEm(arquivo: string): string[] {
  const src = readFileSync(arquivo, 'utf8');
  if (!RE_FROM.test(src)) return [];
  if (arquivo.endsWith('fetchAllRows.ts')) return [];

  const linhas = src.split('\n');
  const achados: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i] ?? '';
    if (!RE_FROM.test(linha)) continue;
    if (temEscape(linhas, i)) continue;
    if (!leTabelaInteira(cadeiaDesde(linhas, i))) continue;
    achados.push(`${arquivo}:${i + 1}  →  ${linha.trim().slice(0, 120)}`);
  }
  return achados;
}

/**
 * Divida conhecida em 31/12/2026: leituras acima do teto que ja existiam
 * quando o guard foi endurecido. Ficam listadas uma unica vez, com prazo
 * para sumirem (cada uma precisa de `fetchAllRows`). O objetivo do baseline
 * e barrar leitura NOVA sem esconder a antiga: a lista so pode encolher.
 *
 *   activities ........ 20 leituras (2.229 linhas vivas; 1 vendedor com 2.000)
 *   tasks .............  2 leituras (6.314 linhas; 4.760 nos ultimos 2 meses)
 *   deal_stage_history   4 leituras (1.437 linhas)
 */
const DIVIDA_CONHECIDA = new Set<string>([
  'src/components/analytics/ActivityHeatmap.tsx',
  'src/components/competitive/ActivityHeatmap.tsx',
  'src/components/dashboard/widgets/ActivitiesTodayWidget.tsx',
  'src/components/sdr/SDRConversionEvolution.tsx',
  'src/components/sdr/SDRConversionRanking.tsx',
  'src/hooks/activities/useActivityGoals.ts',
  'src/hooks/activities/useActivityQualityScore.ts',
  'src/hooks/dashboard/useROIDashboard.ts',
  'src/hooks/activities/useActivities.ts',
  'src/hooks/bi/useBISDR.ts',
  'src/hooks/dashboard/useFunnelData.ts',
  'src/hooks/reporting/useFunnelComparison.ts',
  'src/hooks/sales/useLimiteDeLigacoes.ts',
  'src/hooks/usePerformanceComparison.ts',
  'src/hooks/usePipelineVelocity.ts',
  'src/hooks/useSDRActivityTrend.ts',
  'src/hooks/useSDRMetrics.ts',
  'src/hooks/useSelfBenchmark.ts',
  'src/hooks/useWeeklyComparison.ts',
  'src/hooks/useWeightedForecast.ts',
  'src/pages/RelatoriosExecutivos.tsx',
  'src/services/biService.ts',
]);

describe('guard-rail de paginação (fetchAllRows)', () => {
  it('nenhuma leitura de tabela inteira acima de 1000 linhas fica sem fetchAllRows', () => {
    const infratores = arquivosFonte('src').flatMap(infratoresEm);
    const novos = infratores.filter(
      achado => !DIVIDA_CONHECIDA.has(achado.split(':')[0] ?? '')
    );
    expect(novos).toEqual([]);
  });

  it('a divida de paginacao so encolhe', () => {
    const comInfracao = new Set(
      arquivosFonte('src')
        .flatMap(infratoresEm)
        .map(achado => achado.split(':')[0] ?? '')
    );
    const quitadas = [...DIVIDA_CONHECIDA].filter(arq => !comInfracao.has(arq));
    // Arquivo da divida que ficou limpo: remova-o de DIVIDA_CONHECIDA.
    expect(quitadas).toEqual([]);
  });

  it('a lista de tabelas vigiadas não ficou vazia por acidente', () => {
    expect(TABELAS_ACIMA_DO_TETO.length).toBeGreaterThan(0);
  });
});
