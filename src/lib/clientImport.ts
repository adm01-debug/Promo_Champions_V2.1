import {
  isValidImportEmail,
  isValidImportPhone,
  validateImportRecord,
} from '@/lib/csvImportParser';

/**
 * Triagem das linhas lidas antes de gravar cadastro (etapas 129 e 130).
 *
 * O leitor de CSV garante que a coluna certa foi para o campo certo; esta
 * triagem garante que o conteúdo faz sentido. Nada valida e-mail no caminho de
 * gravação — a ponte `publish-client-to-singu` repassa o valor como veio
 * (index.ts:85) —, então "joao-arroba-exemplo.com" viraria cadastro com e-mail
 * que não casa com contato nenhum. A linha é rejeitada e o número aparece na
 * pré-visualização para o operador corrigir o arquivo.
 *
 * EXP-04: esta é a ÚNICA triagem. A tela /import-export a refazia inline, com a
 * regra de contato de `validateImportRecord` (e-mail + telefone) enquanto aqui
 * só o e-mail era olhado — duas regras decidindo o mesmo. A decisão de aceitar
 * ou rejeitar agora delega a `validateImportRecord`, a regra que já rodava em
 * produção; o detalhamento por motivo abaixo existe só para o aviso da prévia.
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
  /** Linhas com telefone preenchido em formato inválido. */
  telefoneInvalido: number;
  /** Linha do arquivo (1 = cabeçalho) de cada rejeição por telefone, até 10. */
  telefoneInvalidoLinhas: number[];
  /** Linhas rejeitadas por contato (e-mail ou telefone): o número da prévia. */
  contatoInvalido: number;
  /** Total descartado = sem nome + contato inválido. */
  rejected: number;
}

/** Quantas linhas o aviso da prévia chega a listar; o contador conta todas. */
const LINHAS_REPORTADAS = 10;

export function isValidEmail(value: string | null | undefined): boolean {
  return !!value && isValidImportEmail(value);
}

export function triageImportRows(rows: Record<string, string>[]): ImportTriage {
  const accepted: ImportCandidateRow[] = [];
  const emailInvalidoLinhas: number[] = [];
  const telefoneInvalidoLinhas: number[] = [];
  let semNome = 0;
  let emailInvalido = 0;
  let telefoneInvalido = 0;
  let contatoInvalido = 0;

  rows.forEach((row, idx) => {
    const linhaDoArquivo = idx + 2;
    const name = (row.name || '').trim();
    if (!name) {
      semNome++;
      return;
    }
    const email = (row.email || '').trim();
    const phone = (row.phone || '').trim();

    if (validateImportRecord({ email, phone }).length > 0) {
      contatoInvalido++;
      if (email && !isValidImportEmail(email)) {
        emailInvalido++;
        if (emailInvalidoLinhas.length < LINHAS_REPORTADAS) {
          emailInvalidoLinhas.push(linhaDoArquivo);
        }
      }
      if (phone && !isValidImportPhone(phone)) {
        telefoneInvalido++;
        if (telefoneInvalidoLinhas.length < LINHAS_REPORTADAS) {
          telefoneInvalidoLinhas.push(linhaDoArquivo);
        }
      }
      return;
    }

    accepted.push({
      name,
      email: email || null,
      phone: phone || null,
      company: (row.company || '').trim() || null,
    });
  });

  return {
    accepted,
    semNome,
    emailInvalido,
    emailInvalidoLinhas,
    telefoneInvalido,
    telefoneInvalidoLinhas,
    contatoInvalido,
    rejected: semNome + contatoInvalido,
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
