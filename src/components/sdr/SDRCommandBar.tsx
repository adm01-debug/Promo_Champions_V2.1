import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Phone, Mail, Sparkles, LayoutGrid } from 'lucide-react';
import { Linkedin } from '@/components/icons/Linkedin';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ActivityLogForm } from '@/components/activities/ActivityLogForm';
import type { ActivityType } from '@/hooks/activities/useActivities';

const logButtons: { type: ActivityType; label: string; icon: React.ReactNode }[] = [
  {
    type: 'call',
    label: 'Log Call',
    icon: <Phone className="h-3.5 w-3.5 text-green-500" />,
  },
  {
    type: 'email',
    label: 'Log Email',
    icon: <Mail className="h-3.5 w-3.5 text-blue-500" />,
  },
  {
    type: 'linkedin',
    label: 'Log Social',
    icon: <Linkedin className="h-3.5 w-3.5 text-[#0077b5]" />,
  },
];

export const SDRCommandBar = () => {
  const navigate = useNavigate();
  const [logType, setLogType] = useState<ActivityType | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl glass border-primary/20 bg-primary/5 shadow-lg mb-6">
      <div className="flex items-center gap-2 pr-4 border-r border-primary/10">
        <LayoutGrid className="h-4 w-4 text-primary" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
          Ações Rápidas
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 flex-1">
        <Button
          size="sm"
          className="h-8 gap-2 bg-primary hover:bg-primary/90 text-[10px] font-bold uppercase tracking-wider"
          onClick={() => navigate('/vendas')}
        >
          <Plus className="h-3.5 w-3.5" />
          Novo Lead
        </Button>

        <div className="h-6 w-px bg-primary/10 mx-1 hidden sm:block" />

        {logButtons.map(btn => (
          <Button
            key={btn.type}
            variant="outline"
            size="sm"
            className="h-8 gap-2 border-primary/20 hover:bg-primary/5 text-[10px] font-bold uppercase tracking-wider"
            onClick={() => setLogType(btn.type)}
          >
            {btn.icon}
            {btn.label}
          </Button>
        ))}
      </div>

      <div className="flex items-center gap-2 pl-4 border-l border-primary/10 ml-auto">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-2 text-primary hover:bg-primary/10 text-[10px] font-bold uppercase tracking-wider"
            onClick={() => navigate('/assistente')}
          >
            <Sparkles className="h-3.5 w-3.5" />
            SDR Copilot
          </Button>
        </motion.div>
      </div>

      <Dialog open={logType !== null} onOpenChange={open => !open && setLogType(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar atividade</DialogTitle>
            <DialogDescription>
              A atividade é gravada no histórico do cliente ou da venda escolhida.
            </DialogDescription>
          </DialogHeader>
          {logType && (
            <ActivityLogForm
              key={logType}
              defaultActivityType={logType}
              onSuccess={() => setLogType(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
