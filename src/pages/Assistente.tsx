// MainLayout is already applied at route level in App.tsx
import { SalesAssistantChat } from '@/components/assistant/SalesAssistantChat';
import { Helmet } from 'react-helmet-async';
import { Sparkles } from 'lucide-react';
import { PageTransition } from '@/components/transitions/PageTransition';
import { PageHeader } from '@/components/shared/PageHeader';

export default function Assistente() {
  return (
    <PageTransition>
      <>
        <Helmet>
          <title>Assistente IA | Promo Champions</title>
          <meta name="description" content="Assistente inteligente para vendas" />
        </Helmet>
        <>
          <div className="space-y-6">
            {/* Header */}
            <PageHeader
              className="animate-fade-in"
              icon={
                <div className="p-2.5 rounded-xl gradient-primary">
                  <Sparkles className="h-6 w-6 text-primary-foreground" />
                </div>
              }
              title="Assistente de Vendas"
              titleClassName="gradient-text"
              subtitle="Seu coach de vendas pessoal com IA"
            />

            {/* Chat */}
            <div className="max-w-3xl mx-auto">
              <SalesAssistantChat />
            </div>
          </div>
        </>
      </>
    </PageTransition>
  );
}
