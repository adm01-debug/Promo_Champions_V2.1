#!/usr/bin/env python3
"""Regenera supabase/schema.sql a partir do banco vivo (etapa 037).

Uso: SUPABASE_ACCESS_TOKEN=<token> python3 scripts/db/generate-schema-sql.py
ou: SUPABASE_ACCESS_TOKEN=<token> npm run schema:regen

O script escreve direto em supabase/schema.sql (variavel OUT, default
supabase/schema.sql); nao redirecione stdout, ele nao carrega o conteudo.

A ordem das secoes e de dependencia; nao reordene sem testar num banco vazio.
"""
import json, os, subprocess, sys, datetime
PAT=os.environ.get('SUPABASE_ACCESS_TOKEN') or os.environ.get('PAT')
if not PAT:
    print("FALHA: defina SUPABASE_ACCESS_TOKEN (token do painel Supabase com acesso ao projeto).", file=sys.stderr)
    sys.exit(1)
URL=os.environ.get('SUPABASE_QUERY_URL', 'https://api.supabase.com/v1/projects/usyxfpqlsspldubptrdl/database/query')
OUT=os.environ.get('OUT') or 'supabase/schema.sql'
def q(sql):
    body=json.dumps({"query":sql})
    r=subprocess.run(["curl","-s","-m","300","-X","POST",URL,"-H","Authorization: Bearer "+PAT,"-H","Content-Type: application/json","-d",body],capture_output=True,text=True)
    out=r.stdout.strip()
    try: d=json.loads(out)
    except Exception: print("FALHA:",out[:500],file=sys.stderr); sys.exit(1)
    if isinstance(d,dict): print("ERRO:",d,file=sys.stderr); sys.exit(1)
    return d
