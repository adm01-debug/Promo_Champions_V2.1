import type { ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface BoardShortcutProps {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  label: string;
  hint: string;
  color: string;
  to: string;
}

/** Atalho do cabeçalho do board que leva a uma tela real (não é decoração). */
export const BoardShortcut = ({
  icon: Icon,
  label,
  hint,
  color,
  to,
}: BoardShortcutProps) => {
  const navigate = useNavigate();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 ${color}`}
          onClick={() => navigate(to)}
          aria-label={label}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent className="text-[10px] font-bold">{hint}</TooltipContent>
    </Tooltip>
  );
};
