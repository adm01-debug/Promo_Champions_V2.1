import { describe, expect, it } from 'vitest';
import { isHomePath, resolveBackFallback } from './useBackNavigation';

describe('resolveBackFallback', () => {
  it('sobe um nível quando o último segmento é uuid (página de detalhe)', () => {
    expect(
      resolveBackFallback('/pipeline/deals/3f2a1b4c-1111-4222-8333-abcdefabcdef')
    ).toBe('/pipeline/deals');
  });

  it('sobe um nível quando o último segmento é numérico', () => {
    expect(resolveBackFallback('/pedidos/12345')).toBe('/pedidos');
  });

  it('usa o override quando o prefixo não é rota de listagem', () => {
    expect(resolveBackFallback('/vendedor/3f2a1b4c-1111-4222-8333-abcdefabcdef')).toBe(
      '/vendedores'
    );
    expect(resolveBackFallback('/meus-pedidos/42')).toBe('/acompanhamento-pedidos');
    expect(
      resolveBackFallback('/race-arena/spectator/9f2a1b4c-1111-4222-8333-abcdefabcdef')
    ).toBe('/race-arena');
  });

  it('sobe para a raiz da seção admin em subpágina sem id', () => {
    expect(resolveBackFallback('/admin/comissoes')).toBe('/admin');
    expect(resolveBackFallback('/settings/perfil')).toBe('/settings');
  });

  it('cai no dashboard em rota de primeiro nível sem padrão conhecido', () => {
    expect(resolveBackFallback('/ranking')).toBe('/dashboard');
    expect(resolveBackFallback('/')).toBe('/dashboard');
  });
});

/**
 * A home do app não é uma URL fixa: `/` e `/dashboard` redirecionam para
 * `/dashboard/visao-geral` (AppRoutes.tsx:253-257) e useDashboardRedirect
 * manda o usuário para `/dashboard/<última seção usada>`. O predicado antigo
 * (`pathname === '/' || pathname === '/dashboard'`) não reconhecia nenhuma
 * dessas, então na home o botão Voltar continuava aparecendo e o Esc levava
 * o usuário para FORA do app.
 */
describe('isHomePath', () => {
  it('reconhece as URLs que o app de fato usa como home', () => {
    expect(isHomePath('/')).toBe(true);
    expect(isHomePath('/dashboard')).toBe(true);
    // destino do redirect de `/` e `/dashboard`
    expect(isHomePath('/dashboard/visao-geral')).toBe(true);
    // useDashboardRedirect leva para a última seção que o usuário abriu
    expect(isHomePath('/dashboard/vendas')).toBe(true);
    expect(isHomePath('/dashboard/pipeline')).toBe(true);
  });

  it('não confunde rota interna com a home', () => {
    expect(isHomePath('/dashboard/visao-geral/detalhe')).toBe(false);
    expect(isHomePath('/vendas')).toBe(false);
    expect(isHomePath('/dashboard-executivo')).toBe(false);
    expect(isHomePath('/pipeline/deals/42')).toBe(false);
  });
});