L=[]; A=L.append
hoje=datetime.date.today().isoformat()
A("""-- schema.sql - schema de producao do Promo_Champions_V2.1
-- Gerado por introspeccao de catalogo do banco oficial (ref usyxfpqlsspldubptrdl)
-- em %s. NAO e um pg_dump: e montado a partir de information_schema,
-- pg_get_constraintdef, pg_get_indexdef, pg_get_functiondef, pg_get_triggerdef,
-- pg_get_viewdef e pg_policies.
--
-- Para que serve: reconstruir o schema numa base vazia. As migrations em
-- supabase/migrations/ NAO replayam em sequencia (ver
-- docs/agentes/replay-do-repo-261117.md), e o projeto nao tem PITR nem backup
-- restauravel listado. Este arquivo e a rede de seguranca do schema.
--
-- Escopo: schemas public e private. auth, storage, realtime, net, cron, vault,
-- graphql, extensions e supabase_migrations vem da plataforma Supabase.
-- As extensoes entram no inicio porque as tabelas usam defaults que dependem
-- delas (uuid_generate_v4, vector, pg_trgm).
--
-- NAO contem dado, so estrutura. Nenhum valor de secret, token ou chave.
--
-- Como aplicar numa base nova (Supabase): ja tem os schemas e as extensoes.
--   psql -v ON_ERROR_STOP=1 -f supabase/schema.sql
-- Ordem das secoes e de dependencia; nao reordene.
--
-- O SET search_path do inicio e obrigatorio: as extensoes ficam em
-- extensions, e sem ele uuid_generate_v4(), vector(n) e as opclasses
-- gin_trgm_ops/vector_cosine_ops nao resolvem numa base vazia.
--
-- A guarda do CI (.github/workflows/pr-checks.yml, job que roda
-- scripts/db/check-schema-sql-fresh.mjs) reprova quando entra
-- migration nova e este arquivo nao foi regenerado no mesmo intervalo.
-- Regenerar: SUPABASE_ACCESS_TOKEN=... npm run schema:regen

SET check_function_bodies = false;
SET client_min_messages = warning;
SET search_path = public, extensions, private, pg_catalog, pg_temp;

""" % hoje)
ext=q("select extname, quote_ident(n.nspname) as sch from pg_extension e join pg_namespace n on n.oid=e.extnamespace where extname not in ('plpgsql') order by 1")
A("-- ==========================================================\n-- 1. SCHEMAS E EXTENSOES\n-- ==========================================================\n")
A("CREATE SCHEMA IF NOT EXISTS extensions;\nCREATE SCHEMA IF NOT EXISTS private;\n\n")
for e in ext: A('CREATE EXTENSION IF NOT EXISTS "%s" WITH SCHEMA %s;\n' % (e['extname'], e['sch']))
enums=q("select n.nspname as sch, t.typname as nome, string_agg(quote_literal(e.enumlabel), ', ' order by e.enumsortorder) as labels from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace n on n.oid=t.typnamespace where n.nspname in ('public','private') group by 1,2 order by 1,2")
A("\n-- ==========================================================\n-- 2. TIPOS (ENUMS)\n-- ==========================================================\n")
for e in enums: A("DO $$ BEGIN\n  CREATE TYPE %s.%s AS ENUM (%s);\nEXCEPTION WHEN duplicate_object THEN null;\nEND $$;\n" % (e['sch'],e['nome'],e['labels']))
seqs=q("select n.nspname as sch, c.relname as nome, s.seqstart as st, s.seqincrement as inc, s.seqmin as mn, s.seqmax as mx, s.seqcache as cache, s.seqcycle as cyc from pg_sequence s join pg_class c on c.oid=s.seqrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') order by 1,2")
A("\n-- ==========================================================\n-- 3. SEQUENCES\n-- ==========================================================\n")
for s in seqs: A("CREATE SEQUENCE IF NOT EXISTS %s.%s AS bigint INCREMENT BY %s MINVALUE %s MAXVALUE %s START WITH %s CACHE %s%s;\n" % (s['sch'],s['nome'],s['inc'],s['mn'],s['mx'],s['st'],s['cache'],' CYCLE' if s['cyc'] else ''))
# 3.1. FUNCOES, antes das tabelas. Colunas `generated always as (...)` chamam
# funcao no proprio CREATE TABLE (public.quote_client_approval_evidence usa
# is_free_email_domain em is_free_email). Com a secao 8 no fim do arquivo o
# CREATE TABLE falhava com "function does not exist" e levava junto os ~40
# ALTER TABLE daquela tabela, deixando o banco reconstruido sem ela. A secao 8
# continua repetindo todas as funcoes no fim, porque corpo de funcao pode
# referenciar outra funcao -- e `check_function_bodies = false` ja desliga a
# validacao.
fns=q("select pg_get_functiondef(p.oid) as def from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') order by 1")
A("\n-- ==========================================================\n-- 3.1 FUNCOES ANTES DAS TABELAS (%d)\n-- ==========================================================\n"%len(fns))
for f in fns: A(f['def'].rstrip().rstrip(';')+';\n\n')
# colunas com format_type exato (preserva vector(768), numeric(p,s), varchar(n))
cols=q("""select n.nspname as sch, c.relname as tbl, a.attname as col,
  format_type(a.atttypid, a.atttypmod) as tipo,
  pg_get_expr(ad.adbin, ad.adrelid) as dflt,
  a.attnum, a.attnotnull as nn, a.attidentity as ident, a.attgenerated as gen,
  exists (select 1 from pg_constraint k where k.conrelid=c.oid and k.contype='p' and a.attnum = any(k.conkey) and array_length(k.conkey,1) = 1) as pk1
from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
left join pg_attrdef ad on ad.adrelid=a.attrelid and ad.adnum=a.attnum
where n.nspname in ('public','private') and c.relkind='r' and a.attnum>0 and not a.attisdropped
order by n.nspname, c.relname, a.attnum""")
from collections import OrderedDict
tab=OrderedDict(); tab_att={}
for c in cols:
    t=c['tipo']
    if c['ident']=='a': t+=' generated always as identity'
    elif c['ident']=='d': t+=' generated by default as identity'
    if c['gen']=='s': t+=' generated always as (%s) stored'%c['dflt']
    elif c['dflt'] is not None: t+=' default '+c['dflt']
    if c['nn']: t+=' not null'
    if c['pk1']: t+=' primary key'  # PK de 1 coluna vai inline; a composta sai no bloco PRIMARY KEY
    tab.setdefault((c['sch'],c['tbl']),[]).append('"%s" %s'%(c['col'],t))
    tab_att.setdefault((c['sch'],c['tbl']),[]).append(c)
