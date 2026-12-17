# Decisões pendentes do dono — 02/12/2026

Tudo que **só você pode decidir** para o sistema chegar a 100%. O resto do backlog
já é execução minha.

Base: re-verificação adversarial dos 569 itens marcados `NAO_IMPLEMENTADO` na
auditoria de 29/11, contra a `main` de hoje (53 agentes, 02/12). Sobraram **32
itens realmente faltando**; **11 eu executo** (6 já viraram PR nesta sessão) e os
**21 abaixo dependem de você** — custo, credencial de terceiro, contrato ou
apagar dado.

Cada bloco diz: o que está em risco, o que eu preciso de você e o que eu faço
sozinho depois do seu "ok".

---

## 1. URGENTE — chaves que já estiveram no repositório público

**Risco:** o repositório é público. A function `migrate-helper` (já removida)
expôs a `service_role` no histórico do git, e o histórico continua lá. Quem tem a
`service_role` **lê e escreve qualquer tabela ignorando toda a RLS**.

Itens: `F2756`, `F2757`, `F2758`, `F2761`, `F2762` — cinco itens, uma única ação.

**O que preciso de você:** rotacionar a `service_role` no painel do Supabase
(Settings → API → "Generate new service_role") e colocar o valor novo nos dois
segredos do GitHub (`SUPABASE_SERVICE_ROLE_KEY` e o que o `db-backup` usa). A
chave nova nunca passa por aqui nem pelo chat.

**O que eu faço depois:** confiro function por function se nada quebrou, atualizo
`docs/SECRETS_ROTATION.md` com a data e rodo o `health` para provar que o sistema
seguiu de pé.

**Custo:** zero. **Tempo seu:** ~10 minutos.

---

## 2. Receita inflada em 28,6% por dado de teste

**Risco:** 54 vendas semeadas com a marca `__aug2026__` somam **R$ 1.070.650**, ou
**28,6% de toda a receita ganha**. A gamificação já ignora esse dado (migration
20261202032000), mas **BI, ranking, metas e curva ABC somam tudo** — você olha
receita que não existe.

Item: `F0369`.

**Escolha (recomendo a primeira):**

1. **Marcar** — eu crio `sales.is_test` / `clients.is_test`, marco as 54 linhas e
   filtro em BI, ranking, metas e ABC. Reversível, não apaga nada.
2. **Apagar** — eu removo as 54 vendas e os clientes de teste. Mais limpo, **sem
   volta**.

**Custo:** zero nos dois casos.

---

## 3. Teste de restauração de backup (o backup nunca foi restaurado)

**Risco:** o backup diário roda verde desde 27/11 e o arquivo abre
(`pg_restore --list`), mas **ninguém nunca restaurou de verdade**. Backup que não
foi restaurado é hipótese, não garantia.

Itens: `F0389`, `F1813`, `F1850`, `F1854`.

**Novidade: isto NÃO precisa mais de você.** Dá para restaurar num Postgres
descartável dentro do próprio CI (`services: postgres`), custo zero — está nos
meus próximos passos. Só precisa de você se quiser o teste num projeto Supabase
de verdade (aí tem custo de projeto extra).

---

## 4. PITR — recuperação ponto-a-ponto

**Risco:** hoje a recuperação é só do backup diário; perde-se o que aconteceu
depois dele. PITR recupera até o minuto.

Item: `F0244`.

**O que preciso de você:** PITR é add-on pago do Supabase (plano Pro+ com o
add-on). A org já é **Pro**; o add-on é cobrado à parte.

**Minha recomendação:** contratar se a perda de algumas horas de venda for
inaceitável; caso contrário, o backup diário + o drill do item 3 cobrem o risco
razoável.

---

## 5. Ambiente de staging / previews

**Risco:** os testes ponta a ponta e os previews da Vercel apontam para a base de
**produção**. Um teste mal escrito escreve em produção.

Itens: `F1543`, `F1938`, `F1943`.

**Opções:** (a) banco efêmero no CI, custo zero, eu faço — cobre os testes; (b)
projeto Supabase de staging de verdade, com custo mensal, para os previews
apontarem para lá. (a) não resolve o preview; (b) resolve os dois.

---

## 6. MFA por SMS

**Risco:** a tela oferece MFA por SMS, mas **nenhum SMS é enviado** — o código
nunca chega. Quem escolher essa opção fica sem segundo fator.

