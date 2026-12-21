/**
 * Links para o Zapp Web V2, o sistema de atendimento do ecossistema.
 *
 * Os botões de WhatsApp apontavam para `https://wa.me/<numero>`, que abre o
 * WhatsApp pessoal de quem clica: a conversa saía de um celular particular, não
 * entrava na caixa de entrada da empresa, o resto do time não via o histórico e
 * nada ficava ligado ao cliente no CRM. Apontando para o Zapp, a conversa abre
 * no número da empresa, com fila e histórico compartilhados.
 *
 * O Zapp recebe o telefone na rota
 * `?view=inbox&telefone=<numero>&origem=<sistema>&ref=<id>&texto=<mensagem>`
 * (Zapp_Web_V2, src/hooks/system/useDeepLinkTelefone.ts).
 *
 * A constante mora aqui, e não em `src/config/external.ts`, porque aquele
 * arquivo está sendo alterado em paralelo; `WA_ME_URL` segue exportada de lá
 * para os pontos que ainda não foram convertidos.
 */

/**
 * Endereço do Zapp em produção. `zapp-web-v2.vercel.app` responde 503
 * `DEPLOYMENT_PAUSED`; o domínio vivo é `app.zappweb.app.br`. Sobrescrever com
 * `VITE_ZAPP_URL` em homologação ou domínio próprio.
 */
export const ZAPP_URL = import.meta.env.VITE_ZAPP_URL ?? 'https://app.zappweb.app.br';

/** Teto do texto na URL; o Zapp também corta em 2000. */
const TEXTO_MAX = 2000;

export const zappBaseUrl = (): string => {
  let base = String(ZAPP_URL ?? '').trim() || 'https://app.zappweb.app.br';
  while (base.endsWith('/')) base = base.slice(0, -1);
  return base;
};

/**
 * Chave de telefone que o Zapp usa (`55` + DDD + número, só dígitos), ou `null`
 * quando o cadastro não traz um telefone brasileiro completo — fixo com 10
 * dígitos ou celular com 11, com ou sem o 55 na frente.
 */
export const normalizarTelefoneZapp = (bruto?: string | null): string | null => {
  const digitos = String(bruto ?? '').replace(/\D/g, '');
  if (digitos.length < 10) return null;
  const nacional =
    digitos.startsWith('55') && digitos.length > 11 ? digitos.slice(2) : digitos;
  if (nacional.length < 10 || nacional.length > 11) return null;
  return `55${nacional}`;
};

/**
 * URL que abre no Zapp a conversa do telefone informado, ou `null` quando o
 * número está incompleto (quem chama avisa em vez de abrir link errado).
 *
 * `ref` identifica o registro de origem no Champions (id do cliente) e `texto`
 * já deixa a mensagem no input.
 */
export const buildZappConversaUrl = (
  telefone?: string | null,
  opcoes: { texto?: string | null; ref?: string | null } = {}
): string | null => {
  const numero = normalizarTelefoneZapp(telefone);
  if (!numero) return null;
  const params = new URLSearchParams({
    view: 'inbox',
    telefone: numero,
    origem: 'champions',
  });
  if (opcoes.ref) params.set('ref', opcoes.ref);
  const texto = (opcoes.texto ?? '').trim();
  if (texto) params.set('texto', texto.slice(0, TEXTO_MAX));
  return `${zappBaseUrl()}/?${params.toString()}`;
};
