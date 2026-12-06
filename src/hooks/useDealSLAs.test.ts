import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SLA_CONFIGS,
  configsDeSla,
  statusesDeSla,
  type PoliticaDeSla,
} from './useDealSLAs';

const AGORA = new Date('2026-12-06T12:00:00Z');

function venda(id: string, status: string, horasAtras: number) {
  return {
    id,
    client_name: `Cliente ${id}`,
    status,
    updated_at: new Date(AGORA.getTime() - horasAtras * 3600_000).toISOString(),
  };
}

describe('statusesDeSla', () => {
  it('nao gera prazo para negocio ganho nem perdido', () => {
    const lista = statusesDeSla(
      [venda('a', 'won', 500), venda('b', 'lost', 500), venda('c', 'completed', 500)],
      [],
      AGORA
    );
    expect(lista).toEqual([]);
  });

  it('marca estourado quando passou do prazo da etapa', () => {
    const [item] = statusesDeSla([venda('a', 'lead', 30)], [], AGORA);
    expect(item?.status).toBe('breached');
    expect(item?.maxHours).toBe(24);
    expect(item?.daysRemaining).toBe(0);
  });

  it('marca atencao entre o prazo de escalonamento e o limite', () => {
    const [item] = statusesDeSla([venda('a', 'lead', 18)], [], AGORA);
    expect(item?.status).toBe('warning');
  });

  it('marca ok antes do escalonamento', () => {
    const [item] = statusesDeSla([venda('a', 'negotiation', 10)], [], AGORA);
    expect(item?.status).toBe('ok');
    expect(item?.maxHours).toBe(96);
  });

  it('conta as horas desde a entrada na etapa, nao desde o updated_at', () => {
    const [item] = statusesDeSla(
      [venda('a', 'proposal', 2)],
      [
        {
          sale_id: 'a',
          stage: 'proposal',
          entered_at: new Date(AGORA.getTime() - 80 * 3600_000).toISOString(),
        },
      ],
      AGORA
    );
    expect(item?.hoursInStage).toBe(80);
    expect(item?.status).toBe('breached');
  });

  it('ignora etapa sem prazo definido em vez de inventar um', () => {
    expect(statusesDeSla([venda('a', 'prospecting', 300)], [], AGORA)).toEqual([]);
  });
});

function politica(p: Partial<PoliticaDeSla> & { stage: string }): PoliticaDeSla {
  return {
    max_hours: 8,
    warning_hours: 4,
    is_active: true,
    description: null,
    ...p,
  };
}

describe('configsDeSla', () => {
  it('usa o prazo da tabela, nao o do codigo', () => {
    const configs = configsDeSla([
      politica({ stage: 'lead', max_hours: 8, warning_hours: 4 }),
    ]);
    expect(configs).toEqual([
      { stage: 'lead', maxHours: 8, escalationHours: 4, label: 'lead' },
    ]);
  });

  it('cai nos prazos padrao quando a tabela nao tem politica utilizavel', () => {
    expect(configsDeSla([])).toBe(DEFAULT_SLA_CONFIGS);
    expect(configsDeSla([politica({ stage: 'lead', is_active: false })])).toBe(
      DEFAULT_SLA_CONFIGS
    );
  });

  it('descarta prazo zero ou negativo em vez de marcar tudo como estourado', () => {
    expect(configsDeSla([politica({ stage: 'lead', max_hours: 0 })])).toBe(
      DEFAULT_SLA_CONFIGS
    );
    expect(configsDeSla([politica({ stage: 'lead', max_hours: -5 })])).toBe(
      DEFAULT_SLA_CONFIGS
    );
  });

  it('usa a descricao como rotulo quando o gestor preencheu', () => {
    const [config] = configsDeSla([
      politica({ stage: 'proposal', description: 'Proposta enviada' }),
    ]);
    expect(config?.label).toBe('Proposta enviada');
  });
});

describe('statusesDeSla com politicas do banco', () => {
  it('estoura no prazo editado pelo gestor, nao nas 24h fixas do codigo', () => {
    const vendas = [venda('a', 'lead', 10)];
    const configs = configsDeSla([
      politica({ stage: 'lead', max_hours: 8, warning_hours: 4 }),
    ]);

    expect(statusesDeSla(vendas, [], AGORA, configs)[0]?.status).toBe('breached');
    // Com os prazos escritos no codigo (lead = 24h) o mesmo negocio ficava 'ok'.
    expect(statusesDeSla(vendas, [], AGORA)[0]?.status).toBe('ok');
  });

  it('negocio em etapa sem politica ativa sai da lista', () => {
    const configs = configsDeSla([politica({ stage: 'lead' })]);
    expect(statusesDeSla([venda('a', 'proposal', 100)], [], AGORA, configs)).toEqual([]);
  });
});