cons=q("""select n.nspname as sch, c.relname as tbl, con.conname as nome, con.contype as tp,
  pg_get_constraintdef(con.oid) as def,
  exists (select 1 from pg_attribute a
          where a.attrelid=con.conrelid and a.attnum=any(con.conkey)
            and exists (select 1 from pg_constraint k where k.conrelid=con.conrelid
                        and k.contype='p' and k.conname=con.conname)) as pk_na_coluna,
  case when con.contype='p' then array_to_string(con.conkey, ',') else '' end as keys_pk
from pg_constraint con join pg_class c on c.oid=con.conrelid join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and con.contype in ('c','f','p','u','x') order by 1,2,3""")
pk_composta = {(c['sch'],c['tbl']): c['keys_pk'] for c in cons if c['tp']=='p' and len(c['keys_pk'].split(','))>1}
ct={}; cfk=[]
for c in cons:
    if c['tp']=='f': cfk.append(c)
    # PK de 1 coluna sai inline (secao 4); PK composta sai inline do bloco PRIMARY KEY abaixo
    elif c['tp']=='p': pass
    else: ct.setdefault((c['sch'],c['tbl']),[]).append(c)
for (sch,tbl),cc in tab.items():
    if (sch,tbl) in pk_composta: cc.append('PRIMARY KEY (%s)'%', '.join('"%s"'%c['col'] for c in tab_att[(sch,tbl)] if str(c['attnum']) in pk_composta[(sch,tbl)].split(',')))
A("\n-- ==========================================================\n-- 4. TABELAS (%d)\n-- ==========================================================\n"%len(tab))
for (sch,tbl),cc in tab.items(): A('CREATE TABLE IF NOT EXISTS %s.%s (\n    %s\n);\n'%(sch,tbl,',\n    '.join(cc)))
A("\n-- ==========================================================\n-- 5. CONSTRAINTS (PK/UNIQUE/CHECK/EXCLUDE)\n-- ==========================================================\n")
for (sch,tbl),itens in ct.items():
    for c in itens: A('ALTER TABLE ONLY %s.%s DROP CONSTRAINT IF EXISTS %s;\nALTER TABLE ONLY %s.%s ADD CONSTRAINT %s %s;\n'%(sch,tbl,c['nome'],sch,tbl,c['nome'],c['def']))
A("\n-- ==========================================================\n-- 6. FOREIGN KEYS\n-- ==========================================================\n")
for c in cfk: A('ALTER TABLE ONLY %s.%s DROP CONSTRAINT IF EXISTS %s;\nALTER TABLE ONLY %s.%s ADD CONSTRAINT %s %s;\n'%(c['sch'],c['tbl'],c['nome'],c['sch'],c['tbl'],c['nome'],c['def']))
views=q("select n.nspname as sch, c.relname as nome, pg_get_viewdef(c.oid) as def, coalesce(array_to_string(c.reloptions,','),'') as opts from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='v' order by 1,2")
mvs=q("select n.nspname as sch, c.relname as nome, pg_get_viewdef(c.oid) as def from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind='m' order by 1,2")
L1="\n-- ==========================================================\n-- %s\n-- ==========================================================\n"
VIEWOPT=' WITH (security_invoker = true)'
# 7.1 vem antes de 7: view comunica pode ler uma materialized view
# (public.competitive_ranking le public.mv_competitive_ranking).
A(L1 % ('7. MATERIALIZED VIEWS (%d)' % len(mvs)))
for m in mvs: A('CREATE MATERIALIZED VIEW IF NOT EXISTS %s.%s AS\n%s;\n\n'%(m['sch'],m['nome'],m['def'].strip().rstrip(';')))
A(L1 % ('7.1 VIEWS (%d)' % len(views)))
for v in views:
    # security_invoker: a view roda com os direitos de quem consulta, nao do dono.
    # Apenas nas que ja tinham no banco: algumas views legadas rodam como dono.
    vo = VIEWOPT if 'security_invoker=true' in (v['opts'] or '') else ''
    A('CREATE OR REPLACE VIEW %s.%s%s AS\n%s;\n\n'%(v['sch'],v['nome'],vo, v['def'].rstrip()))
