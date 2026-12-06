import { KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

/**
 * KeyboardSensor junto do PointerSensor: sem ele, mover negócio de etapa só
 * funciona com mouse — e mover negócio de etapa é a ação central do pipeline.
 * O cartão já é alcançável e se anuncia (DealCard.tsx:137 espalha os
 * `attributes` do useSortable, que trazem role e tabIndex); faltava o sensor
 * para o Espaço pegar e as setas moverem. Mesmo par já usado em
 * TaskQueue.tsx:84-85, PlaybookCard.tsx:50-51 e DashboardLayoutEditor.
 */
export const useBoardSensors = () =>
  useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
