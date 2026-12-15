import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Cadence, CadenceStep, ActionType } from '@/hooks/useCadences';
import {
  Phone,
  Mail,
  MessageCircle,
  Users,
  MoreHorizontal,
  Archive,
  Undo2,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Pencil,
  Power,
  CheckSquare,
  Settings2,
  History,
  Copy,
} from 'lucide-react';
import { Linkedin } from '@/components/icons/Linkedin';
import { useState } from 'react';
import { EditCadenceDialog } from './EditCadenceDialog';
import { ArchiveCadenceDialog } from './ArchiveCadenceDialog';
import { rotuloDoPrazo } from '@/lib/cadenciaHorasUteis';

const actionIcons: Record<ActionType, typeof Phone> = {
  call: Phone,
  email: Mail,
  linkedin: Linkedin,
  whatsapp: MessageCircle,
  task: CheckSquare,
  meeting: Users,
  other: MoreHorizontal,
};

const actionLabels: Record<ActionType, string> = {
  call: 'Ligação',
  email: 'E-mail',
  linkedin: 'Linkedin',
  whatsapp: 'WhatsApp',
  task: 'Tarefa',
  meeting: 'Reunião',
  other: 'Outro',
};

const actionColors: Record<ActionType, string> = {
  call: 'bg-status-info/15 text-status-info border-status-info/30 shadow-sm shadow-status-info/10',
  email:
    'bg-status-warning/15 text-status-warning border-status-warning/30 shadow-sm shadow-status-warning/10',
  linkedin: 'bg-primary/15 text-primary border-primary/30 shadow-sm shadow-primary/10',
  whatsapp:
    'bg-status-success/15 text-status-success border-status-success/30 shadow-sm shadow-status-success/10',
  task: 'bg-status-info/15 text-status-info border-status-info/30 shadow-sm shadow-status-info/10',
  meeting:
    'bg-status-purple/15 text-status-purple border-status-purple/30 shadow-sm shadow-status-purple/10',
  other: 'bg-muted/50 text-muted-foreground border-border/50',
};

interface CadenceCardProps {
  cadence: Cadence;
  steps: CadenceStep[];
  onArchive?: () => void;
  onRestore?: () => void;
  onSelect?: () => void;
  isSelected?: boolean;
  isArchiving?: boolean;
  isRestoring?: boolean;
  onDuplicate?: () => void;
  onHistory?: () => void;
  onRules?: () => void;
  isDuplicating?: boolean;
}

