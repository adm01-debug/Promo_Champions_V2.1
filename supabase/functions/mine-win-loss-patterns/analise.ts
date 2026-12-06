// Tipos de entrada da mineracao de padroes win/loss.
export interface Analysis {
  outcome: string;
  primary_reason: string | null;
  competitor: string | null;
  lost_stage: string | null;
  cycle_days: number | null;
  amount: number | null;
  segment: string | null;
}
