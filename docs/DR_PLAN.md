# Plano de Recuperação de Desastres (DR Plan)

## 1. Estratégia de Backup (estado real — verificado 2026-10-18)

- **Banco de Dados:** Backups diários automáticos via Supabase conforme o plano
  do projeto (Free = sem backup gerenciado; Pro = retenção 7d). **Confirmar o
  tier vigente no dashboard** antes de assumir cobertura.
- **Backup off-site próprio: OPERANTE** (verificado 2026-12-02). O workflow
  `.github/workflows/db-backup.yml` roda no cron diário e as oito últimas
  execuções agendadas concluíram `success` (24/11 a 01/12/2026). O trecho
  anterior deste documento dizia "inoperante / secret aponta para outro
  projeto": era verdade em 18/10 e **ficou desatualizado** — o secret
  `SUPABASE_DB_URL` existe e o gate do workflow (:50-58) falha de propósito se
  faltar, então execução verde é prova de que ele está certo.
- **Point-in-Time Recovery (PITR):** **não contratado/evidenciado**
  (2026-10-18) — PITR exige plano Pro+ no Supabase; não há prova de que esteja
  ativo no projeto `usyxfpqlsspldubptrdl`. Tratar como indisponível até
  confirmação no dashboard.
- **Código:** Repositório Git hospedado no GitHub com redundância geográfica.

## 2. Procedimentos de Recuperação

### 2.1 Falha Crítica no Banco de Dados

1. Notificar a equipe de SRE/DevOps.
2. Avaliar a extensão dos danos.
3. Se houver corrupção de dados massiva, restaurar pelo último backup
   disponível:
   - Dashboard Supabase -> Database -> Backups (se o plano tiver backup
     gerenciado) ou o artifact mais recente de `db-backup.yml` (quando o
     workflow estiver operante).
   - **PITR não está disponível** (ver §1) — não prometer granularidade
     por segundo até contratar plano com PITR.

### 2.2 Indisponibilidade Regional (Cloud Provider)

1. Monitorar o status do Supabase/AWS.
2. Caso a indisponibilidade exceda o RTO (Recovery Time Objective) de 4 horas:
   - Considerar o redirecionamento do tráfego para uma região secundária (se configurado).

### 2.3 Perda de Acesso (Secrets/Auth)

**Detentores das Recovery Keys** — as chaves de recuperação de cada plataforma
vivem no cofre de senhas da empresa (Bitwarden/1Password), na pasta
`Promo Champions / Recovery`:

- **GitHub** (`adm01-debug`): recovery codes do 2FA da conta + PAT de emergência
  com escopo `repo` (válido apenas para destravar acesso, revogar após uso).
  Detentor primário: Joaquim (`adm01@promobrindes.com.br`). Secundário:
  `ti@promobrindes.com.br`.
- **Supabase** (projeto `usyxfpqlsspldubptrdl`): recovery codes do 2FA da conta
  dona + `service_role` key atual e anterior + credencial do cofre para reset
  de senha via e-mail `adm01@promobrindes.com.br`. Mesmos detentores.
- **Vercel** (deploy do frontend): recovery codes do 2FA + credencial da
  conta dona do projeto `promo-champions-v2-1`. Mesmos detentores.
  (2026-10-18: o deploy saiu da Lovable — recovery codes da conta Lovable
  mantidos apenas para o domínio legado `championgifts.lovable.app`.)

**Procedimento de acesso emergencial:**

1. Segundo detentor abre o cofre de senhas (acesso individual auditado) e
   recupera o recovery code da plataforma afetada.
2. Login com recovery code → redefinir 2FA/senha → **gerar novos recovery
   codes e guardar de volta no cofre** (os usados expiram).
3. Rotacionar todas as chaves de API afetadas imediatamente
   (Supabase: Settings → API → rotate keys; GitHub: revogar PATs/tokens;
   re-cadastrar secrets no Lovable/Supabase Edge Functions) — inventário,
   donos e procedimento sem downtime em [SECRETS_ROTATION.md](SECRETS_ROTATION.md).
4. Registrar o evento em `docs/postmortems/` (quem, quando, o que girou).

**Teste:** o acesso emergencial deve ser exercitado pelo menos 1x por semestre
(simular login via recovery code em sessão supervisionada) — primeira execução
pendente de agendamento pelo responsável técnico.

## 3. Matriz de Contatos

- **Responsável Técnico:** CTO / Lead Dev
- **Suporte Supabase:** [https://supabase.com/dashboard/support/new](https://supabase.com/dashboard/support/new)

## 4. Testes de DR

**O dump é restaurado de verdade todos os dias, dentro do próprio
`db-backup.yml`** (passo "Restaurar o dump de verdade num Postgres descartável
(DR drill)", desde 2026-12-02). Antes disso o workflow só abria o índice do
arquivo com `pg_restore --list`, o que prova que o arquivo não está corrompido
mas **não** prova que o banco volta — e o teste trimestral que esta seção pedia
nunca havia sido executado.

O drill, a cada execução:

1. descriptografa o dump do dia com `BACKUP_ENCRYPTION_KEY`;
2. sobe um Postgres descartável no runner (imagem `pgvector/pgvector:pg17`,
   porque o dump tem colunas `vector` da busca semântica);
3. **cria os roles do Supabase** (`anon`, `authenticated`, `service_role`,
   `supabase_*`) antes de restaurar;
4. restaura com `pg_restore --no-owner`;
5. mede e publica no log: **RTO** (segundos da restauração), tabelas, policies
   de RLS, functions, e as contagens de `sales`, `clients` e `salespeople`,
   contra a referência medida em produção em 2026-12-02 (**414 tabelas, 1021
   policies, 396 functions**);
6. falha o job, em voz alta, se a restauração não trouxe o banco de volta.

**O drill roda DEPOIS de publicar o artifact e de enviar para o off-site**, de
propósito: um backup que não restaura precisa gritar, não desaparecer. Na
primeira versão o drill vinha antes do upload, e qualquer indisponibilidade do
runner (docker, imagem, rede) descartava o backup do dia — o teste da cópia
destruía a cópia. Artifact publicado em job que depois falha continua retido
pelo GitHub, então a falha do drill é visível sem custar o backup.

**Por que o passo 3 existe (medido, não suposto):** policy de RLS referencia
role (`... TO authenticated`), e `CREATE POLICY` **falha** quando o role não
existe. Num teste local com um role dedicado: dump com 1 policy → role
apagado → `pg_restore` responde `role "papel_xyz_teste" does not exist` e
restaura **0 policies**, enquanto a tabela e os dados voltam normalmente. Ou
seja: restaurar um dump do Supabase num cluster pelado devolve **o dado sem
RLS nenhuma** — um banco aberto que parece restaurado com sucesso. Quem fizer
recuperação manual precisa criar os roles antes do `pg_restore`.

**RPO/RTO:** o RPO de pior caso é o intervalo do cron, **24h**. O RTO medido do
`pg_restore` sai no log de cada execução; o RTO total de um desastre real soma
ainda o tempo de provisionar o destino.

- Um teste de restauração em projeto Supabase de verdade (não em container)
  continua sendo recomendado para validar também extensões gerenciadas
  (`pg_cron`, `pg_net`, `pgsodium`), e depende de ambiente com custo — ver
  `docs/DECISOES_PENDENTES_DO_DONO.md` §3.