idx=q("select pg_get_indexdef(i.indexrelid) as def from pg_index i join pg_class c on c.oid=i.indexrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relname not in (select conname from pg_constraint) order by 1")
A(L1 % ('7.2 INDEXES (%d)' % len(idx)))
for i in idx: A('%s;\n'%i['def'].replace('CREATE INDEX ','CREATE INDEX IF NOT EXISTS ',1).replace('CREATE UNIQUE INDEX ','CREATE UNIQUE INDEX IF NOT EXISTS ',1))

fns=q("select pg_get_functiondef(p.oid) as def from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') order by 1")
A(L1 % ('8. FUNCOES (%d)' % len(fns)))
for f in fns: A(f['def'].rstrip().rstrip(';')+';\n\n')
trg=q("select tr.tgname as nome, n.nspname||'.'||t.relname as alvo, pg_get_triggerdef(tr.oid) as def from pg_trigger tr join pg_class t on t.oid=tr.tgrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname in ('public','private') and not tr.tgisinternal order by 1")
A(L1 % ('9. TRIGGERS (%d)' % len(trg)))
for t in trg: A('DROP TRIGGER IF EXISTS "%s" ON %s;\n%s;\n'%(t['nome'],t['alvo'],t['def']))
rls=q("select n.nspname as sch, c.relname as tbl from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r') and c.relrowsecurity order by 1,2")
rls=q("select n.nspname as sch, c.relname as tbl from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r') and c.relrowsecurity order by 1,2")
A("\n-- ==========================================================\n-- 10. ROW LEVEL SECURITY\n-- ==========================================================\n")
for r in rls: A('ALTER TABLE IF EXISTS %s.%s ENABLE ROW LEVEL SECURITY;\n'%(r['sch'],r['tbl']))
pol=q("select schemaname as sch, tablename as tbl, policyname as nome, permissive as perm, array_to_string(roles,',') as roles, cmd, qual, with_check from pg_policies where schemaname in ('public','private','storage','realtime','cron') order by 1,2,3, cmd")
pol.sort(key=lambda p:(p['sch'],p['tbl'],p['nome']))  # CREATE POLICY nao aceita OR; a ordem so precisa ser estavel
A("\n-- ==========================================================\n-- 11. POLICIES (%d)\n-- ==========================================================\n"%len(pol))
for p in pol:
    r=p['roles'].strip('{}')
    roles='public' if r in ('public','') else '"%s"'%'" , "'.join(x.strip().strip('"') for x in r.split(','))
    pp=['DROP POLICY IF EXISTS "%s" ON %s.%s;'%(p['nome'],p['sch'],p['tbl']),'CREATE POLICY "%s" ON %s.%s'%(p['nome'],p['sch'],p['tbl']),'AS %s'%p['perm'].upper(),'FOR %s'%p['cmd'],'TO %s'%roles]
    if p['qual']: pp.append('USING (%s)'%p['qual'])
    if p['with_check']: pp.append('WITH CHECK (%s)'%p['with_check'])
    A('%s;\n'%' '.join(pp))
