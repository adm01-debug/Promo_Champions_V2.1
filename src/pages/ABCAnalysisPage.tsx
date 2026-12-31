import { Helmet } from 'react-helmet-async';
import { ABCAnalysis } from '@/components/analytics/ABCAnalysis';
import { PageTransition } from '@/components/transitions/PageTransition';
import { Layers } from 'lucide-react';
import { motion } from 'framer-motion';
import { PageHeader } from '@/components/shared/PageHeader';

export default function ABCAnalysisPage() {
  return (
    <>
      <Helmet>
        <title>Análise ABC | Promo Champions</title>
        <meta name="description" content="Análise Pareto 80/20 de produtos e clientes" />
      </Helmet>
      <PageTransition>
        <div className="space-y-6 p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <PageHeader
              icon={
                <div className="p-2.5 rounded-xl bg-linear-to-br from-primary to-accent shadow-lg shadow-primary/20">
                  <Layers className="h-6 w-6 text-primary-foreground" />
                </div>
              }
              title="Análise ABC"
              titleClassName="gradient-text"
              subtitle="Classificação Pareto 80/20 de produtos e clientes por receita"
            />
          </motion.div>

          <ABCAnalysis />
        </div>
      </PageTransition>
    </>
  );
}
