import { describe, expect, it } from 'vitest';
import { buildZappConversaUrl, normalizarTelefoneZapp, zappBaseUrl } from './zappWeb';

describe('normalizarTelefoneZapp', () => {
  it('aceita celular com 11 dígitos e devolve com o 55 na frente', () => {
    expect(normalizarTelefoneZapp('(11) 98888-7777')).toBe('5511988887777');
  });

  it('não duplica o 55 de quem já veio em E.164', () => {
    expect(normalizarTelefoneZapp('+55 11 98888-7777')).toBe('5511988887777');
  });

  it('aceita fixo com 10 dígitos', () => {
    expect(normalizarTelefoneZapp('1133334444')).toBe('551133334444');
  });

  it('recusa número incompleto, vazio ou ausente', () => {
    expect(normalizarTelefoneZapp('1234')).toBeNull();
    expect(normalizarTelefoneZapp('')).toBeNull();
    expect(normalizarTelefoneZapp(null)).toBeNull();
    expect(normalizarTelefoneZapp(undefined)).toBeNull();
  });

  it('recusa número com dígitos demais', () => {
    expect(normalizarTelefoneZapp('5511988887777123')).toBeNull();
  });
});

describe('zappBaseUrl', () => {
  it('aponta para o endereço vivo do Zapp, sem barra no fim', () => {
    expect(zappBaseUrl()).toBe('https://app.zappweb.app.br');
  });
});

describe('buildZappConversaUrl', () => {
  it('abre a caixa de entrada do Zapp com telefone e origem champions', () => {
    expect(buildZappConversaUrl('11988887777')).toBe(
      'https://app.zappweb.app.br/?view=inbox&telefone=5511988887777&origem=champions'
    );
  });

  it('carrega a referência do cliente de origem', () => {
    expect(buildZappConversaUrl('11988887777', { ref: 'cliente-1' })).toBe(
      'https://app.zappweb.app.br/?view=inbox&telefone=5511988887777&origem=champions&ref=cliente-1'
    );
  });

  it('deixa a mensagem no input quando recebe texto', () => {
    expect(buildZappConversaUrl('11988887777', { texto: 'Olá, tudo bem?' })).toBe(
      'https://app.zappweb.app.br/?view=inbox&telefone=5511988887777&origem=champions&texto=Ol%C3%A1%2C+tudo+bem%3F'
    );
  });

  it('corta o texto em 2000 caracteres, o teto do Zapp', () => {
    const url = buildZappConversaUrl('11988887777', { texto: 'a'.repeat(2500) });
    expect(new URL(url!).searchParams.get('texto')).toHaveLength(2000);
  });

  it('ignora texto que é só espaço', () => {
    expect(buildZappConversaUrl('11988887777', { texto: '   ' })).toBe(
      'https://app.zappweb.app.br/?view=inbox&telefone=5511988887777&origem=champions'
    );
  });

  it('devolve null quando o telefone não serve, para quem chama avisar', () => {
    expect(buildZappConversaUrl('1234')).toBeNull();
    expect(buildZappConversaUrl(null)).toBeNull();
  });
});
