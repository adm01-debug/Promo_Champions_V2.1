import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock supabase client antes de importar o service.
const orderMock = vi.fn();
const limitMock = vi.fn();
const orMock = vi.fn();
const selectMock = vi.fn();
const insertMock = vi.fn();
const fromMock = vi.fn();
const rpcMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}));

import { salesService } from './salesService';
import { buildSale } from '@/test/factories';

interface Chain {
  select: typeof selectMock;
  order: typeof orderMock;
  limit: typeof limitMock;
  or: typeof orMock;
  insert: typeof insertMock;
  then?: (fn: (v: unknown) => unknown) => Promise<unknown>;
}

function buildChain(response: { data: unknown; error: unknown }): Chain {
  const chain: Chain = {
    select: selectMock,
    order: orderMock,
    limit: limitMock,
    or: orMock,
    insert: insertMock,
  };
  selectMock.mockReturnValue(chain);
  orderMock.mockReturnValue(chain);
  // limit é o terminal awaitable no getSales sem searchTerm
  limitMock.mockReturnValue(
    Object.assign(chain, {
      then: (resolve: (v: unknown) => unknown) => Promise.resolve(response).then(resolve),
    })
  );
  // or é o terminal awaitable quando há searchTerm
  orMock.mockReturnValue(
    Object.assign(chain, {
      then: (resolve: (v: unknown) => unknown) => Promise.resolve(response).then(resolve),
    })
  );
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('salesService.getSales', () => {
  it('mapeia rows do Supabase para o formato do domínio', async () => {
    const row = {
      ...buildSale({
        id: 'abcdef1234-uuid',
        amount: 1500,
        status: 'completed',
        created_at: '2026-01-15T12:00:00Z',
        client_id: 'c-1',
        product_id: 'p-1',
        salesperson_id: 'sp-1',
      }),
      client: { name: 'ACME' },
      product: { name: 'Produto X', sku: 'SKU-1' },
    };
    buildChain({ data: [row], error: null });
    fromMock.mockImplementation(() => ({
      select: selectMock,
    }));
    // Reencadeia: from().select().order().limit()
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({
      limit: limitMock,
    });
    limitMock.mockResolvedValue({ data: [row], error: null });

    const result = await salesService.getSales();

    // A leitura usa a view que mascara custos por perfil; a escrita continua em `sales`.
    expect(fromMock).toHaveBeenCalledWith('sales_with_markup');
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'ABCDEF12',
      fullId: 'abcdef1234-uuid',
      cliente: 'ACME',
      produto: 'Produto X',
      valor: 1500,
      status: 'completed',
      statusLabel: 'Concluída',
      client_id: 'c-1',
      sku: 'SKU-1',
    });
    expect(result[0].data).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('faz fallback para client_name/product_name quando joins vêm nulos', async () => {
    const row = {
      ...buildSale({
        id: 'ffffffff-uuid',
        amount: null,
        status: 'pending',
        created_at: '2026-02-01T09:00:00Z',
        client_name: 'Fallback Cli',
        product_name: 'Fallback Prod',
        sku: 'SKU-DIRECT',
      }),
      client: null,
      product: null,
    };
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValue({ data: [row], error: null });
    fromMock.mockImplementation(() => ({ select: selectMock }));

    const result = await salesService.getSales();
    expect(result[0].cliente).toBe('Fallback Cli');
    expect(result[0].produto).toBe('Fallback Prod');
    expect(result[0].valor).toBe(0);
    // Status desconhecido no mapping? pending está mapeado como "Pendente"
    expect(result[0].statusLabel).toBe('Pendente');
    expect(result[0].sku).toBe('SKU-DIRECT');
  });

  it('sanitiza o searchTerm (remove vírgulas/parênteses) e chama .or()', async () => {
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    limitMock.mockReturnValue({ or: orMock });
    orMock.mockResolvedValue({ data: [], error: null });
    fromMock.mockImplementation(() => ({ select: selectMock }));

    await salesService.getSales('acme,(evil)*');

    expect(orMock).toHaveBeenCalledTimes(1);
    const filter = orMock.mock.calls[0][0] as string;
    // O user input sanitizado ("acme  evil") não deve conter caracteres perigosos
    // (a vírgula entre client_name/product_name é sintaxe PostgREST, esperada).
    expect(filter).toContain('%acme  evil%');
    expect(filter).not.toMatch(/[()*]/);
    expect(filter.match(/,/g)).toHaveLength(1); // apenas o separador PostgREST
  });

  it('não chama .or() quando o searchTerm sanitizado fica vazio', async () => {
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValue({ data: [], error: null });
    fromMock.mockImplementation(() => ({ select: selectMock }));

    await salesService.getSales('   ,()*  ');
    expect(orMock).not.toHaveBeenCalled();
  });

  it('propaga erro do Supabase', async () => {
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValue({ data: null, error: new Error('boom') });
    fromMock.mockImplementation(() => ({ select: selectMock }));

    await expect(salesService.getSales()).rejects.toThrow('boom');
  });

  it('retorna array vazio quando data é null sem erro', async () => {
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    limitMock.mockResolvedValue({ data: null, error: null });
    fromMock.mockImplementation(() => ({ select: selectMock }));

    const r = await salesService.getSales();
    expect(r).toEqual([]);
  });
});

describe('salesService.createSale', () => {
  beforeEach(() => {
    // Padrão: usuário sem cadastro de vendedor (admin/gestor) → RPC devolve null.
    rpcMock.mockResolvedValue({ data: null, error: null });
  });

  it('preenche salesperson_id com o vendedor logado quando o payload não traz', async () => {
    rpcMock.mockResolvedValue({ data: 'sp-logado', error: null });
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'new-2' }, error: null });
    insertMock.mockReturnValue({ select: () => ({ single: singleMock }) });
    fromMock.mockImplementation(() => ({ insert: insertMock }));

    const payload = { client_name: 'X', product_name: 'Y', amount: 10 };
    await salesService.createSale(payload);
    expect(rpcMock).toHaveBeenCalledWith('get_current_salesperson_id');
    expect(insertMock).toHaveBeenCalledWith([
      { ...payload, salesperson_id: 'sp-logado' },
    ]);
  });

  it('mantém salesperson_id explícito sem consultar o RPC', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'new-3' }, error: null });
    insertMock.mockReturnValue({ select: () => ({ single: singleMock }) });
    fromMock.mockImplementation(() => ({ insert: insertMock }));

    const payload = {
      client_name: 'X',
      product_name: 'Y',
      amount: 10,
      salesperson_id: 'sp-x',
    };
    await salesService.createSale(payload);
    expect(rpcMock).not.toHaveBeenCalled();
    expect(insertMock).toHaveBeenCalledWith([payload]);
  });

  it('propaga erro do RPC sem inserir', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('rpc') });
    fromMock.mockImplementation(() => ({ insert: insertMock }));

    await expect(
      salesService.createSale({ client_name: 'X', product_name: 'Y', amount: 10 })
    ).rejects.toThrow('rpc');
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('insere e retorna a row criada', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'new-1' }, error: null });
    const selectAfterInsert = vi.fn().mockReturnValue({ single: singleMock });
    insertMock.mockReturnValue({ select: selectAfterInsert });
    fromMock.mockImplementation(() => ({ insert: insertMock }));

    const payload = {
      client_id: 'c-1',
      product_id: 'p-1',
      amount: 100,
      status: 'pending',
    } as never;
    const result = await salesService.createSale(payload);
    expect(insertMock).toHaveBeenCalledWith([payload]);
    expect(result).toEqual({ id: 'new-1' });
  });

  it('propaga erro do insert', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: null, error: new Error('rls') });
    insertMock.mockReturnValue({ select: () => ({ single: singleMock }) });
    fromMock.mockImplementation(() => ({ insert: insertMock }));

    await expect(salesService.createSale({} as never)).rejects.toThrow('rls');
  });
});

