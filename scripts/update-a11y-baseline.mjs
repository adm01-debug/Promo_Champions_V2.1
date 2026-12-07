#!/usr/bin/env node
/**
 * Etapa 227 - regrava a11y-baseline.json a partir de a11y-report.json.
 * Rodar so quando o numero de violacoes CAIU e commitar o piso novo na
 * mesma PR, para o ganho ficar visivel no diff.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const reportPath = join(process.cwd(), 'a11y-report.json');
const baselinePath = join(process.cwd(), 'a11y-baseline.json');

if (!existsSync(reportPath)) {
  console.error('? a11y-report.json nao encontrado. Rode `npm run a11y:sweep` primeiro.');
  process.exit(1);
}

const report = JSON.parse(readFileSync(reportPath, 'utf-8'));
const routes = {};

const walkSuite = s => {
  for (const spec of s.specs ?? []) {
    for (const t of spec.tests ?? []) {
      for (const r of t.results ?? []) {
        for (const a of r.attachments ?? []) {
          if (!a.name.startsWith('a11y-') || !a.body) continue;
          try {
            const parsed = JSON.parse(Buffer.from(a.body, 'base64').toString('utf-8'));
            if (typeof parsed.blockingCount !== 'number') continue;
            routes[parsed.route ?? a.name] = parsed.blockingCount;
          } catch {
            /* anexo em outro formato: ignora */
          }
        }
      }
    }
  }
  for (const child of s.suites ?? []) walkSuite(child);
};
for (const suite of report.suites ?? []) walkSuite(suite);

if (Object.keys(routes).length === 0) {
  console.error('? Nenhuma rota medida; baseline nao foi alterado.');
  process.exit(1);
}

const sorted = Object.fromEntries(
  Object.entries(routes).sort(([a], [b]) => a.localeCompare(b))
);
const payload = {
  _comment:
    'Piso de acessibilidade (etapa 227). Numero de violacoes serious/critical por rota, medido pelo a11y-sweep. So pode descer: ao corrigir, rode `npm run a11y:baseline:update`.',
  medidasEm: new Date().toISOString().slice(0, 10),
  routes: sorted,
};
writeFileSync(baselinePath, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
console.log(`? a11y-baseline.json regravado com ${Object.keys(sorted).length} rota(s).`);
