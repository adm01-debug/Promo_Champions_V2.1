import React, { useState, useCallback, useRef, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clientService } from '@/services/clientService';
import { getLocalISODate } from '@/utils/dateHelpers';
import { suggestTarget, triageImportRows } from '@/lib/clientImport';
import { PageTransition, itemVariants } from '@/components/transitions/PageTransition';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Upload, Download, Check, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useLogAuditEvent } from '@/hooks/admin/useAuditLogs';
import { sanitizeCsvCell } from '@/utils/csvExport';
import { exportToExcel } from '@/lib/excelExporter';
import { parseImportCsv } from '@/lib/csvImportParser';

type ExportFormat = 'csv' | 'xlsx' | 'json';

type ImportStep = 'upload' | 'mapping' | 'preview' | 'complete';

interface ParsedRow {
  [key: string]: string;
}

interface FieldMapping {
  source: string;
  target: string;
}

const TARGET_FIELDS = [
  { value: 'name', label: 'Nome' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Telefone' },
  { value: 'company', label: 'Empresa' },
  { value: 'skip', label: '— Ignorar —' },
];

const avisoColunasSobrando = (registros: number[]) =>
  `${registros.length} linha(s) com colunas sobrando (registros ${registros.slice(0, 10).join(', ')}${registros.length > 10 ? '…' : ''})`;

const ImportExport = () => {
  const [step, setStep] = useState<ImportStep>('upload');
  const [_headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [linhasComSobra, setLinhasComSobra] = useState<number[]>([]);
  const [mappings, setMappings] = useState<FieldMapping[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { mutate: logAudit } = useLogAuditEvent();

  const applyParsedRows = useCallback(
    (hdrs: string[], data: ParsedRow[], sobra: number[] = []) => {
      if (!hdrs.length || !data.length) {
        toast.error(
          sobra.length ? avisoColunasSobrando(sobra) : 'Arquivo vazio ou inválido'
        );
        return;
      }
      setHeaders(hdrs);
      setRows(data);
      setLinhasComSobra(sobra);
      setMappings(
        hdrs.map(h => ({
          source: h,
          target: suggestTarget(h),
        }))
      );
      setStep('mapping');
    },
    []
  );

  const parseCsv = useCallback(
    (text: string) => {
      // Parser real (etapa 129 / A-129): o split por linha deslocava colunas
      // sempre que um campo entre aspas tinha o delimitador dentro.
      const parsed = parseImportCsv(text);
      applyParsedRows(parsed.headers, parsed.rows, parsed.linhasComSobra);
    },
    [applyParsedRows]
  );

  const parseXlsx = useCallback(
    async (file: File) => {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const sheet = workbook.worksheets[0];
      if (!sheet || sheet.rowCount < 2) {
        toast.error('Planilha vazia ou inválida');
        return;
      }

      // A coluna do cabecalho e a coluna da celula precisam ser o MESMO indice.
      // Com `hdrs[col - 1]` + `filter(Boolean)` uma coluna vazia no meio encolhia
      // o array e a leitura seguinte pegava a coluna errada (achado A-78).
      const cols: { header: string; index: number }[] = [];
      sheet.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => {
        const header = String(cell.text ?? '').trim();
        if (header) cols.push({ header, index: col });
      });
      const filled = cols.map(c => c.header);
      const data: ParsedRow[] = [];
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const parsed: ParsedRow = {};
        cols.forEach(c => {
          parsed[c.header] = String(row.getCell(c.index).text ?? '').trim();
        });
        data.push(parsed);
      });

      applyParsedRows(filled, data);
    },
    [applyParsedRows]
  );

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (/\.xlsx$/i.test(file.name)) {
        parseXlsx(file).catch(() => toast.error('Não foi possível ler a planilha'));
        return;
      }

      const reader = new FileReader();
      reader.onload = ev => parseCsv(ev.target?.result as string);
      reader.readAsText(file);
    },
    [parseCsv, parseXlsx]
  );

  const updateMapping = useCallback((idx: number, target: string) => {
    setMappings(prev => prev.map((m, i) => (i === idx ? { ...m, target } : m)));
  }, []);

  // Etapa 129: um unico mapeamento linha -> registro, usado pela previa, pela
  // triagem e pela gravacao. Antes havia tres copias da mesma conversao, e uma
  // delas podia divergir sem ninguem notar.
  const mapRow = useCallback(
    (row: Record<string, string>) => {
      const mapped: Record<string, string> = {};
      mappings.forEach(m => {
        if (m.target !== 'skip') mapped[m.target] = row[m.source] || '';
      });
      return mapped;
    },
    [mappings]
  );

  const previewData = useMemo(() => {
    return rows.slice(0, 5).map(mapRow);
  }, [rows, mapRow]);

  // O import so grava linhas com nome; o resto e descartado silenciosamente.
  // A contagem abaixo torna o descarte visivel antes de confirmar, e mostra o
  // motivo: sem nome, ou com e-mail/telefone invalido (etapa 129).
  // EXP-04: a regra mora em `triageImportRows` (src/lib/clientImport.ts) — aqui
  // era refeita inline e as duas copias podiam divergir sem ninguem notar. A tela
  // so exibe o resultado, e a gravacao usa as mesmas linhas aceitas.
  const triage = useMemo(() => triageImportRows(rows.map(mapRow)), [rows, mapRow]);

  const acceptedCount = triage.accepted.length;
  const rejectedCount = triage.rejected + linhasComSobra.length;

  const importMutation = useMutation({
    mutationFn: async () => await clientService.importClients(triage.accepted),
    onSuccess: report => {
      setImportedCount(report.published);
      setStep('complete');
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      if (report.failed > 0) {
        toast.warning(
          `${report.published} cadastrados no Singu, ${report.failed} falharam, ${report.skipped} ignorados`
        );
      } else {
        toast.success(`${report.published} cadastrados no Singu com sucesso!`);
      }
      if (report.mirrorFailed > 0) {
        const exemplo = report.mirrorFailures[0];
        toast.warning(
          `${report.mirrorFailed} cliente(s) entraram no Singu mas nao apareceram na lista de clientes` +
            (exemplo ? ` (${exemplo.name}: ${exemplo.error ?? 'sem detalhe'})` : ''),
          { duration: 10000 }
        );
      }
    },
    onError: () => toast.error('Erro ao publicar cadastro no Singu'),
  });

  const handleExport = useCallback(
    async (outputFormat: ExportFormat = 'csv') => {
      const data = await clientService.getClientsForExport();
      if (!data?.length) {
        toast.error('Nenhum dado para exportar');
        return;
      }

      // Log the audit event
      logAudit({
        action: 'EXPORT_DATA',
        entity_type: 'clients',
        metadata: {
          record_count: data.length,
          format: outputFormat.toUpperCase(),
          fields: ['name', 'email', 'phone', 'company', 'total_value'],
        },
      });

      if (outputFormat === 'xlsx') {
        await exportToExcel(
          data.map(row => ({ ...row }) as Record<string, unknown>),
          `clientes_export_${getLocalISODate()}`,
          'Clientes'
        );
        toast.success('Exportação concluída!');
        return;
      }

      if (outputFormat === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `clientes_export_${getLocalISODate()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Exportação concluída!');
        return;
      }

      const csvHeaders = Object.keys(data[0]);
      const csvRows = data.map(r =>
        csvHeaders
          .map(h => {
            const v = (r as Record<string, unknown>)[h] ?? '';
            return `"${sanitizeCsvCell(String(v)).replace(/"/g, '""')}"`;
          })
          .join(',')
      );
      const csv = [csvHeaders.join(','), ...csvRows].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clientes_export_${getLocalISODate()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exportação concluída!');
    },
    [logAudit]
  );

  return (
    <>
      <Helmet>
        <title>Importar / Exportar | Promo Champions</title>
        <meta
          name="description"
          content="Importe e exporte dados do CRM em CSV, XLSX ou JSON."
        />
      </Helmet>
      <PageTransition>
        <div className="container max-w-4xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
          <motion.div
            variants={itemVariants}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-page-title font-display">Import / Export</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Importe clientes via CSV/XLSX ou exporte sua base em CSV, XLSX ou JSON
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['csv', 'xlsx', 'json'] as ExportFormat[]).map(fmt => (
                <Button
                  key={fmt}
                  variant="outline"
                  onClick={() => handleExport(fmt)}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" /> {fmt.toUpperCase()}
                </Button>
              ))}
            </div>
          </motion.div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 text-xs">
            {(['upload', 'mapping', 'preview', 'complete'] as ImportStep[]).map(
              (s, i) => (
                <React.Fragment key={s}>
                  {i > 0 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                  <Badge variant={step === s ? 'default' : 'outline'} className="text-xs">
                    {s === 'upload'
                      ? 'Upload'
                      : s === 'mapping'
                        ? 'Mapear'
                        : s === 'preview'
                          ? 'Preview'
                          : 'Concluído'}
                  </Badge>
                </React.Fragment>
              )
            )}
          </div>

          {/* Upload step */}
          {step === 'upload' && (
            <motion.div variants={itemVariants}>
              <Card
                className="p-12 glass border-border/40 border-dashed text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="font-display font-semibold">
                  Arraste um arquivo CSV, TSV ou XLSX ou clique para selecionar
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Suporta CSV, TSV e XLSX (primeira aba) com cabeçalhos
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.xlsx"
                  className="hidden"
                  onChange={handleFile}
                />
              </Card>
            </motion.div>
          )}

          {/* Mapping step */}
          {step === 'mapping' && (
            <motion.div variants={itemVariants}>
              <Card className="p-4 glass border-border/40 space-y-3">
                <p className="text-sm font-semibold">
                  {rows.length} registros encontrados. Mapeie os campos:
                </p>
                {mappings.map((m, i) => (
                  <div key={m.source} className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="min-w-[120px] justify-center text-xs"
                    >
                      {m.source}
                    </Badge>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <Select value={m.target} onValueChange={v => updateMapping(i, v)}>
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TARGET_FIELDS.map(f => (
                          <SelectItem key={f.value} value={f.value}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" size="sm" onClick={() => setStep('upload')}>
                    Voltar
                  </Button>
                  <Button size="sm" onClick={() => setStep('preview')}>
                    Pré-visualizar
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Preview step */}
          {step === 'preview' && (
            <motion.div variants={itemVariants}>
              <Card className="p-4 glass border-border/40 space-y-3">
                <p className="text-sm font-semibold">Prévia dos primeiros 5 registros:</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/30">
                        {Object.keys(previewData[0] || {}).map(h => (
                          <th
                            key={h}
                            className="py-2 px-2 text-left text-muted-foreground"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row, i) => (
                        <tr key={i} className="border-b border-border/20">
                          {Object.values(row).map((v, j) => (
                            <td key={j} className="py-1.5 px-2">
                              {v || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border/40 p-3">
                    <p className="text-xs text-muted-foreground">Serão importados</p>
                    <p className="text-xl font-display font-bold">{acceptedCount}</p>
                  </div>
                  <div className="rounded-lg border border-border/40 p-3">
                    <p className="text-xs text-muted-foreground">Descartados</p>
                    <p className="text-xl font-display font-bold">{rejectedCount}</p>
                    {rejectedCount > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        {triage.semNome} sem nome · {triage.contatoInvalido} com contato
                        inválido
                      </p>
                    )}
                    {linhasComSobra.length > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        {avisoColunasSobrando(linhasComSobra)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" size="sm" onClick={() => setStep('mapping')}>
                    Voltar
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setConfirmOpen(true)}
                    disabled={importMutation.isPending || acceptedCount === 0}
                  >
                    {importMutation.isPending
                      ? 'Importando...'
                      : `Importar ${acceptedCount} registros`}
                  </Button>
                </div>
                <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Importar {acceptedCount} registros?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Confira o arquivo escolhido: a importação grava todos os{' '}
                        {acceptedCount} registros na base de clientes e não pode ser
                        desfeita pela tela.
                        {rejectedCount > 0 &&
                          ` ${rejectedCount} linha(s) serão descartadas: ${triage.semNome} sem nome e ${triage.contatoInvalido} com e-mail ou telefone inválido.`}
                        {linhasComSobra.length > 0 &&
                          ` Entre elas, ${avisoColunasSobrando(linhasComSobra)}.`}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => importMutation.mutate()}>
                        Importar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </Card>
            </motion.div>
          )}

          {/* Complete step */}
          {step === 'complete' && (
            <motion.div variants={itemVariants}>
              <Card className="p-8 glass border-border/40 text-center">
                <Check className="h-16 w-16 text-status-success mx-auto mb-4" />
                <p className="text-xl font-display font-bold">
                  {importedCount} registros importados!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Dados disponíveis na base de clientes
                </p>
                <Button
                  className="mt-4"
                  onClick={() => {
                    setStep('upload');
                    setRows([]);
                    setHeaders([]);
                  }}
                >
                  Nova Importação
                </Button>
              </Card>
            </motion.div>
          )}
        </div>
      </PageTransition>
    </>
  );
};

export default ImportExport;
