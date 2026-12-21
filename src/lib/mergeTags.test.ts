import { describe, it, expect } from 'vitest';
import {
  applyMergeTags,
  extractMergeTags,
  findUnknownMergeTags,
  AVAILABLE_MERGE_TAGS,
} from './mergeTags';

const ctx = {
  sale: {
    client_name: 'Fallback Cliente',
    amount: 12500.5,
    stage: 'qualified',
    category: 'Premium',
    source: 'Linkedin',
  },
  client: {
    name: 'Ana Souza',
    company: 'Acme',
    email: 'ana@acme.com',
    phone: '(11) 9 8888-7777',
  },
  salesperson: { name: 'Maria', email: 'maria@ent.com' },
  custom: { 'singu.primeira_frase': 'Vi que vocês cresceram 30%' },
};

describe('applyMergeTags', () => {
  it('substitui tags de cliente', () => {
    expect(applyMergeTags('Olá {{cliente.nome}} da {{cliente.empresa}}', ctx)).toBe(
      'Olá Ana Souza da Acme'
    );
  });

  it('faz fallback para sale.client_name se client.name ausente', () => {
    const c = { ...ctx, client: null };
    expect(applyMergeTags('Oi {{cliente.nome}}', c)).toBe('Oi Fallback Cliente');
  });

  it('mostra placeholder [x] quando ausente', () => {
    expect(applyMergeTags('{{cliente.telefone}}', { client: {}, sale: {} })).toBe(
      '[telefone]'
    );
  });

  it('mostra placeholder [email] quando cliente.email ausente', () => {
    expect(applyMergeTags('{{cliente.email}}', { client: {}, sale: {} })).toBe('[email]');
  });

  it('mostra placeholder [email-vendedor] quando vendedor.email ausente', () => {
    expect(applyMergeTags('{{vendedor.email}}', { salesperson: {} })).toBe(
      '[email-vendedor]'
    );
  });

  it('formata valor como BRL', () => {
    const out = applyMergeTags('Total: {{negocio.valor}}', ctx);
    expect(out).toMatch(/Total: R\$\s?12\.500,50/);
  });

  it('retorna [valor] quando amount ausente', () => {
    expect(applyMergeTags('{{negocio.valor}}', { sale: {} })).toBe('[valor]');
  });

  it('resolve data.hoje e data.amanha em pt-BR', () => {
    const hoje = applyMergeTags('{{data.hoje}}', {});
    const amanha = applyMergeTags('{{data.amanha}}', {});
    expect(hoje).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(amanha).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(hoje).not.toBe(amanha);
  });

  it('resolve singu.primeira_frase via custom', () => {
    expect(applyMergeTags('{{singu.primeira_frase}}', ctx)).toBe(
      'Vi que vocês cresceram 30%'
    );
  });

  it('retorna placeholder [estágio] quando stage ausente', () => {
    expect(applyMergeTags('{{negocio.estagio}}', { sale: {} })).toBe('[estágio]');
  });

  it('retorna placeholder [categoria] quando category ausente', () => {
    expect(applyMergeTags('{{negocio.categoria}}', { sale: {} })).toBe('[categoria]');
  });

  it('retorna placeholder [fonte] quando source ausente', () => {
    expect(applyMergeTags('{{negocio.fonte}}', { sale: {} })).toBe('[fonte]');
  });

  it('retorna placeholder singu.noticia_empresa quando custom ausente', () => {
    const out = applyMergeTags('{{singu.noticia_empresa}}', {});
    expect(out).toContain('[Notícia recente da empresa]');
  });

  it('retorna placeholder singu.tecnologias quando custom ausente', () => {
    const out = applyMergeTags('{{singu.tecnologias}}', {});
    expect(out).toContain('[Tecnologias do stack]');
  });

  it('mantém tag desconhecida intacta', () => {
    expect(applyMergeTags('{{tag.inexistente}}', {})).toBe('{{tag.inexistente}}');
  });

  it('resolve tag custom arbitrária', () => {
    expect(applyMergeTags('{{promo}}', { custom: { promo: '20% OFF' } })).toBe('20% OFF');
  });

  it('lida com string vazia', () => {
    expect(applyMergeTags('', ctx)).toBe('');
  });

  it('lida com case-insensitive e espaços dentro das chaves', () => {
    expect(applyMergeTags('{{ Cliente.Nome }}', ctx)).toBe('Ana Souza');
  });

  it('substitui múltiplas ocorrências', () => {
    expect(applyMergeTags('{{vendedor.nome}} — {{vendedor.nome}}', ctx)).toBe(
      'Maria — Maria'
    );
  });

  it('retorna [cliente] quando client.name e sale.client_name ausentes (linha 63)', () => {
    expect(applyMergeTags('{{cliente.nome}}', { client: {}, sale: {} })).toBe(
      '[cliente]'
    );
  });

  it('retorna [empresa] quando client.company ausente (linha 65)', () => {
    expect(applyMergeTags('{{cliente.empresa}}', { client: {}, sale: {} })).toBe(
      '[empresa]'
    );
  });

  it('retorna [vendedor] quando salesperson.name ausente (linha 71)', () => {
    expect(applyMergeTags('{{vendedor.nome}}', { salesperson: {} })).toBe('[vendedor]');
  });

  it('retorna placeholder singu.primeira_frase quando custom ausente (linha 90)', () => {
    const out = applyMergeTags('{{singu.primeira_frase}}', {});
    expect(out).toContain('[IA Personalizada');
  });

  it('resolve singu.noticia_empresa via custom (linha 92 true branch)', () => {
    const out = applyMergeTags('{{singu.noticia_empresa}}', {
      custom: { 'singu.noticia_empresa': 'Tech cresce 20%' },
    });
    expect(out).toBe('Tech cresce 20%');
  });

  it('resolve singu.tecnologias via custom (linha 94 true branch)', () => {
    const out = applyMergeTags('{{singu.tecnologias}}', {
      custom: { 'singu.tecnologias': 'React, Node' },
    });
    expect(out).toBe('React, Node');
  });
});

