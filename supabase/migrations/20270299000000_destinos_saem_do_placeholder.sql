-- SEM DDL: INTENCIONAL
-- So UPDATE em evento_destinos (dado): o schema.sql nao muda.
-- Troca o endereço de rascunho dos destinos pelo real. Não liga nenhum destino.
-- O endereço vem do cofre (vault): migration não carrega URL de projeto.
-- Antes de aplicar, o cofre precisa de `promo_url_inbox_zapp` e `promo_url_inbox_singu`.
DO $$
DECLARE
  d record;
  v_url text;
BEGIN
  FOR d IN
    SELECT nome FROM public.evento_destinos
     WHERE url = 'https://placeholder.invalid/eventos-inbox' AND nome IN ('zapp', 'singu')
  LOOP
    SELECT decrypted_secret INTO v_url
      FROM vault.decrypted_secrets WHERE name = 'promo_url_inbox_' || d.nome;
    IF v_url IS NULL OR v_url NOT LIKE 'https://%/functions/v1/eventos-inbox' THEN
      RAISE EXCEPTION 'cofre sem endereço válido para o destino %', d.nome;
    END IF;
    UPDATE public.evento_destinos SET url = v_url WHERE nome = d.nome;
  END LOOP;
END $$;
