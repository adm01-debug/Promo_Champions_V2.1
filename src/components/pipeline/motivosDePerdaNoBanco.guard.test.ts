import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOTIVOS_DE_PERDA } from './motivoDePerda';

const MIGRATION = 'supabase/migrations/20270330000000_sete_motivos_de_perda_no_banco.sql';

describe('lista de motivos de perda: tela e banco', () => {
  it('o banco cobra exatamente os mesmos motivos da tela, na mesma ordem', () => {
    const sql = readFileSync(resolve(process.cwd(), MIGRATION), 'utf8');
    const bloco = /ARRAY\[([\s\S]*?)\]::text\[\]/.exec(sql)?.[1] ?? '';
    const doBanco = [...bloco.matchAll(/'([^']+)'/g)].map(m => m[1]);
    expect(doBanco).toEqual([...MOTIVOS_DE_PERDA]);
  });
});
