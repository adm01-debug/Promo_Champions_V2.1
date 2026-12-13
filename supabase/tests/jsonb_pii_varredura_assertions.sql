-- F2720: varredura automatica de PII em JSONB livre.
-- Transacional: tudo o que acontece aqui rola para tras no ROLLBACK.
-- pre-migration: SELECT (to_regprocedure('public.anonymize_jsonb_pii(text, uuid, text, text, boolean)') IS NOT NULL
-- pre-migration:         AND to_regprocedure('public.jsonb_folhas(jsonb)') IS NOT NULL)::int
BEGIN;

DROP TABLE IF EXISTS public.pii_probe_leads;
CREATE TABLE public.pii_probe_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metadata jsonb,
  notes text
);

DROP TABLE IF EXISTS public.pii_probe_events;
CREATE TABLE public.pii_probe_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payload jsonb
);

INSERT INTO public.pii_probe_leads (metadata, notes) VALUES
  ('{"email":"joao@exemplo.com","status":"novo"}', 'texto com joao@exemplo.com'),
  ('{"nested":{"phone":"11 99999-8888","x":1}}', 'p2'),
  ('{"email":"outro@exemplo.com"}', 'p3'),
  ('{"valor":100,"status":"ganho"}', 'p4');

INSERT INTO public.pii_probe_events (payload) VALUES
  ('[{"user":{"email":"joao@exemplo.com"}},{"ok":true}]'),
  ('{"user":{"email":"nao@exemplo.com"}}');

DO $t$
DECLARE
  v_r jsonb;
  v_txt text;
BEGIN
  -- 1. jsonb_folhas achata em qualquer profundidade, inclusive dentro de array.
  IF (SELECT count(*) FROM public.jsonb_folhas('{"email":"a@b.c","n":{"phone":"1"}}'::jsonb)) <> 2 THEN
    RAISE EXCEPTION 'jsonb_folhas_nao_achata_aninhado';
  END IF;
  IF (SELECT count(*) FROM public.jsonb_folhas('[{"user":{"email":"a@b.c"}}]'::jsonb)) <> 1 THEN
    RAISE EXCEPTION 'jsonb_folhas_nao_entra_em_array';
  END IF;

  -- 2. reescrever troca so a folha identificadora.
  IF public.jsonb_pii_reescrever('{"email":"a@b.c","status":"novo"}'::jsonb,
                                 public.jsonb_pii_keys(), ARRAY['a@b.c'], '[X]')
     <> '{"email":"[X]","status":"novo"}'::jsonb THEN
    RAISE EXCEPTION 'jsonb_pii_reescrever_afeta_chave_errada';
  END IF;

  -- 3. guarda: sem identificador a funcao recusa.
  BEGIN
    PERFORM public.anonymize_jsonb_pii();
    RAISE EXCEPTION 'anonymize_jsonb_pii_aceitou_sem_identificador';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'anonymize_jsonb_pii_aceitou%' THEN RAISE; END IF;
  END;

  -- 4. dry run relata e NAO altera.
  v_r := public.anonymize_jsonb_pii(p_subject_email := 'joao@exemplo.com', p_dry_run := true);
  IF (v_r->>'linhas_afetadas')::int < 1 THEN
    RAISE EXCEPTION 'dry_run_nao_encontrou_linhas';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_leads WHERE metadata->>'email' = 'joao@exemplo.com') THEN
    RAISE EXCEPTION 'dry_run_alterou_dado';
  END IF;

  -- 5. aplicando: substitui em objeto e em array aninhado.
  PERFORM public.anonymize_jsonb_pii(p_subject_email := 'joao@exemplo.com', p_dry_run := false);
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_leads WHERE metadata->>'email' LIKE '[anonimizado %') THEN
    RAISE EXCEPTION 'email_no_objeto_nao_anonimizado';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_events WHERE payload #>> '{0,user,email}' LIKE '[anonimizado %') THEN
    RAISE EXCEPTION 'email_dentro_de_array_nao_anonimizado';
  END IF;

  -- 6. nao toca: titular alheio, chaves nao identificadoras, texto livre.
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_leads WHERE metadata->>'email' = 'outro@exemplo.com') THEN
    RAISE EXCEPTION 'preservou_email_de_outro_titular_falhou';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_leads WHERE metadata->>'status' = 'ganho') THEN
    RAISE EXCEPTION 'chave_nao_identificadora_foi_alterada';
  END IF;
  SELECT notes INTO v_txt FROM public.pii_probe_leads WHERE notes LIKE 'texto com%';
  IF v_txt IS DISTINCT FROM 'texto com joao@exemplo.com' THEN
    RAISE EXCEPTION 'texto_livre_foi_alterado';
  END IF;

  -- 7. telefone formatado e reconhecido pelo alvo so-digitos.
  PERFORM public.anonymize_jsonb_pii(p_phone := '11999998888', p_dry_run := false);
  IF NOT EXISTS (SELECT 1 FROM public.pii_probe_leads WHERE metadata #>> '{nested,phone}' LIKE '[anonimizado %') THEN
    RAISE EXCEPTION 'telefone_formatado_nao_anonimizado';
  END IF;

  -- 8. idempotente.
  v_r := public.anonymize_jsonb_pii(p_subject_email := 'joao@exemplo.com', p_dry_run := false);
  IF (v_r->>'linhas_afetadas') <> '0' THEN
    RAISE EXCEPTION 'nao_idempotente';
  END IF;
END
$t$;

ROLLBACK;
