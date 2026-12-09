# Decisão — regra "não reutilizar senha" (`password_history`)

Status: **não implementada de propósito**. A tabela fica documentada aqui em vez de forçar
uma solução insegura.

## Situação verificada

- `public.password_history` (`id`, `user_id`, `password_hash`, `created_at`) foi criada em
  `supabase/migrations/20260104183000_security_enhancements.sql` com RLS de leitura do próprio
  usuário.
- **Ninguém grava nela**: não há trigger, função de banco, edge function nem código em `src/`
  que insira linhas (busca em `supabase/migrations`, `supabase/functions`, `src` e nos corpos
  de função do catálogo). A regra nunca funcionou.
- A UI "Minha atividade de segurança" (Configurações > Passkeys & 2FA) só mostra a contagem e
  a data da última troca. A coluna `password_hash` nunca é selecionada.

## Por que não dá para fechar com segurança só no banco ou no cliente

1. O hash do Supabase Auth (bcrypt) tem sal: dois hashes da mesma senha são diferentes.
   Um trigger em `auth.users` que só vê o hash novo **não consegue** compará-lo com o
   histórico. Comparar exige a senha em texto puro.
2. Verificar no cliente exigiria baixar hashes antigos para o navegador. Proibido: hash não
   sai do banco.
3. Mandar a senha em texto puro para uma RPC própria (`crypt(senha, hash)`) a expõe a logs de
   statement do Postgres e a rastreamento de requisição. Não é aceitável.
4. Um trigger em `auth.users` é DDL no schema gerido pelo Supabase, em produção — decisão do
   dono (AGENTS.md 5.8), não de agente.

## Caminhos viáveis (precisam de decisão do dono)

| Opção                                                                           | O que faz                                                                                                                                   | Custo / risco                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Hook de verificação de senha do Supabase Auth ("Password verification hook") | O GoTrue chama uma função SQL do projeto com a senha candidata no servidor, que compara com `password_history` via `crypt` e recusa a troca | Configuração no dashboard (não fica no código); exige plano com o recurso; mais um trigger/função `SECURITY DEFINER` para popular o histórico |
| B. Manter só "senha vazada" (HIBP) e remover a tabela                           | Já está no checklist `docs/AUTH_CONFIG.md`                                                                                                  | Sem regra de histórico; tabela e política vão para a limpeza de tabelas mortas                                                                |

Enquanto o dono não escolher, a tabela permanece vazia e a regra não existe. Qualquer
implementação futura deve: nunca expor `password_hash`, nunca trafegar senha em RPC própria,
e entrar por migration em `supabase/migrations/`.