describe('extractMergeTags', () => {
  it('extrai tags únicas', () => {
    const t = 'Oi {{cliente.nome}}, sou {{vendedor.nome}}. Oi de novo {{cliente.nome}}.';
    expect(extractMergeTags(t).sort()).toEqual(['cliente.nome', 'vendedor.nome']);
  });

  it('retorna [] para string vazia', () => {
    expect(extractMergeTags('')).toEqual([]);
  });

  it('retorna [] quando não há tags', () => {
    expect(extractMergeTags('sem tags aqui')).toEqual([]);
  });
});

describe('findUnknownMergeTags', () => {
  it('aponta a tag digitada errada', () => {
    expect(findUnknownMergeTags('Olá {{cliente.nom}}, sou {{vendedor.nome}}')).toEqual([
      'cliente.nom',
    ]);
  });

  it('aceita o catálogo inteiro sem reclamar', () => {
    const texto = AVAILABLE_MERGE_TAGS.map(t => `{{${t.key}}}`).join(' ');
    expect(findUnknownMergeTags(texto)).toEqual([]);
  });

  it('ignora maiúsculas e espaços, como resolveTag faz', () => {
    expect(findUnknownMergeTags('{{ CLIENTE.NOME }}')).toEqual([]);
  });

  it('não repete a mesma tag desconhecida', () => {
    expect(findUnknownMergeTags('{{foo.bar}} e de novo {{foo.bar}}')).toEqual([
      'foo.bar',
    ]);
  });

  it('retorna [] para template vazio', () => {
    expect(findUnknownMergeTags('')).toEqual([]);
  });
});

describe('AVAILABLE_MERGE_TAGS catálogo', () => {
  it('tem tags únicas', () => {
    const keys = AVAILABLE_MERGE_TAGS.map(t => t.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('todas têm label e example não vazios', () => {
    AVAILABLE_MERGE_TAGS.forEach(t => {
      expect(t.label.length).toBeGreaterThan(0);
      expect(t.example.length).toBeGreaterThan(0);
    });
  });
});
