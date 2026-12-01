import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';
import { getLocalISODate } from '@/utils/dateHelpers';
import type { TaskRecord, TaskPriority, TaskType, TaskStatus } from './types';

const TASK_SELECT = `*, sale:sales(client_name, product_name), salesperson:salespeople(name, avatar_url)`;

const mapTask = (task: Record<string, unknown>): TaskRecord =>
  ({
    ...task,
    priority: task.priority as TaskPriority,
    task_type: task.task_type as TaskType,
    status: task.status as TaskStatus,
  }) as TaskRecord;

export const useTasks = (userId?: string) => {
  return useQuery<TaskRecord[]>({
    queryKey: ['tasks', userId],
    queryFn: async (): Promise<TaskRecord[]> => {
      // Janela por DATA, não por limit cego: com order ASC + limit, as 1000
      // mais ANTIGAS entravam e as tarefas de hoje ficavam de fora (calendário
      // zerado). Corte: 90 dias para trás (tarefas sem due_date continuam
      // entrando), tudo dali para frente.
      const windowStart = new Date(Date.now() - 90 * 86400000).toISOString();
      let query = supabase
        .from('tasks')
        .select(TASK_SELECT)
        .is('deleted_at', null)
        .or(`due_date.gte.${windowStart},due_date.is.null`)
        .order('due_date', { ascending: true })
        .limit(2000);

      if (userId) {
        query = query.eq('salesperson_id', userId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(mapTask);
    },
    staleTime: CACHE_TIMES.STALE_TIME,
    gcTime: CACHE_TIMES.GC_TIME,
  });
};

export const useTodayTasks = (userId?: string) => {
  return useQuery<TaskRecord[]>({
    queryKey: ['tasks', 'today', userId],
    queryFn: async (): Promise<TaskRecord[]> => {
      const today = getLocalISODate();

      let query = supabase
        // paginacao-safe: .eq('due_date', today) recorta um unico dia; as 1.554
        // tarefas vivas estao espalhadas no calendario.
        .from('tasks')
        .select(TASK_SELECT)
        .is('deleted_at', null)
        .eq('due_date', today)
        .neq('status', 'completed')
        .order('due_time', { ascending: true });

      if (userId) {
        query = query.eq('salesperson_id', userId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(mapTask);
    },
    staleTime: CACHE_TIMES.STALE_TIME,
    gcTime: CACHE_TIMES.GC_TIME,
  });
};
