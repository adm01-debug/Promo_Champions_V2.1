-- Cadastra a flag que liga o 2FA obrigatorio, DESLIGADA.
--
-- docs/SECURITY.md:17 declara, na secao de 2FA, "Can be enforced
-- organization-wide". A capacidade nao existia: varredura por
-- require_mfa|mfa_enforced|enforce_mfa|mfaRequired|requireMfa em src/ e
-- supabase/ achava so o desafio de login de quem JA tem fator
-- (src/components/auth/AuthFormCard.tsx, src/hooks/auth/useAuthForm.ts) e o
-- auto-cadastro (src/hooks/useMFA.ts). Nenhum guard de rota exigia fator —
-- src/components/auth/ProtectedRoute.tsx checava papel e nada mais. Item F2779
-- da auditoria de 29/11.
--
-- Entra como feature flag na tabela que o repo ja usa, com
-- is_enabled = false: ligar e decisao do dono, feita na tela de Feature Flags
-- (src/pages/admin/... -> FeatureFlagsAdmin), sem precisar de migration nem
-- deploy.
--
-- Por que desligada: ligar com a equipe sem fator cadastrado empurra todo mundo
-- para a tela de cadastro de uma vez. O guard NAO expulsa nem bloqueia login —
-- redireciona para /configuracoes, onde o cadastro acontece — mas isso ainda e
-- mudanca de rotina de 12 pessoas, e quem decide a data e o dono.
--
-- allowed_roles fica NULL de proposito: 2FA obrigatorio vale para todos, nao
-- por papel. rollout_percentage 100 porque seguranca nao se aplica a amostra.
INSERT INTO public.feature_flags (key, description, is_enabled, rollout_percentage, allowed_roles)
VALUES (
  'security.mfa_enforced',
  'Exige segundo fator (TOTP) de todo usuario autenticado. Com a flag ligada, '
    || 'quem nao tem fator verificado e levado para /configuracoes para cadastrar '
    || 'antes de usar o resto do sistema. Nao afeta login nem derruba sessao.',
  false,
  100,
  NULL
)
ON CONFLICT (key) DO UPDATE
  SET description = EXCLUDED.description,
      rollout_percentage = EXCLUDED.rollout_percentage,
      updated_at = now();
-- is_enabled NAO entra no DO UPDATE: se o dono ja ligou, reaplicar esta
-- migration nao pode desligar.
