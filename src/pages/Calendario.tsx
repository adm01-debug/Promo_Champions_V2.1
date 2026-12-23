import { ActivityCalendar } from '@/components/calendar/ActivityCalendar';
import { Helmet } from 'react-helmet-async';
import { PageTransition } from '@/components/transitions/PageTransition';

export default function Calendario() {
  return (
    <PageTransition>
      <>
        <Helmet>
          <title>Calendário de Atividades | PROMO CHAMPIONS</title>
          <meta
            name="description"
            content="Visualize e reagende atividades no calendário com drag-and-drop"
          />
        </Helmet>
        <div className="max-w-[1600px] mx-auto p-4 md:p-6 lg:p-8">
          <ActivityCalendar />
        </div>
      </>
    </PageTransition>
  );
}
