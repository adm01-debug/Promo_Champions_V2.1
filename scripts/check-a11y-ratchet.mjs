#!/usr/bin/env node
/**
 * Etapa 227 do plano QA (achado A-09) - ratchet de acessibilidade.
 *
 * O a11y-sweep.yml roda o axe-core em PR mas, sem um piso acordado, a
 * varredura era informativa: o numero de violacoes serious/critical podia
 * crescer sem que ninguem percebesse. Este script le a11y-report.json
 * (reporter JSON do Playwright) e compara o TOTAL de violacoes blocking com
 * a11y-baseline.json.
 *
 * O compromisso e nao piorar, nao melhorar continuamente: piso que precisa
 * cair a cada PR trava o trabalho. Quem reduz o numero roda
 * `npm run a11y:baseline:update` e commita o novo piso na mesma PR.
 *
 * Rodar localmente:
 *   npm run build && npm run preview -- --port 5173 &
 *   npm run a11y:sweep && node scripts/check-a11y-ratchet.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const reportPath = join(process.cwd(), 'a11y-report.json');
const baselinePath = join(process.cwd(), 'a11y-baseline.json');

if (!existsSync(reportPath)) {
  console.error('? a11y-report.json nao encontrado. Rode `npm run a11y:sweep` primeiro.');
  process.exit(1);
}
if (!existsSync(baselinePath)) {
  console.error('? a11y-baseline.json nao encontrado na raiz do projeto.');
  process.exit(1);
}

const report = JSON.parse(readFileSync(reportPath, 'utf-8'));
const baseline = JSON.parse(readFileSync(baselinePath, 'utf-8'));

/** Soma blockingCount de todas as anexos `a11y-<rota>.json` dos specs. */
function collectBaselineCounts() {
  const perRoute = new Map();
  for (const suite of report.suites ?? []) {
    const walk = s => {
      for (const spec of s.specs ?? []) {
        for (const t of spec.tests ?? []) {
          for (const r of t.results ?? []) {
            for (const a of r.attachments ?? []) {
              if (!a.name.startsWith('a11y-') || !a.body) continue;
              try {
                const parsed = JSON.parse(
                  Buffer.from(a.body, 'base64').toString('utf-8')
                );
                if (typeof parsed.blockingCount !== 'number') continue;
                const key = parsed.route ?? a.name;
                perRoute.set(key, parsed.blockingCount);
              } catch {
                /* anexo em outro formato: ignora */
              }
            }
          }
        }
      }
      for (const child of s.suites ?? []) walk(child);
    };
    walk(suite);
  }
  return perRoute;
}

const current = collectBaselineCounts();
if (current.size === 0) {
  console.error(
    '? Nenhuma rota com anexo a11y-*.json no relatorio. Rotas autenticadas ficam de fora quando a sessao nao e injetada; o piso nao pode ser avaliado.'
  );
  process.exit(1);
}

const routesBaseline = baseline.routes ?? {};
const totalCurrent = [...current.values()].reduce((a, b) => a + b, 0);
const totalBaseline = Object.values(routesBaseline).reduce((a, b) => a + b, 0);

console.log('\n?? A11y Ratchet (etapa 227)\n');
console.log('  rota                       atual   piso   delta');
console.log('  ' + '-'.repeat(52));

const regressions = [];
for (const [rota, atual] of [...current.entries()].sort()) {
  const piso = routesBaseline[rota];
  if (piso === undefined) {
    console.log(`  ${rota.padEnd(24)} ${String(atual).padStart(5)}   (nova)     -`);
    if (atual > 0)
      regressions.push({ rota, atual, piso: 0, motivo: 'rota nova com violacao' });
    continue;
  }
  const delta = atual - piso;
  console.log(
    `  ${rota.padEnd(24)} ${String(atual).padStart(5)} ${String(piso).padStart(6)}   ${delta >= 0 ? '+' : ''}${delta}`
  );
  if (delta > 0)
    regressions.push({ rota, atual, piso, motivo: `${delta} violacao(oes) nova(s)` });
}

console.log('  ' + '-'.repeat(52));
console.log(
  `  ${'TOTAL'.padEnd(24)} ${String(totalCurrent).padStart(5)} ${String(totalBaseline).padStart(6)}`
);

if (regressions.length > 0) {
  console.error(`\n? Acessibilidade piorou em ${regressions.length} rota(s):`);
  for (const r of regressions) {
    console.error(`   ? ${r.rota}: ${r.piso} -> ${r.atual} (${r.motivo})`);
  }
  console.error(
    '\nO piso de a11y so desce neste projeto (etapa 227). Corrija a violacao apontada no a11y-report.json.'
  );
  process.exit(1);
}

if (totalCurrent < totalBaseline) {
  console.log(
    `\n? Melhorou de ${totalBaseline} para ${totalCurrent}. Rode \`npm run a11y:baseline:update\` e commite a11y-baseline.json na mesma PR.`
  );
}