Itens: `F2692`, `F2714`.

**O que preciso de você:** conta Twilio (ou outro provedor de SMS) com crédito, e
as credenciais. Custo por mensagem.

**O que eu faço depois:** a edge function de envio, o acoplamento com
`useMFA.ts:239-262` e o teste.

**Alternativa sem custo:** manter só TOTP (app autenticador) e **tirar a opção de
SMS da tela**, para não prometer o que não funciona. Eu faço isso em meia hora se
você preferir.

---

## 7. Nota Fiscal Eletrônica

Item: `F6303`. Precisa de provedor fiscal contratado + certificado A1. Decisão de
custo e de contrato. Depois disso o resto é meu (tabela com RLS, edge function,
tela).

---

## 8. Repositório público

**Risco:** o `CHANGELOG.md:332` afirma que o repositório é privado — **ele é
público**. Código, migrations e docs estão abertos (segredos não, mas o histórico
tem o problema do item 1).

Item: `F2641`.

**Escolha:** tornar privado em Settings (custo zero, trivial) ou corrigir a
afirmação falsa. **Recomendo tornar privado**, principalmente por causa do item 1.

---

## 9. Segundo administrador (risco de pessoa única)

Item: `F1603`. Hoje há um único admin no GitHub e no Supabase. Se você perder o
acesso, ninguém entra. Você cria a segunda conta e me avisa; eu ajusto
`CODEOWNERS` e a documentação.

---

## 10. Apagar colunas do TOTP antigo

Item: `F5959`. As colunas `totp_secret` / `backup_codes` do TOTP caseiro ficaram
para trás. Antes de apagar eu preciso medir quantos usuários ainda dependem delas
e você confirmar o apagamento — é dado de autenticação, sem volta.

---

## 11. Decisões menores que apareceram nesta sessão

