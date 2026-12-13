# Runbook — Erro no front (`error_logs`)

**Alerta típico:** `console.error`/`window.onerror` de produção gravando em
`public.error_logs`, ou reclamação de usuário sobre tela quebrada. Não há alerta
automático hoje (A-149): este runbook é o procedimento de leitura.

## Diagnóstico

1. O erro está chegando?

   ```sql
   SELECT created_at, level, message, url, user_id
   FROM public.error_logs
   ORDER BY created_at DESC LIMIT 50;
   ```

   - **Tabela vazia e usuário reclamando** → a instrumentação não está ativa
     naquela sessão (`initErrorTracking` só roda com o DSN configurado, e a
     captura de `console.error` depende do app ter carregado) ou o usuário está
     em versão antiga do bundle. Nesse caso o relato do usuário é a única fonte:
     peça a tela, a hora e o que ele fez.
   - Linhas concentradas em uma única `url` → problema daquela tela.
   - Mesma `message` em muitas `url` → causa compartilhada (provider, auth,
     bundle quebrado no deploy).

2. Agrupar antes de corrigir:

   ```sql
   SELECT message, count(*) AS n, max(created_at) AS ultimo
   FROM public.error_logs
   WHERE created_at > now() - interval '24 hours'
   GROUP BY message ORDER BY n DESC LIMIT 20;
   ```

3. Correlacionar com o deploy: erro que começa em um horário redondo costuma ser
   release. Compare com `git log --first-parent origin/main` e com o horário do
   deploy na Vercel.

4. Erro de um usuário específico: filtre por `user_id` e `created_at` e monte a
   sequência. Se aparecer dado de cliente na mensagem, **não copie para ticket
   ou chat** — trate como dado pessoal (LGPD).

## Mitigação

- Tela quebrada em produção com erro novo: reverter o deploy é a mitigação mais
  rápida; correção vem em branch nova (`fix:`).
- Erro de dado/auth: corrigir a origem (policy, função) — esconder o erro no
  front não resolve.
- Se a instrumentação estiver desligada e você precisar do dado, a etapa 151 do
  plano de QA decide o destino definitivo; até lá, a leitura é manual.

## Escalação

Chame o dono quando: o erro afeta dinheiro na tela (comissão, premiação,
relatório financeiro); o volume é crescente e não tem causa localizada; ou a
mensagem carrega dado de cliente e pode ter sido exibida a outra pessoa.