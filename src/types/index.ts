// Convenção de tipagem (ver docs/TYPE_DEBT.md):
// - A fonte de verdade para linhas de tabelas/views do Supabase é o arquivo
//   gerado `@/integrations/supabase/types` (use `Tables<'nome'>`).
// - Este arquivo mantém apenas aliases compatíveis com o schema gerado e
//   view-models/legados que NÃO descrevem linhas de tabela. Não declare aqui
//   interfaces que dupliquem ou inventem colunas de tabelas reais.
import type { Tables } from '@/integrations/supabase/types';

// ===== CORE ENTITIES =====

import type { SaleStatus } from '@/constants';

/**
 * Representa uma oportunidade de negócio no pipeline de vendas
 */
export interface Deal {
  id: string;
  title: string;
  value: number;
  amount?: number;
  client_id: string;
  client_name?: string;
  stage_id: string;
  status: SaleStatus;
  probability: number;
  expected_close_date?: string;
  closed_at?: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
  products?: DealProduct[];
  activities?: Activity[];
}

/**
 * Representa um cliente/empresa no sistema
 */
export type Client = Tables<'clients'>;

/**
 * Representa uma atividade/interação com cliente ou lead
 */
export interface Activity {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note' | 'whatsapp' | 'linkedin';
  client_id: string;
  deal_id?: string;
  user_id: string;
  duration_seconds?: number;
  /**
   * Espelha o enum public.activity_outcome do banco.
   *
   * Os valores anteriores ('successful', 'no_answer', 'callback',
   * 'not_interested', 'meeting_scheduled') eram de outro desenho: 'successful'
   * e 'meeting_scheduled' nao existem no enum.
   *
   * ISSO NAO FOI A CAUSA do filtro morto do revops-hub — esta interface nao tem
   * UM consumidor no repositorio, e `supabase/functions/` esta fora do projeto
   * tsc (tsconfig.app.json: include ["src"]), entao ela nunca alcancaria aquele
   * arquivo. Esta corrigida aqui so porque uma declaracao que contradiz o banco
   * e uma armadilha para quem venha a usa-la.
   */
  outcome?:
    | 'connected'
    | 'no_answer'
    | 'scheduled'
    | 'voicemail'
    | 'busy'
    | 'callback'
    | 'not_interested'
    | 'qualified'
    | 'bad_timing'
    | 'wrong_person'
    | 'unsubscribed';
  notes?: string;
  scheduled_at?: string;
  completed_at?: string;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  role: 'admin' | 'manager' | 'sales_rep' | 'sales_ops';
  team_id?: string;
  created_at: string;
  is_active: boolean;
  phone?: string;
  timezone?: string;
}

interface PipelineStage {
  id: string;
  name: string;
  label?: string;
  order: number;
  probability: number;
  pipeline_id: string;
  color?: string;
  created_at: string;
}

export interface Pipeline {
  id: string;
  name: string;
  description?: string;
  stages: PipelineStage[];
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  sku?: string;
  category?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Representa uma oportunidade de negócio no pipeline de vendas
 */
interface DealProduct {
  id: string;
  deal_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  total: number;
  created_at: string;
}

export interface Cadence {
  id: string;
  name: string;
  description?: string;
  steps: CadenceStep[];
  active: boolean;
  created_by: string;
  created_at: string;
}

export interface CadenceStep {
  id: string;
  cadence_id: string;
  order: number;
  type: 'email' | 'call' | 'task' | 'linkedin' | 'whatsapp';
  wait_days: number;
  template?: string;
  subject?: string;
  created_at: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
  category: 'sales' | 'activity' | 'streak' | 'team' | 'revenue';
  requirement_type: 'count' | 'value' | 'streak' | 'percentage';
  requirement_value: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  type: 'revenue' | 'deals' | 'calls' | 'meetings' | 'emails';
  target_value: number;
  current_value: number;
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  assigned_to: string;
  created_by: string;
  due_date?: string;
  due_time?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  task_type?: 'call' | 'email' | 'meeting' | 'follow_up' | 'other';
  client_id?: string;
  deal_id?: string;
  sale_id?: string;
  salesperson_id?: string;
  created_at: string;
  sale?: { client_name: string };
  salesperson?: { name: string; avatar_url?: string };
}

export interface DateRange {
  start: Date;
  end: Date;
}

// ===== FILTERS & PAGINATION =====

/**
 * Response padrão para queries paginadas
 * @template T - Tipo dos dados retornados
 */

// ===== API RESPONSES =====

export type DealStatus = Deal['status'];
export type ActivityType = Activity['type'];
export type UserRole = User['role'];

// ===== COMMERCIAL & APPROVALS =====

export type CommercialGoal = Tables<'sales_goals'>;

export type ScoringRule = Tables<'race_scoring_rules'>;

export type ApprovalRequest = Tables<'commercial_approval_requests'>;

export type AuditLog = Tables<'audit_logs'>;
