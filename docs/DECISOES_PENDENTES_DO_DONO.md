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

## Como me responder

Pelo número do bloco. "1 e 2 opção 1" já é suficiente — eu executo na ordem, sem
reconfirmar.
