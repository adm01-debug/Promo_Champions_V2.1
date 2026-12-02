import { describe, expect, it } from 'vitest';
import {
  ESTAGIOS_DE_VENDA,
  TIPOS_DE_ACAO,
  noEstaConfigurado,
  rotuloDoNo,
  tipoDoNo,
} from './nos';
import { ACOES_SUPORTADAS } from '../../../supabase/functions/workflow-executor/passos';

// A tela não pode oferecer uma ação que a edge function não executa, nem
// chamar de "configurado" um nó que o executor vai pular.

describe('vocabulário front × edge', () => {
  it('oferece exatamente as ações que o executor suporta', () => {
    expect([...TIPOS_DE_ACAO]).toEqual([...ACOES_SUPORTADAS]);
  });

  it('oferece estágios de venda reais', () => {
    expect(ESTAGIOS_DE_VENDA).toContain('negotiation');
    expect(ESTAGIOS_DE_VENDA).toContain('won');
  });
});

describe('tipoDoNo', () => {
  it('lê o kind escrito pela tela', () => {
    expect(tipoDoNo({ id: 'a-1', type: 'default', data: { kind: 'action' } })).toBe(
      'action'
    );
  });

  it('ainda reconhece workflow salvo antes, pelo prefixo do id', () => {
    // A tela salvava todo nó como type 'default', com o tipo só no id.
    expect(tipoDoNo({ id: 'trigger-1', type: 'default', data: {} })).toBe('trigger');
    expect(tipoDoNo({ id: 'condition-1764', type: 'default', data: {} })).toBe(
      'condition'
    );
  });

  it('não adivinha tipo quando não há sinal', () => {
    expect(tipoDoNo({ id: 'node_x', type: 'default', data: {} })).toBeNull();
  });
});

describe('rotuloDoNo', () => {
  it('diz quando a ação está sem configurar', () => {
    expect(rotuloDoNo('action', {})).toContain('sem configurar');
  });

  it('diz quando a condição está sem configurar', () => {
    expect(rotuloDoNo('condition', {})).toContain('sem configurar');
  });

  it('descreve a condição configurada em português', () => {
    expect(
      rotuloDoNo('condition', {
        conditionField: 'stage',
        conditionOp: 'eq',
        conditionValue: 'won',
      })
    ).toBe('🔀 Se stage é igual a "won"');
  });

  it('descreve a ação configurada com o complemento', () => {
    expect(
      rotuloDoNo('action', { actionType: 'create_task', config: { title: 'Ligar' } })
    ).toBe('⚙️ Criar tarefa: Ligar');
    expect(
      rotuloDoNo('action', { actionType: 'update_stage', config: { stage: 'won' } })
    ).toBe('⚙️ Mover estágio da venda: won');
  });

  it('nunca chama de executada uma ação de tipo inventado', () => {
    expect(rotuloDoNo('action', { actionType: 'send_rocket' })).toContain(
      'sem configurar'
    );
  });
});

describe('noEstaConfigurado', () => {
  it('ação sem tipo não está configurada', () => {
    expect(noEstaConfigurado('action', {})).toBe(false);
  });

  it('mover estágio sem estágio não está configurada', () => {
    expect(noEstaConfigurado('action', { actionType: 'update_stage' })).toBe(false);
    expect(
      noEstaConfigurado('action', {
        actionType: 'update_stage',
        config: { stage: 'won' },
      })
    ).toBe(true);
  });

  it('condição exige campo', () => {
    expect(noEstaConfigurado('condition', {})).toBe(false);
    expect(noEstaConfigurado('condition', { conditionField: 'stage' })).toBe(true);
  });

  it('trigger é sempre manual, logo configurado', () => {
    expect(noEstaConfigurado('trigger', {})).toBe(true);
  });
});
