/**
 * Utilitário RFC 4180 para geração de CSV compatível com Excel pt-BR.
 * - Separador ';' (padrão pt-BR)
 * - UTF-8 BOM para acentuação
 * - Escapa aspas duplicando-as e envolve campos com vírgula/quebra em aspas
 */
type CsvCell = string | number | boolean | null | undefined | Date;

interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvCell;
}

const BOM = '\ufeff';
const SEP = ';';
const EOL = '\r\n';

function escape(cell: CsvCell): string {
  if (cell === null || cell === undefined) return '';
  const raw = cell instanceof Date ? cell.toISOString() : String(cell);
  const needsQuote = /[";\r\n]/.test(raw) || raw.includes(SEP);
  const escaped = raw.replace(/"/g, '""');
  return needsQuote ? `"${escaped}"` : escaped;
}

export function buildCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const head = columns.map(c => escape(c.header)).join(SEP);
  const body = rows.map(r => columns.map(c => escape(c.value(r))).join(SEP)).join(EOL);
  return `${BOM}${head}${EOL}${body}${EOL}`;
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

export type CsvDelimiter = ',' | ';' | '\t';

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  delimiter: CsvDelimiter;
}

/**
 * Separador da primeira linha, contando só o que está fora de aspas — um campo
 * `"Silva, João"` não pode fazer o leitor achar que o arquivo é por vírgula
 * quando ele é por ponto e vírgula. Empate fica com `,`, que é o formato do
 * export do próprio sistema.
 */
export function detectCsvDelimiter(text: string): CsvDelimiter {
  const counts: Record<CsvDelimiter, number> = { ',': 0, ';': 0, '\t': 0 };
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes) {
      if (ch === '\n') break;
      if (ch === ',' || ch === ';' || ch === '\t') counts[ch]++;
    }
  }
  if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) return '\t';
  if (counts[';'] > counts[',']) return ';';
  return ',';
}

/**
 * Tokeniza o texto respeitando aspas (RFC 4180): separador e quebra de linha
 * dentro de aspas são conteúdo, `""` é uma aspa literal, CRLF e BOM são
 * ignorados. O leitor antigo da tela fazia `split(delimiter)` e deslocava todas
 * as colunas depois do primeiro campo com vírgula (achado A-78).
 */
function tokenizeCsv(text: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let started = false;
  let i = 0;

  if (text.charCodeAt(0) === 0xfeff) i = 1;

  const endField = () => {
    row.push(field);
    field = '';
    started = true;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
    started = false;
  };

  for (; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      started = true;
      continue;
    }
    if (ch === delimiter) {
      endField();
      continue;
    }
    if (ch === '\r') continue;
    if (ch === '\n') {
      endRow();
      continue;
    }
    field += ch;
    started = true;
  }
  if (started || field.length > 0) endRow();

  return rows;
}

/**
 * Lê um CSV em cabeçalho + linhas nomeadas. Regras que a importação depende:
 * - linha inteiramente vazia é descartada (régua do Excel no fim do arquivo);
 * - célula faltante vira `''` em vez de deslocar as seguintes;
 * - valor é entregue como veio, só com espaço das pontas removido: quem valida
 *   e-mail é a regra de negócio, não o leitor;
 * - cabeçalho vazio ganha `coluna_N` e cabeçalho repetido ganha sufixo, para
 *   não perder coluna nem sobrescrever chave no registro.
 */
export function parseCsvText(text: string): ParsedCsv {
  const delimiter = detectCsvDelimiter(text);
  const raw = tokenizeCsv(text, delimiter).filter(line =>
    line.some(c => c.trim() !== '')
  );
  if (raw.length === 0) return { headers: [], rows: [], delimiter };

  const seen = new Map<string, number>();
  const headers = raw[0].map((h, idx) => {
    const base = h.trim() || `coluna_${idx + 1}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}_${n}`;
  });

  const rows = raw.slice(1).map(cols => {
    const record: Record<string, string> = {};
    headers.forEach((h, i) => {
      record[h] = (cols[i] ?? '').trim();
    });
    return record;
  });

  return { headers, rows, delimiter };
}