| Assunto                                           | O que é                                                                                                                                                                                   | Minha recomendação                                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Lighthouse no CI**                              | O orçamento de performance está em 8500 ms e o runner mede 8520-8620 ms: o teste reprova por ruído, não por regressão                                                                     | Subir para 9500 ms ou tirar do gate obrigatório                                                                 |
| **PRs do Dependabot travadas** (#779, #784, #793) | Push feito com o token do próprio GitHub não dispara workflow, então essas PRs **nunca** recebem o `CI Gate` e não podem ser mergeadas                                                    | Criar um PAT de repositório para o bot, ou mergear essas três manualmente após eu validar local                 |
| **Webhook da Z-API**                              | O código já autentica (#856); falta apontar a URL com o token no console da Z-API                                                                                                         | Você cola a URL que eu gerar; o segredo não passa pelo chat                                                     |
| **Inscrição automática em cadência**              | A tela existe (`/cadencias` → Regras de inscrição) e o banco tem zero regra: o automático nunca dispara. Qual cadência e quais critérios é decisão de negócio (manda e-mail para cliente) | Você define a primeira regra na tela; a #861 faz o sistema avisar enquanto não houver                           |
| **UF do cliente**                                 | Nenhuma tabela guarda estado/UF, então o filtro de roteamento por UF não pode funcionar (#859 passou a dizer isso em vez de ignorar)                                                      | Se roteamento por estado importa, eu adiciono o campo e a tela                                                  |
| **Margem e custo na tela do pedido**              | `margin_amount`, `markup_pct`, `total_cost` e `unit_cost` estão preenchidos e nenhuma tela mostra                                                                                         | Decidir quem pode ver margem: só admin/gestor, ou vendedor também                                               |
| **Teto de Edge Functions**                        | Medido: plano **Pro**, teto **500**, em uso **176** (35%)                                                                                                                                 | Nada a fazer. "Ilimitado" só existe no Enterprise (contrato); Team = US$ 599/mês para capacidade que não usamos |

---

## 12. Os três itens que eu disse que eram meus e não são (correção)

Quando publiquei este arquivo, classifiquei 11 itens como "execução minha". Olhei
os três que faltavam com mais cuidado e **dois mudaram de categoria**. Registro a
correção porque a classificação errada custa trabalho a quem vier depois.

### 12.1 Tokens do Bitrix24 — a parte perigosa **já está protegida** (item F2304)

A auditoria dizia: _"a policy frouxa CONTINUA na produção"_, deixando qualquer
usuário autenticado ler os tokens OAuth do Bitrix24, que ficam em texto puro em
`portfolio_settings`.

**Conferi no catálogo de produção e isso está errado.** A policy frouxa não
existe mais; o que há são três policies, e a de usuário comum exclui
explicitamente chaves com `%token%`, `%secret%`, `%webhook%`, `%api_key%`,
`%password%`, `%credential%` e `%private%`. As três chaves que a integração
grava — `bitrix24_access_token`, `bitrix24_refresh_token`,
`bitrix24_token_expires` — **todas contêm `token`**, então caem no filtro: só
admin lê.

O que sobra é menor e é seu: os tokens continuam **em claro no banco**, então
quem tem a `service_role` (ou acesso ao dump) os vê. Cifrar exige o **Vault do
Supabase**, que não está habilitado (`vault: nenhum`, `pgsodium` ausente no
snapshot de 02/12). Decisão de habilitar o Vault → bloco 1 e 4 deste arquivo.

**Atualização de 17/12/2026:** o Bitrix24 saiu do ecossistema e é trocado pelos
outros sistemas da Promo, então **este item deixou de justificar o Vault**. Se o
Vault for habilitado, que seja por outro motivo — não pelos tokens de uma
integração desligada. O item 16 de `docs/pendencias/backlog-verificado.md`
("cifrar o token do Bitrix24 em repouso") foi riscado pelo mesmo motivo.

### 12.2 Consentimento de gravação de voz (item F3075) — achei o lugar errado no pedido

A auditoria pede um diálogo de consentimento **antes da ligação**, no
`ClickToCallButton`. Olhando o código: **este sistema não grava áudio.** Não há
`getUserMedia` nem `MediaRecorder` em nenhum lugar do front; a gravação e a
transcrição vêm de fora e entram pelo `useCreateRecordingWithAnalysis`, que
recebe o **texto da transcrição** e cria a linha em `call_recordings`.

Então o ponto de controle não é o botão de ligar — é **o momento em que a
conversa do cliente entra no sistema**. Pôr o diálogo no dialer daria uma
sensação de conformidade sem cobrir o caminho real.

Dois detalhes que eu já verifiquei, para a implementação sair certa:

- a tabela **existe** (`consent_records`, com `purpose`, `legal_basis`,
  `subject_client_id`, `granted_by`, `revoked_at`) — não precisa criar nada;
- **a policy de INSERT de hoje impede o vendedor** de registrar: ela exige
  `subject_id = auth.uid()` ou o e-mail do próprio titular, ou seja, só o
  titular registra o próprio consentimento, e só admin/gestor registra por
  outro. Quem está na ligação é o vendedor. Precisa de uma policy nova e
  estreita (`purpose = 'voice_recording'` + `subject_client_id` preenchido +
  `granted_by = auth.uid()` + ser vendedor ativo).

**O que preciso de você:** o **texto da declaração** que o vendedor marca. É
declaração jurídica, não cópia minha. Algo como _"confirmo que informei o
cliente de que a conversa seria registrada e ele concordou"_ — com as suas
palavras e a base legal que o seu jurídico usa (`legal_basis`). Com o texto, eu
faço a policy, o diálogo e o bloqueio do caminho.

### 12.3 Sessão em cookie httpOnly (item F2674) — é arquitetura, não conserto

Hoje `src/integrations/supabase/client.ts:11` usa `storage: localStorage`. Token
em `localStorage` é legível por qualquer XSS. Tirar de lá num SPA com Supabase
exige um servidor no meio (backend-for-frontend) para guardar o cookie — é
**mudança de arquitetura**, não ajuste de configuração, e muda o caminho de
login inteiro.

**A mitigação que cabe hoje, e é minha:** a CSP em `vercel.json:22-23` tem só
`frame-ancestors 'self'`, **sem `script-src`**. Com `script-src` restritivo, o
XSS que roubaria o token fica muito mais difícil — sem tocar na arquitetura.
Isso eu faço quando você liberar, porque CSP errada derruba o app em produção e
quero sua ciência antes.

---

## 13. Mais duas correções e um fato novo (02/12, madrugada)

Continuei medindo depois de publicar o bloco 12. Dois itens que eu deixei na sua
mão **não são mais sua decisão** — um porque eu estava olhando o arquivo errado,
outro porque eu entendi errado onde está o controle. E um fato que muda o
tamanho do que falta no módulo de cadências.

### 13.1 CSP: a proteção que eu disse que faltava **já existe** (corrige o 12.3)

No bloco 12.3 escrevi que a CSP tem _"só `frame-ancestors 'self'`, sem
`script-src`"_, e que eu faria o endurecimento quando você liberasse, porque
_"CSP errada derruba o app em produção"_.

Eu olhei só o `vercel.json`. A CSP real do app está em `index.html:59`, desde
24/08, e é estrita:

```
default-src 'self'; script-src 'self'; worker-src 'self' blob:;
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:;
connect-src 'self' https://*.supabase.co wss://*.supabase.co
            https://fonts.googleapis.com https://api.pwnedpasswords.com;
base-uri 'self'; form-action 'self';
```

`script-src 'self'` **sem** `'unsafe-inline'` e **sem** `'unsafe-eval'` — ou seja,
exatamente a mitigação que eu prometi. O comentário acima da linha mostra que
foi feita de propósito: o único `<script>` inline que existia (registro do
service worker) foi extraído para `register-sw.js` só para poder fechar essa
diretiva. O `vercel.json` cuida do que `<meta>` não aceita (`frame-ancestors`,
HSTS, `X-Frame-Options`).

**Nada a decidir.** O token em `localStorage` continua sendo o risco de fundo
(12.3), e tirá-lo de lá continua sendo mudança de arquitetura — mas o XSS que o
roubaria já está travado. Única melhora possível, pequena e minha: mandar a
mesma CSP como **header** no `vercel.json` em vez de `<meta>`, porque header vale
desde o primeiro byte da página. Não é urgente.

### 13.2 Consentimento de gravação: o discador **é** ponto de controle (corrige o 12.2)

No bloco 12.2 eu disse que o diálogo no discador _"daria uma sensação de
conformidade sem cobrir o caminho real"_, porque o front não grava áudio.

A primeira parte está certa: não existe `getUserMedia` nem `MediaRecorder` no
front. A conclusão estava errada. Quem decide gravar é a **Twilio**, e quem manda
a Twilio gravar é uma function deste sistema:
`supabase/functions/twilio-call-twiml/index.ts:137-150` responde `do-not-record`
e só troca por gravação quando `has_phone_consent(telefone,'voice_recording')`
responde `true`. Então o discador é, sim, onde o consentimento é usado — e não
havia **nenhuma** tela no sistema capaz de registrar esse consentimento
(`select count(*) from consent_records` = 0). A gravação estava desligada para
sempre.

**Já implementei** (PR #870): as RPCs `register_voice_recording_consent` e
`revoke_voice_recording_consent`, o hook e o diálogo que aparece ao clicar em
**Ligar** — com "Ligar sem gravar" sempre disponível, para o diálogo nunca
impedir a ligação. Resolve o lado do vendedor sem policy frouxa: a RPC exige ser
vendedor cadastrado ou admin/gestor, e cobre todos os clientes com aquele
telefone, porque a `has_phone_consent` barra a gravação se **qualquer** titular
daquele número não tiver consentido.

**O que ainda é seu, e é só uma frase:** o texto que o vendedor marca. Entrei com
um provisório — _"O titular foi informado e autorizou a gravação desta
chamada."_ — porque sem texto nenhum a tela não existia. Se o seu jurídico quiser
outra redação (ou outra `legal_basis` que não `consent`), me manda a frase e eu
troco em um commit.

Continua aberto o **outro** caminho: a gravação/transcrição que entra de fora pelo
`useCreateRecordingWithAnalysis` não passa por esse portão. Para fechar também
ali eu preciso saber de onde vem esse áudio hoje (fornecedor, se já coleta
consentimento).

### 13.3 Cadências: o banco não tem zero regra — tem zero cadência

No bloco 11 registrei _"o banco tem zero regra de inscrição"_. Medi o resto do
módulo e é mais fundo (produção, 02/12 02:52 UTC):

| tabela                     | linhas |
| -------------------------- | ------ |
| `cadences`                 | **0**  |
| `cadence_enrollment_rules` | **0**  |
| `prospect_cadences`        | **0**  |

Não é só a regra de automação que falta: **nenhuma cadência existe**. Criar a
regra primeiro não resolveria nada, porque regra aponta para uma cadência.

A tela existe e está no menu (**Cadências**, `/cadencias`), o motor existe
(`auto-enroll-cadence` roda e desde a #861 avisa no log que não há regra) e o
envio existe (`email-bulk-retry`, com reserva atômica desde a #857). Falta o
**conteúdo**: a sequência de toques — quantos dias depois, e-mail ou ligação, e o
texto de cada e-mail. Isso é seu, não meu: é o que o cliente lê, assinado pela
sua empresa.

**Minha recomendação:** comece com uma cadência de 4 toques (D+0 e-mail, D+2
ligação, D+5 e-mail, D+9 e-mail último contato) e uma regra só para o estágio de
lead. Me manda os textos dos três e-mails e eu cadastro tudo — cadência, passos e
regra — e te mostro funcionando numa venda de teste antes de ligar para a base
real.

---

## 14. O banco de produção não tem nenhum dado real (02/12, medido)

Isto corrige e substitui o bloco 2, que falava de "receita inflada em 28,6%".
Fui medir o tamanho real do problema e ele não é 28,6% — é **100%**.

### O que eu medi

Produção, 02/12/2026 03:26 UTC:

| tabela     | linhas | quantas são de teste |
| ---------- | ------ | -------------------- |
| `sales`    | 957    | **957** (100%)       |
| `clients`  | 101    | **101** (100%)       |
| `accounts` | 124    | **124** (100%)       |
| `quotes`   | 575    | 574                  |

Vendas **ganhas** (`status = 'won'`): 464 vendas, **R$ 3.295.455,73** — e
**todas as 464 são dado de teste**. Não existe uma única venda real no banco.

Os três conjuntos:

| conjunto         | vendas | valor        | período                 | o que é                                              |
| ---------------- | ------ | ------------ | ----------------------- | ---------------------------------------------------- |
| `Cliente Demo N` | 900    | R$ 4.793.044 | 02/01/2024 a 30/12/2025 | massa de demonstração, 2 anos de histórico fabricado |
| `__aug2026__`    | 54     | R$ 1.213.150 | 01/08 a 29/08/2026      | o conjunto que o bloco 2 citava                      |
| `E2E ...`        | 3      | R$ 924       | 06/10/2026              | sobra de execução de teste automatizado              |

E o resto do sistema confirma que ninguém opera nele ainda:

- **última atividade registrada:** 15/08/2026 (`public.activities`);
- **7 contas de acesso** no total, 3 com login nos últimos 30 dias;
- os 385 pedidos do banco (54 deles nos últimos 30 dias) vêm do **teste
  automatizado do CI**, que roda a cada PR — não de venda.

O único cliente que não casa nenhum padrão de teste chama-se
`Devin E2E Geocode Probe`: é teste também, de outro agente de IA.

### Por que isso muda a sua decisão

O bloco 2 propunha marcar as 54 linhas com uma flag `is_test` e filtrar nos
relatórios. **Não faz mais sentido:** filtrar 100% do dado deixaria todas as
telas vazias, e manter uma flag custa complexidade em consulta de BI, ranking,
metas e curva ABC para separar nada de alguma coisa.

Também muda a urgência de outros itens que eu havia listado como críticos:
cifrar campo, criptografia em repouso, retenção de dado pessoal. Nenhum cliente
real está no banco hoje — então esses itens são **tarefas de pré-estreia**, não
incidentes em curso. Continuam obrigatórios antes do primeiro cliente real; não
são emergência hoje.

### Minha recomendação

1. **Manter a massa de demonstração até a estreia.** Ela é útil para você ver as
   telas cheias, para QA e para treinar a equipe. Não custa nada ficar.
2. **Apagar tudo de uma vez, pouco antes da primeira venda real** — não em
   pedaços, para não sobrar número meio-fabricado em ranking e meta. Eu monto e
   executo a purga (vendas, cotações, pedidos, clientes, contas, atividades, XP
   e agregados dependentes) numa transação, com contagem antes e depois no
   relatório. Me avise a data.
3. **A torneira já está sendo fechada:** o teste automatizado deixava uma conta
   em produção a cada execução (o trigger `trg_auto_link_sale_to_account` cria
   a conta a partir da venda e a limpeza não a apagava). Corrigido na PR #873.

**O que preciso de você:** só a data provável da estreia — ou "apaga agora", se
preferir ver o sistema vazio desde já. Qualquer das duas eu executo.

---

## Como me responder

Pelo número do bloco. "1 e 2 opção 1" já é suficiente — eu executo na ordem, sem
reconfirmar.
