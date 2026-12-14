import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { renderComQuery } from '@/test/g3Render';
import VendedorDashboard from './VendedorDashboard';

// O id do painel vai de `useParams` direto para `.or('salesperson_id.eq.<id>')`.
// Este fake falha em qualquer consulta, então uma tela que consulte com id
// inválido aparece como erro de banco — o teste reprova.
const consultas = vi.hoisted(() => ({ tabelas: [] as string[] }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      consultas.tabelas.push(tabela);
      throw new Error(`consulta inesperada em ${tabela}`);
    },
  },
}));

function montarPainel(id: string) {
  consultas.tabelas = [];
  return renderComQuery(
    <Routes>
      <Route path="/vendedor/:id" element={<VendedorDashboard />} />
    </Routes>,
    `/vendedor/${id}`
  );
}

const ID_VALIDO = '3f2a6c1e-9b4d-4a77-8c22-1d5e0f9b7a31';

describe('Painel do vendedor — identificador da URL', () => {
  it('recusa id que não é UUID antes de consultar o banco', async () => {
    montarPainel('abc');
    expect(await screen.findByText('Identificador de vendedor inválido')).toBeTruthy();
    await waitFor(() => expect(consultas.tabelas).toEqual([]));
  });

  it('recusa filtro injetado no id antes de consultar o banco', async () => {
    montarPainel(encodeURIComponent('1 or 1=1'));
    expect(await screen.findByText('Identificador de vendedor inválido')).toBeTruthy();
    await waitFor(() => expect(consultas.tabelas).toEqual([]));
  });

  it('com UUID válido consulta o vendedor e mostra "não encontrado" quando não existe', async () => {
    montarPainel(ID_VALIDO);
    expect(await screen.findByText('Vendedor não encontrado')).toBeTruthy();
    await waitFor(() => expect(consultas.tabelas[0]).toBe('salespeople'));
  });
});

// Etapa 115 (A-82): o painel passou a depender de useAuth/useUserRoles para
// decidir o acesso. Este suite cobre a validacao do identificador, entao o
// acesso e concedido como admin para nao depender de sessao real.
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: null, isLoading: false }),
}));

vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdminOrManager: true, isLoadingCurrentRole: false }),
}));
