import Papa from 'papaparse';

/**
 * Etapa 129 (docs/qa/04-PLANO.md, achado A-129): a importacao de clientes
 * partia a linha com `split(delimiter)`, entao um campo entre aspas que
 * contivesse o delimitador (ex.: `"Empresa, Ltda"`) deslocava todas as
 * colunas seguintes -- telefone caia em e-mail, e-mail caia em empresa --
 * e o registro era gravado trocado. Nada disso dava erro: o nome continuava
 * preenchido, e o filtro `records.filter(r => r.name)` deixava passar.
 *
 * O parser real e o `papaparse`, que ja e dependencia do projeto (usado no
 * export e no CS360). Aqui ficam as tres pecas puras -- parse, deteccao de
 * delimitador (Papa faz sozinho entre `,` `;` `\t` `|`) e validacao de
 * contato -- para poderem ser testadas sem DOM.
 */

export type ImportRow = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidImportEmail = (value: string): boolean => EMAIL_RE.test(value.trim());

/** Telefone importavel: 8 a 15 digitos, com ou sem mascara/DDI. */
export const isValidImportPhone = (value: string): boolean => {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
};

export interface ParsedImportCsv {
  headers: string[];
  rows: ImportRow[];
}

export function parseImportCsv(text: string): ParsedImportCsv {
  const result = Papa.parse<ImportRow>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
    // '' = deteccao automatica entre `,` `;` `\t` `|` `:` -- cobre CSV, TSV
    // e o CSV com `;` que o Excel em portugues gera.
    delimiter: '',
    // Coluna sem cabecalho (comum no export do Excel) continua no arquivo:
    // o PapaParse guarda o valor sob a chave vazia e o `filter(h.length > 0)`
    // logo abaixo descartava a coluna inteira, perdendo o dado sem avisar.
    transformHeader: (header, index) => header.trim() || `coluna ${index + 1}`,
  });

  const headers = (result.meta.fields ?? []).filter(h => h.length > 0);
  const rows = (result.data ?? [])
    .map(row => {
      const clean: ImportRow = {};
      headers.forEach(h => {
        clean[h] = (row[h] ?? '').trim();
      });
      return clean;
    })
    .filter(row => headers.some(h => row[h] !== ''));

  return { headers, rows };
}

/**
 * Valida apenas o que o import grava. Campo vazio nao e erro -- e-mail e
 * telefone sao opcionais no cadastro; o erro e o valor preenchido e invalido,
 * que antes entrava silenciosamente na base.
 */
export function validateImportRecord(
  record: Record<string, string | null | undefined>
): string[] {
  const errors: string[] = [];
  const email = (record.email ?? '').trim();
  if (email && !isValidImportEmail(email)) errors.push(`email invalido: ${email}`);
  const phone = (record.phone ?? '').trim();
  if (phone && !isValidImportPhone(phone)) errors.push(`telefone invalido: ${phone}`);
  return errors;
}