function CadenceCardImpl({
  cadence,
  steps,
  onArchive,
  onRestore,
  onSelect,
  isSelected,
  isArchiving,
  isRestoring,
  onDuplicate,
  onHistory,
  onRules,
  isDuplicating,
}: CadenceCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  return (
    <>
      <Card
        variant="elevated"
        className={`glass border-border/40 dark:border-glow cursor-pointer transition-all duration-300 card-elevated group animate-fade-in ${
          !cadence.is_active ? 'opacity-60' : ''
        } ${
          isSelected
            ? 'border-primary ring-2 ring-primary/30 shadow-lg shadow-primary/20 hover-glow'
            : 'hover-lift hover:border-primary/40'
        }`}
        onClick={onSelect}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg transition-all duration-300 group-hover:scale-110 ${isSelected ? 'bg-linear-to-br from-primary to-accent shadow-md shadow-primary/30' : 'bg-linear-to-br from-primary/80 to-accent/80 shadow-sm'}`}
                >
                  <ListTodo className="h-3.5 w-3.5 text-primary-foreground" />
                </div>
                <span
                  className={`transition-all duration-300 ${isSelected ? 'gradient-text' : 'group-hover:text-primary'}`}
                >
                  {cadence.name}
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-linear-to-r from-primary/20 to-primary/10 text-primary border-primary/30 font-medium shadow-sm"
                >
                  {steps.length} etapas
                </Badge>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-muted/40 text-muted-foreground border-border/50"
                  title="Cada edicao cria uma versao nova"
                >
                  v{cadence.version ?? 1}
                </Badge>
                {!cadence.is_active && (
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-muted/50 text-muted-foreground border-border/50"
                  >
                    <Power className="h-2.5 w-2.5 mr-1" />
                    Inativa
                  </Badge>
                )}
              </CardTitle>
              {cadence.description && (
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                  {cadence.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
                aria-label="Editar cadência"
                onClick={e => {
                  e.stopPropagation();
                  setEditOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Editar"
                className="h-7 w-7 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
                onClick={e => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                }}
              >
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
              {onRules && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Regras de parada e horario"
                  title="Regras de parada e horario"
                  className="h-7 w-7 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
                  onClick={e => {
                    e.stopPropagation();
                    onRules();
                  }}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </Button>
              )}
              {onHistory && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Historico de versoes"
                  title="Historico de versoes"
                  className="h-7 w-7 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
                  onClick={e => {
                    e.stopPropagation();
                    onHistory();
                  }}
                >
                  <History className="h-3.5 w-3.5" />
                </Button>
              )}
              {onDuplicate && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Duplicar cadencia"
                  title="Duplicar cadencia"
                  className="h-7 w-7 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
                  disabled={isDuplicating}
                  onClick={e => {
                    e.stopPropagation();
                    onDuplicate();
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              )}
              {/* Arquivar no lugar de excluir: nada e apagado, o historico do
                  lead e as versoes da cadencia continuam disponiveis. */}
              {onArchive && !cadence.arquivada_em && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Arquivar cadência"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all duration-200 hover:scale-110"
                  onClick={e => {
                    e.stopPropagation();
                    setArchiveOpen(true);
                  }}
                >
                  <Archive className="h-4 w-4" />
                </Button>
              )}
              {onRestore && cadence.arquivada_em && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Devolver ao uso"
                  className="h-7 w-7 text-primary hover:bg-primary/10 transition-all duration-200 hover:scale-110"
                  onClick={e => {
                    e.stopPropagation();
                    onRestore();
                  }}
                  disabled={isRestoring}
                >
                  <Undo2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {cadence.arquivada_em && (
            <Badge
              variant="outline"
              className="text-[9px] h-4 mb-2 bg-muted/40 text-muted-foreground border-border/50"
            >
              Arquivada — fora da lista ativa
            </Badge>
          )}
          {/* Step summary */}
          <div className="flex flex-wrap gap-1.5 mb-2">
            {steps.slice(0, 5).map((step, index) => {
              const Icon = actionIcons[step.action_type];
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] border transition-all duration-200 hover:scale-110 cursor-default animate-fade-in ${actionColors[step.action_type]}`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Icon className="h-3 w-3" />
                  <span className="font-medium">{rotuloDoPrazo(step, true)}</span>
                </div>
              );
            })}
            {steps.length > 5 && (
              <div className="px-2 py-1 rounded-md text-[10px] bg-muted/50 text-muted-foreground border border-border/40 font-medium shadow-sm">
                +{steps.length - 5}
              </div>
            )}
          </div>

          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
              <span className="flex items-center gap-1">
                <ChevronDown className="h-3 w-3 animate-bounce" />
                Fluxo de Engajamento
              </span>
              <span className="text-primary font-bold">Performance Elite</span>
            </div>
            <div className="flex gap-1 h-1 w-full bg-muted/30 rounded-full overflow-hidden">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className={`h-full flex-1 transition-all duration-500 opacity-80 hover:opacity-100 ${
                    idx === 0
                      ? 'bg-primary'
                      : idx === steps.length - 1
                        ? 'bg-success/60'
                        : 'bg-primary/40'
                  }`}
                  title={`Etapa ${idx + 1}: ${step.title}`}
                />
              ))}
            </div>
          </div>

          {/* Expanded view */}
          {isExpanded && steps.length > 0 && (
            <div className="mt-3 pt-3 border-t border-border/40 space-y-2">
              {steps.map((step, index) => {
                const Icon = actionIcons[step.action_type];
                return (
                  <div
                    key={step.id}
                    className="flex items-start gap-3 p-2.5 rounded-lg glass border border-border/30 hover:border-primary/30 transition-all duration-200 group/step hover-lift animate-fade-in"
                    style={{ animationDelay: `${index * 75}ms` }}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={`p-1.5 rounded-lg border transition-all duration-200 group-hover/step:scale-110 group-hover/step:shadow-md ${actionColors[step.action_type]}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      {index < steps.length - 1 && (
                        <div className="w-px h-4 bg-linear-to-b from-primary/40 to-transparent my-1" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-primary bg-primary/15 px-1.5 py-0.5 rounded shadow-sm border border-primary/20">
                          {rotuloDoPrazo(step)}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-medium shadow-sm ${actionColors[step.action_type]}`}
                        >
                          {actionLabels[step.action_type]}
                        </Badge>
                      </div>
                      <p className="text-xs font-display font-medium mt-1 group-hover/step:text-primary transition-colors">
                        {step.title}
                      </p>
                      {step.description && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2 bg-muted/30 rounded px-2 py-1 border border-border/20">
                          {step.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <EditCadenceDialog cadence={cadence} open={editOpen} onOpenChange={setEditOpen} />
      <ArchiveCadenceDialog
        cadenceName={cadence.name}
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        onConfirm={() => {
          onArchive?.();
          setArchiveOpen(false);
        }}
        isPending={isArchiving}
      />
    </>
  );
}

export const CadenceCard = React.memo(CadenceCardImpl);
