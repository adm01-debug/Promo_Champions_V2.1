import { describe, it, expect } from 'vitest';
import {
  PRODUCTION_PROJECT_REF,
  isNonProductionBuildOnProductionDb,
  projectRefFromUrl,
} from './deployEnv';

const PROD_URL = `https://${PRODUCTION_PROJECT_REF}.supabase.co`;

describe('projectRefFromUrl', () => {
  it('extrai o ref de uma URL de projeto Supabase', () => {
    expect(projectRefFromUrl(PROD_URL)).toBe(PRODUCTION_PROJECT_REF);
    expect(projectRefFromUrl(`${PROD_URL}/`)).toBe(PRODUCTION_PROJECT_REF);
    expect(projectRefFromUrl(`  ${PROD_URL}  `)).toBe(PRODUCTION_PROJECT_REF);
  });

  it('devolve null para o que não é projeto Supabase', () => {
    expect(projectRefFromUrl('')).toBeNull();
    expect(projectRefFromUrl('https://exemplo.com')).toBeNull();
    // http:// não conta — só https
    expect(projectRefFromUrl(`http://${PRODUCTION_PROJECT_REF}.supabase.co`)).toBeNull();
    // ref curto demais (o formato tem 20 caracteres)
    expect(projectRefFromUrl('https://abc.supabase.co')).toBeNull();
  });
});

describe('isNonProductionBuildOnProductionDb', () => {
  it('build de produção nunca avisa, mesmo apontando para produção', () => {
    expect(isNonProductionBuildOnProductionDb(PROD_URL, 'production')).toBe(false);
  });

  it('preview apontando para o banco de produção avisa', () => {
    // É o caso real hoje: env.ts cai no default de produção quando o preview
    // não tem VITE_SUPABASE_URL própria.
    expect(isNonProductionBuildOnProductionDb(PROD_URL, 'preview')).toBe(true);
  });

  it('development e local apontando para produção também avisam', () => {
    expect(isNonProductionBuildOnProductionDb(PROD_URL, 'development')).toBe(true);
    expect(isNonProductionBuildOnProductionDb(PROD_URL, 'local')).toBe(true);
  });

  it('preview apontando para outro projeto não avisa', () => {
    // O dia em que existir um Supabase de staging (docs/STAGING.md), a faixa
    // precisa sumir sozinha — é isto que trava esse comportamento.
    expect(
      isNonProductionBuildOnProductionDb(
        'https://abcdefghijklmnopqrst.supabase.co',
        'preview'
      )
    ).toBe(false);
  });

  it('URL vazia ou inválida não avisa (não inventa risco)', () => {
    expect(isNonProductionBuildOnProductionDb('', 'preview')).toBe(false);
    expect(isNonProductionBuildOnProductionDb('não-é-url', 'preview')).toBe(false);
  });
});
