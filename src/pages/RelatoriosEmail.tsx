import { Helmet } from 'react-helmet-async';
import { EmailReportConfig } from '@/components/reports/EmailReportConfig';
import { PageTransition } from '@/components/transitions/PageTransition';
import { PageHeader } from '@/components/shared/PageHeader';

export default function RelatoriosEmail() {
  return (
    <PageTransition>
      <>
        <Helmet>
          <title>Relatórios por Email | PROMO CHAMPIONS</title>
          <meta
            name="description"
            content="Configure o envio automático de relatórios de performance por email"
          />
        </Helmet>
        <div className="space-y-6">
          <PageHeader
            title="Relatórios por Email"
            subtitle="Configure relatórios automáticos de vendas e performance"
          />
          <EmailReportConfig />
        </div>
      </>
    </PageTransition>
  );
}
