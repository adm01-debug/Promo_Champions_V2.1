/**
 * Links para o Hello V3, a central de chamadas do ecossistema.
 *
 * O botao de ligar apontava para `tel:<numero>`, que entrega a ligacao ao
 * discador do aparelho de quem clica: a chamada sai do celular pessoal do
 * vendedor, ninguem grava e nada fica registrado. Apontando para o Hello, a
 * ligacao sai pela central, com gravacao e historico.
 *
 * O Hello recebe o telefone na rota
 * `/calls?tel=<numero>&origem=<sistema>&ref=<id>&nome=<nome>`
 * (Hello_V3, src/hooks/useDeepLinkTelefone.ts): ele preenche o softphone e
 * espera o clique em Ligar — nunca disca sozinho.
 */
import { HELLO_URL } from '@/config/external';

/**
 * Telefone em E.164 sem o `+` (`5511988887777`), ou `null` quando o cadastro
 * nao e um telefone brasileiro completo — fixo com 10 digitos ou celular com
 * 11, com ou sem o 55 na frente.
 */
export const normalizarTelefoneHello = (raw?: string | null): string | null => {
  const digitos = (raw ?? '').replace(/\D/g, '');
  if (digitos.length < 10) return null;
  const semPais =
    digitos.startsWith('55') && digitos.length > 11 ? digitos.slice(2) : digitos;
  if (semPais.length < 10 || semPais.length > 11) return null;
  return `55${semPais}`;
};

/**
 * URL que abre no Hello o softphone com o telefone informado, ou `null` quando
 * o numero esta incompleto (quem chama deixa de oferecer o botao nesse caso).
 *
 * `ref` identifica o registro de origem no Champions e `nome` rotula a chamada
 * no softphone.
 */
export const buildHelloChamadaUrl = (
  telefone: string | null | undefined,
  opcoes: { ref?: string | null; nome?: string | null } = {}
): string | null => {
  const numero = normalizarTelefoneHello(telefone);
  if (!numero) return null;
  const params = new URLSearchParams({ tel: numero, origem: 'champions' });
  if (opcoes.ref) params.set('ref', opcoes.ref);
  if (opcoes.nome) params.set('nome', opcoes.nome);
  return `${HELLO_URL.replace(/\/$/, '')}/calls?${params.toString()}`;
};