describe('salesService.getSales — branch gaps', () => {
  beforeEach(() => {
    selectMock.mockReturnValue({ order: orderMock });
    orderMock.mockReturnValue({ limit: limitMock });
    fromMock.mockImplementation(() => ({ select: selectMock }));
  });

  it('retorna cliente vazio quando client e client_name são nulos', async () => {
    const row = {
      id: 'aaaaaaaa-uuid',
      amount: 0,
      status: 'pending',
      created_at: '2026-03-01T00:00:00Z',
      client: null,
      product: null,
      client_name: null,
      product_name: null,
    };
    limitMock.mockResolvedValue({ data: [row], error: null });
    const result = await salesService.getSales();
    expect(result[0].cliente).toBe('');
    expect(result[0].produto).toBe('');
  });

  it('usa sale.status como statusLabel quando status não está no mapa', async () => {
    const row = {
      id: 'bbbbbbbb-uuid',
      amount: 500,
      status: 'custom_unknown_status',
      created_at: '2026-03-01T00:00:00Z',
      client: { name: 'X' },
      product: { name: 'Y', sku: null },
    };
    limitMock.mockResolvedValue({ data: [row], error: null });
    const result = await salesService.getSales();
    expect(result[0].statusLabel).toBe('custom_unknown_status');
  });
});

describe('salesService.getSalesPage — filtro de status', () => {
  const rows = ['pending', 'lead', 'completed', 'won', 'closed', 'lost', 'cancelled'].map(
    status => ({
      id: `${status}-uuid`,
      status,
      amount: 1,
      created_at: '2026-03-01T00:00:00Z',
    })
  );

  /** Query falsa que aplica de fato os filtros de status sobre `rows`. */
  function fakeQuery() {
    let result = rows;
    const query = {
      select: () => query,
      order: () => query,
      eq: (_col: string, value: string) => {
        result = result.filter(r => r.status === value);
        return query;
      },
      neq: (_col: string, value: string) => {
        result = result.filter(r => r.status !== value);
        return query;
      },
      in: (_col: string, values: string[]) => {
        result = result.filter(r => values.includes(r.status));
        return query;
      },
      not: (_col: string, _op: 'in', list: string) => {
        const excluded = list.slice(1, -1).split(',');
        result = result.filter(r => !excluded.includes(r.status));
        return query;
      },
      range: () => Promise.resolve({ data: result, error: null, count: result.length }),
    };
    return query;
  }

  const statusesFor = async (status?: string) => {
    fromMock.mockImplementation(() => fakeQuery());
    const page = await salesService.getSalesPage({ status });
    return page.rows.map(r => r.status);
  };

  it('lista padrão esconde só as perdidas; canceladas continuam visíveis', async () => {
    expect(await statusesFor()).toEqual([
      'pending',
      'lead',
      'completed',
      'won',
      'closed',
      'cancelled',
    ]);
  });

  it('"Perdida" traz também as canceladas', async () => {
    expect(await statusesFor('lost')).toEqual(['lost', 'cancelled']);
  });

  it('"Concluída" traz todos os status de venda ganha', async () => {
    expect(await statusesFor('completed')).toEqual(['completed', 'won', 'closed']);
  });

  it('demais filtros continuam por igualdade', async () => {
    expect(await statusesFor('pending')).toEqual(['pending']);
  });
});
