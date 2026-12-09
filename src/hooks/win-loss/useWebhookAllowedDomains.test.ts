import { describe, expect, it } from 'vitest';
import {
  normalizarPadraoDeDominio,
  validarPadraoDeDominio,
} from './useWebhookAllowedDomains';

/**
 * Etapa 095 / achado A-119: a allowlist de webhook nasceu fail-CLOSED e sem tela.
 * A validação abaixo precisa espelhar o CHECK `webhook_allowed_domains_pattern_formato`
 * do banco, senão o operador recebe erro de constraint em vez de mensagem clara.
 */
describe('normalizarPadraoDeDominio', () => {
  it('reduz uma URL completa ao host', () => {
    expect(normalizarPadraoDeDominio('https://api.acme.com/webhook/win-loss')).toBe(
      'api.acme.com'
    );
  });

  it('remove porta e caixa alta', () => {
    expect(normalizarPadraoDeDominio('  API.Acme.COM:8443  ')).toBe('api.acme.com');
  });

  it('preserva o curinga de subdomínio', () => {
    expect(normalizarPadraoDeDominio('*.acme.com')).toBe('*.acme.com');
  });
});

describe('validarPadraoDeDominio', () => {
  it('aceita domínio simples e com curinga', () => {
    expect(validarPadraoDeDominio('acme.com')).toBeNull();
    expect(validarPadraoDeDominio('*.acme.com')).toBeNull();
    expect(validarPadraoDeDominio('https://api.acme.com/hook')).toBeNull();
  });

  it('recusa vazio', () => {
    expect(validarPadraoDeDominio('   ')).toMatch(/Informe o dom/i);
  });

  it('recusa espaço e caractere fora do CHECK do banco', () => {
    expect(validarPadraoDeDominio('acme com')).toMatch(/letras, n.meros/i);
    expect(validarPadraoDeDominio('acme_com')).toMatch(/letras, n.meros/i);
  });

  it('recusa curinga no meio, que o banco não aceita', () => {
    expect(validarPadraoDeDominio('api.*.acme.com')).not.toBeNull();
  });

  it('recusa host sem ponto, que nunca casaria com um destino real', () => {
    expect(validarPadraoDeDominio('localhost')).toMatch(/dom.nio completo/i);
  });
});
