/**
 * Triagem das linhas lidas antes de gravar cadastro (etapas 129 e 130).
 *
 * O leitor de CSV garante que a coluna certa foi para o campo certo; esta
 * triagem garante que o conteúdo faz sentido. Nada valida e-mail no caminho de
 * gravação — a ponte `publish-client-to-singu` repassa o valor como veio
 * (index.ts:85) —, então "joao-arroba-exemplo.com" viraria cadastro com e-mail
 * que não casa com contato nenhum. A linha é rejeitada e o número aparece na
 * pré-visualização para o operador corrigir o arquivo.
 */
export interface ImportCandidateRow {
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
}

export interface ImportTriage {
  accepted: ImportCandidateRow[];
  /** Linhas sem nome: nada a cadastrar. */
  semNome: number;
  /** Linhas com e-mail preenchido em formato inválido. */
  emailInvalido: number;
  /** Linha do arquivo (1 = cabeçalho) de cada rejeição por e-mail, até 10. */
  emailInvalidoLinhas: number[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string | null | undefined): boolean {
  return !!value && EMAIL.test(value.trim());
}

export function triageImportRows(rows: Record<string, string>[]): ImportTriage {
  const accepted: ImportCandidateRow[] = [];
  const emailInvalidoLinhas: number[] = [];
  let semNome = 0;

  rows.forEach((row, idx) => {
    const name = (row.name || '').trim();
    if (!name) {
      semNome++;
      return;
    }
    const email = (row.email || '').trim();
    if (email && !isValidEmail(email)) {
      if (emailInvalidoLinhas.length < 10) emailInvalidoLinhas.push(idx + 2);
      return;
    }
    accepted.push({
      name,
      email: email || null,
      phone: (row.phone || '').trim() || null,
      company: (row.company || '').trim() || null,
    });
  });

  return {
    accepted,
    semNome,
    emailInvalido: emailInvalidoLinhas.length,
    emailInvalidoLinhas,
  };
}

/**
 * Campo de destino provável a partir do cabeçalho. Antes a regra era
 * `header.includes('name')` — com cabeçalho em português ("Nome Completo",
 * "Telefone", "E-mail") nada casava e TODA coluna caía em "Ignorar", deixando a
 * importação sem dados. Sinônimos cobrem os dois idiomas.
 */
const ALIASES: { value: string; aliases: string[] }[] = [
  { value: 'name', aliases: ['name', 'nome', 'cliente', 'razão social', 'razao social'] },
  { value: 'email', aliases: ['email', 'e-mail', 'mail'] },
  {
    value: 'phone',
    aliases: ['phone', 'telefone', 'fone', 'celular', 'whatsapp', 'tel'],
  },
  {
    value: 'company',
    aliases: ['company', 'empresa', 'organização', 'organizacao', 'org'],
  },
];

export function suggestTarget(header: string): string {
  const h = header.toLowerCase();
  return ALIASES.find(f => f.aliases.some(a => h.includes(a)))?.value ?? 'skip';
}