ORD=("SELECT","INSERT","UPDATE","DELETE","TRUNCATE","REFERENCES","TRIGGER","MAINTAIN","EXECUTE","USAGE")
ord="array_position(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN','EXECUTE','USAGE'], a.privilege_type)"
ROLES="('anon','authenticated','service_role')"
gr_t=q("select n.nspname as sch, c.relname as nome, c.relkind::text as k, pg_get_userbyid(a.grantee) as grantee, string_agg(a.privilege_type, ', ' order by %s) as privs from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a where n.nspname in ('public','private') and c.relkind in ('r','p','v','m','S') and a.grantee <> 0 and pg_get_userbyid(a.grantee) in %s group by 1,2,3,4 order by 1,2,4,3"%(ord,ROLES))
gr_f=q("select n.nspname as sch, p.proname as nome, pg_get_function_identity_arguments(p.oid) as args, pg_get_userbyid(a.grantee) as grantee, string_agg(a.privilege_type, ', ' order by %s) as privs from pg_proc p join pg_namespace n on n.oid=p.pronamespace cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where n.nspname in ('public','private') and a.grantee <> 0 and pg_get_userbyid(a.grantee) in %s group by 1,2,3,4 order by 1,2,3,4"%(ord,ROLES))
gr_s=q("select n.nspname as sch, case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee, string_agg(a.privilege_type, ', ' order by %s) as privs from pg_namespace n cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a where n.nspname in ('public','private') and (a.grantee=0 or pg_get_userbyid(a.grantee) in %s) group by 1,2 order by 1,2"%(ord,ROLES))
grants=gr_t+gr_f+gr_s
A("\n-- ==========================================================\n-- 12. GRANTS (%d)\n-- ==========================================================\n"%len(grants))
for g in gr_s: A('GRANT %s ON SCHEMA %s TO %s;\n'%(g['privs'],g['sch'],g['grantee']))
for g in gr_t: A('GRANT %s ON %s %s.%s TO %s;\n'%(g['privs'],'SEQUENCE' if g['k']=='S' else 'TABLE',g['sch'],g['nome'],g['grantee']))
for g in gr_f: A('GRANT %s ON FUNCTION %s.%s(%s) TO %s;\n'%(g['privs'],g['sch'],g['nome'],g['args'],g['grantee']))
# 15. REVOKE EXECUTE de PUBLIC (seguranca de funcoes expostas via PostgREST)
rl=q("select n.nspname as sch, p.proname as nome, pg_get_function_identity_arguments(p.oid) as args from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.prokind='f' and exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') order by 1,2,3")
A("\n-- ==========================================================\n-- 13. REVOKE EXECUTE DE PUBLIC (%d)\n-- ==========================================================\n"%len(rl))
for r in rl: A('REVOKE EXECUTE ON FUNCTION %s.%s(%s) FROM PUBLIC;\n'%(r['sch'],r['nome'],r['args']))

# 16. COMMENT ON (dicionario de dados do schema real)
def esc(s): return "'"+str(s).replace("'","''")+"'"
cm=[]
for c in q("select n.nspname as sch, obj_description(n.oid,'pg_namespace') as txt from pg_namespace n where n.nspname in ('public','private') and obj_description(n.oid,'pg_namespace') is not null order by 1"):
    cm.append('COMMENT ON SCHEMA %s IS %s;'%(c['sch'],esc(c['txt'])))
rk={'r':'TABLE','p':'TABLE','v':'VIEW','m':'MATERIALIZED VIEW','i':'INDEX','S':'SEQUENCE'}
for c in q("select n.nspname as sch, c.relname as nome, c.relkind::text as k, obj_description(c.oid,'pg_class') as txt from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r','p','v','m','i','S') and obj_description(c.oid,'pg_class') is not null order by 1,2"):
    if rk.get(c['k']): cm.append('COMMENT ON %s %s.%s IS %s;'%(rk[c['k']],c['sch'],c['nome'],esc(c['txt'])))
for c in q("select n.nspname as sch, c.relname as tbl, a.attname as col, col_description(c.oid,a.attnum) as txt from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r','p','v','m') and a.attnum>0 and not a.attisdropped and col_description(c.oid,a.attnum) is not null order by 1,2,3"):
    cm.append('COMMENT ON COLUMN %s.%s.%s IS %s;'%(c['sch'],c['tbl'],c['col'],esc(c['txt'])))
