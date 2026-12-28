#!/usr/bin/env bash
# Sobe um Supabase descartável dentro do executor, com o esquema de supabase/schema.sql e uma conta
# de teste, e escreve em $GITHUB_ENV o endereço e o login que os testes usam.
#
# Os testes de tela criam e apagam orçamento, pedido, venda e comissão. Antes eles faziam isso na base
# oficial; aqui o banco nasce e morre com o job.
#
# Uso: scripts/ci/banco-de-teste.sh        (precisa de Docker, psql, curl e jq)
set -euo pipefail

raiz=$(cd "$(dirname "$0")/../.." && pwd)
pasta=${BANCO_DE_TESTE_PASTA:-$(mktemp -d)}
saida=${GITHUB_ENV:-$pasta/ambiente}
cli="npx --yes supabase@${SUPABASE_CLI:-3.8.0}"

cd "$pasta"
$cli init --force >/dev/null
grep -q '"major_version": 17' supabase/config.jsonc || { echo '::error::o Supabase local não está no Postgres 17, como a base oficial'; exit 1; }
$cli start --agent no -x studio,imgproxy,logflare,vector,edge-runtime,mailpit,postgres-meta,supavisor >/dev/null
$cli status --agent no -o json 2>/dev/null >"$pasta/situacao.json"
ler() { jq -er ".$1" "$pasta/situacao.json"; }
API_URL=$(ler API_URL) DB_URL=$(ler DB_URL) ANON_KEY=$(ler ANON_KEY) SERVICE_ROLE_KEY=$(ler SERVICE_ROLE_KEY)
echo "::add-mask::$SERVICE_ROLE_KEY"
admin=${DB_URL/postgres:postgres@/supabase_admin:postgres@}

# Nada sai deste banco: sem rotina agendada e sem chamada HTTP para o projeto oficial.
psql "$DB_URL" -qc 'create extension if not exists pg_net' -c 'create extension if not exists pg_cron'
psql "$admin" -v ON_ERROR_STOP=1 -q <<'SQL'
create or replace function net.nao_sai() returns trigger language plpgsql as $$ begin return null; end $$;
create or replace trigger nao_sai before insert on net.http_request_queue for each row execute function net.nao_sai();
SQL

# Duas passadas: a segunda cria o que na primeira dependia de objeto ainda inexistente.
for vez in 1 2; do
  psql "$DB_URL" -q -f "$raiz/supabase/schema.sql" >"$pasta/carga-$vez.log" 2>&1 || true
done
psql "$admin" -qc 'update cron.job set active = false'

# As pastas de arquivos não vêm no schema.sql: as mesmas da base oficial, vazias.
psql "$admin" -v ON_ERROR_STOP=1 -q <<'SQL'
insert into storage.buckets (id, name, public)
select b, b, b = 'avatars' from unnest(array['avatars', 'call-recordings', 'quote-approval-evidence', 'quote-pdfs',
  'report-exports', 'report-snapshots', 'winloss-reports']) b
on conflict (id) do nothing;
SQL
regras=$(psql "$DB_URL" -Atc "select count(*) from pg_policies where schemaname = 'storage' and policyname like 'Quote approval evidence%'")
[ "$regras" -ge 2 ] || { echo '::error::as regras de acesso dos arquivos não carregaram'; exit 1; }
falta=$(psql "$DB_URL" -Atc "select string_agg(o, ', ') from unnest(array[
  'public.quotes', 'public.orders', 'public.sales', 'public.commissions', 'public.salespeople', 'public.user_roles']) o
  where to_regclass(o) is null")
fn=$(psql "$DB_URL" -Atc "select count(*) from pg_proc where proname = 'fn_convert_quote_to_sale'")
if [ -n "$falta" ] || [ "$fn" = 0 ]; then
  echo "::error::schema.sql não carregou por completo (faltam: ${falta:-nenhuma tabela}; conversão de orçamento: $fn)"
  grep -h ERROR "$pasta/carga-2.log" | sort | uniq -c | sort -rn | head -20
  exit 1
fi

# O schema.sql traz as regras de acesso aos arquivos, mas não os baldes: eles nascem nas migrations
# e o gerador do schema.sql não os copia (storage é da plataforma). Sem o balde o próprio Storage
# recusa a subida com 400, e a prova de aprovação da RN-24 nunca chega a existir na tela.
psql "$DB_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
insert into storage.buckets (id, name, public) values
  ('quote-approval-evidence', 'quote-approval-evidence', false),
  ('avatars', 'avatars', true),
  ('call-recordings', 'call-recordings', false),
  ('quote-pdfs', 'quote-pdfs', false),
  ('report-exports', 'report-exports', false),
  ('report-snapshots', 'report-snapshots', false),
  ('winloss-reports', 'winloss-reports', false)
on conflict (id) do nothing;
SQL
baldes=$(psql "$DB_URL" -Atc "select count(*) from storage.buckets where id = 'quote-approval-evidence'")
[ "$baldes" = 1 ] || { echo '::error::o balde quote-approval-evidence não foi criado'; exit 1; }

email=conta-de-teste@teste.local
senha=$(openssl rand -hex 16)
echo "::add-mask::$senha"
uid=$(curl -fsS "$API_URL/auth/v1/admin/users" -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H 'content-type: application/json' -d "{\"email\":\"$email\",\"password\":\"$senha\",\"email_confirm\":true}" | jq -r .id)
psql "$DB_URL" -v ON_ERROR_STOP=1 -v uid="$uid" -v email="$email" -q <<'SQL'
insert into public.salespeople (name, email, auth_user_id, is_active)
select 'Conta de teste', :'email', :'uid', true
 where not exists (select 1 from public.salespeople where auth_user_id = :'uid');
insert into public.user_roles (user_id, role)
select :'uid', r::public.app_role from unnest(array['salesperson', 'admin']) r on conflict do nothing;
notify pgrst, 'reload schema';
SQL

{
  echo "VITE_SUPABASE_URL=$API_URL"
  echo "VITE_SUPABASE_PUBLISHABLE_KEY=$ANON_KEY"
  # supabase-js guarda a sessão em sb-<primeiro trecho do endereço>-auth-token
  echo "VITE_SUPABASE_PROJECT_ID=$(echo "$API_URL" | sed -E 's#^https?://([^.:/]+).*#\1#')"
  echo "E2E_TEST_EMAIL=$email"
  echo "E2E_TEST_PASSWORD=$senha"
  echo "E2E_BANCO_DESCARTAVEL=1"
} >>"$saida"

# Confere o login com o mesmo caminho que os testes usam.
(cd "$raiz" && VITE_SUPABASE_URL="$API_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$ANON_KEY" \
  E2E_TEST_EMAIL="$email" E2E_TEST_PASSWORD="$senha" node scripts/e2e-precheck.mjs)
echo "Banco descartável no ar: $API_URL"
