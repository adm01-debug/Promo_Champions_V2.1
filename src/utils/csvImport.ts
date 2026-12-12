import Papa from 'papaparse';

/**
 * Leitura de CSV da importação de clientes (etapa 129 / achado A-78).
 *
 * Antes: `lines[0].split(delimiter)` e `line.split(delimiter)` no
 * `ImportExport.tsx`. Um campo entre aspas contendo o delimitador — "Empresa,
 * Ltda" — partia a linha e deslocava todas as colunas seguintes: telefone caía
 * em e-mail e assim por diante, sem nenhum aviso, porque o nome continuava
 * preenchido. Aqui a leitura tem estado de aspas (Papa Parse, que já é
 * dependência do projeto) e o delimitador é detectado fora das aspas.
 */

export interface CsvImportResult {
  headers: string[];
  rows: Record<string, string>[];
  errors: string[];
}

export interface ClientImportTriage {
  aceitos: Record<string, string>[];
  semNome: number;
  contatoInvalido: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  const texto = (value ?? '').trim();
  if (!texto || texto.length > 254) return false;
  return EMAIL_RE.test(texto);
}

/** Telefone válido = 10 a 13 dígitos depois de tirar a máscara. */
export function isValidPhone(value: string): boolean {
  const digitos = (value ?? '').replace(/\D/g, '');
  return digitos.length >= 10 && digitos.length <= 13;
}

function contarForaDeAspas(linha: string, alvo: string): number {
  let contador = 0;
  let dentroDeAspas = false;

  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (c === '"') {
      if (dentroDeAspas && linha[i + 1] === '"') {
        i += 1;
        continue;
      }
      dentroDeAspas = !dentroDeAspas;
      continue;
    }
    if (!dentroDeAspas && c === alvo) contador += 1;
  }

  return contador;
}

/** `,`, `;` ou tabulação — o que aparecer mais vezes fora das aspas. */
export function detectDelimiter(text: string): string {
  const primeira = text.split(/\r?\n/).find(linha => linha.trim().length > 0) ?? '';
  let melhor = ',';
  let maior = 0;

  for (const candidato of [';', ',', '\t']) {
    const ocorrencias = contarForaDeAspas(primeira, candidato);
    if (ocorrencias > maior) {
      maior = ocorrencias;
      melhor = candidato;
    }
  }

  return melhor;
}

/** Nome de coluna vazio vira `coluna N` e nome repetido ganha sufixo — nenhuma coluna se perde. */
function nomesUnicos(cabecalho: string[]): string[] {
  const usados = new Map<string, number>();

  return cabecalho.map((nome, indice) => {
    const base = nome.trim() || `coluna ${indice + 1}`;
    const repeticoes = usados.get(base) ?? 0;
    usados.set(base, repeticoes + 1);
    return repeticoes === 0 ? base : `${base} (${repeticoes + 1})`;
  });
}

export function parseClientCsv(text: string): CsvImportResult {
  const conteudo = (text ?? '').replace(/^\uFEFF/, '');
  if (!conteudo.trim()) return { headers: [], rows: [], errors: [] };

  const parsed = Papa.parse<string[]>(conteudo, {
    delimiter: detectDelimiter(conteudo),
    skipEmptyLines: 'greedy',
  });

  const tabela = parsed.data.map(linha => linha.map(celula => (celula ?? '').trim()));
  const [cabecalho = [], ...corpo] = tabela;
  const headers = nomesUnicos(cabecalho);
  const esperado = headers.length;

  const errors = parsed.errors.map(
    erro => `linha ${erro.row !== undefined ? erro.row + 1 : '?'}: ${erro.message}`
  );

  const rows: Record<string, string>[] = [];
  corpo.forEach((colunas, indice) => {
    if (!colunas.some(celula => celula.length > 0)) return;

    const numeroDaLinha = indice + 2;
    if (colunas.length !== esperado) {
      errors.push(
        `linha ${numeroDaLinha}: ${colunas.length} coluna(s), o cabeçalho tem ${esperado}`
      );
    }

    const row: Record<string, string> = {};
    headers.forEach((header, posicao) => {
      row[header] = colunas[posicao] ?? '';
    });
    rows.push(row);
  });

  return { headers, rows, errors };
}

/**
 * Separa o que pode ser gravado do que não pode, antes de qualquer escrita:
 * sem nome não entra na base; e-mail ou telefone preenchido e inválido também
 * não — é a contaminação que a divisão por caractere escondia.
 */
export function triarClientes(rows: Record<string, string>[]): ClientImportTriage {
  const aceitos: Record<string, string>[] = [];
  let semNome = 0;
  let contatoInvalido = 0;

  for (const row of rows) {
    const nome = (row.name ?? '').trim();
    if (!nome) {
      semNome += 1;
      continue;
    }

    const email = (row.email ?? '').trim();
    const telefone = (row.phone ?? '').trim();
    const emailRuim = email.length > 0 && !isValidEmail(email);
    const telefoneRuim = telefone.length > 0 && !isValidPhone(telefone);

    if (emailRuim || telefoneRuim) {
      contatoInvalido += 1;
      continue;
    }

    aceitos.push(row);
  }

  return { aceitos, semNome, contatoInvalido };
}