for c in q("select n.nspname as sch, p.proname as nome, pg_get_function_identity_arguments(p.oid) as args, obj_description(p.oid,'pg_proc') as txt from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and obj_description(p.oid,'pg_proc') is not null order by 1,2,3"):
    cm.append('COMMENT ON FUNCTION %s.%s(%s) IS %s;'%(c['sch'],c['nome'],c['args'],esc(c['txt'])))
A("\n-- ==========================================================\n-- 14. COMENTARIOS (%d)\n-- ==========================================================\n"%len(cm))
for c in cm: A(c+'\n')

# 17. ALTER DEFAULT PRIVILEGES (privilegios herdados por objetos futuros)
PM={'r':'SELECT','w':'UPDATE','a':'INSERT','d':'DELETE','D':'TRUNCATE','x':'REFERENCES','t':'TRIGGER','m':'MAINTAIN','X':'EXECUTE','U':'USAGE'}
OM={'r':'TABLES','f':'FUNCTIONS','S':'SEQUENCES'}
dm=[]
for d in q("select n.nspname as sch, pg_get_userbyid(d.defaclrole) as dono, d.defaclobjtype::text as ot, d.defaclacl::text as acl from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where n.nspname in ('public','private') order by 1,2,3"):
    if d['ot'] not in OM: continue
    for e in d['acl'].strip('{}').split(','):
        e=e.strip().strip('{}')
        if not e or '=' not in e: continue
        grantee=e.split('=')[0].strip('"')
        privs=e.split('=')[1].split('/')[0]
        kws=[PM[k] for k in privs if k in PM]
        if not kws: continue
        if grantee=='': grantee='PUBLIC'
        dm.append('ALTER DEFAULT PRIVILEGES FOR ROLE %s IN SCHEMA %s GRANT %s ON %s TO %s;'%(d['dono'],d['sch'],', '.join(kws),OM[d['ot']],grantee))
A("\n-- ==========================================================\n-- 15. ALTER DEFAULT PRIVILEGES (%d)\n-- ==========================================================\n"%len(dm))
for d in dm: A(d+'\n')

# 16. EVENT TRIGGERS (disparam em DDL, nao em tabela: ficam fora de pg_trigger)
evt=q("select evtname as nome, evtevent as evento, pg_get_userbyid(evtowner) as dono, evtenabled as st, e.evtfoid::regproc as func, obj_description(e.oid,'pg_event_trigger') as txt from pg_event_trigger e order by evtname")
A("\n-- ==========================================================\n-- 16. EVENT TRIGGERS (%d)\n-- ==========================================================\n"%len(evt))
for e in evt:
    st={'O':'ENABLE','D':'DISABLE','R':'ENABLE REPLICA','A':'ENABLE ALWAYS'}.get(e['st'] or 'O','ENABLE')
    A('DROP EVENT TRIGGER IF EXISTS "%s";\nCREATE EVENT TRIGGER "%s" ON %s EXECUTE FUNCTION %s();\n'%(e['nome'],e['nome'],e['evento'],e['func']))
    if e['dono']=='postgres' or (e['dono'] or '').startswith('supabase_'):
        pass
    else:
        A('ALTER EVENT TRIGGER "%s" OWNER TO %s;\n'%(e['nome'],e['dono']))
    A('ALTER EVENT TRIGGER "%s" %s;\n'%(e['nome'],st))
    if e['txt']: A('COMMENT ON EVENT TRIGGER "%s" IS %s;\n'%(e['nome'],esc(e['txt'])))

texto=''.join(L)
open(OUT,'w',encoding='utf-8').write(texto)
print("gerado:",len(texto),"bytes,",texto.count(chr(10)),"linhas | evt=%d ext=%d enums=%d tab=%d cons=%d fk=%d idx=%d fn=%d views=%d mv=%d trg=%d rls=%d pol=%d grants=%d revoke=%d cmt=%d dacl=%d"%(len(evt),len(ext),len(enums),len(tab),sum(len(v) for v in ct.values()),len(cfk),len(idx),len(fns),len(views),len(mvs),len(trg),len(rls),len(pol),len(grants),len(rl),len(cm),len(dm)))