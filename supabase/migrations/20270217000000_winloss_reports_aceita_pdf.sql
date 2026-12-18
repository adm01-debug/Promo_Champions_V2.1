-- Win/Loss: o bucket winloss-reports passa a aceitar PDF de verdade.
--
-- Causa: a edge function export-winloss-pdf gravava Markdown (.md) e o bucket
-- foi endurecido em 20260831130002 com allowed_mime_types ARRAY['text/markdown'].
-- A function agora gera application/pdf; sem este UPDATE o storage recusa todo
-- upload e o relatorio nunca chega ao bucket.
--
-- Segunda metade: o bucket nasceu privado e SEM NENHUMA policy em
-- storage.objects, entao so o service_role (caminho de admin/gestor) conseguia
-- gravar — vendedor comum caia sempre no fallback do payload. As policies abaixo
-- seguem o padrao ja usado em quote-pdfs e report-exports: a primeira pasta do
-- caminho e o id do usuario dono do arquivo.
--
-- Nenhum objeto armazenado e alterado ou removido. Os .md antigos continuam no
-- bucket (allowed_mime_types so vale para upload novo).

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/pdf']::text[]
WHERE id = 'winloss-reports';

DROP POLICY IF EXISTS "winloss_reports_owner_read" ON storage.objects;
CREATE POLICY "winloss_reports_owner_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'winloss-reports'
    AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR is_admin_or_manager(auth.uid())
    )
  );

DROP POLICY IF EXISTS "winloss_reports_owner_write" ON storage.objects;
CREATE POLICY "winloss_reports_owner_write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'winloss-reports'
    AND (auth.uid())::text = (storage.foldername(name))[1]
  );
